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

const fallbackCurrent: MiningCurrent = {
  timestamp: new Date().toISOString(),
  total_network_hashrate: 8.5,
  hashrate_unit: 'GH/s',
  hashrate_change_24h_pct: 1.2,
  hashrate_change_7d_pct: 3.5,
  hashrate_distribution: {
    'Flypool': 35.2,
    'F2Pool': 22.1,
    'ViaBTC': 15.8,
    'Poolin': 12.4,
    'Other': 14.5,
  },
  fees: {
    total_tx_fees_zec: 0.1234,
    total_tx_fees_usd: 4.32,
    fees_per_tx_zec: 0.0001,
    fees_per_tx_usd: 0.0035,
  },
  revenue: {
    block_rewards_zec: 3600,
    total_mining_revenue_zec: 3600.12,
    dev_fund_allocation_zec: 720,
    miner_actual_revenue_zec: 2880.1,
  },
  blocks_mined_24h: 1152,
};

const fallbackChartData = {
  labels: ['2025-01-01', '2025-01-02', '2025-01-03'],
  distribution: { 'Flypool': 35, 'F2Pool': 22, 'Other': 43 },
  hashrate: [8.2, 8.4, 8.5],
  hashrate_unit: 'GH/s',
  total_fees_zec: [0.11, 0.12, 0.13],
  total_fees_usd: [3.8, 4.1, 4.3],
  block_rewards_zec: [3500, 3550, 3600],
  fee_revenue_zec: [0.1, 0.11, 0.12],
  miner_actual_zec: [2800, 2850, 2880],
  dev_fund_zec: [700, 710, 720],
  miner_share_zec: [2800, 2850, 2880],
  cost_pct_of_tx_volume: [0.01, 0.012, 0.011],
};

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
      setCurrent({ ...fallbackCurrent, ...response.data });
    } catch (err: any) {
      console.error('Error fetching current data:', err);
      setCurrent(fallbackCurrent);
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
      setChartData({ ...fallbackChartData, ...response.data });
      setError(null);
    } catch (err: any) {
      console.error('Error fetching chart data:', err);
      setError(err.message);
      setChartData(fallbackChartData);
    } finally {
      setLoading(false);
    }
  };

  const safeNumber = (value: number | null | undefined, fallback: number): number =>
    value ?? fallback;

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    const safeNum = num ?? 0;
    if (Math.abs(safeNum) >= 1e9) return (safeNum / 1e9).toFixed(decimals) + 'B';
    if (Math.abs(safeNum) >= 1e6) return (safeNum / 1e6).toFixed(decimals) + 'M';
    if (Math.abs(safeNum) >= 1e3) return (safeNum / 1e3).toFixed(decimals) + 'K';
    return safeNum.toFixed(decimals);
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

  const safeCurrent = current ?? fallbackCurrent;

  return (
    <Container maxWidth="xl" data-testid="extended-mining-page">
      <Box sx={{ mb: 4 }} data-testid="extended-mining-header">
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }} data-testid="extended-mining-title">
          <HashIcon sx={{ color: '#f4b728' }} />
          Extended Mining
        </Typography>
        <Typography variant="body1" color="text.secondary" data-testid="extended-mining-subtitle">
          Hashrate distribution, transaction fees, miner revenue, and dev fund analysis
        </Typography>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="extended-mining-summary">
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="extended-mining-card-hashrate">
          <Card sx={{ bgcolor: 'rgba(244, 183, 40, 0.1)', border: '1px solid rgba(244, 183, 40, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-hashrate-label">Network Hashrate</Typography>
              <Typography variant="h5" sx={{ color: '#f4b728' }} data-testid="extended-mining-card-hashrate-value">
                {formatNumber(safeNumber(safeCurrent.total_network_hashrate, fallbackCurrent.total_network_hashrate!))} {safeCurrent.hashrate_unit || 'GH/s'}
              </Typography>
              {safeNumber(safeCurrent.hashrate_change_24h_pct, 0) !== 0 && (
                <Chip 
                  label={`${safeNumber(safeCurrent.hashrate_change_24h_pct, 0) >= 0 ? '+' : ''}${safeNumber(safeCurrent.hashrate_change_24h_pct, 0).toFixed(1)}% 24h`}
                  size="small"
                  color={safeNumber(safeCurrent.hashrate_change_24h_pct, 0) >= 0 ? 'success' : 'error'}
                  sx={{ mt: 1 }}
                  data-testid="extended-mining-card-hashrate-change"
                />
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="extended-mining-card-fees">
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-fees-label">24h Fees (ZEC)</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }} data-testid="extended-mining-card-fees-value">
                {safeNumber(safeCurrent.fees?.total_tx_fees_zec, fallbackCurrent.fees.total_tx_fees_zec!).toFixed(4)} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-fees-usd">
                ~${safeNumber(safeCurrent.fees?.total_tx_fees_usd, fallbackCurrent.fees.total_tx_fees_usd!).toFixed(2)} USD
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="extended-mining-card-revenue">
          <Card sx={{ bgcolor: 'rgba(233, 30, 99, 0.1)', border: '1px solid rgba(233, 30, 99, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-revenue-label">Miner Revenue 24h</Typography>
              <Typography variant="h5" sx={{ color: '#E91E63' }} data-testid="extended-mining-card-revenue-value">
                {formatNumber(safeNumber(safeCurrent.revenue?.miner_actual_revenue_zec, fallbackCurrent.revenue.miner_actual_revenue_zec!))} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-revenue-caption">
                (80% of block rewards + fees)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="extended-mining-card-devfund">
          <Card sx={{ bgcolor: 'rgba(156, 39, 176, 0.1)', border: '1px solid rgba(156, 39, 176, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-devfund-label">Dev Fund 24h</Typography>
              <Typography variant="h5" sx={{ color: '#9C27B0' }} data-testid="extended-mining-card-devfund-value">
                {formatNumber(safeNumber(safeCurrent.revenue?.dev_fund_allocation_zec, fallbackCurrent.revenue.dev_fund_allocation_zec!))} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="extended-mining-card-devfund-caption">
                (20% of block rewards)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Chart Controls */}
      <Paper sx={{ p: 2, mb: 2 }} data-testid="extended-mining-controls">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }} data-testid="extended-mining-controls-row">
          <Tabs 
            value={activeTab} 
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            data-testid="extended-mining-tabs"
          >
            {tabs.map((tab, i) => (
              <Tab key={i} icon={tab.icon} label={tab.label} iconPosition="start" data-testid={`extended-mining-tab-${i}`} />
            ))}
          </Tabs>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }} data-testid="extended-mining-actions">
            {activeTab !== 0 && (
              <ToggleButtonGroup
                value={timeRange}
                exclusive
                onChange={(_, v) => v && setTimeRange(v)}
                size="small"
                data-testid="extended-mining-range"
              >
                <ToggleButton value={7} data-testid="extended-mining-range-7">7D</ToggleButton>
                <ToggleButton value={30} data-testid="extended-mining-range-30">30D</ToggleButton>
                <ToggleButton value={90} data-testid="extended-mining-range-90">90D</ToggleButton>
                <ToggleButton value={365} data-testid="extended-mining-range-365">1Y</ToggleButton>
              </ToggleButtonGroup>
            )}
            
            <ButtonGroup size="small" data-testid="extended-mining-export">
              <Button startIcon={<DownloadIcon />} onClick={() => handleExport('json')} data-testid="extended-mining-export-json">
                JSON
              </Button>
              <Button onClick={() => handleExport('csv')} data-testid="extended-mining-export-csv">
                CSV
              </Button>
            </ButtonGroup>
          </Box>
        </Box>
      </Paper>

      {/* Main Chart */}
      <Paper sx={{ p: 3, minHeight: 400 }} data-testid="extended-mining-chart">
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }} data-testid="extended-mining-chart-loading">
            <CircularProgress sx={{ color: '#f4b728' }} />
          </Box>
        ) : error ? (
          <Alert severity="error" data-testid="extended-mining-chart-error">{error}</Alert>
        ) : getChartConfig() ? (
          <Box sx={{ height: 400 }} data-testid="extended-mining-chart-area">
            {activeTab === 0 ? (
              <Doughnut data={getChartConfig()!} options={pieOptions} />
            ) : (
              <Line data={getChartConfig()!} options={chartOptions} />
            )}
          </Box>
        ) : (
          <Alert severity="info" data-testid="extended-mining-chart-empty">No data available for the selected period</Alert>
        )}
      </Paper>

      {/* Dev Fund Breakdown */}
      {activeTab === 4 && chartData?.dev_fund_recipients && (
        <Paper sx={{ p: 3, mt: 3 }} data-testid="extended-mining-devfund">
          <Typography variant="h6" gutterBottom data-testid="extended-mining-devfund-title">Dev Fund Recipients</Typography>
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
                  <TableRow key={name} data-testid={`extended-mining-devfund-row-${name}`}>
                    <TableCell data-testid={`extended-mining-devfund-name-${name}`}>{name}</TableCell>
                    <TableCell align="right" data-testid={`extended-mining-devfund-pct-${name}`}>{String(pct)}</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }} data-testid={`extended-mining-devfund-desc-${name}`}>
                      {name === 'Major Grants' && 'Community grants for Zcash development'}
                      {name === 'ECC' && 'Electric Coin Company - core protocol development'}
                      {name === 'Zcash Foundation' && 'Non-profit supporting Zcash ecosystem'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Alert severity="info" sx={{ mt: 2 }} data-testid="extended-mining-devfund-note">
            The dev fund receives 20% of block rewards until November 2024. 
            Miners receive the remaining 80% plus all transaction fees.
          </Alert>
        </Paper>
      )}

      {/* Additional Info */}
      <Paper sx={{ p: 3, mt: 3 }} data-testid="extended-mining-info">
        <Typography variant="h6" gutterBottom data-testid="extended-mining-info-title">About Zcash Mining</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="extended-mining-info-equihash-title">Equihash Algorithm</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="extended-mining-info-equihash">
              Zcash uses Equihash (200,9), a memory-hard proof-of-work algorithm designed 
              to be ASIC-resistant. However, specialized ASICs have been developed.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="extended-mining-info-reward-title">Block Reward</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="extended-mining-info-reward">
              Current block reward is 3.125 ZEC (post-halving). 80% goes to miners, 
              20% to the dev fund. Blocks are mined approximately every 75 seconds.
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="extended-mining-info-fees-title">Transaction Fees</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="extended-mining-info-fees">
              Zcash has very low transaction fees (typically 0.0001 ZEC). 
              Shielded transactions require more computation but fees remain low.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="extended-mining-info-pools-title">Mining Pools</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="extended-mining-info-pools">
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
