"""
Halving API Router
Provides endpoints for Zcash halving countdown and historical analysis.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import datetime, timedelta

from ..models import get_db, HalvingMetric, NetworkMetric
from ..services.zcash_rpc import ZcashRPCClient
from ..services.external_apis import CoinGeckoAPI

router = APIRouter(prefix="/halving", tags=["Halving"])
rpc = ZcashRPCClient()
coingecko = CoinGeckoAPI()


# ============ ZCASH HALVING CONSTANTS ============

HALVING_INTERVAL = 840000  # blocks between halvings
GENESIS_BLOCK_TIME = datetime(2016, 10, 28)  # Zcash genesis
TARGET_BLOCK_TIME = 75  # seconds

# Historical halvings
HALVINGS = [
    {
        "number": 1,
        "block": 840000,
        "date": datetime(2020, 11, 18),
        "pre_reward": 12.5,
        "post_reward": 6.25,
        "price_at_halving": 62.50,  # Approximate
    },
    {
        "number": 2,
        "block": 1680000,
        "date": datetime(2024, 11, 15),  # Estimated/actual
        "pre_reward": 6.25,
        "post_reward": 3.125,
        "price_at_halving": None,  # Update when known
    },
    {
        "number": 3,
        "block": 2520000,
        "date": None,  # Future - to be estimated
        "pre_reward": 3.125,
        "post_reward": 1.5625,
        "price_at_halving": None,
    }
]


# ============ ENDPOINTS ============

@router.get("/countdown")
async def get_halving_countdown(db: Session = Depends(get_db)):
    """
    Get countdown to the next Zcash halving.
    
    Returns current block height, blocks remaining, estimated date, and more.
    """
    # Try to get from database first
    latest = db.query(HalvingMetric).order_by(
        desc(HalvingMetric.timestamp)
    ).first()
    
    # Also get current block from network
    try:
        blockchain_info = rpc.getblockchaininfo()
        current_height = blockchain_info.get('blocks', 0)
    except:
        current_height = latest.current_block_height if latest else 0
    
    # Determine which halving we're counting to
    next_halving = None
    for halving in HALVINGS:
        if halving['block'] > current_height:
            next_halving = halving
            break
    
    if not next_halving:
        # All known halvings passed, calculate next
        last_halving_block = HALVINGS[-1]['block']
        next_halving_block = last_halving_block + HALVING_INTERVAL
        next_halving = {
            "number": len(HALVINGS) + 1,
            "block": next_halving_block,
            "pre_reward": HALVINGS[-1]['post_reward'],
            "post_reward": HALVINGS[-1]['post_reward'] / 2
        }
    
    # Calculate blocks remaining
    blocks_remaining = next_halving['block'] - current_height
    
    # Estimate time remaining
    seconds_remaining = blocks_remaining * TARGET_BLOCK_TIME
    estimated_date = datetime.utcnow() + timedelta(seconds=seconds_remaining)
    days_remaining = seconds_remaining / 86400
    
    # Get current price
    price_data = coingecko.get_price()
    current_price = price_data.get('usd', 0) if price_data else 0
    
    # Calculate post-halving issuance
    blocks_per_day = 86400 / TARGET_BLOCK_TIME
    post_halving_daily = next_halving['post_reward'] * blocks_per_day
    post_halving_annual = post_halving_daily * 365
    
    # Get circulating supply for inflation calculation
    circulating = price_data.get('usd_market_cap', 0) / current_price if current_price else 0
    current_annual_inflation = (next_halving['pre_reward'] * blocks_per_day * 365) / circulating * 100 if circulating else 0
    post_halving_inflation = post_halving_annual / circulating * 100 if circulating else 0
    
    return {
        "current_block": current_height,
        "next_halving": {
            "halving_number": next_halving['number'],
            "block": next_halving['block'],
            "blocks_remaining": blocks_remaining,
            "estimated_date": estimated_date.isoformat(),
            "days_remaining": round(days_remaining, 2),
            "hours_remaining": round(seconds_remaining / 3600, 2),
            "progress_percentage": round((HALVING_INTERVAL - blocks_remaining) / HALVING_INTERVAL * 100, 2)
        },
        "reward_change": {
            "current_reward": next_halving['pre_reward'],
            "post_halving_reward": next_halving['post_reward'],
            "reduction_percentage": 50
        },
        "issuance_impact": {
            "current_daily_issuance": next_halving['pre_reward'] * blocks_per_day,
            "post_halving_daily_issuance": post_halving_daily,
            "current_annual_inflation_pct": round(current_annual_inflation, 2),
            "post_halving_annual_inflation_pct": round(post_halving_inflation, 2)
        },
        "current_price_usd": current_price
    }


@router.get("/history")
async def get_halving_history():
    """
    Get historical data for all Zcash halvings.
    
    Includes dates, block heights, rewards, and price data.
    """
    history = []
    
    for halving in HALVINGS:
        entry = {
            "halving_number": halving['number'],
            "block": halving['block'],
            "date": halving['date'].isoformat() if halving['date'] else "Future",
            "pre_halving_reward": halving['pre_reward'],
            "post_halving_reward": halving['post_reward'],
            "price_at_halving_usd": halving['price_at_halving'],
            "status": "completed" if halving['date'] and halving['date'] < datetime.utcnow() else "upcoming"
        }
        history.append(entry)
    
    return {
        "total_halvings": len(HALVINGS),
        "completed_halvings": sum(1 for h in HALVINGS if h['date'] and h['date'] < datetime.utcnow()),
        "halving_interval_blocks": HALVING_INTERVAL,
        "history": history
    }


@router.get("/price-impact")
async def get_halving_price_impact(db: Session = Depends(get_db)):
    """
    Analyze historical price impact of Zcash halvings.
    
    Shows price performance before and after halving events.
    """
    completed_halvings = [h for h in HALVINGS if h['date'] and h['date'] < datetime.utcnow()]
    
    if not completed_halvings:
        return {"message": "No completed halvings to analyze"}
    
    # Get current price for comparison
    price_data = coingecko.get_price()
    current_price = price_data.get('usd', 0) if price_data else 0
    
    analysis = []
    for halving in completed_halvings:
        if halving['price_at_halving']:
            entry = {
                "halving_number": halving['number'],
                "date": halving['date'].isoformat(),
                "price_at_halving": halving['price_at_halving'],
                "current_price": current_price,
                "price_change_since_halving_pct": round(
                    (current_price - halving['price_at_halving']) / halving['price_at_halving'] * 100, 2
                ) if halving['price_at_halving'] else None,
                "days_since_halving": (datetime.utcnow() - halving['date']).days
            }
            analysis.append(entry)
    
    return {
        "analysis": analysis,
        "note": "Historical performance is not indicative of future results",
        "halving_theory": {
            "description": "Halvings reduce new supply by 50%, historically associated with price appreciation in cryptocurrency markets",
            "supply_shock": "Miners receive fewer coins for same energy expenditure",
            "market_impact": "Reduced selling pressure from miners over time"
        }
    }


@router.get("/supply-schedule")
async def get_supply_schedule():
    """
    Get Zcash supply emission schedule including all halvings.
    
    Shows how total supply approaches the 21 million cap.
    """
    MAX_SUPPLY = 21_000_000
    INITIAL_REWARD = 12.5  # After slow start
    
    schedule = []
    cumulative_supply = 0
    current_reward = INITIAL_REWARD
    
    for era in range(10):  # Show 10 halving eras
        era_start_block = era * HALVING_INTERVAL
        era_end_block = (era + 1) * HALVING_INTERVAL - 1
        
        if era > 0:
            current_reward = current_reward / 2
        
        era_blocks = HALVING_INTERVAL
        era_supply = era_blocks * current_reward
        cumulative_supply += era_supply
        
        # Time calculations
        era_start_time = GENESIS_BLOCK_TIME + timedelta(seconds=era_start_block * TARGET_BLOCK_TIME)
        era_end_time = GENESIS_BLOCK_TIME + timedelta(seconds=era_end_block * TARGET_BLOCK_TIME)
        
        schedule.append({
            "era": era + 1,
            "block_range": f"{era_start_block:,} - {era_end_block:,}",
            "approximate_dates": f"{era_start_time.year} - {era_end_time.year}",
            "block_reward": current_reward,
            "era_emission": era_supply,
            "cumulative_supply": cumulative_supply,
            "percent_of_max": round(cumulative_supply / MAX_SUPPLY * 100, 2)
        })
        
        if cumulative_supply >= MAX_SUPPLY * 0.999:
            break
    
    return {
        "max_supply": MAX_SUPPLY,
        "emission_schedule": schedule,
        "current_era": next(
            (s['era'] for s in schedule 
             if datetime.utcnow() < GENESIS_BLOCK_TIME + timedelta(seconds=(s['era']) * HALVING_INTERVAL * TARGET_BLOCK_TIME)),
            len(schedule)
        ),
        "supply_model": "Disinflationary - halving every 840,000 blocks (~4 years)"
    }


@router.get("/comparison")
async def get_halving_comparison():
    """
    Compare Zcash halving schedule with Bitcoin.
    """
    return {
        "zcash": {
            "halving_interval_blocks": 840000,
            "target_block_time_seconds": 75,
            "halving_interval_years": "~4 years",
            "max_supply": 21_000_000,
            "current_block_reward": 3.125,
            "genesis_date": "October 28, 2016"
        },
        "bitcoin": {
            "halving_interval_blocks": 210000,
            "target_block_time_seconds": 600,
            "halving_interval_years": "~4 years",
            "max_supply": 21_000_000,
            "current_block_reward": 3.125,
            "genesis_date": "January 3, 2009"
        },
        "comparison_notes": [
            "Both have identical max supply of 21 million",
            "Both halve approximately every 4 years",
            "Zcash has faster block time (75s vs 600s)",
            "Zcash launched 7 years after Bitcoin",
            "Both currently have same block reward (3.125)"
        ]
    }
