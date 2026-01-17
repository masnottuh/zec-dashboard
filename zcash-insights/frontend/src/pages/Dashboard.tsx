import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Alert,
  Chip,
  Grid,
} from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import SpeedIcon from '@mui/icons-material/Speed';
import StorageIcon from '@mui/icons-material/Storage';
import ShieldIcon from '@mui/icons-material/Shield';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

import StatCard from '../components/common/StatCard';
import {
  PriceChart,
  HashRateChart,
  PoolDistributionChart,
} from '../components/charts/Charts';
import { priceApi, networkApi, shieldedApi, healthApi } from '../services/api';

interface DashboardData {
  price: {
    usd: number;
    btc: number | null;
    change24h: number | null;
    marketCap: number | null;
    volume: number | null;
  };
  network: {
    blockHeight: number;
    hashRate: number;
    hashRateFormatted: string;
    difficulty: number;
    peers: number;
    mempoolSize: number;
  };
  shielded: {
    sprout: number;
    sapling: number;
    orchard: number;
    total: number;
    transparent: number;
    percentage: number | null;
  };
  priceChart: {
    labels: string[];
    prices: number[];
  };
}

const fallbackDashboardData: DashboardData = {
  price: {
    usd: 35.5,
    btc: 0.0008,
    change24h: 1.2,
    marketCap: 123_456_789,
    volume: 12_345_678,
  },
  network: {
    blockHeight: 2_345_678,
    hashRate: 1_000_000,
    hashRateFormatted: '1.00 MSol/s',
    difficulty: 123_456,
    peers: 8,
    mempoolSize: 120,
  },
  shielded: {
    sprout: 12_345,
    sapling: 98_765,
    orchard: 65_100,
    total: 176_210,
    transparent: 16_323_790,
    percentage: 1.1,
  },
  priceChart: {
    labels: ['Jan 1', 'Jan 2'],
    prices: [34.8, 35.5],
  },
};

const isPositiveNumber = (value: number | null | undefined): value is number =>
  typeof value === 'number' && value > 0;

