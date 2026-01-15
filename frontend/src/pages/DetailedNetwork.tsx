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
      setChartData(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching chart data:', err);
      setError(err.message);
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

  const getPrivacyDoughnutData = () => {
    if (!current?.privacy) return null;
    const shielded = current.privacy.fully_shielded_pct || 0;
    const transparent = current.privacy.transparent_only_pct || 0;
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
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <SpeedIcon sx={{ color: '#f4b728' }} />
          Detailed Network Activity
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Transaction rates, mempool, UTXO/notes, and privacy transaction breakdown
        </Typography>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(244, 183, 40, 0.1)', border: '1px solid rgba(244, 183, 40, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Tx Rate</Typography>
              <Typography variant="h5" sx={{ color: '#f4b728' }}>
                {current?.transaction_rate?.per_second?.toFixed(3) || 'N/A'}/sec
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatNumber(current?.transaction_rate?.per_hour)}/hour
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Output Value 24h</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }}>
                {formatNumber(current?.output_value?.total_zec)} ZEC
              </Typography>
              <Typography variant="caption" color="text.secondary">
                ${formatNumber(current?.output_value?.total_usd)} USD
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(156, 39, 176, 0.1)', border: '1px solid rgba(156, 39, 176, 0.3)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Mempool</Typography>
                  <Typography variant="h5" sx={{ color: '#9C27B0' }}>
                    {formatNumber(current?.mempool?.tx_count, 0)} tx
                  </Typography>
                </Box>
                <Button 
                  size="small" 
                  onClick={refreshMempool}
                  disabled={refreshing}
                  sx={{ minWidth: 'auto', p: 0.5 }}
                >
                  <RefreshIcon fontSize="small" />
                </Button>
              </Box>
              <Typography variant="caption" color="text.secondary">
                {formatBytes(current?.mempool?.size_bytes || null)}
              </Typography>
              {refreshing && <LinearProgress sx={{ mt: 1 }} />}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(255, 152, 0, 0.1)', border: '1px solid rgba(255, 152, 0, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">UTXOs</Typography>
              <Typography variant="h5" sx={{ color: '#FF9800' }}>
                {formatNumber(current?.utxo_notes?.utxo_count)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Transparent outputs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(33, 150, 243, 0.1)', border: '1px solid rgba(33, 150, 243, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Shielded Notes</Typography>
              <Typography variant="h5" sx={{ color: '#2196F3' }}>
                {formatNumber((current?.utxo_notes?.sapling_notes || 0) + (current?.utxo_notes?.orchard_notes || 0))}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Sapling + Orchard
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <Card sx={{ bgcolor: 'rgba(76, 175, 80, 0.1)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">Shielded Tx %</Typography>
              <Typography variant="h5" sx={{ color: '#4CAF50' }}>
                {current?.privacy?.fully_shielded_pct?.toFixed(1) || 'N/A'}%
              </Typography>
              <Chip 
                label="Privacy" 
                size="small" 
                color="success" 
                variant="outlined"
                sx={{ mt: 0.5 }}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Privacy Distribution Quick View */}
      {current?.privacy && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>Transaction Privacy Distribution (24h)</Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption">Fully Shielded</Typography>
                    <Typography variant="caption">{current.privacy.fully_shielded_pct?.toFixed(1)}%</Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={current.privacy.fully_shielded_pct || 0} 
                    sx={{ height: 8, borderRadius: 1, bgcolor: 'rgba(76, 175, 80, 0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#4CAF50' } }}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption">Transparent</Typography>
                    <Typography variant="caption">{current.privacy.transparent_only_pct?.toFixed(1)}%</Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={current.privacy.transparent_only_pct || 0} 
                    sx={{ height: 8, borderRadius: 1, bgcolor: 'rgba(255, 87, 34, 0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#FF5722' } }}
                  />
                </Box>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ height: 100 }}>
                {getPrivacyDoughnutData() && (
                  <Doughnut data={getPrivacyDoughnutData()!} options={doughnutOptions} />
                )}
              </Box>
            </Grid>
          </Grid>
        </Paper>
      )}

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
            <Line data={getChartConfig()!} options={chartOptions} />
          </Box>
        ) : (
          <Alert severity="info">No data available for the selected period</Alert>
        )}
      </Paper>

      {/* Info Section */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>About Zcash Network Activity</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary">UTXOs vs Notes</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Zcash has both UTXOs (transparent, like Bitcoin) and "notes" (shielded). 
              Sapling notes use efficient zk-SNARKs, while Orchard notes use the newer Halo 2 proving system.
            </Typography>
            
            <Typography variant="subtitle2" color="primary">Privacy Transaction Types</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              <strong>z→z:</strong> Fully shielded (private sender & receiver)<br/>
              <strong>t→z:</strong> Shielding (entering privacy pool)<br/>
              <strong>z→t:</strong> Deshielding (exiting privacy pool)<br/>
              <strong>t→t:</strong> Transparent (like Bitcoin)
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="subtitle2" color="primary">Mempool</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              The mempool contains unconfirmed transactions waiting to be included in blocks. 
              Zcash's 75-second block time means the mempool clears faster than Bitcoin's.
            </Typography>
            
            <Typography variant="subtitle2" color="primary">Output Value Estimation</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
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
