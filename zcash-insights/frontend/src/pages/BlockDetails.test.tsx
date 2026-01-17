import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BlockDetails from './BlockDetails';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api').default as { get: jest.Mock };

const mockChartData = {
  labels: ['2025-01-01', '2025-01-02'],
  blockchain_size_gb: [120, 121],
  avg_block_size_kb: [500, 510],
  avg_transactions_per_block: [20, 22],
  max_transactions_per_block: [50, 55],
  daily_transactions: [1000, 1100],
  median_confirmation_time_seconds: [120, 130],
  avg_confirmation_time_seconds: [140, 150],
};

const mockCurrent = {
  blockchain_size_gb: 120.5,
  blockchain_size_growth_24h_mb: 50.5,
  avg_block_size_bytes: 512000,
  avg_transactions_per_block: 22.5,
  total_transactions_all_time: 1000000,
  total_transactions_24h: 1200,
  median_confirmation_time_seconds: 135,
  avg_confirmation_time_seconds: 150,
  avg_block_interval_seconds: 75,
  timestamp: '2025-01-02T00:00:00Z',
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/block-details/current')) {
      return Promise.resolve({ data: mockCurrent });
    }
    if (url.startsWith('/block-details/blockchain-size')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/block-details/average-block-size')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/block-details/transactions-per-block')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/block-details/total-transactions')) {
      return Promise.resolve({ data: mockChartData });
    }
    if (url.startsWith('/block-details/confirmation-time')) {
      return Promise.resolve({ data: mockChartData });
    }
    return Promise.resolve({ data: mockChartData });
  });
};

describe('BlockDetails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders summary cards and controls with data', async () => {
    render(<BlockDetails />);

    await waitFor(() => {
      expect(screen.getByTestId('block-details-card-size-value')).toHaveTextContent('120.50 GB');
    });

    const requiredIds = [
      'block-details-header',
      'block-details-title',
      'block-details-subtitle',
      'block-details-summary',
      'block-details-card-size',
      'block-details-card-size-label',
      'block-details-card-size-value',
      'block-details-card-size-growth',
      'block-details-card-block-size',
      'block-details-card-block-size-value',
      'block-details-card-tx-per-block',
      'block-details-card-tx-per-block-value',
      'block-details-card-total-tx',
      'block-details-card-total-tx-value',
      'block-details-card-total-tx-today',
      'block-details-card-conf-time',
      'block-details-card-conf-time-value',
      'block-details-card-interval',
      'block-details-card-interval-value',
      'block-details-controls',
      'block-details-tabs',
      'block-details-range',
      'block-details-export',
      'block-details-export-json',
      'block-details-export-csv',
      'block-details-chart',
      'block-details-chart-area',
      'block-details-info',
    ];

    requiredIds.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expectNoPlaceholderValues(document.body);
  });

  test('switches tabs and keeps chart rendered', async () => {
    render(<BlockDetails />);

    await waitFor(() => {
      expect(screen.getByTestId('block-details-chart-area')).toBeInTheDocument();
    });

    for (let i = 0; i < 5; i += 1) {
      const tab = screen.getByTestId(`block-details-tab-${i}`);
      userEvent.click(tab);
      await waitFor(() => {
        expect(screen.getByTestId('block-details-chart-area')).toBeInTheDocument();
      });
    }
  });
});
