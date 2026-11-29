// Rechnet das amtliche Geländemodell (DGM1 in der Innenstadt, DGM5 im Landkreis; tools/fetch-dgm.js) in die
// Höhenraster des Spiels um. Ersetzt das EU-DEM (opentopodata) bzw. die Terrarium-Kacheln, das Gitter bleibt gleich.
//
//   node tools/convert-dgm.js elevation   → data/raw/elevation.json (50-m-Raster der Innenstadt, Mittel ±25 m)
//   node tools/convert.js                 (macht daraus data/coburg.js, neuer Bezug base)
//   node tools/convert-dgm.js fine        → data/terrain-fine.js (Feinraster der Innenstadt = Spielraster ÷ 4,
//                                            ≈ 12,4 m, Mittel über die Zelle; ersetzt im Spiel das Hochrechnen)
//   node tools/convert-dgm.js region      → data/raw/region/elevation.json (Umland: DGM, wo vorhanden; in Thüringen
//                                            bleibt Terrarium, um den Höhenversatz zur Grenze hin verschoben)
//   node tools/convert-region.js, node tools/convert-lod2.js
//
// Die alten Rohdaten werden beim ersten Lauf als *-eudem.json bzw. *-terrarium.json gesichert.
// Quelle: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0), Höhen DHHN2016.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ORIGIN } = require('./config');
const { toUTM } = require('./utm');
const DGM = require('./dgm');

const ROOT = path.join(__dirname, '..'), RAW = path.join(ROOT, 'data', 'raw');
const mPerDegLat = 110540, mPerDegLon = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const lonOf = x => ORIGIN.lon + x / mPerDegLon, latOf = z => ORIGIN.lat - z / mPerDegLat;
const utmOfGame = (x, z) => toUTM(latOf(z), lonOf(x));
const r1 = v => Math.round(v * 10) / 10;
const SOURCE = 'DGM1/DGM5 Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0)';

function backup(file, suffix) {
  const b = file.replace(/\.json$/, `-${suffix}.json`);
  if (!fs.existsSync(b) && fs.existsSync(file)) { fs.copyFileSync(file, b); console.log('Gesichert: ' + path.relative(ROOT, b)); }
  return b;
}
function loadTerrain() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data', 'coburg.js'), 'utf8'), ctx);
  const T = ctx.window.COBURG.terrain;
  if (!T) throw new Error('Kein Gelände in data/coburg.js');
  return T;
}

// ---------- Innenstadt: 50-m-Raster ----------
function elevation() {
  const file = path.join(RAW, 'elevation.json'), old = JSON.parse(fs.readFileSync(backup(file, 'eudem'), 'utf8'));
  const { cols, rows } = old, H = DGM.open();
  const heights = new Array(cols * rows);
  let miss = 0, diff = 0, maxD = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lat = old.north - (old.north - old.south) * r / (rows - 1), lon = old.west + (old.east - old.west) * c / (cols - 1);
    const u = toUTM(lat, lon), v = H.mean(u.E, u.N, 25), i = r * cols + c;
    if (v === null) { miss++; heights[i] = old.heights[i]; continue; }
    heights[i] = r1(v);
    if (old.heights[i] != null) { const d = v - old.heights[i]; diff += Math.abs(d); maxD = Math.max(maxD, Math.abs(d)); }
  }
  fs.writeFileSync(file, JSON.stringify({ south: old.south, west: old.west, north: old.north, east: old.east, cols, rows, heights, source: SOURCE }));
  console.log(`data/raw/elevation.json: ${cols} × ${rows}, ohne DGM ${miss}; Abweichung zum EU-DEM im Mittel ${(diff / (cols * rows - miss)).toFixed(2)} m, höchstens ${maxD.toFixed(1)} m`);
}

