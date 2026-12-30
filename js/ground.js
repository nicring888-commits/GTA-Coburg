// Realistische Bodenflächen (seit v3.35.0, PROJEKT.md 7.11): ersetzt das unscharfe Luftbild auf dem Boden der Innenstadt
// (js/world.js, addDetail) und der Orte im Landkreis (js/landscape.js, terrainMaterial) durch echte Materialien.
//
// 1. Nutzungskarte je Kachel (GroundKit.paint): aus OSM-Flächen, Plätzen, Gleisen und der Altstadt gemalt, vier Kanäle:
//      r  Bewuchs: 0 sicher befestigt … 0,5 das Luftbild entscheidet … 1 sicher Gras
//      g  Pflege: 0 gemähter Rasen … 1 Wiese
//      b  Art des unbewachsenen Bodens: 0 Erde, 0,25 Schotter, 0,5 Asphalt, 0,75 Betonpflaster, 1 Naturstein (Plätze)
//      a  zuständig: 0 = Fläche behält ihr Material (Äcker, Wiesen und Wald im Landkreis; nur unscharfe Foto-Reste am Rand
//         werden ersetzt), 1 = neuer Boden
// 2. Materialien (GroundKit.textures): sechs kachelbare Oberflächen als Texturstapel (Farbe + Höhe, dahinter Normale +
//    Verdeckung), ein einziger Textur-Platz im Shader. Vorlage sind CC0-Fototexturen (assets/boden/, aufbereitet mit
//    tools/boden-texturen.py); fehlt eine, bleibt die selbst gemalte Fassung. ?bodentex=0 zeigt nur die gemalten.
// 3. Bodenshader (GroundKit.GLSL, groundSurf): Das Luftbild wird nur noch auf 2–10 m weichgezeichnet gelesen, als Hinweis
//    (grün oder grau?) und leichter Farbton. Ab 450 m Abstand blendet es wieder ein (dort ist es nicht unscharf und passt
//    zu den fernen Kacheln).
// ?boden=0 schaltet zum Vergleich auf den alten Boden zurück.
'use strict';

const GROUND = {
  cityPx: 1,            // Nutzungskarte der Innenstadt (Pixel je Meter)
  regionPx: 1024,       // Nutzungskarte je Landkreis-Kachel (≈ 1 m je Pixel); mobil/leicht halb so fein
  texS: 1024,           // Kantenlänge der Materialtexturen
  layers: 6,            // Rasen, Wiese, Erde, Schotter, Asphalt, Betonpflaster
  tile: [1.8, 2.0, 2.2, 2.0, 2.1, 2.0],   // Kachelgröße in m
  photo: ['rasen', 'wiese', 'erde', 'kies', 'asphalt', 'pflaster'],   // Fototexturen assets/boden/ je Ebene (null = selbst gemalt)
  range: 3,             // Texturwerte sind Vielfache der mittleren Farbe (0…3), als Wurzel gespeichert
  farA: 450, farB: 1100,
};
// Nutzung je OSM-Fläche: [Bewuchs, Pflege, Bodenart, zuständig]; in der Innenstadt (kein Landkreis-Material) gilt CITY
const GROUND_USE = {
  residential: [0.66, 0.35, 0.75, 1], farmyard: [0.42, 0.75, 0.25, 1], farmland: [0.92, 1, 0, 0], meadow: [0.95, 1, 0, 0],
  grass: [0.95, 0.4, 0, 1], park: [0.9, 0.12, 0.25, 1], cemetery: [0.8, 0.2, 0.25, 1], orchard: [0.95, 0.9, 0, 0],
  allotments: [0.72, 0.5, 0, 1], pitch: [0.72, 0, 0.5, 1], sport: [0.6, 0.1, 0.75, 1], playground: [0.66, 0.2, 0, 1],
  scrub: [0.92, 1, 0, 0], forest: [0.8, 1, 0, 0], construction: [0.25, 0.8, 0, 1], industrial: [0.36, 0.7, 0.5, 1],
  commercial: [0.36, 0.25, 0.5, 1], parking: [0.12, 0.3, 0.5, 1], yard: [0.32, 0.2, 0.75, 1], trackSport: [0.05, 0, 0.5, 1],
  pool: [0.2, 0, 0.75, 0], water: [0.55, 0.9, 0, 0], river: [0.55, 0.9, 0, 0],
};
const GROUND_CITY = {
  farmland: [0.55, 1, 0, 1], meadow: [0.98, 1, 0, 1], orchard: [0.95, 0.9, 0, 1], scrub: [0.85, 1, 0, 1], forest: [0.56, 1, 0, 1],
  water: [0.7, 0.9, 0, 1], pool: [0.3, 0, 0.75, 1],
};
const GROUND_OPEN = [0.88, 0.9, 0.25, 1];        // ohne Flächenangabe: Wiese und Wegränder
const GROUND_ORDER = ['residential', 'commercial', 'industrial', 'farmyard', 'farmland', 'meadow', 'grass', 'park', 'cemetery', 'orchard',
  'allotments', 'sport', 'pitch', 'playground', 'scrub', 'forest', 'construction', 'parking', 'yard', 'trackSport', 'pool', 'water', 'river'];

