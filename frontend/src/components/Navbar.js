import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function Navbar() {
  const location = useLocation();

  const linkStyle = (path) => ({
    color: location.pathname === path ? '#ffffff' : '#a0a0a0',
    textDecoration: 'none',
    fontSize: '0.9rem',
    padding: '0.4rem 0.8rem',
    borderRadius: '4px',
    backgroundColor: location.pathname === path ? '#2a2a2a' : 'transparent',
    border: location.pathname === path ? '1px solid #444' : '1px solid transparent',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
  });

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.25rem',
      padding: '0.6rem 1.5rem',
      backgroundColor: '#1a1a1a',
      borderBottom: '1px solid #2a2a2a',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1100,
      height: '48px',
      boxSizing: 'border-box',
    }}>
      <span style={{ color: '#4f46e5', fontWeight: 700, fontSize: '1rem', marginRight: '1rem', fontFamily: 'Poppins, sans-serif' }}>
        InvestApp
      </span>
      <Link to="/" style={linkStyle('/')}>Home</Link>
      <Link to="/charts" style={linkStyle('/charts')}>Charts</Link>
      <Link to="/legacy" style={linkStyle('/legacy')}>Legacy</Link>
      <Link to="/assets" style={linkStyle('/assets')}>Assets</Link>
    </nav>
  );
}

export default Navbar;
