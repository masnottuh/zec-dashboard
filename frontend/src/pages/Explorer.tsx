import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  InputAdornment,
  IconButton,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import SearchIcon from '@mui/icons-material/Search';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { explorerApi } from '../services/api';

interface Block {
  height: number;
  hash: string;
  timestamp: string;
  tx_count: number;
  size: number;
}

interface Transaction {
  txid: string;
  timestamp?: string;
  tx_type: string;
}

const Explorer: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentBlocks, setRecentBlocks] = useState<Block[]>([]);
  const [mempoolTxs, setMempoolTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setError(null);
      const [blocksRes, mempoolRes] = await Promise.allSettled([
        explorerApi.getRecentBlocks(10),
        explorerApi.getMempoolTransactions(10),
      ]);

      if (blocksRes.status === 'fulfilled') {
        setRecentBlocks(blocksRes.value.data);
      }

      if (mempoolRes.status === 'fulfilled') {
        setMempoolTxs(mempoolRes.value.data);
      }
    } catch (err: any) {
      setError('Failed to fetch blockchain data');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    setSearchError(null);

    try {
      const res = await explorerApi.search(searchQuery.trim());
      const result = res.data;

      if (result.type === 'block') {
        navigate(`/explorer/block/${result.height}`);
      } else if (result.type === 'transaction') {
        navigate(`/explorer/tx/${result.txid}`);
      }
    } catch (err: any) {
      setSearchError('Not found. Enter a valid block height, block hash, or transaction ID.');
    } finally {
      setSearchLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const truncateHash = (hash: string, length: number = 16) => {
    if (hash.length <= length * 2) return hash;
    return `${hash.slice(0, length)}...${hash.slice(-length)}`;
  };

  const getTxTypeColor = (type: string) => {
    switch (type) {
      case 'shielded':
        return 'success';
      case 'transparent':
        return 'warning';
      case 'shielding':
        return 'info';
      case 'deshielding':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Blockchain Explorer
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={4}>
        Search blocks and transactions on the Zcash blockchain
      </Typography>

      {/* Search */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Box display="flex" gap={2}>
          <TextField
            fullWidth
            placeholder="Search by block height, block hash, or transaction ID"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="contained"
            onClick={handleSearch}
            disabled={searchLoading || !searchQuery.trim()}
            sx={{ minWidth: 120 }}
          >
            {searchLoading ? <CircularProgress size={24} /> : 'Search'}
          </Button>
        </Box>
        {searchError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {searchError}
          </Alert>
        )}
      </Paper>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Recent Blocks */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Blocks
              </Typography>
              {loading ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress />
                </Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Height</TableCell>
                        <TableCell>Hash</TableCell>
                        <TableCell>Txns</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {recentBlocks.map((block) => (
                        <TableRow
                          key={block.height}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/explorer/block/${block.height}`)}
                        >
                          <TableCell>
                            <Typography color="primary" fontWeight="medium">
                              {block.height.toLocaleString()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={1}>
                              <Typography variant="body2" fontFamily="monospace">
                                {truncateHash(block.hash, 8)}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(block.hash);
                                }}
                              >
                                <ContentCopyIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </TableCell>
                          <TableCell>{block.tx_count}</TableCell>
                          <TableCell>
                            {new Date(block.timestamp).toLocaleTimeString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Mempool Transactions */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending Transactions
              </Typography>
              {loading ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress />
                </Box>
              ) : mempoolTxs.length === 0 ? (
                <Typography color="text.secondary" py={4} textAlign="center">
                  No pending transactions
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Transaction ID</TableCell>
                        <TableCell>Type</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {mempoolTxs.map((tx) => (
                        <TableRow
                          key={tx.txid}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/explorer/tx/${tx.txid}`)}
                        >
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={1}>
                              <Typography
                                variant="body2"
                                fontFamily="monospace"
                                color="primary"
                              >
                                {truncateHash(tx.txid, 12)}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(tx.txid);
                                }}
                              >
                                <ContentCopyIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={tx.tx_type}
                              size="small"
                              color={getTxTypeColor(tx.tx_type) as any}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Privacy Info */}
      <Alert severity="info" sx={{ mt: 4 }}>
        <Typography variant="body2">
          <strong>Privacy Note:</strong> Shielded transaction details (amounts, addresses) are encrypted using zk-SNARKs. 
          Only transaction type and existence can be determined for shielded transactions.
        </Typography>
      </Alert>
    </Container>
  );
};

export default Explorer;
