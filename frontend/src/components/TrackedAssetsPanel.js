import React, { useState, useEffect, useCallback } from 'react';

function TrackedAssetsPanel() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form state
  const [symbol, setSymbol] = useState('');
  const [type, setType] = useState('crypto');
  const [base, setBase] = useState('');
  const [quote, setQuote] = useState('USD');
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState(null);

  // Sync state
  const [syncing, setSyncing] = useState(false);
  const [syncResults, setSyncResults] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/assets');
      if (!res.ok) throw new Error(`Failed to load assets: ${res.status}`);
      const data = await res.json();
      setAssets(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleAddAsset = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, type, base, quote, is_default: isDefault }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || `Error ${res.status}`);
      }
      setSymbol('');
      setBase('');
      setQuote('USD');
      setIsDefault(false);
      fetchAssets();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncError(null);
    setSyncResults(null);
    try {
      const res = await fetch('/api/ohlcv/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error(`Sync failed: ${res.status}`);
      const data = await res.json();
      setSyncResults(data.results);
    } catch (err) {
      setSyncError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto', color: '#e5e5e5' }}>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Tracked Assets</h1>

      {/* Sync Button */}
      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={handleSync}
          disabled={syncing}
          style={{
            padding: '0.6rem 1.5rem',
            backgroundColor: syncing ? '#555' : '#4f46e5',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: syncing ? 'not-allowed' : 'pointer',
            fontSize: '1rem',
            fontFamily: 'Poppins, sans-serif',
          }}
        >
          {syncing ? 'Syncing...' : 'Sync OHLCV'}
        </button>
      </div>

      {syncError && (
        <div style={{ color: '#f87171', marginBottom: '1rem' }}>Sync error: {syncError}</div>
      )}

      {syncResults && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#1f1f1f',
          borderRadius: '8px',
        }}>
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Sync Results</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333' }}>
                <th style={thStyle}>Symbol</th>
                <th style={thStyle}>New Rows</th>
                <th style={thStyle}>Last Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {syncResults.map((r, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #2a2a2a' }}>
                  <td style={tdStyle}>{r.symbol}</td>
                  <td style={tdStyle}>{r.new_rows}</td>
                  <td style={tdStyle}>{r.last_timestamp || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Assets Table */}
      {loading && <p>Loading assets...</p>}
      {error && <p style={{ color: '#f87171' }}>Error: {error}</p>}

      {!loading && !error && (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '2rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #333' }}>
              <th style={thStyle}>Symbol</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Base</th>
              <th style={thStyle}>Quote</th>
              <th style={thStyle}>Default</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id} style={{ borderBottom: '1px solid #2a2a2a' }}>
                <td style={tdStyle}>{a.symbol}</td>
                <td style={tdStyle}>{a.type}</td>
                <td style={tdStyle}>{a.base}</td>
                <td style={tdStyle}>{a.quote}</td>
                <td style={tdStyle}>{a.is_default ? 'Yes' : 'No'}</td>
              </tr>
            ))}
            {assets.length === 0 && (
              <tr>
                <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', color: '#888' }}>
                  No assets tracked yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {/* Add Asset Form */}
      <div style={{
        padding: '1rem',
        backgroundColor: '#1f1f1f',
        borderRadius: '8px',
      }}>
        <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Add Asset</h3>
        {formError && <p style={{ color: '#f87171' }}>{formError}</p>}
        <form onSubmit={handleAddAsset} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
          <label style={labelStyle}>
            Symbol
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              required
              style={inputStyle}
              placeholder="e.g. ETH-USD"
            />
          </label>
          <label style={labelStyle}>
            Type
            <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
              <option value="crypto">crypto</option>
              <option value="index">index</option>
              <option value="metal">metal</option>
              <option value="stock">stock</option>
            </select>
          </label>
          <label style={labelStyle}>
            Base
            <input
              type="text"
              value={base}
              onChange={(e) => setBase(e.target.value)}
              required
              style={inputStyle}
              placeholder="e.g. ETH"
            />
          </label>
          <label style={labelStyle}>
            Quote
            <input
              type="text"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              required
              style={inputStyle}
              placeholder="USD"
            />
          </label>
          <label style={{ ...labelStyle, flexDirection: 'row', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            Default
          </label>
          <button
            type="submit"
            style={{
              padding: '0.5rem 1.2rem',
              backgroundColor: '#22c55e',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontFamily: 'Poppins, sans-serif',
            }}
          >
            Add
          </button>
        </form>
      </div>
    </div>
  );
}

const thStyle = {
  textAlign: 'left',
  padding: '0.5rem 0.75rem',
  fontSize: '0.85rem',
  color: '#aaa',
  fontFamily: 'Poppins, sans-serif',
};

const tdStyle = {
  padding: '0.5rem 0.75rem',
  fontSize: '0.9rem',
  fontFamily: 'Poppins, sans-serif',
};

const labelStyle = {
  display: 'flex',
  flexDirection: 'column',
  fontSize: '0.8rem',
  color: '#aaa',
  fontFamily: 'Poppins, sans-serif',
};

const inputStyle = {
  marginTop: '0.25rem',
  padding: '0.4rem 0.6rem',
  backgroundColor: '#2a2a2a',
  color: '#e5e5e5',
  border: '1px solid #444',
  borderRadius: '4px',
  fontSize: '0.9rem',
  fontFamily: 'Poppins, sans-serif',
};

export default TrackedAssetsPanel;
