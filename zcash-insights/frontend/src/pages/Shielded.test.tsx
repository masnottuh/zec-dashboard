import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Shielded from './Shielded';
import { shieldedApi } from '../services/api';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  shieldedApi: {
    getPools: jest.fn(),
    getPrivacyIndex: jest.fn(),
    getFlows: jest.fn(),
    getPoolChart: jest.fn(),
  },
}));

const mockedShieldedApi = shieldedApi as jest.Mocked<typeof shieldedApi>;

const setupMocks = () => {
  mockedShieldedApi.getPools.mockResolvedValue({
    data: {
      sprout: 100,
      sapling: 200,
      orchard: 300,
      total_shielded: 600,
      transparent_supply: 1200,
      shielded_percentage: 33.3,
    },
  } as any);

  mockedShieldedApi.getPrivacyIndex.mockResolvedValue({
    data: {
      privacy_adoption_index: 45.6,
      shielded_ratio: 0.4,
      shielded_value_ratio: 33.3,
      orchard_adoption_rate: 12.3,
    },
  } as any);

  mockedShieldedApi.getFlows.mockResolvedValue({
    data: {
      flows: {
        sprout: 5,
        sapling: 10,
        orchard: 15,
        net_total: 30,
      },
    },
  } as any);

  mockedShieldedApi.getPoolChart.mockResolvedValue({
    data: {
      labels: ['2025-01-01', '2025-01-02'],
      sprout: [90, 100],
      sapling: [180, 200],
      orchard: [270, 300],
    },
  } as any);
};

describe('Shielded', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders privacy index, metrics, charts, and details', async () => {
    render(<Shielded />);

    await waitFor(() => {
      expect(screen.getByTestId('shielded-privacy-index-score')).toHaveTextContent('45.6/100');
    });

    await waitFor(() => {
      expect(screen.getByTestId('shielded-stat-total-value')).toBeInTheDocument();
    });

    const ids = [
      'shielded-title',
      'shielded-subtitle',
      'shielded-privacy-index',
      'shielded-privacy-index-score',
      'shielded-privacy-index-supply',
      'shielded-privacy-index-bar',
      'shielded-metrics',
      'shielded-stat-total',
      'shielded-stat-sapling',
      'shielded-stat-orchard',
      'shielded-stat-flow',
      'shielded-charts',
      'shielded-chart-pools',
      'shielded-chart-distribution',
      'shielded-details',
      'shielded-detail-sprout',
      'shielded-detail-sapling',
      'shielded-detail-orchard',
      'shielded-privacy-note',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

  expect(screen.getByTestId('shielded-stat-total-value')).toHaveTextContent('600.00 ZEC');
    expect(screen.getByTestId('shielded-stat-total-subtitle')).toHaveTextContent('33.3% of supply');
    expect(screen.getByTestId('shielded-detail-orchard-value')).toHaveTextContent('300.00 ZEC');

    expectNoPlaceholderValues(document.body);
  });
});
