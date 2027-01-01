// Modelle für den Marktplatz (seit v3.36.0, js/market.js): formt Prinz-Albert-Denkmal und Taube aus Abstandsfunktionen
// (weich verschmolzene Körper) und schreibt sie als GLB. Nur beim Entwickeln nötig, das Spiel lädt die fertigen Dateien.
//   node tools/markt-modelle.mjs <ausgabeordner>
// Danach vereinfachen (@gltf-transform/cli): gltf-transform simplify albert-roh.glb … --ratio 0.1 --error 0.002
// Das Denkmal ist nach der Beschreibung in recherche/referenz-coburg.md frei geformt (Bronzefigur im Ornat), kein Abguss.
import fs from 'node:fs';
import path from 'node:path';

const len = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = len(a, b, d), k1 = len(a / r[0], b / r[1], d / r[2]); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(...r); };
const cap = (x, y, z, a, b, r1, r2 = r1) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
  return len(x - a[0] - ux * t, y - a[1] - uy * t, z - a[2] - uz * t) - mix(r1, r2, t); };

// Figur 1,83 m hoch, Blick +z
function albert(x, y, z) {
  // Beine: Standbein links, Spielbein rechts leicht vor
  let d = smin(cap(x, y, z, [0.1, 0.5, 0], [0.09, 0.94, 0], 0.07, 0.095), cap(x, y, z, [0.11, 0.07, -0.02], [0.1, 0.5, 0], 0.052, 0.072), 0.03);
  d = smin(d, smin(cap(x, y, z, [-0.12, 0.5, 0.1], [-0.09, 0.94, 0.01], 0.07, 0.095), cap(x, y, z, [-0.14, 0.07, 0.07], [-0.12, 0.5, 0.1], 0.052, 0.072), 0.03), 0.02);
  for (const [a, b] of [[[0.11, 0.045, -0.03], [0.15, 0.035, 0.15]], [[-0.14, 0.045, 0.06], [-0.2, 0.035, 0.23]]]) d = smin(d, cap(x, y, z, a, b, 0.046, 0.04), 0.03);
  // Stulpen der Stiefel
  for (const c of [[0.103, 0.47, 0], [-0.121, 0.47, 0.097]]) d = Math.min(d, smax(len(x - c[0], z - c[2]) - 0.083, Math.abs(y - c[1]) - 0.02, 0.01));
  // Rock (Gehrock bis übers Knie, vorn geschlitzt), Rumpf, Schultern
  const a = Math.atan2(x, z), rho = len(x / 1.12, (z - 0.005) / 0.94);
  const skirt = smax(Math.abs(rho - mix(0.235, 0.155, clamp((y - 0.6) / 0.45, 0, 1)) - 0.008 * Math.sin(a * 11)) - 0.014, Math.max(y - 1.06, 0.6 - y), 0.02);
  d = smin(d, smax(skirt, 0.05 - Math.abs(x) - Math.max(0, -z) * 3, 0.02), 0.015);
  let t = smin(ell(x, y, z, [0, 1.04, 0], [0.165, 0.16, 0.125]), ell(x, y, z, [0, 1.3, 0.005], [0.2, 0.2, 0.138]), 0.1);
  t = smin(t, cap(x, y, z, [-0.18, 1.45, -0.01], [0.18, 1.45, -0.01], 0.068), 0.07);
  d = smin(d, t, 0.03);
  d = Math.min(d, smax(Math.abs(len(x / 1.2, z / 0.94) - 0.142) - 0.014, Math.abs(y - 1.06) - 0.022, 0.008));                 // Gürtel
  d = Math.min(d, smax(Math.abs(t) - 0.013, Math.abs(x * 0.62 + (y - 1.25) * 0.78) - 0.028, 0.008));                         // Schärpe
  for (let i = 0; i < 5; i++) d = Math.min(d, ell(x, y, z, [0.028, 1.13 + i * 0.065, 0.142 - Math.abs(i - 2.5) * 0.004], [0.011, 0.011, 0.01]));   // Knöpfe
  // Ordenskette über den Schultern
  const kx = Math.abs(x), ky = 1.45 - kx * 0 - (0.16 - kx) * 1.25; if (kx < 0.17 && z > 0) d = Math.min(d, smax(Math.abs(t) - 0.016, Math.abs(y - ky) - 0.013 - 0.007 * Math.sin(kx * 190), 0.006));
  d = Math.min(d, ell(x, y, z, [0, 1.215, 0.15], [0.026, 0.034, 0.014]));
  // Kopf
  let h = smin(ell(x, y, z, [0, 1.715, 0.005], [0.078, 0.098, 0.094]), ell(x, y, z, [0, 1.655, 0.038], [0.055, 0.056, 0.06]), 0.04);
  h = smin(h, cap(x, y, z, [0, 1.71, 0.098], [0, 1.672, 0.118], 0.01, 0.0145), 0.016);                                        // Nase
  h = smin(h, cap(x, y, z, [-0.034, 1.722, 0.088], [0.034, 1.722, 0.088], 0.0115), 0.018);                                   // Brauen
  for (const e of [-1, 1]) { h = smax(h, -ell(x, y, z, [e * 0.031, 1.702, 0.101], [0.0165, 0.0115, 0.014]), 0.008); h = smin(h, ell(x, y, z, [e * 0.031, 1.702, 0.083], [0.0115, 0.009, 0.0105]), 0.003);
    h = smin(h, ell(x, y, z, [e * 0.08, 1.695, 0], [0.011, 0.027, 0.018]), 0.008); h = smin(h, ell(x, y, z, [e * 0.066, 1.655, 0.036], [0.017, 0.042, 0.026]), 0.014);   // Ohren, Backenbart
    h = smin(h, cap(x, y, z, [e * 0.005, 1.653, 0.104], [e * 0.034, 1.645, 0.088], 0.0095, 0.006), 0.006); }                   // Schnurrbart
  h = smin(h, ell(x, y, z, [0, 1.626, 0.09], [0.017, 0.007, 0.01]), 0.008);
  const lock = 0.0045 * Math.sin(x * 120 + y * 40) * Math.sin(z * 90 + y * 70);
  h = smin(h, smax(ell(x, y, z, [0.004, 1.738, -0.014], [0.09, 0.097, 0.1]) + lock, z - 0.055 - (1.79 - y) * -0.45, 0.02), 0.012);   // Haar
  d = smin(d, cap(x, y, z, [0, 1.49, -0.01], [0, 1.63, 0.005], 0.06, 0.052), 0.03); d = smin(d, h, 0.012);
  d = Math.min(d, smax(Math.abs(len(x, z + 0.004) - 0.069) - 0.01, Math.abs(y - 1.552) - 0.036, 0.008));                      // Stehkragen
  // Arme: rechts mit Schriftrolle nach vorn, links den Mantel haltend
  let ar = smin(cap(x, y, z, [-0.225, 1.435, -0.01], [-0.335, 1.175, 0.0], 0.066, 0.054), cap(x, y, z, [-0.335, 1.175, 0.0], [-0.235, 1.1, 0.215], 0.053, 0.037), 0.025);
  ar = smin(ar, ell(x, y, z, [-0.22, 1.095, 0.25], [0.034, 0.042, 0.045]), 0.018);
  ar = Math.min(ar, cap(x, y, z, [-0.3, 1.04, 0.255], [-0.115, 1.165, 0.265], 0.02));
  let al = smin(cap(x, y, z, [0.225, 1.435, -0.01], [0.33, 1.17, -0.03], 0.066, 0.054), cap(x, y, z, [0.33, 1.17, -0.03], [0.265, 0.98, 0.115], 0.053, 0.037), 0.025);
  al = smin(al, ell(x, y, z, [0.255, 0.945, 0.14], [0.034, 0.045, 0.036]), 0.018);
  const fold = 0.004 * Math.sin(y * 85 + x * 50); d = smin(d, ar + fold, 0.025); d = smin(d, al + fold, 0.025);
  for (const e of [-1, 1]) d = smin(d, ell(x, y, z, [e * 0.225, 1.49, -0.008], [0.072, 0.024, 0.06]), 0.01);                   // Epauletten
  // Mantel: von den Schultern bis zum Boden, hinten und seitlich, mit Falten, auf der linken Seite nach vorn gezogen
  const q = clamp((1.49 - y) / 1.47, 0, 1), back = Math.atan2(x, -(z + 0.02)), open = 1.62 + 0.28 * q + (x > 0 ? 0.3 * Math.sin(q * 3.1) : 0);
  const R = (0.245 + 0.14 * q + 0.1 * q * q * q) * (1 - 0.22 * Math.cos(back) ** 2 * (1 - q)) + (0.006 + 0.026 * q) * Math.sin(back * 9 + 0.9 * Math.sin(y * 3)) + 0.008 * q * Math.sin(back * 21 + y * 4);
  const r2 = len(x, (z + 0.02) / 0.9), m = smax(Math.abs(r2 - R) * 0.82 - 0.017, smax((Math.abs(back) - open) * r2, Math.max(0.02 - y, y - 1.5), 0.02), 0.02);
  d = smin(d, m, 0.014);
  d = smin(d, smax(Math.abs(len(x / 1.5, (z + 0.02) / 1.02) - 0.155) - 0.03 - 0.005 * Math.sin(back * 26), Math.abs(y - 1.5 - 0.05 * clamp(-z * 4, 0, 1) + Math.max(0, len(x / 1.5, z) - 0.09) * 0.55) - 0.03, 0.03), 0.018);   // Pelzkragen
  // Baumstumpf mit Büchern als Stütze, Standplatte
  d = smin(d, smax(len(x - 0.24, z + 0.14) - 0.085 - 0.01 * Math.sin(Math.atan2(z + 0.14, x - 0.24) * 7), y - 0.6, 0.02), 0.03);
  return Math.min(d, smax(Math.max(Math.abs(x) - 0.42, Math.abs(z) - 0.4), Math.abs(y - 0.005) - 0.022, 0.015));
}

