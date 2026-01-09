"""
Database models for Zcash Insights
Using SQLAlchemy with TimescaleDB for time-series data
"""
from sqlalchemy import create_engine, Column, Integer, Float, String, DateTime, BigInteger, Boolean, Text, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.sql import func
from datetime import datetime
from typing import Generator

from app.config import settings

# Create engine and session
engine = create_engine(
    settings.db_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """Dependency to get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class PriceMetric(Base):
    """ZEC price data from exchanges."""
    __tablename__ = 'price_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    price_usd = Column(Float, nullable=False)
    price_btc = Column(Float)
    market_cap_usd = Column(BigInteger)
    volume_24h_usd = Column(BigInteger)
    price_change_24h = Column(Float)
    
    __table_args__ = (
        Index('idx_price_timestamp', 'timestamp'),
    )


class NetworkMetric(Base):
    """Network-level metrics from Zcash node."""
    __tablename__ = 'network_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    block_height = Column(Integer, nullable=False)
    difficulty = Column(Float)
    hash_rate = Column(Float)  # Network hash rate (Sol/s)
    peer_count = Column(Integer)
    mempool_size = Column(Integer)
    mempool_bytes = Column(BigInteger)
    
    __table_args__ = (
        Index('idx_network_timestamp', 'timestamp'),
    )


class ShieldedPoolMetric(Base):
    """Shielded pool (Sprout, Sapling, Orchard) metrics."""
    __tablename__ = 'shielded_pool_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    pool_name = Column(String(50), nullable=False)  # sprout, sapling, orchard
    chain_value = Column(Float, nullable=False)  # Total ZEC in pool
    chain_value_zat = Column(BigInteger)  # Value in zatoshi (smallest unit)
    value_delta = Column(Float)  # Change since last measurement
    
    __table_args__ = (
        Index('idx_shielded_pool_timestamp', 'timestamp'),
        Index('idx_shielded_pool_name', 'pool_name'),
    )


class TransactionMetric(Base):
    """Transaction statistics."""
    __tablename__ = 'transaction_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    block_height = Column(Integer, nullable=False)
    tx_count = Column(Integer)
    transparent_tx_count = Column(Integer)
    shielded_tx_count = Column(Integer)
    mixed_tx_count = Column(Integer)  # t->z or z->t
    total_value_moved = Column(Float)
    avg_tx_size = Column(Float)
    avg_fee = Column(Float)
    
    __table_args__ = (
        Index('idx_tx_timestamp', 'timestamp'),
    )


class BlockMetric(Base):
    """Per-block metrics."""
    __tablename__ = 'block_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), index=True)
    block_height = Column(Integer, nullable=False, unique=True)
    block_hash = Column(String(64), nullable=False)
    block_size = Column(Integer)
    tx_count = Column(Integer)
    difficulty = Column(Float)
    nonce = Column(String(64))
    miner = Column(String(100))  # If identifiable
    reward = Column(Float)
    fees_total = Column(Float)
    
    __table_args__ = (
        Index('idx_block_height', 'block_height'),
        Index('idx_block_timestamp', 'timestamp'),
    )


class MiningMetric(Base):
    """Mining-specific metrics."""
    __tablename__ = 'mining_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    hash_rate = Column(Float)  # Network hash rate
    difficulty = Column(Float)
    block_time_avg = Column(Float)  # Average block time (target: 75s)
    blocks_mined_24h = Column(Integer)
    estimated_revenue_per_ksol = Column(Float)  # Revenue per kSol/s
    
    __table_args__ = (
        Index('idx_mining_timestamp', 'timestamp'),
    )


class PrivacyAdoptionMetric(Base):
    """Custom metric tracking privacy feature adoption."""
    __tablename__ = 'privacy_adoption_metrics'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    shielded_ratio = Column(Float)  # Ratio of shielded to total transactions
    privacy_adoption_index = Column(Float)  # Custom index
    shielded_value_ratio = Column(Float)  # Ratio of value in shielded pools
    orchard_adoption_rate = Column(Float)  # Orchard vs Sapling usage
    
    __table_args__ = (
        Index('idx_privacy_timestamp', 'timestamp'),
    )


def init_db():
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")


def init_timescale_hypertables(db: Session):
    """
    Convert tables to TimescaleDB hypertables for better time-series performance.
    Run this after initial table creation.
    """
    hypertable_queries = [
        "SELECT create_hypertable('price_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('network_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('shielded_pool_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('transaction_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('block_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('mining_metrics', 'timestamp', if_not_exists => TRUE);",
        "SELECT create_hypertable('privacy_adoption_metrics', 'timestamp', if_not_exists => TRUE);",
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
