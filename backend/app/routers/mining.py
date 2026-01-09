"""
Mining API Routes
Endpoints for Zcash mining statistics and profitability
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel

from app.models import get_db, MiningMetric, NetworkMetric
from app.services import zcash_rpc, coingecko, ZcashRPCError

router = APIRouter(prefix="/mining", tags=["Mining"])


# Zcash constants
BLOCK_REWARD = 3.125  # Current block reward (after halving)
BLOCK_TIME_TARGET = 75  # Target block time in seconds
BLOCKS_PER_DAY = 24 * 60 * 60 / BLOCK_TIME_TARGET  # ~1152 blocks/day


class MiningInfoResponse(BaseModel):
    """Current mining information."""
    hash_rate: float
    hash_rate_formatted: str
    difficulty: float
    block_reward: float
    blocks_per_day: float
    network_sol_per_day: float
    timestamp: datetime


class MiningProfitabilityResponse(BaseModel):
    """Mining profitability calculation."""
    hash_rate_input: float  # User's hash rate in Sol/s
    daily_zec: float
    daily_usd: float
    monthly_zec: float
    monthly_usd: float
    yearly_zec: float
    yearly_usd: float
    zec_price_usd: float
    network_hash_rate: float
    difficulty: float
    timestamp: datetime
    note: str


class MiningHistoryResponse(BaseModel):
    """Historical mining metrics."""
    timestamp: datetime
    hash_rate: float
    difficulty: float
    block_time_avg: Optional[float] = None


class MiningChartResponse(BaseModel):
    """Mining chart data."""
    labels: List[str]
    hash_rates: List[float]
    difficulties: List[float]


def format_hashrate(hashrate: float) -> str:
    """Format hash rate with appropriate unit."""
    units = ["Sol/s", "kSol/s", "MSol/s", "GSol/s", "TSol/s"]
    unit_index = 0
    
    while hashrate >= 1000 and unit_index < len(units) - 1:
        hashrate /= 1000
        unit_index += 1
    
    return f"{hashrate:.2f} {units[unit_index]}"


@router.get("/info", response_model=MiningInfoResponse)
async def get_mining_info():
    """
    Get current mining statistics.
    Includes network hash rate, difficulty, and block reward info.
    """
    try:
        mining_info = zcash_rpc.getmininginfo()
        network_hashrate = zcash_rpc.getnetworkhashps()
        
        return MiningInfoResponse(
            hash_rate=network_hashrate,
            hash_rate_formatted=format_hashrate(network_hashrate),
            difficulty=mining_info.get("difficulty", 0),
            block_reward=BLOCK_REWARD,
            blocks_per_day=BLOCKS_PER_DAY,
            network_sol_per_day=network_hashrate * 86400,  # Daily solutions
            timestamp=datetime.utcnow()
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/profitability", response_model=MiningProfitabilityResponse)
async def calculate_profitability(
    hashrate: float = Query(..., gt=0, description="Your hash rate in Sol/s"),
    electricity_cost: Optional[float] = Query(default=None, ge=0, description="Electricity cost per kWh in USD"),
    power_consumption: Optional[float] = Query(default=None, ge=0, description="Miner power consumption in Watts")
):
    """
    Calculate mining profitability based on your hash rate.
    
    Zcash uses Equihash algorithm. Hash rate is measured in Sol/s (solutions per second).
    Common mining hardware:
    - Antminer Z15: ~420 kSol/s
    - Innosilicon A9++: ~140 kSol/s
    """
    try:
        # Get current network stats
        network_hashrate = zcash_rpc.getnetworkhashps()
        difficulty = zcash_rpc.getdifficulty()
        
        # Get current ZEC price
        price_data = coingecko.get_price()
        zec_price = price_data.get("usd", 0)
        
        # Calculate rewards
        # Your share of network = your_hashrate / network_hashrate
        # Daily ZEC = (your_share * blocks_per_day * block_reward)
        
        if network_hashrate > 0:
            share = hashrate / network_hashrate
            daily_zec = share * BLOCKS_PER_DAY * BLOCK_REWARD
        else:
            daily_zec = 0
        
        daily_usd = daily_zec * zec_price
        monthly_zec = daily_zec * 30
        monthly_usd = daily_usd * 30
        yearly_zec = daily_zec * 365
        yearly_usd = daily_usd * 365
        
        # Calculate electricity costs if provided
        note = "Estimated rewards before pool fees and electricity costs."
        if electricity_cost is not None and power_consumption is not None:
            daily_kwh = (power_consumption / 1000) * 24
            daily_electricity_cost = daily_kwh * electricity_cost
            daily_profit = daily_usd - daily_electricity_cost
            note = f"Daily electricity cost: ${daily_electricity_cost:.2f}. Net profit: ${daily_profit:.2f}/day"
        
        return MiningProfitabilityResponse(
            hash_rate_input=hashrate,
            daily_zec=daily_zec,
            daily_usd=daily_usd,
            monthly_zec=monthly_zec,
            monthly_usd=monthly_usd,
            yearly_zec=yearly_zec,
            yearly_usd=yearly_usd,
            zec_price_usd=zec_price,
            network_hash_rate=network_hashrate,
            difficulty=difficulty,
            timestamp=datetime.utcnow(),
            note=note
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Failed to calculate: {str(e)}")


@router.get("/difficulty")
async def get_difficulty_info():
    """
    Get current difficulty and related statistics.
    """
    try:
        difficulty = zcash_rpc.getdifficulty()
        blockchain_info = zcash_rpc.getblockchaininfo()
        
        return {
            "current_difficulty": difficulty,
            "block_height": blockchain_info.get("blocks", 0),
            "timestamp": datetime.utcnow().isoformat(),
            "note": "Zcash difficulty adjusts every block based on network hash rate."
        }
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/blocks/recent")
async def get_recent_mined_blocks(
    limit: int = Query(default=10, ge=1, le=50)
):
    """
    Get recently mined blocks with mining details.
    """
    try:
        block_count = zcash_rpc.getblockcount()
        blocks = []
        
        for height in range(block_count, max(block_count - limit, -1), -1):
            block_hash = zcash_rpc.getblockhash(height)
            block = zcash_rpc.getblock(block_hash, 1)
            
            # Calculate time since last block
            time_since_prev = None
            if block.get("previousblockhash"):
                prev_block = zcash_rpc.getblock(block["previousblockhash"], 1)
                time_since_prev = block["time"] - prev_block["time"]
            
            blocks.append({
                "height": height,
                "hash": block_hash,
                "timestamp": datetime.fromtimestamp(block["time"]).isoformat(),
                "difficulty": block["difficulty"],
                "nonce": block["nonce"],
                "tx_count": len(block.get("tx", [])),
                "size": block["size"],
                "time_since_previous": time_since_prev
            })
        
        return {"blocks": blocks}
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/history", response_model=List[MiningHistoryResponse])
async def get_mining_history(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
    limit: int = Query(default=100, ge=1, le=500)
):
    """
    Get historical mining metrics.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    metrics = db.query(MiningMetric).filter(
        MiningMetric.timestamp >= cutoff
    ).order_by(desc(MiningMetric.timestamp)).limit(limit).all()
    
    return [
        MiningHistoryResponse(
            timestamp=m.timestamp,
            hash_rate=m.hash_rate or 0,
            difficulty=m.difficulty or 0,
            block_time_avg=m.block_time_avg
        )
        for m in reversed(metrics)
    ]


