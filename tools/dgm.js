// Gemeinsame Leser für das Geländemodell der Bayerischen Vermessungsverwaltung (tools/fetch-dgm.js lädt die Kacheln).
// Ohne Fremdpakete: GeoTIFF (Float32, Streifen, ohne Kompression, LZW oder Deflate) und ZIP mit XYZ-Text.
//   const D = require('./dgm'); const H = D.open();      // DGM1, wo vorhanden, sonst DGM5
//   H.mean(E, N, r)   → mittlere Höhe (m ü. NN, DHHN2016) im Quadrat ±r m um den UTM-Punkt (E, N), oder null
//   H.at(E, N)        → Höhe am Punkt (bilinear), oder null
// Kacheln werden erst beim ersten Zugriff gelesen und bleiben im Speicher (DGM1 4 MB, DGM5 160 KB je Kachel).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RAW = path.join(__dirname, '..', 'data', 'raw');
const NODATA = -9999;

// ---------- TIFF ----------
function lzwDecode(src, outLen) {
  const out = new Uint8Array(outLen);
  let op = 0, bitPos = 0, codeLen = 9, prev = -1;
  const dict = []; // Einträge ab 258: [Vorgänger-Code, letztes Byte, Länge]
  const pre = new Int32Array(4096), last = new Uint8Array(4096), len = new Int32Array(4096), first = new Uint8Array(4096);
  for (let i = 0; i < 256; i++) { pre[i] = -1; last[i] = i; len[i] = 1; first[i] = i; }
  let next = 258;
  const read = () => {
    const byte = bitPos >> 3, sh = bitPos & 7;
    if (byte >= src.length) return 257;
    const v = ((src[byte] << 16) | ((src[byte + 1] || 0) << 8) | (src[byte + 2] || 0)) >> (24 - sh - codeLen);
    bitPos += codeLen;
    return v & ((1 << codeLen) - 1);
  };
  const emit = code => {   // schreibt den Eintrag code rückwärts
    const l = len[code];
    let p = op + l - 1, c = code;
    while (c >= 0 && p >= op) { if (p < outLen) out[p] = last[c]; p--; c = pre[c]; }
    op += l;
  };
  for (;;) {
    const code = read();
    if (code === 257) break;
    if (code === 256) { codeLen = 9; next = 258; prev = -1; continue; }
    if (prev < 0) { emit(code); prev = code; continue; }
    if (code < next) {
      emit(code);
      pre[next] = prev; last[next] = first[code]; len[next] = len[prev] + 1; first[next] = first[prev];
    } else {   // KwKwK
      pre[next] = prev; last[next] = first[prev]; len[next] = len[prev] + 1; first[next] = first[prev];
      emit(next);
    }
    next++;
    // TIFF-LZW erhöht die Codelänge einen Code früher ("early change")
    if (next + 1 >= (1 << codeLen) && codeLen < 12) codeLen++;
    prev = code;
    if (op >= outLen) break;
  }
  void dict;
  return out;
}

function readTiff(file) {
  const b = fs.readFileSync(file);
  const le = b.toString('latin1', 0, 2) === 'II';
  const u16 = o => le ? b.readUInt16LE(o) : b.readUInt16BE(o), u32 = o => le ? b.readUInt32LE(o) : b.readUInt32BE(o);
  const f64 = o => le ? b.readDoubleLE(o) : b.readDoubleBE(o);
  const ifd = u32(4), n = u16(ifd), tags = {};
  const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12, tag = u16(e), type = u16(e + 2), cnt = u32(e + 4);
    const bytes = (SZ[type] || 1) * cnt, off = bytes > 4 ? u32(e + 8) : e + 8, vals = [];
    for (let k = 0; k < cnt; k++) {
      const o = off + k * (SZ[type] || 1);
      vals.push(type === 3 ? u16(o) : type === 4 ? u32(o) : type === 12 ? f64(o) : type === 2 ? b[o] : u32(o));
    }
    tags[tag] = vals;
  }
  const W = tags[256][0], H = tags[257][0], comp = (tags[259] || [1])[0], pred = (tags[317] || [1])[0];
  const bps = (tags[258] || [32])[0], fmt = (tags[339] || [3])[0];
  if (bps !== 32 || fmt !== 3) throw new Error(file + ': nur Float32 wird gelesen');
  if (tags[322]) throw new Error(file + ': gekachelte TIFFs werden nicht gelesen');
  const offs = tags[273], cnts = tags[279], rps = (tags[278] || [H])[0];
  const data = new Float32Array(W * H), dv = new DataView(data.buffer);
  for (let s = 0; s < offs.length; s++) {
    const rows = Math.min(rps, H - s * rps), need = rows * W * 4, raw = b.subarray(offs[s], offs[s] + cnts[s]);
    let px = comp === 1 ? raw : comp === 5 ? lzwDecode(raw, need) : comp === 8 || comp === 32946 ? zlib.inflateSync(raw) : null;
    if (!px) throw new Error(file + ': Kompression ' + comp + ' unbekannt');
    if (pred === 3) throw new Error(file + ': Gleitkomma-Prädiktor wird nicht gelesen');
    const o0 = s * rps * W * 4;
    for (let i = 0; i < need; i += 4) dv.setUint32(o0 + i, le ? (px[i] | px[i + 1] << 8 | px[i + 2] << 16 | px[i + 3] << 24) >>> 0 : (px[i] << 24 | px[i + 1] << 16 | px[i + 2] << 8 | px[i + 3]) >>> 0, true);
  }
  // Lage: ModelTiepoint (33922) und ModelPixelScale (33550)
  const tp = tags[33922], sc = tags[33550];
  return { W, H, x0: tp[3], y0: tp[4], sx: sc[0], sy: sc[1], data };
}

