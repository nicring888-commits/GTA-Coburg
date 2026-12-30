// Amtliche Baumstandorte (Bayerische Vermessungsverwaltung, „Einzelbäume“, CC BY 4.0) → data/baeume.js und data/baeume/*.bin
// Eingaben (nur lokal): data/raw/baeume/125004_baeume.gpkg (https://geodaten.bayern.de/odd/m/8/baeume3d/data/125004_baeume.gpkg)
//   und data/raw/baeume/Einzelbaumstandorte.kml (Umrisse der Abgabegebiete), dazu die OSM-Rohdaten (Einzelbäume, Laub/Nadel).
// Aufruf: node tools/convert-trees.js   (≈ 30 s, braucht Node 22.5+ wegen node:sqlite)
// Format je Kachel: 4 Byte je Baum (little endian): Bit 0–11 x, 12–23 z (je 1/4096 der Kachel, ≈ 24 cm), 24–29 Höhe
// (5 m + 0,75 m je Stufe), 30–31 Art: 0 frei stehend, 1 im Wald, 2 Nadelbaum laut OSM, 3 Laubbaum laut OSM.
// Reihenfolge: frei stehende zuerst, dann Wald gemischt (hohe bevorzugt) – ein Anfangsstück ist ein ausgedünnter Bestand.
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { fromUTM } = require('./utm');
const { ORIGIN } = require('./config');
const ROOT = path.join(__dirname, '..'), RAW = path.join(ROOT, 'data', 'raw');
const MAX_TILE = 8000, MAX_CORE = 30000, MASK = 32;

const window = {};
for (const f of ['coburg.js', 'region.js']) new Function('window', fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'))(window);
const W = window.COBURG, R = window.COBURG_REGION, G = R.grid, T = W.terrain, S = R.tiles, TC = R.meta.tileCells;
const tw = TC * G.stepX, th = TC * G.stepZ;
const core = { x0: T.minX, z0: T.minZ, x1: T.minX + (T.cols - 1) * T.stepX, z1: T.minZ + (T.rows - 1) * T.stepZ };
const inCore = (x, z) => x >= core.x0 && x <= core.x1 && z >= core.z0 && z <= core.z1;
const state = (i, j) => { const a = i - S.i0, b = j - S.j0; return a < 0 || b < 0 || a >= S.ni || b >= S.nj ? 0 : +S.state[b * S.ni + a]; };
const mLat = 110540, mLon = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const loc = (lon, lat) => [(lon - ORIGIN.lon) * mLon, -(lat - ORIGIN.lat) * mLat];
const inPoly = (x, z, p) => {
  let c = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
const box = p => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; };

// Umriss des Abgabegebiets
const kml = fs.readFileSync(path.join(RAW, 'baeume', 'Einzelbaumstandorte.kml'), 'latin1');
const mark = kml.match(/<Placemark[\s\S]*?<\/Placemark>/g).find(p => p.includes('125004_baeume'));
const area = [...mark.matchAll(/<coordinates>([\s\S]*?)<\/coordinates>/g)].map(m => m[1].trim().split(/\s+/).flatMap(c => { const [lo, la] = c.split(',').map(Number); return loc(lo, la); }));
const inArea = (x, z) => area.some(p => inPoly(x, z, p));

// Wald je Kachel; Innenstadt aus data/coburg.js
const line = a => { const o = []; let x = 0, z = 0; for (let k = 0; k < a.length; k += 2) { x += a[k]; z += a[k + 1]; o.push(x / 10, z / 10); } return o; };
const mk = (p, ho) => ({ p, ho, b: box(p) });
const coreForest = W.areas.filter(a => a.k === 'forest').map(a => mk(a.p, a.ho));
const forests = new Map();
const forestOf = (i, j) => {
  const k = i + ',' + j;
  if (!forests.has(k)) forests.set(k, ((R.data[k] || {}).a || []).filter(a => a[0] === 'forest').map(a => mk(line(a[1]), a[2] && a[2].map(line))));
  return forests.get(k);
};
const inForest = (x, z, L) => L.some(f => x >= f.b[0] && x <= f.b[2] && z >= f.b[1] && z <= f.b[3] && inPoly(x, z, f.p) && !(f.ho && f.ho.some(h => inPoly(x, z, h))));

// ---------- Bäume lesen ----------
const tiles = new Map();
const put = (x, z, h, kind) => {
  const i = Math.floor((x - G.minX) / tw), j = Math.floor((z - G.minZ) / th);
  if (state(i, j) !== 2) return null;
  const k = i + ',' + j, c = inCore(x, z);
  if (!tiles.has(k)) tiles.set(k, { i, j, L: [] });
  const t = { x, z, h, kind, c };
  tiles.get(k).L.push(t);
  return t;
};
const db = new DatabaseSync(path.join(RAW, 'baeume', '125004_baeume.gpkg'), { readOnly: true });
let read = 0, inside = 0, probe = 0;
for (const r of db.prepare('select geom, baumhoehe h from Baumstandorte').iterate()) {
  const g = r.geom, dv = new DataView(g.buffer, g.byteOffset + g.length - 16, 16), q = fromUTM(dv.getFloat64(0, true), dv.getFloat64(8, true));
  const [x, z] = loc(q.lon, q.lat);
  if (++read % 50 === 0) { probe++; if (inArea(x, z)) inside++; }
  if (r.h > 45) continue;                     // Masten, Kräne, Türme
  put(x, z, r.h, 0);
}
console.log(`${read} Bäume gelesen, ${(100 * inside / probe).toFixed(1)} % der Stichprobe im Umriss, ${tiles.size} Kacheln`);

// ---------- OSM-Einzelbäume: Art übernehmen, fehlende ergänzen ----------
const osm = new Map();
for (const f of [path.join(RAW, 'coburg.osm.json'), ...fs.readdirSync(path.join(RAW, 'region')).filter(f => /^osm_.*json$/.test(f)).map(f => path.join(RAW, 'region', f))])
  for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements) if (e.type === 'node' && e.tags && e.tags.natural === 'tree') osm.set(e.id, e);
