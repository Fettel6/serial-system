const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SETTINGS_PATH = path.join(DATA_DIR, 'site_settings.json');
const LOGO_DIR = path.join(ROOT_DIR, 'uploads', 'logo');

const DEFAULT_SETTINGS = {
  themeColor: '#1677ff',
  siteTitle: 'Serial System',
  copyright: `© ${new Date().getFullYear()} 版权所有`,
  logoFilename: '', // 不存在时为空字符串
};

function ensureReady() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LOGO_DIR)) fs.mkdirSync(LOGO_DIR, { recursive: true });

  if (!fs.existsSync(SETTINGS_PATH)) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf8');
  }
}

function readSettings() {
  ensureReady();
  try {
    const raw = fs.readFileSync(SETTINGS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...(parsed || {}),
      logoFilename: parsed?.logoFilename ? String(parsed.logoFilename) : '',
      themeColor: parsed?.themeColor ? String(parsed.themeColor) : DEFAULT_SETTINGS.themeColor,
      siteTitle: parsed?.siteTitle ? String(parsed.siteTitle) : DEFAULT_SETTINGS.siteTitle,
      copyright: parsed?.copyright
        ? String(parsed.copyright)
        : DEFAULT_SETTINGS.copyright,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeSettings(next) {
  ensureReady();
  const merged = { ...readSettings(), ...(next || {}) };
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

function normalizePublicSettings(settings) {
  const logoUrl = settings.logoFilename ? `/uploads/logo/${settings.logoFilename}` : '';
  return {
    themeColor: settings.themeColor,
    siteTitle: settings.siteTitle,
    copyright: settings.copyright,
    logoUrl,
  };
}

async function getPublicSettings() {
  const settings = readSettings();
  return normalizePublicSettings(settings);
}

async function adminUpdateSettings({ themeColor, siteTitle, copyright }) {
  const next = {};
  if (themeColor !== undefined) next.themeColor = String(themeColor);
  if (siteTitle !== undefined) next.siteTitle = String(siteTitle);
  if (copyright !== undefined) next.copyright = String(copyright);
  const merged = writeSettings(next);
  return normalizePublicSettings(merged);
}

async function adminUpdateLogo({ logoFilename }) {
  const current = readSettings();
  const nextFilename = logoFilename ? String(logoFilename) : '';

  if (current.logoFilename && current.logoFilename !== nextFilename) {
    const oldPath = path.join(LOGO_DIR, current.logoFilename);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // ignore
      }
    }
  }

  const merged = writeSettings({ logoFilename: nextFilename });
  return normalizePublicSettings(merged);
}

module.exports = {
  getPublicSettings,
  adminUpdateSettings,
  adminUpdateLogo,
};

