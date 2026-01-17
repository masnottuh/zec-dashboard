import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CycleIndicators from './CycleIndicators';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api').default as { get: jest.Mock };

const mockIndicators = {
  timestamp: '2025-01-02T00:00:00Z',
  price_usd: 35.5,
  two_year_ma_multiplier: {
    ma_730d: 45.2,
    ma_730d_x5: 226,
    multiplier: 0.79,
    signal: 'buy',
  },
  pi_cycle_top: {
    ma_111d: 33.5,
    ma_350d: 42.1,
    ma_350d_x2: 84.2,
    signal: 'neutral',
    description: '⚪ No significant signals',
  },
  ma_200_week_heatmap: {
    ma_200w: 55.3,
    monthly_change_pct: -2.5,
    heatmap_value: 0.3,
    color: '#1565c0',
  },
  privacy_cycle: {
    shielded_tx_ma_30d: 1250,
    shielded_tx_ma_90d: 1180,
    ratio: 1.06,
    signal: 'increasing',
  },
  profitable_days: {
    percentage: 78.5,
    description: '78.5% of days ZEC was below current price',
  },
  mvrv: {
    market_cap: 550000000,
    realized_cap: 620000000,
    ratio: 0.89,
    z_score: -0.45,
    signal: 'undervalued',
  },
};

const mockTwoYearData = {
  data: [
    { timestamp: '2024-12-31T00:00:00Z', price: 35, ma_730d: 44, ma_730d_x5: 220 },
    { timestamp: '2025-01-01T00:00:00Z', price: 36, ma_730d: 45, ma_730d_x5: 225 },
  ],
};

const mockPiCycleData = {
  data: [
    { timestamp: '2024-12-31T00:00:00Z', price: 35, ma_111d: 32, ma_350d: 40, ma_350d_x2: 80 },
    { timestamp: '2025-01-01T00:00:00Z', price: 36, ma_111d: 33, ma_350d: 41, ma_350d_x2: 82 },
  ],
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/cycle/indicators')) {
      return Promise.resolve({ data: mockIndicators });
    }
    if (url.startsWith('/cycle/two-year-ma')) {
      return Promise.resolve({ data: mockTwoYearData });
    }
    if (url.startsWith('/cycle/pi-cycle')) {
      return Promise.resolve({ data: mockPiCycleData });
    }
    return Promise.resolve({ data: {} });
  });
};

describe('CycleIndicators', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders summary cards and chart tabs with data', async () => {
    render(<CycleIndicators />);

    await waitFor(() => {
      expect(screen.getByTestId('cycle-card-2yma-value')).toHaveTextContent('0.79x');
    });

    expect(screen.getByTestId('cycle-card-pi-value')).toHaveTextContent('NEUTRAL');
    expect(screen.getByTestId('cycle-profitable-percentage')).toHaveTextContent('78.5%');

    const tabOne = screen.getByTestId('cycle-tab-1');
    userEvent.click(tabOne);

    await waitFor(() => {
      expect(screen.getByTestId('cycle-tab-1-chart')).toBeInTheDocument();
    });

    const tabTwo = screen.getByTestId('cycle-tab-2');
    userEvent.click(tabTwo);

    await waitFor(() => {
      expect(screen.getByTestId('cycle-tab-2-metrics')).toBeInTheDocument();
    });

    expect(screen.getByTestId('cycle-tab-2-ma')).toHaveTextContent('200-Week MA');

    expectNoPlaceholderValues(document.body);
  });
});
