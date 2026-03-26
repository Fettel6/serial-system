const KEY = 'serial_system_settings';

const DEFAULT_SETTINGS = {
  themeColor: '#1677ff',
  siteTitle: 'Serial System',
  copyright: `© ${new Date().getFullYear()} 版权所有`,
  logoUrl: '',
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function hexToRgb(hex) {
  const h = String(hex || '').trim().replace('#', '');
  if (![3, 6].includes(h.length)) return null;

  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const num = Number.parseInt(full, 16);
  // eslint-disable-next-line no-restricted-syntax
  if (Number.isNaN(num)) return null;

  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function normalizeLogoUrl(logoUrl) {
  if (!logoUrl) return '';
  const s = String(logoUrl).trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('/')) return `${API_BASE_URL}${s}`;
  return `${API_BASE_URL}/${s}`;
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...(parsed || {}),
      logoUrl: normalizeLogoUrl(parsed?.logoUrl || ''),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function requestJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message = data?.message || `HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function fetchPublicSettings() {
  const data = await requestJson(`${API_BASE_URL}/api/site/settings`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  const merged = { ...loadSettings(), ...(data || {}) };
  merged.logoUrl = normalizeLogoUrl(merged.logoUrl);
  localStorage.setItem(KEY, JSON.stringify(merged));
  applyThemeVars(merged);

  window.dispatchEvent(
    new CustomEvent('settings-change', {
      detail: merged,
    }),
  );
  return merged;
}

export async function adminSaveSettings(token, next) {
  const payload = next || {};
  const data = await requestJson(`${API_BASE_URL}/api/admin/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const settings = data?.settings || payload;
  const merged = { ...loadSettings(), ...(settings || {}) };
  merged.logoUrl = normalizeLogoUrl(merged.logoUrl);
  localStorage.setItem(KEY, JSON.stringify(merged));
  applyThemeVars(merged);

  window.dispatchEvent(
    new CustomEvent('settings-change', {
      detail: merged,
    }),
  );
  return merged;
}

export async function adminUploadLogo(token, file) {
  const fd = new FormData();
  fd.append('logo', file);

  const data = await requestJson(`${API_BASE_URL}/api/admin/settings/logo`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: fd,
  });

  const settings = data?.settings || loadSettings();
  const merged = { ...loadSettings(), ...(settings || {}) };
  merged.logoUrl = normalizeLogoUrl(merged.logoUrl);
  localStorage.setItem(KEY, JSON.stringify(merged));
  applyThemeVars(merged);

  window.dispatchEvent(
    new CustomEvent('settings-change', {
      detail: merged,
    }),
  );
  return merged;
}

export function applyThemeVars(settings) {
  const { themeColor } = settings || loadSettings();
  const rgb = hexToRgb(themeColor);

  const accent = themeColor || DEFAULT_SETTINGS.themeColor;
  const accentBg = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)` : 'rgba(22, 119, 255, 0.1)';
  const accentBorder = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)` : 'rgba(22, 119, 255, 0.5)';

  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--accent-bg', accentBg);
  document.documentElement.style.setProperty('--accent-border', accentBorder);
}

