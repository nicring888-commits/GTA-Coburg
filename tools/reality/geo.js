// PROJECT COBURG REALITY – gemeinsame Geometrie: Weltkoordinaten (x Ost, z Süd, Meter ab Marktplatz) <-> Länge/Breite.
// Gleiche Projektion wie tools/convert.js und tools/convert-lod2.js.
'use strict';
const { ORIGIN } = require('../config');

const M_LAT = 110540;
const M_LON = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);

const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * M_LON, -(lat - ORIGIN.lat) * M_LAT];
const toLatLon = (x, z) => [ORIGIN.lat - z / M_LAT, ORIGIN.lon + x / M_LON];

// Kompasswinkel (Grad, im Uhrzeigersinn ab Nord) <-> Richtung in Weltkoordinaten
const dirOfCompass = deg => { const a = deg * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; };
const compassOf = (dx, dz) => ((Math.atan2(dx, -dz) * 180 / Math.PI) + 360) % 360;
const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

function pointInRing(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function centroid(r) { let x = 0, z = 0; for (const p of r) { x += p[0]; z += p[1]; } return [x / r.length, z / r.length]; }

// Abstand Punkt -> Strecke, dazu der nächste Punkt
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  const qx = a[0] + t * dx, qz = a[1] + t * dz;
  return { d: Math.hypot(px - qx, pz - qz), q: [qx, qz], t };
}
function polyDist(px, pz, line) {
  let best = { d: Infinity };
  for (let i = 0; i < line.length - 1; i++) { const r = segDist(px, pz, line[i], line[i + 1]); if (r.d < best.d) best = r; }
  return best;
}
// Schneiden sich die Strecken p1-p2 und p3-p4 (echte Kreuzung, Endpunkte mit kleiner Toleranz ausgenommen)?
function segCross(p1, p2, p3, p4, eps = 1e-3) {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-12) return false;
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  return t > eps && t < 1 - eps && u > eps && u < 1 - eps;
}

module.exports = { toXZ, toLatLon, dirOfCompass, compassOf, angDiff, pointInRing, ringArea, centroid, segDist, polyDist, segCross };
