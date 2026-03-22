import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function OHLCVMiniChart({ symbol, type }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`/api/ohlcv/${symbol}?limit=168`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [symbol]);

  if (loading) return <div style={cardStyle}>Loading {symbol}...</div>;
  if (!data || !data.candles || data.candles.length === 0) {
    return <div style={cardStyle}><span style={{color:'#666'}}>{symbol} — No data</span></div>;
  }

  const candles = data.candles;
  const firstClose = candles[0].c;
  const lastClose = candles[candles.length - 1].c;
  const pctChange = ((lastClose - firstClose) / firstClose * 100).toFixed(2);
  const isPositive = pctChange >= 0;

  // Build SVG path from close prices
  const closes = candles.map(c => c.c);
  const minC = Math.min(...closes);
  const maxC = Math.max(...closes);
  const range = maxC - minC || 1;
  const w = 260, h = 80;
  const points = closes.map((c, i) => {
    const x = (i / (closes.length - 1)) * w;
    const y = h - ((c - minC) / range) * h;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div style={cardStyle} onClick={() => navigate('/assets')} title="Click to manage assets">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{symbol}</span>
        <span style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>{type}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{lastClose.toFixed(2)}</span>
        <span style={{ fontSize: '0.85rem', color: isPositive ? '#4ade80' : '#f87171' }}>
          {isPositive ? '+' : ''}{pctChange}%
        </span>
      </div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: 'block' }}>
        <polyline
          points={points}
          fill="none"
          stroke={isPositive ? '#4ade80' : '#f87171'}
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#1f1f1f',
  border: '1px solid #2a2a2a',
  borderRadius: '8px',
  padding: '1rem',
  cursor: 'pointer',
  color: '#e5e5e5',
  fontFamily: 'Poppins, sans-serif',
  minWidth: '200px',
};

export default OHLCVMiniChart;
