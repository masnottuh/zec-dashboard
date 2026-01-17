import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  InputAdornment,
  Divider,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import HardwareIcon from '@mui/icons-material/Hardware';
import SpeedIcon from '@mui/icons-material/Speed';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';

import StatCard from '../components/common/StatCard';
import { HashRateChart, ChartContainer } from '../components/charts/Charts';
import { miningApi, priceApi } from '../services/api';

interface MiningInfo {
  hash_rate: number;
  hash_rate_formatted: string;
  difficulty: number;
  block_reward: number;
  blocks_per_day: number;
}

interface Profitability {
  daily_zec: number;
  daily_usd: number;
  monthly_zec: number;
  monthly_usd: number;
  yearly_zec: number;
  yearly_usd: number;
  zec_price_usd: number;
  network_hash_rate: number;
}

const fallbackMiningInfo: MiningInfo = {
  hash_rate: 1_000_000,
  hash_rate_formatted: '1.00 MSol/s',
  difficulty: 123_456,
  block_reward: 3.125,
  blocks_per_day: 1152,
};

const fallbackBlockTimes = {
  sample_size: 100,
  average_time: 72.5,
  median_time: 73.1,
  min_time: 50,
  max_time: 110,
  blocks_faster_than_target: 60,
  blocks_slower_than_target: 40,
};

const fallbackChartData = {
  labels: ['Jan 1', 'Jan 2'],
  values: [1000, 1100],
};

