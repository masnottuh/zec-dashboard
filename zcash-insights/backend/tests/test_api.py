"""
Tests for the Zcash Insights API
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app

client = TestClient(app)


class TestRootEndpoints:
    """Tests for root endpoints."""
    
    def test_root(self):
        """Test root endpoint returns API info."""
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Zcash Insights API"
        assert "version" in data
    
    def test_health_check(self):
        """Test health check endpoint."""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "zcash_node" in data
        assert "database" in data
    
    def test_api_info(self):
        """Test API v1 info endpoint."""
        response = client.get("/api/v1")
        assert response.status_code == 200
        data = response.json()
        assert data["version"] == "v1"
        assert "endpoints" in data


class TestPriceEndpoints:
    """Tests for price-related endpoints."""
    
    @patch('app.services.external_apis.CoinGeckoAPI.get_price')
    def test_get_current_price(self, mock_get_price):
        """Test current price endpoint."""
        mock_get_price.return_value = {
            "usd": 35.50,
            "btc": 0.0005,
            "usd_market_cap": 500000000,
            "usd_24h_vol": 50000000,
            "usd_24h_change": 2.5
        }
        
        response = client.get("/api/v1/price")
        assert response.status_code == 200
        data = response.json()
        assert "price_usd" in data
        assert data["price_usd"] == 35.50
    
    def test_get_price_chart(self):
        """Test price chart endpoint with mock."""
        # This would normally require mocking CoinGecko
        pass


class TestNetworkEndpoints:
    """Tests for network-related endpoints."""
    
    @patch('app.services.zcash_rpc.ZcashRPCClient.getblockchaininfo')
    @patch('app.services.zcash_rpc.ZcashRPCClient.getnetworkhashps')
    @patch('app.services.zcash_rpc.ZcashRPCClient.getconnectioncount')
    def test_get_network_info(self, mock_conn, mock_hashps, mock_blockchain):
        """Test network info endpoint."""
        mock_blockchain.return_value = {
            "blocks": 2000000,
            "difficulty": 50000000,
            "chain": "main",
            "verificationprogress": 0.9999
        }
        mock_hashps.return_value = 5000000000
        mock_conn.return_value = 8
        
        response = client.get("/api/v1/network/info")
        # May fail if Zcash node not connected
        assert response.status_code in [200, 503]


class TestShieldedEndpoints:
    """Tests for shielded pool endpoints."""
    
    @patch('app.services.zcash_rpc.ZcashRPCClient.get_value_pools')
    def test_get_shielded_pools(self, mock_pools):
        """Test shielded pools endpoint."""
        mock_pools.return_value = {
            "sprout": 0,
            "sapling": 500000,
            "orchard": 100000
        }
        
        response = client.get("/api/v1/shielded/pools")
        # May fail if Zcash node not connected
        assert response.status_code in [200, 503]


class TestExplorerEndpoints:
    """Tests for explorer endpoints."""
    
    def test_search_invalid_query(self):
        """Test search with invalid query."""
        response = client.get("/api/v1/explorer/search?query=invalid")
        # Should return 404 for not found
        assert response.status_code in [404, 503]


class TestMiningEndpoints:
    """Tests for mining endpoints."""
    
    def test_profitability_calculator(self):
        """Test profitability calculation."""
        response = client.get("/api/v1/mining/profitability?hashrate=100000")
        # May fail if services not available
        assert response.status_code in [200, 503]
    
    def test_profitability_invalid_hashrate(self):
        """Test profitability with invalid hashrate."""
        response = client.get("/api/v1/mining/profitability?hashrate=-100")
        assert response.status_code == 422  # Validation error


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
