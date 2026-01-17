"""
Shielded Pool API Routes
Endpoints for Zcash privacy pool metrics (Sprout, Sapling, Orchard)
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from typing import List, Optional, Dict
from datetime import datetime, timedelta
from pydantic import BaseModel

from app.models import get_db, ShieldedPoolMetric, PrivacyAdoptionMetric
from app.services import zcash_rpc, ZcashRPCError

router = APIRouter(prefix="/shielded", tags=["Shielded Pools"])


class ShieldedPoolResponse(BaseModel):
    """Current shielded pool values."""
    sprout: Optional[float] = None
    sapling: Optional[float] = None
    orchard: Optional[float] = None
    total_shielded: float
    transparent_supply: Optional[float] = None
    shielded_percentage: Optional[float] = None
    timestamp: datetime


class PoolHistoryResponse(BaseModel):
    """Historical pool value."""
    timestamp: datetime
    pool_name: str
    chain_value: float
    value_delta: Optional[float] = None


class PrivacyIndexResponse(BaseModel):
    """Privacy adoption metrics."""
    privacy_adoption_index: float
    shielded_ratio: float
    shielded_value_ratio: float
    orchard_adoption_rate: Optional[float] = None
    timestamp: datetime
    description: str


class PoolChartResponse(BaseModel):
    """Pool data for charts."""
    labels: List[str]
    sprout: List[float]
    sapling: List[float]
    orchard: List[float]
    total: List[float]


# Zcash total supply constants (approximate, for calculations)
# Total supply cap is 21 million ZEC
ZCASH_SUPPLY_CAP = 21_000_000
CURRENT_ESTIMATED_SUPPLY = 16_500_000  # Approximate circulating supply as of 2026


@router.get("/pools", response_model=ShieldedPoolResponse)
async def get_shielded_pools():
    """
    Get current values in all shielded pools.
    
    Zcash has three shielded pools:
    - Sprout: Original shielded pool (deprecated)
    - Sapling: Current main shielded pool
    - Orchard: Newest pool with improved privacy (NU5)
    """
    try:
        pools = zcash_rpc.get_shielded_pool_values()
        
        sprout = pools.get("sprout", 0)
        sapling = pools.get("sapling", 0)
        orchard = pools.get("orchard", 0)
        total_shielded = sprout + sapling + orchard
        
        # Calculate shielded percentage of supply
        shielded_pct = (total_shielded / CURRENT_ESTIMATED_SUPPLY) * 100 if CURRENT_ESTIMATED_SUPPLY > 0 else None
        transparent = CURRENT_ESTIMATED_SUPPLY - total_shielded if CURRENT_ESTIMATED_SUPPLY > total_shielded else None
        
        return ShieldedPoolResponse(
            sprout=sprout if sprout > 0 else None,
            sapling=sapling,
            orchard=orchard,
            total_shielded=total_shielded,
            transparent_supply=transparent,
            shielded_percentage=shielded_pct,
            timestamp=datetime.utcnow()
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch pool data: {str(e)}")


@router.get("/pools/{pool_name}")
async def get_specific_pool(pool_name: str):
    """
    Get current value for a specific shielded pool.
    Pool names: sprout, sapling, orchard
    """
    pool_name = pool_name.lower()
    if pool_name not in ["sprout", "sapling", "orchard"]:
        raise HTTPException(status_code=400, detail="Invalid pool name. Use: sprout, sapling, or orchard")
    
    try:
        pools = zcash_rpc.get_shielded_pool_values()
        value = pools.get(pool_name, 0)
        
        return {
            "pool": pool_name,
            "value": value,
            "timestamp": datetime.utcnow().isoformat()
        }
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/history", response_model=List[PoolHistoryResponse])
async def get_pool_history(
    db: Session = Depends(get_db),
    pool_name: Optional[str] = Query(default=None, description="Filter by pool: sprout, sapling, orchard"),
    days: int = Query(default=30, ge=1, le=365),
    limit: int = Query(default=100, ge=1, le=1000)
):
    """
    Get historical shielded pool values.
    Shows how much ZEC is in each shielded pool over time.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    query = db.query(ShieldedPoolMetric).filter(
        ShieldedPoolMetric.timestamp >= cutoff
    )
    
    if pool_name:
        pool_name = pool_name.lower()
        if pool_name not in ["sprout", "sapling", "orchard"]:
            raise HTTPException(status_code=400, detail="Invalid pool name")
        query = query.filter(ShieldedPoolMetric.pool_name == pool_name)
    
    metrics = query.order_by(desc(ShieldedPoolMetric.timestamp)).limit(limit).all()
    
    return [
        PoolHistoryResponse(
            timestamp=m.timestamp,
            pool_name=m.pool_name,
            chain_value=m.chain_value,
            value_delta=m.value_delta
        )
        for m in reversed(metrics)
    ]


