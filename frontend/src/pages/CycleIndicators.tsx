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
  Tab,
  Tabs,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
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
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import api from '../services/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
);

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

interface IndicatorData {
  timestamp: string;
  price_usd: number;
  two_year_ma_multiplier: {
    ma_730d: number;
    ma_730d_x5: number;
    multiplier: number;
    signal: string;
  };
  pi_cycle_top: {
    ma_111d: number;
    ma_350d: number;
    ma_350d_x2: number;
    signal: string;
    description: string;
  };
  ma_200_week_heatmap: {
    ma_200w: number;
    monthly_change_pct: number;
    heatmap_value: number;
    color: string;
  };
  privacy_cycle: {
    shielded_tx_ma_30d: number;
    shielded_tx_ma_90d: number;
    ratio: number;
    signal: string;
  };
  profitable_days: {
    percentage: number;
    description: string;
  };
  mvrv: {
    market_cap: number;
    realized_cap: number;
    ratio: number;
    z_score: number;
    signal: string;
  };
}

const CycleIndicators: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [timeRange, setTimeRange] = useState('365');
  const [indicators, setIndicators] = useState<IndicatorData | null>(null);
  const [twoYearMAData, setTwoYearMAData] = useState<any[]>([]);
  const [piCycleData, setPiCycleData] = useState<any[]>([]);

  useEffect(() => {
    fetchIndicators();
  }, [timeRange]);

  const fetchIndicators = async () => {
    setLoading(true);
    try {
      const [indicatorsRes, twoYearRes, piCycleRes] = await Promise.all([
        api.get('/cycle/indicators'),
        api.get(`/cycle/two-year-ma?days=${timeRange}`),
        api.get(`/cycle/pi-cycle?days=${timeRange}`),
      ]);
      
      setIndicators(indicatorsRes.data);
      setTwoYearMAData(twoYearRes.data.data || []);
      setPiCycleData(piCycleRes.data.data || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching indicators:', err);
      setError('Failed to load cycle indicators. API may not have historical data yet.');
      // Set mock data for display
      setIndicators(getMockIndicators());
    } finally {
      setLoading(false);
    }
  };

  const getMockIndicators = (): IndicatorData => ({
    timestamp: new Date().toISOString(),
    price_usd: 35.50,
    two_year_ma_multiplier: {
      ma_730d: 45.20,
      ma_730d_x5: 226.00,
      multiplier: 0.79,
      signal: 'buy'
    },
    pi_cycle_top: {
      ma_111d: 33.50,
      ma_350d: 42.10,
      ma_350d_x2: 84.20,
      signal: 'neutral',
      description: '⚪ No significant signals'
    },
    ma_200_week_heatmap: {
      ma_200w: 55.30,
      monthly_change_pct: -2.5,
      heatmap_value: 0.3,
      color: '#1565c0'
    },
    privacy_cycle: {
      shielded_tx_ma_30d: 1250,
      shielded_tx_ma_90d: 1180,
      ratio: 1.06,
      signal: 'increasing'
    },
    profitable_days: {
      percentage: 78.5,
      description: '78.5% of days ZEC was below current price'
    },
    mvrv: {
      market_cap: 550000000,
      realized_cap: 620000000,
      ratio: 0.89,
      z_score: -0.45,
      signal: 'undervalued'
    }
  });

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleTimeRangeChange = (event: SelectChangeEvent) => {
    setTimeRange(event.target.value);
  };

  const getSignalColor = (signal: string): string => {
    const colors: Record<string, string> = {
      strong_buy: '#4CAF50',
      buy: '#8BC34A',
      neutral: '#9E9E9E',
      caution: '#FF9800',
      sell: '#F44336',
      increasing: '#4CAF50',
      decreasing: '#F44336',
      stable: '#9E9E9E',
      undervalued: '#4CAF50',
      fair_value: '#2196F3',
      overvalued: '#F44336',
      top_signal: '#F44336',
      warning: '#FF9800',
      bullish: '#4CAF50',
    };
    return colors[signal] || '#9E9E9E';
  };

  const safeIndicators = indicators ?? getMockIndicators();

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    const safeNum = num ?? 0;
    return safeNum.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const formatLargeNumber = (num: number | null | undefined): string => {
    const safeNum = num ?? 0;
    if (safeNum >= 1e9) return `$${(safeNum / 1e9).toFixed(2)}B`;
    if (safeNum >= 1e6) return `$${(safeNum / 1e6).toFixed(2)}M`;
    return `$${safeNum.toLocaleString()}`;
  };

  // Chart data for 2-Year MA
  const twoYearMAChartData = {
    labels: twoYearMAData.map(d => new Date(d.timestamp).toLocaleDateString()),
    datasets: [
      {
        label: 'Price',
        data: twoYearMAData.map(d => d.price),
        borderColor: '#F4B728',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.1,
      },
      {
        label: '2-Year MA',
        data: twoYearMAData.map(d => d.ma_730d),
        borderColor: '#4CAF50',
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.1,
      },
      {
        label: '2-Year MA × 5',
        data: twoYearMAData.map(d => d.ma_730d_x5),
        borderColor: '#F44336',
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.1,
      },
    ],
  };

  // Chart data for Pi Cycle
  const piCycleChartData = {
    labels: piCycleData.map(d => new Date(d.timestamp).toLocaleDateString()),
    datasets: [
      {
        label: 'Price',
        data: piCycleData.map(d => d.price),
        borderColor: '#F4B728',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.1,
      },
      {
        label: '111-day MA',
        data: piCycleData.map(d => d.ma_111d),
        borderColor: '#2196F3',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.1,
      },
      {
        label: '350-day MA × 2',
        data: piCycleData.map(d => d.ma_350d_x2),
        borderColor: '#9C27B0',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.1,
      },
    ],
  };

  const chartOptions = {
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
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#9E9E9E', maxTicksLimit: 10 }
      },
      y: {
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
    <Box sx={{ p: 3 }} data-testid="cycle-page">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }} data-testid="cycle-header">
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }} data-testid="cycle-title">
          Cycle Indicators
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }} data-testid="cycle-range">
          <InputLabel>Time Range</InputLabel>
          <Select value={timeRange} onChange={handleTimeRangeChange} label="Time Range" data-testid="cycle-range-select">
            <MenuItem value="90" data-testid="cycle-range-90">3 Months</MenuItem>
            <MenuItem value="180" data-testid="cycle-range-180">6 Months</MenuItem>
            <MenuItem value="365" data-testid="cycle-range-365">1 Year</MenuItem>
            <MenuItem value="730" data-testid="cycle-range-730">2 Years</MenuItem>
            <MenuItem value="1095" data-testid="cycle-range-1095">3 Years</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }} data-testid="cycle-error">
          {error} Showing sample data.
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }} data-testid="cycle-summary">
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="cycle-card-2yma">
          <Card sx={{ bgcolor: 'background.paper' }} data-testid="cycle-card-2yma-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom data-testid="cycle-card-2yma-label">
                  2Y MA Multiplier
                </Typography>
                <Tooltip title="Price relative to 2-year moving average. Below 1 = potentially undervalued.">
                  <IconButton size="small" data-testid="cycle-card-2yma-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="cycle-card-2yma-value">
                {formatNumber(safeIndicators.two_year_ma_multiplier.multiplier)}x
              </Typography>
              <Chip 
                label={safeIndicators.two_year_ma_multiplier.signal.replace('_', ' ').toUpperCase()}
                size="small"
                sx={{ 
                  bgcolor: getSignalColor(safeIndicators.two_year_ma_multiplier.signal || 'neutral'),
                  color: 'white',
                  mt: 1
                }}
                data-testid="cycle-card-2yma-chip"
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="cycle-card-pi">
          <Card sx={{ bgcolor: 'background.paper' }} data-testid="cycle-card-pi-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom data-testid="cycle-card-pi-label">
                  Pi Cycle Signal
                </Typography>
                <Tooltip title="When 111-day MA crosses 350-day MA × 2, historically signals market top.">
                  <IconButton size="small" data-testid="cycle-card-pi-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }} data-testid="cycle-card-pi-value">
                {safeIndicators.pi_cycle_top.signal.replace('_', ' ').toUpperCase()}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} data-testid="cycle-card-pi-description">
                {safeIndicators.pi_cycle_top.description}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="cycle-card-mvrv">
          <Card sx={{ bgcolor: 'background.paper' }} data-testid="cycle-card-mvrv-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom data-testid="cycle-card-mvrv-label">
                  MVRV Ratio
                </Typography>
                <Tooltip title="Market Value to Realized Value. Below 1 = market cap below realized cap (undervalued).">
                  <IconButton size="small" data-testid="cycle-card-mvrv-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="cycle-card-mvrv-value">
                {formatNumber(safeIndicators.mvrv.ratio)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <Chip 
                  label={safeIndicators.mvrv.signal.replace('_', ' ').toUpperCase()}
                  size="small"
                  sx={{ 
                    bgcolor: getSignalColor(safeIndicators.mvrv.signal || 'neutral'),
                    color: 'white'
                  }}
                  data-testid="cycle-card-mvrv-chip"
                />
                <Typography variant="caption" color="text.secondary" data-testid="cycle-card-mvrv-zscore">
                  Z: {formatNumber(safeIndicators.mvrv.z_score)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="cycle-card-privacy">
          <Card sx={{ bgcolor: 'background.paper' }} data-testid="cycle-card-privacy-card">
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom data-testid="cycle-card-privacy-label">
                  Privacy Cycle
                </Typography>
                <Tooltip title="Shielded transaction momentum - 30d/90d MA ratio.">
                  <IconButton size="small" data-testid="cycle-card-privacy-info"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="cycle-card-privacy-value">
                {formatNumber(safeIndicators.privacy_cycle.ratio)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }} data-testid="cycle-card-privacy-signal">
                {safeIndicators.privacy_cycle.signal === 'increasing' ? (
                  <TrendingUpIcon color="success" />
                ) : safeIndicators.privacy_cycle.signal === 'decreasing' ? (
                  <TrendingDownIcon color="error" />
                ) : null}
                <Typography variant="body2" data-testid="cycle-card-privacy-label-text">
                  {safeIndicators.privacy_cycle.signal}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Profitable Days */}
      <Paper sx={{ p: 3, mb: 3 }} data-testid="cycle-profitable">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }} data-testid="cycle-profitable-header">
          <Typography variant="h6" data-testid="cycle-profitable-title">ZEC Profitable Days</Typography>
          <Tooltip title="Percentage of historical days where ZEC price was below today's price.">
            <IconButton size="small" data-testid="cycle-profitable-info"><InfoOutlinedIcon /></IconButton>
          </Tooltip>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }} data-testid="cycle-profitable-body">
          <Box sx={{ 
            position: 'relative', 
            width: 120, 
            height: 120, 
            borderRadius: '50%',
            background: `conic-gradient(#4CAF50 ${safeIndicators.profitable_days.percentage}%, #333 0)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }} data-testid="cycle-profitable-ring">
            <Box sx={{ 
              width: 90, 
              height: 90, 
              borderRadius: '50%', 
              bgcolor: 'background.paper',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }} data-testid="cycle-profitable-inner">
              <Typography variant="h5" sx={{ fontWeight: 'bold' }} data-testid="cycle-profitable-percentage">
                {formatNumber(safeIndicators.profitable_days.percentage, 1)}%
              </Typography>
            </Box>
          </Box>
          <Box data-testid="cycle-profitable-text">
            <Typography variant="body1" data-testid="cycle-profitable-description">
              {safeIndicators.profitable_days.description}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} data-testid="cycle-profitable-caption">
              {safeIndicators.profitable_days.percentage > 50 
                ? "Price is above historical median" 
                : "Price is below historical median"}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Tabs for detailed charts */}
      <Paper sx={{ p: 2 }} data-testid="cycle-tabs">
        <Tabs value={tabValue} onChange={handleTabChange} data-testid="cycle-tabs-list">
          <Tab label="2-Year MA Multiplier" data-testid="cycle-tab-0" />
          <Tab label="Pi Cycle Top" data-testid="cycle-tab-1" />
          <Tab label="200-Week MA Heatmap" data-testid="cycle-tab-2" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} data-testid="cycle-tab-0-text">
            The 2-Year Moving Average Multiplier shows when ZEC is overvalued or undervalued 
            relative to its 2-year MA. Buying below the 2Y MA and selling above 5x the 2Y MA 
            has historically yielded good results.
          </Typography>
          <Box sx={{ height: 400 }} data-testid="cycle-tab-0-chart">
            {twoYearMAData.length > 0 ? (
              <Line data={twoYearMAChartData} options={chartOptions} />
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }} data-testid="cycle-tab-0-empty">
                <Typography color="text.secondary" data-testid="cycle-tab-0-empty-text">
                  Historical data will appear as it's collected
                </Typography>
              </Box>
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} data-testid="cycle-tab-1-text">
            The Pi Cycle Top Indicator uses the 111-day and 350-day moving averages. 
            When the 111-day MA crosses above the 350-day MA × 2, it has historically 
            signaled market cycle tops.
          </Typography>
          <Box sx={{ height: 400 }} data-testid="cycle-tab-1-chart">
            {piCycleData.length > 0 ? (
              <Line data={piCycleChartData} options={chartOptions} />
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }} data-testid="cycle-tab-1-empty">
                <Typography color="text.secondary" data-testid="cycle-tab-1-empty-text">
                  Historical data will appear as it's collected
                </Typography>
              </Box>
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} data-testid="cycle-tab-2-text">
            The 200-Week MA Heatmap colors the price based on the monthly % increase of 
            the 200-week MA. Red/orange indicates rapid growth (historically near tops), 
            while blue/purple indicates slow growth (historically near bottoms).
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }} data-testid="cycle-tab-2-metrics">
            <Typography data-testid="cycle-tab-2-ma">200-Week MA: ${formatNumber(safeIndicators.ma_200_week_heatmap.ma_200w)}</Typography>
            <Typography data-testid="cycle-tab-2-change">Monthly Change: {formatNumber(safeIndicators.ma_200_week_heatmap.monthly_change_pct)}%</Typography>
            <Box sx={{ 
              width: 24, 
              height: 24, 
              borderRadius: '4px',
              bgcolor: safeIndicators.ma_200_week_heatmap.color || '#808080'
            }} data-testid="cycle-tab-2-color" />
          </Box>
          <Box sx={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }} data-testid="cycle-tab-2-empty">
            <Typography color="text.secondary" data-testid="cycle-tab-2-empty-text">
              Heatmap visualization requires historical data collection
            </Typography>
          </Box>
        </TabPanel>
      </Paper>

      {/* Valuation Cards */}
      <Grid container spacing={3} sx={{ mt: 3 }} data-testid="cycle-valuation">
        <Grid size={{ xs: 12, md: 6 }} data-testid="cycle-valuation-mvrv">
          <Paper sx={{ p: 3 }} data-testid="cycle-valuation-mvrv-card">
            <Typography variant="h6" gutterBottom data-testid="cycle-valuation-mvrv-title">Market Cap vs Realized Cap</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }} data-testid="cycle-valuation-mvrv-values">
              <Box>
                <Typography color="text.secondary" data-testid="cycle-valuation-market-label">Market Cap</Typography>
                <Typography variant="h5" data-testid="cycle-valuation-market-value">{formatLargeNumber(safeIndicators.mvrv.market_cap)}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography color="text.secondary" data-testid="cycle-valuation-realized-label">Realized Cap</Typography>
                <Typography variant="h5" data-testid="cycle-valuation-realized-value">{formatLargeNumber(safeIndicators.mvrv.realized_cap)}</Typography>
              </Box>
            </Box>
            <Alert severity={safeIndicators.mvrv.ratio < 1 ? 'success' : 'info'} data-testid="cycle-valuation-alert">
              {safeIndicators.mvrv.ratio < 1 
                ? 'Market cap is below realized cap - historically a good accumulation zone'
                : 'Market is valued at or above realized value'}
            </Alert>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }} data-testid="cycle-legend">
          <Paper sx={{ p: 3 }} data-testid="cycle-legend-card">
            <Typography variant="h6" gutterBottom data-testid="cycle-legend-title">Indicator Legend</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }} data-testid="cycle-legend-items">
              {[
                { signal: 'strong_buy', label: 'Strong Buy - Historically undervalued' },
                { signal: 'buy', label: 'Buy - Below fair value' },
                { signal: 'neutral', label: 'Neutral - Fair value range' },
                { signal: 'caution', label: 'Caution - Above fair value' },
                { signal: 'sell', label: 'Sell - Historically overvalued' },
              ].map(({ signal, label }) => (
                <Box key={signal} sx={{ display: 'flex', alignItems: 'center', gap: 1 }} data-testid={`cycle-legend-${signal}`}>
                  <Box sx={{ 
                    width: 16, 
                    height: 16, 
                    borderRadius: '4px',
                    bgcolor: getSignalColor(signal)
                  }} />
                  <Typography variant="body2" data-testid={`cycle-legend-${signal}-label`}>{label}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CycleIndicators;
