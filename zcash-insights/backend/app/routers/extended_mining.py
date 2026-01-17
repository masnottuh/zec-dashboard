"""
Extended Mining Router for Zcash Insights
Provides hashrate distribution, fee metrics, miner revenue, and cost analysis.
Equivalent to blockchain.com's Mining section with Zcash-specific dev fund metrics.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func as sql_func
from typing import Optional, List
from datetime import datetime, timedelta
import pandas as pd

from ..models import get_db, ExtendedMiningMetric
from ..services.zcash_rpc import ZcashRPCClient as ZcashRPC

router = APIRouter(prefix="/extended-mining", tags=["Extended Mining"])


@router.get("/current")
async def get_current_mining_metrics(db: Session = Depends(get_db)):
    """Get current extended mining metrics."""
    latest = db.query(ExtendedMiningMetric).order_by(
        desc(ExtendedMiningMetric.timestamp)
    ).first()
    
    if not latest:
        # Return basic data from RPC
        rpc = ZcashRPC()
        try:
            mining_info = rpc.get_mining_info()
            blockchain_info = rpc.get_blockchain_info()
            
            network_hashrate = mining_info.get('networkhashps', 0)
            hashrate_unit = "H/s"
            hashrate_display = network_hashrate
            
            if network_hashrate >= 1e12:
                hashrate_unit = "TH/s"
                hashrate_display = network_hashrate / 1e12
            elif network_hashrate >= 1e9:
                hashrate_unit = "GH/s"
                hashrate_display = network_hashrate / 1e9
            elif network_hashrate >= 1e6:
                hashrate_unit = "MH/s"
                hashrate_display = network_hashrate / 1e6
            
            return {
                "network_hashrate": hashrate_display,
                "hashrate_unit": hashrate_unit,
                "hashrate_raw": network_hashrate,
                "difficulty": blockchain_info.get('difficulty', 0),
                "blocks_mined_24h": mining_info.get('blocks', 0),
                "data_source": "rpc_live"
            }
        except Exception as e:
            return {
                "error": str(e),
                "message": "Unable to fetch mining info. Zcash node may be unavailable."
            }
    
    return {
        "timestamp": latest.timestamp,
        "hashrate_distribution": latest.hashrate_distribution,
        "total_network_hashrate": latest.total_network_hashrate,
        "hashrate_unit": latest.hashrate_unit,
        "hashrate_change_24h_pct": latest.hashrate_change_24h,
        "hashrate_change_7d_pct": latest.hashrate_change_7d,
        "hashrate_change_30d_pct": latest.hashrate_change_30d,
        "fees": {
            "total_tx_fees_zec": latest.total_tx_fees_zec,
            "total_tx_fees_usd": latest.total_tx_fees_usd,
            "fees_per_tx_zec": latest.fees_per_tx_zec,
            "fees_per_tx_usd": latest.fees_per_tx_usd,
            "median_fee_zec": latest.median_fee_zec,
            "median_fee_usd": latest.median_fee_usd,
        },
        "cost_metrics": {
            "cost_pct_of_tx_volume": latest.cost_pct_of_tx_volume,
            "cost_per_tx_zec": latest.cost_per_tx_zec,
            "cost_per_tx_usd": latest.cost_per_tx_usd,
        },
        "revenue": {
            "block_rewards_zec": latest.block_rewards_zec,
            "block_rewards_usd": latest.block_rewards_usd,
            "total_mining_revenue_zec": latest.total_mining_revenue_zec,
            "total_mining_revenue_usd": latest.total_mining_revenue_usd,
            "dev_fund_allocation_zec": latest.dev_fund_allocation_zec,
            "dev_fund_allocation_usd": latest.dev_fund_allocation_usd,
            "miner_actual_revenue_zec": latest.miner_actual_revenue_zec,
            "miner_actual_revenue_usd": latest.miner_actual_revenue_usd,
        },
        "revenue_per_hash": latest.revenue_per_hash,
        "blocks_mined_24h": latest.blocks_mined_24h,
        "empty_blocks_24h": latest.empty_blocks_24h,
        "avg_block_reward": latest.avg_block_reward,
        "data_source": "database"
    }


@router.get("/hashrate-distribution")
async def get_hashrate_distribution(db: Session = Depends(get_db)):
    """Get current hashrate distribution by mining pool (for pie chart)."""
    latest = db.query(ExtendedMiningMetric).order_by(
        desc(ExtendedMiningMetric.timestamp)
    ).first()
    
    if not latest or not latest.hashrate_distribution:
        # Return example structure
        return {
            "distribution": {
                "Unknown": 100.0
            },
            "total_hashrate": 0,
            "hashrate_unit": "GH/s",
            "timestamp": None,
            "note": "Pool distribution data not yet available. Zcash mining is primarily done by individual miners and smaller pools."
        }
    
    return {
        "distribution": latest.hashrate_distribution,
        "total_hashrate": latest.total_network_hashrate,
        "hashrate_unit": latest.hashrate_unit,
        "timestamp": latest.timestamp
    }


@router.get("/hashrate-history")
async def get_hashrate_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get network hashrate over time (for line chart)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "hashrate": [m.total_network_hashrate for m in metrics],
        "hashrate_unit": metrics[-1].hashrate_unit if metrics else "GH/s",
        "period_days": days,
        "min_hashrate": min((m.total_network_hashrate or 0) for m in metrics) if metrics else None,
        "max_hashrate": max((m.total_network_hashrate or 0) for m in metrics) if metrics else None,
        "avg_hashrate": sum((m.total_network_hashrate or 0) for m in metrics) / len(metrics) if metrics else None
    }


@router.get("/hashrate-distribution-history")
async def get_hashrate_distribution_history(
    days: int = Query(default=30, ge=1, le=90),
    db: Session = Depends(get_db)
):
    """Get hashrate distribution over time (for stacked area chart)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    # Collect all unique pool names
    all_pools = set()
    for m in metrics:
        if m.hashrate_distribution:
            all_pools.update(m.hashrate_distribution.keys())
    
    # Build series for each pool
    pool_series = {pool: [] for pool in all_pools}
    for m in metrics:
        dist = m.hashrate_distribution or {}
        for pool in all_pools:
            pool_series[pool].append(dist.get(pool, 0))
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "pools": list(all_pools),
        "series": pool_series,
        "period_days": days
    }


