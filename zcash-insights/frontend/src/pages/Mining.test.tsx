import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Mining from './Mining';
import { miningApi, priceApi } from '../services/api';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  miningApi: {
    getInfo: jest.fn(),
    getChart: jest.fn(),
    getBlockTimes: jest.fn(),
    getProfitability: jest.fn(),
  },
  priceApi: {
    getCurrent: jest.fn(),
  },
}));

const mockedMiningApi = miningApi as jest.Mocked<typeof miningApi>;
const mockedPriceApi = priceApi as jest.Mocked<typeof priceApi>;

const setupMocks = () => {
  mockedMiningApi.getInfo.mockResolvedValue({
    data: {
      hash_rate: 1000000,
      hash_rate_formatted: '1.00 MSol/s',
      difficulty: 123456,
      block_reward: 3.125,
      blocks_per_day: 1152,
    },
  } as any);

  mockedMiningApi.getChart.mockResolvedValue({
    data: {
      labels: ['2025-01-01', '2025-01-02'],
      hash_rates: [1000, 1100],
    },
  } as any);

  mockedMiningApi.getBlockTimes.mockResolvedValue({
    data: {
      sample_size: 100,
      average_time: 72.5,
      median_time: 73.1,
      min_time: 50,
      max_time: 110,
      blocks_faster_than_target: 60,
      blocks_slower_than_target: 40,
    },
  } as any);

  mockedMiningApi.getProfitability.mockResolvedValue({
    data: {
      daily_zec: 0.123456,
      daily_usd: 4.5,
      monthly_zec: 3.7,
      monthly_usd: 135.5,
      yearly_zec: 44.2,
      yearly_usd: 1620.0,
      zec_price_usd: 36.5,
      network_hash_rate: 1000000,
    },
  } as any);

  mockedPriceApi.getCurrent.mockResolvedValue({ data: {} } as any);
};

describe('Mining', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders mining stats and block time analysis', async () => {
    render(<Mining />);

    await waitFor(() => {
      expect(screen.getByTestId('mining-stat-hashrate-value')).toHaveTextContent('1.00 MSol/s');
    });

    const ids = [
      'mining-title',
      'mining-subtitle',
      'mining-metrics',
      'mining-stat-hashrate',
      'mining-stat-difficulty',
      'mining-stat-reward',
      'mining-stat-blocktime',
      'mining-hashrate-chart',
      'mining-blocktime-card',
      'mining-blocktime-sample',
      'mining-blocktime-average',
      'mining-blocktime-median',
      'mining-blocktime-minmax',
      'mining-blocktime-faster',
      'mining-blocktime-slower',
      'mining-calculator',
      'mining-hashrate-input',
      'mining-calc-button',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expectNoPlaceholderValues(document.body);
  });

  test('calculates profitability and shows results', async () => {
    render(<Mining />);

    await waitFor(() => {
      expect(screen.getByTestId('mining-calc-button')).toBeInTheDocument();
    });

    userEvent.click(screen.getByTestId('mining-calc-button'));

    await waitFor(() => {
      expect(screen.getByTestId('mining-profitability')).toBeInTheDocument();
    });

    expect(screen.getByTestId('mining-profitability-daily-value')).toHaveTextContent('0.123456 ZEC');
    expect(screen.getByTestId('mining-profitability-monthly-value')).toHaveTextContent('3.7000 ZEC');
    expect(screen.getByTestId('mining-profitability-yearly-value')).toHaveTextContent('44.20 ZEC');
    expect(screen.getByTestId('mining-profitability-price-value')).toHaveTextContent('$36.50');

    expectNoPlaceholderValues(document.body);
  });
});
