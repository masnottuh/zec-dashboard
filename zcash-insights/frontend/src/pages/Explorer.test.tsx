import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Explorer from './Explorer';
import { explorerApi } from '../services/api';
import { expectNoPlaceholderValues } from '../testUtils/expectNoPlaceholderValues';

jest.mock('../services/api', () => ({
  __esModule: true,
  explorerApi: {
    getRecentBlocks: jest.fn(),
    getMempoolTransactions: jest.fn(),
    search: jest.fn(),
  },
}));

const mockedExplorerApi = explorerApi as jest.Mocked<typeof explorerApi>;

const setupMocks = () => {
  mockedExplorerApi.getRecentBlocks.mockResolvedValue({
    data: [
      {
        height: 123456,
        hash: '000000000000000000000000000000000000000000000000000000000000abcd',
        timestamp: '2025-01-02T00:00:00Z',
        tx_count: 12,
        size: 1024,
      },
    ],
  } as any);

  mockedExplorerApi.getMempoolTransactions.mockResolvedValue({
    data: [
      {
        txid: 'abcd1234efgh5678ijkl9012mnop3456qrst7890uvwx1234yzab5678cdef9012',
        tx_type: 'shielded',
      },
    ],
  } as any);
};

describe('Explorer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (navigator as any).clipboard = { writeText: jest.fn() };
    setupMocks();
  });

  test('renders search, blocks, and mempool tables', async () => {
    render(
      <MemoryRouter>
        <Explorer />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('explorer-block-row-123456')).toBeInTheDocument();
    });

    const ids = [
      'explorer-title',
      'explorer-search',
      'explorer-blocks-table',
      'explorer-mempool-table',
      'explorer-privacy-note',
    ];

    ids.forEach((id) => {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    });

    expect(screen.getByTestId('explorer-block-height-123456')).toHaveTextContent('123,456');
    expect(screen.getByTestId('explorer-tx-type-abcd1234efgh5678ijkl9012mnop3456qrst7890uvwx1234yzab5678cdef9012')).toHaveTextContent('shielded');

    expectNoPlaceholderValues(document.body);
  });
});
