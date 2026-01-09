"""
Blockchain Explorer API Routes
Endpoints for block and transaction exploration
"""
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional, Any
from datetime import datetime
from pydantic import BaseModel

from app.models import get_db, BlockMetric
from app.services import zcash_rpc, ZcashRPCError

router = APIRouter(prefix="/explorer", tags=["Explorer"])


class BlockResponse(BaseModel):
    """Block information response."""
    height: int
    hash: str
    previous_hash: Optional[str] = None
    timestamp: datetime
    tx_count: int
    size: int
    difficulty: float
    nonce: str
    merkle_root: str
    confirmations: int


class BlockSummaryResponse(BaseModel):
    """Simplified block for lists."""
    height: int
    hash: str
    timestamp: datetime
    tx_count: int
    size: int


class TransactionResponse(BaseModel):
    """Transaction information response."""
    txid: str
    block_hash: Optional[str] = None
    block_height: Optional[int] = None
    timestamp: Optional[datetime] = None
    confirmations: int
    size: int
    fee: Optional[float] = None
    has_transparent_inputs: bool
    has_transparent_outputs: bool
    has_shielded_components: bool
    tx_type: str  # transparent, shielded, mixed


class TransactionSummaryResponse(BaseModel):
    """Simplified transaction for lists."""
    txid: str
    timestamp: Optional[datetime] = None
    tx_type: str


def classify_transaction(tx: dict) -> str:
    """
    Classify transaction type based on inputs/outputs.
    
    Types:
    - transparent: Only transparent inputs and outputs
    - shielded: Only shielded inputs and outputs (z-to-z)
    - shielding: Transparent to shielded (t-to-z)
    - deshielding: Shielded to transparent (z-to-t)
    - mixed: Complex combination
    """
    has_t_in = len(tx.get("vin", [])) > 0 and tx["vin"][0].get("coinbase") is None
    has_t_out = len(tx.get("vout", [])) > 0
    
    # Check for shielded components
    has_sprout = len(tx.get("vjoinsplit", [])) > 0
    has_sapling_spend = tx.get("valueBalanceSapling", 0) != 0 or len(tx.get("vShieldedSpend", [])) > 0
    has_sapling_output = len(tx.get("vShieldedOutput", [])) > 0
    has_orchard = tx.get("orchard", {}).get("actions", []) != []
    
    has_shielded = has_sprout or has_sapling_spend or has_sapling_output or has_orchard
    
    if has_shielded:
        if has_t_in and not has_t_out:
            return "shielding"
        elif not has_t_in and has_t_out:
            return "deshielding"
        elif has_t_in and has_t_out:
            return "mixed"
        else:
            return "shielded"
    else:
        return "transparent"


