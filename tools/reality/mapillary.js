// PROJECT COBURG REALITY – Mapillary-Client (API v4, https://www.mapillary.com/developer/api-documentation).
//
// Sicherheit:
// - Der Token kommt ausschließlich aus der Umgebungsvariable MAPILLARY_ACCESS_TOKEN.
// - Er wird nur im Header "Authorization: OAuth …" gesendet, nie in einer URL (Mapillary rät bei Nutzer-Token
//   ausdrücklich von ?access_token= ab). Deshalb enthalten Cache-Schlüssel, Logs und Fehlermeldungen ihn nicht.
// - Jede Meldung, die nach außen geht, läuft zusätzlich durch redact().
//
// Sparsam:
// - Antworten werden in data/raw/mapillary/cache/ abgelegt (per .gitignore nie im Repository) und standardmäßig
//   30 Tage wiederverwendet; --refresh erzwingt neue Anfragen.
// - Höchstens eine Anfrage gleichzeitig, mindestens 300 ms Abstand; 429/5xx mit wachsender Wartezeit wiederholen.
//   (Grenzen laut Doku: Suche ≈ 10.000/min, Einzelabruf ≈ 60.000/min; bbox kleiner als 0,01 Grad².)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..');
const BASE = 'https://graph.mapillary.com';
const CACHE_DIR = path.join(ROOT, 'data', 'raw', 'mapillary', 'cache');
const THUMB_DIR = path.join(ROOT, 'data', 'raw', 'mapillary', 'thumbs');

const IMAGE_FIELDS = [
  'id', 'captured_at', 'compass_angle', 'computed_compass_angle', 'geometry', 'computed_geometry',
  'is_pano', 'camera_type', 'camera_parameters', 'width', 'height', 'quality_score', 'creator', 'sequence',
];

function token() {
  const t = process.env.MAPILLARY_ACCESS_TOKEN;
  if (!t || !t.trim()) {
    throw new Error('MAPILLARY_ACCESS_TOKEN ist nicht gesetzt. Unter Windows (Benutzervariable) in PowerShell z. B.: ' +
      "$env:MAPILLARY_ACCESS_TOKEN = [Environment]::GetEnvironmentVariable('MAPILLARY_ACCESS_TOKEN','User')");
  }
  return t.trim();
}

// Entfernt den Token aus jedem Text (falls ein Server ihn je zurückspiegelt)
function redact(s) {
  let out = String(s);
  const t = process.env.MAPILLARY_ACCESS_TOKEN && process.env.MAPILLARY_ACCESS_TOKEN.trim();
  if (t) out = out.split(t).join('***');
  return out.replace(/(access_token=)[^&\s"]+/gi, '$1***').replace(/(OAuth\s+)[A-Za-z0-9|_\-.]+/g, '$1***');
}

const stats = { requests: 0, cacheHits: 0, retries: 0 };
let lastAt = 0;
const MIN_GAP_MS = 300;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function throttled(fn) {
  const wait = lastAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastAt = Date.now();
  return fn();
}

function buildUrl(p, params = {}) {
  const u = new URL(p.startsWith('http') ? p : BASE + p);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) u.searchParams.set(k, Array.isArray(v) ? v.join(',') : String(v));
  if (u.searchParams.has('access_token')) throw new Error('access_token darf nicht in der URL stehen');
  return u.toString();
}

// GET mit Cache (JSON). opt: { ttlDays = 30, refresh = false }
async function getJson(p, params = {}, opt = {}) {
  const url = buildUrl(p, params);
  const key = crypto.createHash('sha1').update(url).digest('hex');
  const file = path.join(CACHE_DIR, key + '.json');
  const ttl = (opt.ttlDays ?? 30) * 86400e3;
  if (!opt.refresh && fs.existsSync(file)) {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Date.now() - c.at < ttl) { stats.cacheHits++; return c.data; }
  }
  const auth = 'OAuth ' + token();
  for (let attempt = 0; ; attempt++) {
    const res = await throttled(() => { stats.requests++; return fetch(url, { headers: { Authorization: auth, Accept: 'application/json' } }); });
    if (res.ok) {
      const data = await res.json();
      if (!opt.noStore) {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(file, JSON.stringify({ url, at: Date.now(), data }));
      }
      return data;
    }
    const body = redact((await res.text()).slice(0, 400));
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      stats.retries++;
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    if (res.status === 401 || res.status === 403) throw new Error(`Mapillary lehnt den Token ab (HTTP ${res.status}). Antwort: ${body}`);
    throw new Error(`Mapillary HTTP ${res.status} für ${redact(url)}: ${body}`);
  }
}

// Bilder in einer bbox [west, süd, ost, nord] (Grad). Teilt in Zellen ≤ 0,004° Seitenlänge; volle Zellen
// (2000 = Höchstzahl je Anfrage) werden weiter geviertelt.
async function imagesInBBox(bbox, opt = {}) {
  const [w, s, e, n] = bbox;
  const step = opt.cell ?? 0.004;
  const cells = [];
  for (let x = w; x < e - 1e-12; x += step) for (let y = s; y < n - 1e-12; y += step) cells.push([x, y, Math.min(e, x + step), Math.min(n, y + step)]);
  const byId = new Map();
  const run = async (c, depth) => {
    const res = await getJson('/images', { bbox: c.map(v => v.toFixed(6)).join(','), fields: IMAGE_FIELDS.join(','), limit: 2000, ...opt.filter }, opt);
    const list = res.data || [];
    if (list.length >= 2000 && depth < 4) {
      const mx = (c[0] + c[2]) / 2, my = (c[1] + c[3]) / 2;
      for (const q of [[c[0], c[1], mx, my], [mx, c[1], c[2], my], [c[0], my, mx, c[3]], [mx, my, c[2], c[3]]]) await run(q, depth + 1);
      return;
    }
    for (const im of list) byId.set(im.id, im);
  };
  for (const c of cells) await run(c, 0);
  return [...byId.values()];
}

// Vorschaubild nur lokal ablegen (data/raw/mapillary/thumbs, nie im Repository, nie im Spiel). Die signierte
// Bild-URL wird nicht gespeichert und nicht ausgegeben.
async function thumbnail(id, size = 1024, opt = {}) {
  const file = path.join(THUMB_DIR, `${id}_${size}.jpg`);
  if (fs.existsSync(file) && !opt.refresh) return file;
  const meta = await getJson('/' + id, { fields: `thumb_${size}_url` }, { refresh: true, noStore: true });
  const u = meta[`thumb_${size}_url`];
  if (!u) throw new Error(`Kein Vorschaubild für ${id}`);
  const res = await throttled(() => { stats.requests++; return fetch(u); });
  if (!res.ok) throw new Error(`Vorschaubild ${id}: HTTP ${res.status}`);
  fs.mkdirSync(THUMB_DIR, { recursive: true });
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

const pageUrl = id => `https://www.mapillary.com/app/?pKey=${id}`;

module.exports = { IMAGE_FIELDS, imagesInBBox, thumbnail, getJson, redact, pageUrl, stats, CACHE_DIR, THUMB_DIR };
