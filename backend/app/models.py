"""
Database models for Zcash Insights
Using SQLAlchemy with TimescaleDB for time-series data
"""
from sqlalchemy import create_engine, Column, Integer, Float, String, DateTime, Index, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.sql import func
from .config import settings

# Database setup
DATABASE_URL = settings.database_url
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============ CORE METRICS ============

class PriceMetric(Base):
    """Price and market data."""
    __tablename__ = 'price_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    price_usd = Column(Float)
    price_btc = Column(Float)
    market_cap = Column(Float)
    volume_24h = Column(Float)
    change_24h = Column(Float)
    change_7d = Column(Float)
    circulating_supply = Column(Float)
    
    __table_args__ = (
        Index('idx_price_timestamp', 'timestamp'),
    )


class NetworkMetric(Base):
    """Network statistics."""
    __tablename__ = 'network_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    block_height = Column(Integer)
    difficulty = Column(Float)
    hash_rate = Column(Float)
    mempool_size = Column(Integer)
    mempool_bytes = Column(Integer)
    peer_count = Column(Integer)
    chain_size_bytes = Column(Float)
    
    __table_args__ = (
        Index('idx_network_timestamp', 'timestamp'),
    )


class ShieldedPoolMetric(Base):
    """Shielded pool statistics."""
    __tablename__ = 'shielded_pool_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    sprout_value = Column(Float)
    sapling_value = Column(Float)
    orchard_value = Column(Float)
    total_shielded = Column(Float)
    shielded_percentage = Column(Float)
    sapling_inflow_24h = Column(Float)
    sapling_outflow_24h = Column(Float)
    orchard_inflow_24h = Column(Float)
    orchard_outflow_24h = Column(Float)
    
    __table_args__ = (
        Index('idx_shielded_timestamp', 'timestamp'),
    )


class TransactionMetric(Base):
    """Transaction statistics."""
    __tablename__ = 'transaction_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    tx_count_24h = Column(Integer)
    transparent_tx_count = Column(Integer)
    shielded_tx_count = Column(Integer)
    avg_tx_value = Column(Float)
    avg_fee = Column(Float)
    total_fees_24h = Column(Float)
    
    __table_args__ = (
        Index('idx_tx_timestamp', 'timestamp'),
    )


class BlockMetric(Base):
    """Block-level metrics."""
    __tablename__ = 'block_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    block_height = Column(Integer, index=True)
    block_hash = Column(String(64))
    block_size = Column(Integer)
    tx_count = Column(Integer)
    difficulty = Column(Float)
    block_time = Column(Float)
    miner = Column(String(128))
    total_fees = Column(Float)
    block_reward = Column(Float)
    
    __table_args__ = (
        Index('idx_block_height', 'block_height'),
        Index('idx_block_timestamp', 'timestamp'),
    )


class MiningMetric(Base):
    """Mining and hashrate data."""
    __tablename__ = 'mining_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    hash_rate = Column(Float)
    difficulty = Column(Float)
    block_reward = Column(Float)
    blocks_24h = Column(Integer)
    avg_block_time = Column(Float)
    estimated_revenue_per_msol = Column(Float)
    
    __table_args__ = (
        Index('idx_mining_timestamp', 'timestamp'),
    )


class PrivacyAdoptionMetric(Base):
    """Privacy adoption and trends."""
    __tablename__ = 'privacy_adoption_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    shielded_ratio = Column(Float)
    privacy_adoption_index = Column(Float)
    shielded_value_ratio = Column(Float)
    orchard_adoption_rate = Column(Float)
    
    __table_args__ = (
        Index('idx_privacy_timestamp', 'timestamp'),
    )


# ============ CYCLE INDICATORS ============

class CycleIndicatorMetric(Base):
    """Cycle indicators for market analysis."""
    __tablename__ = 'cycle_indicator_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    price_usd = Column(Float)
    
    # 2-Year Moving Average Multiplier
    ma_730d = Column(Float)
    ma_730d_x5 = Column(Float)
    ma_multiplier = Column(Float)
    
    # Pi Cycle Top Indicator
    ma_111d = Column(Float)
    ma_350d = Column(Float)
    ma_350d_x2 = Column(Float)
    pi_cycle_signal = Column(String(20))
    
    # 200 Week Moving Average Heatmap
    ma_200w = Column(Float)
    ma_200w_monthly_change = Column(Float)
    ma_200w_heatmap_value = Column(Float)
    
    # Privacy Cycle Indicator (Zcash-specific)
    shielded_tx_ma_30d = Column(Float)
    shielded_tx_ma_90d = Column(Float)
    privacy_cycle_ratio = Column(Float)
    privacy_cycle_signal = Column(String(20))
    
    # Profitable Days
    profitable_days_pct = Column(Float)
    
    # MVRV Z-Score components
    market_cap = Column(Float)
    realized_cap = Column(Float)
    mvrv_ratio = Column(Float)
    mvrv_z_score = Column(Float)
    
    __table_args__ = (
        Index('idx_cycle_timestamp', 'timestamp'),
    )


