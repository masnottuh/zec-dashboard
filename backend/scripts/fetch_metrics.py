"""
Data Fetcher Script
Collects metrics from Zcash node and external APIs, stores in database.
Run this periodically via cron or APScheduler.
"""
import sys
import os
from datetime import datetime
import logging

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.models import (
    SessionLocal, 
    PriceMetric, 
    NetworkMetric, 
    ShieldedPoolMetric,
    MiningMetric,
    PrivacyAdoptionMetric
)
from app.services import zcash_rpc, coingecko, ZcashRPCError

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Constants
CURRENT_ESTIMATED_SUPPLY = 16_500_000


def fetch_price_metrics(db: Session) -> bool:
    """Fetch and store price metrics from CoinGecko."""
    try:
        logger.info("Fetching price metrics...")
        data = coingecko.get_price()
        
        metric = PriceMetric(
            timestamp=datetime.utcnow(),
            price_usd=data.get("usd", 0),
            price_btc=data.get("btc"),
            market_cap_usd=int(data.get("usd_market_cap", 0)) if data.get("usd_market_cap") else None,
            volume_24h_usd=int(data.get("usd_24h_vol", 0)) if data.get("usd_24h_vol") else None,
            price_change_24h=data.get("usd_24h_change")
        )
        
        db.add(metric)
        db.commit()
        logger.info(f"Price metrics saved: ${data.get('usd', 0):.2f}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to fetch price metrics: {e}")
        db.rollback()
        return False


def fetch_network_metrics(db: Session) -> bool:
    """Fetch and store network metrics from Zcash node."""
    try:
        logger.info("Fetching network metrics...")
        
        blockchain_info = zcash_rpc.getblockchaininfo()
        network_hashrate = zcash_rpc.getnetworkhashps()
        mempool_info = zcash_rpc.getmempoolinfo()
        peer_count = zcash_rpc.getconnectioncount()
        
        metric = NetworkMetric(
            timestamp=datetime.utcnow(),
            block_height=blockchain_info.get("blocks", 0),
            difficulty=blockchain_info.get("difficulty", 0),
            hash_rate=network_hashrate,
            peer_count=peer_count,
            mempool_size=mempool_info.get("size", 0),
            mempool_bytes=mempool_info.get("bytes", 0)
        )
        
        db.add(metric)
        db.commit()
        logger.info(f"Network metrics saved: block {blockchain_info.get('blocks', 0)}")
        return True
        
    except ZcashRPCError as e:
        logger.error(f"Zcash RPC error: {e.message}")
        db.rollback()
        return False
    except Exception as e:
        logger.error(f"Failed to fetch network metrics: {e}")
        db.rollback()
        return False


def fetch_shielded_pool_metrics(db: Session) -> bool:
    """Fetch and store shielded pool metrics."""
    try:
        logger.info("Fetching shielded pool metrics...")
        
        pools = zcash_rpc.get_value_pools()
        timestamp = datetime.utcnow()
        
        for pool in pools:
            pool_id = pool.get("id", "unknown")
            chain_value = pool.get("chainValue", 0)
            chain_value_zat = pool.get("chainValueZat", 0)
            
            # Get previous value for delta calculation
            prev_metric = db.query(ShieldedPoolMetric).filter(
                ShieldedPoolMetric.pool_name == pool_id
            ).order_by(ShieldedPoolMetric.timestamp.desc()).first()
            
            value_delta = None
            if prev_metric and chain_value:
                value_delta = float(chain_value) - prev_metric.chain_value
            
            metric = ShieldedPoolMetric(
                timestamp=timestamp,
                pool_name=pool_id,
                chain_value=float(chain_value) if chain_value else 0,
                chain_value_zat=chain_value_zat,
                value_delta=value_delta
            )
            
            db.add(metric)
        
        db.commit()
        logger.info(f"Shielded pool metrics saved for {len(pools)} pools")
        return True
        
    except ZcashRPCError as e:
        logger.error(f"Zcash RPC error: {e.message}")
        db.rollback()
        return False
    except Exception as e:
        logger.error(f"Failed to fetch shielded pool metrics: {e}")
        db.rollback()
        return False


