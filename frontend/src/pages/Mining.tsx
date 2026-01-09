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

      if (infoRes.status === 'fulfilled') {
        setMiningInfo(infoRes.value.data);
      }

      if (chartRes.status === 'fulfilled') {
        setChartData({
          labels: chartRes.value.data.labels.map((l: string) => {
            const date = new Date(l);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }),
          values: chartRes.value.data.hash_rates,
        });
      }

      if (timesRes.status === 'fulfilled') {
        setBlockTimes(timesRes.value.data);
      }
    } catch (err: any) {
      setError('Failed to fetch mining data');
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

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Mining Statistics
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={4}>
        Network mining metrics and profitability calculator for Zcash (Equihash)
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Network Hash Rate"
            value={miningInfo?.hash_rate_formatted || 'N/A'}
            loading={loading}
            icon={<SpeedIcon />}
            tooltip="Total computational power securing the network"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Difficulty"
            value={formatNumber(miningInfo?.difficulty || 0)}
            loading={loading}
            icon={<HardwareIcon />}
            tooltip="Current mining difficulty"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Block Reward"
            value={`${miningInfo?.block_reward || 0} ZEC`}
            loading={loading}
            icon={<AttachMoneyIcon />}
            tooltip="Reward per block mined"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Avg Block Time"
            value={blockTimes ? `${blockTimes.average_time?.toFixed(1)}s` : 'N/A'}
            subtitle="Target: 75s"
            loading={loading}
            icon={<AccessTimeIcon />}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Hash Rate Chart */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <HashRateChart
            labels={chartData?.labels || []}
            hashRates={chartData?.values || []}
            title="Network Hash Rate (30 Days)"
            loading={loading}
          />
        </Grid>

        {/* Block Time Stats */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Block Time Analysis
            </Typography>
            {loading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : blockTimes ? (
              <Box>
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Sample Size</Typography>
                  <Typography>{blockTimes.sample_size} blocks</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Average</Typography>
                  <Typography>{blockTimes.average_time?.toFixed(1)}s</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Median</Typography>
                  <Typography>{blockTimes.median_time?.toFixed(1)}s</Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Min / Max</Typography>
                  <Typography>
                    {blockTimes.min_time}s / {blockTimes.max_time}s
                  </Typography>
                </Box>
                <Divider />
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Faster than target</Typography>
                  <Typography color="success.main">
                    {blockTimes.blocks_faster_than_target} blocks
                  </Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" py={1}>
                  <Typography color="text.secondary">Slower than target</Typography>
                  <Typography color="error.main">
                    {blockTimes.blocks_slower_than_target} blocks
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Typography color="text.secondary">No data available</Typography>
            )}
          </Paper>
        </Grid>

        {/* Profitability Calculator */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Mining Profitability Calculator
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Estimate your mining rewards based on your hash rate. Zcash uses the Equihash algorithm.
              </Typography>

              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    fullWidth
                    label="Your Hash Rate"
                    value={hashRateInput}
                    onChange={(e) => setHashRateInput(e.target.value)}
                    type="number"
                    InputProps={{
                      endAdornment: <InputAdornment position="end">Sol/s</InputAdornment>,
                    }}
                    helperText="Common: Antminer Z15 = 420,000 Sol/s"
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={calculateProfitability}
                    disabled={calcLoading}
                    sx={{ height: 56 }}
                  >
                    {calcLoading ? <CircularProgress size={24} /> : 'Calculate'}
                  </Button>
                </Grid>
              </Grid>

              {profitability && (
                <Box mt={4}>
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }}>
                        <Typography color="text.secondary" variant="body2">
                          Daily Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold">
                          {profitability.daily_zec.toFixed(6)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ≈ ${profitability.daily_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }}>
                        <Typography color="text.secondary" variant="body2">
                          Monthly Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold">
                          {profitability.monthly_zec.toFixed(4)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ≈ ${profitability.monthly_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }}>
                        <Typography color="text.secondary" variant="body2">
                          Yearly Earnings
                        </Typography>
                        <Typography variant="h5" color="primary" fontWeight="bold">
                          {profitability.yearly_zec.toFixed(2)} ZEC
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ≈ ${profitability.yearly_usd.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'background.default' }}>
                        <Typography color="text.secondary" variant="body2">
                          ZEC Price Used
                        </Typography>
                        <Typography variant="h5" fontWeight="bold">
                          ${profitability.zec_price_usd.toFixed(2)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Current market price
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  <Alert severity="info" sx={{ mt: 3 }}>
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
