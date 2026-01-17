"""Routers package."""
from app.routers.price import router as price_router
from app.routers.network import router as network_router
from app.routers.shielded import router as shielded_router
from app.routers.explorer import router as explorer_router
from app.routers.mining import router as mining_router
from app.routers.cycle_indicators import router as cycle_indicators_router
from app.routers.market_signals import router as market_signals_router
from app.routers.halving import router as halving_router
from app.routers.block_details import router as block_details_router
from app.routers.extended_mining import router as extended_mining_router
from app.routers.detailed_network import router as detailed_network_router

__all__ = [
    "price_router",
    "network_router",
    "shielded_router",
    "explorer_router",
    "mining_router",
    "cycle_indicators_router",
    "market_signals_router",
    "halving_router",
    "block_details_router",
    "extended_mining_router",
    "detailed_network_router",
]