// Taube ohne Kopf: Länge etwa 32 cm, Blick +z, Füße bei y = 0
function taube(x, y, z) {
  let d = smin(ell(x, y, z, [0, 0.145, 0], [0.058, 0.056, 0.1]), ell(x, y, z, [0, 0.165, 0.06], [0.05, 0.06, 0.055]), 0.03);
  d = smin(d, cap(x, y, z, [0, 0.185, 0.085], [0, 0.245, 0.125], 0.036, 0.025), 0.03);
  d = smin(d, ell(x, y, z, [0, 0.128, -0.14], [0.032 + Math.max(0, -z - 0.1) * 0.22, 0.011, 0.085]), 0.022);
  for (const e of [-1, 1]) { d = smin(d, ell(x, y, z, [e * 0.05, 0.15, -0.03], [0.014, 0.042, 0.105]), 0.007); const s = Math.abs(x);
    d = Math.min(d, cap(s, y, z, [0.025, 0.1, 0.005], [0.028, 0.008, 0.012], 0.006, 0.0042)); for (const t of [-0.7, 0, 0.7]) d = Math.min(d, cap(s, y, z, [0.028, 0.006, 0.012], [0.028 + t * 0.03, 0.005, 0.045 - Math.abs(t) * 0.012], 0.004, 0.003)); d = Math.min(d, cap(s, y, z, [0.028, 0.006, 0.012], [0.028, 0.005, -0.012], 0.004, 0.003)); }
  return d;
}
const kopf = (x, y, z) => { let d = smin(ell(x, y, z, [0, 0, 0], [0.024, 0.026, 0.031]), cap(x, y, z, [0, -0.012, -0.006], [0, -0.04, -0.016], 0.023, 0.026), 0.02);
  d = smin(d, cap(x, y, z, [0, -0.003, 0.028], [0, -0.01, 0.05], 0.0065, 0.0032), 0.005); d = smin(d, ell(x, y, z, [0, 0.003, 0.034], [0.005, 0.004, 0.006]), 0.003); return Math.min(d, ell(Math.abs(x), y, z, [0.0215, 0.005, 0.009], [0.005, 0.005, 0.005])); };

