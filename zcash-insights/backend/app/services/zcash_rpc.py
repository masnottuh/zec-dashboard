"""
Zcash RPC Client
Handles communication with the Zcash node via JSON-RPC
"""
import requests
from typing import Any, Dict, List, Optional
from dataclasses import dataclass
import json
import logging

from app.config import settings

logger = logging.getLogger(__name__)


class ZcashRPCError(Exception):
    """Custom exception for Zcash RPC errors."""
    def __init__(self, code: int, message: str):
        self.code = code
        self.message = message
        super().__init__(f"RPC Error {code}: {message}")


@dataclass
class BlockchainInfo:
    """Parsed blockchain info response."""
    chain: str
    blocks: int
    headers: int
    bestblockhash: str
    difficulty: float
    verificationprogress: float
    chainwork: str
    size_on_disk: int
    value_pools: List[Dict[str, Any]]


@dataclass
class NetworkInfo:
    """Parsed network info response."""
    version: int
    subversion: str
    protocolversion: int
    connections: int
    networks: List[Dict[str, Any]]


@dataclass 
class MempoolInfo:
    """Parsed mempool info response."""
    size: int
    bytes: int
    usage: int


class ZcashRPCClient:
    """Client for interacting with Zcash node via JSON-RPC."""
    
    def __init__(
        self,
        url: str = None,
        user: str = None,
        password: str = None
    ):
        self.url = url or settings.zcash_rpc_url
        self.user = user or settings.zcash_rpc_user
        self.password = password or settings.zcash_rpc_pass
        self._id_counter = 0
    
    def _call(self, method: str, params: List[Any] = None) -> Any:
        """Make an RPC call to the Zcash node."""
        self._id_counter += 1
        
        payload = {
            "jsonrpc": "1.0",
            "id": self._id_counter,
            "method": method,
            "params": params or []
        }
        
        try:
            # Only use auth if credentials are provided (Zebra doesn't require auth)
            auth = None
            if self.user and self.password:
                auth = (self.user, self.password)
            
            response = requests.post(
                self.url,
                auth=auth,
                headers={"Content-Type": "application/json"},
                data=json.dumps(payload),
                timeout=30
            )
            response.raise_for_status()
            
            result = response.json()
            
            if result.get("error"):
                error = result["error"]
                raise ZcashRPCError(error.get("code", -1), error.get("message", "Unknown error"))
            
            return result.get("result")
            
        except requests.exceptions.ConnectionError as e:
            logger.error(f"Failed to connect to Zcash node: {e}")
            raise ZcashRPCError(-1, f"Connection failed: {e}")
        except requests.exceptions.Timeout:
            logger.error("Zcash RPC request timed out")
            raise ZcashRPCError(-1, "Request timed out")
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse RPC response: {e}")
            raise ZcashRPCError(-1, f"Invalid JSON response: {e}")
    
    # Blockchain methods
    def getblockchaininfo(self) -> Dict[str, Any]:
        """Get current blockchain state."""
        return self._call("getblockchaininfo")
    
    def getblockcount(self) -> int:
        """Get current block height."""
        return self._call("getblockcount")
    
    def getblockhash(self, height: int) -> str:
        """Get block hash at height."""
        return self._call("getblockhash", [height])
    
    def getblock(self, blockhash: str, verbosity: int = 1) -> Dict[str, Any]:
        """Get block data."""
        return self._call("getblock", [blockhash, verbosity])
    
    def getblockheader(self, blockhash: str, verbose: bool = True) -> Dict[str, Any]:
        """Get block header."""
        return self._call("getblockheader", [blockhash, verbose])
    
    def getchaintips(self) -> List[Dict[str, Any]]:
        """Get information about chain tips."""
        return self._call("getchaintips")
    
    def getdifficulty(self) -> float:
        """Get current difficulty."""
        return self._call("getdifficulty")
    
    # Mining methods
    def getnetworkhashps(self, nblocks: int = 120, height: int = -1) -> float:
        """Get estimated network hash rate."""
        return self._call("getnetworkhashps", [nblocks, height])
    
    def getmininginfo(self) -> Dict[str, Any]:
        """Get mining-related information."""
        return self._call("getmininginfo")
    
    # Network methods
    def getnetworkinfo(self) -> Dict[str, Any]:
        """Get network state."""
        return self._call("getnetworkinfo")
    
    def getpeerinfo(self) -> List[Dict[str, Any]]:
        """Get peer information."""
        return self._call("getpeerinfo")
    
    def getconnectioncount(self) -> int:
        """Get number of connections."""
        return self._call("getconnectioncount")
    
    # Mempool methods
    def getmempoolinfo(self) -> Dict[str, Any]:
        """Get mempool state."""
        return self._call("getmempoolinfo")
    
    def getrawmempool(self, verbose: bool = False) -> Any:
        """Get mempool transactions."""
        return self._call("getrawmempool", [verbose])
    
    # Transaction methods
    def getrawtransaction(self, txid: str, verbose: int = 1) -> Dict[str, Any]:
        """Get raw transaction data."""
        return self._call("getrawtransaction", [txid, verbose])
    
    def gettxout(self, txid: str, n: int, include_mempool: bool = True) -> Optional[Dict[str, Any]]:
        """Get unspent transaction output."""
        return self._call("gettxout", [txid, n, include_mempool])
    
    # Zcash-specific methods
    def z_gettotalbalance(self) -> Dict[str, str]:
        """Get total balance across all pools."""
        return self._call("z_gettotalbalance")
    
    def z_listaddresses(self) -> List[str]:
        """List shielded addresses."""
        return self._call("z_listaddresses")
    
    def z_getbalance(self, address: str, minconf: int = 1) -> float:
        """Get balance for a shielded address."""
        return self._call("z_getbalance", [address, minconf])
    
    # Helper methods
    def get_value_pools(self) -> List[Dict[str, Any]]:
        """Get shielded pool information."""
        info = self.getblockchaininfo()
        return info.get("valuePools", [])
    
    def get_shielded_pool_values(self) -> Dict[str, float]:
        """Get values for all shielded pools (Sprout, Sapling, Orchard)."""
        pools = self.get_value_pools()
        result = {}
        
        for pool in pools:
            pool_id = pool.get("id", "unknown")
            chain_value = pool.get("chainValue", 0)
            result[pool_id] = float(chain_value) if chain_value else 0.0
        
        return result
    
    def is_connected(self) -> bool:
        """Check if connected to Zcash node."""
        try:
            self.getblockcount()
            return True
        except Exception:
            return False


# Global client instance
zcash_rpc = ZcashRPCClient()