@router.get("/transaction-fees")
async def get_transaction_fees_history(
    days: int = Query(default=30, ge=1, le=365),
    currency: str = Query(default="both", regex="^(zec|usd|both)$"),
    db: Session = Depends(get_db)
):
    """Get total transaction fees over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    result = {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "period_days": days
    }
    
    if currency in ["zec", "both"]:
        result["total_fees_zec"] = [m.total_tx_fees_zec for m in metrics]
    if currency in ["usd", "both"]:
        result["total_fees_usd"] = [m.total_tx_fees_usd for m in metrics]
    
    # Add summary stats
    if metrics:
        if currency in ["zec", "both"]:
            result["avg_daily_fees_zec"] = sum((m.total_tx_fees_zec or 0) for m in metrics) / len(metrics)
        if currency in ["usd", "both"]:
            result["avg_daily_fees_usd"] = sum((m.total_tx_fees_usd or 0) for m in metrics) / len(metrics)
    
    return result


@router.get("/fees-per-transaction")
async def get_fees_per_transaction_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get fees per transaction over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "fees_per_tx_zec": [m.fees_per_tx_zec for m in metrics],
        "fees_per_tx_usd": [m.fees_per_tx_usd for m in metrics],
        "median_fee_zec": [m.median_fee_zec for m in metrics],
        "median_fee_usd": [m.median_fee_usd for m in metrics],
        "period_days": days,
        "note": "Zcash fees are typically very low compared to Bitcoin"
    }


@router.get("/cost-metrics")
async def get_cost_metrics_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get cost metrics over time (cost % of tx volume, cost per tx)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "cost_pct_of_tx_volume": [m.cost_pct_of_tx_volume for m in metrics],
        "cost_per_tx_zec": [m.cost_per_tx_zec for m in metrics],
        "cost_per_tx_usd": [m.cost_per_tx_usd for m in metrics],
        "period_days": days,
        "avg_cost_pct": (
            sum((m.cost_pct_of_tx_volume or 0) for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/miner-revenue")
async def get_miner_revenue_history(
    days: int = Query(default=30, ge=1, le=365),
    include_dev_fund: bool = Query(default=True),
    db: Session = Depends(get_db)
):
    """Get miner revenue over time (block rewards + fees, with dev fund breakdown)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    result = {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "block_rewards_zec": [m.block_rewards_zec for m in metrics],
        "block_rewards_usd": [m.block_rewards_usd for m in metrics],
        "fee_revenue_zec": [m.total_tx_fees_zec for m in metrics],
        "fee_revenue_usd": [m.total_tx_fees_usd for m in metrics],
        "total_revenue_zec": [m.total_mining_revenue_zec for m in metrics],
        "total_revenue_usd": [m.total_mining_revenue_usd for m in metrics],
        "period_days": days,
    }
    
    if include_dev_fund:
        result["dev_fund_zec"] = [m.dev_fund_allocation_zec for m in metrics]
        result["dev_fund_usd"] = [m.dev_fund_allocation_usd for m in metrics]
        result["miner_actual_zec"] = [m.miner_actual_revenue_zec for m in metrics]
        result["miner_actual_usd"] = [m.miner_actual_revenue_usd for m in metrics]
        result["dev_fund_note"] = "Dev fund receives 20% of block reward until Nov 2024"
    
    return result


