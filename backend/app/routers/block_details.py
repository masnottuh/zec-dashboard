"""
Block Details Router for Zcash Insights
Provides blockchain size, block statistics, transaction counts, and confirmation times.
Equivalent to blockchain.com's Block Details section.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func as sql_func
from typing import Optional, List
from datetime import datetime, timedelta
import pandas as pd

from ..models import get_db, BlockDetailMetric
from ..services.zcash_rpc import ZcashRPCClient as ZcashRPC

router = APIRouter(prefix="/block-details", tags=["Block Details"])


@router.get("/current")
async def get_current_block_details(db: Session = Depends(get_db)):
    """Get current block details metrics."""
    latest = db.query(BlockDetailMetric).order_by(
        desc(BlockDetailMetric.timestamp)
    ).first()
    
    if not latest:
        # Return calculated data from RPC
        rpc = ZcashRPC()
        try:
            blockchain_info = rpc.get_blockchain_info()
            block_count = blockchain_info.get('blocks', 0)
            size_on_disk = blockchain_info.get('size_on_disk', 0)
            
            return {
                "blockchain_size_bytes": size_on_disk,
                "blockchain_size_mb": size_on_disk / (1024 * 1024),
                "blockchain_size_gb": size_on_disk / (1024 * 1024 * 1024),
                "total_blocks": block_count,
                "avg_block_size_bytes": size_on_disk / block_count if block_count > 0 else 0,
                "avg_transactions_per_block": None,
                "total_transactions_all_time": None,
                "median_confirmation_time": None,
                "avg_confirmation_time": None,
                "data_source": "rpc_live"
            }
        except Exception as e:
            return {
                "error": str(e),
                "message": "Unable to fetch block details. Zcash node may be unavailable."
            }
    
    return {
        "timestamp": latest.timestamp,
        "blockchain_size_bytes": latest.blockchain_size_bytes,
        "blockchain_size_mb": latest.blockchain_size_mb,
        "blockchain_size_gb": latest.blockchain_size_mb / 1024 if latest.blockchain_size_mb else None,
        "blockchain_size_growth_24h_mb": latest.blockchain_size_growth_24h,
        "avg_block_size_bytes": latest.avg_block_size_bytes,
        "avg_block_size_mb": latest.avg_block_size_mb,
        "avg_transactions_per_block": latest.avg_transactions_per_block,
        "max_transactions_per_block": latest.max_transactions_per_block,
        "min_transactions_per_block": latest.min_transactions_per_block,
        "avg_payments_per_block": latest.avg_payments_per_block,
        "total_payments_24h": latest.total_payments_24h,
        "total_transactions_all_time": latest.total_transactions_all_time,
        "total_transactions_24h": latest.total_transactions_24h,
        "total_transactions_7d": latest.total_transactions_7d,
        "total_transactions_30d": latest.total_transactions_30d,
        "median_confirmation_time_seconds": latest.median_confirmation_time,
        "avg_confirmation_time_seconds": latest.avg_confirmation_time,
        "confirmation_time_std": latest.confirmation_time_std,
        "avg_block_interval_seconds": latest.avg_block_interval,
        "target_block_interval": 75,  # Zcash target
        "data_source": "database"
    }


@router.get("/blockchain-size")
async def get_blockchain_size_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get blockchain size growth over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    if not metrics:
        return {
            "labels": [],
            "blockchain_size_mb": [],
            "blockchain_size_gb": [],
            "daily_growth_mb": [],
            "message": "No historical data available"
        }
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "blockchain_size_mb": [m.blockchain_size_mb for m in metrics],
        "blockchain_size_gb": [m.blockchain_size_mb / 1024 if m.blockchain_size_mb else None for m in metrics],
        "daily_growth_mb": [m.blockchain_size_growth_24h for m in metrics],
        "period_days": days,
        "start_size_gb": metrics[0].blockchain_size_mb / 1024 if metrics[0].blockchain_size_mb else None,
        "end_size_gb": metrics[-1].blockchain_size_mb / 1024 if metrics[-1].blockchain_size_mb else None,
        "total_growth_gb": (
            (metrics[-1].blockchain_size_mb - metrics[0].blockchain_size_mb) / 1024
            if metrics[-1].blockchain_size_mb and metrics[0].blockchain_size_mb else None
        )
    }


@router.get("/average-block-size")
async def get_average_block_size_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get average block size over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "avg_block_size_bytes": [m.avg_block_size_bytes for m in metrics],
        "avg_block_size_kb": [m.avg_block_size_bytes / 1024 if m.avg_block_size_bytes else None for m in metrics],
        "period_days": days,
        "avg_over_period": (
            sum(m.avg_block_size_bytes or 0 for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/transactions-per-block")
async def get_transactions_per_block_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get average transactions per block over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "avg_transactions_per_block": [m.avg_transactions_per_block for m in metrics],
        "max_transactions_per_block": [m.max_transactions_per_block for m in metrics],
        "min_transactions_per_block": [m.min_transactions_per_block for m in metrics],
        "period_days": days,
        "overall_avg": (
            sum(m.avg_transactions_per_block or 0 for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/payments-per-block")
async def get_payments_per_block_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get average payments (outputs minus change) per block over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "avg_payments_per_block": [m.avg_payments_per_block for m in metrics],
        "total_payments_24h": [m.total_payments_24h for m in metrics],
        "period_days": days
    }


@router.get("/total-transactions")
async def get_total_transactions_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get total transaction count over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "total_all_time": [m.total_transactions_all_time for m in metrics],
        "daily_transactions": [m.total_transactions_24h for m in metrics],
        "weekly_transactions": [m.total_transactions_7d for m in metrics],
        "monthly_transactions": [m.total_transactions_30d for m in metrics],
        "period_days": days,
        "latest_total": metrics[-1].total_transactions_all_time if metrics else None
    }


@router.get("/confirmation-time")
async def get_confirmation_time_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get median and average confirmation time over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "median_confirmation_time_seconds": [m.median_confirmation_time for m in metrics],
        "avg_confirmation_time_seconds": [m.avg_confirmation_time for m in metrics],
        "confirmation_time_std": [m.confirmation_time_std for m in metrics],
        "period_days": days,
        "target_time_seconds": 75 * 2,  # 2 blocks for typical confirmation
        "overall_median": (
            sum(m.median_confirmation_time or 0 for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/block-interval")
async def get_block_interval_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get average block interval over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "avg_block_interval_seconds": [m.avg_block_interval for m in metrics],
        "period_days": days,
        "target_interval_seconds": 75,  # Zcash target
        "overall_avg": (
            sum(m.avg_block_interval or 0 for m in metrics) / len(metrics)
            if metrics else None
        ),
        "blocks_per_day_target": 24 * 60 * 60 / 75,  # ~1152 blocks/day
    }


@router.get("/summary")
async def get_block_details_summary(db: Session = Depends(get_db)):
    """Get comprehensive block details summary."""
    # Get latest metrics
    latest = db.query(BlockDetailMetric).order_by(
        desc(BlockDetailMetric.timestamp)
    ).first()
    
    # Get 24h ago for comparison
    yesterday = datetime.utcnow() - timedelta(days=1)
    yesterday_metric = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp <= yesterday
    ).order_by(desc(BlockDetailMetric.timestamp)).first()
    
    # Get 7d ago for weekly comparison
    week_ago = datetime.utcnow() - timedelta(days=7)
    week_ago_metric = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp <= week_ago
    ).order_by(desc(BlockDetailMetric.timestamp)).first()
    
    def calculate_change(current, previous, attr):
        if current and previous:
            curr_val = getattr(current, attr)
            prev_val = getattr(previous, attr)
            if curr_val is not None and prev_val is not None and prev_val != 0:
                return ((curr_val - prev_val) / prev_val) * 100
        return None
    
    return {
        "current": {
            "blockchain_size_gb": latest.blockchain_size_mb / 1024 if latest and latest.blockchain_size_mb else None,
            "avg_block_size_kb": latest.avg_block_size_bytes / 1024 if latest and latest.avg_block_size_bytes else None,
            "avg_tx_per_block": latest.avg_transactions_per_block if latest else None,
            "total_transactions": latest.total_transactions_all_time if latest else None,
            "median_conf_time_sec": latest.median_confirmation_time if latest else None,
            "avg_block_interval_sec": latest.avg_block_interval if latest else None,
        },
        "changes_24h": {
            "blockchain_size_pct": calculate_change(latest, yesterday_metric, 'blockchain_size_mb'),
            "avg_block_size_pct": calculate_change(latest, yesterday_metric, 'avg_block_size_bytes'),
            "tx_per_block_pct": calculate_change(latest, yesterday_metric, 'avg_transactions_per_block'),
        },
        "changes_7d": {
            "blockchain_size_pct": calculate_change(latest, week_ago_metric, 'blockchain_size_mb'),
            "avg_block_size_pct": calculate_change(latest, week_ago_metric, 'avg_block_size_bytes'),
            "tx_per_block_pct": calculate_change(latest, week_ago_metric, 'avg_transactions_per_block'),
        },
        "zcash_specifics": {
            "target_block_interval_sec": 75,
            "blocks_per_day": 1152,
            "blocks_per_halving": 1051200,
        },
        "timestamp": latest.timestamp if latest else None
    }


@router.get("/export")
async def export_block_details(
    format: str = Query(default="json", regex="^(json|csv)$"),
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Export block details data in JSON or CSV format."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(BlockDetailMetric).filter(
        BlockDetailMetric.timestamp >= since
    ).order_by(BlockDetailMetric.timestamp).all()
    
    data = [{
        "timestamp": m.timestamp.isoformat(),
        "blockchain_size_mb": m.blockchain_size_mb,
        "avg_block_size_bytes": m.avg_block_size_bytes,
        "avg_transactions_per_block": m.avg_transactions_per_block,
        "avg_payments_per_block": m.avg_payments_per_block,
        "total_transactions_24h": m.total_transactions_24h,
        "median_confirmation_time": m.median_confirmation_time,
        "avg_confirmation_time": m.avg_confirmation_time,
        "avg_block_interval": m.avg_block_interval,
    } for m in metrics]
    
    if format == "csv":
        if not data:
            return {"csv": "timestamp,blockchain_size_mb,avg_block_size_bytes,avg_transactions_per_block\n"}
        df = pd.DataFrame(data)
        return {"csv": df.to_csv(index=False), "rows": len(data)}
    
    return {"data": data, "format": "json", "rows": len(data)}