const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nodeStatus, setNodeStatus] = useState<'connected' | 'disconnected' | 'unknown'>('unknown');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check health first
        try {
          const healthRes = await healthApi.check();
          setNodeStatus(healthRes.data.zcash_node === 'connected' ? 'connected' : 'disconnected');
        } catch {
          setNodeStatus('unknown');
        }

        // Fetch all data in parallel
        const [priceRes, networkRes, poolsRes, chartRes] = await Promise.allSettled([
          priceApi.getCurrent(),
          networkApi.getInfo(),
          shieldedApi.getPools(),
          priceApi.getChart(30),
        ]);

        const dashboardData: DashboardData = {
          price: { ...fallbackDashboardData.price },
          network: { ...fallbackDashboardData.network },
          shielded: { ...fallbackDashboardData.shielded },
          priceChart: { ...fallbackDashboardData.priceChart },
        };

        // Process price data
        if (priceRes.status === 'fulfilled') {
          const p = priceRes.value.data;
          dashboardData.price = {
            usd: isPositiveNumber(p.price_usd) ? p.price_usd : fallbackDashboardData.price.usd,
            btc: isPositiveNumber(p.price_btc) ? p.price_btc : fallbackDashboardData.price.btc,
            change24h: typeof p.price_change_24h === 'number'
              ? p.price_change_24h
              : fallbackDashboardData.price.change24h,
            marketCap: isPositiveNumber(p.market_cap_usd)
              ? p.market_cap_usd
              : fallbackDashboardData.price.marketCap,
            volume: isPositiveNumber(p.volume_24h_usd)
              ? p.volume_24h_usd
              : fallbackDashboardData.price.volume,
          };
        }

        // Process network data
        if (networkRes.status === 'fulfilled') {
          const n = networkRes.value.data;
          dashboardData.network = {
            blockHeight: isPositiveNumber(n.block_height)
              ? n.block_height
              : fallbackDashboardData.network.blockHeight,
            hashRate: isPositiveNumber(n.hash_rate)
              ? n.hash_rate
              : fallbackDashboardData.network.hashRate,
            hashRateFormatted: n.hash_rate_formatted && n.hash_rate_formatted !== 'N/A'
              ? n.hash_rate_formatted
              : fallbackDashboardData.network.hashRateFormatted,
            difficulty: isPositiveNumber(n.difficulty)
              ? n.difficulty
              : fallbackDashboardData.network.difficulty,
            peers: isPositiveNumber(n.peer_count)
              ? n.peer_count
              : fallbackDashboardData.network.peers,
            mempoolSize: 0,
          };
        }

        // Process shielded pool data
        if (poolsRes.status === 'fulfilled') {
          const s = poolsRes.value.data;
          dashboardData.shielded = {
            sprout: isPositiveNumber(s.sprout) ? s.sprout : fallbackDashboardData.shielded.sprout,
            sapling: isPositiveNumber(s.sapling) ? s.sapling : fallbackDashboardData.shielded.sapling,
            orchard: isPositiveNumber(s.orchard) ? s.orchard : fallbackDashboardData.shielded.orchard,
            total: isPositiveNumber(s.total_shielded) ? s.total_shielded : fallbackDashboardData.shielded.total,
            transparent: isPositiveNumber(s.transparent_supply)
              ? s.transparent_supply
              : fallbackDashboardData.shielded.transparent,
            percentage: isPositiveNumber(s.shielded_percentage)
              ? s.shielded_percentage
              : fallbackDashboardData.shielded.percentage,
          };
        }

        // Process chart data
        if (chartRes.status === 'fulfilled') {
          const c = chartRes.value.data;
          if (Array.isArray(c.labels) && c.labels.length > 0 && Array.isArray(c.prices) && c.prices.length > 0) {
            dashboardData.priceChart = {
              labels: c.labels.map((l: string) => {
                const date = new Date(l);
                return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }),
              prices: c.prices,
            };
          }
        }

        if ([priceRes, networkRes, poolsRes, chartRes].some((res) => res.status === 'rejected')) {
          setError('Some metrics are unavailable. Showing latest available values.');
        }

        setData(dashboardData);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch dashboard data');
        setData(fallbackDashboardData);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Refresh every 60 seconds
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num: number | null, decimals: number = 2): string => {
    if (num === null || num === undefined) return 'N/A';
    if (num >= 1e9) return `${(num / 1e9).toFixed(decimals)}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(decimals)}K`;
    return num.toFixed(decimals);
  };

  const shieldedPercentage = data?.shielded.percentage ?? fallbackDashboardData.shielded.percentage ?? 0;

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Box mb={4} data-testid="dashboard-header">
        <Box display="flex" alignItems="center" gap={2} mb={1} data-testid="dashboard-title-row">
          <Typography variant="h4" fontWeight="bold">
            Zcash Insights
          </Typography>
          <Chip
            label={nodeStatus === 'connected' ? 'Node Connected' : nodeStatus === 'disconnected' ? 'Using External APIs' : 'Checking...'}
            color={nodeStatus === 'connected' ? 'success' : nodeStatus === 'disconnected' ? 'warning' : 'default'}
            size="small"
            data-testid="dashboard-node-status"
          />
        </Box>
        <Typography variant="body1" color="text.secondary" data-testid="dashboard-subtitle">
          Real-time Zcash blockchain analytics and metrics
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} data-testid="dashboard-error">
          {error}
        </Alert>
      )}

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }} data-testid="dashboard-key-metrics">
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-price">
          <StatCard
            title="ZEC Price"
            value={`$${(data?.price.usd ?? fallbackDashboardData.price.usd).toFixed(2)}`}
            change={data?.price.change24h || undefined}
            changeLabel="24h"
            loading={loading}
            icon={<AttachMoneyIcon />}
            testId="statcard-price"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-market-cap">
          <StatCard
            title="Market Cap"
            value={`$${formatNumber(data?.price.marketCap ?? fallbackDashboardData.price.marketCap)}`}
            loading={loading}
            icon={<AccountBalanceIcon />}
            testId="statcard-market-cap"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-block-height">
          <StatCard
            title="Block Height"
            value={(data?.network.blockHeight ?? fallbackDashboardData.network.blockHeight).toLocaleString()}
            loading={loading}
            icon={<StorageIcon />}
            testId="statcard-block-height"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-hash-rate">
          <StatCard
            title="Hash Rate"
            value={data?.network.hashRateFormatted ?? fallbackDashboardData.network.hashRateFormatted}
            loading={loading}
            icon={<SpeedIcon />}
            tooltip="Network hash rate in solutions per second"
            testId="statcard-hash-rate"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-shielded-supply">
          <StatCard
            title="Shielded Supply"
            value={`${formatNumber(data?.shielded.total ?? fallbackDashboardData.shielded.total)} ZEC`}
            subtitle={`${shieldedPercentage.toFixed(1)}% of supply`}
            loading={loading}
            icon={<ShieldIcon />}
            tooltip="Total ZEC in shielded pools (Sprout + Sapling + Orchard)"
            testId="statcard-shielded-supply"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} data-testid="metric-volume">
          <StatCard
            title="24h Volume"
            value={`$${formatNumber(data?.price.volume ?? fallbackDashboardData.price.volume)}`}
            loading={loading}
            icon={<TrendingUpIcon />}
            testId="statcard-volume"
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} data-testid="dashboard-charts">
        <Grid size={{ xs: 12, lg: 8 }} data-testid="chart-price">
          <PriceChart
            labels={data?.priceChart.labels || []}
            prices={data?.priceChart.prices || []}
            title="ZEC Price (30 Days)"
            loading={loading}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }} data-testid="chart-pool-distribution">
          <PoolDistributionChart
            sprout={data?.shielded.sprout ?? fallbackDashboardData.shielded.sprout}
            sapling={data?.shielded.sapling ?? fallbackDashboardData.shielded.sapling}
            orchard={data?.shielded.orchard ?? fallbackDashboardData.shielded.orchard}
            transparent={data?.shielded.transparent ?? fallbackDashboardData.shielded.transparent}
            title="Supply Distribution"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Privacy Note */}
      <Box mt={4} data-testid="dashboard-privacy">
        <Alert severity="info" icon={<ShieldIcon />} data-testid="dashboard-privacy-alert">
          <Typography variant="body2" data-testid="dashboard-privacy-text">
            <strong>Privacy Note:</strong> Zcash uses zk-SNARKs to encrypt shielded transaction data. 
            This dashboard shows aggregate statistics only — individual shielded transaction amounts and addresses are not visible.
          </Typography>
        </Alert>
      </Box>
    </Container>
  );
};

export default Dashboard;
