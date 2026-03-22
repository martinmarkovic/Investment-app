import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import CompanyPage from './pages/CompanyPage';
import TrackedAssetsPanel from './components/TrackedAssetsPanel';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/spotlight/:ticker" element={<CompanyPage />} />
        <Route path="/assets" element={<TrackedAssetsPanel />} />
      </Routes>
    </Router>
  );
}

export default App;
