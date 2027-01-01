// Wahrzeichen von Hand (seit v3.31.0): Bauteile auf den amtlichen LoD2-Hüllen der Wahrzeichen. Die Form (Grundriss,
// Höhen, Dächer) kommt aus LoD2, die Farbe aus LANDMARK_LOD2 / LANDMARK_AREAS in world.js (Stein statt Putz, keine
// Wohnhausfenster). Die Wände bekommen eine Steintextur (Quader, Bruchstein oder glatter Putz, LandmarkKit.material).
// Hier kommen dazu: Fenster in der Bauart des Hauses (Spitzbogen, Rundbogen, kleine Burgfenster) mit Gewände und
// Sohlbank, Gesimsbänder, gequaderter Sockel, Lisenen, Zinnen an der Traufe, Strebepfeiler und je Wahrzeichen eigene
// Teile: Mittelrisalit mit Portal und Spitzhelm (Ehrenburg), Dreiecksgiebel, Freitreppe und Fahnen (Landestheater),
// Schallöffnungen und Turmlaterne (Morizkirche), Fachwerk, Wehrgang, Schießscharten und Tor (Veste), hellblaue
// Wandfelder, Uhr und Eckerker (Rathaus).
// Alles nach den Beschreibungen in recherche/referenz-coburg.md nachempfunden, nicht vermessen.
'use strict';

// Je Bauart: rows = Fensterreihen { y: Unterkante über dem Hausfuß, h: Höhe (stretch: bis knapp unter die Traufe),
// w: Breite, arch: 'gothic' | 'round' | 'rect' }, bay = Achsabstand, edge = Rand frei an den Wandenden,
// cornices = Gesimse (m über dem Hausfuß), eaveCornice = Gesims unter der Traufe, merlons = Zinnen auf waagrechten
// Traufen, plinth = gequaderter Sockel bis zu dieser Höhe, buttress = Strebepfeiler (Abstand), skip = Anteil
// weggelassener Fenster (unregelmäßige Burgfassaden), upper = aufgesetzte Wände (Turmaufbauten) bekommen Fenster ab
// ihrer eigenen Unterkante, lisene = jede n-te Fensterachse wird ein Wandstreifen, hood = Überstab über dem Fenster,
// front = Schauseite (Wand, deren Außenseite am meisten zum Punkt to zeigt) mit eigenen Teilen, frame/glass/stone = Farben
const LANDMARK_DECO = {
  // Schloss Ehrenburg: neugotische Fassade nach Schinkel, Spitzbogenfenster, Zinnenkranz, Gesimsbänder, Mittelrisalit
  ehrenburg: {
    rows: [{ y: 1.3, h: 2.6, w: 1.35, arch: 'gothic' }, { y: 5.8, h: 3.0, w: 1.4, arch: 'gothic' },
      { y: 10.4, h: 3.0, w: 1.4, arch: 'gothic' }, { y: 14.9, h: 2.2, w: 1.15, arch: 'gothic' }],
    bay: 3.5, edge: 1.4, cornices: [4.9, 9.4, 14.0], eaveCornice: true, merlons: true, plinth: 1.0, upper: true,
    lisene: 4, hood: true, spire: 4.2,
    front: { to: [280, 30], risalit: { w: 12.5, out: 0.9, up: 2.2 } },
    frame: '#d3c7aa', glass: '#22272c', stone: '#a39477',
  },
  // Landestheater: klassizistisch, gequadertes Erdgeschoss mit Bogenöffnungen, hohe Rundbogenfenster darüber
  theater: {
    rows: [{ y: 0.9, h: 3.0, w: 2.0, arch: 'round' }, { y: 5.9, h: 4.3, w: 1.7, arch: 'round' },
      { y: 11.4, h: 1.5, w: 1.3, arch: 'rect' }],
    bay: 3.7, edge: 1.6, cornices: [5.2, 10.8], eaveCornice: true, plinth: 5.0,
    front: { to: [230, 0], pediment: 0.22, stairs: 3, flags: 3 },
    frame: '#e2d7bd', glass: '#22272c', stone: '#bfae88',
  },
  // Morizkirche: hohe Maßwerkfenster mit Spitzbogen zwischen Strebepfeilern, dunkel verwitterter Sandstein
  moriz: {
    rows: [{ y: 4.2, h: 0, stretch: 3.2, maxH: 13, w: 2.3, arch: 'gothic', tracery: true }],
    bay: 6.6, edge: 2.2, buttress: 6.6, plinth: 1.2, minWall: 7, belfry: 30, lantern: true,
    frame: '#8d826f', glass: '#24272c', stone: '#6c6253',
  },
  // Veste: Bruchsteinmauern mit wenigen kleinen Fenstern, Zinnen auf flachen Mauerkronen, Wehrgänge an den
  // Ringmauern, Fachwerk-Obergeschosse an den Wohnbauten, Tor dort, wo ein Weg durch die Mauer führt
  veste: {
    rows: [{ y: 3.2, h: 1.4, w: 0.95, arch: 'rect' }, { y: 7.2, h: 1.5, w: 1.0, arch: 'rect' },
      { y: 11.2, h: 1.5, w: 1.0, arch: 'rect' }, { y: 15.2, h: 1.4, w: 0.95, arch: 'rect' }],
    bay: 5.0, edge: 1.8, skip: 0.5, merlons: 'flat', plinth: 1.5, upper: true,
    curtain: true, fachwerk: /Hohes Haus|Fürstenbau|Gästehaus|Burgschänke|Herzogin/,
    frame: '#c4b89e', glass: '#22252a', stone: '#988a70',
  },
  // Rathaus: cremeweiß, hellblaue Wandfelder zwischen den Fenstern, blassgelbe Rahmen, Bogenportale im Erdgeschoss,
  // Uhr im Mittelgiebel, runder Eckerker an der Westecke
  rathaus: {
    rows: [{ y: 0.9, h: 2.7, w: 1.7, arch: 'round' }, { y: 5.0, h: 2.3, w: 1.3, arch: 'rect' },
      { y: 8.8, h: 2.3, w: 1.3, arch: 'rect' }, { y: 12.5, h: 2.1, w: 1.25, arch: 'rect' }],
    bay: 3.3, edge: 1.4, cornices: [4.3], eaveCornice: true, panels: '#8fa6c4', upper: false, deep: '#ece6d6',
    front: { to: [-12, 0], clock: true, oriel: { c: '#d39a52' } },
    frame: '#e0c77c', glass: '#262c33', stone: '#cfc7b3',
  },
  // Stadthaus: weißer Putz, ochsenblutrote Gewände und Gesimsbänder, Bogenöffnungen im hellen Erdgeschoss (seit v3.36.0)
  stadthaus: {
    rows: [{ y: 0.9, h: 2.7, w: 1.7, arch: 'round' }, { y: 5.0, h: 2.2, w: 1.3, arch: 'rect' },
      { y: 8.7, h: 2.2, w: 1.3, arch: 'rect' }, { y: 12.2, h: 1.9, w: 1.2, arch: 'rect' }, { y: 15.6, h: 1.6, w: 1.05, arch: 'rect' }, { y: 18.8, h: 1.2, w: 0.85, arch: 'rect' }],
    bay: 3.2, edge: 1.4, cornices: [4.2, 7.9, 11.5, 14.9], eaveCornice: true, plinth: 0.7, deep: '#efe9dd',
    frame: '#96392d', glass: '#262c33', stone: '#a4493b',
  },
};

