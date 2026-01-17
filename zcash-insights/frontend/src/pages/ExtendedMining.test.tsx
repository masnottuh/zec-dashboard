import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExtendedMining from './ExtendedMining';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api').default as { get: jest.Mock };

const currentData = {
  timestamp: '2025-01-02T00:00:00Z',
  total_network_hashrate: 1200,
  hashrate_unit: 'GH/s',
  hashrate_change_24h_pct: 2.5,
  hashrate_change_7d_pct: 5.1,
  hashrate_distribution: { PoolA: 60, PoolB: 40 },
  fees: {
    total_tx_fees_zec: 12.3456,
    total_tx_fees_usd: 1234.56,
    fees_per_tx_zec: 0.001,
    fees_per_tx_usd: 0.12,
  },
  revenue: {
    block_rewards_zec: 100,
    total_mining_revenue_zec: 120,
    dev_fund_allocation_zec: 25,
    miner_actual_revenue_zec: 95,
  },
  blocks_mined_24h: 1152,
};

const mockChartData = {
  labels: ['2025-01-01', '2025-01-02'],
  distribution: { PoolA: 60, PoolB: 40 },
  hashrate: [1000, 1100],
  hashrate_unit: 'GH/s',
  total_fees_zec: [1, 2],
  total_fees_usd: [100, 120],
  block_rewards_zec: [10, 11],
  fee_revenue_zec: [1, 1.2],
  miner_actual_zec: [9, 9.8],
  dev_fund_zec: [2, 2.1],
  miner_share_zec: [8, 8.5],
  cost_pct_of_tx_volume: [0.5, 0.6],
  dev_fund_recipients: {
    'Major Grants': 8,
    ECC: 7,
    'Zcash Foundation': 5,
  },
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/extended-mining/current')) {
      return Promise.resolve({ data: currentData });
    }
    if (url.startsWith('/extended-mining/hashrate-distribution')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/extended-mining/hashrate-history')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/extended-mining/transaction-fees')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/extended-mining/miner-revenue')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/extended-mining/dev-fund')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/extended-mining/cost-metrics')) {
      return Promise.resolve({ data: mockChartData });
    }
    return Promise.resolve({ data: mockChartData });
  });
};

describe('ExtendedMining', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders summary and chart controls', async () => {
    render(<ExtendedMining />);

    await waitFor(() => {
      expect(screen.getByTestId('extended-mining-card-hashrate-value')).toHaveTextContent('1.20K GH/s');
    });

    const ids = [
      'extended-mining-header',
      'extended-mining-title',
      'extended-mining-subtitle',
      'extended-mining-summary',
      'extended-mining-card-hashrate',
      'extended-mining-card-fees',
      'extended-mining-card-revenue',
      'extended-mining-card-devfund',
      'extended-mining-controls',
      'extended-mining-tabs',
      'extended-mining-export',
      'extended-mining-chart',
      'extended-mining-chart-area',
      'extended-mining-info',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expectNoPlaceholderValues(document.body);
  });

  test('shows dev fund breakdown on dev fund tab', async () => {
    render(<ExtendedMining />);

    await waitFor(() => {
      expect(screen.getByTestId('extended-mining-tabs')).toBeInTheDocument();
    });

    userEvent.click(screen.getByTestId('extended-mining-tab-4'));

    await waitFor(() => {
      expect(screen.getByTestId('extended-mining-devfund')).toBeInTheDocument();
    });

    expect(screen.getByTestId('extended-mining-devfund-title')).toHaveTextContent('Dev Fund Recipients');
    expect(screen.getByTestId('extended-mining-devfund-name-ECC')).toHaveTextContent('ECC');
    expect(screen.getByTestId('extended-mining-devfund-name-Major Grants')).toHaveTextContent('Major Grants');
    expect(screen.getByTestId('extended-mining-devfund-name-Zcash Foundation')).toHaveTextContent('Zcash Foundation');
  });
});
