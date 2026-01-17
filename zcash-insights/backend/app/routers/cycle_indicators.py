"""
Cycle Indicators API Router
Provides endpoints for market cycle analysis indicators adapted for Zcash.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, List
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

from ..models import get_db, CycleIndicatorMetric, HistoricalPrice
from ..services.external_apis import CoinGeckoAPI

router = APIRouter(prefix="/cycle", tags=["Cycle Indicators"])
coingecko = CoinGeckoAPI()


# ============ HELPER FUNCTIONS ============

def calculate_moving_averages(prices: pd.Series) -> dict:
    """Calculate various moving averages for cycle indicators."""
    result = {}
    
    if len(prices) >= 111:
        result['ma_111d'] = prices.rolling(window=111).mean().iloc[-1]
    if len(prices) >= 350:
        result['ma_350d'] = prices.rolling(window=350).mean().iloc[-1]
        result['ma_350d_x2'] = result['ma_350d'] * 2
    if len(prices) >= 730:
        result['ma_730d'] = prices.rolling(window=730).mean().iloc[-1]
        result['ma_730d_x5'] = result['ma_730d'] * 5
    if len(prices) >= 1400:  # 200 weeks
        result['ma_200w'] = prices.rolling(window=1400).mean().iloc[-1]
    
    return result


def get_pi_cycle_signal(ma_111d: float, ma_350d_x2: float, price: float) -> str:
    """
    Determine Pi Cycle Top signal.
    When 111-day MA crosses above 350-day MA * 2, it's historically a market top.
    """
    if ma_111d is None or ma_350d_x2 is None:
        return "insufficient_data"
    
    diff_pct = (ma_111d - ma_350d_x2) / ma_350d_x2 * 100
    
    if diff_pct > 0:
        return "top_signal"  # MA lines have crossed
    elif diff_pct > -5:
        return "warning"  # Close to crossing
    elif price > ma_350d_x2:
        return "bullish"
    else:
        return "neutral"


def calculate_mvrv_z_score(market_cap: float, realized_cap: float, 
                           historical_mvrv: List[float]) -> float:
    """Calculate MVRV Z-Score for identifying market extremes."""
    if not realized_cap or realized_cap == 0:
        return None
    
    mvrv = market_cap / realized_cap
    
    if len(historical_mvrv) < 30:
        return None
    
    mean_mvrv = np.mean(historical_mvrv)
    std_mvrv = np.std(historical_mvrv)
    
    if std_mvrv == 0:
        return 0
    
    return (mvrv - mean_mvrv) / std_mvrv


# ============ ENDPOINTS ============

@router.get("/indicators")
async def get_all_cycle_indicators(db: Session = Depends(get_db)):
    """
    Get all current cycle indicators.
    Includes 2Y MA Multiplier, Pi Cycle, 200W MA Heatmap, and Privacy Cycle.
    """
    # Get latest cycle indicator data
    latest = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).first()
    
    if not latest:
        # Calculate from historical data if not stored
        return await calculate_current_indicators(db)
    
    return {
        "timestamp": latest.timestamp,
        "price_usd": latest.price_usd,
        "two_year_ma_multiplier": {
            "ma_730d": latest.ma_730d,
            "ma_730d_x5": latest.ma_730d_x5,
            "multiplier": latest.ma_multiplier,
            "signal": _get_2y_ma_signal(latest.ma_multiplier)
        },
        "pi_cycle_top": {
            "ma_111d": latest.ma_111d,
            "ma_350d": latest.ma_350d,
            "ma_350d_x2": latest.ma_350d_x2,
            "signal": latest.pi_cycle_signal,
            "description": _get_pi_cycle_description(latest.pi_cycle_signal)
        },
        "ma_200_week_heatmap": {
            "ma_200w": latest.ma_200w,
            "monthly_change_pct": latest.ma_200w_monthly_change,
            "heatmap_value": latest.ma_200w_heatmap_value,
            "color": _get_heatmap_color(latest.ma_200w_heatmap_value)
        },
        "privacy_cycle": {
            "shielded_tx_ma_30d": latest.shielded_tx_ma_30d,
            "shielded_tx_ma_90d": latest.shielded_tx_ma_90d,
            "ratio": latest.privacy_cycle_ratio,
            "signal": latest.privacy_cycle_signal
        },
        "profitable_days": {
            "percentage": latest.profitable_days_pct,
            "description": f"{latest.profitable_days_pct:.1f}% of days ZEC was below current price"
        },
        "mvrv": {
            "market_cap": latest.market_cap,
            "realized_cap": latest.realized_cap,
            "ratio": latest.mvrv_ratio,
            "z_score": latest.mvrv_z_score,
            "signal": _get_mvrv_signal(latest.mvrv_z_score)
        }
    }


@router.get("/two-year-ma")
async def get_two_year_ma_multiplier(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get 2-Year Moving Average Multiplier data.
    
    The 2Y MA Multiplier shows when Bitcoin/Zcash is overvalued or undervalued.
    - Below 2Y MA: Historically good buying opportunity
    - Above 2Y MA * 5: Historically overbought territory
    """
    # Get historical data
    history = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No historical data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "price": record.price_usd,
            "ma_730d": record.ma_730d,
            "ma_730d_x5": record.ma_730d_x5,
            "multiplier": record.ma_multiplier
        })
    
    return {
        "indicator": "2_year_ma_multiplier",
        "description": "Price relative to 2-year moving average",
        "data": data,
        "current_signal": _get_2y_ma_signal(history[0].ma_multiplier) if history else None
    }


