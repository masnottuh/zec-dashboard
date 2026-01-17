import React, { useEffect, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  ChartData,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import { chartColors } from '../../theme';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Default chart options
const defaultOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'top',
      labels: {
        color: chartColors.gridText,
        usePointStyle: true,
        padding: 20,
      },
    },
    tooltip: {
      mode: 'index',
      intersect: false,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      titleColor: '#fff',
      bodyColor: '#fff',
      borderColor: chartColors.primary,
      borderWidth: 1,
    },
  },
  scales: {
    x: {
      grid: {
        color: chartColors.grid,
      },
      ticks: {
        color: chartColors.gridText,
        maxRotation: 45,
        minRotation: 0,
      },
    },
    y: {
      grid: {
        color: chartColors.grid,
      },
      ticks: {
        color: chartColors.gridText,
      },
    },
  },
  interaction: {
    mode: 'nearest',
    axis: 'x',
    intersect: false,
  },
};

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  loading?: boolean;
  error?: string;
  children: React.ReactNode;
  height?: number;
  testId?: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  loading = false,
  error,
  children,
  height = 300,
  testId,
}) => {
  return (
    <Paper sx={{ p: 2, height: '100%' }} data-testid={testId}>
      <Typography
        variant="h6"
        gutterBottom
        data-testid={testId ? `${testId}-title` : undefined}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography
          variant="body2"
          color="text.secondary"
          gutterBottom
          data-testid={testId ? `${testId}-subtitle` : undefined}
        >
          {subtitle}
        </Typography>
      )}
      
      <Box
        sx={{ height, position: 'relative' }}
        data-testid={testId ? `${testId}-body` : undefined}
      >
        {loading ? (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            height="100%"
          >
            <CircularProgress />
          </Box>
        ) : error ? (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            height="100%"
          >
            <Typography color="error">{error}</Typography>
          </Box>
        ) : (
          children
        )}
      </Box>
    </Paper>
  );
};

interface PriceChartProps {
  labels: string[];
  prices: number[];
  title?: string;
  loading?: boolean;
}

export const PriceChart: React.FC<PriceChartProps> = ({
  labels,
  prices,
  title = 'ZEC Price',
  loading = false,
}) => {
  const data: ChartData<'line'> = {
    labels,
    datasets: [
      {
        label: 'Price (USD)',
        data: prices,
        borderColor: chartColors.primary,
        backgroundColor: `${chartColors.primary}20`,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    ...defaultOptions,
    plugins: {
      ...defaultOptions.plugins,
      tooltip: {
        ...defaultOptions.plugins?.tooltip,
        callbacks: {
          label: (context) => `$${(context.parsed.y ?? 0).toFixed(2)}`,
        },
      },
    },
  };

  return (
    <ChartContainer title={title} loading={loading} testId="chart-container-price">
      <Line data={data} options={options} />
    </ChartContainer>
  );
};

interface HashRateChartProps {
  labels: string[];
  hashRates: number[];
  title?: string;
  loading?: boolean;
}

export const HashRateChart: React.FC<HashRateChartProps> = ({
  labels,
  hashRates,
  title = 'Network Hash Rate',
  loading = false,
}) => {
  const formatHashRate = (value: number): string => {
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)} TSol/s`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)} GSol/s`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)} MSol/s`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)} kSol/s`;
    return `${value.toFixed(2)} Sol/s`;
  };

  const data: ChartData<'line'> = {
    labels,
    datasets: [
      {
        label: 'Hash Rate',
        data: hashRates,
        borderColor: chartColors.secondary,
        backgroundColor: `${chartColors.secondary}20`,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    ...defaultOptions,
    plugins: {
      ...defaultOptions.plugins,
      tooltip: {
        ...defaultOptions.plugins?.tooltip,
        callbacks: {
          label: (context) => formatHashRate(context.parsed.y ?? 0),
        },
      },
    },
    scales: {
      ...defaultOptions.scales,
      y: {
        ...defaultOptions.scales?.y,
        ticks: {
          ...defaultOptions.scales?.y?.ticks,
          callback: (value) => formatHashRate(Number(value)),
        },
      },
    },
  };

  return (
    <ChartContainer title={title} loading={loading} testId="chart-container-hashrate">
      <Line data={data} options={options} />
    </ChartContainer>
  );
};

interface ShieldedPoolChartProps {
  labels: string[];
  sprout: number[];
  sapling: number[];
  orchard: number[];
  title?: string;
  loading?: boolean;
}

export const ShieldedPoolChart: React.FC<ShieldedPoolChartProps> = ({
  labels,
  sprout,
  sapling,
  orchard,
  title = 'Shielded Pool Values',
  loading = false,
}) => {
  const data: ChartData<'line'> = {
    labels,
    datasets: [
      {
        label: 'Sprout',
        data: sprout,
        borderColor: chartColors.sprout,
        backgroundColor: `${chartColors.sprout}40`,
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Sapling',
        data: sapling,
        borderColor: chartColors.sapling,
        backgroundColor: `${chartColors.sapling}40`,
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Orchard',
        data: orchard,
        borderColor: chartColors.orchard,
        backgroundColor: `${chartColors.orchard}40`,
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    ...defaultOptions,
    plugins: {
      ...defaultOptions.plugins,
      tooltip: {
        ...defaultOptions.plugins?.tooltip,
        callbacks: {
          label: (context) => `${context.dataset.label}: ${(context.parsed.y ?? 0).toLocaleString()} ZEC`,
        },
      },
    },
  };

  return (
    <ChartContainer title={title} loading={loading} testId="chart-container-shielded">
      <Line data={data} options={options} />
    </ChartContainer>
  );
};

interface PoolDistributionChartProps {
  sprout: number;
  sapling: number;
  orchard: number;
  transparent: number;
  title?: string;
  loading?: boolean;
}

export const PoolDistributionChart: React.FC<PoolDistributionChartProps> = ({
  sprout,
  sapling,
  orchard,
  transparent,
  title = 'Supply Distribution',
  loading = false,
}) => {
  const data: ChartData<'doughnut'> = {
    labels: ['Sprout', 'Sapling', 'Orchard', 'Transparent'],
    datasets: [
      {
        data: [sprout, sapling, orchard, transparent],
        backgroundColor: [
          chartColors.sprout,
          chartColors.sapling,
          chartColors.orchard,
          chartColors.transparent,
        ],
        borderColor: '#1A1A2E',
        borderWidth: 2,
      },
    ],
  };

  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: chartColors.gridText,
          usePointStyle: true,
          padding: 15,
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.parsed;
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${context.label}: ${value.toLocaleString()} ZEC (${percentage}%)`;
          },
        },
      },
    },
  };

  return (
    <ChartContainer title={title} loading={loading} height={250} testId="chart-container-pool">
      <Doughnut data={data} options={options} />
    </ChartContainer>
  );
};

export { defaultOptions, chartColors };