const LandmarkKit = {
  _mats: {},
  _tex: {},

  // Material mit Steintextur (Quader 'ashlar', Bruchstein 'rubble', Putz 'smooth'); UV in Metern, Textur = 4 × 4 m
  material(W, kind, double = false) {
    const key = kind + (double ? '2' : '');
    if (this._mats[key]) return this._mats[key];
    const map = kind ? this.stoneTexture(kind) : null;
    const o = { vertexColors: true, roughness: 0.92, side: double ? THREE.DoubleSide : THREE.FrontSide };
    if (map) o.map = map;
    return (this._mats[key] = W.surfaceMat ? W.surfaceMat(o) : new THREE.MeshLambertMaterial(o));
  },

  stoneTexture(kind) {
    if (this._tex[kind]) return this._tex[kind];
    const S = 512, ppm = S / 4, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d'), r = U.rng(kind === 'rubble' ? 7 : kind === 'ashlar' ? 3 : 11);
    const gray = v => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v + 3},${v},${v - 5})`; };
    if (kind === 'smooth') {
      c.fillStyle = gray(236); c.fillRect(0, 0, S, S);
      // ganz feine Quaderfugen (Putzquader), kaum sichtbar
      c.fillStyle = 'rgba(0,0,0,0.05)';
      for (let y = 0; y < S; y += ppm * 0.6) c.fillRect(0, y, S, 2);
    } else {
      const rubble = kind === 'rubble';
      c.fillStyle = gray(rubble ? 192 : 204); c.fillRect(0, 0, S, S);   // Mörtel
      const hs = [];
      if (rubble) { let t = 0; while (t < 4) { const h = 0.2 + r() * 0.32; hs.push(h); t += h; } const f = 4 / hs.reduce((a, b) => a + b, 0); for (let i = 0; i < hs.length; i++) hs[i] *= f; }
      else for (let i = 0; i < 8; i++) hs.push(0.5);
      let y = 0;
      for (const hm of hs) {
        const h = hm * ppm, x0 = r() * S;
        let x = 0;
        while (x < S - 1) {
          let len = (rubble ? 0.25 + r() * 0.8 : 0.75 + r() * 0.8) * ppm;
          if (x + len > S - (rubble ? 24 : 50)) len = S - x;
          const tone = rubble ? 218 + (r() - 0.5) * 30 : 228 + (r() - 0.5) * 14, j = rubble ? 3 + r() * 3 : 2.5;
          for (const X of [x0 + x, x0 + x - S]) {
            const bx = X + j / 2, by = y + j / 2, bw = len - j, bh = h - j;
            c.fillStyle = gray(tone);
            if (rubble && c.roundRect) { c.beginPath(); c.roundRect(bx + r() * 2, by + r() * 2, bw - r() * 3, bh - r() * 3, 5 + r() * 6); c.fill(); }
            else c.fillRect(bx, by, bw, bh);
            c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(bx + 2, by, bw - 4, 2);          // Licht oben
            c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(bx + 2, by + bh - 2, bw - 4, 2);       // Schatten unten
          }
          x += len;
        }
        y += h;
      }
    }
    // Korn und Verwitterungsstreifen
    const id = c.getImageData(0, 0, S, S), d = id.data, amp = kind === 'smooth' ? 9 : 16;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(id, 0, 0);
    for (let k = 0; k < (kind === 'smooth' ? 0 : 6); k++) {
      const x = r() * S, w = 20 + r() * 60, g = c.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, 'rgba(40,35,30,0.045)'); g.addColorStop(1, 'rgba(40,35,30,0)');
      c.fillStyle = g; c.fillRect(x, 0, w, S); c.fillRect(x - S, 0, w, S);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25);
    t.anisotropy = 4;
    return (this._tex[kind] = t);
  },

  build(W, scene) {
    const list = (W.landmarkLod2 || []).filter(L => L.lm && L.lm.deco && LANDMARK_DECO[L.lm.deco]);
    if (!list.length) return null;
    const plain = new LandmarkGeo(), geos = new Map(), pane = new LandmarkGeo(), litG = new LandmarkGeo();
    LandmarkGeo.warm = ['#ffcf8a', '#ffe0b0', '#ffbe6e'].map(c => new THREE.Color(c));
    let n = 0;
    for (const L of list) {
      const kind = L.lm.stone || 'ashlar';
      if (!geos.has(kind)) { const g = new LandmarkGeo(); g.glass = plain; g.pane = pane; g.lit = litG; geos.set(kind, g); }
      try { n += this.decorate(W, L, LANDMARK_DECO[L.lm.deco], geos.get(kind)); }
      catch (e) { console.warn('Wahrzeichen', L.name || L.lm.area, e); }
    }
    // Torwege der Veste: Seitenwände und Gewölbe
    for (const g of W.landmarkGates || []) {
      if (!geos.has('rubble')) { const q = new LandmarkGeo(); q.glass = plain; geos.set('rubble', q); }
      n += this.tunnel(W, g, geos.get('rubble'), new THREE.Color('#8f826a'));
    }
    const group = new THREE.Group();
    for (const [kind, g] of geos) { const m = g.mesh(this.material(W, kind, true)); if (m) group.add(m); }
    const pm = plain.mesh(this.material(W, null, true));
    if (pm) group.add(pm);
    // Scheiben mit Spiegelung und beleuchtete Fenster (Rathaus, Stadthaus; seit v3.36.0)
    const gm = W.surfaceMat ? W.surfaceMat({ vertexColors: true, roughness: 0.1 }) : new THREE.MeshLambertMaterial({ vertexColors: true }), p1 = pane.mesh(gm), lm = new THREE.MeshBasicMaterial({ vertexColors: true }), p2 = litG.mesh(lm);
    if (p1) { p1.castShadow = false; group.add(p1); }
    if (p2) { p2.castShadow = p2.receiveShadow = false; group.add(p2); p2.onBeforeRender = () => { const n = typeof ATMO !== 'undefined' ? ATMO.uniforms.uNight.value : 0; lm.color.setRGB(0.05 + 0.85 * n, 0.06 + 0.78 * n, 0.075 + 0.68 * n); }; }
    scene.add(group);
    console.info(`Wahrzeichen: ${list.length} LoD2-Teile mit ${n} Bauteilen`);
    return group;
  },

  // Wände eines LoD2-Hauses als Liste { P (Umriss in u, y), Achsen, uMin, uMax, len, top, bot, span(u), party }
  walls(W, L) {
    const { b, X, Z, RY } = L, out = [];
    for (const poly of b.w) {
      const ring = W.lodRings(poly)[0];
      const n = W.newell(ring, X, RY, Z);
      if (!n || Math.abs(n[1]) > 0.2) continue;            // nur senkrechte Wände
      const hl = Math.hypot(n[0], n[2]), nx = n[0] / hl, nz = n[2] / hl;
      const tx = -nz, tz = nx;                             // entlang der Wand
      const i0 = ring[0], ax = X[i0], az = Z[i0];
      const P = ring.map(i => [(X[i] - ax) * tx + (Z[i] - az) * tz, RY[i]]);
      let uMin = Infinity, uMax = -Infinity, top = -Infinity, bot = Infinity;
      for (const q of P) { uMin = Math.min(uMin, q[0]); uMax = Math.max(uMax, q[0]); top = Math.max(top, q[1]); bot = Math.min(bot, q[1]); }
      const span = u => {   // [unten, oben] der Wand an der Stelle u
        let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < P.length; k++) {
          const a = P[k], c = P[(k + 1) % P.length];
          if ((a[0] - u) * (c[0] - u) > 0 || a[0] === c[0]) continue;
          const y = a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0]);
          lo = Math.min(lo, y); hi = Math.max(hi, y);
        }
        return [lo, hi];
      };
      const um = (uMin + uMax) / 2, mx = ax + tx * um, mz = az + tz * um;
      out.push({ P, ax, az, tx, tz, nx, nz, uMin, uMax, len: uMax - uMin, top, bot, span, mx, mz,
        at: (u, y, off) => [ax + tx * u + nx * off, y, az + tz * u + nz * off] });
    }
    return out;
  },

  // Grundfläche und Umfang (für schmale Ringmauern)
  footprint(W, L) {
    let area = 0, perim = 0;
    for (const poly of L.b.f) {
      const ring = W.lodRings(poly)[0], pts = [];
      for (const i of ring) pts.push(L.X[i], L.Z[i]);
      area += Math.abs(U.polyArea(pts));
      for (let k = 0; k < ring.length; k++) { const a = ring[k], c = ring[(k + 1) % ring.length]; perim += Math.hypot(L.X[a] - L.X[c], L.Z[a] - L.Z[c]); }
    }
    return { area, perim };
  },

  // Bauteile für ein LoD2-Haus; gibt die Zahl der Bauteile zurück
  decorate(W, L, D, G) {
    const { y0 } = L;
    const rnd = U.rng(U.hashStr((L.name || L.lm.area || '') + L.b.o[0] + ',' + L.b.o[1]));
    const frame = new THREE.Color(D.frame), glass = new THREE.Color(D.glass), stone = new THREE.Color(D.stone);
    const wallC = new THREE.Color(L.lm.wall || '#cccccc');
    const walls = this.walls(W, L);
    let count = 0;
    // Ringmauer der Veste: schmal und niedrig
    let curtain = false;
    if (D.curtain) {
      const fp = this.footprint(W, L), hMax = Math.max(...walls.map(w => w.top)) - y0;
      curtain = fp.perim > 0 && 2 * fp.area / fp.perim < 2.6 && hMax < 24;
    }
    const fachwerk = D.fachwerk && !curtain && D.fachwerk.test(L.name || '');
    const area = L.lm.area ? LANDMARK_AREAS.find(a => a.name === L.lm.area) : null;
    // Schauseite: die lange Außenwand, die am meisten zum Punkt front.to zeigt
    let front = null;
    if (D.front) {
      let best = 0.3;
      for (const w of walls) {
        if (w.len < 8 || w.top - y0 < 6) continue;
        let dx = D.front.to[0] - w.mx, dz = D.front.to[1] - w.mz;
        const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const s = (w.nx * dx + w.nz * dz) * Math.min(1, w.len / 25);
        if (s > best && !W.insideBuilding(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2, 0)) { best = s; front = w; }
      }
    }

    for (const w of walls) {
      const { span, len, uMin, uMax } = w;
      if (len < 2.5 || w.top - y0 < 3) continue;
      // Brandwand (direkt an ein anderes Haus gebaut): keine Fenster
      if (W.insideBuilding(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2, 0)) continue;
      const F = { at: w.at, tx: w.tx, tz: w.tz, nx: w.nx, nz: w.nz };
      const gnd = u => W.heightAt(w.ax + w.tx * u, w.az + w.tz * u);
      const isFront = w === front;
      const outward = area ? w.nx * (w.mx - area.x) + w.nz * (w.mz - area.z) > 0 : true;
      // aufgesetzte Wand (Turmaufbau über dem Dach): Fenster ab ihrer eigenen Unterkante
      const base = D.upper && w.bot > y0 + 3 ? w.bot : y0;
      // offene Tore (geplant in world.buildLod2): Gewände um das Loch in der Wandfläche
      const gates = [];
      for (const g of L.gates || []) {
        const f = this.gateOnFace(W, g, w.ax, w.az, w.nx, w.nz);
        if (!f) continue;
        const u = (f.x - w.ax) * w.tx + (f.z - w.az) * w.tz;
        if (u - f.hw < uMin + 0.3 || u + f.hw > uMax - 0.3) continue;
        G.gate(F, u, f.base, f.hw, g.h, stone); gates.push({ u, hw: f.hw + 0.7, top: f.base + g.h + 0.8 }); count++;
      }
      const cutsW = this.facetCuts(L.gates, w.ax, w.az, w.tx, w.tz, w.nx, w.nz, w.ax * w.tx + w.az * w.tz, uMin, uMax) || [];
      const inGate = (u0, u1, y) => gates.some(g => u1 > g.u - g.hw && u0 < g.u + g.hw && y < g.top) ||
        cutsW.some(c => u1 > c.u0 - 0.6 && u0 < c.u1 + 0.6 && y < c.g.g + c.g.h + 0.8);
      // Sockel (gequadert): etwas vorstehend, dunkler, mit Fugen
      if (D.plinth && base === y0 && !curtain) {
        for (let u = uMin + 0.05; u < uMax - 0.05; u += 2.4) {
          const u1 = Math.min(uMax - 0.05, u + 2.4), s0 = span(u), s1 = span(u1);
          if (inGate(u, u1, y0)) continue;
          const yb = Math.min(gnd(u), gnd(u1)) - 0.6, yt = y0 + D.plinth;
          if (s0[1] < yt + 0.5 || s1[1] < yt + 0.5) continue;
          G.box(F, u, u1, yb, yt, 0.12, stone);
          if (D.plinth > 2) for (let y = y0 + 0.9; y < yt - 0.3; y += 0.9) G.box(F, u, u1, y - 0.04, y, 0.135, stone.clone().multiplyScalar(0.82));
          count++;
        }
      }
      // Gesimsbänder
      const band = (y, h, out, col) => {
        let a = null;
        // bis v3.35.0 wurde u aufaddiert und verfehlte uMax durch Rundung: lange Gesimse gingen verloren
        // (am Markt behoben, an den übrigen Wahrzeichen noch nicht angesehen und deshalb unverändert)
        const step = Math.max(0.5, len / 40), exact = D.deep && typeof MarketKit !== 'undefined' && MarketKit.ready, m = Math.max(1, Math.round(len / step));
        for (let k = 0, v = uMin; exact ? k <= m : v <= uMax + 1e-6; k++, v += step) {
          const u = !exact ? v : k === m ? uMax : uMin + len * k / m, s = span(exact ? Math.max(uMin + 0.01, Math.min(u, uMax - 0.01)) : Math.min(u, uMax - 0.01));
          const ok = s[1] >= y + h + 0.2 && s[0] <= y - 0.1;
          if (ok && a === null) a = u;
          if ((!ok || u >= uMax - 1e-6) && a !== null) { const e = ok ? uMax : u; if (e - a > 1) { G.box(F, a, e, y, y + h, out, col); count++; } a = null; }
        }
      };
      if (base === y0 && !curtain) for (const c of D.cornices || []) band(y0 + c, 0.28, 0.2, stone);
      // Traufe: waagrechte obere Kanten (Gesims darunter, Zinnen oder Wehrgang darauf, Fachwerk darunter)
      const eaves = [];
      for (let k = 0; k < w.P.length; k++) {
        const a = w.P[k], c = w.P[(k + 1) % w.P.length];
        if (Math.abs(a[1] - c[1]) > 0.15 || Math.abs(a[0] - c[0]) < 1.5) continue;
        const ue0 = Math.min(a[0], c[0]), ue1 = Math.max(a[0], c[0]), ye = (a[1] + c[1]) / 2;
        if (span((ue0 + ue1) / 2)[1] > ye + 0.2 || ye - y0 < 4) continue;   // nur Oberkanten
        eaves.push([ue0, ue1, ye]);
        if (D.eaveCornice) { G.box(F, ue0, ue1, ye - 0.45, ye - 0.05, 0.3, stone); count++; }
        if (curtain) {
          if (!outward && ye - gnd((ue0 + ue1) / 2) > 4.5 && ue1 - ue0 > 3) { G.wehrgang(F, ue0 + 0.3, ue1 - 0.3, ye); count++; }
          continue;
        }
        const flatTop = this.flatAbove(L, ue0, ue1, ye, F, w.ax, w.az);
        if (D.merlons === true || (D.merlons === 'flat' && flatTop)) { count += G.merlons(F, ue0, ue1, ye, wallC); }
        if (fachwerk && ye - base > 7) { count += G.fachwerk(F, ue0 + 0.25, ue1 - 0.25, ye - 3.1, ye - 0.5, new THREE.Color('#4e3426'), glass); }
      }
      // Ringmauer: Schießscharten außen (nicht am Tor)
      if (curtain) {
        if (outward) {
          for (let u = uMin + 1.6; u < uMax - 1.2; u += 3.4) {
            if (gates.some(g => Math.abs(g.u - u) < g.hw + 1.2)) continue;
            const s = span(u), yb = Math.max(s[0], gnd(u)) + 2.2;
            if (s[1] - yb < 2 || inGate(u - 0.3, u + 0.3, yb)) continue;
            G.slit(F, u, yb, glass); count++;
          }
        }
        continue;
      }
      // Strebepfeiler (Kirche): auf langen Wänden in gleichen Abständen, oben abgeschrägt
      const piers = [];
      if (D.buttress && len >= (D.minWall || 0)) {
        const m = Math.floor(len / D.buttress);
        for (let j = 0; j <= m; j++) {
          const u = uMin + (len - m * D.buttress) / 2 + j * D.buttress;
          if (u < uMin + 0.6 || u > uMax - 0.6) continue;
          const s = span(u), h = s[1] - y0;
          if (h < 6 || h > 28) continue;                    // nicht am Turm
          const yt = y0 + h * 0.72;
          G.box(F, u - 0.6, u + 0.6, gnd(u) - 0.6, yt - 1.6, 1.1, stone);
          G.box(F, u - 0.55, u + 0.55, yt - 1.6, yt, 0.6, stone);
          piers.push(u); count++;
        }
      }
      // Mittelrisalit (Ehrenburg): vorspringender Mittelteil über die Traufe, Zinnen, Ecktürmchen, Portal
      let ris = null;
      if (isFront && D.front.risalit) {
        const R = D.front.risalit, uc = (uMin + uMax) / 2, rw = Math.min(R.w, len * 0.4);
        const s = span(uc), yt = s[1] + R.up;
        if (s[1] - y0 > 8) {
          ris = { u0: uc - rw / 2, u1: uc + rw / 2, out: R.out };
          const g0 = Math.min(gnd(ris.u0), gnd(ris.u1)) - 0.6;
          G.box(F, ris.u0, ris.u1, g0, yt, R.out, wallC, -0.3);
          G.box(F, ris.u0 - 0.05, ris.u1 + 0.05, y0 - 0.2, y0 + D.plinth, R.out + 0.12, stone, -0.3);
          for (const c of D.cornices || []) G.box(F, ris.u0 - 0.05, ris.u1 + 0.05, y0 + c, y0 + c + 0.28, R.out + 0.2, stone, -0.3);
          const Fr = LandmarkGeo.shift(F, R.out);
          G.box(Fr, ris.u0, ris.u1, yt - 0.45, yt - 0.05, 0.3, stone);
          count += G.merlons(Fr, ris.u0, ris.u1, yt, wallC);
          // Ecktürmchen (Fialen) an beiden Kanten des Risalits
          for (const ue of [ris.u0, ris.u1]) {
            G.box(F, ue - 0.55, ue + 0.55, y0, yt + 2.4, R.out + 0.4, stone, -0.3);
            const p = F.at(ue, 0, R.out / 2 + 0.05);
            G.cone(p[0], p[2], 0.75, yt + 2.4, 2.6, 4, stone, Math.atan2(F.tx, F.tz) + Math.PI / 4);
          }
          // Portal: großer Spitzbogen mit tiefem Gewände
          const gp = gnd(uc);
          G.flat(Fr, LandmarkGeo.outline(3.4, 5.2, 'gothic', 0.55), uc, gp - 0.05, 0.03, [F.nx, 0, F.nz], stone);
          G.flat(Fr, LandmarkGeo.outline(3.4, 5.2, 'gothic', 0.2), uc, gp - 0.05, 0.05, [F.nx, 0, F.nz], frame);
          G.glass.flat(Fr, LandmarkGeo.outline(3.4, 5.2, 'gothic', 0), uc, gp - 0.05, 0.07, [F.nx, 0, F.nz], new THREE.Color('#2a211b'));
          count += 3;
          // Fenster im Risalit (über dem Portal), Maßwerk
          for (const r of D.rows) {
            if (r.y < 5) continue;
            const yb = y0 + r.y;
            if (yb + r.h > yt - 1) continue;
            for (const u of [uc - 3.2, uc, uc + 3.2]) {
              if (u === uc && yb < gp + 7) continue;           // über dem Portal frei
              G.window(Fr, u, yb, r.w + 0.2, r.h + 0.4, 'gothic', frame, glass, false, true); count++; }
          }
        }
      }
      // Fensterachsen
      const bay = D.bay, ncol = Math.floor((len - 2 * D.edge) / bay) + 1;
      if (ncol < 1) continue;
      const cols = [];
      if (piers.length >= 2) for (let j = 0; j + 1 < piers.length; j++) cols.push((piers[j] + piers[j + 1]) / 2);
      else { const u0 = uMin + (len - (ncol - 1) * bay) / 2; for (let j = 0; j < ncol; j++) cols.push(u0 + j * bay); }
      // Lisenen: jede n-te Achse ein flacher Wandstreifen statt Fenster (bricht das gleichmäßige Raster)
      const lis = new Set();
      if (D.lisene && cols.length > D.lisene + 1) {
        const off = Math.floor(((cols.length - 1) % D.lisene) / 2);
        for (let j = off + D.lisene - 1; j < cols.length - 1; j += D.lisene) lis.add(j);
        for (const j of lis) {
          const u = cols[j], s = span(u);
          if (ris && u > ris.u0 - 1 && u < ris.u1 + 1) continue;
          G.box(F, u - 0.5, u + 0.5, y0 + (D.plinth || 0), s[1] - 0.45, 0.16, wallC); count++;
        }
      }
      // Schallöffnungen am Kirchturm (Wandteile höher als belfry m über dem Hausfuß)
      if (D.belfry) count += this.belfry(G, F, w, y0, D, frame, glass);
      for (let ri = 0; ri < D.rows.length; ri++) {
        const r = D.rows[ri], placed = [];
        for (let j = 0; j < cols.length; j++) {
          const u = cols[j];
          if (lis.has(j)) continue;
          if (ris && u > ris.u0 - 1.2 && u < ris.u1 + 1.2) continue;
          if (D.skip && rnd() < D.skip) continue;
          // Erdgeschoss am Hang: Fenster mit dem Gelände anheben
          const wd = r.w, yb = ri === 0 && !r.stretch ? Math.max(base + r.y, gnd(u) + 0.4) : base + r.y;
          const sL = span(u - wd / 2 - 0.3), sM = span(u), sR = span(u + wd / 2 + 0.3);
          const topMin = Math.min(sL[1], sM[1], sR[1]);
          if (D.belfry && sM[1] > y0 + D.belfry) continue;    // Turm: eigene Öffnungen
          let h = r.h;
          if (r.stretch) h = Math.min(r.maxH || 99, topMin - yb - r.stretch);
          if (h < 1.2 || yb + h > topMin - 0.6 || Math.max(sL[0], sM[0], sR[0]) > yb - 0.2) continue;
          if (fachwerk && yb + h > Math.min(...eaves.map(e => e[2])) - 3.3) continue;
          if (gnd(u) > yb - 0.15) continue;                   // nicht unter das Gelände
          if (inGate(u - wd / 2, u + wd / 2, yb)) continue;     // nicht über das Tor
          // im gequaderten Sockel (Theater-Erdgeschoss): vor die Sockelplatten setzen
          const Fw = D.plinth && base === y0 && yb < y0 + D.plinth ? LandmarkGeo.shift(F, 0.13) : F;
          G.window(Fw, u, yb, wd, h, r.arch, frame, glass, r.tracery, D.hood, D.deep && !curtain && typeof MarketKit !== 'undefined' && MarketKit.ready ? new THREE.Color(D.deep) : null);
          placed.push(u); count++;
        }
        // hellblaue Wandfelder zwischen den Fenstern (Rathaus)
        if (D.panels && placed.length > 1 && ri > 0) {
          const pc = new THREE.Color(D.panels), yb = base + r.y;
          for (let j = 0; j + 1 < placed.length; j++) {
            const a = placed[j] + r.w / 2 + 0.4, c = placed[j + 1] - r.w / 2 - 0.4;
            if (c - a < 0.5 || c - a > bay * 1.2) continue;
            G.box(F, a, c, yb - 0.1, yb + r.h + 0.1, 0.03, pc); count++;
          }
        }
      }
      if (isFront) count += this.frontParts(W, G, F, w, D, y0, gnd, cols, stone, frame, glass, wallC, walls);
    }
    // Spitzhelm auf dem höchsten Turm (Ehrenburg), Laterne auf dem Turmhelm (Morizkirche)
    if (D.spire) count += this.spire(L, G, D.spire, new THREE.Color(L.lm.roof || '#4e5157'));
    if (D.lantern) count += this.lantern(L, G);
    return count;
  },

  // Teile an der Schauseite: Dreiecksgiebel, Freitreppe, Fahnen (Theater), Uhr und Eckerker (Rathaus)
  frontParts(W, G, F, w, D, y0, gnd, cols, stone, frame, glass, wallC, all) {
    const R = D.front, uc = (w.uMin + w.uMax) / 2, s = w.span(uc);
    let n = 0;
    if (R.pediment) {
      // auf der Haupttraufe (niedrigste Oberkante im Giebelbereich), nicht auf einem höheren Bühnenhaus-Giebel
      const pw = Math.min(w.len * 0.6, 22), ph = pw * R.pediment;
      let ye = s[1];
      for (let u = uc - pw / 2; u <= uc + pw / 2; u += 0.5) ye = Math.min(ye, w.span(u)[1]);
      // Gebälk und Giebel stehen vor, Pilaster zwischen den Fensterachsen darunter
      G.box(F, uc - pw / 2, uc + pw / 2, ye - 1.3, ye, 0.5, stone);
      G.slab(F, [[-pw / 2, 0], [pw / 2, 0], [0, ph]], uc, ye, 0, 0.5, wallC);
      G.strip(F, uc - pw / 2 - 0.35, ye, uc, ye + ph + 0.3, 0.32, 0.62, stone);
      G.strip(F, uc, ye + ph + 0.3, uc + pw / 2 + 0.35, ye, 0.32, 0.62, stone);
      G.box(F, uc - pw / 2 - 0.35, uc + pw / 2 + 0.35, ye - 0.05, ye + 0.25, 0.65, stone);
      // Wappenkreis im Giebelfeld
      G.disc(F, uc, ye + ph * 0.42, Math.min(1.1, ph * 0.28), 0.53, frame, 16);
      for (const u of cols) {
        for (const q of [u - D.bay / 2]) {
          if (q < uc - pw / 2 + 0.3 || q > uc + pw / 2 - 0.3) continue;
          G.box(F, q - 0.4, q + 0.4, y0 + (D.plinth || 0), ye - 1.3, 0.32, wallC); n++;
        }
      }
      const qr = cols.filter(u => u + D.bay / 2 <= uc + pw / 2 - 0.3 && u + D.bay / 2 >= uc - pw / 2 + 0.3).pop();
      if (qr !== undefined) G.box(F, qr + D.bay / 2 - 0.4, qr + D.bay / 2 + 0.4, y0 + (D.plinth || 0), ye - 1.3, 0.32, wallC);
      n += 6;
    }
    if (R.stairs) {
      const sw = Math.min(w.len * 0.5, 16), g = gnd(uc);
      for (let k = 0; k < R.stairs; k++) {
        const out = 0.45 * (R.stairs - k) + 0.15;
        G.box(F, uc - sw / 2 - (R.stairs - k) * 0.3, uc + sw / 2 + (R.stairs - k) * 0.3, g - 0.6, g + 0.17 * (k + 1), out, stone);
      }
      n += R.stairs;
    }
    if (R.flags) {
      const blue = new THREE.Color('#1f4fa0'), yellow = new THREE.Color('#f0c232'), pole = new THREE.Color('#d8d8d8');
      for (let k = 0; k < R.flags; k++) {
        const u = uc + (k - (R.flags - 1) / 2) * 4.2, off = 3.6 + R.stairs * 0.45, g = gnd(u), top = g + 10;
        G.glass.box(F, u - 0.07, u + 0.07, g - 0.3, top, 0.14, pole, off);
        G.glass.box(F, u - 0.07, u + 1.25, top - 0.45, top - 0.37, 0.06, pole, off + 0.04);
        G.glass.quad2(F, u + 0.1, u + 0.6, top - 0.5, top - 4.6, off + 0.07, blue);
        G.glass.quad2(F, u + 0.6, u + 1.1, top - 0.5, top - 4.6, off + 0.07, yellow);
        n += 3;
      }
    }
    if (R.clock) {
      // höchster Punkt der Schauseite (Mittelgiebel, oft eine eigene Wandfläche in derselben Ebene): Uhr darunter
      let best = null;
      for (const q of all) {
        if (q.nx * w.nx + q.nz * w.nz < 0.95 || Math.abs((q.mx - w.mx) * w.nx + (q.mz - w.mz) * w.nz) > 2.5) continue;
        for (let u = q.uMin + 1; u < q.uMax - 1; u += 0.5) { const t = q.span(u)[1]; if (!best || t > best[2]) best = [q, u, t]; }
      }
      const eave = Math.min(w.span(w.uMin + 0.3)[1], w.span(w.uMax - 0.3)[1]);
      if (best && best[2] - eave > 2.5) {
        const q = best[0], yc = Math.max(eave + 1.2, best[2] - 2.6), u = best[1];
        const Fc = { at: q.at, tx: q.tx, tz: q.tz, nx: q.nx, nz: q.nz };
        G.disc(Fc, u, yc, 1.25, 0.06, new THREE.Color('#2a2a2a'), 24);
        G.glass.disc(Fc, u, yc, 1.05, 0.09, new THREE.Color('#f2efe6'), 24);
        G.glass.box(Fc, u - 0.06, u + 0.06, yc, yc + 0.85, 0.05, new THREE.Color('#a8862a'), 0.1);
        G.glass.strip(Fc, u, yc, u - 0.5, yc + 0.3, 0.1, 0.11, new THREE.Color('#a8862a'));
        n += 3;
      }
    }
    if (R.oriel) {
      // runder Eckerker an der Westecke (das Ende mit kleinerem x), vom 1. Obergeschoss bis unter die Traufe
      const west = w.at(w.uMin, 0, 0)[0] < w.at(w.uMax, 0, 0)[0] ? w.uMin : w.uMax, inn = west === w.uMin ? 1 : -1;
      const r = 1.45, ue = west + inn * (r + 0.3), t = w.span(ue)[1], p = w.at(ue, 0, 0.7);
      if (t - y0 > 9) {
        const c = new THREE.Color(R.oriel.c), slate = new THREE.Color('#40444b'), ry = Math.atan2(F.tx, F.tz);
        G.cone(p[0], p[2], r, y0 + 4.2, -1.4, 8, c, ry);                         // Konsole
        G.prism(p[0], p[2], r, y0 + 4.2, t - 0.6, 8, c, ry);
        G.prism(p[0], p[2], r + 0.12, t - 0.6, t - 0.3, 8, stone, ry);
        G.cone(p[0], p[2], r + 0.15, t - 0.3, 3.2, 8, slate, ry);
        // Fenster ringsum (je Geschoss)
        for (const yb of [y0 + 5.2, y0 + 8.8, y0 + 12.4]) {
          if (yb + 2 > t - 0.8) continue;
          for (let k = 0; k < 8; k++) {
            const a = ry + (k + 0.5) / 8 * Math.PI * 2, ox = Math.sin(a), oz = Math.cos(a);
            if (ox * F.nx + oz * F.nz < -0.2) continue;        // nicht in die Wand
            const cx = p[0] + ox * (r * 0.93), cz = p[2] + oz * (r * 0.93);
            const Fk = { at: (u, y, off) => [cx + oz * u + ox * off, y, cz - ox * u + oz * off], tx: oz, tz: -ox, nx: ox, nz: oz };
            G.flat(Fk, LandmarkGeo.outline(0.5, 1.7, 'rect', 0.08), 0, yb, 0.02, [ox, 0, oz], frame);
            G.glass.flat(Fk, LandmarkGeo.outline(0.5, 1.7, 'rect', 0), 0, yb, 0.04, [ox, 0, oz], glass);
          }
        }
        n += 5;
      }
    }
    return n;
  },

  // Schallöffnungen und schmale Lichtschlitze am Kirchturm: Wandabschnitte, die höher als D.belfry sind
  belfry(G, F, w, y0, D, frame, glass) {
    let n = 0, a = null;
    const runs = [];
    for (let u = w.uMin; u <= w.uMax + 0.25; u += 0.25) {
      const ok = u <= w.uMax && w.span(u)[1] > y0 + D.belfry;
      if (ok && a === null) a = u;
      if (!ok && a !== null) { runs.push([a, u - 0.25]); a = null; }
    }
    for (const [u0, u1] of runs) {
      if (u1 - u0 < 3.5) continue;
      const uc = (u0 + u1) / 2;
      let top = Infinity;
      for (let u = u0 + 0.3; u <= u1 - 0.3; u += 0.5) top = Math.min(top, w.span(u)[1]);
      const half = Math.min(1.2, (u1 - u0) / 5);
      for (const du of [-half * 0.75, half * 0.75]) { G.window(F, uc + du, top - 8.5, half * 1.1, 4.0, 'gothic', frame, glass, false, true); n++; }
      G.box(F, u0 + 0.2, u1 - 0.2, top - 9.0, top - 8.75, 0.18, frame);
      for (let y = y0 + 22; y < top - 13; y += 7) { G.window(F, uc, y, 0.45, 1.8, 'gothic', frame, glass); n++; }
    }
    return n;
  },

  // Tore in einer Ringmauer: Stellen, an denen ein Weg quer durch die Wand führt
  gates(W, w) {
    const out = [];
    if (!W.nearestRoad) return out;
    for (let u = w.uMin + 2; u < w.uMax - 2; u += 1) {
      const x = w.ax + w.tx * u, z = w.az + w.tz * u, r = W.nearestRoad(x, z, 1.6, s => s.k !== 'steps' && s.k !== 'track');
      if (!r) continue;
      let dx = r.seg.bx - r.seg.ax, dz = r.seg.bz - r.seg.az;
      const dl = Math.hypot(dx, dz) || 1;
      if (Math.abs((dx * w.tx + dz * w.tz) / dl) > 0.6) continue;   // läuft an der Mauer entlang
      if (out.length && u - out[out.length - 1] < 6) continue;
      out.push(u);
    }
    return out;
  },

  // Offene Tore (seit v3.31.0) beim Bau der LoD2-Häuser planen (world.buildLod2): Wo ein Weg (Straße, Fußweg, Pfad)
  // quer über den Grundriss der Veste führt und der Durchgang höchstens 12 m lang ist, entsteht ein Torweg
  // { x, z (Mitte auf der Außenfläche), nx, nz (nach außen), tx, tz, hw (halbe Breite), h (Scheitel über dem Boden),
  // thick (Länge des Durchgangs), g (Boden) }. Die Wandfacetten werden dort ausgeschnitten (facetCuts, sliceWall), die
  // Kollisionskanten aufgeschnitten (world.openGate), und insideBuilding lässt den Torweg frei.
  // Vorab für alle Teile eines Wahrzeichens zusammen (ein Torweg kann durch zwei aneinandergebaute Teile führen).
  // buildings: LoD2-Häuser; area(b) sagt, ob ein Haus dazugehört. Gibt die Liste der Torwege zurück.
  planAreaGates(W, buildings, area) {
    const parts = [];
    for (const b of buildings) {
      if (/^53001/.test(b.k || '') || !area(b)) continue;
      const ox = b.o[0], oz = b.o[1], v = b.v, nv = v.length / 3, X = new Float64Array(nv), Z = new Float64Array(nv);
      let maxY = 0;
      for (let i = 0; i < nv; i++) { X[i] = ox + v[i * 3] / 10; Z[i] = oz + v[i * 3 + 2] / 10; maxY = Math.max(maxY, v[i * 3 + 1] / 10); }
      const foot = b.f.map(poly => W.lodRings(poly).map(r => { const a = []; for (const i of r) a.push(X[i], Z[i]); return a; })).filter(r => r[0].length >= 6);
      if (foot.length) parts.push({ foot, maxY });
    }
    const inPart = (p, x, z) => p.foot.some(r => U.pointInPoly(x, z, r[0]) && !r.slice(1).some(h => U.pointInPoly(x, z, h)));
    const inAny = (x, z) => parts.some(p => inPart(p, x, z));
    const out = [];
    for (const p of parts) if (p.maxY >= 6.5) this.planGates(W, p.foot, inAny, out);
    return out;
  },

  planGates(W, foot, inFoot, out) {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const r of foot) for (let i = 0; i < r[0].length; i += 2) { minX = Math.min(minX, r[0][i]); maxX = Math.max(maxX, r[0][i]); minZ = Math.min(minZ, r[0][i + 1]); maxZ = Math.max(maxZ, r[0][i + 1]); }
    const segs = [...new Set(W.roadGrid.query((minX + maxX) / 2, (minZ + maxZ) / 2, Math.hypot(maxX - minX, maxZ - minZ) / 2 + 2, []))]
      .filter(s => s.k !== 'steps' && s.k !== 'track');
    for (const rings of foot) {
      const ring = rings[0], m = ring.length / 2;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, ax = ring[i * 2], az = ring[i * 2 + 1], bx = ring[j * 2], bz = ring[j * 2 + 1];
        const el = Math.hypot(bx - ax, bz - az);
        if (el < 0.05) continue;
        const tx = (bx - ax) / el, tz = (bz - az) / el;
        for (const s of segs) {
          const hit = U.segIntersect ? U.segIntersect(ax, az, bx, bz, s.ax, s.az, s.bx, s.bz) : this.segHit(ax, az, bx, bz, s.ax, s.az, s.bx, s.bz);
          if (!hit) continue;
          const x = hit[0], z = hit[1], dl = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
          if (Math.abs(((s.bx - s.ax) * tx + (s.bz - s.az) * tz) / dl) > 0.7) continue;   // läuft an der Wand entlang
          // Außennormale der Grundrisskante
          let nx = tz, nz = -tx;
          if (inFoot(x + nx * 0.3, z + nz * 0.3)) { nx = -nx; nz = -nz; }
          if (inFoot(x + nx * 0.3, z + nz * 0.3) || !inFoot(x - nx * 0.3, z - nz * 0.3)) continue;
          let thick = 0;
          for (let d = 0.3; d < 12.5; d += 0.15) if (!inFoot(x - nx * d, z - nz * d)) { thick = d; break; }
          const g = W.heightAt(x, z);
          if (thick < 0.6 || thick > 12) continue;
          const tgx = -nz, tgz = nx;
          // dasselbe Tor von der anderen Seite gefunden?
          if (out.some(q => Math.abs((x - q.x) * q.tx + (z - q.z) * q.tz) < 5 && (x - q.x) * q.nx + (z - q.z) * q.nz > -q.thick - 2 && (x - q.x) * q.nx + (z - q.z) * q.nz < 2)) continue;
          out.push({ x, z, nx, nz, tx: tgx, tz: tgz, hw: 1.8, h: 4.6, thick, g });
        }
      }
    }
  },

  // Schnittpunkt zweier Strecken oder null
  segHit(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [ax + rx * t, az + rz * t] : null;
  },

  // Wo trifft der Torweg g eine (lange) Wandfläche (Punkt (ax, az), Außennormale n)? { x, z, hw, base } für das Gewände
  gateOnFace(W, g, ax, az, nx, nz) {
    const c = g.nx * nx + g.nz * nz;
    if (Math.abs(c) < 0.75) return null;
    const d = (g.x - ax) * nx + (g.z - az) * nz;           // Abstand der Tormitte zur Fläche
    if (Math.abs(d) > g.thick + 1.2) return null;
    const s = -d / c, x = g.x + g.nx * s, z = g.z + g.nz * s;
    return { x, z, hw: g.hw / Math.abs(c), base: g.g - 0.15 };
  },

  // Scheitellinie des Torbogens über dem Boden, a = Abstand von der Tormitte quer zum Torweg
  archTop(g, a) {
    const r = g.hw, ys = g.h - r;
    return Math.abs(a) > r + 1e-6 ? -Infinity : g.g - 0.15 + ys + Math.sqrt(Math.max(0, r * r - a * a));
  },

  // Ausschnitte einer Wandfacette: Facette durch (ax, az) mit Achse t (u = X·t − d0), Außennormale n.
  // Gibt [{ u0, u1, top(u) }] (Bereich, in dem die Wand unterhalb von top(u) fehlt) oder null
  facetCuts(gates, ax, az, tx, tz, nx, nz, d0, uMin, uMax) {
    if (!gates) return null;
    const out = [];
    for (const g of gates) {
      // nur Facetten im Torweg (zwischen Außen- und Innenseite) und ungefähr quer zum Torweg
      const dot = nx * g.nx + nz * g.nz;
      if (Math.abs(dot) < 0.35) continue;
      const P = u => { const k = u - (ax * tx + az * tz - d0); return [ax + tx * k, az + tz * k]; };
      const pa = P(uMin), pb = P(uMax);
      const va = (pa[0] - g.x) * g.nx + (pa[1] - g.z) * g.nz, vb = (pb[0] - g.x) * g.nx + (pb[1] - g.z) * g.nz;
      if (Math.max(va, vb) < -g.thick - 0.8 || Math.min(va, vb) > 0.8) continue;
      // Querkoordinate a(u) = a0 + k u
      const aa = (pa[0] - g.x) * g.tx + (pa[1] - g.z) * g.tz, ab = (pb[0] - g.x) * g.tx + (pb[1] - g.z) * g.tz;
      if (Math.abs(ab - aa) < 1e-6) continue;
      const k = (ab - aa) / (uMax - uMin), a = u => aa + k * (u - uMin);
      let u0 = uMin + (-g.hw - aa) / k, u1 = uMin + (g.hw - aa) / k;
      if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      u0 = Math.max(u0, uMin); u1 = Math.min(u1, uMax);
      if (u1 - u0 < 0.02) continue;
      out.push({ u0, u1, top: u => this.archTop(g, a(u)), g });
    }
    return out.length ? out : null;
  },

  // Wandfacette in senkrechten Scheiben zeichnen und die Torausschnitte auslassen. P = Umriss (u, y),
  // point(u, y) → Weltpunkt, emit(a, b, c, pa, pb, pc). Facetten sind senkrecht konvex (eine Spanne je u).
  sliceWall(P, cuts, point, emit) {
    let uMin = Infinity, uMax = -Infinity;
    for (const q of P) { uMin = Math.min(uMin, q[0]); uMax = Math.max(uMax, q[0]); }
    const span = u => {
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k < P.length; k++) {
        const a = P[k], c = P[(k + 1) % P.length];
        if ((a[0] - u) * (c[0] - u) > 0 || a[0] === c[0]) continue;
        const y = a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0]);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
      return [lo, hi];
    };
    const us = new Set([uMin, uMax]);
    for (const q of P) us.add(q[0]);
    for (const c of cuts) for (let k = 0; k <= 12; k++) us.add(c.u0 + (c.u1 - c.u0) * k / 12);
    const list = [...us].filter(u => u >= uMin && u <= uMax).sort((a, b) => a - b);
    const eps = 1e-4;
    const bottom = (u, lo, mid) => {   // Unterkante an u (im Ausschnitt: Bogen), mid: Scheibenmitte zur Wahl des Ausschnitts
      let y = lo;
      for (const c of cuts) if (mid > c.u0 && mid < c.u1) y = Math.max(y, c.top(Math.min(c.u1, Math.max(c.u0, u))));
      return y;
    };
    for (let i = 0; i + 1 < list.length; i++) {
      const u0 = list[i], u1 = list[i + 1];
      if (u1 - u0 < eps) continue;
      const mid = (u0 + u1) / 2, s0 = span(u0 + eps), s1 = span(u1 - eps);
      if (!isFinite(s0[0]) || !isFinite(s1[0])) continue;
      const b0 = Math.min(bottom(u0, s0[0], mid), s0[1]), b1 = Math.min(bottom(u1, s1[0], mid), s1[1]);
      const A = [u0, b0], B = [u1, b1], C = [u1, s1[1]], D = [u0, s0[1]];
      if (C[1] - B[1] > 1e-3 || D[1] - A[1] > 1e-3) {
        emit(point(A[0], A[1]), point(B[0], B[1]), point(C[0], C[1]), A, B, C);
        emit(point(A[0], A[1]), point(C[0], C[1]), point(D[0], D[1]), A, C, D);
      }
    }
  },

  // Torweg innen: Seitenwände und Tonnengewölbe aus Stein, Normalen nach innen
  tunnel(W, g, G, col) {
    const P = (u, y, s) => [g.x + g.tx * u - g.nx * s, y, g.z + g.tz * u - g.nz * s];
    const s0 = -0.25, s1 = g.thick + 0.25, base = Math.min(W.heightAt(g.x, g.z), W.heightAt(g.x - g.nx * g.thick, g.z - g.nz * g.thick)) - 0.4;
    const spring = g.g - 0.15 + g.h - g.hw, hw = g.hw - 0.02;
    for (const sd of [-1, 1]) {
      const n = [-g.tx * sd, 0, -g.tz * sd];
      G.quad(P(sd * hw, base, s0), P(sd * hw, base, s1), P(sd * hw, spring, s1), P(sd * hw, spring, s0), n, col);
    }
    const seg = 10;
    for (let k = 0; k < seg; k++) {
      const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg, am = (a0 + a1) / 2;
      const u0 = Math.cos(a0) * hw, y0 = spring + Math.sin(a0) * hw, u1 = Math.cos(a1) * hw, y1 = spring + Math.sin(a1) * hw;
      const n = [-(g.tx * Math.cos(am)), -Math.sin(am), -(g.tz * Math.cos(am))];
      G.quad(P(u0, y0, s0), P(u1, y1, s0), P(u1, y1, s1), P(u0, y0, s1), n, col);
    }
    return 1;
  },

  // Spitzhelm: steile Pyramide über den Traufecken des höchsten Turms (umschließt das flache LoD2-Turmdach)
  spire(L, G, k, col) {
    const { b, X, Z, RY } = L;
    let ai = -1;
    for (const poly of b.r) for (const i of poly) if (i >= 0 && (ai < 0 || RY[i] > RY[ai])) ai = i;
    if (ai < 0) return 0;
    const apx = X[ai], apz = Z[ai], apy = RY[ai];
    const near = [];
    for (const poly of b.w) for (const i of poly) if (i >= 0 && Math.hypot(X[i] - apx, Z[i] - apz) < 9) near.push(i);
    let eave = -Infinity;
    for (const i of near) if (RY[i] < apy - 0.8 && RY[i] > eave) eave = RY[i];
    if (!isFinite(eave)) return 0;
    const pts = [];
    for (const i of near) {
      if (Math.abs(RY[i] - eave) > 0.3) continue;
      if (!pts.some(p => Math.hypot(p[0] - X[i], p[1] - Z[i]) < 0.3)) pts.push([X[i], Z[i]]);
    }
    if (pts.length < 3 || pts.length > 12) return 0;
    let cx = 0, cz = 0;
    for (const p of pts) { cx += p[0]; cz += p[1]; }
    cx /= pts.length; cz /= pts.length;
    pts.sort((p, q) => Math.atan2(p[1] - cz, p[0] - cx) - Math.atan2(q[1] - cz, q[0] - cx));
    let rad = 0;
    for (const p of pts) rad += Math.hypot(p[0] - cx, p[1] - cz);
    rad /= pts.length;
    if (rad > 8) return 0;
    const top = Math.max(eave + rad * k, apy + 3);
    const ring = pts.map(p => { const d = Math.hypot(p[0] - cx, p[1] - cz) || 1, f = (d + 0.15) / d; return [cx + (p[0] - cx) * f, eave - 0.05, cz + (p[1] - cz) * f]; });
    G.pyramid(ring, [cx, top, cz], col);
    G.glass.box(LandmarkGeo.free(cx, cz), -0.05, 0.05, top - 0.3, top + 1.6, 0.1, new THREE.Color('#c9a646'), -0.05);
    G.glass.prism(cx, cz, 0.22, top + 1.1, top + 1.45, 6, new THREE.Color('#c9a646'), 0);
    return 2;
  },

  // Laterne auf dem höchsten Turmhelm (Morizkirche): achteckiger offener Aufsatz, kleine Haube, Spitze mit Kugel
  lantern(L, G) {
    const { b, X, Z, RY } = L;
    let ai = -1;
    for (const poly of b.r) for (const i of poly) if (i >= 0 && (ai < 0 || RY[i] > RY[ai])) ai = i;
    if (ai < 0) return 0;
    const x = X[ai], z = Z[ai], y = RY[ai];
    const slate = new THREE.Color('#3f444c'), dark = new THREE.Color('#1d1f22'), gold = new THREE.Color('#c9a646');
    G.prism(x, z, 0.95, y - 0.4, y + 0.2, 8, slate, 0);
    G.glass.prism(x, z, 0.75, y + 0.2, y + 2.0, 8, dark, 0);
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) / 8 * Math.PI * 2;
      G.glass.box(LandmarkGeo.free(x + Math.sin(a) * 0.78, z + Math.cos(a) * 0.78), -0.08, 0.08, y + 0.2, y + 2.0, 0.16, slate, -0.08);
    }
    G.prism(x, z, 0.95, y + 2.0, y + 2.25, 8, slate, 0);
    G.cone(x, z, 0.95, y + 2.25, 2.6, 8, slate, 0);
    G.glass.box(LandmarkGeo.free(x, z), -0.04, 0.04, y + 4.6, y + 6.4, 0.08, gold, -0.04);
    G.glass.prism(x, z, 0.2, y + 5.3, y + 5.7, 6, gold, 0);
    return 4;
  },

  // Liegt über der Traufkante ein flaches Dach (Mauerkrone, Plattform)? Dann gehören Zinnen darauf
  flatAbove(L, u0, u1, ye, F, ax, az) {
    const { b, X, Z, RY } = L, um = (u0 + u1) / 2, px = ax + F.tx * um - F.nx * 0.8, pz = az + F.tz * um - F.nz * 0.8;
    for (const poly of b.r) {
      const ring = poly.filter(i => i >= 0);
      let flat = true;
      for (const i of ring) if (Math.abs(RY[i] - ye) > 0.4) { flat = false; break; }
      if (!flat) continue;
      const pts = []; for (const i of ring) pts.push(X[i], Z[i]);
      if (U.pointInPoly(px, pz, pts)) return true;
    }
    return false;
  },
};

// Sammelt Dreiecke (Position, Normale, Farbe, UV in Metern) für ein gemeinsames Mesh. glass: zweiter Sammler ohne
// Steintextur (Glas, Metall, Fahnen)
class LandmarkGeo {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.glass = this; }
  // Wandrahmen um off m nach außen verschoben
  static shift(F, d) { return { at: (u, y, off) => F.at(u, y, off + d), tx: F.tx, tz: F.tz, nx: F.nx, nz: F.nz }; }
  // frei stehender Rahmen an (x, z), nach +z ausgerichtet (für Pfosten)
  static free(x, z) { return { at: (u, y, off) => [x + u, y, z + off], tx: 1, tz: 0, nx: 0, nz: 1 }; }
  tri(a, b, c, n, col) {
    // Umlaufsinn passend zur Normale (sonst dreht das doppelseitige Material die Beleuchtung um)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = b; b = c; c = t; }
    this.pos.push(...a, ...b, ...c);
    const hz = Math.hypot(n[0], n[2]);
    for (const p of [a, b, c]) {
      this.nor.push(n[0], n[1], n[2]); this.col.push(col.r, col.g, col.b);
      if (Math.abs(n[1]) > 0.7 || hz < 1e-6) this.uv.push(p[0], p[2]);
      else this.uv.push((p[0] * -n[2] + p[2] * n[0]) / hz, p[1]);
    }
  }
  tri3(a, b, c, col) {   // Normale aus den Punkten (nach außen: vom Bezugspunkt weg wählt der Aufrufer)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    this.tri(a, b, c, [nx / l, ny / l, nz / l], col);
  }
  quad(a, b, c, d, n, col) { this.tri(a, b, c, n, col); this.tri(a, c, d, n, col); }
  // Quader vor der Wand: entlang u0..u1, Höhe y0..y1, steht out m vor (ab back, negativ = in die Wand hinein)
  box(F, u0, u1, y0, y1, out, col, back = 0) {
    const { at, tx, tz, nx, nz } = F, b0 = back, b1 = back + out;
    const p = (u, y, o) => at(u, y, o);
    const N = [nx, 0, nz], T = [tx, 0, tz], up = [0, 1, 0];
    this.quad(p(u0, y0, b1), p(u1, y0, b1), p(u1, y1, b1), p(u0, y1, b1), N, col);                       // vorn
    this.quad(p(u0, y1, b0), p(u0, y1, b1), p(u1, y1, b1), p(u1, y1, b0), up, col);                       // oben
    this.quad(p(u0, y0, b0), p(u0, y0, b1), p(u0, y1, b1), p(u0, y1, b0), [-T[0], 0, -T[2]], col);        // links
    this.quad(p(u1, y0, b1), p(u1, y0, b0), p(u1, y1, b0), p(u1, y1, b1), T, col);                        // rechts
    if (back !== 0) this.quad(p(u1, y0, b0), p(u0, y0, b0), p(u0, y1, b0), p(u1, y1, b0), [-nx, 0, -nz], col); // hinten (frei stehend)
  }
  // flaches Rechteck parallel zur Wand (Fahne)
  quad2(F, u0, u1, y0, y1, off, col) {
    const N = [F.nx, 0, F.nz];
    this.quad(F.at(u0, y0, off), F.at(u1, y0, off), F.at(u1, y1, off), F.at(u0, y1, off), N, col);
  }
  // schräger Balken in der Wandebene von (u0, y0) nach (u1, y1), Breite wd, off vor der Wand
  strip(F, u0, y0, u1, y1, wd, off, col) {
    const du = u1 - u0, dy = y1 - y0, l = Math.hypot(du, dy) || 1, pu = -dy / l * wd / 2, py = du / l * wd / 2;
    const N = [F.nx, 0, F.nz];
    this.quad(F.at(u0 + pu, y0 + py, off), F.at(u0 - pu, y0 - py, off), F.at(u1 - pu, y1 - py, off), F.at(u1 + pu, y1 + py, off), N, col);
  }
  // Prisma aus einem Umriss in (u, y) (relativ zu uc, yb): Vorderseite bei off + depth, Seiten bis off
  slab(F, pts, uc, yb, off, depth, col) {
    const N = [F.nx, 0, F.nz];
    this.flat(F, pts, uc, yb, off + depth, N, col);
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k], c = pts[(k + 1) % pts.length];
      const eu = c[0] - a[0], ey = c[1] - a[1], el = Math.hypot(eu, ey) || 1;
      // Außennormale der Kante (Umriss gegen den Uhrzeigersinn in u, y)
      const ou = ey / el, oy = -eu / el, n = [F.tx * ou, oy, F.tz * ou];
      this.quad(F.at(uc + a[0], yb + a[1], off), F.at(uc + c[0], yb + c[1], off), F.at(uc + c[0], yb + c[1], off + depth), F.at(uc + a[0], yb + a[1], off + depth), n, col);
    }
  }
  disc(F, u, y, r, off, col, seg = 16) {
    const pts = [];
    for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    this.flat(F, pts, u, y, off, [F.nx, 0, F.nz], col);
  }
  // senkrechtes Prisma (n Seiten) um (cx, cz)
  prism(cx, cz, r, y0, y1, sides, col, rot = 0) {
    const P = k => { const a = rot + k / sides * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; };
    for (let k = 0; k < sides; k++) {
      const a = P(k), b = P(k + 1), am = rot + (k + 0.5) / sides * Math.PI * 2, n = [Math.sin(am), 0, Math.cos(am)];
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, col);
      this.tri([cx, y1, cz], [a[0], y1, a[1]], [b[0], y1, b[1]], [0, 1, 0], col);
    }
  }
  // Kegel bzw. Pyramide (n Seiten); h < 0 = nach unten (Konsole)
  cone(cx, cz, r, y0, h, sides, col, rot = 0) {
    const ring = [];
    for (let k = 0; k < sides; k++) { const a = rot + k / sides * Math.PI * 2; ring.push([cx + Math.sin(a) * r, y0, cz + Math.cos(a) * r]); }
    this.pyramid(ring, [cx, y0 + h, cz], col);
  }
  pyramid(ring, apex, col) {
    let cx = 0, cz = 0;
    for (const p of ring) { cx += p[0]; cz += p[2]; }
    cx /= ring.length; cz /= ring.length;
    const down = apex[1] < ring[0][1];
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = apex[0] - a[0], vy = apex[1] - a[1], vz = apex[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (a[0] + b[0]) / 2 - cx, mz = (a[2] + b[2]) / 2 - cz;
      if (nx * mx + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }   // nach außen
      const l = Math.hypot(nx, ny, nz) || 1;
      this.tri(a, b, apex, [nx / l, ny / l, nz / l], col);
    }
    if (down) for (let k = 1; k + 1 < ring.length; k++) this.tri(ring[0], ring[k], ring[k + 1], [0, 1, 0], col);
  }
  // Zinnen: Brüstung und Zinnenreihe auf einer waagrechten Kante; gibt die Zahl der Zinnen zurück
  merlons(F, ue0, ue1, ye, col) {
    const step = 1.9, m = Math.floor((ue1 - ue0 - 0.4) / step);
    if (m < 1) return 0;
    const o = ue0 + (ue1 - ue0 - (m * step - 1.0)) / 2;
    this.box(F, ue0, ue1, ye - 0.05, ye + 0.45, 0.35, col, -0.25);   // Brüstung
    for (let j = 0; j < m; j++) this.box(F, o + j * step, o + j * step + 1.0, ye + 0.45, ye + 1.35, 0.35, col, -0.25);
    return m;
  }
  // hölzerner Wehrgang an der Innenseite einer Ringmauer: Boden, Bretterwand, Pultdach, Kopfbänder
  wehrgang(F, u0, u1, ye) {
    const wood = new THREE.Color('#5d4130'), dark = new THREE.Color('#3e2c22'), roof = new THREE.Color('#6e5046');
    const d = 1.35, yd = ye - 1.9;
    this.box(F, u0, u1, yd - 0.18, yd, d, dark);                                      // Boden
    this.box(F, u0, u1, yd, ye - 0.35, 0.08, wood, d - 0.08);                          // Bretterwand
    for (let u = u0; u <= u1 + 1e-6; u += 2.2) {
      const q = Math.min(u, u1 - 0.18);
      this.box(F, q, q + 0.18, yd - 0.8, yd - 0.18, 0.18, dark);                       // Kopfband (vereinfacht)
      this.box(F, q, q + 0.16, yd, ye + 0.2, 0.16, dark, d - 0.2);                     // Pfosten
    }
    // Pultdach von der Mauerkrone nach außen über die Bretterwand
    const N = [F.nx * 0.5, 0.87, F.nz * 0.5];
    this.quad(F.at(u0 - 0.2, ye + 0.45, -0.1), F.at(u1 + 0.2, ye + 0.45, -0.1), F.at(u1 + 0.2, ye - 0.45, d + 0.3), F.at(u0 - 0.2, ye - 0.45, d + 0.3), N, roof);
    this.quad(F.at(u0 - 0.2, ye + 0.4, -0.1), F.at(u1 + 0.2, ye + 0.4, -0.1), F.at(u1 + 0.2, ye - 0.5, d + 0.3), F.at(u0 - 0.2, ye - 0.5, d + 0.3), [-N[0], -N[1], -N[2]], dark);
  }
  // Fachwerk im obersten Geschoss: Schwelle, Rähm, Riegel, Ständer, Streben in jedem dritten Feld, kleine Fenster
  fachwerk(F, u0, u1, yb, yt, col, glass) {
    if (u1 - u0 < 2) return 0;
    const o = 0.07, n = Math.max(2, Math.round((u1 - u0) / 1.3)), st = (u1 - u0) / n, ym = (yb + yt) / 2;
    this.box(F, u0, u1, yb, yb + 0.2, o, col);
    this.box(F, u0, u1, yt - 0.2, yt, o, col);
    for (let k = 0; k <= n; k++) { const u = u0 + k * st; this.box(F, u - 0.09, u + 0.09, yb, yt, o, col); }
    for (let k = 0; k < n; k++) {
      const a = u0 + k * st, c = a + st;
      if (k % 3 === 1) {   // Fenster
        this.glass.flat(F, LandmarkGeo.outline(st * 0.55, (yt - yb) * 0.45, 'rect', 0), (a + c) / 2, ym - 0.35, o * 0.5, [F.nx, 0, F.nz], glass);
        this.box(F, a, c, ym - 0.5, ym - 0.35, o, col);
      } else if (k % 3 === 0) { this.strip(F, a + 0.08, yb + 0.15, c - 0.08, yt - 0.15, 0.16, o, col); this.box(F, a, c, ym - 0.08, ym + 0.08, o, col); }
      else { this.strip(F, c - 0.08, yb + 0.15, a + 0.08, yt - 0.15, 0.16, o, col); this.box(F, a, c, ym - 0.08, ym + 0.08, o, col); }
    }
    return n;
  }
  // Schießscharte: schmaler dunkler Schlitz mit Steinrahmen
  slit(F, u, yb, glass) {
    this.flat(F, LandmarkGeo.outline(0.24, 1.2, 'rect', 0.12), u, yb, 0.03, [F.nx, 0, F.nz], new THREE.Color('#8f846d'));
    this.glass.flat(F, LandmarkGeo.outline(0.24, 1.2, 'rect', 0), u, yb, 0.05, [F.nx, 0, F.nz], glass);
  }
  // Tor: Gewände als Bogenring um die offene Durchfahrt (das Loch ist in der Wandfläche ausgespart)
  gate(F, u, base, hw, h, stone) {
    const N = [F.nx, 0, F.nz], outer = LandmarkGeo.outline(hw * 2, h, 'round', 0.55), inner = LandmarkGeo.outline(hw * 2, h, 'round', 0);
    const v = outer.map(p => new THREE.Vector2(p[0], p[1])), hv = [inner.map(p => new THREE.Vector2(p[0], p[1]))], all = outer.concat(inner);
    for (const f of THREE.ShapeUtils.triangulateShape(v, hv)) {
      const q = f.map(i => F.at(u + all[i][0], base + all[i][1], 0.18));
      this.tri(q[0], q[1], q[2], N, stone);
    }
    // Laibung des Rings (innen), damit er nicht wie eine Folie wirkt
    for (let k = 1; k < inner.length; k++) {
      const a = inner[k], c = inner[(k + 1) % inner.length];
      if (a[1] < 0.01 && c[1] < 0.01) continue;
      const eu = c[0] - a[0], ey = c[1] - a[1], el = Math.hypot(eu, ey) || 1;
      const n = [-F.tx * ey / el, eu / el, -F.tz * ey / el];
      this.quad(F.at(u + a[0], base + a[1], 0), F.at(u + c[0], base + c[1], 0), F.at(u + c[0], base + c[1], 0.18), F.at(u + a[0], base + a[1], 0.18), n, stone);
    }
  }
  // Umriss eines Fensters in (u, y) relativ zur Mitte unten: Rechteck mit Spitz- oder Rundbogen
  static outline(w, h, arch, grow = 0) {
    const r = w / 2 + grow, pts = [], H = h + grow;
    pts.push([-r, -grow], [r, -grow]);
    if (arch === 'rect') { pts.push([r, H], [-r, H]); return pts; }
    const ah = arch === 'gothic' ? r * 1.25 : r, ys = Math.max(-grow + 0.1, H - ah), seg = 10;
    pts.push([r, ys]);
    for (let k = 1; k < seg; k++) {
      const t = k / seg;
      if (arch === 'round') { const a = Math.PI * t; pts.push([r * Math.cos(a), ys + r * Math.sin(a)]); }
      else { // Spitzbogen aus zwei Kreisbögen (Radius = Breite), Spitze bei u = 0
        const side = t < 0.5 ? 1 : -1, s = t < 0.5 ? t * 2 : (1 - t) * 2, R = 2 * r, cx = -side * r;
        const a0 = 0, a1 = Math.acos((R - r) / R), a = a0 + (a1 - a0) * s;
        pts.push([cx + side * R * Math.cos(a), ys + (H - ys) * Math.sin(a) / Math.sin(a1)]);
      }
    }
    pts.push([-r, ys]);
    return pts;
  }
  flat(F, pts, uc, yb, off, n, col) {
    const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
    const faces = THREE.ShapeUtils.triangulateShape(v, []);
    for (const f of faces) {
      const q = f.map(i => F.at(uc + pts[i][0], yb + pts[i][1], off));
      this.tri(q[0], q[1], q[2], n, col);
    }
  }
  // Fenster: Gewände (hell, etwas größer), Glas dunkel, Sohlbank, Sprossen/Maßwerk, Überstab (hood)
  // deep (Farbe der Flügel): Gewände als Quader 11 cm vor der Wand, Scheibe dahinter mit Spiegelung, einzelne nachts beleuchtet
  window(F, u, yb, w, h, arch, frame, glass, tracery, hood, deep) {
    const N = [F.nx, 0, F.nz];
    if (deep && this.pane) {
      const r = w / 2, rect = arch === 'rect', g = 0.17, pts = LandmarkGeo.outline(w, h, arch, 0), c = F.at(u, yb, 0), lit = U.rng(U.hashStr(Math.round(c[0] * 4) + '|' + Math.round(c[1] * 4) + '|' + Math.round(c[2] * 4)))() < 0.3;
      (lit ? this.lit : this.pane).flat(F, pts, u, yb, 0.05, N, lit ? LandmarkGeo.warm[Math.floor(Math.abs(c[0] * 7.3 + c[1] * 3.1)) % 3] : glass);
      const side = rect ? h : h - r;
      for (const e of [-1, 1]) this.box(F, u + e * (r + g / 2) - g / 2, u + e * (r + g / 2) + g / 2, yb, yb + side, 0.11, frame);
      if (rect) this.box(F, u - r - g, u + r + g, yb + h, yb + h + g, 0.13, frame);
      else { const o = LandmarkGeo.outline(w, h, arch, g / 2); for (let k = 2; k < o.length - 1; k++) this.strip(F, u + o[k][0], yb + o[k][1], u + o[k + 1][0], yb + o[k + 1][1], g, 0.11, frame); }
      this.box(F, u - r - g - 0.07, u + r + g + 0.07, yb - 0.13, yb, 0.2, frame);
      const f = 0.07, b = (a0, a1, y0, y1, o = 0.08) => this.box(F, a0, a1, y0, y1, o, deep);          // Blendrahmen, Mittelpfosten, Kämpfer
      b(u - r, u - r + f, yb, yb + side); b(u + r - f, u + r, yb, yb + side); b(u - r, u + r, yb, yb + f); if (rect) b(u - r, u + r, yb + h - f, yb + h);
      b(u - 0.045, u + 0.045, yb, yb + (rect ? h : h - 0.08), 0.09); const q = rect ? h * 0.68 : side; if (h > 1.4) b(u - r, u + r, yb + q - 0.035, yb + q + 0.035, 0.085);
      if (h > 1.9) for (const e of [-1, 1]) b(u + e * r / 2 - r / 2, u + e * r / 2 + r / 2, yb + q * 0.5 - 0.015, yb + q * 0.5 + 0.015, 0.07);
      return;
    }
    this.flat(F, LandmarkGeo.outline(w, h, arch, 0.18), u, yb, 0.04, N, frame);
    this.glass.flat(F, LandmarkGeo.outline(w, h, arch, 0), u, yb, 0.07, N, glass);
    this.box(F, u - w / 2 - 0.25, u + w / 2 + 0.25, yb - 0.24, yb - 0.06, 0.16, frame);       // Sohlbank
    if (hood && arch !== 'rect') {
      // Überstab: dünner Bogen über dem Gewände
      const o = LandmarkGeo.outline(w, h, arch, 0.34);
      for (let k = 2; k < o.length - 1; k++) this.strip(F, u + o[k][0], yb + o[k][1], u + o[k + 1][0], yb + o[k + 1][1], 0.12, 0.1, frame);
    }
    const bar = (u0, u1, y0, y1) => this.box(F, u0, u1, y0, y1, 0.1, frame);
    if (tracery) {
      // Maßwerk: zwei Bahnen mit Mittelpfosten, Querriegel, Kreis im Bogenfeld (als Ring aus Stäben)
      const r = w / 2, ys = h - r * 1.25;
      bar(u - 0.06, u + 0.06, yb, yb + ys + r * 0.4);
      for (let y = yb + 2.6; y < yb + ys - 0.5; y += 2.6) bar(u - r, u + r, y - 0.05, y + 0.05);
      const cy = yb + ys + r * 0.62, cr = r * 0.42;
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2, a2 = (k + 1) / 10 * Math.PI * 2;
        this.strip(F, u + Math.cos(a) * cr, cy + Math.sin(a) * cr, u + Math.cos(a2) * cr, cy + Math.sin(a2) * cr, 0.1, 0.1, frame);
      }
      // zwei kleine Spitzbögen über den Bahnen
      for (const s of [-1, 1]) {
        const o = LandmarkGeo.outline(r * 0.9, 0.9, 'gothic', 0);
        for (let k = 2; k < o.length - 1; k++) this.strip(F, u + s * r / 2 + o[k][0], yb + ys - 0.4 + o[k][1] - 0.1, u + s * r / 2 + o[k + 1][0], yb + ys - 0.4 + o[k + 1][1] - 0.1, 0.08, 0.1, frame);
      }
    } else if (h > 1.3) {
      // Fensterkreuz bzw. Pfosten
      const ys = arch === 'rect' ? h : h - (arch === 'gothic' ? w / 2 * 1.25 : w / 2);
      bar(u - 0.04, u + 0.04, yb, yb + ys);
      if (ys > 1.6) bar(u - w / 2, u + w / 2, yb + ys * 0.62 - 0.04, yb + ys * 0.62 + 0.04);
    }
  }
  mesh(material) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}

// Altstadthäuser (seit v3.33.0): kleine Bauteile, die gewachsene Häuser erkennbar machen – Dachrinne an jeder freien
// Traufe, Fallrohr an einer Ecke, Kamine auf dem First (Ziegel oder Putz), vereinzelt Satellitenschüsseln an der
// Südseite. Die Häuser sammelt world.buildLod2 in world.oldTownLod2 (Altstadt und 150 m Rand, mit Fassaden-Bausatz).
const OldTownKit = {
  build(W, scene) {
    const list = W.oldTownLod2 || [];
    if (!list.length) return null;
    const G = new LandmarkGeo();
    const zinc = new THREE.Color('#8b9196'), zincD = new THREE.Color('#6f7478'), cap = new THREE.Color('#4a4a4a');
    const bricks = ['#8c5544', '#7d4a3c', '#9a6a55'].map(c => new THREE.Color(c));
    let n = { gutter: 0, pipe: 0, chimney: 0, dish: 0 };
    for (const L of list) {
      const rnd = U.rng(U.hashStr('alt' + L.b.o[0] + ',' + L.b.o[1]));
      let walls;
      try { walls = LandmarkKit.walls(W, L); } catch (e) { continue; }
      let pipeDone = false, dishDone = rnd() > 0.13;
      for (const w of walls) {
        if (w.len < 2.5 || w.top - L.y0 < 3) continue;
        if (W.insideBuilding(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2, 0)) continue;   // Brandwand
        const F = { at: w.at, tx: w.tx, tz: w.tz, nx: w.nx, nz: w.nz };
        const gnd = u => W.heightAt(w.ax + w.tx * u, w.az + w.tz * u);
        for (let k = 0; k < w.P.length; k++) {
          const a = w.P[k], c = w.P[(k + 1) % w.P.length];
          if (Math.abs(a[1] - c[1]) > 0.15 || Math.abs(a[0] - c[0]) < 2) continue;
          const ue0 = Math.min(a[0], c[0]), ue1 = Math.max(a[0], c[0]), ye = (a[1] + c[1]) / 2;
          if (w.span((ue0 + ue1) / 2)[1] > ye + 0.2 || ye - L.y0 < 3) continue;          // nur Oberkanten (Traufe)
          // Dachrinne: vorgehängt, unten gerundet wirkt durch zwei Kästen
          G.box(F, ue0 + 0.02, ue1 - 0.02, ye - 0.16, ye - 0.04, 0.24, zinc);
          G.box(F, ue0 + 0.02, ue1 - 0.02, ye - 0.22, ye - 0.16, 0.18, zincD, 0.04);
          n.gutter++;
          // Fallrohr an einer Ecke der ersten langen Traufe, bis zum Boden, mit Bogen unten
          if (!pipeDone && ue1 - ue0 > 4) {
            const u = rnd() < 0.5 ? ue0 + 0.14 : ue1 - 0.14, g = gnd(u);
            if (ye - g > 2.5) {
              G.box(F, u - 0.05, u + 0.05, g + 0.25, ye - 0.2, 0.1, zinc, 0.05);
              G.box(F, u - 0.05, u + 0.05, g + 0.05, g + 0.25, 0.22, zincD, 0.05);
              G.box(F, u - 0.06, u + 0.06, ye - 0.35, ye - 0.3, 0.12, zincD, 0.04);   // Rohrschelle
              pipeDone = true; n.pipe++;
            }
          }
          // Satellitenschüssel an der Südseite (Spiel-z nach Süden), oben an einer Wandecke
          if (!dishDone && w.nz > 0.35 && ue1 - ue0 > 5 && ye - L.y0 > 6) {
            const u = rnd() < 0.5 ? ue0 + 0.7 : ue1 - 0.7, y = ye - 1.1;
            G.box(F, u - 0.03, u + 0.03, y - 0.03, y + 0.03, 0.32, zincD);
            G.disc(F, u, y + 0.05, 0.34, 0.38, new THREE.Color('#d9d9d4'), 14);
            G.disc(F, u, y + 0.05, 0.3, 0.385, new THREE.Color('#c4c4bf'), 14);
            dishDone = true; n.dish++;
          }
        }
      }
      n.chimney += this.chimneys(L, G, rnd, bricks, cap);
    }
    const mat = LandmarkKit.material(W, null, true);
    const m = G.mesh(mat);
    if (m) scene.add(m);
    console.info(`Altstadt-Details: ${list.length} Häuser, ${n.gutter} Dachrinnen, ${n.pipe} Fallrohre, ${n.chimney} Kamine, ${n.dish} Schüsseln`);
    return m;
  },

  // Dachhöhe an (x, z) aus den LoD2-Dachflächen des Hauses (höchste Fläche über dem Punkt) oder null
  roofAt(L, x, z) {
    const { b, X, Z, RY } = L;
    let best = null;
    for (const poly of b.r) {
      const ring = poly.filter(i => i >= 0);
      if (ring.length < 3) continue;
      const pts = [];
      for (const i of ring) pts.push(X[i], Z[i]);
      if (!U.pointInPoly(x, z, pts)) continue;
      // Ebene aus Newell-Normale
      let nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < ring.length; k++) {
        const i = ring[k], j = ring[(k + 1) % ring.length];
        nx += (RY[i] - RY[j]) * (Z[i] + Z[j]); ny += (Z[i] - Z[j]) * (X[i] + X[j]); nz += (X[i] - X[j]) * (RY[i] + RY[j]);
      }
      if (Math.abs(ny) < 1e-6) continue;
      const i0 = ring[0], y = RY[i0] - (nx * (x - X[i0]) + nz * (z - Z[i0])) / ny;
      if (best === null || y > best) best = y;
    }
    return best;
  },

  // Kamine: auf dem First (zwei gleich hohe Dachpunkte) oder neben der Spitze; Ziegel oder verputzt, Abdeckplatte
  chimneys(L, G, rnd, bricks, cap) {
    if (rnd() > 0.72) return 0;
    const { b, X, Z, RY } = L;
    let hi = -1;
    for (const poly of b.r) for (const i of poly) if (i >= 0 && (hi < 0 || RY[i] > RY[hi])) hi = i;
    if (hi < 0 || RY[hi] - L.y0 < 5) return 0;
    let mate = -1, md = 0;
    for (const poly of b.r) for (const i of poly) {
      if (i < 0 || Math.abs(RY[i] - RY[hi]) > 0.15) continue;
      const d = Math.hypot(X[i] - X[hi], Z[i] - Z[hi]);
      if (d > md) { md = d; mate = i; }
    }
    let cx = 0, cz = 0, cn = 0;
    for (const poly of b.f) for (const i of poly) if (i >= 0) { cx += X[i]; cz += Z[i]; cn++; }
    cx /= cn; cz /= cn;
    const plaster = rnd() < 0.4, col = plaster ? new THREE.Color('#d8d2c4') : bricks[Math.floor(rnd() * bricks.length)];
    const count = md > 8 && rnd() < 0.35 ? 2 : 1;
    let made = 0;
    for (let k = 0; k < count; k++) {
      let x, z;
      if (mate >= 0 && md > 2) {
        const t = count === 2 ? (k ? 0.75 : 0.25) : 0.3 + rnd() * 0.4;
        x = X[hi] + (X[mate] - X[hi]) * t; z = Z[hi] + (Z[mate] - Z[hi]) * t;
        // etwas vom First weg zur Hausmitte hin (Kamine sitzen meist knapp unter dem First)
        const dx = cx - x, dz = cz - z, dl = Math.hypot(dx, dz) || 1;
        x += dx / dl * 0.6; z += dz / dl * 0.6;
      } else {
        const dx = cx - X[hi], dz = cz - Z[hi], dl = Math.hypot(dx, dz) || 1;
        x = X[hi] + dx / dl * 1.2; z = Z[hi] + dz / dl * 1.2;
      }
      const ry = this.roofAt(L, x, z);
      if (ry === null) continue;
      const top = Math.max(ry + 0.9, RY[hi] + 0.55), s = 0.28 + rnd() * 0.08;
      const Fc = LandmarkGeo.free(x, z);
      G.box(Fc, -s, s, ry - 0.4, top, 2 * s, col, -s);
      G.box(Fc, -s - 0.06, s + 0.06, top, top + 0.09, 2 * s + 0.12, cap, -s - 0.06);
      made++;
    }
    return made;
  },
};
