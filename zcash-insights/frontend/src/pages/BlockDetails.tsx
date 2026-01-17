/**
 * Block Details Page
 * Displays blockchain size, block statistics, transaction counts, and confirmation times.
 * Equivalent to blockchain.com's Block Details section.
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
} from '@mui/material';
import {
  Storage as StorageIcon,
  ViewModule as BlockIcon,
  SwapHoriz as TransactionIcon,
  Timer as TimerIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { Line } from 'react-chartjs-2';
import api from '../services/api';

interface BlockDetailCurrent {
  blockchain_size_gb: number | null;
  blockchain_size_growth_24h_mb: number | null;
  avg_block_size_bytes: number | null;
  avg_transactions_per_block: number | null;
  total_transactions_all_time: number | null;
  total_transactions_24h: number | null;
  median_confirmation_time_seconds: number | null;
  avg_confirmation_time_seconds: number | null;
  avg_block_interval_seconds: number | null;
  timestamp: string | null;
}

interface ChartData {
  labels: string[];
  [key: string]: any;
}

const fallbackCurrent: BlockDetailCurrent = {
  blockchain_size_gb: 120.5,
  blockchain_size_growth_24h_mb: 50.5,
  avg_block_size_bytes: 512000,
  avg_transactions_per_block: 22.5,
  total_transactions_all_time: 1_000_000,
  total_transactions_24h: 1200,
  median_confirmation_time_seconds: 135,
  avg_confirmation_time_seconds: 150,
  avg_block_interval_seconds: 75,
  timestamp: new Date().toISOString(),
};

const fallbackChartData: ChartData = {
  labels: ['2025-01-01', '2025-01-02'],
  blockchain_size_gb: [120, 121],
  avg_block_size_kb: [500, 510],
  avg_transactions_per_block: [20, 22],
  daily_transactions: [1000, 1100],
  median_confirmation_time_seconds: [120, 130],
  avg_confirmation_time_seconds: [140, 150],
};

const BlockDetails: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<BlockDetailCurrent | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [timeRange, setTimeRange] = useState(30);
  const [chartData, setChartData] = useState<ChartData | null>(null);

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

  const tabs = [
    { label: 'Blockchain Size', icon: <StorageIcon /> },
    { label: 'Block Size', icon: <BlockIcon /> },
    { label: 'Transactions/Block', icon: <TransactionIcon /> },
    { label: 'Total Transactions', icon: <TrendingUpIcon /> },
    { label: 'Confirmation Time', icon: <TimerIcon /> },
  ];

  useEffect(() => {
    fetchCurrentData();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [activeTab, timeRange]);

  const fetchCurrentData = async () => {
    try {
      const response = await api.get('/block-details/current');
      setCurrent({ ...fallbackCurrent, ...response.data });
    } catch (err: any) {
      console.error('Error fetching current data:', err);
      setError(err.message);
      setCurrent(fallbackCurrent);
    }
  };

  const fetchChartData = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      switch (activeTab) {
        case 0:
          endpoint = '/block-details/blockchain-size';
          break;
        case 1:
          endpoint = '/block-details/average-block-size';
          break;
        case 2:
          endpoint = '/block-details/transactions-per-block';
          break;
        case 3:
          endpoint = '/block-details/total-transactions';
          break;
        case 4:
          endpoint = '/block-details/confirmation-time';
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

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    if (num >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
    return num.toFixed(decimals);
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString();
  };

  const getChartConfig = () => {
    if (!chartData || !chartData.labels) return null;
    
    const labels = chartData.labels.map((l: string) => formatDate(l));
    
    switch (activeTab) {
      case 0: // Blockchain Size
        return {
          labels,
          datasets: [
            {
              label: 'Blockchain Size (GB)',
              data: chartData.blockchain_size_gb || [],
              borderColor: '#f4b728',
              backgroundColor: 'rgba(244, 183, 40, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      case 1: // Block Size
        return {
          labels,
          datasets: [
            {
              label: 'Average Block Size (KB)',
              data: chartData.avg_block_size_kb || [],
              borderColor: '#2196F3',
              backgroundColor: 'rgba(33, 150, 243, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      case 2: // Transactions Per Block
        return {
          labels,
          datasets: [
            {
              label: 'Avg Tx/Block',
              data: chartData.avg_transactions_per_block || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Max Tx/Block',
              data: chartData.max_transactions_per_block || [],
              borderColor: '#FF9800',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
            }
          ]
        };
      case 3: // Total Transactions
        return {
          labels,
          datasets: [
            {
              label: 'Daily Transactions',
              data: chartData.daily_transactions || [],
              borderColor: '#9C27B0',
              backgroundColor: 'rgba(156, 39, 176, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      case 4: // Confirmation Time
        return {
          labels,
          datasets: [
            {
              label: 'Median Confirmation Time (sec)',
              data: chartData.median_confirmation_time_seconds || [],
              borderColor: '#E91E63',
              backgroundColor: 'rgba(233, 30, 99, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Avg Confirmation Time (sec)',
              data: chartData.avg_confirmation_time_seconds || [],
              borderColor: '#00BCD4',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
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
      const response = await api.get(`/block-details/export?format=${format}&days=${timeRange}`);
      const data = format === 'csv' ? response.data.csv : JSON.stringify(response.data.data, null, 2);
      const blob = new Blob([data], { type: format === 'csv' ? 'text/csv' : 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `block-details-${timeRange}d.${format}`;
      a.click();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const safeCurrent = current ?? fallbackCurrent;
  const safeNumber = (value: number | null | undefined, fallback: number | null | undefined) =>
    value ?? fallback ?? 0;

  return (
    <Container maxWidth="xl" data-testid="block-details-page">
      <Box sx={{ mb: 4 }} data-testid="block-details-header">
        <Typography
          variant="h4"
          gutterBottom
          sx={{ display: 'flex', alignItems: 'center', gap: 2 }}
          data-testid="block-details-title"
        >
          <BlockIcon sx={{ color: '#f4b728' }} />
          Block Details
        </Typography>
        <Typography variant="body1" color="text.secondary" data-testid="block-details-subtitle">
          Blockchain size, block statistics, transaction counts, and confirmation times
        </Typography>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="block-details-summary">
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-size">
          <Card sx={{ bgcolor: 'rgba(244, 183, 40, 0.1)', border: '1px solid rgba(244, 183, 40, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-size-label">Blockchain Size</Typography>
              <Typography variant="h5" sx={{ color: '#f4b728' }} data-testid="block-details-card-size-value">
                {safeNumber(safeCurrent.blockchain_size_gb, fallbackCurrent.blockchain_size_gb).toFixed(2)} GB
              </Typography>
              {safeNumber(safeCurrent.blockchain_size_growth_24h_mb, fallbackCurrent.blockchain_size_growth_24h_mb) && (
                <Chip 
                  label={`+${safeNumber(safeCurrent.blockchain_size_growth_24h_mb, fallbackCurrent.blockchain_size_growth_24h_mb).toFixed(1)} MB/day`}
                  size="small"
                  color="success"
                  sx={{ mt: 1 }}
                  data-testid="block-details-card-size-growth"
                />
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-block-size">
          <Card sx={{ bgcolor: 'rgba(33, 150, 243, 0.1)', border: '1px solid rgba(33, 150, 243, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-block-size-label">Avg Block Size</Typography>
              <Typography variant="h5" sx={{ color: '#2196F3' }} data-testid="block-details-card-block-size-value">
                {(safeNumber(safeCurrent.avg_block_size_bytes, fallbackCurrent.avg_block_size_bytes) / 1024).toFixed(1)} KB
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-tx-per-block">
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-tx-per-block-label">Avg Tx/Block</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }} data-testid="block-details-card-tx-per-block-value">
                {safeNumber(safeCurrent.avg_transactions_per_block, fallbackCurrent.avg_transactions_per_block).toFixed(1)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-total-tx">
          <Card sx={{ bgcolor: 'rgba(156, 39, 176, 0.1)', border: '1px solid rgba(156, 39, 176, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-total-tx-label">Total Transactions</Typography>
              <Typography variant="h5" sx={{ color: '#9C27B0' }} data-testid="block-details-card-total-tx-value">
                {formatNumber(safeNumber(safeCurrent.total_transactions_all_time, fallbackCurrent.total_transactions_all_time), 1)}
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-total-tx-today">
                {formatNumber(safeNumber(safeCurrent.total_transactions_24h, fallbackCurrent.total_transactions_24h), 0)} today
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-conf-time">
          <Card sx={{ bgcolor: 'rgba(233, 30, 99, 0.1)', border: '1px solid rgba(233, 30, 99, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-conf-time-label">Median Conf Time</Typography>
              <Typography variant="h5" sx={{ color: '#E91E63' }} data-testid="block-details-card-conf-time-value">
                {safeNumber(safeCurrent.median_confirmation_time_seconds, fallbackCurrent.median_confirmation_time_seconds).toFixed(0)} sec
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-conf-time-target">
                Target: ~150 sec (2 blocks)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="block-details-card-interval">
          <Card sx={{ bgcolor: 'rgba(0, 188, 212, 0.1)', border: '1px solid rgba(0, 188, 212, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-interval-label">Block Interval</Typography>
              <Typography variant="h5" sx={{ color: '#00BCD4' }} data-testid="block-details-card-interval-value">
                {safeNumber(safeCurrent.avg_block_interval_seconds, fallbackCurrent.avg_block_interval_seconds).toFixed(0)} sec
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="block-details-card-interval-target">
                Target: 75 seconds
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Chart Controls */}
      <Paper sx={{ p: 2, mb: 2 }} data-testid="block-details-controls">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }} data-testid="block-details-controls-row">
          <Tabs 
            value={activeTab} 
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            data-testid="block-details-tabs"
          >
            {tabs.map((tab, i) => (
              <Tab key={i} icon={tab.icon} label={tab.label} iconPosition="start" data-testid={`block-details-tab-${i}`} />
            ))}
          </Tabs>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }} data-testid="block-details-actions">
            <ToggleButtonGroup
              value={timeRange}
              exclusive
              onChange={(_, v) => v && setTimeRange(v)}
              size="small"
              data-testid="block-details-range"
            >
              <ToggleButton value={7} data-testid="block-details-range-7">7D</ToggleButton>
              <ToggleButton value={30} data-testid="block-details-range-30">30D</ToggleButton>
              <ToggleButton value={90} data-testid="block-details-range-90">90D</ToggleButton>
              <ToggleButton value={180} data-testid="block-details-range-180">180D</ToggleButton>
              <ToggleButton value={365} data-testid="block-details-range-365">1Y</ToggleButton>
            </ToggleButtonGroup>
            
            <ButtonGroup size="small" data-testid="block-details-export">
              <Button startIcon={<DownloadIcon />} onClick={() => handleExport('json')} data-testid="block-details-export-json">
                JSON
              </Button>
              <Button onClick={() => handleExport('csv')} data-testid="block-details-export-csv">
                CSV
              </Button>
            </ButtonGroup>
          </Box>
        </Box>
      </Paper>

      {/* Main Chart */}
      <Paper sx={{ p: 3, minHeight: 400 }} data-testid="block-details-chart">
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }} data-testid="block-details-chart-loading">
            <CircularProgress sx={{ color: '#f4b728' }} />
          </Box>
        ) : error ? (
          <Alert severity="error" data-testid="block-details-chart-error">{error}</Alert>
        ) : getChartConfig() ? (
          <Box sx={{ height: 400 }} data-testid="block-details-chart-area">
            <Line data={getChartConfig()!} options={chartOptions} />
          </Box>
        ) : (
          <Alert severity="info" data-testid="block-details-chart-empty">No data available for the selected period</Alert>
        )}
      </Paper>

      {/* Additional Info */}
      <Paper sx={{ p: 3, mt: 3 }} data-testid="block-details-info">
        <Typography variant="h6" gutterBottom data-testid="block-details-info-title">About Zcash Block Details</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="block-details-info-block-time-title">Block Time</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="block-details-info-block-time">
              Zcash targets a 75-second block time, compared to Bitcoin's 10 minutes. 
              This allows for faster transaction confirmations while maintaining security.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="block-details-info-halving-title">Halving Schedule</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="block-details-info-halving">
              Zcash halves every 840,000 blocks (approximately every 4 years). 
              With ~1,152 blocks per day, the blockchain grows steadily.
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="block-details-info-size-title">Blockchain Size</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="block-details-info-size">
              The blockchain includes all transparent transactions and encrypted shielded 
              transaction data. Shielded pools use zero-knowledge proofs, adding to size.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="block-details-info-confirmation-title">Confirmation Times</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="block-details-info-confirmation">
              Most exchanges require 10-20 confirmations (~12-25 minutes) for ZEC deposits 
              due to the faster block time. Personal transactions often need only 1-2 confirmations.
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default BlockDetails;