// Oberfläche als Netz (Surface Nets), Normalen aus dem Gefälle der Funktion
function netz(f, lo, hi, s, farbe) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map(q => V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); let m = 0, p = [0, 0, 0];
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); m++; p[0] += mix(a & 1, b & 1, t); p[1] += mix(a >> 1 & 1, b >> 1 & 1, t); p[2] += mix(a >> 2, b >> 2, t); }
    if (!m) continue;
    const P = [lo[0] + (i + p[0] / m) * s, lo[1] + (j + p[1] / m) * s, lo[2] + (k + p[2] / m) * s], e = s * 0.5;
    const g = [f(P[0] + e, P[1], P[2]) - f(P[0] - e, P[1], P[2]), f(P[0], P[1] + e, P[2]) - f(P[0], P[1] - e, P[2]), f(P[0], P[1], P[2] + e) - f(P[0], P[1], P[2] - e)], l = len(...g) || 1;
    id[at(i, j, k)] = pos.length / 3; pos.push(...P); nor.push(g[0] / l, g[1] / l, g[2] / l); col.push(...farbe(P, g.map(v => v / l), f), 1);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = V[at(i, j, k)] < 0;
    if (v !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v); }
  return { pos, nor, col, idx };
}
function glb(datei, g, mat) {
  const teile = [new Float32Array(g.pos), new Float32Array(g.nor), new Float32Array(g.col), new Uint32Array(g.idx)], roh = Buffer.concat(teile.map(t => Buffer.from(t.buffer))), mn = [0, 1, 2].map(a => Infinity), mx = mn.map(() => -Infinity);
  for (let i = 0; i < g.pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], Math.fround(g.pos[i])); mx[i % 3] = Math.max(mx[i % 3], Math.fround(g.pos[i])); }
  let o = 0; const bv = teile.map(t => { const v = { buffer: 0, byteOffset: o, byteLength: t.byteLength }; o += t.byteLength; return v; }), n = g.pos.length / 3;
  const js = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'tools/markt-modelle.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'main' }], buffers: [{ byteLength: roh.length }], bufferViews: bv, materials: [mat],
    accessors: [{ bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx }, { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: n, type: 'VEC4' }, { bufferView: 3, componentType: 5125, count: g.idx.length, type: 'SCALAR' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }] })), pad = Buffer.alloc((4 - js.length % 4) % 4, 32), h = Buffer.alloc(20), b = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + pad.length + roh.length, 8); h.writeUInt32LE(js.length + pad.length, 12); h.write('JSON', 16); b.writeUInt32LE(roh.length, 0); b.write('BIN\0', 4);
  fs.writeFileSync(datei, Buffer.concat([h, js, pad, b, roh])); console.log(datei, n, 'Punkte', g.idx.length / 3, 'Dreiecke');
}
const aus = process.argv[2] || '.'; fs.mkdirSync(aus, { recursive: true });
// Bronze: blanke dunkle Kanten, grüne Patina oben und in Falten (Verdeckung aus der Abstandsfunktion geschätzt)
const bronze = (p, n, f) => { const d = 0.05, ao = clamp(f(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d) / d, 0, 1), r = Math.sin(p[1] * 31 + p[0] * 17) * Math.sin(p[2] * 23 - p[1] * 9) * 0.5 + 0.5, g = clamp(0.3 + n[1] * 0.35 + (1 - ao) * 0.35 + r * 0.25, 0, 1);
  return [0.07, 0.065, 0.045].map((v, i) => mix(v, [0.13, 0.25, 0.19][i], g) * mix(0.45, 1, ao)); };