// ---------- Innenstadt: Feinraster (wie World.buildTerrainData, Faktor 4) ----------
function fine() {
  const T = loadTerrain(), UP = 4, H = DGM.open();
  const cols = (T.cols - 1) * UP + 1, rows = (T.rows - 1) * UP + 1, sx = T.stepX / UP, sz = T.stepZ / UP;
  const buf = Buffer.alloc(cols * rows * 2);
  let miss = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = utmOfGame(T.minX + c * sx, T.minZ + r * sz), v = H.mean(u.E, u.N, Math.max(sx, sz) / 2);
    const q = v === null ? -32768 : Math.max(-32767, Math.min(32767, Math.round((v - T.base) * 10)));
    if (v === null) miss++;
    buf.writeInt16LE(q, (r * cols + c) * 2);
  }
  const data = { base: T.base, minX: T.minX, minZ: T.minZ, stepX: sx, stepZ: sz, cols, rows, up: UP, scale: 0.1, h: buf.toString('base64') };
  const out = '// Automatisch erzeugt von tools/convert-dgm.js – nicht von Hand bearbeiten.\n' +
    '// Gelände der Innenstadt: DGM1, Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0), auf das\n' +
    '// Feinraster des Spiels gemittelt. h: Int16 (Dezimeter über base) als base64, -32768 = keine Daten.\n' +
    'window.COBURG_TERRAIN_FINE = ' + JSON.stringify(data) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'data', 'terrain-fine.js'), out);
  console.log(`data/terrain-fine.js: ${cols} × ${rows} (${sx.toFixed(2)} × ${sz.toFixed(2)} m), ohne DGM ${miss}, ${(out.length / 1024).toFixed(0)} KB`);
}

// ---------- Umland ----------
function region() {
  const T = loadTerrain(), file = path.join(RAW, 'region', 'elevation.json');
  const old = JSON.parse(fs.readFileSync(backup(file, 'terrarium'), 'utf8'));
  const { c0, r0, cols, rows } = old, n = cols * rows, H = DGM.open();
  const dgm = new Float64Array(n).fill(NaN);
  let have = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = utmOfGame(T.minX + (c0 + c) * T.stepX, T.minZ + (r0 + r) * T.stepZ), v = H.mean(u.E, u.N, 25);
      if (v !== null) { dgm[r * cols + c] = v; have++; }
    }
    if (r % 40 === 0) { process.stdout.write(`\rUmland: Zeile ${r} / ${rows}`); H.drop(); }
  }
  console.log(`\rUmland: ${have} von ${n} Punkten aus dem DGM (${(100 * have / n).toFixed(0)} %)`);
  // Versatz DGM − Terrarium an den DGM-Punkten, nach außen (Thüringen) weitergeben und über 1,5 km ausblenden
  const off = new Float64Array(n).fill(NaN), dist = new Int32Array(n).fill(-1), q = [];
  for (let i = 0; i < n; i++) if (!isNaN(dgm[i]) && old.h[i] != null) { off[i] = dgm[i] - old.h[i]; dist[i] = 0; q.push(i); }
  // Versatz an den Rändern glätten (5 × 5), damit einzelne Ausreißer nicht weit getragen werden
  const sm = Float64Array.from(off);
  for (const i of q) {
    const r = Math.floor(i / cols), c = i % cols;
    let s = 0, k = 0;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
      const v = off[rr * cols + cc];
      if (!isNaN(v)) { s += v; k++; }
    }
    sm[i] = s / k;
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], r = Math.floor(i / cols), c = i % cols;
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
      const j = rr * cols + cc;
      if (dist[j] >= 0) continue;
      dist[j] = dist[i] + 1; sm[j] = sm[i]; q.push(j);
    }
  }
  const FADE = 1500 / T.stepX, ss = t => t * t * (3 - 2 * t);
  const h = new Array(n);
  for (let i = 0; i < n; i++) {
    if (!isNaN(dgm[i])) { h[i] = r1(dgm[i]); continue; }
    if (old.h[i] == null) { h[i] = null; continue; }
    const w = dist[i] < 0 ? 0 : 1 - ss(Math.min(1, dist[i] / FADE));
    h[i] = r1(old.h[i] + w * sm[i]);
  }
  fs.writeFileSync(file, JSON.stringify({ c0, r0, cols, rows, h, source: SOURCE + '; Thüringen: Terrarium (Mapzen, AWS Open Data), EU-DEM' }));
  console.log('Gespeichert: data/raw/region/elevation.json');
}

const mode = process.argv[2];
({ elevation, fine, region })[mode] ? ({ elevation, fine, region })[mode]() : console.log('Aufruf: node tools/convert-dgm.js elevation | fine | region');
