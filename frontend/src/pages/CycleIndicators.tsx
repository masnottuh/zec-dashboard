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

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    return num.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const formatLargeNumber = (num: number | null | undefined): string => {
    if (num === null || num === undefined) return 'N/A';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return `$${num.toLocaleString()}`;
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
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          Cycle Indicators
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Time Range</InputLabel>
          <Select value={timeRange} onChange={handleTimeRangeChange} label="Time Range">
            <MenuItem value="90">3 Months</MenuItem>
            <MenuItem value="180">6 Months</MenuItem>
            <MenuItem value="365">1 Year</MenuItem>
            <MenuItem value="730">2 Years</MenuItem>
            <MenuItem value="1095">3 Years</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error} Showing sample data.
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'background.paper' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom>
                  2Y MA Multiplier
                </Typography>
                <Tooltip title="Price relative to 2-year moving average. Below 1 = potentially undervalued.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {formatNumber(indicators?.two_year_ma_multiplier.multiplier)}x
              </Typography>
              <Chip 
                label={indicators?.two_year_ma_multiplier.signal.replace('_', ' ').toUpperCase()}
                size="small"
                sx={{ 
                  bgcolor: getSignalColor(indicators?.two_year_ma_multiplier.signal || 'neutral'),
                  color: 'white',
                  mt: 1
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'background.paper' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom>
                  Pi Cycle Signal
                </Typography>
                <Tooltip title="When 111-day MA crosses 350-day MA × 2, historically signals market top.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {indicators?.pi_cycle_top.signal.replace('_', ' ').toUpperCase()}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {indicators?.pi_cycle_top.description}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'background.paper' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom>
                  MVRV Ratio
                </Typography>
                <Tooltip title="Market Value to Realized Value. Below 1 = market cap below realized cap (undervalued).">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {formatNumber(indicators?.mvrv.ratio)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <Chip 
                  label={indicators?.mvrv.signal.replace('_', ' ').toUpperCase()}
                  size="small"
                  sx={{ 
                    bgcolor: getSignalColor(indicators?.mvrv.signal || 'neutral'),
                    color: 'white'
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  Z: {formatNumber(indicators?.mvrv.z_score)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ bgcolor: 'background.paper' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography color="text.secondary" gutterBottom>
                  Privacy Cycle
                </Typography>
                <Tooltip title="Shielded transaction momentum - 30d/90d MA ratio.">
                  <IconButton size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {formatNumber(indicators?.privacy_cycle.ratio)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                {indicators?.privacy_cycle.signal === 'increasing' ? (
                  <TrendingUpIcon color="success" />
                ) : indicators?.privacy_cycle.signal === 'decreasing' ? (
                  <TrendingDownIcon color="error" />
                ) : null}
                <Typography variant="body2">
                  {indicators?.privacy_cycle.signal}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Profitable Days */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">ZEC Profitable Days</Typography>
          <Tooltip title="Percentage of historical days where ZEC price was below today's price.">
            <IconButton size="small"><InfoOutlinedIcon /></IconButton>
          </Tooltip>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{ 
            position: 'relative', 
            width: 120, 
            height: 120, 
            borderRadius: '50%',
            background: `conic-gradient(#4CAF50 ${indicators?.profitable_days.percentage}%, #333 0)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Box sx={{ 
              width: 90, 
              height: 90, 
              borderRadius: '50%', 
              bgcolor: 'background.paper',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                {formatNumber(indicators?.profitable_days.percentage, 1)}%
              </Typography>
            </Box>
          </Box>
          <Box>
            <Typography variant="body1">
              {indicators?.profitable_days.description}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {indicators?.profitable_days.percentage && indicators.profitable_days.percentage > 50 
                ? "Price is above historical median" 
                : "Price is below historical median"}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Tabs for detailed charts */}
      <Paper sx={{ p: 2 }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label="2-Year MA Multiplier" />
          <Tab label="Pi Cycle Top" />
          <Tab label="200-Week MA Heatmap" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            The 2-Year Moving Average Multiplier shows when ZEC is overvalued or undervalued 
            relative to its 2-year MA. Buying below the 2Y MA and selling above 5x the 2Y MA 
            has historically yielded good results.
          </Typography>
          <Box sx={{ height: 400 }}>
            {twoYearMAData.length > 0 ? (
              <Line data={twoYearMAChartData} options={chartOptions} />
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Typography color="text.secondary">
                  Historical data will appear as it's collected
                </Typography>
              </Box>
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            The Pi Cycle Top Indicator uses the 111-day and 350-day moving averages. 
            When the 111-day MA crosses above the 350-day MA × 2, it has historically 
            signaled market cycle tops.
          </Typography>
          <Box sx={{ height: 400 }}>
            {piCycleData.length > 0 ? (
              <Line data={piCycleChartData} options={chartOptions} />
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Typography color="text.secondary">
                  Historical data will appear as it's collected
                </Typography>
              </Box>
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            The 200-Week MA Heatmap colors the price based on the monthly % increase of 
            the 200-week MA. Red/orange indicates rapid growth (historically near tops), 
            while blue/purple indicates slow growth (historically near bottoms).
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography>200-Week MA: ${formatNumber(indicators?.ma_200_week_heatmap.ma_200w)}</Typography>
            <Typography>Monthly Change: {formatNumber(indicators?.ma_200_week_heatmap.monthly_change_pct)}%</Typography>
            <Box sx={{ 
              width: 24, 
              height: 24, 
              borderRadius: '4px',
              bgcolor: indicators?.ma_200_week_heatmap.color || '#808080'
            }} />
          </Box>
          <Box sx={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography color="text.secondary">
              Heatmap visualization requires historical data collection
            </Typography>
          </Box>
        </TabPanel>
      </Paper>

      {/* Valuation Cards */}
      <Grid container spacing={3} sx={{ mt: 3 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Market Cap vs Realized Cap</Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Typography color="text.secondary">Market Cap</Typography>
                <Typography variant="h5">{formatLargeNumber(indicators?.mvrv.market_cap)}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography color="text.secondary">Realized Cap</Typography>
                <Typography variant="h5">{formatLargeNumber(indicators?.mvrv.realized_cap)}</Typography>
              </Box>
            </Box>
            <Alert severity={indicators?.mvrv.ratio && indicators.mvrv.ratio < 1 ? 'success' : 'info'}>
              {indicators?.mvrv.ratio && indicators.mvrv.ratio < 1 
                ? 'Market cap is below realized cap - historically a good accumulation zone'
                : 'Market is valued at or above realized value'}
            </Alert>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Indicator Legend</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {[
                { signal: 'strong_buy', label: 'Strong Buy - Historically undervalued' },
                { signal: 'buy', label: 'Buy - Below fair value' },
                { signal: 'neutral', label: 'Neutral - Fair value range' },
                { signal: 'caution', label: 'Caution - Above fair value' },
                { signal: 'sell', label: 'Sell - Historically overvalued' },
              ].map(({ signal, label }) => (
                <Box key={signal} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ 
                    width: 16, 
                    height: 16, 
                    borderRadius: '4px',
                    bgcolor: getSignalColor(signal)
                  }} />
                  <Typography variant="body2">{label}</Typography>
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
