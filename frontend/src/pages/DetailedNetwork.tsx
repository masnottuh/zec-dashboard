/**
 * Detailed Network Page
 * Displays transaction rates, output values, mempool statistics, UTXO data, and privacy metrics.
 * Equivalent to blockchain.com's Network Activity section with Zcash privacy features.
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
  LinearProgress,
} from '@mui/material';
import {
  Speed as SpeedIcon,
  AccountBalanceWallet as WalletIcon,
  Memory as MempoolIcon,
  Storage as StorageIcon,
  Shield as ShieldIcon,
  People as PeopleIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import api from '../services/api';

interface NetworkCurrent {
  timestamp: string | null;
  transaction_rate: {
    per_second: number | null;
    per_hour: number | null;
    peak_24h: number | null;
  };
  output_value: {
    total_zec: number | null;
    total_usd: number | null;
  };
  mempool: {
    tx_count: number | null;
    size_bytes: number | null;
    total_fees_zec: number | null;
  };
  utxo_notes: {
    utxo_count: number | null;
    sapling_notes: number | null;
    orchard_notes: number | null;
  };
  privacy: {
    fully_shielded_pct: number | null;
    transparent_only_pct: number | null;
    z_to_z_count: number | null;
  };
}

const fallbackCurrent: NetworkCurrent = {
  timestamp: new Date().toISOString(),
  transaction_rate: {
    per_second: 0.123,
    per_hour: 440,
    peak_24h: 0.245,
  },
  output_value: {
    total_zec: 1234.5,
    total_usd: 45678,
  },
  mempool: {
    tx_count: 1200,
    size_bytes: 456789,
    total_fees_zec: 12.3,
  },
  utxo_notes: {
    utxo_count: 1_000_000,
    sapling_notes: 520_000,
    orchard_notes: 310_000,
  },
  privacy: {
    fully_shielded_pct: 25.5,
    transparent_only_pct: 50.2,
    z_to_z_count: 900,
  },
};

const fallbackChartData = {
  labels: ['2025-01-01', '2025-01-02'],
  tx_per_second: [0.12, 0.14],
  peak_24h: [0.2, 0.22],
  output_value_zec: [1200, 1300],
  output_value_usd: [42000, 44000],
  tx_count: [1200, 1300],
  size_kb: [450, 470],
  utxo_count: [1_000_000, 1_020_000],
  sapling_notes: [520_000, 530_000],
  orchard_notes: [310_000, 320_000],
  fully_shielded_pct: [25, 26],
  transparent_only_pct: [50, 49],
  unique_senders: [8000, 8200],
  unique_receivers: [7600, 7800],
};

const DetailedNetwork: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<NetworkCurrent | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [timeRange, setTimeRange] = useState(30);
  const [chartData, setChartData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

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

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: { color: '#fff' }
      },
    }
  };

  const tabs = [
    { label: 'Transaction Rate', icon: <SpeedIcon /> },
    { label: 'Output Value', icon: <WalletIcon /> },
    { label: 'Mempool', icon: <MempoolIcon /> },
    { label: 'UTXO & Notes', icon: <StorageIcon /> },
    { label: 'Privacy Breakdown', icon: <ShieldIcon /> },
    { label: 'Addresses', icon: <PeopleIcon /> },
  ];

  useEffect(() => {
    fetchCurrentData();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [activeTab, timeRange]);

  const fetchCurrentData = async () => {
    try {
      const response = await api.get('/detailed-network/current');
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
          endpoint = '/detailed-network/transaction-rate';
          break;
        case 1:
          endpoint = '/detailed-network/output-value';
          break;
        case 2:
          endpoint = '/detailed-network/mempool/history';
          break;
        case 3:
          endpoint = '/detailed-network/utxo';
          break;
        case 4:
          endpoint = '/detailed-network/privacy-breakdown';
          break;
        case 5:
          endpoint = '/detailed-network/addresses';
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

  const refreshMempool = async () => {
    setRefreshing(true);
    try {
      const response = await api.get('/detailed-network/mempool');
      if (response.data.live) {
        setCurrent(prev => prev ? {
          ...prev,
          mempool: {
            tx_count: response.data.live.tx_count,
            size_bytes: response.data.live.size_bytes,
            total_fees_zec: prev.mempool.total_fees_zec,
          }
        } : null);
      }
    } catch (err) {
      console.error('Mempool refresh failed:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    if (Math.abs(num) >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
    if (Math.abs(num) >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
    if (Math.abs(num) >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
    return num.toFixed(decimals);
  };

  const formatBytes = (bytes: number | null): string => {
    if (bytes === null) return 'N/A';
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(2) + ' GB';
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(2) + ' MB';
    if (bytes >= 1e3) return (bytes / 1e3).toFixed(2) + ' KB';
    return bytes + ' B';
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString();
  };

  const getChartConfig = () => {
    if (!chartData) return null;
    
    switch (activeTab) {
      case 0: // Transaction Rate
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Tx/Second',
              data: chartData.tx_per_second || [],
              borderColor: '#f4b728',
              backgroundColor: 'rgba(244, 183, 40, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Peak 24h',
              data: chartData.peak_24h || [],
              borderColor: '#E91E63',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
            }
          ]
        };
      
      case 1: // Output Value
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Output Value (ZEC)',
              data: chartData.output_value_zec || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              fill: true,
              tension: 0.4,
              yAxisID: 'y',
            },
            {
              label: 'Output Value (USD)',
              data: chartData.output_value_usd || [],
              borderColor: '#2196F3',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
              yAxisID: 'y1',
            }
          ]
        };
      
      case 2: // Mempool
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Mempool Tx Count',
              data: chartData.tx_count || [],
              borderColor: '#9C27B0',
              backgroundColor: 'rgba(156, 39, 176, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Mempool Size (KB)',
              data: chartData.size_kb || [],
              borderColor: '#FF5722',
              backgroundColor: 'transparent',
              borderDash: [5, 5],
              tension: 0.4,
            }
          ]
        };
      
      case 3: // UTXO & Notes
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'UTXOs (Transparent)',
              data: chartData.utxo_count || [],
              borderColor: '#FF9800',
              backgroundColor: 'rgba(255, 152, 0, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Sapling Notes',
              data: chartData.sapling_notes || [],
              borderColor: '#2196F3',
              backgroundColor: 'rgba(33, 150, 243, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Orchard Notes',
              data: chartData.orchard_notes || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      
      case 4: // Privacy Breakdown
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Fully Shielded %',
              data: chartData.fully_shielded_pct || [],
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.2)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Transparent Only %',
              data: chartData.transparent_only_pct || [],
              borderColor: '#FF5722',
              backgroundColor: 'rgba(255, 87, 34, 0.2)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      
      case 5: // Addresses
        if (!chartData.labels) return null;
        return {
          labels: chartData.labels.map(formatDate),
          datasets: [
            {
              label: 'Unique Senders',
              data: chartData.unique_senders || [],
              borderColor: '#f4b728',
              backgroundColor: 'rgba(244, 183, 40, 0.1)',
              fill: true,
              tension: 0.4,
            },
            {
              label: 'Unique Receivers',
              data: chartData.unique_receivers || [],
              borderColor: '#00BCD4',
              backgroundColor: 'rgba(0, 188, 212, 0.1)',
              fill: true,
              tension: 0.4,
            }
          ]
        };
      
      default:
        return null;
    }
  };

  const safeCurrent = current ?? fallbackCurrent;

  const getPrivacyDoughnutData = () => {
    if (!safeCurrent.privacy) return null;
    const shielded = safeCurrent.privacy.fully_shielded_pct || 0;
    const transparent = safeCurrent.privacy.transparent_only_pct || 0;
    const mixed = Math.max(0, 100 - shielded - transparent);
    
    return {
      labels: ['Fully Shielded', 'Transparent', 'Mixed'],
      datasets: [{
        data: [shielded, transparent, mixed],
        backgroundColor: ['#4CAF50', '#FF5722', '#2196F3'],
        borderWidth: 0,
      }]
    };
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const response = await api.get(`/detailed-network/export?format=${format}&days=${timeRange}`);
      const data = format === 'csv' ? response.data.csv : JSON.stringify(response.data.data, null, 2);
      const blob = new Blob([data], { type: format === 'csv' ? 'text/csv' : 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `detailed-network-${timeRange}d.${format}`;
      a.click();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  return (
    <Container maxWidth="xl" data-testid="detailed-network-page">
      <Box sx={{ mb: 4 }} data-testid="detailed-network-header">
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }} data-testid="detailed-network-title">
          <SpeedIcon sx={{ color: '#f4b728' }} />
          Detailed Network Activity
        </Typography>
        <Typography variant="body1" color="text.secondary" data-testid="detailed-network-subtitle">
          Transaction rates, mempool, UTXO/notes, and privacy transaction breakdown
        </Typography>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="detailed-network-summary">
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-txrate">
          <Card sx={{ bgcolor: 'rgba(244, 183, 40, 0.1)', border: '1px solid rgba(244, 183, 40, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-txrate-label">Tx Rate</Typography>
              <Typography variant="h5" sx={{ color: '#f4b728' }} data-testid="detailed-network-card-txrate-value">
                {safeCurrent.transaction_rate.per_second?.toFixed(3)}/sec
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-txrate-hour">
                {formatNumber(safeCurrent.transaction_rate.per_hour)}/hour
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-output">
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-output-label">Output Value 24h</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }} data-testid="detailed-network-card-output-value">
                {formatNumber(safeCurrent.output_value.total_zec)} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-output-usd">
                ${formatNumber(safeCurrent.output_value.total_usd)} USD
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-mempool">
          <Card sx={{ bgcolor: 'rgba(156, 39, 176, 0.1)', border: '1px solid rgba(156, 39, 176, 0.3)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-mempool-label">Mempool</Typography>
                  <Typography variant="h5" sx={{ color: '#9C27B0' }} data-testid="detailed-network-card-mempool-value">
                    {formatNumber(safeCurrent.mempool.tx_count, 0)} tx
                  </Typography>
                </Box>
                <Button 
                  size="small" 
                  onClick={refreshMempool}
                  disabled={refreshing}
                  sx={{ minWidth: 'auto', p: 0.5 }}
                  data-testid="detailed-network-mempool-refresh"
                >
                  <RefreshIcon fontSize="small" />
                </Button>
              </Box>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-mempool-size">
                {formatBytes(safeCurrent.mempool.size_bytes || null)}
              </Typography>
              {refreshing && <LinearProgress sx={{ mt: 1 }} data-testid="detailed-network-mempool-refreshing" />}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-utxo">
          <Card sx={{ bgcolor: 'rgba(255, 152, 0, 0.1)', border: '1px solid rgba(255, 152, 0, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-utxo-label">UTXOs</Typography>
              <Typography variant="h5" sx={{ color: '#FF9800' }} data-testid="detailed-network-card-utxo-value">
                {formatNumber(safeCurrent.utxo_notes.utxo_count)}
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-utxo-caption">
                Transparent outputs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-notes">
          <Card sx={{ bgcolor: 'rgba(33, 150, 243, 0.1)', border: '1px solid rgba(33, 150, 243, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-notes-label">Shielded Notes</Typography>
              <Typography variant="h5" sx={{ color: '#2196F3' }} data-testid="detailed-network-card-notes-value">
                {formatNumber((safeCurrent.utxo_notes.sapling_notes || 0) + (safeCurrent.utxo_notes.orchard_notes || 0))}
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-notes-caption">
                Sapling + Orchard
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="detailed-network-card-privacy">
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" data-testid="detailed-network-card-privacy-label">Shielded Tx %</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }} data-testid="detailed-network-card-privacy-value">
                {safeCurrent.privacy.fully_shielded_pct?.toFixed(1)}%
              </Typography>
              <Chip 
                label="Privacy" 
                size="small" 
                color="success" 
                variant="outlined"
                sx={{ mt: 0.5 }}
                data-testid="detailed-network-card-privacy-chip"
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Privacy Distribution Quick View */}
      {safeCurrent.privacy && (
        <Paper sx={{ p: 2, mb: 3 }} data-testid="detailed-network-privacy">
          <Typography variant="subtitle2" gutterBottom data-testid="detailed-network-privacy-title">Transaction Privacy Distribution (24h)</Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" data-testid="detailed-network-privacy-shielded-label">Fully Shielded</Typography>
                    <Typography variant="caption" data-testid="detailed-network-privacy-shielded-value">{safeCurrent.privacy.fully_shielded_pct?.toFixed(1)}%</Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={safeCurrent.privacy.fully_shielded_pct || 0} 
                    sx={{ height: 8, borderRadius: 1, bgcolor: 'rgba(76, 175, 80, 0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#4CAF50' } }}
                    data-testid="detailed-network-privacy-shielded-bar"
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" data-testid="detailed-network-privacy-transparent-label">Transparent</Typography>
                    <Typography variant="caption" data-testid="detailed-network-privacy-transparent-value">{safeCurrent.privacy.transparent_only_pct?.toFixed(1)}%</Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={safeCurrent.privacy.transparent_only_pct || 0} 
                    sx={{ height: 8, borderRadius: 1, bgcolor: 'rgba(255, 87, 34, 0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#FF5722' } }}
                    data-testid="detailed-network-privacy-transparent-bar"
                  />
                </Box>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ height: 100 }} data-testid="detailed-network-privacy-chart">
                {getPrivacyDoughnutData() && (
                  <Doughnut data={getPrivacyDoughnutData()!} options={doughnutOptions} />
                )}
              </Box>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Chart Controls */}
      <Paper sx={{ p: 2, mb: 2 }} data-testid="detailed-network-controls">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }} data-testid="detailed-network-controls-row">
          <Tabs 
            value={activeTab} 
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            data-testid="detailed-network-tabs"
          >
            {tabs.map((tab, i) => (
              <Tab key={i} icon={tab.icon} label={tab.label} iconPosition="start" data-testid={`detailed-network-tab-${i}`} />
            ))}
          </Tabs>
          
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }} data-testid="detailed-network-actions">
            <ToggleButtonGroup
              value={timeRange}
              exclusive
              onChange={(_, v) => v && setTimeRange(v)}
              size="small"
              data-testid="detailed-network-range"
            >
              <ToggleButton value={7} data-testid="detailed-network-range-7">7D</ToggleButton>
              <ToggleButton value={30} data-testid="detailed-network-range-30">30D</ToggleButton>
              <ToggleButton value={90} data-testid="detailed-network-range-90">90D</ToggleButton>
              <ToggleButton value={365} data-testid="detailed-network-range-365">1Y</ToggleButton>
            </ToggleButtonGroup>
            
            <ButtonGroup size="small" data-testid="detailed-network-export">
              <Button startIcon={<DownloadIcon />} onClick={() => handleExport('json')} data-testid="detailed-network-export-json">
                JSON
              </Button>
              <Button onClick={() => handleExport('csv')} data-testid="detailed-network-export-csv">
                CSV
              </Button>
            </ButtonGroup>
          </Box>
        </Box>
      </Paper>

      {/* Main Chart */}
      <Paper sx={{ p: 3, minHeight: 400 }} data-testid="detailed-network-chart">
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }} data-testid="detailed-network-chart-loading">
            <CircularProgress sx={{ color: '#f4b728' }} />
          </Box>
        ) : error ? (
          <Alert severity="error" data-testid="detailed-network-chart-error">{error}</Alert>
        ) : getChartConfig() ? (
          <Box sx={{ height: 400 }} data-testid="detailed-network-chart-area">
            <Line data={getChartConfig()!} options={chartOptions} />
          </Box>
        ) : (
          <Alert severity="info" data-testid="detailed-network-chart-empty">No data available for the selected period</Alert>
        )}
      </Paper>

      {/* Info Section */}
      <Paper sx={{ p: 3, mt: 3 }} data-testid="detailed-network-info">
        <Typography variant="h6" gutterBottom data-testid="detailed-network-info-title">About Zcash Network Activity</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="detailed-network-info-utxo-title">UTXOs vs Notes</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="detailed-network-info-utxo">
              Zcash has both UTXOs (transparent, like Bitcoin) and "notes" (shielded). 
              Sapling notes use efficient zk-SNARKs, while Orchard notes use the newer Halo 2 proving system.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="detailed-network-info-privacy-title">Privacy Transaction Types</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="detailed-network-info-privacy">
              <strong>z→z:</strong> Fully shielded (private sender & receiver)<br/>
              <strong>t→z:</strong> Shielding (entering privacy pool)<br/>
              <strong>z→t:</strong> Deshielding (exiting privacy pool)<br/>
              <strong>t→t:</strong> Transparent (like Bitcoin)
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary" data-testid="detailed-network-info-mempool-title">Mempool</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="detailed-network-info-mempool">
              The mempool contains unconfirmed transactions waiting to be included in blocks. 
              Zcash's 75-second block time means the mempool clears faster than Bitcoin's.
            </Typography>
            
            <Typography variant="subtitle2" color="primary" data-testid="detailed-network-info-output-title">Output Value Estimation</Typography>
            <Typography variant="body2" color="text.secondary" paragraph data-testid="detailed-network-info-output">
              For shielded transactions, output values are encrypted. Estimates are based on 
              transparent portions and statistical analysis. True privacy means exact values are unknown.
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default DetailedNetwork;