@router.get("/block/latest", response_model=BlockResponse)
async def get_latest_block():
    """
    Get the latest block in the blockchain.
    """
    try:
        block_count = zcash_rpc.getblockcount()
        block_hash = zcash_rpc.getblockhash(block_count)
        block = zcash_rpc.getblock(block_hash, 1)
        
        return BlockResponse(
            height=block["height"],
            hash=block["hash"],
            previous_hash=block.get("previousblockhash"),
            timestamp=datetime.fromtimestamp(block["time"]),
            tx_count=len(block.get("tx", [])),
            size=block["size"],
            difficulty=block["difficulty"],
            nonce=block["nonce"],
            merkle_root=block["merkleroot"],
            confirmations=block.get("confirmations", 0)
        )
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/block/height/{height}", response_model=BlockResponse)
async def get_block_by_height(
    height: int = Path(..., ge=0, description="Block height")
):
    """
    Get block by height.
    """
    try:
        block_hash = zcash_rpc.getblockhash(height)
        block = zcash_rpc.getblock(block_hash, 1)
        
        return BlockResponse(
            height=block["height"],
            hash=block["hash"],
            previous_hash=block.get("previousblockhash"),
            timestamp=datetime.fromtimestamp(block["time"]),
            tx_count=len(block.get("tx", [])),
            size=block["size"],
            difficulty=block["difficulty"],
            nonce=block["nonce"],
            merkle_root=block["merkleroot"],
            confirmations=block.get("confirmations", 0)
        )
    except ZcashRPCError as e:
        if "Block height out of range" in str(e.message):
            raise HTTPException(status_code=404, detail="Block not found")
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/block/hash/{block_hash}", response_model=BlockResponse)
async def get_block_by_hash(
    block_hash: str = Path(..., min_length=64, max_length=64, description="Block hash")
):
    """
    Get block by hash.
    """
    try:
        block = zcash_rpc.getblock(block_hash, 1)
        
        return BlockResponse(
            height=block["height"],
            hash=block["hash"],
            previous_hash=block.get("previousblockhash"),
            timestamp=datetime.fromtimestamp(block["time"]),
            tx_count=len(block.get("tx", [])),
            size=block["size"],
            difficulty=block["difficulty"],
            nonce=block["nonce"],
            merkle_root=block["merkleroot"],
            confirmations=block.get("confirmations", 0)
        )
    except ZcashRPCError as e:
        if "Block not found" in str(e.message):
            raise HTTPException(status_code=404, detail="Block not found")
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/blocks/recent", response_model=List[BlockSummaryResponse])
async def get_recent_blocks(
    limit: int = Query(default=10, ge=1, le=100)
):
    """
    Get most recent blocks.
    """
    try:
        block_count = zcash_rpc.getblockcount()
        blocks = []
        
        for height in range(block_count, max(block_count - limit, -1), -1):
            block_hash = zcash_rpc.getblockhash(height)
            block = zcash_rpc.getblock(block_hash, 1)
            
            blocks.append(BlockSummaryResponse(
                height=block["height"],
                hash=block["hash"],
                timestamp=datetime.fromtimestamp(block["time"]),
                tx_count=len(block.get("tx", [])),
                size=block["size"]
            ))
        
        return blocks
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/block/{identifier}/transactions")
async def get_block_transactions(
    identifier: str = Path(..., description="Block height or hash")
):
    """
    Get transactions in a specific block.
    
    Privacy Note: Shielded transaction details are encrypted and not visible.
    Only transaction existence and type can be determined.
    """
    try:
        # Determine if identifier is height or hash
        if identifier.isdigit():
            block_hash = zcash_rpc.getblockhash(int(identifier))
        else:
            block_hash = identifier
        
        block = zcash_rpc.getblock(block_hash, 2)  # Verbosity 2 includes tx details
        
        transactions = []
        for tx in block.get("tx", []):
            tx_type = classify_transaction(tx)
            transactions.append({
                "txid": tx["txid"],
                "type": tx_type,
                "size": tx.get("size", 0),
                "has_shielded": tx_type != "transparent"
            })
        
        return {
            "block_height": block["height"],
            "block_hash": block["hash"],
            "tx_count": len(transactions),
            "transactions": transactions
        }
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/tx/{txid}", response_model=TransactionResponse)
async def get_transaction(
    txid: str = Path(..., min_length=64, max_length=64, description="Transaction ID")
):
    """
    Get transaction details.
    
    Privacy Note: For shielded transactions, amounts and addresses are encrypted.
    Only the transaction type and existence can be determined.
    """
    try:
        tx = zcash_rpc.getrawtransaction(txid, 1)
        
        tx_type = classify_transaction(tx)
        
        # Check for shielded components
        has_shielded = (
            len(tx.get("vjoinsplit", [])) > 0 or
            len(tx.get("vShieldedSpend", [])) > 0 or
            len(tx.get("vShieldedOutput", [])) > 0 or
            len(tx.get("orchard", {}).get("actions", [])) > 0
        )
        
        # Get timestamp from block if confirmed
        timestamp = None
        block_height = None
        if tx.get("blockhash"):
            try:
                block = zcash_rpc.getblock(tx["blockhash"], 1)
                timestamp = datetime.fromtimestamp(block["time"])
                block_height = block["height"]
            except:
                pass
        
        return TransactionResponse(
            txid=tx["txid"],
            block_hash=tx.get("blockhash"),
            block_height=block_height,
            timestamp=timestamp,
            confirmations=tx.get("confirmations", 0),
            size=tx.get("size", 0),
            has_transparent_inputs=len(tx.get("vin", [])) > 0,
            has_transparent_outputs=len(tx.get("vout", [])) > 0,
            has_shielded_components=has_shielded,
            tx_type=tx_type
        )
    except ZcashRPCError as e:
        if "No such mempool or blockchain transaction" in str(e.message):
            raise HTTPException(status_code=404, detail="Transaction not found")
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/mempool/transactions", response_model=List[TransactionSummaryResponse])
async def get_mempool_transactions(
    limit: int = Query(default=20, ge=1, le=100)
):
    """
    Get pending transactions in mempool.
    """
    try:
        mempool = zcash_rpc.getrawmempool(verbose=False)
        
        transactions = []
        for txid in mempool[:limit]:
            try:
                tx = zcash_rpc.getrawtransaction(txid, 1)
                tx_type = classify_transaction(tx)
                
                transactions.append(TransactionSummaryResponse(
                    txid=txid,
                    timestamp=None,
                    tx_type=tx_type
                ))
            except:
                continue
        
        return transactions
    except ZcashRPCError as e:
        raise HTTPException(status_code=503, detail=f"Zcash node error: {e.message}")


@router.get("/search")
async def search(
    query: str = Query(..., min_length=1, description="Block height, block hash, or transaction ID")
):
    """
    Search for a block or transaction.
    Returns the type of result found and its data.
    """
    query = query.strip()
    
    # Try as block height
    if query.isdigit():
        try:
            height = int(query)
            block_hash = zcash_rpc.getblockhash(height)
            return {"type": "block", "height": height, "hash": block_hash}
        except ZcashRPCError:
            pass
    
    # Try as block hash (64 chars)
    if len(query) == 64:
        try:
            block = zcash_rpc.getblock(query, 1)
            return {"type": "block", "height": block["height"], "hash": query}
        except ZcashRPCError:
            pass
        
        # Try as transaction ID
        try:
            tx = zcash_rpc.getrawtransaction(query, 1)
            return {"type": "transaction", "txid": query, "block_hash": tx.get("blockhash")}
        except ZcashRPCError:
            pass
    
    raise HTTPException(status_code=404, detail="Not found. Enter a valid block height, block hash, or transaction ID.")