// ---------- ZIP mit XYZ ----------
function readZipText(file) {
  const b = fs.readFileSync(file);
  // Zentralverzeichnis (zuverlässige Größen auch bei Datendeskriptor)
  let eocd = b.length - 22;
  while (eocd > 0 && b.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  const cd = b.readUInt32LE(eocd + 16);
  const method = b.readUInt16LE(cd + 10), csize = b.readUInt32LE(cd + 20), lho = b.readUInt32LE(cd + 42);
  const nl = b.readUInt16LE(lho + 26), xl = b.readUInt16LE(lho + 28), start = lho + 30 + nl + xl;
  const raw = b.subarray(start, start + csize);
  return (method === 8 ? zlib.inflateRawSync(raw) : raw).toString('latin1');
}

function readXyz5(file) {
  // 5-m-Raster, Zellmitten bei Ost/Nord + 2,5 + 5k; als Raster mit Nordkante oben
  const txt = readZipText(file), m = /(\d+)_(\d+)\./.exec(path.basename(file));
  const E0 = +m[1] * 1000, N0 = +m[2] * 1000, W = 200, H = 200, data = new Float32Array(W * H).fill(NODATA);
  for (const line of txt.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p.length < 3) continue;
    const c = Math.floor((+p[0] - E0) / 5), r = Math.floor((N0 + 1000 - +p[1]) / 5);
    if (c >= 0 && c < W && r >= 0 && r < H) data[r * W + c] = +p[2];
  }
  return { W, H, x0: E0, y0: N0 + 1000, sx: 5, sy: 5, data };
}

// ---------- Zugriff ----------
function open(opts = {}) {
  const sets = [];
  for (const [dir, res, reader, ext] of [['dgm1', 1, readTiff, '.tif'], ['dgm5', 5, readXyz5, '.zip']]) {
    if (opts.only && opts.only !== dir) continue;
    const d = path.join(RAW, dir);
    const names = fs.existsSync(d) ? new Set(fs.readdirSync(d).filter(f => f.endsWith(ext))) : new Set();
    sets.push({ dir: d, res, reader, ext, names, cache: new Map() });
  }
  const tile = (S, ek, nk) => {
    const key = ek + '_' + nk;
    if (S.cache.has(key)) return S.cache.get(key);
    const t = S.names.has(key + S.ext) ? S.reader(path.join(S.dir, key + S.ext)) : null;
    S.cache.set(key, t);
    return t;
  };
  // Rohwert der feinsten Quelle an (E, N): Zellwert (ohne Interpolation)
  const cell = (E, N) => {
    for (const S of sets) {
      const t = tile(S, Math.floor(E / 1000), Math.floor(N / 1000));
      if (!t) continue;
      const c = Math.floor((E - t.x0) / t.sx), r = Math.floor((t.y0 - N) / t.sy);
      if (c < 0 || c >= t.W || r < 0 || r >= t.H) continue;
      const v = t.data[r * t.W + c];
      if (v > -1000) return v;
    }
    return null;
  };
  return {
    sets,
    cell,
    // Mittel im Quadrat ±r (Schritt nach Auflösung der Quelle; mindestens 1 m)
    mean(E, N, r) {
      const st = Math.max(1, Math.min(r / 3, 5));
      let s = 0, n = 0;
      for (let dy = -r; dy <= r + 1e-6; dy += st) for (let dx = -r; dx <= r + 1e-6; dx += st) {
        const v = cell(E + dx, N + dy);
        if (v !== null) { s += v; n++; }
      }
      return n ? s / n : null;
    },
    at(E, N) {
      const v = [cell(E - 0.5, N - 0.5), cell(E + 0.5, N - 0.5), cell(E - 0.5, N + 0.5), cell(E + 0.5, N + 0.5)].filter(x => x !== null);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    },
    drop() { for (const S of sets) S.cache.clear(); },
  };
}

module.exports = { open, readTiff, readXyz5, NODATA };
