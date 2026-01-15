/**
 * Extended Mining Page
 * Displays hashrate distribution, fee metrics, miner revenue, and cost analysis.
 * Equivalent to blockchain.com's Mining section with Zcash-specific dev fund metrics.
 */
import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  ToggleButton,
  ToggleButtonGroup,
  Chip,
  Divider,
  Button,
  ButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  Memory as HashIcon,
  AttachMoney as FeeIcon,
  AccountBalance as RevenueIcon,
  PieChart as PieIcon,
  TrendingUp as TrendingIcon,
  Download as DownloadIcon,
  Foundation as DevFundIcon,
} from '@mui/icons-material';
import { Line, Pie, Doughnut } from 'react-chartjs-2';
import api from '../services/api';

interface MiningCurrent {
  timestamp: string | null;
  total_network_hashrate: number | null;
  hashrate_unit: string;
  hashrate_change_24h_pct: number | null;
  hashrate_change_7d_pct: number | null;
  hashrate_distribution: Record<string, number> | null;
  fees: {
    total_tx_fees_zec: number | null;
    total_tx_fees_usd: number | null;
    fees_per_tx_zec: number | null;
    fees_per_tx_usd: number | null;
  };
  revenue: {
    block_rewards_zec: number | null;
    total_mining_revenue_zec: number | null;
    dev_fund_allocation_zec: number | null;
    miner_actual_revenue_zec: number | null;
  };
  blocks_mined_24h: number | null;
}

