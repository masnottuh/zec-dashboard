"""
External API Services
Handles communication with external data providers (CoinGecko, etc.)
"""
import requests
from typing import Any, Dict, Optional
from datetime import datetime, timedelta
import logging

from app.config import settings

logger = logging.getLogger(__name__)


class CoinGeckoAPI:
    """Client for CoinGecko API - cryptocurrency market data."""
    
    BASE_URL = "https://api.coingecko.com/api/v3"
    COIN_ID = "zcash"
    
    def __init__(self, api_key: str = None):
        self.api_key = api_key or settings.coingecko_api_key
        self.session = requests.Session()
        
        # Set headers
        self.session.headers.update({
            "Accept": "application/json",
        })
        
        if self.api_key:
            self.session.headers["x-cg-demo-api-key"] = self.api_key
    
    def _get(self, endpoint: str, params: Dict[str, Any] = None) -> Any:
        """Make GET request to CoinGecko API."""
        url = f"{self.BASE_URL}/{endpoint}"
        
        try:
            response = self.session.get(url, params=params, timeout=15)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"CoinGecko API error: {e}")
            raise
    
    def get_price(self, vs_currencies: str = "usd,btc") -> Dict[str, Any]:
        """Get current ZEC price in specified currencies."""
        data = self._get("simple/price", {
            "ids": self.COIN_ID,
            "vs_currencies": vs_currencies,
            "include_market_cap": "true",
            "include_24hr_vol": "true",
            "include_24hr_change": "true"
        })
        return data.get(self.COIN_ID, {})
    
    def get_coin_data(self) -> Dict[str, Any]:
        """Get comprehensive ZEC data."""
        return self._get(f"coins/{self.COIN_ID}", {
            "localization": "false",
            "tickers": "false",
            "market_data": "true",
            "community_data": "false",
            "developer_data": "false"
        })
    
    def get_market_chart(self, days: int = 30, vs_currency: str = "usd") -> Dict[str, Any]:
        """Get historical market data."""
        return self._get(f"coins/{self.COIN_ID}/market_chart", {
            "vs_currency": vs_currency,
            "days": days
        })
    
    def get_market_chart_range(
        self, 
        from_timestamp: int, 
        to_timestamp: int, 
        vs_currency: str = "usd"
    ) -> Dict[str, Any]:
        """Get historical market data for date range."""
        return self._get(f"coins/{self.COIN_ID}/market_chart/range", {
            "vs_currency": vs_currency,
            "from": from_timestamp,
            "to": to_timestamp
        })
    
    def get_ohlc(self, days: int = 30, vs_currency: str = "usd") -> list:
        """Get OHLC (candlestick) data."""
        return self._get(f"coins/{self.COIN_ID}/ohlc", {
            "vs_currency": vs_currency,
            "days": days
        })


class ZcashExplorerAPI:
    """
    Client for Zcash block explorers.
    Can be extended to use multiple explorers for redundancy.
    """
    
    # Using BlockCypher as example (supports Zcash)
    BLOCKCYPHER_URL = "https://api.blockcypher.com/v1/zec/main"
    
    def __init__(self, api_token: str = None):
        self.api_token = api_token
        self.session = requests.Session()
    
    def _get(self, endpoint: str, params: Dict[str, Any] = None) -> Any:
        """Make GET request to explorer API."""
        url = f"{self.BLOCKCYPHER_URL}/{endpoint}"
        
        params = params or {}
        if self.api_token:
            params["token"] = self.api_token
        
        try:
            response = self.session.get(url, params=params, timeout=15)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"Explorer API error: {e}")
            raise
    
    def get_chain_info(self) -> Dict[str, Any]:
        """Get chain information."""
        return self._get("")
    
    def get_block(self, block_hash_or_height: str) -> Dict[str, Any]:
        """Get block information."""
        return self._get(f"blocks/{block_hash_or_height}")
    
    def get_transaction(self, txid: str) -> Dict[str, Any]:
        """Get transaction information."""
        return self._get(f"txs/{txid}")
    
    def get_address(self, address: str) -> Dict[str, Any]:
        """Get address information (transparent only)."""
        return self._get(f"addrs/{address}")


# Service instances
coingecko = CoinGeckoAPI()
explorer = ZcashExplorerAPI()
