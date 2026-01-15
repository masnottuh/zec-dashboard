import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme';

import Navigation from './components/layout/Navigation';
import Dashboard from './pages/Dashboard';
import Explorer from './pages/Explorer';
import Mining from './pages/Mining';
import Shielded from './pages/Shielded';
import CycleIndicators from './pages/CycleIndicators';
import MarketSignals from './pages/MarketSignals';
import Halving from './pages/Halving';
import BlockDetails from './pages/BlockDetails';
import ExtendedMining from './pages/ExtendedMining';
import DetailedNetwork from './pages/DetailedNetwork';

// Placeholder pages for other routes
const Price = () => <Dashboard />; // Reuse Dashboard for now
const Network = () => <Dashboard />;

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navigation />
          <Box component="main" sx={{ flexGrow: 1 }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/price" element={<Price />} />
              <Route path="/network" element={<Network />} />
              <Route path="/shielded" element={<Shielded />} />
              <Route path="/mining" element={<Mining />} />
              <Route path="/explorer" element={<Explorer />} />
              <Route path="/explorer/block/:id" element={<Explorer />} />
              <Route path="/explorer/tx/:id" element={<Explorer />} />
              <Route path="/cycle" element={<CycleIndicators />} />
              <Route path="/signals" element={<MarketSignals />} />
              <Route path="/halving" element={<Halving />} />
              <Route path="/block-details" element={<BlockDetails />} />
              <Route path="/extended-mining" element={<ExtendedMining />} />
              <Route path="/detailed-network" element={<DetailedNetwork />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
