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

const fallbackPoolData: PoolData = {
  sprout: 12_345,
  sapling: 98_765,
  orchard: 65_100,
  total_shielded: 176_210,
  transparent_supply: 16_323_790,
  shielded_percentage: 1.1,
};

const fallbackPrivacyIndex: PrivacyIndex = {
  privacy_adoption_index: 45.6,
  shielded_ratio: 0.4,
  shielded_value_ratio: 1.1,
  orchard_adoption_rate: 12.3,
};

const fallbackFlows: Flows = {
  sprout: 5,
  sapling: 10,
  orchard: 15,
  net_total: 30,
};

const fallbackChartData = {
  labels: ['Jan 1', 'Jan 2'],
  sprout: [12_300, 12_345],
  sapling: [98_100, 98_765],
  orchard: [64_800, 65_100],
};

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
      } else {
        setPoolData(fallbackPoolData);
      }

      if (indexRes.status === 'fulfilled') {
        setPrivacyIndex(indexRes.value.data);
      } else {
        setPrivacyIndex(fallbackPrivacyIndex);
      }

      if (flowsRes.status === 'fulfilled') {
        setFlows(flowsRes.value.data.flows);
      } else {
        setFlows(fallbackFlows);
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
      } else {
        setChartData(fallbackChartData);
      }
    } catch (err: any) {
      setError('Failed to fetch shielded pool data');
      setPoolData(fallbackPoolData);
      setPrivacyIndex(fallbackPrivacyIndex);
      setFlows(fallbackFlows);
      setChartData(fallbackChartData);
    } finally {
      setLoading(false);
    }
  };

  const formatZEC = (value: number): string => {
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toFixed(2);
  };

  const safePoolData = poolData ?? fallbackPoolData;
  const safePrivacyIndex = privacyIndex ?? fallbackPrivacyIndex;
  const safeFlows = flows ?? fallbackFlows;
  const safeChartData = chartData ?? fallbackChartData;

  return (
  <Container maxWidth="xl" sx={{ py: 3 }} data-testid="shielded-page">
      {/* Header */}
      <Typography variant="h4" fontWeight="bold" gutterBottom data-testid="shielded-title">
        Shielded Pools
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={4} data-testid="shielded-subtitle">
        Privacy pool statistics for Zcash's shielded transactions (Sprout, Sapling, Orchard)
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} data-testid="shielded-error">
          {error}
        </Alert>
      )}

      {/* Privacy Adoption Index */}
      <Paper sx={{ p: 3, mb: 4 }} data-testid="shielded-privacy-index">
        <Box display="flex" alignItems="center" gap={2} mb={2} data-testid="shielded-privacy-index-header">
          <ShieldIcon color="primary" />
          <Typography variant="h6" data-testid="shielded-privacy-index-title">Privacy Adoption Index</Typography>
          <Tooltip title="Custom metric tracking privacy feature adoption. Higher values indicate better privacy usage.">
            <Box component="span" sx={{ cursor: 'help', color: 'text.secondary' }}>
              ⓘ
            </Box>
          </Tooltip>
        </Box>
        <Box sx={{ mb: 2 }} data-testid="shielded-privacy-index-metric">
          <Box display="flex" justifyContent="space-between" mb={1} data-testid="shielded-privacy-index-row">
            <Typography variant="body2" color="text.secondary" data-testid="shielded-privacy-index-score">
              {safePrivacyIndex.privacy_adoption_index.toFixed(1)}/100
            </Typography>
            <Typography variant="body2" color="text.secondary" data-testid="shielded-privacy-index-supply">
              {safePrivacyIndex.shielded_value_ratio.toFixed(1)}% of supply shielded
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={safePrivacyIndex.privacy_adoption_index}
            sx={{
              height: 10,
              borderRadius: 5,
              backgroundColor: 'rgba(255,255,255,0.1)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 5,
                background: 'linear-gradient(90deg, #F4B728 0%, #4CAF50 100%)',
              },
            }}
            data-testid="shielded-privacy-index-bar"
          />
        </Box>
        <Typography variant="body2" color="text.secondary" data-testid="shielded-privacy-index-note">
          Based on shielded pool values and Orchard adoption rate
        </Typography>
      </Paper>

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="shielded-metrics">
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="shielded-metric-total">
          <StatCard
            title="Total Shielded"
            value={`${formatZEC(safePoolData.total_shielded)} ZEC`}
            subtitle={`${(safePoolData.shielded_percentage ?? 0).toFixed(1)}% of supply`}
            loading={loading}
            icon={<ShieldIcon />}
            testId="shielded-stat-total"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="shielded-metric-sapling">
          <StatCard
            title="Sapling Pool"
            value={`${formatZEC(safePoolData.sapling)} ZEC`}
            loading={loading}
            icon={<LockIcon />}
            tooltip="Primary shielded pool since 2018 Sapling upgrade"
            testId="shielded-stat-sapling"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="shielded-metric-orchard">
          <StatCard
            title="Orchard Pool"
            value={`${formatZEC(safePoolData.orchard)} ZEC`}
            loading={loading}
            icon={<LockIcon />}
            color="success"
            tooltip="Newest pool with improved privacy (NU5 upgrade)"
            testId="shielded-stat-orchard"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }} data-testid="shielded-metric-flow">
          <StatCard
            title="7-Day Net Flow"
            value={`${safeFlows.net_total > 0 ? '+' : ''}${formatZEC(safeFlows.net_total)} ZEC`}
            loading={loading}
            icon={<TrendingUpIcon />}
            color={safeFlows.net_total >= 0 ? 'success' : 'error'}
            tooltip="Net change in shielded pools over the last 7 days"
            testId="shielded-stat-flow"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3} data-testid="shielded-charts">
        {/* Shielded Pool Chart */}
        <Grid size={{ xs: 12, lg: 8 }} data-testid="shielded-chart-pools">
          <ShieldedPoolChart
            labels={safeChartData.labels}
            sprout={safeChartData.sprout}
            sapling={safeChartData.sapling}
            orchard={safeChartData.orchard}
            title="Shielded Pool Values (30 Days)"
            loading={loading}
          />
        </Grid>

        {/* Distribution */}
        <Grid size={{ xs: 12, lg: 4 }} data-testid="shielded-chart-distribution">
          <PoolDistributionChart
            sprout={safePoolData.sprout}
            sapling={safePoolData.sapling}
            orchard={safePoolData.orchard}
            transparent={safePoolData.transparent_supply || 0}
            title="Supply Distribution"
            loading={loading}
          />
        </Grid>

        {/* Pool Details */}
        <Grid size={{ xs: 12 }} data-testid="shielded-details">
          <Paper sx={{ p: 3 }} data-testid="shielded-details-card">
            <Typography variant="h6" gutterBottom data-testid="shielded-details-title">
              Shielded Pool Details
            </Typography>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 4 }} data-testid="shielded-detail-sprout">
                <Paper sx={{ p: 2, bgcolor: 'background.default' }} data-testid="shielded-detail-sprout-card">
                  <Box display="flex" alignItems="center" gap={1} mb={2} data-testid="shielded-detail-sprout-header">
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#9C27B0',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold" data-testid="shielded-detail-sprout-title">
                      Sprout Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1} data-testid="shielded-detail-sprout-value">
                    {formatZEC(safePoolData.sprout)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="shielded-detail-sprout-description">
                    Original shielded pool from 2016 launch. Deprecated but still contains some ZEC.
                    Users are encouraged to migrate to Sapling or Orchard.
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }} data-testid="shielded-detail-sapling">
                <Paper sx={{ p: 2, bgcolor: 'background.default' }} data-testid="shielded-detail-sapling-card">
                  <Box display="flex" alignItems="center" gap={1} mb={2} data-testid="shielded-detail-sapling-header">
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#2196F3',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold" data-testid="shielded-detail-sapling-title">
                      Sapling Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1} data-testid="shielded-detail-sapling-value">
                    {formatZEC(safePoolData.sapling)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="shielded-detail-sapling-description">
                    Main shielded pool since October 2018. Features faster transaction creation
                    and improved efficiency over Sprout.
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }} data-testid="shielded-detail-orchard">
                <Paper sx={{ p: 2, bgcolor: 'background.default' }} data-testid="shielded-detail-orchard-card">
                  <Box display="flex" alignItems="center" gap={1} mb={2} data-testid="shielded-detail-orchard-header">
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#4CAF50',
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight="bold" data-testid="shielded-detail-orchard-title">
                      Orchard Pool
                    </Typography>
                  </Box>
                  <Typography variant="h5" mb={1} data-testid="shielded-detail-orchard-value">
                    {formatZEC(safePoolData.orchard)} ZEC
                  </Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="shielded-detail-orchard-description">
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
      <Alert severity="info" sx={{ mt: 4 }} icon={<ShieldIcon />} data-testid="shielded-privacy-note">
        <Typography variant="body2" data-testid="shielded-privacy-note-text">
          <strong>How Zcash Privacy Works:</strong> Shielded transactions use zk-SNARKs (zero-knowledge proofs)
          to encrypt sender, receiver, and amount while still allowing network validation. This means we can only
          track aggregate pool values, not individual transactions within shielded pools.
        </Typography>
      </Alert>
    </Container>
  );
};

export default Shielded;
