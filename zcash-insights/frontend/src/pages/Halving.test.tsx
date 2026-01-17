import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Halving from './Halving';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.requireMock('../services/api').default as { get: jest.Mock };

const mockCountdown = {
  current_block: 2150000,
  next_halving: {
    halving_number: 3,
    block: 2520000,
    blocks_remaining: 370000,
    estimated_date: '2028-11-15T00:00:00Z',
    days_remaining: 1200,
    hours_remaining: 28800,
    progress_percentage: 56.2,
  },
  reward_change: {
    current_reward: 3.125,
    post_halving_reward: 1.5625,
    reduction_percentage: 50,
  },
  issuance_impact: {
    current_daily_issuance: 3600,
    post_halving_daily_issuance: 1800,
    current_annual_inflation_pct: 8.5,
    post_halving_annual_inflation_pct: 4.25,
  },
  current_price_usd: 35.5,
};

const mockHistory = {
  history: [
    {
      halving_number: 1,
      block: 840000,
      date: '2020-11-18T00:00:00Z',
      pre_halving_reward: 12.5,
      post_halving_reward: 6.25,
      price_at_halving_usd: 62.5,
      status: 'completed',
    },
  ],
};

const mockSchedule = {
  emission_schedule: [
    {
      era: 1,
      block_range: '0 - 839,999',
      approximate_dates: '2016 - 2020',
      block_reward: 12.5,
      era_emission: 10500000,
      cumulative_supply: 10500000,
      percent_of_max: 50,
    },
    {
      era: 2,
      block_range: '840,000 - 1,679,999',
      approximate_dates: '2020 - 2024',
      block_reward: 6.25,
      era_emission: 5250000,
      cumulative_supply: 15750000,
      percent_of_max: 75,
    },
  ],
};

const setupMocks = () => {
  mockedApi.get.mockImplementation((url: string) => {
    if (url.startsWith('/halving/countdown')) {
      return Promise.resolve({ data: mockCountdown });
    }
    if (url.startsWith('/halving/history')) {
      return Promise.resolve({ data: mockHistory });
    }
    if (url.startsWith('/halving/supply-schedule')) {
      return Promise.resolve({ data: mockSchedule });
    }
    return Promise.resolve({ data: {} });
  });
};

describe('Halving', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  test('renders countdown, stats, history, and supply sections', async () => {
    render(<Halving />);

    await waitFor(() => {
      expect(screen.getByTestId('halving-stat-blocks-value')).toHaveTextContent('370,000');
    });

    const ids = [
      'halving-page',
      'halving-title',
      'halving-countdown',
      'halving-progress',
      'halving-stats',
      'halving-inflation',
      'halving-history',
      'halving-supply',
      'halving-info',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expect(screen.getByTestId('halving-progress-value')).toHaveTextContent('56.2%');
    expect(screen.getByTestId('halving-stat-reward-value')).toHaveTextContent('3.125 → 1.5625');
    expect(screen.getByTestId('halving-history-row-1')).toBeInTheDocument();
    expect(screen.getByTestId('halving-era-row-1')).toBeInTheDocument();

    expectNoPlaceholderValues(document.body);
  });
});
