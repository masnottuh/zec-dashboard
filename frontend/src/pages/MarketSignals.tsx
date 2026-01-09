import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Tooltip,
  IconButton,
  CircularProgress,
  Alert,
  Chip,
  LinearProgress,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import api from '../services/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  ChartTooltip,
  Legend
);

interface SignalOverview {
  timestamp: string;
  mvrv: {
    market_cap: number;
    realized_cap: number;
    ratio: number;
    signal: string;
    interpretation: string;
  };
  nvt: {
    daily_tx_volume: number;
    ratio: number;
    signal: string;
    interpretation: string;
  };
  stock_to_flow: {
    circulating_supply: number;
    annual_inflation: number;
    ratio: number;
    deflection: number;
    interpretation: string;
  };
  puell_multiple: {
    daily_mining_revenue: number;
    ma_365d_revenue: number;
    multiple: number;
    signal: string;
    interpretation: string;
  };
  reserve_risk: {
    hodl_bank: number;
    risk: number;
    interpretation: string;
  };
  shielded_flow: {
    inflow_24h: number;
    outflow_24h: number;
    net_flow: number;
    signal: string;
    interpretation: string;
  };
}

interface CompositeSignal {
  composite_score: number;
  signal: string;
  components: Record<string, { score: number; weight: number }>;
}

