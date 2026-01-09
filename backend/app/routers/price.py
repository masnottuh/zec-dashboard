"""
Price API Routes
Endpoints for ZEC price data and market metrics
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
import pandas as pd

from app.models import get_db, PriceMetric
from app.services import coingecko

router = APIRouter(prefix="/price", tags=["Price"])


class PriceResponse(BaseModel):
    """Current price response model."""
    price_usd: float
    price_btc: Optional[float] = None
    market_cap_usd: Optional[int] = None
    volume_24h_usd: Optional[int] = None
    price_change_24h: Optional[float] = None
    timestamp: datetime


class HistoricalPriceResponse(BaseModel):
    """Historical price data point."""
    timestamp: datetime
    price_usd: float
    price_btc: Optional[float] = None
    volume_24h_usd: Optional[int] = None


class PriceChartResponse(BaseModel):
    """Price chart data for frontend."""
    labels: List[str]
    prices: List[float]
    volumes: Optional[List[float]] = None
    market_caps: Optional[List[float]] = None


@router.get("", response_model=PriceResponse)
async def get_current_price():
    """
    Get current ZEC price from CoinGecko.
    Returns price in USD and BTC, plus market cap and 24h volume.
    """
    try:
        data = coingecko.get_price()
        
        return PriceResponse(
            price_usd=data.get("usd", 0),
            price_btc=data.get("btc"),
            market_cap_usd=int(data.get("usd_market_cap", 0)) if data.get("usd_market_cap") else None,
            volume_24h_usd=int(data.get("usd_24h_vol", 0)) if data.get("usd_24h_vol") else None,
            price_change_24h=data.get("usd_24h_change"),
            timestamp=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch price: {str(e)}")


@router.get("/history", response_model=List[HistoricalPriceResponse])
async def get_price_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365, description="Number of days of history"),
    limit: int = Query(default=100, ge=1, le=1000)
):
    """
    Get historical price data from database.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(PriceMetric).filter(
        PriceMetric.timestamp >= cutoff
    ).order_by(desc(PriceMetric.timestamp)).limit(limit).all()
    
    return [
        HistoricalPriceResponse(
            timestamp=m.timestamp,
            price_usd=m.price_usd,
            price_btc=m.price_btc,
            volume_24h_usd=m.volume_24h_usd
        )
        for m in reversed(metrics)  # Chronological order
    ]


@router.get("/chart")
async def get_price_chart(
    days: int = Query(default=30, ge=1, le=365, description="Number of days"),
    interval: str = Query(default="daily", regex="^(hourly|daily|weekly)$")
):
    """
    Get price chart data from CoinGecko for frontend visualization.
    Returns data formatted for Chart.js.
    """
    try:
        data = coingecko.get_market_chart(days=days)
        
        prices = data.get("prices", [])
        volumes = data.get("total_volumes", [])
        market_caps = data.get("market_caps", [])
        
        # Format timestamps
        labels = [
            datetime.fromtimestamp(p[0] / 1000).strftime("%Y-%m-%d %H:%M")
            for p in prices
        ]
        
        return PriceChartResponse(
            labels=labels,
            prices=[p[1] for p in prices],
            volumes=[v[1] for v in volumes] if volumes else None,
            market_caps=[m[1] for m in market_caps] if market_caps else None
        )
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch chart data: {str(e)}")


@router.get("/ohlc")
async def get_ohlc_data(
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get OHLC (candlestick) data for trading charts.
    Returns: [[timestamp, open, high, low, close], ...]
    """
    try:
        data = coingecko.get_ohlc(days=days)
        
        # Format for frontend candlestick charts
        formatted = [
            {
                "timestamp": datetime.fromtimestamp(candle[0] / 1000).isoformat(),
                "open": candle[1],
                "high": candle[2],
                "low": candle[3],
                "close": candle[4]
            }
            for candle in data
        ]
        
        return {"ohlc": formatted}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch OHLC data: {str(e)}")


@router.get("/moving-averages")
async def get_moving_averages(
    db: Session = Depends(get_db),
    days: int = Query(default=200, ge=7, le=365)
):
    """
    Calculate moving averages for price data.
    Returns 7-day, 30-day, 50-day, and 200-day MAs.
    """
    try:
        # Fetch from CoinGecko for longer history
        data = coingecko.get_market_chart(days=days)
        prices = data.get("prices", [])
        
        if len(prices) < 7:
            raise HTTPException(status_code=400, detail="Not enough price data")
        
        # Create DataFrame
        df = pd.DataFrame(prices, columns=["timestamp", "price"])
        df["timestamp"] = pd.to_datetime(df["timestamp"], unit="ms")
        df.set_index("timestamp", inplace=True)
        
        # Calculate moving averages
        df["ma_7"] = df["price"].rolling(window=7).mean()
        df["ma_30"] = df["price"].rolling(window=30).mean()
        df["ma_50"] = df["price"].rolling(window=50).mean()
        df["ma_200"] = df["price"].rolling(window=200).mean()
        
        # Get latest values
        latest = df.iloc[-1]
        
        return {
            "current_price": latest["price"],
            "ma_7": latest["ma_7"] if not pd.isna(latest["ma_7"]) else None,
            "ma_30": latest["ma_30"] if not pd.isna(latest["ma_30"]) else None,
            "ma_50": latest["ma_50"] if not pd.isna(latest["ma_50"]) else None,
            "ma_200": latest["ma_200"] if not pd.isna(latest["ma_200"]) else None,
            "timestamp": df.index[-1].isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate MAs: {str(e)}")
