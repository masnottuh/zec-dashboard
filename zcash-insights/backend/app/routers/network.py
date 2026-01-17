"""
Network API Routes
Endpoints for Zcash network metrics
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel

from app.models import get_db, NetworkMetric
from app.services import zcash_rpc, ZcashRPCError

router = APIRouter(prefix="/network", tags=["Network"])


class NetworkInfoResponse(BaseModel):
    """Current network information."""
    block_height: int
    difficulty: float
    hash_rate: float
    hash_rate_formatted: str
    peer_count: int
    chain: str
    verification_progress: float
    size_on_disk: Optional[int] = None
    timestamp: datetime


class MempoolResponse(BaseModel):
    """Mempool information."""
    size: int
    bytes: int
    usage: int
    timestamp: datetime


class PeerInfoResponse(BaseModel):
    """Peer connection summary."""
    total_connections: int
    inbound: int
    outbound: int


class NetworkHistoryResponse(BaseModel):
    """Historical network metric."""
    timestamp: datetime
    block_height: int
    hash_rate: float
    difficulty: float
    peer_count: Optional[int] = None


def format_hashrate(hashrate: float) -> str:
    """Format hash rate with appropriate unit."""
    units = ["Sol/s", "kSol/s", "MSol/s", "GSol/s", "TSol/s"]
    unit_index = 0
    
    while hashrate >= 1000 and unit_index < len(units) - 1:
        hashrate /= 1000
        unit_index += 1
    
    return f"{hashrate:.2f} {units[unit_index]}"


@router.get("/info", response_model=NetworkInfoResponse)
async def get_network_info():
    """
    Get current network information from Zcash node.
    Includes block height, difficulty, hash rate, and peer count.
    """
    try:
        blockchain_info = zcash_rpc.getblockchaininfo()
        hash_rate = zcash_rpc.getnetworkhashps()
        peer_count = zcash_rpc.getconnectioncount()
        
        return NetworkInfoResponse(
            block_height=blockchain_info.get("blocks", 0),
            difficulty=blockchain_info.get("difficulty", 0),
            hash_rate=hash_rate,
            hash_rate_formatted=format_hashrate(hash_rate),
            peer_count=peer_count,
            chain=blockchain_info.get("chain", "main"),
            verification_progress=blockchain_info.get("verificationprogress", 0),
            size_on_disk=blockchain_info.get("size_on_disk"),
            timestamp=datetime.utcnow()
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to fetch network info: {str(e)}")


@router.get("/mempool", response_model=MempoolResponse)
async def get_mempool_info():
    """
    Get current mempool state.
    Shows pending transactions and mempool size.
    """
    try:
        info = zcash_rpc.getmempoolinfo()
        
        return MempoolResponse(
            size=info.get("size", 0),
            bytes=info.get("bytes", 0),
            usage=info.get("usage", 0),
            timestamp=datetime.utcnow()
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/peers", response_model=PeerInfoResponse)
async def get_peer_info():
    """
    Get peer connection summary.
    """
    try:
        peers = zcash_rpc.getpeerinfo()
        
        inbound = sum(1 for p in peers if p.get("inbound", False))
        outbound = len(peers) - inbound
        
        return PeerInfoResponse(
            total_connections=len(peers),
            inbound=inbound,
            outbound=outbound
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/hashrate")
async def get_hashrate_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
    interval: str = Query(default="daily", regex="^(hourly|daily)$")
):
    """
    Get historical hash rate data.
    Returns data formatted for charts.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(NetworkMetric).filter(
        NetworkMetric.timestamp >= cutoff
    ).order_by(NetworkMetric.timestamp).all()
    
    if not metrics:
        # Return current if no history
        try:
            current_hr = zcash_rpc.getnetworkhashps()
            return {
                "labels": [datetime.utcnow().strftime("%Y-%m-%d")],
                "values": [current_hr],
                "formatted": [format_hashrate(current_hr)]
            }
        except:
            return {"labels": [], "values": [], "formatted": []}
    
    return {
        "labels": [m.timestamp.strftime("%Y-%m-%d %H:%M") for m in metrics],
        "values": [m.hash_rate for m in metrics],
        "formatted": [format_hashrate(m.hash_rate) if m.hash_rate else "N/A" for m in metrics]
    }


@router.get("/difficulty")
async def get_difficulty_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get historical difficulty data.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(NetworkMetric).filter(
        NetworkMetric.timestamp >= cutoff
    ).order_by(NetworkMetric.timestamp).all()
    
    if not metrics:
        try:
            current_diff = zcash_rpc.getdifficulty()
            return {
                "labels": [datetime.utcnow().strftime("%Y-%m-%d")],
                "values": [current_diff]
            }
        except:
            return {"labels": [], "values": []}
    
    return {
        "labels": [m.timestamp.strftime("%Y-%m-%d %H:%M") for m in metrics],
        "values": [m.difficulty for m in metrics]
    }


@router.get("/history", response_model=List[NetworkHistoryResponse])
async def get_network_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
    limit: int = Query(default=100, ge=1, le=1000)
):
    """
    Get historical network metrics from database.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(NetworkMetric).filter(
        NetworkMetric.timestamp >= cutoff
    ).order_by(desc(NetworkMetric.timestamp)).limit(limit).all()
    
    return [
        NetworkHistoryResponse(
            timestamp=m.timestamp,
            block_height=m.block_height,
            hash_rate=m.hash_rate or 0,
            difficulty=m.difficulty or 0,
            peer_count=m.peer_count
        )
        for m in reversed(metrics)
    ]