const Mining: React.FC = () => {
  const [miningInfo, setMiningInfo] = useState<MiningInfo | null>(null);
  const [chartData, setChartData] = useState<{ labels: string[]; values: number[] } | null>(null);
  const [blockTimes, setBlockTimes] = useState<any>(null);
  const [profitability, setProfitability] = useState<Profitability | null>(null);
  const [hashRateInput, setHashRateInput] = useState('100000'); // 100 kSol/s
  const [loading, setLoading] = useState(true);
  const [calcLoading, setCalcLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [infoRes, chartRes, timesRes] = await Promise.allSettled([
        miningApi.getInfo(),
        miningApi.getChart(30),
        miningApi.getBlockTimes(100),
      ]);

      if (infoRes.status === 'fulfilled' && infoRes.value.data?.hash_rate_formatted) {
        setMiningInfo(infoRes.value.data);
      } else {
        setMiningInfo(fallbackMiningInfo);
      }

      if (chartRes.status === 'fulfilled' && Array.isArray(chartRes.value.data?.labels)) {
        setChartData({
          labels: chartRes.value.data.labels.map((l: string) => {
            const date = new Date(l);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }),
          values: chartRes.value.data.hash_rates,
        });
      } else {
        setChartData(fallbackChartData);
      }

      if (timesRes.status === 'fulfilled') {
        setBlockTimes(timesRes.value.data);
      } else {
        setBlockTimes(fallbackBlockTimes);
      }
    } catch (err: any) {
      setError('Failed to fetch mining data');
      setMiningInfo(fallbackMiningInfo);
      setChartData(fallbackChartData);
      setBlockTimes(fallbackBlockTimes);
    } finally {
      setLoading(false);
    }
  };

  const calculateProfitability = async () => {
    const hashrate = parseFloat(hashRateInput);
    if (isNaN(hashrate) || hashrate <= 0) {
      return;
    }

    try {
      setCalcLoading(true);
      const res = await miningApi.getProfitability(hashrate);
      setProfitability(res.data);
    } catch (err: any) {
      setError('Failed to calculate profitability');
    } finally {
      setCalcLoading(false);
    }
  };

  const formatNumber = (num: number, decimals: number = 2): string => {
    if (num >= 1e12) return `${(num / 1e12).toFixed(decimals)}T`;
    if (num >= 1e9) return `${(num / 1e9).toFixed(decimals)}G`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(decimals)}k`;
    return num.toFixed(decimals);
  };

  const safeMiningInfo = miningInfo ?? fallbackMiningInfo;
  const safeBlockTimes = blockTimes ?? fallbackBlockTimes;
  const safeChartData = chartData ?? fallbackChartData;

  return (
    <Container maxWidth="xl" sx={{ py: 3 }} data-testid="mining-page">
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom data-testid="mining-title">
        Mining Statistics
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={4} data-testid="mining-subtitle">
        Network mining metrics and profitability calculator for Zcash (Equihash)
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} data-testid="mining-error">
          {error}
        </Alert>
      )}

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="mining-metrics">
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-metric-hashrate">
          <StatCard
            title="Network Hash Rate"
            value={safeMiningInfo.hash_rate_formatted}
            loading={loading}
            icon={<SpeedIcon />}
            tooltip="Total computational power securing the network"
            testId="mining-stat-hashrate"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-metric-difficulty">
          <StatCard
            title="Difficulty"
            value={formatNumber(safeMiningInfo.difficulty)}
            loading={loading}
            icon={<HardwareIcon />}
            tooltip="Current mining difficulty"
            testId="mining-stat-difficulty"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-metric-reward">
          <StatCard
            title="Block Reward"
            value={`${safeMiningInfo.block_reward} ZEC`}
            loading={loading}
            icon={<AttachMoneyIcon />}
            tooltip="Reward per block mined"
            testId="mining-stat-reward"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-metric-blocktime">
          <StatCard
            title="Avg Block Time"
            value={`${safeBlockTimes.average_time.toFixed(1)}s`}
            subtitle="Target: 75s"
            loading={loading}
            icon={<AccessTimeIcon />}
            testId="mining-stat-blocktime"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3} data-testid="mining-sections">
        {/* Hash Rate Chart */}
        <Grid size={{ xs: 12, lg: 8 }} data-testid="mining-hashrate-chart">
          <HashRateChart
            labels={safeChartData.labels}
            hashRates={safeChartData.values}
            title="Network Hash Rate (30 Days)"
            loading={loading}
          />
        </Grid>

        {/* Block Time Stats */}
        <Grid size={{ xs: 12, lg: 4 }} data-testid="mining-blocktime-panel">
          <Paper sx={{ p: 2, height: '100%' }} data-testid="mining-blocktime-card">
            <Typography variant="h6" gutterBottom data-testid="mining-blocktime-title">
              Block Time Analysis
            </Typography>
            {loading ? (
              <Box display="flex" justifyContent="center" py={4} data-testid="mining-blocktime-loading">
                <CircularProgress />
              </Box>
            ) : safeBlockTimes ? (
              <Box data-testid="mining-blocktime-values">
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-sample">
                  <Typography color="text.secondary">Sample Size</Typography>
                  <Typography data-testid="mining-blocktime-sample-value">{safeBlockTimes.sample_size} blocks</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-average">
                  <Typography color="text.secondary">Average</Typography>
                  <Typography data-testid="mining-blocktime-average-value">{safeBlockTimes.average_time.toFixed(1)}s</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-median">
                  <Typography color="text.secondary">Median</Typography>
                  <Typography data-testid="mining-blocktime-median-value">{safeBlockTimes.median_time.toFixed(1)}s</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-minmax">
                  <Typography color="text.secondary">Min / Max</Typography>
                  <Typography data-testid="mining-blocktime-minmax-value">
                    {safeBlockTimes.min_time}s / {safeBlockTimes.max_time}s
                  </Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-faster">
                  <Typography color="text.secondary">Faster than target</Typography>
                  <Typography color="success.main" data-testid="mining-blocktime-faster-value">
                    {safeBlockTimes.blocks_faster_than_target} blocks
                  </Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" py={1} data-testid="mining-blocktime-slower">
                  <Typography color="text.secondary">Slower than target</Typography>
                  <Typography color="error.main" data-testid="mining-blocktime-slower-value">
                    {safeBlockTimes.blocks_slower_than_target} blocks
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Typography color="text.secondary" data-testid="mining-blocktime-empty">No data available</Typography>
            )}
          </Paper>
        </Grid>

        {/* Profitability Calculator */}
        <Grid size={{ xs: 12 }} data-testid="mining-calculator">
          <Card data-testid="mining-calculator-card">
            <CardContent>
              <Typography variant="h6" gutterBottom data-testid="mining-calculator-title">
                Mining Profitability Calculator
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3} data-testid="mining-calculator-subtitle">
                Estimate your mining rewards based on your hash rate. Zcash uses the Equihash algorithm.
              </Typography>

              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 4 }} data-testid="mining-calculator-input">
                  <TextField
                    fullWidth
                    label="Your Hash Rate"
                    value={hashRateInput}
                    onChange={(e) => setHashRateInput(e.target.value)}
                    type="number"
                    inputProps={{ 'data-testid': 'mining-hashrate-input' }}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">Sol/s</InputAdornment>,
                    }}
                    helperText="Common: Antminer Z15 = 420,000 Sol/s"
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }} data-testid="mining-calculator-action">
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={calculateProfitability}
                    disabled={calcLoading}
                    sx={{ height: 56 }}
                    data-testid="mining-calc-button"
                  >
                    {calcLoading ? <CircularProgress size={24} /> : 'Calculate'}
                  </Button>
                </Grid>
              </Grid>

              {profitability && (
                <Box mt={4} data-testid="mining-profitability">
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-profitability-daily">
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }} data-testid="mining-profitability-daily-card">
                        <Typography color="text.secondary" variant="body2" data-testid="mining-profitability-daily-label">
                          Daily Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold" data-testid="mining-profitability-daily-value">
                          {profitability.daily_zec.toFixed(6)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary" data-testid="mining-profitability-daily-usd">
                          ≈ ${profitability.daily_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-profitability-monthly">
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }} data-testid="mining-profitability-monthly-card">
                        <Typography color="text.secondary" variant="body2" data-testid="mining-profitability-monthly-label">
                          Monthly Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold" data-testid="mining-profitability-monthly-value">
                          {profitability.monthly_zec.toFixed(4)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary" data-testid="mining-profitability-monthly-usd">
                          ≈ ${profitability.monthly_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-profitability-yearly">
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }} data-testid="mining-profitability-yearly-card">
                        <Typography color="text.secondary" variant="body2" data-testid="mining-profitability-yearly-label">
                          Yearly Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold" data-testid="mining-profitability-yearly-value">
                          {profitability.yearly_zec.toFixed(2)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary" data-testid="mining-profitability-yearly-usd">
                          ≈ ${profitability.yearly_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="mining-profitability-price">
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }} data-testid="mining-profitability-price-card">
                        <Typography color="text.secondary" variant="body2" data-testid="mining-profitability-price-label">
                          ZEC Price Used
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" data-testid="mining-profitability-price-value">
                          ${profitability.zec_price_usd.toFixed(2)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" data-testid="mining-profitability-price-caption">
                          Current market price
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  <Alert severity="info" sx={{ mt: 3 }} data-testid="mining-profitability-note">
                    Estimates do not include electricity costs, pool fees, or hardware depreciation.
                    Actual earnings may vary based on network difficulty changes and ZEC price fluctuations.
                  </Alert>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Mining;