# ============ MARKET SIGNALS ============

class MarketSignalMetric(Base):
    """Market signals and on-chain indicators."""
    __tablename__ = 'market_signal_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    
    # MVRV
    market_cap_usd = Column(Float)
    realized_cap_usd = Column(Float)
    mvrv_ratio = Column(Float)
    mvrv_signal = Column(String(20))
    
    # NVT
    daily_tx_volume_usd = Column(Float)
    nvt_ratio = Column(Float)
    nvt_signal = Column(String(20))
    
    # Stock-to-Flow
    circulating_supply = Column(Float)
    annual_inflation = Column(Float)
    stock_to_flow = Column(Float)
    stock_to_flow_deflection = Column(Float)
    
    # Puell Multiple
    daily_mining_revenue_usd = Column(Float)
    ma_365d_mining_revenue = Column(Float)
    puell_multiple = Column(Float)
    puell_signal = Column(String(20))
    
    # Reserve Risk
    hodl_bank = Column(Float)
    reserve_risk = Column(Float)
    
    # Shielded Pool Flow Signals
    shielded_inflow_24h = Column(Float)
    shielded_outflow_24h = Column(Float)
    net_shielded_flow = Column(Float)
    flow_signal = Column(String(20))
    
    __table_args__ = (
        Index('idx_market_signal_timestamp', 'timestamp'),
    )


# ============ HALVING METRICS ============

class HalvingMetric(Base):
    """Zcash halving data and countdown metrics."""
    __tablename__ = 'halving_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    
    current_block_height = Column(Integer)
    current_block_reward = Column(Float)
    next_halving_block = Column(Integer)
    blocks_until_halving = Column(Integer)
    estimated_halving_date = Column(DateTime(timezone=True))
    days_until_halving = Column(Float)
    post_halving_reward = Column(Float)
    post_halving_daily_issuance = Column(Float)
    post_halving_annual_inflation = Column(Float)
    halving_number = Column(Integer)
    price_at_last_halving = Column(Float)
    price_change_since_halving = Column(Float)
    
    __table_args__ = (
        Index('idx_halving_timestamp', 'timestamp'),
    )


# ============ NETWORK ACTIVITY ============

class NetworkActivityMetric(Base):
    """Detailed network activity metrics."""
    __tablename__ = 'network_activity_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    
    total_transactions_24h = Column(Integer)
    transparent_tx_count = Column(Integer)
    shielded_tx_count = Column(Integer)
    sapling_tx_count = Column(Integer)
    orchard_tx_count = Column(Integer)
    mixed_tx_count = Column(Integer)
    
    total_value_transferred_usd = Column(Float)
    transparent_value_usd = Column(Float)
    estimated_shielded_value_usd = Column(Float)
    
    active_addresses_24h = Column(Integer)
    new_addresses_24h = Column(Integer)
    addresses_with_balance = Column(Integer)
    
    total_fees_24h = Column(Float)
    avg_fee_per_tx = Column(Float)
    median_fee_per_tx = Column(Float)
    
    mempool_size = Column(Integer)
    mempool_bytes = Column(Integer)
    mempool_min_fee = Column(Float)
    
    blocks_mined_24h = Column(Integer)
    avg_block_time = Column(Float)
    avg_block_size = Column(Integer)
    avg_tx_per_block = Column(Float)
    
    __table_args__ = (
        Index('idx_network_activity_timestamp', 'timestamp'),
    )


# ============ HISTORICAL PRICE DATA ============

class HistoricalPrice(Base):
    """Historical daily price data for indicator calculations."""
    __tablename__ = 'historical_prices'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    date = Column(DateTime(timezone=True), index=True, unique=True)
    open_price = Column(Float)
    high_price = Column(Float)
    low_price = Column(Float)
    close_price = Column(Float)
    volume = Column(Float)
    market_cap = Column(Float)
    
    __table_args__ = (
        Index('idx_historical_date', 'date'),
    )


# ============ DATABASE INITIALIZATION ============

def init_db():
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")


def init_timescale_hypertables(db: Session):
    """Convert tables to TimescaleDB hypertables."""
    hypertable_queries = [
        "SELECT create_hypertable('price_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('network_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('shielded_pool_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('transaction_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('block_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('mining_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('privacy_adoption_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('cycle_indicator_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('market_signal_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('halving_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('network_activity_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('historical_prices', 'date', if_not_exists => TRUE);",
    ]
    
    for query in hypertable_queries:
        try:
            db.execute(query)
            db.commit()
        except Exception as e:
            print(f"Hypertable creation note: {e}")
            db.rollback()


if __name__ == "__main__":
    init_db()
