import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./pages/Dashboard', () => () => <div>Dashboard Page</div>);
jest.mock('./pages/Explorer', () => () => <div>Explorer Page</div>);
jest.mock('./pages/Mining', () => () => <div>Mining Page</div>);
jest.mock('./pages/Shielded', () => () => <div>Shielded Page</div>);
jest.mock('./pages/CycleIndicators', () => () => <div>Cycle Page</div>);
jest.mock('./pages/MarketSignals', () => () => <div>Signals Page</div>);
jest.mock('./pages/Halving', () => () => <div>Halving Page</div>);
jest.mock('./pages/BlockDetails', () => () => <div>Block Details Page</div>);
jest.mock('./pages/ExtendedMining', () => () => <div>Extended Mining Page</div>);
jest.mock('./pages/DetailedNetwork', () => () => <div>Detailed Network Page</div>);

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

test('renders the app shell', () => {
  setMatchMedia();
  render(<App />);
  expect(screen.getAllByText('Zcash Insights')[0]).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
});