@router.get("/dev-fund")
async def get_dev_fund_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get Zcash dev fund allocation over time (Zcash-specific)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "dev_fund_zec": [m.dev_fund_allocation_zec for m in metrics],
        "dev_fund_usd": [m.dev_fund_allocation_usd for m in metrics],
        "total_block_reward_zec": [m.block_rewards_zec for m in metrics],
        "miner_share_zec": [m.miner_actual_revenue_zec for m in metrics],
        "period_days": days,
        "dev_fund_percentage": 20,  # Current dev fund %
        "dev_fund_recipients": {
            "Major Grants": "8%",
            "ECC": "7%", 
            "Zcash Foundation": "5%"
        },
        "note": "Dev fund allocation from block rewards (NU5, active until Nov 2024)"
    }


@router.get("/revenue-per-hash")
async def get_revenue_per_hash_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get revenue per hash over time (mining profitability indicator)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "revenue_per_hash": [m.revenue_per_hash for m in metrics],
        "period_days": days,
        "avg_revenue_per_hash": (
            sum((m.revenue_per_hash or 0) for m in metrics) / len(metrics)
            if metrics else None
        ),
        "note": "Higher values indicate more profitable mining conditions"
    }


@router.get("/block-statistics")
async def get_block_statistics_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get block mining statistics over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "blocks_mined_24h": [m.blocks_mined_24h for m in metrics],
        "empty_blocks_24h": [m.empty_blocks_24h for m in metrics],
        "avg_block_reward": [m.avg_block_reward for m in metrics],
        "period_days": days,
        "target_blocks_per_day": 1152,  # 24*60*60/75 = 1152
        "empty_block_pct": (
            sum((m.empty_blocks_24h or 0) for m in metrics) / 
            sum((m.blocks_mined_24h or 1) for m in metrics) * 100
            if metrics else None
        )
    }


