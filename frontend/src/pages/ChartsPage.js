import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createChart, CandlestickSeries, HistogramSeries, LineSeries, AreaSeries, BarSeries } from 'lightweight-charts';

const LIMIT_MAP = {
  '1D': 24,
  '7D': 168,
  '30D': 720,
  'Max': 5000,
};

const CHART_TYPES = ['Candlestick', 'Line', 'Area', 'Bar'];

function ChartsPage() {
  const [assets, setAssets] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [chartType, setChartType] = useState('Candlestick');
  const [timeRange, setTimeRange] = useState('7D');
  const [candles, setCandles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [assetInfo, setAssetInfo] = useState(null);

  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);

  // Load assets on mount
  useEffect(() => {
    fetch('/api/assets')
      .then(r => r.json())
      .then(data => {
        setAssets(data);
        // Auto-select first default asset
        const def = data.find(a => a.is_default) || data[0];
        if (def) setSelectedSymbol(def.symbol);
      })
      .catch(() => {});
  }, []);

  // Fetch candles when symbol or time range changes
  useEffect(() => {
    if (!selectedSymbol) return;
    const limit = LIMIT_MAP[timeRange] || 168;
    setLoading(true);
    setError(null);
    fetch(`/api/ohlcv/${encodeURIComponent(selectedSymbol)}?limit=${limit}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(data => {
        setCandles(data.candles || []);
        setAssetInfo({ symbol: data.symbol, type: data.type });
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [selectedSymbol, timeRange]);

  // Create/update chart when candles change
  useEffect(() => {
    if (!chartContainerRef.current) return;
    if (candles.length === 0) return;

    // Remove old chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      seriesRef.current = null;
      volumeSeriesRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 480,
      layout: {
        background: { type: 'solid', color: '#1a1a1a' },
        textColor: '#e5e5e5',
        fontFamily: 'Poppins, sans-serif',
      },
      grid: {
        vertLines: { color: '#2a2a2a' },
        horzLines: { color: '#2a2a2a' },
      },
      crosshair: { mode: 1 },
      rightPriceScale: { borderColor: '#2a2a2a' },
      timeScale: {
        borderColor: '#2a2a2a',
        timeVisible: true,
        secondsVisible: false,
      },
    });
    chartRef.current = chart;

    // Convert candle timestamps to unix seconds
    const toUnix = (iso) => Math.floor(new Date(iso).getTime() / 1000);

    if (chartType === 'Candlestick') {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: '#26a69a',
        downColor: '#ef5350',
        borderVisible: false,
        wickUpColor: '#26a69a',
        wickDownColor: '#ef5350',
      });
      series.setData(candles.map(c => ({
        time: toUnix(c.t),
        open: c.o, high: c.h, low: c.l, close: c.c,
      })));
      seriesRef.current = series;

      // Volume histogram pane
      const volSeries = chart.addSeries(HistogramSeries, {
        color: '#364156',
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
        scaleMargins: { top: 0.8, bottom: 0 },
      });
      volSeries.setData(candles.map(c => ({
        time: toUnix(c.t),
        value: c.v,
        color: c.c >= c.o ? 'rgba(38,166,154,0.4)' : 'rgba(239,83,80,0.4)',
      })));
      volumeSeriesRef.current = volSeries;

    } else if (chartType === 'Line') {
      const series = chart.addSeries(LineSeries, {
        color: '#4f46e5',
        lineWidth: 2,
      });
      series.setData(candles.map(c => ({ time: toUnix(c.t), value: c.c })));
      seriesRef.current = series;

    } else if (chartType === 'Area') {
      const series = chart.addSeries(AreaSeries, {
        lineColor: '#4f46e5',
        topColor: 'rgba(79,70,229,0.4)',
        bottomColor: 'rgba(79,70,229,0.0)',
        lineWidth: 2,
      });
      series.setData(candles.map(c => ({ time: toUnix(c.t), value: c.c })));
      seriesRef.current = series;

    } else if (chartType === 'Bar') {
      const series = chart.addSeries(BarSeries, {
        upColor: '#26a69a',
        downColor: '#ef5350',
      });
      series.setData(candles.map(c => ({
        time: toUnix(c.t),
        open: c.o, high: c.h, low: c.l, close: c.c,
      })));
      seriesRef.current = series;
    }

    chart.timeScale().fitContent();

    // Handle resize
    const handleResize = () => {
      if (chartRef.current && chartContainerRef.current) {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [candles, chartType]);

  const currentAsset = assets.find(a => a.symbol === selectedSymbol);

  return (
    <div style={{
      minHeight: 'calc(100vh - 48px)',
      backgroundColor: '#121212',
      color: '#e5e5e5',
      fontFamily: 'Poppins, sans-serif',
      padding: '1.5rem',
    }}>
      {/* Controls bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1.25rem',
      }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>Charts</h2>

        {/* Asset selector */}
        <select
          value={selectedSymbol}
          onChange={e => setSelectedSymbol(e.target.value)}
          style={selectStyle}
        >
          <option value="">Select asset…</option>
          {assets.map(a => (
            <option key={a.id} value={a.symbol}>
              {a.symbol} ({a.type})
            </option>
          ))}
        </select>

        {/* Chart type */}
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          {CHART_TYPES.map(ct => (
            <button
              key={ct}
              onClick={() => setChartType(ct)}
              style={btnStyle(ct === chartType)}
            >
              {ct}
            </button>
          ))}
        </div>

        {/* Time range */}
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          {Object.keys(LIMIT_MAP).map(r => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              style={btnStyle(r === timeRange)}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Asset type badge */}
        {currentAsset && (
          <span style={{
            fontSize: '0.75rem',
            color: '#888',
            padding: '0.2rem 0.6rem',
            border: '1px solid #333',
            borderRadius: '12px',
            textTransform: 'uppercase',
          }}>
            {currentAsset.type} · {currentAsset.base}/{currentAsset.quote}
          </span>
        )}
      </div>

      {/* Chart container */}
      <div style={{
        backgroundColor: '#1a1a1a',
        borderRadius: '8px',
        border: '1px solid #2a2a2a',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {loading && (
          <div style={overlayStyle}>Loading {selectedSymbol}…</div>
        )}
        {error && (
          <div style={{ ...overlayStyle, color: '#f87171' }}>
            Error: {error}
          </div>
        )}
        {!selectedSymbol && !loading && (
          <div style={overlayStyle}>Select an asset to view its chart</div>
        )}
        {candles.length === 0 && !loading && selectedSymbol && !error && (
          <div style={overlayStyle}>
            No OHLCV data for {selectedSymbol}. Run a sync first from the Assets page.
          </div>
        )}
        <div ref={chartContainerRef} style={{ width: '100%' }} />
      </div>

      {/* Stats row */}
      {candles.length > 0 && !loading && (
        <div style={{
          display: 'flex',
          gap: '1.5rem',
          marginTop: '1rem',
          fontSize: '0.85rem',
          color: '#888',
        }}>
          <span>Candles: <strong style={{ color: '#e5e5e5' }}>{candles.length}</strong></span>
          <span>From: <strong style={{ color: '#e5e5e5' }}>{candles[0]?.t?.slice(0, 16).replace('T', ' ')}</strong></span>
          <span>To: <strong style={{ color: '#e5e5e5' }}>{candles[candles.length - 1]?.t?.slice(0, 16).replace('T', ' ')}</strong></span>
          {(() => {
            const first = candles[0]?.c;
            const last = candles[candles.length - 1]?.c;
            const pct = first ? ((last - first) / first * 100).toFixed(2) : null;
            const isPos = pct >= 0;
            return pct !== null ? (
              <span>Change: <strong style={{ color: isPos ? '#26a69a' : '#ef5350' }}>{isPos ? '+' : ''}{pct}%</strong></span>
            ) : null;
          })()}
        </div>
      )}
    </div>
  );
}

const selectStyle = {
  height: '34px',
  padding: '0 10px',
  backgroundColor: '#2a2a2a',
  color: '#e5e5e5',
  border: '1px solid #444',
  borderRadius: '4px',
  fontSize: '0.9rem',
  fontFamily: 'Poppins, sans-serif',
  minWidth: '180px',
};

const btnStyle = (active) => ({
  height: '34px',
  padding: '0 12px',
  backgroundColor: active ? '#4f46e5' : '#2a2a2a',
  color: active ? '#fff' : '#a0a0a0',
  border: `1px solid ${active ? '#4f46e5' : '#444'}`,
  borderRadius: '4px',
  fontSize: '0.85rem',
  fontFamily: 'Poppins, sans-serif',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
});

const overlayStyle = {
  position: 'absolute',
  top: 0, left: 0, right: 0, bottom: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#666',
  fontSize: '0.9rem',
  zIndex: 10,
  minHeight: '200px',
};

export default ChartsPage;
