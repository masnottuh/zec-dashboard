import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Dashboard from './Dashboard';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  priceApi: {
    getCurrent: jest.fn(),
    getChart: jest.fn(),
  },
  networkApi: {
    getInfo: jest.fn(),
  },
  shieldedApi: {
    getPools: jest.fn(),
  },
  healthApi: {
    check: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api') as {
  priceApi: { getCurrent: jest.Mock; getChart: jest.Mock };
  networkApi: { getInfo: jest.Mock };
  shieldedApi: { getPools: jest.Mock };
  healthApi: { check: jest.Mock };
};

jest.mock('../components/charts/Charts', () => ({
  PriceChart: ({ labels, prices, title, loading }: any) => (
    <div data-testid="price-chart">
      <div>{title}</div>
      <div>{`labels:${labels.length}`}</div>
      <div>{`prices:${prices.length}`}</div>
      <div>{`loading:${Boolean(loading)}`}</div>
    </div>
  ),
  PoolDistributionChart: ({ sprout, sapling, orchard, transparent, title, loading }: any) => (
    <div data-testid="pool-chart">
      <div>{title}</div>
      <div>{`sprout:${sprout}`}</div>
      <div>{`sapling:${sapling}`}</div>
      <div>{`orchard:${orchard}`}</div>
      <div>{`transparent:${transparent}`}</div>
      <div>{`loading:${Boolean(loading)}`}</div>
    </div>
  ),
  HashRateChart: () => <div data-testid="hashrate-chart" />,
}));

const mockResponses = () => {
  mockedApi.healthApi.check.mockResolvedValue({ data: { zcash_node: 'connected' } } as any);
  mockedApi.priceApi.getCurrent.mockResolvedValue({
    data: {
      price_usd: 42.5,
      price_btc: 0.0012,
      price_change_24h: 3.4,
      market_cap_usd: 123_456_789,
      volume_24h_usd: 987_654,
    },
  } as any);
  mockedApi.networkApi.getInfo.mockResolvedValue({
    data: {
      block_height: 123_456,
      hash_rate: 1_000_000,
      hash_rate_formatted: '1.00 MSol/s',
      difficulty: 12_345,
      peer_count: 12,
    },
  } as any);
  mockedApi.shieldedApi.getPools.mockResolvedValue({
    data: {
      sprout: 10,
      sapling: 20,
      orchard: 30,
      total_shielded: 60,
      transparent_supply: 100,
      shielded_percentage: 37.5,
    },
  } as any);
  mockedApi.priceApi.getChart.mockResolvedValue({
    data: {
      labels: ['2025-01-01T00:00:00Z', '2025-01-02T00:00:00Z'],
      prices: [40.5, 42.5],
    },
  } as any);
};

const setMatchMedia = () => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
};

