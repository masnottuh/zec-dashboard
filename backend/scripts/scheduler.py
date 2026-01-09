"""
Scheduler for periodic data fetching
Uses APScheduler to run data fetchers on schedule
"""
import sys
import os
import logging
from datetime import datetime

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger

from scripts.fetch_metrics import (
    fetch_price_metrics,
    fetch_network_metrics,
    fetch_shielded_pool_metrics,
    fetch_mining_metrics,
    calculate_privacy_adoption_metrics,
    run_all_fetchers
)
from app.models import SessionLocal

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def create_scheduler():
    """Create and configure the scheduler."""
    scheduler = BlockingScheduler()
    
    # Price metrics - every 5 minutes
    scheduler.add_job(
        func=lambda: fetch_price_metrics(SessionLocal()),
        trigger=IntervalTrigger(minutes=5),
        id="fetch_price",
        name="Fetch price metrics",
        replace_existing=True
    )
    
    # Network metrics - every 2 minutes
    scheduler.add_job(
        func=lambda: fetch_network_metrics(SessionLocal()),
        trigger=IntervalTrigger(minutes=2),
        id="fetch_network",
        name="Fetch network metrics",
        replace_existing=True
    )
    
    # Shielded pool metrics - every 10 minutes
    scheduler.add_job(
        func=lambda: fetch_shielded_pool_metrics(SessionLocal()),
        trigger=IntervalTrigger(minutes=10),
        id="fetch_shielded",
        name="Fetch shielded pool metrics",
        replace_existing=True
    )
    
    # Mining metrics - every 5 minutes
    scheduler.add_job(
        func=lambda: fetch_mining_metrics(SessionLocal()),
        trigger=IntervalTrigger(minutes=5),
        id="fetch_mining",
        name="Fetch mining metrics",
        replace_existing=True
    )
    
    # Privacy adoption index - every hour
    scheduler.add_job(
        func=lambda: calculate_privacy_adoption_metrics(SessionLocal()),
        trigger=CronTrigger(minute=0),
        id="calc_privacy",
        name="Calculate privacy adoption index",
        replace_existing=True
    )
    
    # Full fetch - every hour at minute 30
    scheduler.add_job(
        func=run_all_fetchers,
        trigger=CronTrigger(minute=30),
        id="full_fetch",
        name="Full data fetch",
        replace_existing=True
    )
    
    return scheduler


def main():
    """Run the scheduler."""
    logger.info("Starting Zcash Insights data scheduler...")
    
    # Run initial fetch
    logger.info("Running initial data fetch...")
    run_all_fetchers()
    
    # Start scheduler
    scheduler = create_scheduler()
    
    logger.info("Scheduler started. Press Ctrl+C to exit.")
    logger.info("Scheduled jobs:")
    for job in scheduler.get_jobs():
        logger.info(f"  - {job.name}: {job.trigger}")
    
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        logger.info("Scheduler stopped.")


if __name__ == "__main__":
    main()
