// Amtliche Baumstandorte (seit 30.12.2026, PROJEKT.md 7.12): data/baeume.js (Innenstadt, Abdeckung, Anzahlen) und je
// Umland-Kachel data/baeume/{i}_{j}.bin, erzeugt von tools/convert-trees.js (Format dort beschrieben).
// Quelle: Bayerische Vermessungsverwaltung (CC BY 4.0). ?baeume=0 → Bäume wie bisher aus OSM und Zufall.
'use strict';

const TreeData = {
  M: window.COBURG_TREES && !/[?&]baeume=0\b/.test(location.search) ? window.COBURG_TREES : null,
  cache: new Map(),      // 'i,j' → { u: Uint32Array | null, state: 'lädt' | 'da' | 'fehlt', t }
  masks: new Map(),
  // Anteil des Waldes je Stufe: auf schwächeren Geräten dünner (die Bäume sind größer als früher); frei stehende immer alle
  WOOD: { voll: 1, mobil: 0.5, leicht: 0.4 }[(window.QUALITY || {}).level] || 1,
  skip(v) { return this.WOOD < 1 && v >>> 30 === 1 && (Math.imul(v, 2654435761) >>> 16 & 255) >= this.WOOD * 256; },
  has(i, j) { return !!this.M && this.M.tiles[i + ',' + j] !== undefined && location.protocol !== 'file:'; },
  // Kachel anfordern; liefert den Eintrag oder null, wenn es für sie keine Daten gibt
  request(i, j, done) {
    if (!this.has(i, j)) return null;
    const k = i + ',' + j;
    let e = this.cache.get(k);
    if (!e) {
      if (this.cache.size > 260) for (const [q, v] of this.cache) { if (this.cache.size <= 200) break; if (v.state !== 'lädt') this.cache.delete(q); }
      this.cache.set(k, e = { u: null, state: 'lädt', cbs: [] });
      if (!this.M.tiles[k]) { e.state = 'da'; e.u = new Uint32Array(0); }
      else fetch(`data/baeume/${i}_${j}.bin`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(b => { if (b.byteLength !== this.M.tiles[k] * 4) throw new Error('Länge'); e.u = new Uint32Array(b); e.state = 'da'; })
        .catch(err => { console.warn('Bäume', k, err.message); e.state = 'fehlt'; })
        .then(() => { for (const f of e.cbs.splice(0)) f(e); });
    }
    if (done && e.state === 'lädt') e.cbs.push(done);
    return e;
  },
  // Gibt es an dieser Stelle Daten (Bayern) oder nicht (Thüringen)? fx, fz: Lage in der Kachel 0…1
  covered(i, j, fx, fz) {
    const k = i + ',' + j;
    let m = this.masks.get(k);
    if (m === undefined) {
      const s = this.M && this.M.mask[k];
      m = s ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : null;
      this.masks.set(k, m);
    }
    if (!m) return true;
    const c = Math.max(0, Math.min(31, Math.floor(fx * 32))), r = Math.max(0, Math.min(31, Math.floor(fz * 32))), b = r * 32 + c;
    return !!(m[b >> 3] & 1 << (b & 7));
  },
  // Einträge entpacken: [x, z, Höhe (m), Art 0 frei, 1 Wald, 2 Nadelbaum, 3 Laubbaum]
  decode(u, k, x0, z0, tw, th) {
    const v = u[k];
    return [x0 + ((v & 4095) + 0.5) / 4096 * tw, z0 + ((v >>> 12 & 4095) + 0.5) / 4096 * th, 5 + (v >>> 24 & 63) * 0.75, v >>> 30];
  },
  // Innenstadt: alle Bäume; grid = data/region.js grid mit meta.tileCells
  core(R) {
    if (!this.M || !R) return null;
    const G = R.grid, tw = G.stepX * R.meta.tileCells, th = G.stepZ * R.meta.tileCells, out = [];
    for (const k in this.M.core) {
      const [i, j] = k.split(',').map(Number), u = new Uint32Array(Uint8Array.from(atob(this.M.core[k]), c => c.charCodeAt(0)).buffer);
      for (let n = 0; n < u.length; n++) if (!this.skip(u[n])) out.push(this.decode(u, n, G.minX + i * tw, G.minZ + j * th, tw, th));
    }
    return out;
  },
  // Nadelbaum? Laut OSM, sonst im Wald in Beständen (≈ 200 m große Flecken), frei stehend selten
  conifer(x, z, kind) {
    if (kind >= 2) return kind === 2;
    const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = h - Math.floor(h);
    return kind === 1 ? r < U.smoothstep(0.3, 0.7, U.vnoise(x / 190 + 40, z / 190 + 70)) * 0.8 + 0.08 : r < 0.1;
  },
  // Maßstab [Breite, Höhe] einer Form (Geometrie ab y = 0) für die gemessene Baumhöhe; die Kronenbreite steht nicht in den
  // Daten und wird aus der Höhe geschätzt, die Form höchstens auf das Doppelte gestreckt
  scale(geo, h, kind, needle) {
    if (!geo.userData.dim) { geo.computeBoundingBox(); const b = geo.boundingBox; geo.userData.dim = [(b.max.x - b.min.x + b.max.z - b.min.z) / 2, b.max.y]; }
    const [w, H] = geo.userData.dim, sy = h / H;
    const crown = needle ? 1.6 + h * 0.2 : kind === 1 ? 2.5 + h * 0.27 : 2.8 + h * 0.42;
    return [Math.max(crown / w, sy / 2), sy];
  },
};