@router.get("/chart", response_model=PoolChartResponse)
async def get_pool_chart(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get shielded pool chart data.
    Returns data formatted for stacked area charts.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    # Get all pool metrics grouped by timestamp
    metrics = db.query(ShieldedPoolMetric).filter(
        ShieldedPoolMetric.timestamp >= cutoff
    ).order_by(ShieldedPoolMetric.timestamp).all()
    
    if not metrics:
        return PoolChartResponse(
            labels=[],
            sprout=[],
            sapling=[],
            orchard=[],
            total=[]
        )
    
    # Group by timestamp (approximate to hour)
    data_points: Dict[str, Dict[str, float]] = {}
    
    for m in metrics:
        ts_key = m.timestamp.strftime("%Y-%m-%d %H:00")
        if ts_key not in data_points:
            data_points[ts_key] = {"sprout": 0, "sapling": 0, "orchard": 0}
        data_points[ts_key][m.pool_name] = m.chain_value
    
    labels = sorted(data_points.keys())
    
    return PoolChartResponse(
        labels=labels,
        sprout=[data_points[l].get("sprout", 0) for l in labels],
        sapling=[data_points[l].get("sapling", 0) for l in labels],
        orchard=[data_points[l].get("orchard", 0) for l in labels],
        total=[
            data_points[l].get("sprout", 0) + 
            data_points[l].get("sapling", 0) + 
            data_points[l].get("orchard", 0)
            for l in labels
        ]
    )


@router.get("/flows")
async def get_shielded_flows(
    db: Session = Depends(get_db),
    days: int = Query(default=7, ge=1, le=90)
):
    """
    Get shielded pool inflows/outflows over time.
    
    Privacy Note: We can only track aggregate changes to shielded pools.
    Individual shielded transaction amounts are not visible.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    # Get pool deltas
    metrics = db.query(
        ShieldedPoolMetric.pool_name,
        func.sum(ShieldedPoolMetric.value_delta).label("total_flow")
    ).filter(
        ShieldedPoolMetric.timestamp >= cutoff,
        ShieldedPoolMetric.value_delta.isnot(None)
    ).group_by(ShieldedPoolMetric.pool_name).all()
    
    flows = {m.pool_name: m.total_flow for m in metrics}
    
    return {
        "period_days": days,
        "flows": {
            "sprout": flows.get("sprout", 0),
            "sapling": flows.get("sapling", 0),
            "orchard": flows.get("orchard", 0),
            "net_total": sum(flows.values()) if flows else 0
        },
        "note": "Positive values indicate net inflows to shielded pools"
    }


@router.get("/privacy-index", response_model=PrivacyIndexResponse)
async def get_privacy_adoption_index(
    db: Session = Depends(get_db)
):
    """
    Get Privacy Adoption Index - custom metric tracking Zcash privacy usage.
    
    The index is calculated as:
    - Shielded ratio: % of transactions using shielded addresses
    - Value ratio: % of ZEC supply in shielded pools
    - Orchard adoption: % of new shielded activity using Orchard
    
    Higher values indicate better privacy adoption.
    """
    # Get latest privacy metric
    latest = db.query(PrivacyAdoptionMetric).order_by(
        desc(PrivacyAdoptionMetric.timestamp)
    ).first()
    
    if not latest:
        # Calculate from current data
        try:
            pools = zcash_rpc.get_shielded_pool_values()
            total_shielded = sum(pools.values())
            shielded_value_ratio = (total_shielded / CURRENT_ESTIMATED_SUPPLY) * 100
            
            # Simple index based on shielded supply
            privacy_index = shielded_value_ratio * 2  # Scale factor
            
            return PrivacyIndexResponse(
                privacy_adoption_index=min(privacy_index, 100),
                shielded_ratio=0,  # Would need transaction analysis
                shielded_value_ratio=shielded_value_ratio,
                orchard_adoption_rate=pools.get("orchard", 0) / total_shielded * 100 if total_shielded > 0 else 0,
                timestamp=datetime.utcnow(),
                description="Privacy Adoption Index based on shielded pool values. Higher is better."
            )
        except Exception as e:
            raise HTTPException(status_code=503, detail=str(e))
    
    return PrivacyIndexResponse(
        privacy_adoption_index=latest.privacy_adoption_index,
        shielded_ratio=latest.shielded_ratio,
        shielded_value_ratio=latest.shielded_value_ratio,
        orchard_adoption_rate=latest.orchard_adoption_rate,
        timestamp=latest.timestamp,
        description="Privacy Adoption Index based on transaction patterns and pool values."
    )


@router.get("/privacy-index/history")
async def get_privacy_index_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get historical Privacy Adoption Index values.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(PrivacyAdoptionMetric).filter(
        PrivacyAdoptionMetric.timestamp >= cutoff
    ).order_by(PrivacyAdoptionMetric.timestamp).all()
    
    return {
        "labels": [m.timestamp.strftime("%Y-%m-%d") for m in metrics],
        "index_values": [m.privacy_adoption_index for m in metrics],
        "shielded_ratios": [m.shielded_ratio for m in metrics],
        "value_ratios": [m.shielded_value_ratio for m in metrics]
    }
