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
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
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

interface HalvingCountdown {
  current_block: number;
  next_halving: {
    halving_number: number;
    block: number;
    blocks_remaining: number;
    estimated_date: string;
    days_remaining: number;
    hours_remaining: number;
    progress_percentage: number;
  };
  reward_change: {
    current_reward: number;
    post_halving_reward: number;
    reduction_percentage: number;
  };
  issuance_impact: {
    current_daily_issuance: number;
    post_halving_daily_issuance: number;
    current_annual_inflation_pct: number;
    post_halving_annual_inflation_pct: number;
  };
  current_price_usd: number;
}

interface HalvingHistory {
  halving_number: number;
  block: number;
  date: string;
  pre_halving_reward: number;
  post_halving_reward: number;
  price_at_halving_usd: number | null;
  status: string;
}

interface SupplySchedule {
  era: number;
  block_range: string;
  approximate_dates: string;
  block_reward: number;
  era_emission: number;
  cumulative_supply: number;
  percent_of_max: number;
}

const Halving: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<HalvingCountdown | null>(null);
  const [history, setHistory] = useState<HalvingHistory[]>([]);
  const [supplySchedule, setSupplySchedule] = useState<SupplySchedule[]>([]);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    fetchHalvingData();
  }, []);

  // Live countdown timer
  useEffect(() => {
    if (!countdown?.next_halving.estimated_date) return;
    
    const targetDate = new Date(countdown.next_halving.estimated_date).getTime();
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      
      if (distance > 0) {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000)
        });
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [countdown]);

  const fetchHalvingData = async () => {
    setLoading(true);
    try {
      const [countdownRes, historyRes, scheduleRes] = await Promise.all([
        api.get('/halving/countdown'),
        api.get('/halving/history'),
        api.get('/halving/supply-schedule'),
      ]);
      
      setCountdown(countdownRes.data);
      setHistory(historyRes.data.history || []);
      setSupplySchedule(scheduleRes.data.emission_schedule || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching halving data:', err);
      setError('Failed to load halving data. Using estimates.');
      setCountdown(getMockCountdown());
      setHistory(getMockHistory());
      setSupplySchedule(getMockSchedule());
    } finally {
      setLoading(false);
    }
  };

  const getMockCountdown = (): HalvingCountdown => {
    const now = new Date();
    const nextHalving = new Date('2028-11-15');
    const daysRemaining = Math.floor((nextHalving.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      current_block: 2150000,
      next_halving: {
        halving_number: 3,
        block: 2520000,
        blocks_remaining: 370000,
        estimated_date: nextHalving.toISOString(),
        days_remaining: daysRemaining,
        hours_remaining: daysRemaining * 24,
        progress_percentage: ((840000 - 370000) / 840000) * 100
      },
      reward_change: {
        current_reward: 3.125,
        post_halving_reward: 1.5625,
        reduction_percentage: 50
      },
      issuance_impact: {
        current_daily_issuance: 3600,
        post_halving_daily_issuance: 1800,
        current_annual_inflation_pct: 8.5,
        post_halving_annual_inflation_pct: 4.25
      },
      current_price_usd: 35.50
    };
  };

  const getMockHistory = (): HalvingHistory[] => [
    {
      halving_number: 1,
      block: 840000,
      date: '2020-11-18T00:00:00Z',
      pre_halving_reward: 12.5,
      post_halving_reward: 6.25,
      price_at_halving_usd: 62.50,
      status: 'completed'
    },
    {
      halving_number: 2,
      block: 1680000,
      date: '2024-11-15T00:00:00Z',
      pre_halving_reward: 6.25,
      post_halving_reward: 3.125,
      price_at_halving_usd: null,
      status: 'completed'
    },
    {
      halving_number: 3,
      block: 2520000,
      date: '2028-11-15T00:00:00Z',
      pre_halving_reward: 3.125,
      post_halving_reward: 1.5625,
      price_at_halving_usd: null,
      status: 'upcoming'
    }
  ];

  const getMockSchedule = (): SupplySchedule[] => [
    { era: 1, block_range: '0 - 839,999', approximate_dates: '2016 - 2020', block_reward: 12.5, era_emission: 10500000, cumulative_supply: 10500000, percent_of_max: 50 },
    { era: 2, block_range: '840,000 - 1,679,999', approximate_dates: '2020 - 2024', block_reward: 6.25, era_emission: 5250000, cumulative_supply: 15750000, percent_of_max: 75 },
    { era: 3, block_range: '1,680,000 - 2,519,999', approximate_dates: '2024 - 2028', block_reward: 3.125, era_emission: 2625000, cumulative_supply: 18375000, percent_of_max: 87.5 },
    { era: 4, block_range: '2,520,000 - 3,359,999', approximate_dates: '2028 - 2032', block_reward: 1.5625, era_emission: 1312500, cumulative_supply: 19687500, percent_of_max: 93.75 },
    { era: 5, block_range: '3,360,000 - 4,199,999', approximate_dates: '2032 - 2036', block_reward: 0.78125, era_emission: 656250, cumulative_supply: 20343750, percent_of_max: 96.88 },
  ];

  const safeCountdown = countdown ?? getMockCountdown();
  const safeHistory = history.length > 0 ? history : getMockHistory();
  const safeSchedule = supplySchedule.length > 0 ? supplySchedule : getMockSchedule();

  const formatNumber = (num: number, decimals: number = 2): string => {
    return num.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  // Supply emission chart
  const supplyChartData = {
    labels: safeSchedule.map(s => `Era ${s.era}`),
    datasets: [
      {
        label: 'Cumulative Supply',
        data: safeSchedule.map(s => s.cumulative_supply),
        borderColor: '#F4B728',
        backgroundColor: 'rgba(244, 183, 40, 0.2)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const supplyChartOptions = {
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
        ticks: { color: '#9E9E9E' }
      },
      y: {
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { 
          color: '#9E9E9E',
          callback: (value: any) => `${(value / 1e6).toFixed(1)}M`
        },
        max: 21000000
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
    <Box sx={{ p: 3 }} data-testid="halving-page">
      <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', mb: 3 }} data-testid="halving-title">
        Zcash Halving
      </Typography>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }} data-testid="halving-error">
          {error}
        </Alert>
      )}

      {/* Countdown Hero */}
      <Paper sx={{ 
        p: 4, 
        mb: 3, 
        background: 'linear-gradient(135deg, #1A1A2E 0%, #2D2D44 100%)',
        border: '1px solid #F4B728'
      }} data-testid="halving-countdown">
        <Box sx={{ textAlign: 'center' }} data-testid="halving-countdown-body">
          <Typography variant="h5" gutterBottom data-testid="halving-countdown-title">
            Next Halving (#{safeCountdown.next_halving.halving_number})
          </Typography>
          
          {/* Live Countdown */}
          <Grid container spacing={2} justifyContent="center" sx={{ my: 3 }} data-testid="halving-countdown-grid">
            {[
              { value: timeLeft.days, label: 'Days' },
              { value: timeLeft.hours, label: 'Hours' },
              { value: timeLeft.minutes, label: 'Minutes' },
              { value: timeLeft.seconds, label: 'Seconds' },
            ].map(({ value, label }) => (
              <Grid size={{ xs: 3, sm: 2 }} key={label} data-testid={`halving-countdown-${label.toLowerCase()}`}>
                <Paper sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(244, 183, 40, 0.1)',
                  border: '1px solid #F4B728'
                }} data-testid={`halving-countdown-${label.toLowerCase()}-card`}>
                  <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#F4B728' }} data-testid={`halving-countdown-${label.toLowerCase()}-value`}>
                    {value.toString().padStart(2, '0')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" data-testid={`halving-countdown-${label.toLowerCase()}-label`}>
                    {label}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Typography variant="body1" color="text.secondary" data-testid="halving-estimated-date">
            Estimated Date: {new Date(safeCountdown.next_halving.estimated_date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Typography>

          {/* Progress Bar */}
          <Box sx={{ mt: 3 }} data-testid="halving-progress">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }} data-testid="halving-progress-header">
              <Typography variant="body2" data-testid="halving-progress-label">Progress to Halving</Typography>
              <Typography variant="body2" data-testid="halving-progress-value">
                {formatNumber(safeCountdown.next_halving.progress_percentage, 1)}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={safeCountdown.next_halving.progress_percentage}
              sx={{ 
                height: 12, 
                borderRadius: 6,
                bgcolor: 'rgba(255,255,255,0.1)',
                '& .MuiLinearProgress-bar': {
                  bgcolor: '#F4B728',
                  borderRadius: 6
                }
              }}
              data-testid="halving-progress-bar"
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }} data-testid="halving-progress-blocks">
              <Typography variant="caption" color="text.secondary" data-testid="halving-progress-current">
                Block {formatNumber(safeCountdown.current_block, 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary" data-testid="halving-progress-next">
                Block {formatNumber(safeCountdown.next_halving.block, 0)}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 3 }} data-testid="halving-stats">
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="halving-stat-blocks">
          <Card data-testid="halving-stat-blocks-card">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }} data-testid="halving-stat-blocks-header">
                <AccessTimeIcon color="primary" />
                <Typography color="text.secondary" data-testid="halving-stat-blocks-label">Blocks Remaining</Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="halving-stat-blocks-value">
                {formatNumber(safeCountdown.next_halving.blocks_remaining, 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="halving-stat-reward">
          <Card data-testid="halving-stat-reward-card">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }} data-testid="halving-stat-reward-header">
                <TrendingDownIcon color="warning" />
                <Typography color="text.secondary" data-testid="halving-stat-reward-label">Reward Reduction</Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="halving-stat-reward-value">
                {safeCountdown.reward_change.current_reward} → {safeCountdown.reward_change.post_halving_reward}
              </Typography>
              <Typography variant="body2" color="text.secondary" data-testid="halving-stat-reward-caption">
                ZEC per block (-50%)
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="halving-stat-issuance-current">
          <Card data-testid="halving-stat-issuance-current-card">
            <CardContent>
              <Typography color="text.secondary" gutterBottom data-testid="halving-stat-issuance-current-label">Current Daily Issuance</Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }} data-testid="halving-stat-issuance-current-value">
                {formatNumber(safeCountdown.issuance_impact.current_daily_issuance, 0)}
              </Typography>
              <Typography variant="body2" color="text.secondary" data-testid="halving-stat-issuance-current-caption">
                ZEC / day
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="halving-stat-issuance-post">
          <Card data-testid="halving-stat-issuance-post-card">
            <CardContent>
              <Typography color="text.secondary" gutterBottom data-testid="halving-stat-issuance-post-label">Post-Halving Issuance</Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4CAF50' }} data-testid="halving-stat-issuance-post-value">
                {formatNumber(safeCountdown.issuance_impact.post_halving_daily_issuance, 0)}
              </Typography>
              <Typography variant="body2" color="text.secondary" data-testid="halving-stat-issuance-post-caption">
                ZEC / day
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Inflation Impact */}
      <Paper sx={{ p: 3, mb: 3 }} data-testid="halving-inflation">
        <Typography variant="h6" gutterBottom data-testid="halving-inflation-title">Inflation Impact</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box sx={{ 
              p: 3, 
              borderRadius: 2, 
              bgcolor: 'rgba(244, 183, 40, 0.1)',
              border: '1px dashed #F4B728'
            }} data-testid="halving-inflation-current">
              <Typography variant="body2" color="text.secondary" data-testid="halving-inflation-current-label">Current Annual Inflation</Typography>
              <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#F4B728' }} data-testid="halving-inflation-current-value">
                {formatNumber(safeCountdown.issuance_impact.current_annual_inflation_pct, 2)}%
              </Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box sx={{ 
              p: 3, 
              borderRadius: 2, 
              bgcolor: 'rgba(76, 175, 80, 0.1)',
              border: '1px dashed #4CAF50'
            }} data-testid="halving-inflation-post">
              <Typography variant="body2" color="text.secondary" data-testid="halving-inflation-post-label">Post-Halving Annual Inflation</Typography>
              <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#4CAF50' }} data-testid="halving-inflation-post-value">
                {formatNumber(safeCountdown.issuance_impact.post_halving_annual_inflation_pct, 2)}%
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Historical Halvings */}
      <Paper sx={{ p: 3, mb: 3 }} data-testid="halving-history">
        <Typography variant="h6" gutterBottom data-testid="halving-history-title">Halving History</Typography>
        <TableContainer data-testid="halving-history-table">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Halving #</TableCell>
                <TableCell>Block</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Reward Change</TableCell>
                <TableCell>Price at Halving</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {safeHistory.map((h) => (
                <TableRow key={h.halving_number} data-testid={`halving-history-row-${h.halving_number}`}>
                  <TableCell>
                    <Typography sx={{ fontWeight: 'bold' }} data-testid={`halving-history-number-${h.halving_number}`}>#{h.halving_number}</Typography>
                  </TableCell>
                  <TableCell data-testid={`halving-history-block-${h.halving_number}`}>{formatNumber(h.block, 0)}</TableCell>
                  <TableCell>
                    {h.date !== 'Future' 
                      ? new Date(h.date).toLocaleDateString()
                      : 'TBD'}
                  </TableCell>
                  <TableCell>
                    {h.pre_halving_reward} → {h.post_halving_reward} ZEC
                  </TableCell>
                  <TableCell>
                    {h.price_at_halving_usd 
                      ? `$${formatNumber(h.price_at_halving_usd)}`
                      : '-'}
                  </TableCell>
                  <TableCell>
                    <Typography 
                      sx={{ 
                        color: h.status === 'completed' ? '#4CAF50' : '#F4B728',
                        fontWeight: 'bold'
                      }}
                      data-testid={`halving-history-status-${h.halving_number}`}
                    >
                      {h.status.toUpperCase()}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Supply Schedule */}
      <Grid container spacing={3} data-testid="halving-supply">
        <Grid size={{ xs: 12, md: 6 }} data-testid="halving-supply-chart">
          <Paper sx={{ p: 3, height: '100%' }} data-testid="halving-supply-chart-card">
            <Typography variant="h6" gutterBottom data-testid="halving-supply-chart-title">Supply Emission Schedule</Typography>
            <Box sx={{ height: 300 }} data-testid="halving-supply-chart-area">
              <Line data={supplyChartData} options={supplyChartOptions} />
            </Box>
            <Box sx={{ mt: 2, textAlign: 'center' }} data-testid="halving-supply-chart-note">
              <Typography variant="body2" color="text.secondary" data-testid="halving-supply-chart-note-text">
                Max Supply: 21,000,000 ZEC
              </Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }} data-testid="halving-supply-table">
          <Paper sx={{ p: 3, height: '100%' }} data-testid="halving-supply-table-card">
            <Typography variant="h6" gutterBottom data-testid="halving-supply-table-title">Emission by Era</Typography>
            <TableContainer sx={{ maxHeight: 350 }} data-testid="halving-supply-table-body">
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Era</TableCell>
                    <TableCell>Years</TableCell>
                    <TableCell>Reward</TableCell>
                    <TableCell>% of Max</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {safeSchedule.map((s) => (
                    <TableRow key={s.era} data-testid={`halving-era-row-${s.era}`}>
                      <TableCell data-testid={`halving-era-${s.era}`}>{s.era}</TableCell>
                      <TableCell data-testid={`halving-era-dates-${s.era}`}>{s.approximate_dates}</TableCell>
                      <TableCell data-testid={`halving-era-reward-${s.era}`}>{s.block_reward} ZEC</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={s.percent_of_max}
                            sx={{ 
                              flexGrow: 1, 
                              height: 6, 
                              borderRadius: 3,
                              bgcolor: 'rgba(255,255,255,0.1)',
                              '& .MuiLinearProgress-bar': { bgcolor: '#F4B728' }
                            }}
                          />
                          <Typography variant="caption" data-testid={`halving-era-percent-${s.era}`}>
                            {formatNumber(s.percent_of_max, 1)}%
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Info Box */}
      <Alert severity="info" sx={{ mt: 3 }} data-testid="halving-info">
        <Typography variant="body2" data-testid="halving-info-text">
          <strong>About Zcash Halvings:</strong> Similar to Bitcoin, Zcash undergoes a "halving" 
          approximately every 4 years (840,000 blocks), reducing the block reward by 50%. 
          This decreases the rate of new ZEC entering circulation, increasing scarcity over time. 
          Zcash launched in October 2016 and shares Bitcoin's 21 million maximum supply cap.
        </Typography>
      </Alert>
    </Box>
  );
};

export default Halving;
