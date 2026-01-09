import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Alert,
  Paper,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import ShieldIcon from '@mui/icons-material/Shield';
import LockIcon from '@mui/icons-material/Lock';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

import StatCard from '../components/common/StatCard';
import { ShieldedPoolChart, PoolDistributionChart, ChartContainer } from '../components/charts/Charts';
import { shieldedApi } from '../services/api';

interface PoolData {
  sprout: number;
  sapling: number;
  orchard: number;
  total_shielded: number;
  transparent_supply: number;
  shielded_percentage: number | null;
}

interface PrivacyIndex {
  privacy_adoption_index: number;
  shielded_ratio: number;
  shielded_value_ratio: number;
  orchard_adoption_rate: number | null;
}

interface Flows {
  sprout: number;
  sapling: number;
  orchard: number;
  net_total: number;
}

const Shielded: React.FC = () => {
  const [poolData, setPoolData] = useState<PoolData | null>(null);
  const [privacyIndex, setPrivacyIndex] = useState<PrivacyIndex | null>(null);
  const [flows, setFlows] = useState<Flows | null>(null);
  const [chartData, setChartData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [poolsRes, indexRes, flowsRes, chartRes] = await Promise.allSettled([
        shieldedApi.getPools(),
        shieldedApi.getPrivacyIndex(),
        shieldedApi.getFlows(7),
        shieldedApi.getPoolChart(30),
      ]);

      if (poolsRes.status === 'fulfilled') {
        setPoolData(poolsRes.value.data);
      }

      if (indexRes.status === 'fulfilled') {
        setPrivacyIndex(indexRes.value.data);
      }

      if (flowsRes.status === 'fulfilled') {
        setFlows(flowsRes.value.data.flows);
      }

      if (chartRes.status === 'fulfilled') {
        const data = chartRes.value.data;
        setChartData({
          labels: data.labels.map((l: string) => {
            const date = new Date(l);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }),
          sprout: data.sprout,
          sapling: data.sapling,
          orchard: data.orchard,
        });
      }
    } catch (err: any) {
      setError('Failed to fetch shielded pool data');
    } finally {
      setLoading(false);
    }
  };

  const formatZEC = (value: number): string => {
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toFixed(2);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Shielded Pools
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={4}>
        Privacy pool statistics for Zcash's shielded transactions (Sprout, Sapling, Orchard)
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Privacy Adoption Index */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <ShieldIcon color="primary" />
          <Typography variant="h6">Privacy Adoption Index</Typography>
          <Tooltip title="Custom metric tracking privacy feature adoption. Higher values indicate better privacy usage.">
            <Box component="span" sx={{ cursor: 'help', color: 'text.secondary' }}>
              ⓘ
            </Box>
          </Tooltip>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography variant="body2" color="text.secondary">
              {privacyIndex?.privacy_adoption_index.toFixed(1) || 0}/100
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {privacyIndex?.shielded_value_ratio.toFixed(1) || 0}% of supply shielded
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={privacyIndex?.privacy_adoption_index || 0}
            sx={{
              height: 10,
              borderRadius: 5,
              backgroundColor: 'rgba(255,255,255,0.1)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 5,
                background: 'linear-gradient(90deg, #F4B728 0%, #4CAF50 100%)',
              },
            }}
          />
        </Box>
        <Typography variant="body2" color="text.secondary">
          Based on shielded pool values and Orchard adoption rate
        </Typography>
      </Paper>

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total Shielded"
            value={`${formatZEC(poolData?.total_shielded || 0)} ZEC`}
            subtitle={poolData?.shielded_percentage ? `${poolData.shielded_percentage.toFixed(1)}% of supply` : undefined}
            loading={loading}
            icon={<ShieldIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Sapling Pool"
            value={`${formatZEC(poolData?.sapling || 0)} ZEC`}
            loading={loading}
            icon={<LockIcon />}
            tooltip="Primary shielded pool since 2018 Sapling upgrade"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Orchard Pool"
            value={`${formatZEC(poolData?.orchard || 0)} ZEC`}
            loading={loading}
            icon={<LockIcon />}
            color="success"
            tooltip="Newest pool with improved privacy (NU5 upgrade)"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="7-Day Net Flow"
            value={`${(flows?.net_total || 0) > 0 ? '+' : ''}${formatZEC(flows?.net_total || 0)} ZEC`}
            loading={loading}
            icon={<TrendingUpIcon />}
            color={(flows?.net_total || 0) >= 0 ? 'success' : 'error'}
            tooltip="Net change in shielded pools over the last 7 days"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Shielded Pool Chart */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <ShieldedPoolChart
            labels={chartData?.labels || []}
            sprout={chartData?.sprout || []}
            sapling={chartData?.sapling || []}
            orchard={chartData?.orchard || []}
            title="Shielded Pool Values (30 Days)"
            loading={loading}
          />
        </Grid>

        {/* Distribution */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <PoolDistributionChart
            sprout={poolData?.sprout || 0}
            sapling={poolData?.sapling || 0}
            orchard={poolData?.orchard || 0}
            transparent={poolData?.transparent_supply || 0}
            title="Supply Distribution"
            loading={loading}
          />
        </Grid>

        {/* Pool Details */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Shielded Pool Details
            </Typography>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#9C27B0',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold">
                      Sprout Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1}>
                    {formatZEC(poolData?.sprout || 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Original shielded pool from 2016 launch. Deprecated but still contains some ZEC.
                    Users are encouraged to migrate to Sapling or Orchard.
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#2196F3',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold">
                      Sapling Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1}>
                    {formatZEC(poolData?.sapling || 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Main shielded pool since October 2018. Features faster transaction creation
                    and improved efficiency over Sprout.
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#4CAF50',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold">
                      Orchard Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1}>
                    {formatZEC(poolData?.orchard || 0)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Newest pool from NU5 upgrade (May 2022). Uses Halo 2 proofs eliminating
                    the need for a trusted setup and enabling recursive proofs.
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Privacy Info */}
      <Alert severity="info" sx={{ mt: 4 }} icon={<ShieldIcon />}>
        <Typography variant="body2">
          <strong>How Zcash Privacy Works:</strong> Shielded transactions use zk-SNARKs (zero-knowledge proofs)
          to encrypt sender, receiver, and amount while still allowing network validation. This means we can only
          track aggregate pool values, not individual transactions within shielded pools.
        </Typography>
      </Alert>
    </Container>
  );
};

export default Shielded;
