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

  const safeSignals = signals ?? getMockSignals();
  const safeComposite = composite ?? getMockComposite();

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    const safeNum = num ?? 0;
    return safeNum.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const formatLargeNumber = (num: number | null | undefined): string => {
    const safeNum = num ?? 0;
    if (safeNum >= 1e9) return `$${(safeNum / 1e9).toFixed(2)}B`;
    if (safeNum >= 1e6) return `$${(safeNum / 1e6).toFixed(2)}M`;
    if (safeNum >= 1e3) return `$${(safeNum / 1e3).toFixed(2)}K`;
    return `$${safeNum.toLocaleString()}`;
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
    <Box sx={{ p: 3 }} data-testid="signals-page">
      <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', mb: 3 }} data-testid="signals-title">
        Market Signals
      </Typography>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }} data-testid="signals-error">
          {error}
        </Alert>
      )}

      {/* Composite Score */}
      <Paper sx={{ p: 3, mb: 3 }} data-testid="signals-composite">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }} data-testid="signals-composite-header">
          <Typography variant="h6" data-testid="signals-composite-title">Composite Market Signal</Typography>
          <Tooltip title="Combines MVRV, Puell Multiple, S2F deflection, and shielded flow into a single score.">
            <IconButton size="small" data-testid="signals-composite-info"><InfoOutlinedIcon /></IconButton>
          </Tooltip>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 2 }} data-testid="signals-composite-body">
          <Box sx={{ 
            width: 120, 
            height: 120, 
            borderRadius: '50%',
            background: getCompositeGradient(safeComposite.composite_score),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
          }} data-testid="signals-composite-ring">
            <Box sx={{ 
              width: 90, 
              height: 90, 
              borderRadius: '50%', 
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }} data-testid="signals-composite-inner">
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="signals-composite-score">
                {safeComposite.composite_score.toFixed(0)}
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="signals-composite-scale">
                /100
              </Typography>
            </Box>
          </Box>
          
          <Box data-testid="signals-composite-signal">
            <Chip 
              label={safeComposite.signal.replace('_', ' ').toUpperCase()}
              sx={{ 
                bgcolor: getSignalColor(safeComposite.signal),
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1rem',
                py: 2,
                px: 1
              }}
              data-testid="signals-composite-chip"
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} data-testid="signals-composite-note">
              Based on multiple on-chain metrics
            </Typography>
          </Box>
        </Box>

        {/* Component breakdown */}
        <Typography variant="subtitle2" sx={{ mb: 1 }} data-testid="signals-composite-components-title">Signal Components:</Typography>
        <Grid container spacing={2} data-testid="signals-composite-components">
          {safeComposite.components && Object.entries(safeComposite.components).map(([key, value]) => (
            <Grid size={{ xs: 6, sm: 3 }} key={key} data-testid={`signals-composite-${key}`}>
              <Box>
                <Typography variant="caption" color="text.secondary" data-testid={`signals-composite-${key}-label`}>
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
                    data-testid={`signals-composite-${key}-bar`}
                  />
                  <Typography variant="body2" data-testid={`signals-composite-${key}-score`}>
                    {value.score > 0 ? '+' : ''}{value.score.toFixed(0)}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Individual Signals */}
      <Grid container spacing={3} data-testid="signals-grid">
        {/* MVRV */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-mvrv">
          <Card sx={{ height: '100%' }} data-testid="signals-mvrv-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }} data-testid="signals-mvrv-header">
                <Typography variant="h6" data-testid="signals-mvrv-title">MVRV Ratio</Typography>
                <Tooltip title="Market Value to Realized Value - compares market cap to the price at which coins last moved.">
                  <IconButton size="small" data-testid="signals-mvrv-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }} data-testid="signals-mvrv-value">
                {formatNumber(safeSignals.mvrv.ratio)}
              </Typography>
              <Chip 
                label={safeSignals.mvrv.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(safeSignals.mvrv.signal), color: 'white', mt: 1 }}
                data-testid="signals-mvrv-chip"
              />
              <Box sx={{ mt: 2 }} data-testid="signals-mvrv-metrics">
                <Typography variant="body2" color="text.secondary" data-testid="signals-mvrv-marketcap">
                  Market Cap: {formatLargeNumber(safeSignals.mvrv.market_cap)}
                </Typography>
                <Typography variant="body2" color="text.secondary" data-testid="signals-mvrv-realizedcap">
                  Realized Cap: {formatLargeNumber(safeSignals.mvrv.realized_cap)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }} data-testid="signals-mvrv-interpretation">
                {safeSignals.mvrv.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* NVT */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-nvt">
          <Card sx={{ height: '100%' }} data-testid="signals-nvt-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }} data-testid="signals-nvt-header">
                <Typography variant="h6" data-testid="signals-nvt-title">NVT Ratio</Typography>
                <Tooltip title="Network Value to Transactions - compares market cap to transaction volume.">
                  <IconButton size="small" data-testid="signals-nvt-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }} data-testid="signals-nvt-value">
                {formatNumber(safeSignals.nvt.ratio, 1)}
              </Typography>
              <Chip 
                label={safeSignals.nvt.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(safeSignals.nvt.signal), color: 'white', mt: 1 }}
                data-testid="signals-nvt-chip"
              />
              <Box sx={{ mt: 2 }} data-testid="signals-nvt-metrics">
                <Typography variant="body2" color="text.secondary" data-testid="signals-nvt-volume">
                  Daily TX Volume: {formatLargeNumber(safeSignals.nvt.daily_tx_volume)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }} data-testid="signals-nvt-interpretation">
                {safeSignals.nvt.interpretation}
              </Typography>
              <Alert severity="info" sx={{ mt: 2 }} data-testid="signals-nvt-note">
                Note: NVT may be less accurate for Zcash due to shielded transactions.
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* Stock to Flow */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-s2f">
          <Card sx={{ height: '100%' }} data-testid="signals-s2f-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }} data-testid="signals-s2f-header">
                <Typography variant="h6" data-testid="signals-s2f-title">Stock-to-Flow</Typography>
                <Tooltip title="Scarcity metric - higher S2F means less new supply relative to existing supply.">
                  <IconButton size="small" data-testid="signals-s2f-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }} data-testid="signals-s2f-value">
                {formatNumber(safeSignals.stock_to_flow.ratio, 1)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} data-testid="signals-s2f-deflection">
                Deflection: {safeSignals.stock_to_flow.deflection > 0 ? '+' : ''}{formatNumber(safeSignals.stock_to_flow.deflection * 100)}%
              </Typography>
              <Box sx={{ mt: 2 }} data-testid="signals-s2f-metrics">
                <Typography variant="body2" color="text.secondary" data-testid="signals-s2f-circulating">
                  Circulating: {formatNumber(safeSignals.stock_to_flow.circulating_supply, 0)} ZEC
                </Typography>
                <Typography variant="body2" color="text.secondary" data-testid="signals-s2f-annual">
                  Annual New: {formatNumber(safeSignals.stock_to_flow.annual_inflation, 0)} ZEC
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }} data-testid="signals-s2f-interpretation">
                {safeSignals.stock_to_flow.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Puell Multiple */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-puell">
          <Card sx={{ height: '100%' }} data-testid="signals-puell-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }} data-testid="signals-puell-header">
                <Typography variant="h6" data-testid="signals-puell-title">Puell Multiple</Typography>
                <Tooltip title="Daily mining revenue divided by 365-day average - shows miner profitability.">
                  <IconButton size="small" data-testid="signals-puell-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }} data-testid="signals-puell-value">
                {formatNumber(safeSignals.puell_multiple.multiple)}
              </Typography>
              <Chip 
                label={safeSignals.puell_multiple.signal.toUpperCase()}
                size="small"
                sx={{ bgcolor: getSignalColor(safeSignals.puell_multiple.signal), color: 'white', mt: 1 }}
                data-testid="signals-puell-chip"
              />
              <Box sx={{ mt: 2 }} data-testid="signals-puell-metrics">
                <Typography variant="body2" color="text.secondary" data-testid="signals-puell-daily">
                  Daily Revenue: {formatLargeNumber(safeSignals.puell_multiple.daily_mining_revenue)}
                </Typography>
                <Typography variant="body2" color="text.secondary" data-testid="signals-puell-ma">
                  365d Avg: {formatLargeNumber(safeSignals.puell_multiple.ma_365d_revenue)}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ mt: 2 }} data-testid="signals-puell-interpretation">
                {safeSignals.puell_multiple.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Shielded Flow */}
        <Grid size={{ xs: 12 }} data-testid="signals-shielded-flow">
          <Paper sx={{ p: 3 }} data-testid="signals-shielded-flow-card">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }} data-testid="signals-shielded-flow-header">
              <Typography variant="h6" data-testid="signals-shielded-flow-title">Shielded Pool Flows (Zcash-Specific)</Typography>
              <Chip 
                label={safeSignals.shielded_flow.signal.toUpperCase()}
                sx={{ bgcolor: getSignalColor(safeSignals.shielded_flow.signal), color: 'white' }}
                data-testid="signals-shielded-flow-chip"
              />
            </Box>
            
            <Grid container spacing={3} sx={{ mb: 3 }} data-testid="signals-shielded-flow-metrics">
              <Grid size={{ xs: 12, sm: 4 }} data-testid="signals-shielded-flow-inflows">
                <Box sx={{ textAlign: 'center' }}>
                  <TrendingUpIcon sx={{ fontSize: 40, color: '#4CAF50' }} />
                  <Typography variant="h5" color="success.main" data-testid="signals-shielded-flow-inflows-value">
                    +{formatNumber(safeSignals.shielded_flow.inflow_24h, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="signals-shielded-flow-inflows-label">24h Inflows</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }} data-testid="signals-shielded-flow-outflows">
                <Box sx={{ textAlign: 'center' }}>
                  <TrendingDownIcon sx={{ fontSize: 40, color: '#F44336' }} />
                  <Typography variant="h5" color="error.main" data-testid="signals-shielded-flow-outflows-value">
                    -{formatNumber(safeSignals.shielded_flow.outflow_24h, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="signals-shielded-flow-outflows-label">24h Outflows</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }} data-testid="signals-shielded-flow-net">
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ 
                    color: safeSignals.shielded_flow.net_flow >= 0 ? '#4CAF50' : '#F44336'
                  }} data-testid="signals-shielded-flow-net-value">
                    {safeSignals.shielded_flow.net_flow >= 0 ? '+' : ''}{formatNumber(safeSignals.shielded_flow.net_flow, 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="signals-shielded-flow-net-label">Net Flow</Typography>
                </Box>
              </Grid>
            </Grid>

            <Typography variant="body2" sx={{ mb: 2 }} data-testid="signals-shielded-flow-interpretation">
              {safeSignals.shielded_flow.interpretation}
            </Typography>

            <Box sx={{ height: 300 }} data-testid="signals-shielded-flow-chart">
              {shieldedFlowData.length > 0 ? (
                <Bar data={flowChartData} options={flowChartOptions} />
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }} data-testid="signals-shielded-flow-empty">
                  <Typography color="text.secondary" data-testid="signals-shielded-flow-empty-text">
                    Historical flow data will appear as it's collected
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Reserve Risk */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-reserve-risk">
          <Card data-testid="signals-reserve-risk-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }} data-testid="signals-reserve-risk-header">
                <Typography variant="h6" data-testid="signals-reserve-risk-title">Reserve Risk</Typography>
                <Tooltip title="Measures long-term holder confidence - low reserve risk means strong conviction.">
                  <IconButton size="small" data-testid="signals-reserve-risk-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="signals-reserve-risk-value">
                {safeSignals.reserve_risk.risk.toExponential(2)}
              </Typography>
              <Typography variant="body2" sx={{ mt: 2 }} data-testid="signals-reserve-risk-interpretation">
                {safeSignals.reserve_risk.interpretation}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Signal Guide */}
        <Grid size={{ xs: 12, md: 6 }} data-testid="signals-guide">
          <Card data-testid="signals-guide-card">
            <CardContent>
              <Typography variant="h6" gutterBottom data-testid="signals-guide-title">Understanding Signals</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }} data-testid="signals-guide-alerts">
                <Alert severity="success" sx={{ py: 0.5 }} data-testid="signals-guide-green">
                  <strong>Green signals</strong> - Historically favorable for accumulation
                </Alert>
                <Alert severity="warning" sx={{ py: 0.5 }} data-testid="signals-guide-yellow">
                  <strong>Yellow signals</strong> - Neutral or transitional periods
                </Alert>
                <Alert severity="error" sx={{ py: 0.5 }} data-testid="signals-guide-red">
                  <strong>Red signals</strong> - Exercise caution, potential distribution phase
                </Alert>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }} data-testid="signals-guide-note">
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