@router.get("/chart", response_model=MiningChartResponse)
async def get_mining_chart(
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get mining chart data for visualization.
    Returns hash rate and difficulty over time.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    
    # Try to get from mining metrics first
    metrics = db.query(MiningMetric).filter(
        MiningMetric.timestamp >= cutoff
    ).order_by(MiningMetric.timestamp).all()
    
    if not metrics:
        # Fall back to network metrics
        metrics = db.query(NetworkMetric).filter(
            NetworkMetric.timestamp >= cutoff
        ).order_by(NetworkMetric.timestamp).all()
    
    if not metrics:
        # Return current values if no history
        try:
            hashrate = zcash_rpc.getnetworkhashps()
            difficulty = zcash_rpc.getdifficulty()
            return MiningChartResponse(
                labels=[datetime.utcnow().strftime("%Y-%m-%d")],
                hash_rates=[hashrate],
                difficulties=[difficulty]
            )
        except:
            return MiningChartResponse(labels=[], hash_rates=[], difficulties=[])
    
    return MiningChartResponse(
        labels=[m.timestamp.strftime("%Y-%m-%d %H:%M") for m in metrics],
        hash_rates=[m.hash_rate or 0 for m in metrics],
        difficulties=[m.difficulty or 0 for m in metrics]
    )


@router.get("/block-times")
async def get_block_times(
    blocks: int = Query(default=100, ge=10, le=1000)
):
    """
    Analyze recent block times.
    Shows distribution of block mining times vs target (75 seconds).
    """
    try:
        block_count = zcash_rpc.getblockcount()
        times = []
        
        prev_time = None
        for height in range(block_count, max(block_count - blocks, 0), -1):
            block_hash = zcash_rpc.getblockhash(height)
            block = zcash_rpc.getblock(block_hash, 1)
            
            if prev_time is not None:
                block_time = prev_time - block["time"]
                times.append(block_time)
            
            prev_time = block["time"]
        
        if not times:
            return {"error": "Not enough blocks"}
        
        import statistics
        
        return {
            "sample_size": len(times),
            "target_time": BLOCK_TIME_TARGET,
            "average_time": statistics.mean(times),
            "median_time": statistics.median(times),
            "min_time": min(times),
            "max_time": max(times),
            "std_deviation": statistics.stdev(times) if len(times) > 1 else 0,
            "blocks_faster_than_target": sum(1 for t in times if t < BLOCK_TIME_TARGET),
            "blocks_slower_than_target": sum(1 for t in times if t > BLOCK_TIME_TARGET)
        }
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")
