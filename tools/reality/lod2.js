// PROJECT COBURG REALITY – LoD2-Häuser lesen (nur lesen, data/lod2.js bleibt unverändert).
// Liefert je Haus Index, Ursprung o (eindeutiger Abdruck), Grundriss in Weltkoordinaten, Fassadenkanten mit
// Außennormale und die Kennung als Wahrzeichen (Wahrzeichen sind für PROJECT COBURG REALITY tabu).
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./geo');

const ROOT = path.join(__dirname, '..', '..');

function loadLod2() {
  const win = {};
  const src = fs.readFileSync(path.join(ROOT, 'data', 'lod2.js'), 'utf8');
  new Function('window', src)(win);
  return win.COBURG_LOD2;
}

// Namen und Flächen der Wahrzeichen direkt aus js/world.js lesen, damit es nur eine Liste gibt.
function landmarkRules() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'world.js'), 'utf8');
  const names = new Set();
  const blk = src.match(/const LANDMARK_LOD2 = \{([\s\S]*?)\n\};/);
  if (blk) for (const line of blk[1].split('\n')) {
    const m = line.match(/^\s*(?:'([^']+)'|([A-Za-zÄÖÜäöüß]+))\s*:/);
    if (m) names.add(m[1] || m[2]);
  }
  const areas = [];
  const ab = src.match(/const LANDMARK_AREAS = \[([\s\S]*?)\n\];/);
  if (ab) for (const m of ab[1].matchAll(/x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)/g)) areas.push({ x: +m[1], z: +m[2], r: +m[3] });
  if (!names.size) throw new Error('LANDMARK_LOD2 in js/world.js nicht gefunden – Wahrzeichen-Schutz wäre wirkungslos');
  return { names, areas };
}

// Stabile Kennung je LoD2-Haus: Ursprung o ist für alle 11.467 Häuser eindeutig und durch data-hash geschützt.
const buildingId = b => `L2_${b.o[0].toFixed(1)}_${b.o[1].toFixed(1)}`;

// Grundriss (äußerer Ring) eines Hauses in Weltkoordinaten
function footprint(b) {
  const poly = b.f && b.f[0];
  if (!poly) return null;
  const ring = [];
  for (const i of poly) { if (i < 0) break; ring.push([b.o[0] + b.v[i * 3] / 10, b.o[1] + b.v[i * 3 + 2] / 10]); }
  // doppelte Punkte entfernen
  const out = ring.filter((p, k) => { const q = ring[(k + ring.length - 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });
  return out.length >= 3 ? out : null;
}

// Fassadenkanten (ab minLen Metern) mit Außennormale
function facades(ring, minLen = 2.5) {
  const out = [];
  const ccw = G.ringArea(ring) > 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < minLen) continue;
    let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (G.pointInRing(mx + nx * 0.3, mz + nz * 0.3, ring)) { nx = -nx; nz = -nz; }
    else if (!G.pointInRing(mx - nx * 0.3, mz - nz * 0.3, ring)) { if (!ccw) { nx = -nx; nz = -nz; } }
    out.push({ i, a, b, len, n: [nx, nz], m: [mx, mz] });
  }
  return out;
}

function isLandmark(b, rules, ring) {
  if (b.n && rules.names.has(b.n)) return true;
  const c = ring ? G.centroid(ring) : b.o;
  return rules.areas.some(a => Math.hypot(c[0] - a.x, c[1] - a.z) < a.r);
}

module.exports = { ROOT, loadLod2, landmarkRules, buildingId, footprint, facades, isLandmark };
