"""
Detailed Network Router for Zcash Insights
Provides transaction rates, output values, mempool statistics, UTXO data, and address analytics.
Equivalent to blockchain.com's Network Activity section with Zcash privacy metrics.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func as sql_func
from typing import Optional, List
from datetime import datetime, timedelta
import pandas as pd

from ..models import get_db, DetailedNetworkMetric
from ..services.zcash_rpc import ZcashRPCClient as ZcashRPC

router = APIRouter(prefix="/detailed-network", tags=["Detailed Network Activity"])


@router.get("/current")
async def get_current_network_activity(db: Session = Depends(get_db)):
    """Get current detailed network activity metrics."""
    latest = db.query(DetailedNetworkMetric).order_by(
        desc(DetailedNetworkMetric.timestamp)
    ).first()
    
    if not latest:
        # Return basic data from RPC
        rpc = ZcashRPC()
        try:
            mempool_info = rpc.call('getmempoolinfo')
            blockchain_info = rpc.get_blockchain_info()
            
            return {
                "mempool": {
                    "tx_count": mempool_info.get('size', 0),
                    "size_bytes": mempool_info.get('bytes', 0),
                    "usage_bytes": mempool_info.get('usage', 0),
                    "min_fee": mempool_info.get('mempoolminfee', 0),
                },
                "blockchain": {
                    "blocks": blockchain_info.get('blocks', 0),
                    "difficulty": blockchain_info.get('difficulty', 0),
                },
                "data_source": "rpc_live"
            }
        except Exception as e:
            return {
                "error": str(e),
                "message": "Unable to fetch network info. Zcash node may be unavailable."
            }
    
    return {
        "timestamp": latest.timestamp,
        "transaction_rate": {
            "per_second": latest.tx_rate_per_second,
            "per_minute": latest.tx_rate_per_minute,
            "per_hour": latest.tx_rate_per_hour,
            "peak_24h": latest.peak_tx_rate_24h,
        },
        "output_value": {
            "total_zec": latest.output_value_zec,
            "total_usd": latest.output_value_usd,
            "transparent_zec": latest.transparent_output_zec,
            "shielded_zec": latest.shielded_output_zec,
        },
        "mempool": {
            "tx_count": latest.mempool_tx_count,
            "tx_count_change_1h": latest.mempool_tx_count_change_1h,
            "size_bytes": latest.mempool_size_bytes,
            "growth_rate_bps": latest.mempool_size_growth_rate,
            "total_fees_zec": latest.mempool_total_fees,
            "bytes_per_fee_level": latest.mempool_bytes_per_fee_level,
            "min_fee_rate": latest.mempool_min_fee_rate,
            "max_fee_rate": latest.mempool_max_fee_rate,
            "median_fee_rate": latest.mempool_median_fee_rate,
        },
        "utxo_notes": {
            "utxo_count": latest.utxo_count,
            "utxo_set_size_bytes": latest.utxo_set_size_bytes,
            "sapling_notes": latest.sapling_notes_count,
            "orchard_notes": latest.orchard_notes_count,
            "total_notes": latest.total_notes_count,
        },
        "transactions": {
            "excluding_popular": latest.tx_excluding_popular,
            "popular_addresses_pct": latest.popular_addresses_tx_pct,
        },
        "estimated_value": {
            "total_zec": latest.estimated_tx_value_zec,
            "total_usd": latest.estimated_tx_value_usd,
            "real_value_zec": latest.estimated_real_value_zec,
            "real_value_usd": latest.estimated_real_value_usd,
        },
        "addresses": {
            "unique_senders": latest.unique_senders_24h,
            "unique_receivers": latest.unique_receivers_24h,
            "reuse_pct": latest.address_reuse_pct,
        },
        "privacy": {
            "fully_shielded_pct": latest.fully_shielded_tx_pct,
            "transparent_only_pct": latest.transparent_only_tx_pct,
            "z_to_z_count": latest.z_to_z_tx_count,
            "t_to_z_count": latest.t_to_z_tx_count,
            "z_to_t_count": latest.z_to_t_tx_count,
        },
        "data_source": "database"
    }


@router.get("/transaction-rate")
async def get_transaction_rate_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get transaction rate per second over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "tx_per_second": [m.tx_rate_per_second for m in metrics],
        "tx_per_minute": [m.tx_rate_per_minute for m in metrics],
        "tx_per_hour": [m.tx_rate_per_hour for m in metrics],
        "peak_24h": [m.peak_tx_rate_24h for m in metrics],
        "period_days": days,
        "avg_tx_per_second": (
            sum((m.tx_rate_per_second or 0) for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/output-value")
async def get_output_value_history(
    days: int = Query(default=30, ge=1, le=365),
    currency: str = Query(default="both", regex="^(zec|usd|both)$"),
    db: Session = Depends(get_db)
):
    """Get output value per day over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    result = {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "period_days": days
    }
    
    if currency in ["zec", "both"]:
        result["output_value_zec"] = [m.output_value_zec for m in metrics]
        result["transparent_output_zec"] = [m.transparent_output_zec for m in metrics]
        result["shielded_output_zec"] = [m.shielded_output_zec for m in metrics]
    
    if currency in ["usd", "both"]:
        result["output_value_usd"] = [m.output_value_usd for m in metrics]
    
    return result