const ExtendedMining: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<MiningCurrent | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [timeRange, setTimeRange] = useState(30);
  const [chartData, setChartData] = useState<any>(null);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        labels: { color: '#fff' }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
      }
    },
    scales: {
      x: {
        ticks: { color: '#999', maxRotation: 45 },
        grid: { color: 'rgba(255,255,255,0.1)' }
      },
      y: {
        ticks: { color: '#999' },
        grid: { color: 'rgba(255,255,255,0.1)' }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: { color: '#fff' }
      },
      tooltip: {
        callbacks: {
          label: (context: any) => `${context.label}: ${context.parsed.toFixed(1)}%`
        }
      }
    }
  };

  const tabs = [
    { label: 'Hashrate Distribution', icon: <PieIcon /> },
    { label: 'Hashrate History', icon: <HashIcon /> },
    { label: 'Transaction Fees', icon: <FeeIcon /> },
    { label: 'Miner Revenue', icon: <RevenueIcon /> },
    { label: 'Dev Fund', icon: <DevFundIcon /> },
    { label: 'Cost Metrics', icon: <TrendingIcon /> },
  ];

  useEffect(() => {
    fetchCurrentData();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [activeTab, timeRange]);

  const fetchCurrentData = async () => {
    try {
      const response = await api.get('/extended-mining/current');
      setCurrent(response.data);
    } catch (err: any) {
      console.error('Error fetching current data:', err);
    }
  };

  const fetchChartData = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      switch (activeTab) {
        case 0:
          endpoint = '/extended-mining/hashrate-distribution';
          break;
        case 1:
          endpoint = '/extended-mining/hashrate-history';
          break;
        case 2:
          endpoint = '/extended-mining/transaction-fees';
          break;
        case 3:
          endpoint = '/extended-mining/miner-revenue';
          break;
        case 4:
          endpoint = '/extended-mining/dev-fund';
          break;
        case 5:
          endpoint = '/extended-mining/cost-metrics';
          break;
      }
      const response = await api.get(`${endpoint}?days=${timeRange}`);
      setChartData(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching chart data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    if (Math.abs(num) >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
    if (Math.abs(num) >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
    if (Math.abs(num) >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
    return num.toFixed(decimals);
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString();
  };

  const generateColors = (count: number): string[] => {
    const baseColors = [
      '#f4b728', '#2196F3', '#4CAF50', '#E91E63', '#9C27B0', 
      '#FF5722', '#00BCD4', '#FFC107', '#795548', '#607D8B'
    ];
    return Array.from({ length: count }, (_, i) => baseColors[i % baseColors.length]);
  };

  const getChartConfig = () => {
    if (!chartData) return null;
    
    switch (activeTab) {
      case 0: // Hashrate Distribution (Pie)
        if (!chartData.distribution) return null;
        const pools = Object.keys(chartData.distribution);
        const percentages = Object.values(chartData.distribution) as number[];
        return {
          labels: pools,
          datasets: [{
            data: percentages,
            backgroundColor: generateColors(pools.length),
            borderWidth: 0,
          }]
        };
      
      case 1: // Hashrate History
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [{
            label: `Network Hashrate (${chartData.hashrate_unit || 'GH/s'})`,
            data: chartData.hashrate || [],
            borderColor: '#f4b728',
            backgroundColor: 'rgba(244, 183, 40, 0.1)',
            fill: true,
            tension: 0.4,
          }]
        };
      
      case 2: // Transaction Fees
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Total Fees (ZEC)',
              data: chartData.total_fees_zec || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              fill: true,
              tension: 0.4,
              yAxisID: 'y',
            },
            {
              label: 'Total Fees (USD)',
              data: chartData.total_fees_usd || [],
              borderColor: '#2196F3',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
              yAxisID: 'y1',
            }
          ]
        };
      
      case 3: // Miner Revenue
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Block Rewards (ZEC)',
              data: chartData.block_rewards_zec || [],
              borderColor: '#f4b728',
              backgroundColor: 'rgba(244, 183, 40, 0.2)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Fee Revenue (ZEC)',
              data: chartData.fee_revenue_zec || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.2)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Miner Actual (ZEC)',
              data: chartData.miner_actual_zec || [],
              borderColor: '#E91E63',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
            }
          ]
        };
      
      case 4: // Dev Fund
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Dev Fund (ZEC)',
              data: chartData.dev_fund_zec || [],
              borderColor: '#9C27B0',
              backgroundColor: 'rgba(156, 39, 176, 0.2)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Miner Share (ZEC)',
              data: chartData.miner_share_zec || [],
              borderColor: '#f4b728',
              backgroundColor: 'rgba(244, 183, 40, 0.2)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      
      case 5: // Cost Metrics
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Cost % of Tx Volume',
              data: chartData.cost_pct_of_tx_volume || [],
              borderColor: '#FF5722',
              backgroundColor: 'rgba(255, 87, 34, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      
      default:
        return null;
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const response = await api.get(`/extended-mining/export?format=${format}&days=${timeRange}`);
      const data = format === 'csv' ? response.data.csv : JSON.stringify(response.data.data, null, 2);
      const blob = new Blob([data], { type: format === 'csv' ? 'text/csv' : 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `extended-mining-${timeRange}d.${format}`;
      a.click();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <HashIcon sx={{ color: '#f4b728' }} />
          Extended Mining
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Hashrate distribution, transaction fees, miner revenue, and dev fund analysis
        </Typography>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'rgba(244, 183, 40, 0.1)', border: '1px solid rgba(244, 183, 40, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Network Hashrate</Typography>
              <Typography variant="h5" sx={{ color: '#f4b728' }}>
                {formatNumber(current?.total_network_hashrate)} {current?.hashrate_unit || 'GH/s'}
              </Typography>
              {current?.hashrate_change_24h_pct !== null && current?.hashrate_change_24h_pct !== undefined && (
                <Chip 
                  label={`${(current.hashrate_change_24h_pct ?? 0) >= 0 ? '+' : ''}${current.hashrate_change_24h_pct?.toFixed(1)}% 24h`}
                  size="small"
                  color={(current.hashrate_change_24h_pct ?? 0) >= 0 ? 'success' : 'error'}
                  sx={{ mt: 1 }}
                />
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">24h Fees (ZEC)</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }}>
                {current?.fees?.total_tx_fees_zec?.toFixed(4) || 'N/A'} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary">
                ~${current?.fees?.total_tx_fees_usd?.toFixed(2) || 'N/A'} USD
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'rgba(233, 30, 99, 0.1)', border: '1px solid rgba(233, 30, 99, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Miner Revenue 24h</Typography>
              <Typography variant="h5" sx={{ color: '#E91E63' }}>
                {formatNumber(current?.revenue?.miner_actual_revenue_zec)} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary">
                (80% of block rewards + fees)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'rgba(156, 39, 176, 0.1)', border: '1px solid rgba(156, 39, 176, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Dev Fund 24h</Typography>
              <Typography variant="h5" sx={{ color: '#9C27B0' }}>
                {formatNumber(current?.revenue?.dev_fund_allocation_zec)} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary">
                (20% of block rewards)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Chart Controls */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Tabs 
            value={activeTab} 
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {tabs.map((tab, i) => (
              <Tab key={i} icon={tab.icon} label={tab.label} iconPosition="start" />
            ))}
          </Tabs>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {activeTab !== 0 && (
              <ToggleButtonGroup
                value={timeRange}
                exclusive
                onChange={(_, v) => v && setTimeRange(v)}
                size="small"
              >
                <ToggleButton value={7}>7D</ToggleButton>
                <ToggleButton value={30}>30D</ToggleButton>
                <ToggleButton value={90}>90D</ToggleButton>
                <ToggleButton value={365}>1Y</ToggleButton>
              </ToggleButtonGroup>
            )}
            
            <ButtonGroup size="small">
              <Button startIcon={<DownloadIcon />} onClick={() => handleExport('json')}>
                JSON
              </Button>
              <Button onClick={() => handleExport('csv')}>
                CSV
              </Button>
            </ButtonGroup>
          </Box>
        </Box>
      </Paper>

      {/* Main Chart */}
      <Paper sx={{ p: 3, minHeight: 400 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
            <CircularProgress sx={{ color: '#f4b728' }} />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : getChartConfig() ? (
          <Box sx={{ height: 400 }}>
            {activeTab === 0 ? (
              <Doughnut data={getChartConfig()!} options={pieOptions} />
            ) : (
              <Line data={getChartConfig()!} options={chartOptions} />
            )}
          </Box>
        ) : (
          <Alert severity="info">No data available for the selected period</Alert>
        )}
      </Paper>

      {/* Dev Fund Breakdown */}
      {activeTab === 4 && chartData?.dev_fund_recipients && (
        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>Dev Fund Recipients</Typography>
          <Divider sx={{ mb: 2 }} />
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Recipient</TableCell>
                  <TableCell align="right">Allocation</TableCell>
                  <TableCell>Description</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(chartData.dev_fund_recipients).map(([name, pct]) => (
                  <TableRow key={name}>
                    <TableCell>{name}</TableCell>
                    <TableCell align="right">{String(pct)}</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>
                      {name === 'Major Grants' && 'Community grants for Zcash development'}
                      {name === 'ECC' && 'Electric Coin Company - core protocol development'}
                      {name === 'Zcash Foundation' && 'Non-profit supporting Zcash ecosystem'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Alert severity="info" sx={{ mt: 2 }}>
            The dev fund receives 20% of block rewards until November 2024. 
            Miners receive the remaining 80% plus all transaction fees.
          </Alert>
        </Paper>
      )}

      {/* Additional Info */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>About Zcash Mining</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary">Equihash Algorithm</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Zcash uses Equihash (200,9), a memory-hard proof-of-work algorithm designed 
              to be ASIC-resistant. However, specialized ASICs have been developed.
            </Typography>
            
            <Typography variant="subtitle2" color="primary">Block Reward</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Current block reward is 3.125 ZEC (post-halving). 80% goes to miners, 
              20% to the dev fund. Blocks are mined approximately every 75 seconds.
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary">Transaction Fees</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Zcash has very low transaction fees (typically 0.0001 ZEC). 
              Shielded transactions require more computation but fees remain low.
            </Typography>
            
            <Typography variant="subtitle2" color="primary">Mining Pools</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Mining is distributed across various pools. Solo mining is less common 
              due to the difficulty level. Pool distribution affects network decentralization.
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default ExtendedMining;
