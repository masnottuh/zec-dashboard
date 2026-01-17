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
          price: {
            usd: 0,
            btc: null,
            change24h: null,
            marketCap: null,
            volume: null,
          },
          network: {
            blockHeight: 0,
            hashRate: 0,
            hashRateFormatted: 'N/A',
            difficulty: 0,
            peers: 0,
            mempoolSize: 0,
          },
          shielded: {
            sprout: 0,
            sapling: 0,
            orchard: 0,
            total: 0,
            transparent: 0,
            percentage: null,
          },
          priceChart: {
            labels: [],
            prices: [],
          },
        };

        // Process price data
        if (priceRes.status === 'fulfilled') {
          const p = priceRes.value.data;
          dashboardData.price = {
            usd: p.price_usd,
            btc: p.price_btc,
            change24h: p.price_change_24h,
            marketCap: p.market_cap_usd,
            volume: p.volume_24h_usd,
          };
        }

        // Process network data
        if (networkRes.status === 'fulfilled') {
          const n = networkRes.value.data;
          dashboardData.network = {
            blockHeight: n.block_height,
            hashRate: n.hash_rate,
            hashRateFormatted: n.hash_rate_formatted,
            difficulty: n.difficulty,
            peers: n.peer_count,
            mempoolSize: 0,
          };
        }

        // Process shielded pool data
        if (poolsRes.status === 'fulfilled') {
          const s = poolsRes.value.data;
          dashboardData.shielded = {
            sprout: s.sprout || 0,
            sapling: s.sapling || 0,
            orchard: s.orchard || 0,
            total: s.total_shielded,
            transparent: s.transparent_supply || 0,
            percentage: s.shielded_percentage,
          };
        }

        // Process chart data
        if (chartRes.status === 'fulfilled') {
          const c = chartRes.value.data;
          dashboardData.priceChart = {
            labels: c.labels.map((l: string) => {
              const date = new Date(l);
              return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }),
            prices: c.prices,
          };
        }

        setData(dashboardData);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch dashboard data');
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

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Box mb={4}>
        <Box display="flex" alignItems="center" gap={2} mb={1}>
          <Typography variant="h4" fontWeight="bold">
            Zcash Insights
          </Typography>
          <Chip
            label={nodeStatus === 'connected' ? 'Node Connected' : nodeStatus === 'disconnected' ? 'Using External APIs' : 'Checking...'}
            color={nodeStatus === 'connected' ? 'success' : nodeStatus === 'disconnected' ? 'warning' : 'default'}
            size="small"
          />
        </Box>
        <Typography variant="body1" color="text.secondary">
          Real-time Zcash blockchain analytics and metrics
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="ZEC Price"
            value={`$${data?.price.usd.toFixed(2) || '0.00'}`}
            change={data?.price.change24h || undefined}
            changeLabel="24h"
            loading={loading}
            icon={<AttachMoneyIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Market Cap"
            value={`$${formatNumber(data?.price.marketCap || null)}`}
            loading={loading}
            icon={<AccountBalanceIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Block Height"
            value={data?.network.blockHeight.toLocaleString() || '0'}
            loading={loading}
            icon={<StorageIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Hash Rate"
            value={data?.network.hashRateFormatted || 'N/A'}
            loading={loading}
            icon={<SpeedIcon />}
            tooltip="Network hash rate in solutions per second"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Shielded Supply"
            value={`${formatNumber(data?.shielded.total || 0)} ZEC`}
            subtitle={data?.shielded.percentage ? `${data.shielded.percentage.toFixed(1)}% of supply` : undefined}
            loading={loading}
            icon={<ShieldIcon />}
            tooltip="Total ZEC in shielded pools (Sprout + Sapling + Orchard)"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="24h Volume"
            value={`$${formatNumber(data?.price.volume || null)}`}
            loading={loading}
            icon={<TrendingUpIcon />}
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <PriceChart
            labels={data?.priceChart.labels || []}
            prices={data?.priceChart.prices || []}
            title="ZEC Price (30 Days)"
            loading={loading}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <PoolDistributionChart
            sprout={data?.shielded.sprout || 0}
            sapling={data?.shielded.sapling || 0}
            orchard={data?.shielded.orchard || 0}
            transparent={data?.shielded.transparent || 0}
            title="Supply Distribution"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Privacy Note */}
      <Box mt={4}>
        <Alert severity="info" icon={<ShieldIcon />}>
          <Typography variant="body2">
            <strong>Privacy Note:</strong> Zcash uses zk-SNARKs to encrypt shielded transaction data. 
            This dashboard shows aggregate statistics only — individual shielded transaction amounts and addresses are not visible.
          </Typography>
        </Alert>
      </Box>
    </Container>
  );
};

export default Dashboard;