const MarketSignals: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signals, setSignals] = useState<SignalOverview | null>(null);
  const [composite, setComposite] = useState<CompositeSignal | null>(null);
  const [shieldedFlowData, setShieldedFlowData] = useState<any[]>([]);

  useEffect(() => {
    fetchSignals();
  }, []);

  const fetchSignals = async () => {
    setLoading(true);
    try {
      const [overviewRes, compositeRes, flowRes] = await Promise.all([
        api.get('/signals/overview'),
        api.get('/signals/composite'),
        api.get('/signals/shielded-flow?days=30'),
      ]);
      
      setSignals(overviewRes.data);
      setComposite(compositeRes.data);
      setShieldedFlowData(flowRes.data.flow_history || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching signals:', err);
      setError('Failed to load market signals. Using sample data.');
      setSignals(getMockSignals());
      setComposite(getMockComposite());
    } finally {
      setLoading(false);
    }
  };

  const getMockSignals = (): SignalOverview => ({
    timestamp: new Date().toISOString(),
    mvrv: {
      market_cap: 550000000,
      realized_cap: 620000000,
      ratio: 0.89,
      signal: 'undervalued',
      interpretation: '🟢 Market cap below realized cap - historically good buying opportunity'
    },
    nvt: {
      daily_tx_volume: 15000000,
      ratio: 36.7,
      signal: 'undervalued',
      interpretation: '🟢 High network usage relative to market cap'
    },
    stock_to_flow: {
      circulating_supply: 15500000,
      annual_inflation: 394200,
      ratio: 39.3,
      deflection: -0.35,
      interpretation: '🟢 Price slightly below S2F model'
    },
    puell_multiple: {
      daily_mining_revenue: 38500,
      ma_365d_revenue: 52000,
      multiple: 0.74,
      signal: 'healthy',
      interpretation: '🟡 Normal miner profitability'
    },
    reserve_risk: {
      hodl_bank: 125000000,
      risk: 0.00028,
      interpretation: '🟢 Very low risk - strong long-term holder confidence'
    },
    shielded_flow: {
      inflow_24h: 12500,
      outflow_24h: 8300,
      net_flow: 4200,
      signal: 'accumulation',
      interpretation: '🟢 Net inflows to shielded pools - privacy adoption increasing'
    }
  });

  const getMockComposite = (): CompositeSignal => ({
    composite_score: 28.5,
    signal: 'buy',
    components: {
      mvrv: { score: 35, weight: 0.3 },
      puell: { score: 10, weight: 0.25 },
      s2f: { score: 12, weight: 0.2 },
      shielded_flow: { score: 25, weight: 0.25 }
    }
  });

  const getSignalColor = (signal: string): string => {
    const colors: Record<string, string> = {
      undervalued: '#4CAF50',
      fair: '#2196F3',
      overvalued: '#F44336',
      healthy: '#8BC34A',
      capitulation: '#4CAF50',
      overheated: '#F44336',
      accumulation: '#4CAF50',
      distribution: '#F44336',
      neutral: '#9E9E9E',
      strong_buy: '#2E7D32',
      buy: '#4CAF50',
      sell: '#F44336',
      strong_sell: '#B71C1C',
    };
    return colors[signal] || '#9E9E9E';
  };

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    return num.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const formatLargeNumber = (num: number | null | undefined): string => {
    if (num === null || num === undefined) return 'N/A';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toLocaleString()}`;
  };

  const getCompositeGradient = (score: number): string => {
    // Score ranges from -100 to +100
    const normalized = (score + 100) / 200; // 0 to 1
    if (normalized < 0.2) return 'linear-gradient(90deg, #B71C1C, #F44336)';
    if (normalized < 0.4) return 'linear-gradient(90deg, #F44336, #FF9800)';
    if (normalized < 0.6) return 'linear-gradient(90deg, #FF9800, #FFC107)';
    if (normalized < 0.8) return 'linear-gradient(90deg, #FFC107, #8BC34A)';
    return 'linear-gradient(90deg, #8BC34A, #4CAF50)';
  };

  // Shielded flow chart
  const flowChartData = {
    labels: shieldedFlowData.map(d => new Date(d.timestamp).toLocaleDateString()),
    datasets: [
      {
        label: 'Inflows',
        data: shieldedFlowData.map(d => d.inflow_24h || 0),
        backgroundColor: '#4CAF50',
      },
      {
        label: 'Outflows',
        data: shieldedFlowData.map(d => -(d.outflow_24h || 0)),
        backgroundColor: '#F44336',
      },
    ],
  };

  const flowChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: { color: '#E0E0E0' }
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#9E9E9E', maxTicksLimit: 10 }
      },
      y: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#9E9E9E' }
      }
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', mb: 3 }}>
        Market Signals
      </Typography>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Composite Score */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">Composite Market Signal</Typography>
          <Tooltip title="Combines MVRV, Puell Multiple, S2F deflection, and shielded flow into a single score.">
            <IconButton size="small"><InfoOutlinedIcon /></IconButton>
          </Tooltip>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 2 }}>
          <Box sx={{ 
            width: 120, 
            height: 120, 
            borderRadius: '50%',
            background: getCompositeGradient(composite?.composite_score || 0),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
          }}>
            <Box sx={{ 
              width: 90, 
              height: 90, 
              borderRadius: '50%', 
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {composite?.composite_score?.toFixed(0) || '0'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                /100
              </Typography>
            </Box>
          </Box>
          
          <Box>
            <Chip 
              label={composite?.signal?.replace('_', ' ').toUpperCase() || 'NEUTRAL'}
              sx={{ 
                bgcolor: getSignalColor(composite?.signal || 'neutral'),
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1rem',
                py: 2,
                px: 1
              }}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Based on multiple on-chain metrics
            </Typography>
          </Box>
        </Box>

        {/* Component breakdown */}
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Signal Components:</Typography>
        <Grid container spacing={2}>
          {composite?.components && Object.entries(composite.components).map(([key, value]) => (
            <Grid size={{ xs: 6, sm: 3 }} key={key}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  {key.toUpperCase()} ({(value.weight * 100).toFixed(0)}%)
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress 
                    variant="determinate" 
                    value={Math.max(0, Math.min(100, (value.score + 50)))} 
                    sx={{ 
                      flexGrow: 1, 
                      height: 8, 
                      borderRadius: 4,
                      bgcolor: 'rgba(255,255,255,0.1)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: value.score > 0 ? '#4CAF50' : '#F44336'
                      }
                    }}
                  />
                  <Typography variant="body2">{value.score > 0 ? '+' : ''}{value.score.toFixed(0)}</Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Individual Signals */}
      <Grid container spacing={3}>
        {/* MVRV */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">MVRV Ratio</Typography>
                <Tooltip title="Market Value to Realized Value - compares market cap to the price at which coins last moved.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {formatNumber(signals?.mvrv.ratio)}
              </Typography>
              <Chip 
                label={signals?.mvrv.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(signals?.mvrv.signal || 'neutral'), color: 'white', mt: 1 }}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Market Cap: {formatLargeNumber(signals?.mvrv.market_cap)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Realized Cap: {formatLargeNumber(signals?.mvrv.realized_cap)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {signals?.mvrv.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* NVT */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">NVT Ratio</Typography>
                <Tooltip title="Network Value to Transactions - compares market cap to transaction volume.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {formatNumber(signals?.nvt.ratio, 1)}
              </Typography>
              <Chip 
                label={signals?.nvt.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(signals?.nvt.signal || 'neutral'), color: 'white', mt: 1 }}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Daily TX Volume: {formatLargeNumber(signals?.nvt.daily_tx_volume)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {signals?.nvt.interpretation}
              </Typography>
              <Alert severity="info" sx={{ mt: 2 }}>
                Note: NVT may be less accurate for Zcash due to shielded transactions.
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* Stock to Flow */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">Stock-to-Flow</Typography>
                <Tooltip title="Scarcity metric - higher S2F means less new supply relative to existing supply.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {formatNumber(signals?.stock_to_flow.ratio, 1)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Deflection: {(signals?.stock_to_flow.deflection ?? 0) > 0 ? '+' : ''}{formatNumber((signals?.stock_to_flow.deflection ?? 0) * 100)}%
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Circulating: {formatNumber(signals?.stock_to_flow.circulating_supply, 0)} ZEC
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Annual New: {formatNumber(signals?.stock_to_flow.annual_inflation, 0)} ZEC
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {signals?.stock_to_flow.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Puell Multiple */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">Puell Multiple</Typography>
                <Tooltip title="Daily mining revenue divided by 365-day average - shows miner profitability.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {formatNumber(signals?.puell_multiple.multiple)}
              </Typography>
              <Chip 
                label={signals?.puell_multiple.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(signals?.puell_multiple.signal || 'neutral'), color: 'white', mt: 1 }}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Daily Revenue: {formatLargeNumber(signals?.puell_multiple.daily_mining_revenue)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  365d Avg: {formatLargeNumber(signals?.puell_multiple.ma_365d_revenue)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {signals?.puell_multiple.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Shielded Flow */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Shielded Pool Flows (Zcash-Specific)</Typography>
              <Chip 
                label={signals?.shielded_flow.signal.toUpperCase()}
                sx={{ bgcolor: getSignalColor(signals?.shielded_flow.signal || 'neutral'), color: 'white' }}
              />
            </Box>
            
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <TrendingUpIcon sx={{ fontSize: 40, color: '#4CAF50' }} />
                  <Typography variant="h5" color="success.main">
                    +{formatNumber(signals?.shielded_flow.inflow_24h, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">24h Inflows</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <TrendingDownIcon sx={{ fontSize: 40, color: '#F44336' }} />
                  <Typography variant="h5" color="error.main">
                    -{formatNumber(signals?.shielded_flow.outflow_24h, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">24h Outflows</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ 
                    color: (signals?.shielded_flow.net_flow ?? 0) >= 0 ? '#4CAF50' : '#F44336'
                  }}>
                    {(signals?.shielded_flow.net_flow ?? 0) >= 0 ? '+' : ''}{formatNumber(signals?.shielded_flow.net_flow, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">Net Flow</Typography>
                </Box>
              </Grid>
            </Grid>

            <Typography variant="body2" sx={{ mb: 2 }}>
              {signals?.shielded_flow.interpretation}
            </Typography>

            <Box sx={{ height: 300 }}>
              {shieldedFlowData.length > 0 ? (
                <Bar data={flowChartData} options={flowChartOptions} />
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                  <Typography color="text.secondary">
                    Historical flow data will appear as it's collected
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Reserve Risk */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">Reserve Risk</Typography>
                <Tooltip title="Measures long-term holder confidence - low reserve risk means strong conviction.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {signals?.reserve_risk.risk?.toExponential(2) || 'N/A'}
              </Typography>
              <Typography variant="body2" sx={{ mt: 2 }}>
                {signals?.reserve_risk.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Signal Guide */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Understanding Signals</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Alert severity="success" sx={{ py: 0.5 }}>
                  <strong>Green signals</strong> - Historically favorable for accumulation
                </Alert>
                <Alert severity="warning" sx={{ py: 0.5 }}>
                  <strong>Yellow signals</strong> - Neutral or transitional periods
                </Alert>
                <Alert severity="error" sx={{ py: 0.5 }}>
                  <strong>Red signals</strong> - Exercise caution, potential distribution phase
                </Alert>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                Note: These signals are for educational purposes only and should not be considered financial advice.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default MarketSignals;
