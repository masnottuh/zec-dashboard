import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import MarketSignals from './MarketSignals';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api').default as { get: jest.Mock };

const mockSignals = {
  timestamp: '2025-01-02T00:00:00Z',
  mvrv: {
    market_cap: 550000000,
    realized_cap: 620000000,
    ratio: 0.89,
    signal: 'undervalued',
    interpretation: 'Market cap below realized cap',
  },
  nvt: {
    daily_tx_volume: 15000000,
    ratio: 36.7,
    signal: 'undervalued',
    interpretation: 'High network usage',
  },
  stock_to_flow: {
    circulating_supply: 15500000,
    annual_inflation: 394200,
    ratio: 39.3,
    deflection: -0.35,
    interpretation: 'Price slightly below model',
  },
  puell_multiple: {
    daily_mining_revenue: 38500,
    ma_365d_revenue: 52000,
    multiple: 0.74,
    signal: 'healthy',
    interpretation: 'Normal miner profitability',
  },
  reserve_risk: {
    hodl_bank: 125000000,
    risk: 0.00028,
    interpretation: 'Very low risk',
  },
  shielded_flow: {
    inflow_24h: 12500,
    outflow_24h: 8300,
    net_flow: 4200,
    signal: 'accumulation',
    interpretation: 'Net inflows to shielded pools',
  },
};

const mockComposite = {
  composite_score: 28.5,
  signal: 'buy',
  components: {
    mvrv: { score: 35, weight: 0.3 },
    puell: { score: 10, weight: 0.25 },
    s2f: { score: 12, weight: 0.2 },
    shielded_flow: { score: 25, weight: 0.25 },
  },
};

const mockFlow = {
  flow_history: [
    { timestamp: '2025-01-01T00:00:00Z', inflow_24h: 12000, outflow_24h: 8000 },
    { timestamp: '2025-01-02T00:00:00Z', inflow_24h: 12500, outflow_24h: 8300 },
  ],
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/signals/overview')) {
      return Promise.resolve({ data: mockSignals });
    }
    if (url.startsWith('/signals/composite')) {
      return Promise.resolve({ data: mockComposite });
    }
    if (url.startsWith('/signals/shielded-flow')) {
      return Promise.resolve({ data: mockFlow });
    }
    return Promise.resolve({ data: {} });
  });
};

describe('MarketSignals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders composite signal and key metrics', async () => {
    render(<MarketSignals />);

    await waitFor(() => {
      expect(screen.getByTestId('signals-composite-score')).toHaveTextContent('29');
    });

    const ids = [
      'signals-composite',
      'signals-mvrv',
      'signals-nvt',
      'signals-s2f',
      'signals-puell',
      'signals-shielded-flow',
      'signals-reserve-risk',
      'signals-guide',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expect(screen.getByTestId('signals-mvrv-value')).toHaveTextContent('0.89');
    expect(screen.getByTestId('signals-shielded-flow-net-value')).toHaveTextContent('4,200');
    expect(screen.getByTestId('signals-reserve-risk-value')).toHaveTextContent('2.80e-4');

    expectNoPlaceholderValues(document.body);
  });
});
