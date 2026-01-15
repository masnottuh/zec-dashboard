"""
Market Signals API Router
Provides endpoints for on-chain market signal indicators adapted for Zcash.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, List
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

from ..models import get_db, MarketSignalMetric, HistoricalPrice, ShieldedPoolMetric
from ..services.external_apis import CoinGeckoAPI

router = APIRouter(prefix="/signals", tags=["Market Signals"])
coingecko = CoinGeckoAPI()


# ============ CONSTANTS ============

# Zcash-specific constants
ZCASH_HALVING_INTERVAL = 840000  # blocks
ZCASH_BLOCK_TIME = 75  # seconds (target)
BLOCKS_PER_DAY = 86400 / ZCASH_BLOCK_TIME  # ~1152
BLOCKS_PER_YEAR = BLOCKS_PER_DAY * 365


# ============ ENDPOINTS ============

@router.get("/overview")
async def get_market_signals_overview(db: Session = Depends(get_db)):
    """
    Get overview of all market signals.
    Includes MVRV, NVT, Stock-to-Flow, Puell Multiple, and Zcash-specific metrics.
    """
    latest = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).first()
    
    if not latest:
        return await calculate_current_signals(db)
    
    return {
        "timestamp": latest.timestamp,
        "mvrv": {
            "market_cap": latest.market_cap_usd,
            "realized_cap": latest.realized_cap_usd,
            "ratio": latest.mvrv_ratio,
            "signal": latest.mvrv_signal,
            "interpretation": _get_mvrv_interpretation(latest.mvrv_signal)
        },
        "nvt": {
            "daily_tx_volume": latest.daily_tx_volume_usd,
            "ratio": latest.nvt_ratio,
            "signal": latest.nvt_signal,
            "interpretation": _get_nvt_interpretation(latest.nvt_signal)
        },
        "nvts": {
            "nvt_90d_ma": latest.nvt_90d_ma,
            "ratio": latest.nvts_ratio,
            "signal": latest.nvts_signal,
            "interpretation": _get_nvts_interpretation(latest.nvts_signal)
        },
        "stock_to_flow": {
            "circulating_supply": latest.circulating_supply,
            "annual_inflation": latest.annual_inflation,
            "ratio": latest.stock_to_flow,
            "deflection": latest.stock_to_flow_deflection,
            "interpretation": _get_s2f_interpretation(latest.stock_to_flow_deflection)
        },
        "puell_multiple": {
            "daily_mining_revenue": latest.daily_mining_revenue_usd,
            "ma_365d_revenue": latest.ma_365d_mining_revenue,
            "multiple": latest.puell_multiple,
            "signal": latest.puell_signal,
            "interpretation": _get_puell_interpretation(latest.puell_signal)
        },
        "reserve_risk": {
            "hodl_bank": latest.hodl_bank,
            "risk": latest.reserve_risk,
            "interpretation": _get_reserve_risk_interpretation(latest.reserve_risk)
        },
        "shielded_flow": {
            "inflow_24h": latest.shielded_inflow_24h,
            "outflow_24h": latest.shielded_outflow_24h,
            "net_flow": latest.net_shielded_flow,
            "signal": latest.flow_signal,
            "interpretation": _get_flow_interpretation(latest.flow_signal)
        }
    }


@router.get("/mvrv")
async def get_mvrv_details(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get detailed MVRV (Market Value to Realized Value) data.
    
    MVRV compares market cap to the realized cap (sum of all UTXOs 
    valued at their last-moved price).
    
    Signals:
    - MVRV < 1: Market cap below realized cap (undervalued)
    - MVRV > 3.5: Historically overvalued territory
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No MVRV data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "market_cap": record.market_cap_usd,
            "realized_cap": record.realized_cap_usd,
            "mvrv_ratio": record.mvrv_ratio,
            "signal": record.mvrv_signal
        })
    
    # Calculate statistics
    ratios = [d["mvrv_ratio"] for d in data if d["mvrv_ratio"]]
    
    return {
        "indicator": "mvrv",
        "description": "Market Value to Realized Value ratio",
        "current": data[-1] if data else None,
        "statistics": {
            "mean": np.mean(ratios) if ratios else None,
            "median": np.median(ratios) if ratios else None,
            "min": min(ratios) if ratios else None,
            "max": max(ratios) if ratios else None
        },
        "history": data,
        "thresholds": {
            "undervalued": {"min": 0, "max": 1.0, "color": "#4CAF50"},
            "fair_value": {"min": 1.0, "max": 2.4, "color": "#2196F3"},
            "overvalued": {"min": 2.4, "max": 3.5, "color": "#FF9800"},
            "extreme": {"min": 3.5, "max": None, "color": "#F44336"}
        }
    }


@router.get("/nvt")
async def get_nvt_ratio(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get NVT (Network Value to Transactions) ratio data.
    
    NVT compares market cap to daily transaction volume.
    High NVT suggests the network is overvalued relative to usage.
    
    Note: For Zcash, NVT is less reliable due to shielded transactions.
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No NVT data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "market_cap": record.market_cap_usd,
            "daily_tx_volume": record.daily_tx_volume_usd,
            "nvt_ratio": record.nvt_ratio,
            "signal": record.nvt_signal
        })
    
    return {
        "indicator": "nvt",
        "description": "Network Value to Transactions ratio",
        "current": data[-1] if data else None,
        "history": data,
        "note": "NVT may be less accurate for Zcash due to shielded transaction privacy",
        "thresholds": {
            "undervalued": {"max": 50, "description": "High relative usage"},
            "fair_value": {"min": 50, "max": 90, "description": "Normal usage"},
            "overvalued": {"min": 90, "description": "Low relative usage"}
        }
    }


@router.get("/nvts")
async def get_nvts_ratio(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get NVTS (NVT Signal) ratio data - 90-day moving average variant of NVT.
    
    NVTS smooths out NVT volatility using a 90-day moving average of
    transaction volume, making it more responsive to market bottoms.
    
    Signals:
    - NVTS < 45: Potentially undervalued
    - NVTS 45-150: Normal range  
    - NVTS > 150: Potentially overvalued
    
    Note: For Zcash, this metric includes estimated shielded transaction volume.
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No NVTS data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "market_cap": record.market_cap_usd,
            "daily_tx_volume": record.daily_tx_volume_usd,
            "nvt_90d_ma": record.nvt_90d_ma,
            "nvts_ratio": record.nvts_ratio,
            "nvt_ratio": record.nvt_ratio,  # Include standard NVT for comparison
            "signal": record.nvts_signal
        })
    
    # Calculate statistics
    ratios = [d["nvts_ratio"] for d in data if d["nvts_ratio"]]
    
    return {
        "indicator": "nvts",
        "description": "NVT Signal - 90-day moving average variant of NVT ratio",
        "current": data[-1] if data else None,
        "statistics": {
            "mean": np.mean(ratios) if ratios else None,
            "median": np.median(ratios) if ratios else None,
            "min": min(ratios) if ratios else None,
            "max": max(ratios) if ratios else None
        },
        "history": data,
        "note": "NVTS is more responsive to market bottoms than standard NVT",
        "zcash_note": "Includes estimated value from shielded transactions",
        "thresholds": {
            "undervalued": {"max": 45, "description": "Network may be undervalued", "color": "#4CAF50"},
            "fair_value": {"min": 45, "max": 150, "description": "Normal valuation range", "color": "#2196F3"},
            "overvalued": {"min": 150, "description": "Network may be overvalued", "color": "#F44336"}
        },
        "comparison": {
            "nvt_description": "Standard NVT uses daily tx volume",
            "nvts_description": "NVTS uses 90-day MA of tx volume for smoothing"
        }
    }


@router.get("/stock-to-flow")
async def get_stock_to_flow(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Stock-to-Flow model data for Zcash.
    
    S2F = Circulating Supply / Annual New Issuance
    
    Higher S2F indicates scarcity. Zcash's S2F increases with each halving.
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        # Calculate current S2F
        return await calculate_current_s2f()
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "circulating_supply": record.circulating_supply,
            "annual_inflation": record.annual_inflation,
            "stock_to_flow": record.stock_to_flow,
            "deflection": record.stock_to_flow_deflection
        })
    
    return {
        "indicator": "stock_to_flow",
        "description": "Scarcity metric: Circulating Supply / Annual New Issuance",
        "current": data[-1] if data else None,
        "history": data,
        "halvings": {
            "next_halving_effect": "S2F will approximately double after halving",
            "current_issuance": f"{data[-1]['annual_inflation']:.0f} ZEC/year" if data else None
        }
    }


@router.get("/puell-multiple")
async def get_puell_multiple(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Puell Multiple data.
    
    Puell Multiple = Daily Mining Revenue / 365-day MA of Mining Revenue
    
    Signals:
    - Puell < 0.5: Miners under stress, potential capitulation (buy zone)
    - Puell > 4: Miners profitable, potential selling pressure
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No Puell Multiple data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "daily_revenue": record.daily_mining_revenue_usd,
            "ma_365d_revenue": record.ma_365d_mining_revenue,
            "puell_multiple": record.puell_multiple,
            "signal": record.puell_signal
        })
    
    return {
        "indicator": "puell_multiple",
        "description": "Miner revenue relative to yearly average",
        "current": data[-1] if data else None,
        "history": data,
        "zones": {
            "green_zone": {"max": 0.5, "description": "Miner capitulation - historically good buying"},
            "neutral": {"min": 0.5, "max": 4, "description": "Normal miner profitability"},
            "red_zone": {"min": 4, "description": "Miners very profitable - potential selling"}
        }
    }


@router.get("/reserve-risk")
async def get_reserve_risk(
    days: int = Query(default=365, ge=30, le=2000),
    db: Session = Depends(get_db)
):
    """
    Get Reserve Risk indicator data.
    
    Reserve Risk = Price / HODL Bank
    
    Low Reserve Risk = High confidence among long-term holders
    High Reserve Risk = Potential distribution phase
    """
    history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    if not history:
        raise HTTPException(status_code=404, detail="No Reserve Risk data available")
    
    data = []
    for record in reversed(history):
        data.append({
            "timestamp": record.timestamp,
            "hodl_bank": record.hodl_bank,
            "reserve_risk": record.reserve_risk
        })
    
    return {
        "indicator": "reserve_risk",
        "description": "Long-term holder confidence indicator",
        "current": data[-1] if data else None,
        "history": data,
        "interpretation": {
            "low_risk": "Long-term holders confident - potential accumulation",
            "high_risk": "Long-term holders may be distributing"
        }
    }


@router.get("/shielded-flow")
async def get_shielded_flow_signals(
    days: int = Query(default=90, ge=7, le=365),
    db: Session = Depends(get_db)
):
    """
    Get Shielded Pool Flow Signals (Zcash-specific).
    
    Tracks ZEC flowing into/out of shielded pools.
    - Net inflows: Accumulation behavior
    - Net outflows: Distribution behavior
    """
    # Get from market signals
    signal_history = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).limit(days).all()
    
    # Also get shielded pool data
    pool_history = db.query(ShieldedPoolMetric).order_by(
        desc(ShieldedPoolMetric.timestamp)
    ).limit(days).all()
    
    signal_data = []
    for record in reversed(signal_history):
        signal_data.append({
            "timestamp": record.timestamp,
            "inflow_24h": record.shielded_inflow_24h,
            "outflow_24h": record.shielded_outflow_24h,
            "net_flow": record.net_shielded_flow,
            "signal": record.flow_signal
        })
    
    pool_data = []
    for record in reversed(pool_history):
        pool_data.append({
            "timestamp": record.timestamp,
            "sapling_value": record.sapling_value,
            "orchard_value": record.orchard_value,
            "total_shielded": record.total_shielded,
            "sapling_inflow": record.sapling_inflow_24h,
            "sapling_outflow": record.sapling_outflow_24h,
            "orchard_inflow": record.orchard_inflow_24h,
            "orchard_outflow": record.orchard_outflow_24h
        })
    
    # Calculate summary statistics
    if signal_data:
        net_flows = [d["net_flow"] for d in signal_data if d["net_flow"]]
        avg_flow = np.mean(net_flows) if net_flows else 0
        trend = "accumulation" if avg_flow > 0 else "distribution" if avg_flow < 0 else "neutral"
    else:
        avg_flow = 0
        trend = "unknown"
    
    return {
        "indicator": "shielded_flow",
        "description": "ZEC flow into/out of shielded pools",
        "current": signal_data[-1] if signal_data else None,
        "summary": {
            "period_days": days,
            "average_daily_net_flow": avg_flow,
            "trend": trend
        },
        "flow_history": signal_data,
        "pool_history": pool_data,
        "interpretation": {
            "accumulation": "Net inflows - users moving to privacy (bullish signal)",
            "distribution": "Net outflows - users moving to transparent (potentially bearish)",
            "neutral": "Balanced flows - no clear signal"
        }
    }


# ============ COMPOSITE INDICATORS ============

@router.get("/composite")
async def get_composite_signal(db: Session = Depends(get_db)):
    """
    Get a composite market signal combining multiple indicators.
    
    Combines MVRV, Puell, S2F deflection, and shielded flow
    into a single score from -100 (extreme sell) to +100 (extreme buy).
    """
    latest = db.query(MarketSignalMetric).order_by(
        desc(MarketSignalMetric.timestamp)
    ).first()
    
    if not latest:
        return {"error": "Insufficient data for composite signal"}
    
    scores = []
    weights = []
    components = {}
    
    # MVRV Score (-50 to +50)
    if latest.mvrv_ratio:
        if latest.mvrv_ratio < 1:
            mvrv_score = 50 * (1 - latest.mvrv_ratio)  # 0 to 50
        elif latest.mvrv_ratio > 2.4:
            mvrv_score = -50 * min((latest.mvrv_ratio - 2.4) / 1.1, 1)  # 0 to -50
        else:
            mvrv_score = 0
        scores.append(mvrv_score)
        weights.append(0.3)
        components["mvrv"] = {"score": mvrv_score, "weight": 0.3}
    
    # Puell Multiple Score (-30 to +30)
    if latest.puell_multiple:
        if latest.puell_multiple < 0.5:
            puell_score = 30 * (0.5 - latest.puell_multiple) / 0.5
        elif latest.puell_multiple > 4:
            puell_score = -30 * min((latest.puell_multiple - 4) / 4, 1)
        else:
            puell_score = 0
        scores.append(puell_score)
        weights.append(0.25)
        components["puell"] = {"score": puell_score, "weight": 0.25}
    
    # S2F Deflection Score (-20 to +20)
    if latest.stock_to_flow_deflection:
        if latest.stock_to_flow_deflection < -0.5:
            s2f_score = 20 * min(abs(latest.stock_to_flow_deflection), 1)
        elif latest.stock_to_flow_deflection > 0.5:
            s2f_score = -20 * min(latest.stock_to_flow_deflection, 1)
        else:
            s2f_score = 0
        scores.append(s2f_score)
        weights.append(0.2)
        components["s2f"] = {"score": s2f_score, "weight": 0.2}
    
    # Shielded Flow Score (-25 to +25) - Zcash specific
    if latest.flow_signal:
        flow_scores = {
            "accumulation": 25,
            "neutral": 0,
            "distribution": -25
        }
        flow_score = flow_scores.get(latest.flow_signal, 0)
        scores.append(flow_score)
        weights.append(0.25)
        components["shielded_flow"] = {"score": flow_score, "weight": 0.25}
    
    # Calculate weighted composite
    if scores and weights:
        total_weight = sum(weights)
        composite = sum(s * w for s, w in zip(scores, weights)) / total_weight
    else:
        composite = 0
    
    # Determine signal
    if composite > 40:
        signal = "strong_buy"
    elif composite > 15:
        signal = "buy"
    elif composite > -15:
        signal = "neutral"
    elif composite > -40:
        signal = "sell"
    else:
        signal = "strong_sell"
    
    return {
        "timestamp": latest.timestamp,
        "composite_score": round(composite, 2),
        "signal": signal,
        "components": components,
        "scale": {
            "strong_buy": {"min": 40, "max": 100},
            "buy": {"min": 15, "max": 40},
            "neutral": {"min": -15, "max": 15},
            "sell": {"min": -40, "max": -15},
            "strong_sell": {"min": -100, "max": -40}
        },
        "note": "Composite indicator combines MVRV, Puell Multiple, S2F deflection, and shielded pool flows"
    }


# ============ INTERNAL HELPERS ============

async def calculate_current_signals(db: Session) -> dict:
    """Calculate current market signals from scratch."""
    price_data = coingecko.get_price()
    if not price_data:
        return {"error": "Could not fetch price data"}
    
    current_price = price_data.get('usd', 0)
    market_cap = price_data.get('usd_market_cap', 0)
    
    # Calculate basic S2F
    circulating_supply = market_cap / current_price if current_price else 0
    current_block_reward = 3.125  # Post-second halving
    blocks_per_year = BLOCKS_PER_YEAR
    annual_issuance = current_block_reward * blocks_per_year
    s2f = circulating_supply / annual_issuance if annual_issuance else 0
    
    return {
        "timestamp": datetime.utcnow(),
        "mvrv": {"note": "Requires realized cap data from on-chain analysis"},
        "nvt": {"note": "Requires transaction volume data"},
        "stock_to_flow": {
            "circulating_supply": circulating_supply,
            "annual_inflation": annual_issuance,
            "ratio": s2f
        },
        "note": "Some indicators require historical data accumulation"
    }


async def calculate_current_s2f():
    """Calculate current Stock-to-Flow."""
    price_data = coingecko.get_price()
    if not price_data:
        return {"error": "Could not fetch price data"}
    
    current_price = price_data.get('usd', 0)
    market_cap = price_data.get('usd_market_cap', 0)
    
    circulating_supply = market_cap / current_price if current_price else 0
    current_block_reward = 3.125  # ZEC per block
    annual_issuance = current_block_reward * BLOCKS_PER_YEAR
    s2f = circulating_supply / annual_issuance if annual_issuance else 0
    
    # S2F model price (simplified)
    s2f_model_price = np.exp(-1.84) * (s2f ** 3.36) if s2f > 0 else 0
    deflection = (current_price - s2f_model_price) / s2f_model_price if s2f_model_price else 0
    
    return {
        "indicator": "stock_to_flow",
        "current": {
            "circulating_supply": circulating_supply,
            "annual_inflation": annual_issuance,
            "stock_to_flow": s2f,
            "model_price": s2f_model_price,
            "actual_price": current_price,
            "deflection": deflection
        },
        "history": []
    }


def _get_mvrv_interpretation(signal: str) -> str:
    interpretations = {
        "undervalued": "🟢 Market cap below realized cap - historically good buying opportunity",
        "fair": "🟡 Market fairly valued relative to realized cap",
        "overvalued": "🔴 Market cap significantly above realized cap - exercise caution"
    }
    return interpretations.get(signal, "Unknown signal")


def _get_nvt_interpretation(signal: str) -> str:
    interpretations = {
        "undervalued": "🟢 High network usage relative to market cap",
        "fair": "🟡 Network usage proportional to market cap",
        "overvalued": "🔴 Low network usage relative to market cap"
    }
    return interpretations.get(signal, "Unknown signal")


def _get_nvts_interpretation(signal: str) -> str:
    """Interpretation for NVTS (90-day MA variant of NVT)."""
    interpretations = {
        "undervalued": "🟢 NVTS below 45 - network potentially undervalued based on smoothed tx volume",
        "fair": "🟡 NVTS in normal range (45-150) - fair valuation",
        "overvalued": "🔴 NVTS above 150 - network potentially overvalued relative to smoothed usage"
    }
    return interpretations.get(signal, "Unknown signal")


def _get_s2f_interpretation(deflection: float) -> str:
    if deflection is None:
        return "Insufficient data"
    if deflection < -0.5:
        return "🟢 Price significantly below S2F model - potential undervaluation"
    elif deflection < 0:
        return "🟡 Price slightly below S2F model"
    elif deflection < 0.5:
        return "🟡 Price slightly above S2F model"
    else:
        return "🔴 Price significantly above S2F model - potential overvaluation"


def _get_puell_interpretation(signal: str) -> str:
    interpretations = {
        "capitulation": "🟢 Miner stress - historically excellent buying opportunity",
        "healthy": "🟡 Normal miner profitability",
        "overheated": "🔴 Miners very profitable - potential selling pressure"
    }
    return interpretations.get(signal, "Unknown signal")


def _get_reserve_risk_interpretation(risk: float) -> str:
    if risk is None:
        return "Insufficient data"
    if risk < 0.0001:
        return "🟢 Very low risk - strong long-term holder confidence"
    elif risk < 0.001:
        return "🟡 Normal risk levels"
    else:
        return "🔴 Elevated risk - long-term holders may be distributing"


def _get_flow_interpretation(signal: str) -> str:
    interpretations = {
        "accumulation": "🟢 Net inflows to shielded pools - privacy adoption increasing",
        "neutral": "🟡 Balanced flows between transparent and shielded",
        "distribution": "🔴 Net outflows from shielded pools - potential selling"
    }
    return interpretations.get(signal, "Unknown signal")