const grid = new Map(), cell = (x, z) => Math.floor(x / 10) * 100003 + Math.floor(z / 10);
for (const t of tiles.values()) for (const b of t.L) { const k = cell(b.x, b.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
const NEEDLE = /^(picea|pinus|abies|larix|taxus|thuja|pseudotsuga|juniperus|sequoia|cedrus|fichte|kiefer|tanne|l.rche|eibe)/i;
const off = [], miss = []; let matched = 0, added = 0, near2 = 0;
for (const e of osm.values()) {
  const [x, z] = loc(e.lon, e.lat), g = e.tags, name = g.genus || g.species || g['genus:de'] || g['species:de'] || '';
  const kind = g.leaf_type === 'needleleaved' || NEEDLE.test(name) ? 2 : g.leaf_type === 'broadleaved' || name ? 3 : 0;
  let best = null, bd = 1e9, any = 1e9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of grid.get(cell(x + a * 10, z + b * 10)) || []) {
    const d = Math.hypot(t.x - x, t.z - z);
    any = Math.min(any, d);
    if (!t.used && d < bd && d < 2.5 + 0.15 * t.h) { best = t; bd = d; }
  }
  if (best) { best.used = true; off.push([best.x - x, best.z - z, bd]); if (kind) best.kind = kind; matched++; }
  else if (any < 3) near2++;
  else { const h = parseFloat(g.height || g.est_height); if (put(x, z, h > 2 && h < 45 ? h : 6, kind)) { added++; miss.push(any); } }
}
const med = a => a.sort((p, q) => p - q)[a.length >> 1];
console.log(`Versatz zu OSM (Median) x ${med(off.map(o => o[0])).toFixed(2)} z ${med(off.map(o => o[1])).toFixed(2)}, Abstand ${med(off.map(o => o[2])).toFixed(2)} m; ergänzte: nächster Baum ${med(miss).toFixed(1)} m entfernt`);
console.log(`OSM: ${osm.size} Bäume, ${matched} zugeordnet, ${added} ergänzt, ${near2} doppelt`);

// ---------- mehrere Spitzen derselben Krone zusammenfassen: der höhere Baum (oder der aus OSM) bleibt ----------
let merged = 0;
{
  const g2 = new Map(), key = (x, z) => Math.floor(x / 6) * 100003 + Math.floor(z / 6);
  const all = [...tiles.values()].flatMap(t => t.L).sort((a, b) => (b.used ? 1 : 0) - (a.used ? 1 : 0) || b.h - a.h);
  for (const b of all) {
    const r = 1 + 0.13 * b.h;                 // 10 m hoch: 2,3 m; 25 m hoch: 4,3 m
    if (!b.used) for (let i = -1; i <= 1 && !b.drop; i++) for (let j = -1; j <= 1 && !b.drop; j++)
      for (const o of g2.get(key(b.x + i * 6, b.z + j * 6)) || []) if (Math.hypot(o.x - b.x, o.z - b.z) < r) { b.drop = true; break; }
    if (b.drop) { merged++; continue; }
    const k = key(b.x, b.z);
    if (!g2.has(k)) g2.set(k, []);
    g2.get(k).push(b);
  }
  for (const t of tiles.values()) t.L = t.L.filter(b => !b.drop);
}
console.log(`${merged} Nebenspitzen zusammengefasst`);

// ---------- Schreiben ----------
const OUT = path.join(ROOT, 'data', 'baeume');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const pack = (t, L, max) => {
  for (const b of L) {
    b.f = !b.used && inForest(b.x, b.z, b.c ? coreForest : forestOf(t.i, t.j));
    b.o = b.f ? 1 + hash(b.x, b.z) - b.h / 45 * 0.6 : 0;
  }
  L.sort((a, b) => a.o - b.o || hash(a.x, a.z) - hash(b.x, b.z));
  const n = Math.min(L.length, max), u = new Uint32Array(n), x0 = G.minX + t.i * tw, z0 = G.minZ + t.j * th, q = (v, m) => Math.max(0, Math.min(m, v));
  for (let k = 0; k < n; k++) {
    const b = L[k], kind = b.f ? 1 : b.kind;
    u[k] = (q(Math.floor((b.x - x0) / tw * 4096), 4095) | q(Math.floor((b.z - z0) / th * 4096), 4095) << 12 | q(Math.round((b.h - 5) / 0.75), 63) << 24 | kind << 30) >>> 0;
  }
  return Buffer.from(u.buffer);
};
const meta = { v: 1, source: 'Einzelbäume: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0), bearbeitet; Baumarten: © OpenStreetMap-Mitwirkende (ODbL)', tiles: {}, mask: {}, core: {} };
let bytes = 0, total = 0, cut = 0, nCore = 0, partial = 0;
let coreAll = 0, coreOpen = 0;
for (const t of tiles.values()) for (const b of t.L) if (b.c) { coreAll++; if (b.used || !inForest(b.x, b.z, coreForest)) coreOpen++; }
const keep = Math.min(1, Math.max(0, MAX_CORE - coreOpen) / (coreAll - coreOpen));   // Anteil des Waldes, der bleibt
console.log(`Innenstadt: ${coreOpen} frei stehend, ${coreAll - coreOpen} im Wald, davon bleiben ${(keep * 100).toFixed(0)} %`);
for (let j = S.j0; j < S.j0 + S.nj; j++) for (let i = S.i0; i < S.i0 + S.ni; i++) {
  if (state(i, j) !== 2) continue;
  // Abdeckung: 32 × 32 Felder je Kachel
  const m = Buffer.alloc(MASK * MASK / 8); let n = 0;
  for (let b = 0; b < MASK; b++) for (let a = 0; a < MASK; a++) if (inArea(G.minX + (i + (a + 0.5) / MASK) * tw, G.minZ + (j + (b + 0.5) / MASK) * th)) { m[(b * MASK + a) >> 3] |= 1 << ((b * MASK + a) & 7); n++; }
  if (!n) continue;
  const k = i + ',' + j, t = tiles.get(k) || { i, j, L: [] };
  if (n < MASK * MASK) { meta.mask[k] = m.toString('base64'); partial++; }
  const C = t.L.filter(b => b.c), O = t.L.filter(b => !b.c);
  if (C.length) { const w = C.filter(b => !b.used && inForest(b.x, b.z, coreForest)).length, b = pack(t, C, C.length - w + Math.round(w * keep)); meta.core[k] = b.toString('base64'); nCore += b.length / 4; }
  const b = pack(t, O, MAX_TILE);
  meta.tiles[k] = b.length / 4; cut += O.length - b.length / 4; total += b.length / 4; bytes += b.length;
  if (b.length) fs.writeFileSync(path.join(OUT, `${i}_${j}.bin`), b);
}
fs.writeFileSync(path.join(ROOT, 'data', 'baeume.js'), '// Erzeugt von tools/convert-trees.js. ' + meta.source + '\nwindow.COBURG_TREES = ' + JSON.stringify(meta) + ';\n');
console.log(`${total} Bäume in ${Object.keys(meta.tiles).length} Kacheln (${(bytes / 1e6).toFixed(1)} MB, ${partial} teilweise abgedeckt), ${cut} im dichten Wald ausgedünnt; Innenstadt ${nCore} von ${coreAll}`);