const GroundKit = {
  on: typeof location === 'undefined' || !/[?&]boden=0\b/.test(location.search),
  get low() { return typeof Mat !== 'undefined' && Mat.budget.level !== 'voll'; },

  // ---------- Nutzungskarte ----------
  // rect { x0, z0, x1, z1 }, W × H Pixel, o: { areas, city, alt (Altstadt-Rechteck), plazas, rails }. Gibt { data, W, H, tex }
  paint(world, rect, W, H, o) {
    const cv = document.createElement('canvas'), cw = document.createElement('canvas');
    cv.width = cw.width = W; cv.height = cw.height = H;
    // zwei Leinwände ohne Transparenz (Alpha würde die Farben vormultiplizieren): c = Bewuchs/Pflege/Art, m = zuständig
    const c = cv.getContext('2d', { willReadFrequently: true }), m = cw.getContext('2d', { willReadFrequently: true });
    const sx = W / (rect.x1 - rect.x0), sz = H / (rect.z1 - rect.z0);
    const css = u => `rgb(${Math.round(u[0] * 255)},${Math.round(u[1] * 255)},${Math.round(u[2] * 255)})`;
    c.fillStyle = css(GROUND_OPEN); c.fillRect(0, 0, W, H);
    m.fillStyle = '#fff'; m.fillRect(0, 0, W, H);
    for (const q of [c, m]) { q.setTransform(sx, 0, 0, sz, -rect.x0 * sx, -rect.z0 * sz); q.lineCap = q.lineJoin = 'round'; }
    const fill = (u, p, ho) => {
      c.fillStyle = css(u); world.pathPoly(c, p, ho); c.fill('evenodd');
      m.fillStyle = u[3] ? '#fff' : '#000'; world.pathPoly(m, p, ho); m.fill('evenodd');
    };
    const rank = k => GROUND_ORDER.indexOf(k);
    let alt = !o.alt;
    for (const a of o.areas.slice().sort((p, q) => rank(p.k) - rank(q.k))) {
      const u = (o.city && GROUND_CITY[a.k]) || GROUND_USE[a.k];
      if (!u) continue;
      if (!alt && a.k !== 'residential') { this.old(o.alt, fill); alt = true; }
      // jede Fläche etwas anders gepflegt (kein Garten und kein Park gleicht dem anderen)
      const h = (U.hashStr(a.k + a.p[0] + ',' + a.p[1]) % 100) / 100;
      // große Spielfelder sind Rasenplätze: kahle Stellen zeigen Erde statt Asphalt
      let kind = u[2];
      if (a.k === 'pitch') { let q = 0; const P = a.p, n = P.length; for (let i = 0; i < n; i += 2) q += P[i] * P[(i + 3) % n] - P[(i + 2) % n] * P[i + 1]; if (Math.abs(q) / 2 > 1500) kind = 0; }
      fill([u[0], U.clamp(u[1] + (u[1] > 0.02 && u[1] < 0.98 ? (h - 0.5) * 0.3 : 0), 0, 1), kind, u[3]], a.p, a.ho);
    }
    if (!alt) this.old(o.alt, fill);
    const line = (u, w, p) => { c.strokeStyle = css(u); c.lineWidth = w; world.pathLine(c, p); c.stroke(); m.strokeStyle = '#fff'; m.lineWidth = w; world.pathLine(m, p); m.stroke(); };
    for (const r of o.rails || []) line([0.05, 0.5, 0.25], 4.6, r);
    for (const r of o.plazas || []) {
      if (r.k === 'plazaArea') fill([0, 0, 1, 1], r.p, r.ho);
      else if (r.k === 'plaza') line([0, 0, 1], (r.w || 4) + 2.5, r.p);
    }
    const A = c.getImageData(0, 0, W, H).data, M = m.getImageData(0, 0, W, H).data;
    for (let i = 0; i < A.length; i += 4) A[i + 3] = M[i];
    // Bodenart ist eine Nummer (0, 64, 128, 191, 255): Mischwerte der Kantenglättung durch den Nachbarn ersetzen, sonst
    // läge zwischen Pflaster und Schotter ein Streifen Asphalt
    const pure = v => v === 0 || v === 64 || v === 128 || v === 191 || v === 255;
    for (let i = 2; i < A.length; i += 4) if (!pure(A[i])) {
      const up = i >= W * 4 ? A[i - W * 4] : 1, le = i >= 4 ? A[i - 4] : 1;
      A[i] = pure(le) && le !== up ? le : pure(up) ? up : Math.round(A[i] / 63.75) * 64 > 255 ? 255 : [0, 64, 128, 191, 255][Math.round(A[i] / 63.75)];
    }
    // … und kleine Flecken, deren Mischwert zufällig wie eine Art aussieht: häufigste Art der acht Nachbarn
    const L = W * 4, nb = [-L - 4, -L, -L + 4, -4, 4, L - 4, L, L + 4];
    for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1, i = (y * W + 1) * 4 + 2; x < W - 1; x++, i += 4) {
      const v = A[i];
      if (v === A[i - 4] && v === A[i + 4] && v === A[i - L] && v === A[i + L]) continue;
      let same = 0, best = v, bn = 0;
      for (const o of nb) { const q = A[i + o]; if (q === v) { same++; continue; } if (q === best) continue; let n = 0; for (const p of nb) if (A[i + p] === q) n++; if (n > bn) { bn = n; best = q; } }
      if (same < 3 && bn > same) A[i] = best;
    }
    const data = new Uint8Array(A.buffer);
    const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
    tex.repeat.y = -1; tex.offset.y = 1;    // nur WebGPU (NodeKit.mref liest mit Texturmatrix); im GLSL dreht groundUse selbst
    cv.width = cw.width = 1;
    return { data, W, H, tex, x0: rect.x0, z0: rect.z0, kx: sx, kz: sz };
  },
  // Altstadt: enge Höfe, überwiegend gepflastert, Grün nur, wo das Luftbild es deutlich zeigt
  old(b, fill) { fill([0.34, 0.15, 0.75, 1], [b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ]); },
  // Nutzung an einem Punkt (0..1), z. B. für den 3D-Bewuchs
  at(map, x, z, out) {
    const c = U.clamp(Math.floor((x - map.x0) * map.kx), 0, map.W - 1), r = U.clamp(Math.floor((z - map.z0) * map.kz), 0, map.H - 1), i = (r * map.W + c) * 4, d = map.data;
    out.veg = d[i] / 255; out.wild = d[i + 1] / 255; out.a = d[i + 3] / 255;
    return out;
  },
  // wie im Shader: Bewuchs aus Nutzung und Fotofarbe (photo: sRGB 0…1, ohne Foto zählt nur die Nutzung)
  vegAt(veg, photo, city) {
    if (!photo) return veg;
    const L = v => Math.pow(v, 2.2), r = L(photo[0]), g = L(photo[1]), b = L(photo[2]), lum = r * 0.3 + g * 0.6 + b * 0.1 + 0.004;
    const e = U.smoothstep(city ? -0.02 : -0.06, city ? 0.16 : 0.1, (g - Math.max(r, b) * 0.95) / lum), sure = U.smoothstep(0.012, 0.05, lum);
    return veg + (e - 0.5) * 0.85 * sure;
  },

  // ---------- Materialtexturen ----------
  // Fototexturen im Hintergrund laden. Sind sie vor dem ersten Gebrauch da, entfällt das Malen; sonst werden sie nachgereicht
  load() {
    if (!this.on || /[?&]bodentex=0\b/.test(location.search) || typeof createImageBitmap === 'undefined') return;
    const S = this.low ? GROUND.texS / 2 : GROUND.texS, end = (this.low ? '-512' : '') + '.webp';
    const read = async (name, h) => {
      const r = await fetch('assets/boden/' + name + end); if (!r.ok) throw new Error(r.status);
      const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' });
      if (b.width !== S || b.height !== h) throw new Error('Größe ' + b.width + '×' + b.height);
      const cv = document.createElement('canvas'); cv.width = S; cv.height = h;
      const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0); b.close();
      const d = c.getImageData(0, 0, S, h).data; cv.width = 1; return d;
    };
    this.loading = Promise.all(GROUND.photo.map(n => n && Promise.all([read(n, S), read(n + '_d', S * 4)]).catch(e => { console.warn('Bodentextur fehlt:', n, e.message); return null; })))
      .then(l => { this._photo = l; if (this._tex) { l.forEach((p, i) => p && this.applyPhoto(this._tex.image.data, i, p, S)); this._tex.needsUpdate = true; } });
  },
  applyPhoto(out, layer, [c, d], S) {
    const n = S * S * 4, A = layer * n, B = (layer + GROUND.layers) * n;
    for (let i = 0; i < n; i += 4) {
      out[A + i] = c[i]; out[A + i + 1] = c[i + 1]; out[A + i + 2] = c[i + 2]; out[A + i + 3] = d[i];
      out[B + i] = d[n + i]; out[B + i + 1] = d[2 * n + i]; out[B + i + 2] = d[3 * n + i]; out[B + i + 3] = 255;
    }
  },
  textures(renderer) {
    if (this._tex) return this._tex;
    const t0 = performance.now(), S = this.low ? GROUND.texS / 2 : GROUND.texS, N = GROUND.layers, rnd = U.rng(9127);
    const out = new Uint8Array(S * S * 4 * N * 2), n2 = S * S, ph = this._photo || [], need = i => !ph[i];
    ph.forEach((p, i) => p && this.applyPhoto(out, i, p, S));
    // nahtlos kachelbares Rauschen: n Zellen je Kante
    const noise = n => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = rnd();
      return (x, y) => { const fx = x * n / S, fy = y * n / S, x0 = Math.floor(fx), y0 = Math.floor(fy), a = fx - x0, b = fy - y0, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
        const xa = x0 % n, xb = (x0 + 1) % n, ya = (y0 % n) * n, yb = ((y0 + 1) % n) * n;
        return (g[ya + xa] * (1 - u) + g[ya + xb] * u) * (1 - v) + (g[yb + xa] * (1 - u) + g[yb + xb] * u) * v; }; };
    const col = new Float32Array(n2 * 3), hgt = new Float32Array(n2);     // linear, frei skaliert (wird unten normiert)
    const k = S / 1024;
    // Halme zeichnen: Farbe und Höhe gleichzeitig (später gezeichnet = höher), auf zwei Leinwänden
    const blades = (base, count, len, width, colour, extra) => {
      const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = S; return cv.getContext('2d', { willReadFrequently: true }); };
      const c = mk(), h = mk();
      c.fillStyle = base; c.fillRect(0, 0, S, S); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
      c.lineCap = h.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const f = i / count, x = rnd() * S, y = rnd() * S, a = rnd() * 6.283, l = (len[0] + rnd() * len[1]) * k, b = (rnd() - 0.5) * 1.3;
        const w = (width[0] + rnd() * width[1]) * k, ex = Math.cos(a) * l, ey = Math.sin(a) * l, mx = Math.cos(a + b) * l * 0.5, my = Math.sin(a + b) * l * 0.5;
        const hv = Math.round(40 + 190 * f * (0.7 + 0.3 * rnd()));
        c.strokeStyle = colour(f); h.strokeStyle = `rgb(${hv},${hv},${hv})`; c.lineWidth = w; h.lineWidth = w;
        const X = x < l ? [0, S] : x > S - l ? [0, -S] : [0], Y = y < l ? [0, S] : y > S - l ? [0, -S] : [0];
        for (const dx of X) for (const dy of Y) for (const q of [c, h]) { q.beginPath(); q.moveTo(x + dx, y + dy); q.quadraticCurveTo(x + dx + mx, y + dy + my, x + dx + ex, y + dy + ey); q.stroke(); }
      }
      if (extra) extra(c, h);
      const C = c.getImageData(0, 0, S, S).data, HH = h.getImageData(0, 0, S, S).data;
      for (let i = 0; i < n2; i++) { for (let j = 0; j < 3; j++) { const v = C[i * 4 + j] / 255; col[i * 3 + j] = v * v; } hgt[i] = HH[i * 4] / 255; }
      c.canvas.width = h.canvas.width = 1;
    };
    // Steine (Voronoi): Abstand zum nächsten und zweitnächsten Punkt, Nummer des Steins
    const stones = (n, jitter) => {
      const px = new Float32Array(n * n), py = new Float32Array(n * n), id = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) { px[i] = 0.5 + (rnd() - 0.5) * jitter; py[i] = 0.5 + (rnd() - 0.5) * jitter; id[i] = rnd(); }
      const r = { d1: 0, d2: 0, id: 0 };
      return (x, y) => {
        const fx = x * n / S, fy = y * n / S, cx = Math.floor(fx), cy = Math.floor(fy);
        let d1 = 9, d2 = 9, b = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const q = ((cy + j + n) % n) * n + (cx + i + n) % n, dx = cx + i + px[q] - fx, dy = cy + j + py[q] - fy, d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; b = q; } else if (d < d2) d2 = d;
        }
        r.d1 = Math.sqrt(d1); r.d2 = Math.sqrt(d2); r.id = id[b]; r.id2 = (id[b] * 7.31) % 1;
        return r;
      };
    };
    const each = f => { for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) f(x, y, i); };
    const put = (i, r, g, b, h) => { col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; hgt[i] = h; };
    // Ebene fertigstellen: Farbe durch ihren Mittelwert teilen, Normale aus der Höhe (relief: Höhenspanne in m)
    const finish = (layer, relief) => {
      const mean = [0, 0, 0];
      for (let i = 0; i < n2; i++) for (let j = 0; j < 3; j++) mean[j] += col[i * 3 + j] / n2;
      const A = layer * n2 * 4, B = (layer + N) * n2 * 4, s = relief / (2 * GROUND.tile[layer] / S);
      for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
        for (let j = 0; j < 3; j++) out[A + i * 4 + j] = Math.min(255, Math.sqrt(col[i * 3 + j] / mean[j] / GROUND.range) * 255);
        out[A + i * 4 + 3] = U.clamp(hgt[i], 0, 1) * 255;
        const l = hgt[y * S + (x + S - 1) % S], r = hgt[y * S + (x + 1) % S], u = hgt[((y + S - 1) % S) * S + x], d = hgt[((y + 1) % S) * S + x];
        out[B + i * 4] = U.clamp(0.5 - (r - l) * s * 0.25, 0, 1) * 255; out[B + i * 4 + 1] = U.clamp(0.5 - (d - u) * s * 0.25, 0, 1) * 255;   // Steigung −2…2
        out[B + i * 4 + 2] = U.clamp(1 + (hgt[i] * 4 - l - r - u - d) * 0.6, 0, 1) * 255; out[B + i * 4 + 3] = 255;
      }
    };
    const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
    // 0 Rasen: kurze, dichte Halme, einzelne trockene Spitzen
    if (need(0)) { blades('#2b3a18', 30000, [16, 26], [1.6, 1.8], f => { const v = rnd() * 0.6 + f * 0.4, dry = rnd() < 0.07;
      return dry ? rgb(135 + v * 45, 130 + v * 38, 74 + v * 24) : rgb(56 + v * 58, 84 + v * 66, 30 + v * 34); });
    finish(0, 0.018); }
    // 1 Wiese: lange Halme, viel Trockenes, Klee und Kräuter, wenige Blüten
    if (need(1)) { blades('#28341a', 15000, [40, 80], [1.8, 2.6], f => { const v = rnd() * 0.6 + f * 0.4, dry = rnd() < 0.2;
      return dry ? rgb(140 + v * 55, 128 + v * 45, 72 + v * 28) : rgb(50 + v * 66, 78 + v * 66, 28 + v * 34); }, (c, h) => {
      for (let i = 0; i < 520; i++) {
        const x = rnd() * S, y = rnd() * S, r = (4 + rnd() * 5) * k, v = rnd(), a0 = rnd() * 6;
        c.fillStyle = rgb(48 + v * 40, 88 + v * 45, 36 + v * 22); h.fillStyle = 'rgba(255,255,255,0.75)';
        for (let q = 0; q < 3; q++) for (const p of [c, h]) { p.beginPath(); p.arc(U.clamp(x + Math.cos(a0 + q * 2.1) * r, r, S - r), U.clamp(y + Math.sin(a0 + q * 2.1) * r, r, S - r), r * 0.8, 0, 7); p.fill(); }
      }
      for (let i = 0; i < 26; i++) { const x = 8 + rnd() * (S - 16), y = 8 + rnd() * (S - 16); c.fillStyle = rnd() < 0.6 ? '#e8e6da' : '#dfc84a'; c.beginPath(); c.arc(x, y, (2.4 + rnd() * 2) * k, 0, 7); c.fill(); }
    });
    finish(1, 0.03); }
    // 2 Erde: Krume, Steinchen, etwas trockenes Material
    if (need(2)) { const a = noise(6), b = noise(23), c = noise(90), d = noise(340), st = stones(46, 0.95);
      each((x, y, i) => { const n = a(x, y) * 0.35 + b(x, y) * 0.3 + c(x, y) * 0.2 + d(x, y) * 0.15, s = st(x, y), stone = s.id > 0.8 ? U.smoothstep(0.34, 0.2, s.d1 + (1 - s.id) * 0.6) : 0;
        const v = 0.55 + n * 0.9, g = 0.2 + s.id2 * 0.16;
        put(i, U.lerp(0.21 * v, g, stone), U.lerp(0.15 * v, g * 0.94, stone), U.lerp(0.095 * v, g * 0.84, stone), n * 0.55 + stone * 0.35); }); finish(2, 0.02); }
    // 3 Schotter: gebrochener Kalk- und Granitsplitt in zwei Körnungen
    if (need(3)) { const big = stones(64, 0.9), fine = stones(170, 0.95), b = noise(12);
      each((x, y, i) => { const s = big(x, y), e = U.smoothstep(0.02, 0.2, s.d2 - s.d1), top = s.id > 0.28, id = s.id, i2 = s.id2, d1 = s.d1;
        const f = fine(x, y), fe = U.smoothstep(0.02, 0.25, f.d2 - f.d1);
        const v = top ? (0.24 + i2 * 0.3) * (0.45 + 0.55 * e) : (0.2 + f.id * 0.2) * (0.4 + 0.6 * fe), w = 0.88 + b(x, y) * 0.24;
        put(i, v * w * (0.98 + id * 0.08), v * w * 0.97, v * w * (0.9 - id * 0.08), top ? 0.35 + e * (0.6 - d1 * 0.35) : fe * 0.3); }); finish(3, 0.013); }
    // 4 Asphalt: feine Körnung, helle Zuschläge, Bitumen dazwischen
    if (need(4)) { const st = stones(230, 0.95), a = noise(5), b = noise(40);
      each((x, y, i) => { const s = st(x, y), e = U.smoothstep(0.03, 0.3, s.d2 - s.d1), m = 0.86 + a(x, y) * 0.16 + b(x, y) * 0.12;
        const v = (0.07 + (s.id > 0.86 ? 0.16 : 0.055) * s.id2 + 0.03 * s.id) * (0.6 + 0.4 * e) * m; put(i, v * 1.02, v, v * 0.97, e * (0.5 + 0.5 * s.id)); }); finish(4, 0.0035); }
    // 5 Betonrechteckpflaster 20 × 10 cm im Läuferverband, je Stein eigener Ton, Fugen mit Sand und Moos
    if (need(5)) { const cols = 10, rows = 20, tone = new Float32Array(200), hue = new Float32Array(200); for (let i = 0; i < 200; i++) { tone[i] = 0.84 + rnd() * 0.3; hue[i] = rnd(); }
      const fine = noise(300), mid = noise(60), a = noise(7), moss = noise(18);
      each((x, y, i) => { const ry = y / S * rows, r = Math.floor(ry), rx = x / S * cols + (r % 2) * 0.5, cx = Math.floor(rx) % cols, u = rx - Math.floor(rx), v = ry - r;
        const du = Math.min(u, 1 - u) * 0.2, dv = Math.min(v, 1 - v) * 0.1, d = Math.min(du, dv) + (mid(x, y) - 0.5) * 0.0025, e = U.smoothstep(0.0015, 0.0055, d);
        const q = r * cols + cx, t = tone[q] * (0.8 + fine(x, y) * 0.26 + a(x, y) * 0.16), ms = U.smoothstep(0.5, 0.75, moss(x, y));
        const R = 0.27 * t * (1 + hue[q] * 0.05), G = 0.262 * t, B = 0.245 * t;
        put(i, U.lerp(U.lerp(0.12, 0.07, ms), R, e), U.lerp(U.lerp(0.105, 0.085, ms), G, e), U.lerp(U.lerp(0.08, 0.035, ms), B, e), e * (0.8 + hue[q] * 0.12) + fine(x, y) * 0.06); }); finish(5, 0.006); }
    const t = new THREE.DataArrayTexture(out, S, S, N * 2);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = Mat.aniso(renderer); t.needsUpdate = true;
    this.ms = Math.round(performance.now() - t0);
    console.log(`Bodenmaterialien: ${N} Oberflächen ${S}² (${ph.filter(Boolean).length} aus Fotos) in ${this.ms} ms`);
    return (this._tex = t);
  },

  // ---------- Shader ----------
  // Farbe eines Grasbüschels (Tönung der Halmtextur), passend zum Boden darunter
  tuft(v, out) {
    const dry = v > 0.88 ? 1 : 0, k = 0.8 + (v * 7.7 % 1) * 0.45;
    out[0] = (0.24 + dry * 0.09) * k; out[1] = (0.27 + dry * 0.02) * k; out[2] = (0.15 + dry * 0.03) * k;
    return out;
  },
  // Uniforms für beide Geländematerialien
  uniforms(map, tex) { return { groundMap: { value: map }, groundTex: { value: tex } }; },
  defines(city) { return (this.low ? '#define GROUND_LOW 1\n' : '') + (city ? '#define GROUND_GREEN -0.02, 0.16\n' : '#define GROUND_GREEN -0.06, 0.1\n'); },
  // braucht LAND_NOISE (js/landscape.js) und die Uniforms map, uWet; Ergebnis: Farbe, dazu gSlope (Steigung x/z für die Normale)
  GLSL: `
    uniform sampler2D groundMap;
    uniform highp sampler2DArray groundTex;
    vec2 gSlope = vec2(0.0);
    // Wertrauschen mit umlaufenden Zellen: LAND_NOISE verliert fern vom Ursprung (Landkreis, feine Muster) die Genauigkeit
    float gln(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, 256.0), b = mod(i + 1.0, 256.0);
      return mix(mix(lh(a), lh(vec2(b.x, a.y)), f.x), mix(lh(vec2(a.x, b.y)), lh(b), f.x), f.y); }
    float gfbm(vec2 p) { return gln(p) * 0.55 + gln(p * 2.13 + 7.1) * 0.3 + gln(p * 4.7 + 3.3) * 0.15; }
    // Luftbild auf mindestens m Meter weichgezeichnet (tm: Meter je Kachel)
    vec3 groundPhoto(sampler2D tx, vec2 uv, float m, float tm) {
      vec2 sz = vec2(textureSize(tx, 0)), dx = dFdx(uv) * sz, dy = dFdy(uv) * sz;
      float auto_ = 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8));
      return textureLod(tx, uv, max(auto_, log2(m * sz.x / tm))).rgb;
    }
    // Nutzungskarte lesen (Zeile 0 liegt im Norden, die Luftbilder zählen von unten)
    vec4 groundUse(vec2 uv, vec2 wp) {
      vec2 p = vec2(uv.x, 1.0 - uv.y);
      vec4 u = texture2D(groundMap, p);
      ivec2 sz = textureSize(groundMap, 0);       // Bodenart ungemischt, Grenze leicht verwackelt
      u.b = texelFetch(groundMap, clamp(ivec2(p * vec2(sz) + (vec2(gln(wp / 0.7), gln(wp / 0.7 + 9.0)) - 0.5) * 1.4), ivec2(0), sz - 1), 0).b;
      return u;
    }
    // Ebene ohne sichtbare Wiederholung: zwei verschobene Ausschnitte, Wechsel in unregelmäßigen Flecken
    struct GLay { vec4 c; vec4 n; };
    GLay groundLayer(float l, vec2 wp, float tile, bool grid, float near, float pick) {
      vec2 uv = wp / tile, dx = dFdxG / tile, dy = dFdyG / tile;
      GLay o; o.n = vec4(0.5, 0.5, 1.0, 1.0);
      if (grid) {                                  // Pflaster wechselt an ganzen Steinen (Überblenden gäbe doppelte Fugen)
        vec2 q = vec2(0.0, floor(uv.y * 10.0));
        q.x = floor(uv.x * 10.0 - (mod(q.y, 2.0) < 0.5 ? 0.3 : 0.75));
        pick = gln((q + 0.5) * tile / 70.0 + 3.0);
      }
      float k = pick * 8.0, i = floor(k), f = grid ? step(0.5, k - i) : smoothstep(0.3, 0.7, k - i);
      vec2 oa = fract(sin(vec2(3.0, 7.0) * (i + 1.0)) * 43.7), ob = fract(sin(vec2(3.0, 7.0) * (i + 2.0)) * 43.7);
      if (grid) { vec2 st = vec2(10.0, 5.0); oa = floor(oa * st) / st; ob = floor(ob * st) / st; }
      o.c = mix(textureGrad(groundTex, vec3(uv + oa, l), dx, dy), textureGrad(groundTex, vec3(uv + ob, l), dx, dy), f);
      #ifndef GROUND_LOW
      if (near > 0.0) o.n = mix(textureGrad(groundTex, vec3(uv + oa, l + 6.0), dx, dy), textureGrad(groundTex, vec3(uv + ob, l + 6.0), dx, dy), f);
      #endif
      o.c.rgb *= o.c.rgb * 3.0;
      return o;
    }
    // photo2, photo8: weichgezeichnetes Luftbild (≈ 2 und 9 m), sharp: normales Luftbild (nur in der Ferne)
    vec3 groundSurf(vec3 photo2, vec3 photo8, vec3 sharp, vec4 use, vec2 wp, float dist) {
      dFdxG = dFdx(wp); dFdyG = dFdy(wp);
      float nA = gfbm(wp / 31.0), nB = gfbm(wp / 5.3 + 11.0), nC = gln(wp / 0.9), pick = gln(wp / 7.0 + 3.0);
      float near = 1.0 - smoothstep(35.0, 90.0, dist);
      // Bewuchs: Nutzung + Hinweis aus dem Luftbild; in dunklen Schatten zählt nur die Nutzung
      float lum = dot(photo2, vec3(0.3, 0.6, 0.1)) + 0.004;
      float sure = smoothstep(0.007, 0.03, lum);
      float e = smoothstep(GROUND_GREEN, (photo2.g - max(photo2.r, photo2.b) * 0.95) / lum);
      float veg = use.r + (e - 0.5) * 0.85 * sure + (nB - 0.5) * 0.34 + ((nC - 0.5) * 0.16 + (gln(wp / 0.21) - 0.5) * 0.14) * (1.0 - smoothstep(18.0, 60.0, dist));
      // Art des befestigten Bodens; braune Stellen in Gärten und Grünflächen sind Erde
      float brown = smoothstep(0.35, 0.8, (photo2.r - photo2.b) / lum) * smoothstep(0.45, 0.62, use.r) * sure;
      float kind = brown + (nB - 0.5) * 0.3 > 0.5 ? 0.0 : floor(clamp(use.b * 4.0 + 0.5, 0.0, 4.4));
      float cover = smoothstep(0.34, 0.66, veg);
      vec3 hard = vec3(0.0), green = vec3(0.0); vec2 sH = vec2(0.0), sG = vec2(0.0); float hH = 0.0, hG = 0.0;
      vec3 tint = photo8 / (dot(photo8, vec3(0.333)) + 0.004);           // Farbstich des Orts, ohne Helligkeit
      if (cover < 0.995) {
        float l = kind < 0.5 ? 2.0 : kind < 1.5 ? 3.0 : kind < 2.5 ? 4.0 : kind < 3.5 ? 5.0 : 4.0;
        float sc = kind < 0.5 ? ${GROUND.tile[2].toFixed(2)} : kind < 1.5 ? ${GROUND.tile[3].toFixed(2)} : l > 4.5 ? ${GROUND.tile[5].toFixed(2)} : ${GROUND.tile[4].toFixed(2)};
        GLay g = groundLayer(l, wp, sc, l > 4.5, near, pick);
        vec3 base = kind < 0.5 ? vec3(0.15, 0.108, 0.07) : kind < 1.5 ? vec3(0.175, 0.163, 0.14) : kind < 2.5 ? vec3(0.092, 0.092, 0.093) : kind < 3.5 ? vec3(0.15, 0.144, 0.134) : vec3(0.2, 0.188, 0.168);
        base *= mix(vec3(1.0), tint, 0.35) * (0.72 + 0.34 * nA + 0.22 * nB);
        // Alterung: Flecken, Schmutz, Moos in feuchten Ecken
        base = mix(base, base * vec3(0.7, 0.74, 0.66), smoothstep(0.55, 0.8, nB) * 0.5);
        vec3 grain = kind > 3.5 ? mix(vec3(1.0), g.c.rgb, 0.45) : g.c.rgb;
        hard = base * grain * mix(1.0, g.n.b, 0.6 * near);
        hard *= 1.0 - (kind < 0.5 ? 0.35 : 0.42) * uWet;
        sH = (g.n.rg - 0.5) * 4.0; hH = g.c.a;
      }
      if (cover > 0.005) {
        float w = smoothstep(0.38, 0.62, use.g + (nA - 0.5) * 0.5 + (nB - 0.5) * 0.35);
        GLay a, b;
        if (w < 0.995) a = groundLayer(0.0, wp, ${GROUND.tile[0].toFixed(2)}, false, near, pick); else { a.c = vec4(0.0); a.n = vec4(0.5); }
        if (w > 0.005) b = groundLayer(1.0, wp, ${GROUND.tile[1].toFixed(2)}, false, near, pick); else { b.c = vec4(0.0); b.n = vec4(0.5); }
        vec4 gc = mix(a.c, b.c, w), gn = mix(a.n, b.n, w);
        // Farbton: gepflegt satter, Wiese matter; Flecken frisch/trocken, Klee, dünne Stellen
        vec3 ph = max(mix(vec3(dot(photo8, vec3(0.299, 0.587, 0.114))), photo8, 1.3), 0.0);
        vec3 lawn = mix(vec3(0.078, 0.112, 0.036), ph * vec3(0.9, 1.0, 0.7), 0.35), mead = mix(vec3(0.102, 0.118, 0.048), ph * vec3(0.95, 1.0, 0.75), 0.4);
        green = mix(lawn, mead, w) * (0.6 + 0.5 * nA + 0.34 * nB);
        green = mix(green, vec3(0.155, 0.135, 0.066), smoothstep(0.48, 0.74, nA * 0.6 + nB * 0.4) * mix(0.42, 0.65, w));
        green = mix(green, green * vec3(0.72, 0.95, 0.85), smoothstep(0.6, 0.72, gln(wp / 2.1 + 40.0)) * 0.5);
        green *= gc.rgb * mix(1.0, gn.b, 0.5 * near);
        green *= 1.0 - 0.25 * uWet;
        sG = (gn.rg - 0.5) * 4.0; hG = gc.a;
      }
      // Übergang nach Höhe: Halme stehen über den Rand, Boden schaut durch dünnes Gras
      float t = smoothstep(0.36, 0.64, cover + ((hG - hH) * 0.42 - 0.02) * (1.0 - abs(cover * 2.0 - 1.0)));
      vec3 c = mix(hard, green, t);
      c *= mix(1.0, 0.82, smoothstep(0.0, 0.5, t) * (1.0 - smoothstep(0.5, 1.0, t)));     // leichte Kante im Übergang
      gSlope = mix(sH, sG * 0.8, t) * near;
      float far = smoothstep(${GROUND.farA}.0, ${GROUND.farB}.0, dist);
      return mix(c, sharp * (1.0 - 0.28 * uWet), far * 0.8);
    }`,
  // Steigung aus der Textur auf die Normale (Blickraum) legen
  NORMAL: '\nnormal = normalize(normal + (viewMatrix * vec4(gSlope.x, 0.0, gSlope.y, 0.0)).xyz * 0.55);\n',
};
// Ableitungen der Weltkoordinate (einmal je Pixel, vor den Verzweigungen)
GroundKit.GLSL = GroundKit.GLSL.replace('vec2 gSlope = vec2(0.0);', 'vec2 gSlope = vec2(0.0), dFdxG, dFdyG;');
if (typeof window !== 'undefined') { window.GroundKit = GroundKit; GroundKit.load(); }
