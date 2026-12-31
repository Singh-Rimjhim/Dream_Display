import React, { useState, useEffect, useCallback } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

const WMO_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  80: 'Rain showers',
  95: 'Thunderstorm'
};

function isConfigured(cfg) {
  const lat = Number(cfg?.latitude);
  const lon = Number(cfg?.longitude);
  return cfg?.latitude !== '' && cfg?.longitude !== '' && Number.isFinite(lat) && Number.isFinite(lon);
}

export function WeatherWidget() {
  const { prefs, updatePrefs } = useDesktop();
  const cfg = prefs.weatherConfig || {};
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ city: cfg.city || '', lat: cfg.latitude ?? '', lon: cfg.longitude ?? '', unit: cfg.unit || 'C' });
  const [state, setState] = useState({ loading: false, error: null, data: null });

  const fetchWeather = useCallback(async (overrideCfg) => {
    const c = overrideCfg || cfg;
    if (!isConfigured(c)) {
      setState({ loading: false, error: null, data: null });
      return;
    }
    setState({ loading: true, error: null, data: null });
    try {
      const unitParam = c.unit === 'F' ? '&temperature_unit=fahrenheit' : '';
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(c.latitude)}&longitude=${encodeURIComponent(c.longitude)}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m${unitParam}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const cur = json?.current;
      if (!cur) throw new Error('Invalid weather response');
      setState({
        loading: false,
        error: null,
        data: {
          temp: Math.round(cur.temperature_2m),
          humidity: cur.relative_humidity_2m,
          wind: cur.wind_speed_10m,
          label: WMO_LABELS[cur.weather_code] || 'Observed conditions',
          unit: c.unit === 'F' ? '°F' : '°C',
          updated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      });
    } catch {
      setState({
        loading: false,
        data: null,
        error: 'Live weather unavailable (offline or blocked). No fabricated data is shown.'
      });
    }
  }, [cfg]);

  useEffect(() => {
    if (isConfigured(cfg)) fetchWeather(cfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.latitude, cfg.longitude, cfg.unit]);

  if (editing) {
    return (
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
        onSubmit={(e) => {
          e.preventDefault();
          const next = {
            provider: 'open-meteo',
            city: form.city.trim(),
            latitude: String(form.lat).trim(),
            longitude: String(form.lon).trim(),
            unit: form.unit === 'F' ? 'F' : 'C'
          };
          updatePrefs({ weatherConfig: next });
          setEditing(false);
          fetchWeather(next);
        }}
      >
        <input className="dd-input" style={{ padding: '5px 8px', fontSize: '12px' }} placeholder="City label (e.g., Tokyo)" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          <input className="dd-input" style={{ padding: '5px 8px', fontSize: '12px' }} type="number" step="any" placeholder="Latitude" value={form.lat} onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))} required />
          <input className="dd-input" style={{ padding: '5px 8px', fontSize: '12px' }} type="number" step="any" placeholder="Longitude" value={form.lon} onChange={(e) => setForm((f) => ({ ...f, lon: e.target.value }))} required />
        </div>
        <select className="dd-select" style={{ padding: '5px 8px', fontSize: '12px' }} value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}>
          <option value="C">Celsius (°C)</option>
          <option value="F">Fahrenheit (°F)</option>
        </select>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="submit" className="dd-btn dd-btn-sm dd-btn-primary" style={{ flex: 1 }}>Save &amp; Fetch</button>
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </form>
    );
  }

  if (!isConfigured(cfg)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
          <Icon name="cloud" size={18} />
          <strong>API Not Configured</strong>
        </div>
        <p className="text-xs text-muted">Configure optional coordinates to fetch live weather via Open-Meteo. No fake weather is displayed.</p>
        <button type="button" className="dd-btn dd-btn-sm" onClick={() => { setForm({ city: cfg.city || '', lat: cfg.latitude ?? '', lon: cfg.longitude ?? '', unit: cfg.unit || 'C' }); setEditing(true); }}>
          Configure Location
        </button>
      </div>
    );
  }

  if (state.loading) {
    return <div className="text-xs text-muted" style={{ padding: '10px 0' }}>Loading live weather for {cfg.city || `${cfg.latitude}, ${cfg.longitude}`}&hellip;</div>;
  }

  if (state.error || !state.data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
        <span className="text-xs" style={{ color: 'var(--color-warning)' }}>{state.error || 'Weather unavailable.'}</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => fetchWeather(cfg)}>Retry</button>
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => { setForm({ city: cfg.city || '', lat: cfg.latitude ?? '', lon: cfg.longitude ?? '', unit: cfg.unit || 'C' }); setEditing(true); }}>Edit</button>
        </div>
      </div>
    );
  }

  const d = state.data;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '28px', fontWeight: 700 }}>{d.temp}{d.unit}</span>
        <span className="text-xs text-secondary">{cfg.city || 'Custom Location'}</span>
      </div>
      <div className="text-xs text-secondary">{d.label} &middot; Humidity {d.humidity}% &middot; Wind {d.wind}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="text-xs text-muted">
        <span>Open-Meteo &middot; {d.updated}</span>
        <button type="button" className="text-xs text-accent" onClick={() => { setForm({ city: cfg.city || '', lat: cfg.latitude ?? '', lon: cfg.longitude ?? '', unit: cfg.unit || 'C' }); setEditing(true); }}>
          Edit
        </button>
      </div>
    </>
  );
}
