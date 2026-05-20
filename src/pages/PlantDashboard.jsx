import React, { useEffect, useState, useRef, useCallback } from 'react';
import { db } from '../lib/firebase';
import {
  doc,
  onSnapshot,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
} from 'firebase/firestore';
import './PlantDashboard.css';

// ── Helpers ───────────────────────────────────────────────────
const formatTime = (ts) => {
  if (!ts) return 'Never';
  let date;
  if (ts?.toDate) date = ts.toDate();
  else if (typeof ts === 'number') date = new Date(ts * 1000);
  else date = new Date(ts);
  return date.toLocaleString('en-AU', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
};

const timeAgo = (ts) => {
  if (!ts) return 'Never';
  let date;
  if (ts?.toDate) date = ts.toDate();
  else if (typeof ts === 'number') date = new Date(ts * 1000);
  else date = new Date(ts);

  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60)  return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

const moistureColor = (pct) => {
  if (pct < 20) return '#ef4444';  // red — very dry
  if (pct < 40) return '#f97316';  // orange — dry
  if (pct < 60) return '#eab308';  // yellow — moderate
  return '#22c55e';                 // green — good
};

const moistureLabel = (pct) => {
  if (pct < 20) return 'Critically Dry';
  if (pct < 40) return 'Dry';
  if (pct < 60) return 'Moderate';
  if (pct < 80) return 'Moist';
  return 'Well Watered';
};

const tempColor = (t) => {
  if (t < 10)  return '#60a5fa';   // cold — blue
  if (t < 20)  return '#34d399';   // cool — green
  if (t < 30)  return '#fbbf24';   // warm — amber
  return '#f87171';                 // hot — red
};

// ── Circular Progress SVG ─────────────────────────────────────
const CircularProgress = ({ value, max = 100, size = 140, stroke = 10, color, children }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value, 0), max) / max;
  const offset = circ * (1 - pct);

  return (
    <div className="circular-progress-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="circular-progress-content">{children}</div>
    </div>
  );
};

// ── Mini Sparkline ────────────────────────────────────────────
const Sparkline = ({ data, color = '#22c55e', height = 40, width = 160 }) => {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} className="sparkline">
      <polyline
        points={pts} fill="none"
        stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
};

// ── History Row ───────────────────────────────────────────────
const HistoryRow = ({ item, index }) => (
  <div className={`history-row ${index % 2 === 0 ? 'history-row-even' : ''}`}>
    <div className="history-time">
      <span className="history-time-main">{formatTime(item.updatedAt)}</span>
      <span className="history-time-ago">{timeAgo(item.updatedAt)}</span>
    </div>
    <div className="history-badges">
      <span className="badge badge-moisture" style={{ background: `${moistureColor(item.soilMoisture)}22`, color: moistureColor(item.soilMoisture), borderColor: moistureColor(item.soilMoisture) }}>
        💧 {item.soilMoisture}%
      </span>
      <span className="badge badge-temp" style={{ background: `${tempColor(item.temperature)}22`, color: tempColor(item.temperature), borderColor: tempColor(item.temperature) }}>
        🌡️ {item.temperature}°C
      </span>
      <span className="badge badge-humidity">
        🌫️ {item.humidity}%
      </span>
      {item.pumpStatus && (
        <span className="badge badge-pump-on">💦 Pump ON</span>
      )}
    </div>
  </div>
);

