"""
Zcash Insights API
Main FastAPI application entry point
"""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging

from app.config import settings
from app.models import init_db
from app.routers import (
    price_router,
    network_router,
    shielded_router,
    explorer_router,
    mining_router
)
from app.routers.cycle_indicators import router as cycle_router
from app.routers.market_signals import router as signals_router
from app.routers.halving import router as halving_router
from app.routers.block_details import router as block_details_router
from app.routers.extended_mining import router as extended_mining_router
from app.routers.detailed_network import router as detailed_network_router
from app.services import zcash_rpc

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    logger.info("Starting Zcash Insights API...")
    
    # Initialize database
    try:
        init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
    
    # Check Zcash node connection
    try:
        if zcash_rpc.is_connected():
            logger.info("Connected to Zcash node")
        else:
            logger.warning("Zcash node not available - some features will be limited")
    except Exception as e:
        logger.warning(f"Could not connect to Zcash node: {e}")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Zcash Insights API...")


# Create FastAPI app
app = FastAPI(
    title="Zcash Insights API",
    description="""
    ## Zcash Blockchain Analytics API
    
    Provides comprehensive data, charts, and metrics for the Zcash blockchain.
    
    ### Features
    - **Price Data**: Real-time and historical ZEC prices from CoinGecko
    - **Network Metrics**: Hash rate, difficulty, peer count, mempool
    - **Shielded Pools**: Sprout, Sapling, and Orchard pool statistics
    - **Block Explorer**: Search blocks and transactions
    - **Mining Stats**: Profitability calculator and network statistics
    
    ### Privacy Notes
    Zcash is a privacy-focused cryptocurrency. Shielded transactions are encrypted
    using zk-SNARKs, so individual transaction amounts and addresses in shielded
    pools are not visible. This API provides aggregate statistics only.
    
    ### Rate Limits
    Please be respectful with API usage. Heavy polling may result in rate limiting.
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


# Include routers
app.include_router(price_router, prefix="/api/v1")
app.include_router(network_router, prefix="/api/v1")
app.include_router(shielded_router, prefix="/api/v1")
app.include_router(explorer_router, prefix="/api/v1")
app.include_router(mining_router, prefix="/api/v1")
app.include_router(cycle_router, prefix="/api/v1")
app.include_router(signals_router, prefix="/api/v1")
app.include_router(halving_router, prefix="/api/v1")
app.include_router(block_details_router, prefix="/api/v1")
app.include_router(extended_mining_router, prefix="/api/v1")
app.include_router(detailed_network_router, prefix="/api/v1")


# Root endpoints
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "name": "Zcash Insights API",
        "version": "1.0.0",
        "description": "Zcash blockchain analytics and metrics",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    health_status = {
        "status": "healthy",
        "zcash_node": "unknown",
        "database": "unknown"
    }
    
    # Check Zcash node
    try:
        if zcash_rpc.is_connected():
            block_height = zcash_rpc.getblockcount()
            health_status["zcash_node"] = "connected"
            health_status["block_height"] = block_height
        else:
            health_status["zcash_node"] = "disconnected"
    except Exception as e:
        health_status["zcash_node"] = f"error: {str(e)}"
    
    # Check database
    try:
        from app.models import engine
        with engine.connect() as conn:
            conn.execute("SELECT 1")
        health_status["database"] = "connected"
    except Exception as e:
        health_status["database"] = f"error: {str(e)}"
    
    # Set overall status
    if "error" in str(health_status["zcash_node"]) or "error" in str(health_status["database"]):
        health_status["status"] = "degraded"
    
    return health_status


@app.get("/api/v1")
async def api_info():
    """API v1 information."""
    return {
        "version": "v1",
        "endpoints": {
            "price": "/api/v1/price",
            "network": "/api/v1/network",
            "shielded": "/api/v1/shielded",
            "explorer": "/api/v1/explorer",
            "mining": "/api/v1/mining",
            "cycle_indicators": "/api/v1/cycle",
            "market_signals": "/api/v1/signals",
            "halving": "/api/v1/halving"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.debug
    )