glb(path.join(aus, 'albert-roh.glb'), netz(albert, [-0.58, -0.03, -0.56], [0.58, 1.86, 0.45], 0.0085, bronze), { name: 'bronze', pbrMetallicRoughness: { metallicFactor: 0.55, roughnessFactor: 0.5 } });
const feder = (p, n) => { const [x, y, z] = p, s = Math.abs(x); let c = [0.33, 0.36, 0.42]; if (y < 0.095) c = [0.45, 0.12, 0.09]; else if (z > 0.045 && y > 0.14) c = [0.17, 0.25 + 0.06 * Math.sin(y * 90), 0.24]; else if (s > 0.045 && (Math.abs(z + 0.06) < 0.01 || Math.abs(z + 0.095) < 0.012)) c = [0.04, 0.045, 0.055]; else if (z < -0.19) c = [0.06, 0.065, 0.08]; return c; };
glb(path.join(aus, 'taube-roh.glb'), netz(taube, [-0.09, -0.01, -0.25], [0.09, 0.29, 0.18], 0.004, feder), { name: 'feder', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.7 } });
glb(path.join(aus, 'taubenkopf-roh.glb'), netz(kopf, [-0.04, -0.08, -0.06], [0.04, 0.04, 0.07], 0.0025, p => p[2] > 0.034 ? [0.12, 0.11, 0.1] : Math.abs(p[0]) > 0.0228 && p[2] > 0.004 && p[2] < 0.0145 && Math.abs(p[1] - 0.005) < 0.0045 ? [0.6, 0.18, 0.03] : p[1] < -0.02 ? [0.09, 0.2, 0.16] : [0.16, 0.19, 0.24]), { name: 'feder', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.7 } });
