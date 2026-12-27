// Weather Desktop Widget — honest setup/unavailable state; optional legitimate Open-Meteo API
import { iconSvg } from '../ui/icons.js';
import { escapeHtml } from '../core/dom.js';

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

export function mountWeatherWidget(body, { getPrefs, onUpdatePrefs } = {}) {
  let state = { loading: false, error: null, data: null, editing: false };
  let aborted = false;

  const isConfigured = (cfg) => {
    const lat = Number(cfg?.latitude);
    const lon = Number(cfg?.longitude);
    return cfg?.latitude !== '' && cfg?.longitude !== '' && Number.isFinite(lat) && Number.isFinite(lon);
  };

  async function fetchWeather() {
    const cfg = getPrefs?.().weatherConfig || {};
    if (!isConfigured(cfg)) {
      state = { ...state, loading: false, data: null, error: null };
      render();
      return;
    }
    state = { ...state, loading: true, error: null };
    render();
    try {
      const unitParam = cfg.unit === 'F' ? '&temperature_unit=fahrenheit' : '';
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(cfg.latitude)}&longitude=${encodeURIComponent(cfg.longitude)}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m${unitParam}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (aborted) return;
      const cur = json?.current;
      if (!cur) throw new Error('Invalid weather response');
      state = {
        ...state,
        loading: false,
        error: null,
        data: {
          temp: Math.round(cur.temperature_2m),
          humidity: cur.relative_humidity_2m,
          wind: cur.wind_speed_10m,
          label: WMO_LABELS[cur.weather_code] || 'Observed conditions',
          unit: cfg.unit === 'F' ? '°F' : '°C',
          updated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      };
    } catch {
      if (aborted) return;
      state = {
        ...state,
        loading: false,
        data: null,
        error: 'Live weather unavailable (offline or blocked). No fabricated data is shown.'
      };
    }
    render();
  }

  function render() {
    const cfg = getPrefs?.().weatherConfig || {};
    if (state.editing) {
      body.innerHTML = `
        <form data-wx-form style="display:flex;flex-direction:column;gap:6px">
          <input class="dd-input" style="padding:5px 8px;font-size:12px" name="city" placeholder="City label (e.g., Tokyo)" value="${escapeHtml(cfg.city || '')}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input class="dd-input" style="padding:5px 8px;font-size:12px" name="lat" type="number" step="any" placeholder="Latitude" value="${escapeHtml(cfg.latitude ?? '')}" required />
            <input class="dd-input" style="padding:5px 8px;font-size:12px" name="lon" type="number" step="any" placeholder="Longitude" value="${escapeHtml(cfg.longitude ?? '')}" required />
          </div>
          <select class="dd-select" style="padding:5px 8px;font-size:12px" name="unit">
            <option value="C" ${cfg.unit !== 'F' ? 'selected' : ''}>Celsius (°C)</option>
            <option value="F" ${cfg.unit === 'F' ? 'selected' : ''}>Fahrenheit (°F)</option>
          </select>
          <div style="display:flex;gap:6px">
            <button type="submit" class="dd-btn dd-btn-sm dd-btn-primary" style="flex:1">Save &amp; Fetch</button>
            <button type="button" class="dd-btn dd-btn-sm" data-wx-cancel>Cancel</button>
          </div>
        </form>
      `;
      body.querySelector('[data-wx-cancel]')?.addEventListener('click', () => { state.editing = false; render(); });
      body.querySelector('[data-wx-form]')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        onUpdatePrefs?.({
          weatherConfig: {
            provider: 'open-meteo',
            city: String(fd.get('city') || '').trim(),
            latitude: String(fd.get('lat') || '').trim(),
            longitude: String(fd.get('lon') || '').trim(),
            unit: fd.get('unit') === 'F' ? 'F' : 'C'
          }
        });
        state.editing = false;
        fetchWeather();
      });
      return;
    }

    if (!isConfigured(cfg)) {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:6px;font-size:12px">
          <div style="display:flex;align-items:center;gap:6px;color:var(--text-secondary)">${iconSvg('cloud', 18)}<strong>API Not Configured</strong></div>
          <p class="text-xs text-muted">Configure optional coordinates to fetch live weather via Open-Meteo. No fake weather is displayed.</p>
          <button type="button" class="dd-btn dd-btn-sm" data-wx-setup>Configure Location</button>
        </div>
      `;
      body.querySelector('[data-wx-setup]')?.addEventListener('click', () => { state.editing = true; render(); });
      return;
    }

    if (state.loading) {
      body.innerHTML = `<div class="text-xs text-muted" style="padding:10px 0">Loading live weather for ${escapeHtml(cfg.city || `${cfg.latitude}, ${cfg.longitude}`)}&hellip;</div>`;
      return;
    }

    if (state.error || !state.data) {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:6px;font-size:12px">
          <span class="text-xs" style="color:var(--color-warning)">${escapeHtml(state.error || 'Weather unavailable.')}</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="dd-btn dd-btn-sm" data-wx-retry>Retry</button>
            <button type="button" class="dd-btn dd-btn-sm" data-wx-setup>Edit</button>
          </div>
        </div>
      `;
      body.querySelector('[data-wx-retry]')?.addEventListener('click', fetchWeather);
      body.querySelector('[data-wx-setup]')?.addEventListener('click', () => { state.editing = true; render(); });
      return;
    }

    const d = state.data;
    body.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between">
        <span style="font-size:28px;font-weight:700">${d.temp}${d.unit}</span>
        <span class="text-xs text-secondary">${escapeHtml(cfg.city || 'Custom Location')}</span>
      </div>
      <div class="text-xs text-secondary">${escapeHtml(d.label)} &middot; Humidity ${d.humidity}% &middot; Wind ${d.wind}</div>
      <div style="display:flex;justify-content:space-between;align-items:center" class="text-xs text-muted">
        <span>Open-Meteo &middot; ${d.updated}</span>
        <button type="button" class="text-xs text-accent" data-wx-setup>Edit</button>
      </div>
    `;
    body.querySelector('[data-wx-setup]')?.addEventListener('click', () => { state.editing = true; render(); });
  }

  if (isConfigured(getPrefs?.().weatherConfig)) {
    fetchWeather();
  } else {
    render();
  }

  return () => { aborted = true; };
}