@router.get("/pi-cycle")
async def get_pi_cycle_indicator(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Pi Cycle Top Indicator data.
    
    The Pi Cycle uses 111-day and 350-day moving averages.
    When the 111-day MA crosses above the 350-day MA * 2, 
    it has historically signaled market tops.
    """
    history = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No historical data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "price": record.price_usd,
            "ma_111d": record.ma_111d,
            "ma_350d_x2": record.ma_350d_x2,
            "signal": record.pi_cycle_signal
        })
    
    return {
        "indicator": "pi_cycle_top",
        "description": "111-day MA vs 350-day MA × 2",
        "data": data,
        "current_signal": history[0].pi_cycle_signal if history else None
    }


@router.get("/200-week-ma")
async def get_200_week_ma_heatmap(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get 200 Week Moving Average Heatmap data.
    
    Colors the price chart based on monthly % increase of the 200-week MA.
    - Red/Orange: High growth rate (historically near tops)
    - Blue/Purple: Low/negative growth (historically near bottoms)
    """
    history = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No historical data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "price": record.price_usd,
            "ma_200w": record.ma_200w,
            "monthly_change": record.ma_200w_monthly_change,
            "heatmap_value": record.ma_200w_heatmap_value,
            "color": _get_heatmap_color(record.ma_200w_heatmap_value)
        })
    
    return {
        "indicator": "200_week_ma_heatmap",
        "description": "Price colored by 200-week MA monthly growth rate",
        "data": data
    }