describe('Dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setMatchMedia();
    mockResponses();
  });

  test('renders header and node status', async () => {
    render(<Dashboard />);

    expect(screen.getByTestId('dashboard-header')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-title-row')).toBeInTheDocument();
    expect(screen.getByText('Zcash Insights')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-subtitle')).toHaveTextContent(
      'Real-time Zcash blockchain analytics and metrics'
    );
    await waitFor(() => {
      expect(screen.getByText('Node Connected')).toBeInTheDocument();
      expect(screen.getByTestId('dashboard-node-status')).toHaveTextContent('Node Connected');
    });
  });

  test('renders key metric cards with non-null data', async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('$42.50')).toBeInTheDocument();
    });

    expect(screen.getByTestId('dashboard-key-metrics')).toBeInTheDocument();

    expect(screen.getByTestId('metric-price')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-price')).toBeInTheDocument();
    expect(screen.getByText('ZEC Price')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-price-title')).toHaveTextContent('ZEC Price');
    expect(screen.getByTestId('statcard-price-value')).toHaveTextContent('$42.50');
    expect(screen.getByTestId('statcard-price-change')).toHaveTextContent('+3.40%');
    expect(screen.getByTestId('statcard-price-change-label')).toHaveTextContent('24h');

    expect(screen.getByTestId('metric-market-cap')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-market-cap')).toBeInTheDocument();
    expect(screen.getByText('$123.46M')).toBeInTheDocument();
    expect(screen.getByText('Market Cap')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-market-cap-title')).toHaveTextContent('Market Cap');
    expect(screen.getByTestId('statcard-market-cap-value')).toHaveTextContent('$123.46M');

    expect(screen.getByTestId('metric-block-height')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-block-height')).toBeInTheDocument();
    expect(screen.getByText('123,456')).toBeInTheDocument();
    expect(screen.getByText('Block Height')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-block-height-title')).toHaveTextContent('Block Height');
    expect(screen.getByTestId('statcard-block-height-value')).toHaveTextContent('123,456');

    expect(screen.getByTestId('metric-hash-rate')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-hash-rate')).toBeInTheDocument();
    expect(screen.getByText('1.00 MSol/s')).toBeInTheDocument();
    expect(screen.getByText('Hash Rate')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-hash-rate-title')).toHaveTextContent('Hash Rate');
    expect(screen.getByTestId('statcard-hash-rate-value')).toHaveTextContent('1.00 MSol/s');

    expect(screen.getByTestId('metric-shielded-supply')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-shielded-supply')).toBeInTheDocument();
    expect(screen.getByText('60.00 ZEC')).toBeInTheDocument();
    expect(screen.getByText('Shielded Supply')).toBeInTheDocument();
    expect(screen.getByText('37.5% of supply')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-shielded-supply-title')).toHaveTextContent('Shielded Supply');
    expect(screen.getByTestId('statcard-shielded-supply-value')).toHaveTextContent('60.00 ZEC');
    expect(screen.getByTestId('statcard-shielded-supply-subtitle')).toHaveTextContent('37.5% of supply');

    expectNoPlaceholderValues(document.body);

    expect(screen.getByTestId('metric-volume')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-volume')).toBeInTheDocument();
    expect(screen.getByText('$987.65K')).toBeInTheDocument();
    expect(screen.getByText('24h Volume')).toBeInTheDocument();
    expect(screen.getByTestId('statcard-volume-title')).toHaveTextContent('24h Volume');
    expect(screen.getByTestId('statcard-volume-value')).toHaveTextContent('$987.65K');
  });

  test('renders charts with populated data', async () => {
    render(<Dashboard />);

    expect(screen.getByTestId('dashboard-charts')).toBeInTheDocument();
    expect(screen.getByTestId('chart-price')).toBeInTheDocument();
    expect(screen.getByTestId('chart-pool-distribution')).toBeInTheDocument();

    const priceChart = await screen.findByTestId('price-chart');
    await waitFor(() => {
      expect(priceChart).toHaveTextContent('ZEC Price (30 Days)');
      expect(priceChart).toHaveTextContent('labels:2');
      expect(priceChart).toHaveTextContent('prices:2');
      expect(priceChart).toHaveTextContent('loading:false');
    });

    const poolChart = screen.getByTestId('pool-chart');
    await waitFor(() => {
      expect(poolChart).toHaveTextContent('Supply Distribution');
      expect(poolChart).toHaveTextContent('sprout:10');
      expect(poolChart).toHaveTextContent('sapling:20');
      expect(poolChart).toHaveTextContent('orchard:30');
      expect(poolChart).toHaveTextContent('transparent:100');
      expect(poolChart).toHaveTextContent('loading:false');
    });
  });

  test('renders privacy note section', async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Privacy Note:')).toBeInTheDocument();
    });

    expect(screen.getByTestId('dashboard-privacy')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-privacy-alert')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-privacy-text')).toBeInTheDocument();

    expect(
      screen.getByText(/Zcash uses zk-SNARKs to encrypt shielded transaction data/i)
    ).toBeInTheDocument();
  });
});
