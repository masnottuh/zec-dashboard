import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme';

import Navigation from './components/layout/Navigation';
import Dashboard from './pages/Dashboard';
import Explorer from './pages/Explorer';
import Mining from './pages/Mining';
import Shielded from './pages/Shielded';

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
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
