import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import DetailedNetwork from './DetailedNetwork';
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
  transaction_rate: { per_second: 0.123, per_hour: 442, peak_24h: 0.5 },
  output_value: { total_zec: 1200, total_usd: 36000 },
  mempool: { tx_count: 50, size_bytes: 500000, total_fees_zec: 0.5 },
  utxo_notes: { utxo_count: 100000, sapling_notes: 200000, orchard_notes: 300000 },
  privacy: { fully_shielded_pct: 45.5, transparent_only_pct: 35.5, z_to_z_count: 123 },
};

const chartData = {
  labels: ['2025-01-01', '2025-01-02'],
  tx_per_second: [0.1, 0.2],
  peak_24h: [0.3, 0.4],
  output_value_zec: [1000, 1100],
  output_value_usd: [30000, 33000],
  tx_count: [40, 50],
  size_kb: [100, 110],
  utxo_count: [90000, 100000],
  sapling_notes: [190000, 200000],
  orchard_notes: [290000, 300000],
  fully_shielded_pct: [40, 45],
  transparent_only_pct: [30, 35],
  unique_senders: [500, 520],
  unique_receivers: [600, 620],
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/detailed-network/current')) {
      return Promise.resolve({ data: currentData });
    }
    if (url.startsWith('/detailed-network/')) {
      return Promise.resolve({ data: chartData });
    }
    return Promise.resolve({ data: chartData });
  });
};

describe('DetailedNetwork', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders summary cards and privacy distribution', async () => {
    render(<DetailedNetwork />);

    await waitFor(() => {
      expect(screen.getByTestId('detailed-network-card-txrate-value')).toHaveTextContent('0.123');
    });

    const ids = [
      'detailed-network-header',
      'detailed-network-title',
      'detailed-network-subtitle',
      'detailed-network-summary',
      'detailed-network-card-txrate',
      'detailed-network-card-output',
      'detailed-network-card-mempool',
      'detailed-network-card-utxo',
      'detailed-network-card-notes',
      'detailed-network-card-privacy',
      'detailed-network-privacy',
      'detailed-network-privacy-title',
      'detailed-network-privacy-chart',
      'detailed-network-controls',
      'detailed-network-chart',
      'detailed-network-chart-area',
      'detailed-network-info',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });
    expectNoPlaceholderValues(document.body);
  });
});