def fetch_mining_metrics(db: Session) -> bool:
    """Fetch and store mining metrics."""
    try:
        logger.info("Fetching mining metrics...")
        
        mining_info = zcash_rpc.getmininginfo()
        network_hashrate = zcash_rpc.getnetworkhashps()
        difficulty = zcash_rpc.getdifficulty()
        
        # Calculate average block time from recent blocks
        block_count = zcash_rpc.getblockcount()
        block_times = []
        
        try:
            prev_time = None
            for i in range(min(10, block_count)):
                block_hash = zcash_rpc.getblockhash(block_count - i)
                block = zcash_rpc.getblock(block_hash, 1)
                
                if prev_time is not None:
                    block_times.append(prev_time - block["time"])
                prev_time = block["time"]
            
            avg_block_time = sum(block_times) / len(block_times) if block_times else 75
        except:
            avg_block_time = 75  # Default target
        
        # Calculate blocks mined in last 24h
        blocks_24h = int(86400 / avg_block_time) if avg_block_time > 0 else 1152
        
        metric = MiningMetric(
            timestamp=datetime.utcnow(),
            hash_rate=network_hashrate,
            difficulty=difficulty,
            block_time_avg=avg_block_time,
            blocks_mined_24h=blocks_24h
        )
        
        db.add(metric)
        db.commit()
        logger.info(f"Mining metrics saved: {network_hashrate:.2f} Sol/s")
        return True
        
    except ZcashRPCError as e:
        logger.error(f"Zcash RPC error: {e.message}")
        db.rollback()
        return False
    except Exception as e:
        logger.error(f"Failed to fetch mining metrics: {e}")
        db.rollback()
        return False


def calculate_privacy_adoption_metrics(db: Session) -> bool:
    """Calculate and store privacy adoption index."""
    try:
        logger.info("Calculating privacy adoption metrics...")
        
        pools = zcash_rpc.get_shielded_pool_values()
        total_shielded = sum(pools.values())
        
        # Calculate shielded value ratio
        shielded_value_ratio = (total_shielded / CURRENT_ESTIMATED_SUPPLY) * 100 if CURRENT_ESTIMATED_SUPPLY > 0 else 0
        
        # Calculate Orchard adoption rate
        orchard_value = pools.get("orchard", 0)
        orchard_adoption_rate = (orchard_value / total_shielded) * 100 if total_shielded > 0 else 0
        
        # Privacy adoption index (weighted combination)
        # Higher shielded ratio and Orchard usage = higher index
        privacy_index = (shielded_value_ratio * 0.7) + (orchard_adoption_rate * 0.3)
        privacy_index = min(privacy_index, 100)  # Cap at 100
        
        metric = PrivacyAdoptionMetric(
            timestamp=datetime.utcnow(),
            shielded_ratio=0,  # Would need tx analysis
            privacy_adoption_index=privacy_index,
            shielded_value_ratio=shielded_value_ratio,
            orchard_adoption_rate=orchard_adoption_rate
        )
        
        db.add(metric)
        db.commit()
        logger.info(f"Privacy adoption index: {privacy_index:.2f}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to calculate privacy metrics: {e}")
        db.rollback()
        return False


def run_all_fetchers():
    """Run all data fetchers."""
    logger.info("=" * 50)
    logger.info("Starting data fetch cycle")
    logger.info("=" * 50)
    
    db = SessionLocal()
    
    try:
        results = {
            "price": fetch_price_metrics(db),
            "network": fetch_network_metrics(db),
            "shielded_pools": fetch_shielded_pool_metrics(db),
            "mining": fetch_mining_metrics(db),
            "privacy_index": calculate_privacy_adoption_metrics(db)
        }
        
        success_count = sum(1 for v in results.values() if v)
        total_count = len(results)
        
        logger.info("=" * 50)
        logger.info(f"Data fetch complete: {success_count}/{total_count} successful")
        for name, success in results.items():
            status = "✓" if success else "✗"
            logger.info(f"  {status} {name}")
        logger.info("=" * 50)
        
        return results
        
    finally:
        db.close()


if __name__ == "__main__":
    run_all_fetchers()