@router.get("/privacy-cycle")
async def get_privacy_cycle_indicator(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Privacy Cycle Indicator (Zcash-specific).
    
    Tracks the ratio of 30-day to 90-day moving averages of shielded transactions.
    Rising ratio indicates increasing privacy adoption.
    """
    history = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No historical data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "shielded_tx_ma_30d": record.shielded_tx_ma_30d,
            "shielded_tx_ma_90d": record.shielded_tx_ma_90d,
            "ratio": record.privacy_cycle_ratio,
            "signal": record.privacy_cycle_signal
        })
    
    return {
        "indicator": "privacy_cycle",
        "description": "Shielded transaction momentum (30d/90d MA ratio)",
        "data": data,
        "interpretation": {
            "increasing": "Privacy adoption accelerating",
            "stable": "Privacy usage steady",
            "decreasing": "Privacy adoption slowing"
        }
    }


@router.get("/profitable-days")
async def get_profitable_days(db: Session = Depends(get_db)):
    """
    Get ZEC Profitable Days percentage.
    
    Shows what percentage of historical days had a lower price than today.
    High percentage = price is relatively high historically.
    """
    latest = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).first()
    
    # Also calculate from historical prices
    current_price = coingecko.get_price()
    if current_price:
        current_price = current_price.get('usd', 0)
    
    historical = db.query(HistoricalPrice).all()
    
    if historical and current_price:
        days_below = sum(1 for h in historical if h.close_price and h.close_price < current_price)
        total_days = len([h for h in historical if h.close_price])
        calculated_pct = (days_below / total_days * 100) if total_days > 0 else 0
    else:
        calculated_pct = latest.profitable_days_pct if latest else None
    
    return {
        "indicator": "profitable_days",
        "current_price": current_price,
        "profitable_days_percentage": calculated_pct,
        "total_historical_days": len(historical) if historical else 0,
        "interpretation": _get_profitable_days_interpretation(calculated_pct)
    }


@router.get("/mvrv")
async def get_mvrv_ratio(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Market Value to Realized Value (MVRV) ratio data.
    
    MVRV compares market cap to realized cap (sum of all coins at their last moved price).
    - MVRV > 3.5: Historically overvalued
    - MVRV < 1: Historically undervalued
    """
    history = db.query(CycleIndicatorMetric).order_by(
        desc(CycleIndicatorMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No historical data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "market_cap": record.market_cap,
            "realized_cap": record.realized_cap,
            "mvrv_ratio": record.mvrv_ratio,
            "z_score": record.mvrv_z_score
        })
    
    return {
        "indicator": "mvrv",
        "description": "Market Value to Realized Value ratio",
        "data": data,
        "current_signal": _get_mvrv_signal(history[0].mvrv_z_score) if history else None,
        "thresholds": {
            "extreme_undervalued": "MVRV < 0.8 or Z-Score < -1",
            "undervalued": "MVRV 0.8-1.0",
            "fair_value": "MVRV 1.0-2.4",
            "overvalued": "MVRV 2.4-3.5",
            "extreme_overvalued": "MVRV > 3.5 or Z-Score > 2"
        }
    }


# ============ INTERNAL HELPERS ============

async def calculate_current_indicators(db: Session) -> dict:
    """Calculate current cycle indicators from scratch."""
    # Get current price
    price_data = coingecko.get_price()
    current_price = price_data.get('usd', 0) if price_data else 0
    market_cap = price_data.get('usd_market_cap', 0) if price_data else 0
    
    # Get historical prices
    historical = db.query(HistoricalPrice).order_by(HistoricalPrice.date).all()
    
    if not historical:
        return {
            "error": "Insufficient historical data",
            "message": "Need historical price data to calculate cycle indicators"
        }
    
    prices = pd.Series([h.close_price for h in historical if h.close_price])
    mas = calculate_moving_averages(prices)
    
    # Calculate profitable days
    days_below = sum(1 for h in historical if h.close_price and h.close_price < current_price)
    profitable_pct = (days_below / len(historical) * 100) if historical else 0
    
    return {
        "timestamp": datetime.utcnow(),
        "price_usd": current_price,
        "two_year_ma_multiplier": {
            "ma_730d": mas.get('ma_730d'),
            "ma_730d_x5": mas.get('ma_730d_x5'),
            "multiplier": current_price / mas['ma_730d'] if mas.get('ma_730d') else None
        },
        "pi_cycle_top": {
            "ma_111d": mas.get('ma_111d'),
            "ma_350d_x2": mas.get('ma_350d_x2')
        },
        "profitable_days": {
            "percentage": profitable_pct
        },
        "note": "Calculated on-the-fly from historical data"
    }


def _get_2y_ma_signal(multiplier: float) -> str:
    """Get signal based on 2-year MA multiplier."""
    if multiplier is None:
        return "unknown"
    if multiplier < 0.5:
        return "strong_buy"
    elif multiplier < 1.0:
        return "buy"
    elif multiplier < 2.0:
        return "neutral"
    elif multiplier < 3.5:
        return "caution"
    else:
        return "sell"


def _get_pi_cycle_description(signal: str) -> str:
    """Get human-readable description for Pi Cycle signal."""
    descriptions = {
        "top_signal": "⚠️ 111-day MA has crossed above 350-day MA × 2 - historically a market top signal",
        "warning": "🟡 MAs are converging - potential top forming",
        "bullish": "🟢 Price above 350-day MA × 2 but MAs not crossed - bullish trend",
        "neutral": "⚪ No significant signals",
        "insufficient_data": "Need more historical data for accurate signal"
    }
    return descriptions.get(signal, "Unknown signal")


def _get_heatmap_color(value: float) -> str:
    """Get color for 200W MA heatmap based on growth rate."""
    if value is None:
        return "#808080"  # Gray
    
    if value < 0.2:
        return "#4a148c"  # Deep purple (cold - undervalued)
    elif value < 0.4:
        return "#1565c0"  # Blue
    elif value < 0.6:
        return "#2e7d32"  # Green
    elif value < 0.8:
        return "#f9a825"  # Yellow/Orange
    else:
        return "#c62828"  # Red (hot - overvalued)


def _get_mvrv_signal(z_score: float) -> str:
    """Get MVRV signal based on Z-score."""
    if z_score is None:
        return "unknown"
    if z_score < -1:
        return "extreme_undervalued"
    elif z_score < 0:
        return "undervalued"
    elif z_score < 1:
        return "fair_value"
    elif z_score < 2:
        return "overvalued"
    else:
        return "extreme_overvalued"


def _get_profitable_days_interpretation(pct: float) -> str:
    """Interpret profitable days percentage."""
    if pct is None:
        return "Insufficient data"
    if pct < 20:
        return "Price is near historical lows - potential accumulation zone"
    elif pct < 40:
        return "Price is below average - may be undervalued"
    elif pct < 60:
        return "Price is around historical average"
    elif pct < 80:
        return "Price is above average - exercise caution"
    else:
        return "Price is near historical highs - potential distribution zone"