// ── Main Dashboard ────────────────────────────────────────────
const PlantDashboard = () => {
  const [sensorData, setSensorData] = useState(null);
  const [history, setHistory] = useState([]);
  const [moistureHistory, setMoistureHistory] = useState([]);
  const [tempHistory, setTempHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [alertDismissed, setAlertDismissed] = useState(false);
  const animatedRef = useRef(false);

  // Tick every second for live "time ago" updates
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Live listener on plant_data/latest
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'plant_data', 'latest'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSensorData(d);
          setMoistureHistory(prev => [...prev.slice(-19), d.soilMoisture ?? 0]);
          setTempHistory(prev => [...prev.slice(-19), d.temperature ?? 0]);
        } else {
          // Demo / no hardware — use mock data
          const mock = {
            soilMoisture: 35,
            temperature: 24.5,
            humidity: 62,
            pumpStatus: false,
            lastWatered: Math.floor(Date.now() / 1000) - 3600,
            updatedAt: new Date(),
          };
          setSensorData(mock);
          setMoistureHistory([40, 38, 35, 33, 31, 35, 36, 35]);
          setTempHistory([23, 23.5, 24, 24.5, 25, 24.8, 24.5, 24.5]);
        }
        setLoading(false);
      },
      (err) => {
        setError('Could not connect to Firebase. Check your config.');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Fetch watering history (last 20 events)
  const fetchHistory = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'plant_data', 'latest', 'history'),
        orderBy('updatedAt', 'desc'),
        limit(20)
      );
      const snap = await getDocs(q);
      setHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch {
      // silently ignore — history is optional
    }
  }, []);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  if (loading) {
    return (
      <div className="plant-loading">
        <div className="plant-loading-spinner" />
        <p>Connecting to sensors…</p>
      </div>
    );
  }

  const data = sensorData || {};
  const moisture = data.soilMoisture ?? 0;
  const temp     = data.temperature ?? 0;
  const hum      = data.humidity ?? 0;
  const pump     = data.pumpStatus ?? false;

  const isCriticallyDry = moisture < 20;

  return (
    <div className="plant-dashboard">
      {/* ── Header ── */}
      <div className="plant-header">
        <div className="plant-header-left">
          <span className="plant-icon-big">🌿</span>
          <div>
            <h1 className="plant-title">Smart Plant Dashboard</h1>
            <p className="plant-subtitle">Real-time monitoring · Auto-watering system</p>
          </div>
        </div>
        <div className="plant-header-right">
          <div className={`status-badge ${pump ? 'status-badge-active' : 'status-badge-idle'}`}>
            <span className={`status-dot ${pump ? 'status-dot-active' : ''}`} />
            {pump ? 'Pump Running' : 'System Idle'}
          </div>
          <div className="last-updated">
            Updated {timeAgo(data.updatedAt)}
          </div>
        </div>
      </div>

      {/* ── Critical Alert ── */}
      {isCriticallyDry && !alertDismissed && (
        <div className="plant-alert plant-alert-critical">
          <span className="plant-alert-icon">⚠️</span>
          <div>
            <strong>Critically Dry Soil!</strong>
            <p>Soil moisture is at {moisture}% — your plant needs water urgently.</p>
          </div>
          <button className="plant-alert-close" onClick={() => setAlertDismissed(true)}>✕</button>
        </div>
      )}

      {error && (
        <div className="plant-alert plant-alert-error">
          <span>🔴</span>
          <div>
            <strong>Connection Error</strong>
            <p>{error} — Showing demo data.</p>
          </div>
        </div>
      )}

      {/* ── Stat Cards Grid ── */}
      <div className="plant-cards-grid">

        {/* Soil Moisture */}
        <div className="plant-card plant-card-moisture">
          <div className="plant-card-top">
            <div>
              <h3 className="plant-card-title">Soil Moisture</h3>
              <p className="plant-card-label" style={{ color: moistureColor(moisture) }}>
                {moistureLabel(moisture)}
              </p>
            </div>
            <span className="plant-card-emoji">💧</span>
          </div>
          <div className="plant-card-center">
            <CircularProgress value={moisture} color={moistureColor(moisture)}>
              <div className="plant-card-value" style={{ color: moistureColor(moisture) }}>
                {moisture}
                <span className="plant-card-unit">%</span>
              </div>
            </CircularProgress>
          </div>
          <div className="plant-card-sparkline-wrap">
            <span className="plant-sparkline-label">Last 20 readings</span>
            <Sparkline data={moistureHistory} color={moistureColor(moisture)} />
          </div>
        </div>

        {/* Temperature */}
        <div className="plant-card plant-card-temp">
          <div className="plant-card-top">
            <div>
              <h3 className="plant-card-title">Temperature</h3>
              <p className="plant-card-label" style={{ color: tempColor(temp) }}>
                {temp < 15 ? 'Cool' : temp < 25 ? 'Ideal Range' : temp < 32 ? 'Warm' : 'Too Hot'}
              </p>
            </div>
            <span className="plant-card-emoji">🌡️</span>
          </div>
          <div className="plant-card-center">
            <CircularProgress value={temp} max={50} color={tempColor(temp)}>
              <div className="plant-card-value" style={{ color: tempColor(temp) }}>
                {typeof temp === 'number' ? temp.toFixed(1) : '—'}
                <span className="plant-card-unit">°C</span>
              </div>
            </CircularProgress>
          </div>
          <div className="plant-card-sparkline-wrap">
            <span className="plant-sparkline-label">Temperature trend</span>
            <Sparkline data={tempHistory} color={tempColor(temp)} />
          </div>
        </div>

        {/* Humidity */}
        <div className="plant-card plant-card-humidity">
          <div className="plant-card-top">
            <div>
              <h3 className="plant-card-title">Humidity</h3>
              <p className="plant-card-label">
                {hum < 30 ? 'Very Dry Air' : hum < 50 ? 'Comfortable' : hum < 70 ? 'Humid' : 'Very Humid'}
              </p>
            </div>
            <span className="plant-card-emoji">🌫️</span>
          </div>
          <div className="plant-card-center">
            <CircularProgress value={hum} color="#60a5fa">
              <div className="plant-card-value" style={{ color: '#60a5fa' }}>
                {typeof hum === 'number' ? hum.toFixed(0) : '—'}
                <span className="plant-card-unit">%</span>
              </div>
            </CircularProgress>
          </div>
          <div className="plant-hum-bar-wrap">
            <div className="plant-hum-bar">
              <div className="plant-hum-bar-fill" style={{ width: `${hum}%` }} />
            </div>
            <div className="plant-hum-range">
              <span>0%</span><span>Optimal: 40–70%</span><span>100%</span>
            </div>
          </div>
        </div>

        {/* Pump Status */}
        <div className={`plant-card plant-card-pump ${pump ? 'pump-active' : 'pump-idle'}`}>
          <div className="plant-card-top">
            <div>
              <h3 className="plant-card-title">Water Pump</h3>
              <p className={`plant-card-label ${pump ? 'label-on' : 'label-off'}`}>
                {pump ? '● Running' : '● Standby'}
              </p>
            </div>
            <span className="plant-card-emoji">💦</span>
          </div>
          <div className="pump-status-center">
            <div className={`pump-orb ${pump ? 'pump-orb-active' : ''}`}>
              <span className="pump-orb-icon">{pump ? '💧' : '🔵'}</span>
            </div>
            <p className={`pump-state-text ${pump ? 'pump-state-on' : 'pump-state-off'}`}>
              {pump ? 'ACTIVE' : 'IDLE'}
            </p>
          </div>
          <div className="pump-last-watered">
            <span className="lw-label">Last watered</span>
            <span className="lw-time">{formatTime(data.lastWatered)}</span>
            <span className="lw-ago">{timeAgo(data.lastWatered)}</span>
          </div>
        </div>
      </div>

      {/* ── Summary Stats Bar ── */}
      <div className="plant-stats-bar">
        <div className="stat-item">
          <span className="stat-icon">🌱</span>
          <div>
            <p className="stat-label">Plant Status</p>
            <p className="stat-value" style={{ color: moistureColor(moisture) }}>
              {isCriticallyDry ? 'Needs Water' : moisture < 40 ? 'Getting Dry' : 'Healthy'}
            </p>
          </div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-icon">📡</span>
          <div>
            <p className="stat-label">Last Reading</p>
            <p className="stat-value">{timeAgo(data.updatedAt)}</p>
          </div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-icon">⏰</span>
          <div>
            <p className="stat-label">Last Watered</p>
            <p className="stat-value">{timeAgo(data.lastWatered)}</p>
          </div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-icon">🔄</span>
          <div>
            <p className="stat-label">Auto Watering</p>
            <p className="stat-value" style={{ color: '#22c55e' }}>Enabled</p>
          </div>
        </div>
      </div>

      {/* ── Watering History ── */}
      <div className="plant-history-section">
        <div className="plant-history-header">
          <h2 className="plant-history-title">📋 Sensor History</h2>
          <button className="refresh-btn" onClick={fetchHistory}>↻ Refresh</button>
        </div>

        {history.length === 0 ? (
          <div className="history-empty">
            <span>🌱</span>
            <p>No history yet. Data will appear here as readings come in.</p>
            <p className="history-empty-sub">
              Run the Python bridge or upload data from Arduino to start.
            </p>
          </div>
        ) : (
          <div className="history-list">
            {history.map((item, i) => (
              <HistoryRow key={item.id || i} item={item} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* ── Setup Guide ── */}
      <div className="plant-setup-section">
        <h2 className="plant-setup-title">🔧 Hardware Setup Guide</h2>
        <div className="setup-grid">
          <div className="setup-card">
            <h3>📌 Arduino Wiring</h3>
            <ul>
              <li><code>A0</code> → Soil Moisture Sensor (signal)</li>
              <li><code>D2</code> → DHT11 (data)</li>
              <li><code>D7</code> → Relay IN</li>
              <li><code>D10/D11</code> → ESP8266 TX/RX</li>
              <li><code>5V / GND</code> → All sensors</li>
            </ul>
          </div>
          <div className="setup-card">
            <h3>⚙️ Configuration</h3>
            <ul>
              <li>Edit <code>smart_plant_watering.ino</code></li>
              <li>Set <code>WIFI_SSID</code> &amp; <code>WIFI_PASSWORD</code></li>
              <li>Set <code>FIREBASE_HOST</code> to your project ID</li>
              <li>Adjust <code>DRY_THRESHOLD</code> (default 500)</li>
            </ul>
          </div>
          <div className="setup-card">
            <h3>🐍 Python Bridge</h3>
            <ul>
              <li><code>pip install pyserial firebase-admin</code></li>
              <li>Place <code>serviceAccountKey.json</code> in the folder</li>
              <li>Run: <code>python plant_bridge.py --port COM3</code></li>
              <li>Or demo: <code>python plant_bridge.py --demo</code></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlantDashboard;