@router.get("/mempool")
async def get_mempool_current(db: Session = Depends(get_db)):
    """Get current mempool status."""
    latest = db.query(DetailedNetworkMetric).order_by(
        desc(DetailedNetworkMetric.timestamp)
    ).first()
    
    # Also try to get live RPC data
    rpc = ZcashRPC()
    live_data = None
    try:
        mempool_info = rpc.call('getmempoolinfo')
        live_data = {
            "tx_count": mempool_info.get('size', 0),
            "size_bytes": mempool_info.get('bytes', 0),
            "usage_bytes": mempool_info.get('usage', 0),
            "min_fee": mempool_info.get('mempoolminfee', 0),
            "max_mempool_bytes": mempool_info.get('maxmempool', 0),
        }
    except:
        pass
    
    return {
        "live": live_data,
        "historical": {
            "tx_count": latest.mempool_tx_count if latest else None,
            "tx_count_change_1h": latest.mempool_tx_count_change_1h if latest else None,
            "size_bytes": latest.mempool_size_bytes if latest else None,
            "growth_rate_bps": latest.mempool_size_growth_rate if latest else None,
            "total_fees_zec": latest.mempool_total_fees if latest else None,
            "bytes_per_fee_level": latest.mempool_bytes_per_fee_level if latest else None,
            "timestamp": latest.timestamp if latest else None,
        },
        "note": "Live data from RPC, historical from database"
    }