@router.get("/summary")
async def get_extended_mining_summary(db: Session = Depends(get_db)):
    """Get comprehensive extended mining summary."""
    latest = db.query(ExtendedMiningMetric).order_by(
        desc(ExtendedMiningMetric.timestamp)
    ).first()
    
    # Get 24h ago for comparison
    yesterday = datetime.utcnow() - timedelta(days=1)
    yesterday_metric = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp <= yesterday
    ).order_by(desc(ExtendedMiningMetric.timestamp)).first()
    
    def safe_get(obj, attr, default=None):
        return getattr(obj, attr, default) if obj else default
    
    return {
        "hashrate": {
            "current": safe_get(latest, 'total_network_hashrate'),
            "unit": safe_get(latest, 'hashrate_unit', 'GH/s'),
            "change_24h_pct": safe_get(latest, 'hashrate_change_24h'),
            "change_7d_pct": safe_get(latest, 'hashrate_change_7d'),
            "distribution": safe_get(latest, 'hashrate_distribution'),
        },
        "fees_24h": {
            "total_zec": safe_get(latest, 'total_tx_fees_zec'),
            "total_usd": safe_get(latest, 'total_tx_fees_usd'),
            "per_tx_zec": safe_get(latest, 'fees_per_tx_zec'),
            "per_tx_usd": safe_get(latest, 'fees_per_tx_usd'),
            "median_zec": safe_get(latest, 'median_fee_zec'),
        },
        "revenue_24h": {
            "total_zec": safe_get(latest, 'total_mining_revenue_zec'),
            "total_usd": safe_get(latest, 'total_mining_revenue_usd'),
            "block_rewards_zec": safe_get(latest, 'block_rewards_zec'),
            "dev_fund_zec": safe_get(latest, 'dev_fund_allocation_zec'),
            "miner_actual_zec": safe_get(latest, 'miner_actual_revenue_zec'),
        },
        "blocks": {
            "mined_24h": safe_get(latest, 'blocks_mined_24h'),
            "empty_24h": safe_get(latest, 'empty_blocks_24h'),
            "avg_reward": safe_get(latest, 'avg_block_reward'),
        },
        "cost_efficiency": {
            "cost_pct_volume": safe_get(latest, 'cost_pct_of_tx_volume'),
            "cost_per_tx_usd": safe_get(latest, 'cost_per_tx_usd'),
        },
        "timestamp": latest.timestamp if latest else None
    }


@router.get("/export")
async def export_extended_mining(
    format: str = Query(default="json", regex="^(json|csv)$"),
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Export extended mining data in JSON or CSV format."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(ExtendedMiningMetric).filter(
        ExtendedMiningMetric.timestamp >= since
    ).order_by(ExtendedMiningMetric.timestamp).all()
    
    data = [{
        "timestamp": m.timestamp.isoformat(),
        "network_hashrate": m.total_network_hashrate,
        "hashrate_unit": m.hashrate_unit,
        "total_tx_fees_zec": m.total_tx_fees_zec,
        "total_tx_fees_usd": m.total_tx_fees_usd,
        "fees_per_tx_zec": m.fees_per_tx_zec,
        "fees_per_tx_usd": m.fees_per_tx_usd,
        "block_rewards_zec": m.block_rewards_zec,
        "total_mining_revenue_zec": m.total_mining_revenue_zec,
        "dev_fund_zec": m.dev_fund_allocation_zec,
        "miner_actual_zec": m.miner_actual_revenue_zec,
        "blocks_mined_24h": m.blocks_mined_24h,
        "cost_pct_of_tx_volume": m.cost_pct_of_tx_volume,
    } for m in metrics]
    
    if format == "csv":
        if not data:
            return {"csv": "timestamp,network_hashrate,hashrate_unit,total_tx_fees_zec\n"}
        df = pd.DataFrame(data)
        return {"csv": df.to_csv(index=False), "rows": len(data)}
    
    return {"data": data, "format": "json", "rows": len(data)}
