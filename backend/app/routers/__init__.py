"""Routers package."""
from app.routers.price import router as price_router
from app.routers.network import router as network_router
from app.routers.shielded import router as shielded_router
from app.routers.explorer import router as explorer_router
from app.routers.mining import router as mining_router

__all__ = [
    "price_router",
    "network_router",
    "shielded_router",
    "explorer_router",
    "mining_router"
]