@router.get("/mempool/history")
async def get_mempool_history(
    days: int = Query(default=7, ge=1, le=30),
    db: Session = Depends(get_db)
):
    """Get mempool statistics over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "tx_count": [m.mempool_tx_count for m in metrics],
        "size_bytes": [m.mempool_size_bytes for m in metrics],
        "size_kb": [m.mempool_size_bytes / 1024 if m.mempool_size_bytes else None for m in metrics],
        "total_fees_zec": [m.mempool_total_fees for m in metrics],
        "growth_rate_bps": [m.mempool_size_growth_rate for m in metrics],
        "period_days": days,
        "avg_tx_count": (
            sum((m.mempool_tx_count or 0) for m in metrics) / len(metrics)
            if metrics else None
        )
    }


@router.get("/mempool/fee-distribution")
async def get_mempool_fee_distribution(db: Session = Depends(get_db)):
    """Get current mempool transaction distribution by fee level."""
    latest = db.query(DetailedNetworkMetric).order_by(
        desc(DetailedNetworkMetric.timestamp)
    ).first()
    
    if not latest or not latest.mempool_bytes_per_fee_level:
        return {
            "fee_levels": [],
            "bytes_per_level": {},
            "min_fee_rate": None,
            "max_fee_rate": None,
            "median_fee_rate": None,
            "note": "Fee distribution data not available"
        }
    
    return {
        "fee_levels": list(latest.mempool_bytes_per_fee_level.keys()),
        "bytes_per_level": latest.mempool_bytes_per_fee_level,
        "min_fee_rate": latest.mempool_min_fee_rate,
        "max_fee_rate": latest.mempool_max_fee_rate,
        "median_fee_rate": latest.mempool_median_fee_rate,
        "timestamp": latest.timestamp,
        "note": "Fee rate in ZEC per kB"
    }


@router.get("/utxo")
async def get_utxo_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get UTXO set and shielded notes count over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "utxo_count": [m.utxo_count for m in metrics],
        "utxo_set_size_mb": [
            m.utxo_set_size_bytes / (1024 * 1024) if m.utxo_set_size_bytes else None 
            for m in metrics
        ],
        "sapling_notes": [m.sapling_notes_count for m in metrics],
        "orchard_notes": [m.orchard_notes_count for m in metrics],
        "total_notes": [m.total_notes_count for m in metrics],
        "period_days": days,
        "note": "Zcash has both UTXOs (transparent) and notes (shielded)"
    }


@router.get("/transactions-excluding-popular")
async def get_transactions_excluding_popular(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get transaction count excluding popular addresses (exchanges, pools)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "tx_excluding_popular": [m.tx_excluding_popular for m in metrics],
        "popular_addresses_tx_pct": [m.popular_addresses_tx_pct for m in metrics],
        "period_days": days,
        "note": "Excludes transactions involving known exchange and mining pool addresses"
    }


@router.get("/estimated-value")
async def get_estimated_value_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get estimated transaction value over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "estimated_value_zec": [m.estimated_tx_value_zec for m in metrics],
        "estimated_value_usd": [m.estimated_tx_value_usd for m in metrics],
        "real_value_zec": [m.estimated_real_value_zec for m in metrics],
        "real_value_usd": [m.estimated_real_value_usd for m in metrics],
        "period_days": days,
        "note": "Real value excludes estimated change outputs"
    }


@router.get("/addresses")
async def get_address_activity_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get address activity statistics over time."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "unique_senders": [m.unique_senders_24h for m in metrics],
        "unique_receivers": [m.unique_receivers_24h for m in metrics],
        "address_reuse_pct": [m.address_reuse_pct for m in metrics],
        "period_days": days,
        "note": "For transparent addresses only; shielded addresses are not publicly trackable"
    }


@router.get("/privacy-breakdown")
async def get_privacy_breakdown_history(
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Get privacy transaction breakdown over time (Zcash-specific)."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.isoformat() for m in metrics],
        "fully_shielded_pct": [m.fully_shielded_tx_pct for m in metrics],
        "transparent_only_pct": [m.transparent_only_tx_pct for m in metrics],
        "z_to_z_count": [m.z_to_z_tx_count for m in metrics],
        "t_to_z_count": [m.t_to_z_tx_count for m in metrics],
        "z_to_t_count": [m.z_to_t_tx_count for m in metrics],
        "period_days": days,
        "transaction_types": {
            "z_to_z": "Fully shielded (sender & receiver private)",
            "t_to_z": "Shielding (transparent to shielded)",
            "z_to_t": "Deshielding (shielded to transparent)",
            "t_to_t": "Transparent (like Bitcoin)",
        }
    }


@router.get("/summary")
async def get_detailed_network_summary(db: Session = Depends(get_db)):
    """Get comprehensive network activity summary."""
    latest = db.query(DetailedNetworkMetric).order_by(
        desc(DetailedNetworkMetric.timestamp)
    ).first()
    
    # Get 24h ago for comparison
    yesterday = datetime.utcnow() - timedelta(days=1)
    yesterday_metric = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp <= yesterday
    ).order_by(desc(DetailedNetworkMetric.timestamp)).first()
    
    def safe_get(obj, attr, default=None):
        return getattr(obj, attr, default) if obj else default
    
    def calc_change(current_val, previous_val):
        if current_val is not None and previous_val is not None and previous_val != 0:
            return ((current_val - previous_val) / previous_val) * 100
        return None
    
    return {
        "transaction_rate": {
            "current_per_sec": safe_get(latest, 'tx_rate_per_second'),
            "current_per_hour": safe_get(latest, 'tx_rate_per_hour'),
            "peak_24h": safe_get(latest, 'peak_tx_rate_24h'),
        },
        "output_value": {
            "total_zec": safe_get(latest, 'output_value_zec'),
            "total_usd": safe_get(latest, 'output_value_usd'),
            "change_24h_pct": calc_change(
                safe_get(latest, 'output_value_zec'),
                safe_get(yesterday_metric, 'output_value_zec')
            ),
        },
        "mempool": {
            "tx_count": safe_get(latest, 'mempool_tx_count'),
            "size_kb": safe_get(latest, 'mempool_size_bytes', 0) / 1024 if latest else None,
            "total_fees": safe_get(latest, 'mempool_total_fees'),
        },
        "utxo_notes": {
            "utxo_count": safe_get(latest, 'utxo_count'),
            "sapling_notes": safe_get(latest, 'sapling_notes_count'),
            "orchard_notes": safe_get(latest, 'orchard_notes_count'),
        },
        "privacy": {
            "fully_shielded_pct": safe_get(latest, 'fully_shielded_tx_pct'),
            "transparent_pct": safe_get(latest, 'transparent_only_tx_pct'),
            "z_to_z_24h": safe_get(latest, 'z_to_z_tx_count'),
        },
        "addresses": {
            "unique_senders": safe_get(latest, 'unique_senders_24h'),
            "unique_receivers": safe_get(latest, 'unique_receivers_24h'),
        },
        "timestamp": latest.timestamp if latest else None
    }


@router.get("/export")
async def export_detailed_network(
    format: str = Query(default="json", regex="^(json|csv)$"),
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """Export detailed network data in JSON or CSV format."""
    since = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(DetailedNetworkMetric).filter(
        DetailedNetworkMetric.timestamp >= since
    ).order_by(DetailedNetworkMetric.timestamp).all()
    
    data = [{
        "timestamp": m.timestamp.isoformat(),
        "tx_rate_per_second": m.tx_rate_per_second,
        "output_value_zec": m.output_value_zec,
        "output_value_usd": m.output_value_usd,
        "mempool_tx_count": m.mempool_tx_count,
        "mempool_size_bytes": m.mempool_size_bytes,
        "utxo_count": m.utxo_count,
        "sapling_notes": m.sapling_notes_count,
        "orchard_notes": m.orchard_notes_count,
        "fully_shielded_pct": m.fully_shielded_tx_pct,
        "transparent_only_pct": m.transparent_only_tx_pct,
        "z_to_z_count": m.z_to_z_tx_count,
        "unique_senders": m.unique_senders_24h,
        "unique_receivers": m.unique_receivers_24h,
    } for m in metrics]
    
    if format == "csv":
        if not data:
            return {"csv": "timestamp,tx_rate_per_second,output_value_zec,mempool_tx_count\n"}
        df = pd.DataFrame(data)
        return {"csv": df.to_csv(index=False), "rows": len(data)}
    
    return {"data": data, "format": "json", "rows": len(data)}
