import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ChartsPage from './pages/ChartsPage';
import LegacyPage from './pages/LegacyPage';
import CompanyPage from './pages/CompanyPage';
import TrackedAssetsPanel from './components/TrackedAssetsPanel';

function App() {
  return (
    <Router>
      <Navbar />
      <div style={{ paddingTop: '48px' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/charts" element={<ChartsPage />} />
          <Route path="/legacy" element={<LegacyPage />} />
          <Route path="/spotlight/:ticker" element={<CompanyPage />} />
          <Route path="/assets" element={<TrackedAssetsPanel />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
