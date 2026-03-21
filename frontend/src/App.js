import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import HomePage from './pages/HomePage';
import CompanyPage from './pages/CompanyPage';
import TrackedAssetsPanel from './components/TrackedAssetsPanel';

function App() {
  return (
    <Router>
      <div className="App">
        <nav style={{
          display: 'flex',
          gap: '1.5rem',
          padding: '0.75rem 2rem',
          backgroundColor: '#1a1a1a',
          borderBottom: '1px solid #333',
          fontFamily: 'Poppins, sans-serif',
          fontSize: '0.9rem',
        }}>
          <Link to="/" style={{ color: '#e5e5e5', textDecoration: 'none' }}>Home</Link>
          <Link to="/assets" style={{ color: '#e5e5e5', textDecoration: 'none' }}>Assets</Link>
        </nav>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/spotlight/:ticker" element={<CompanyPage />} />
          <Route path="/assets" element={<TrackedAssetsPanel />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
