// Wahrzeichen von Hand (seit v3.31.0): Bauteile auf den amtlichen LoD2-Hüllen der Wahrzeichen. Die Form (Grundriss,
// Höhen, Dächer) kommt aus LoD2, die Farbe aus LANDMARK_LOD2 / LANDMARK_AREAS in world.js (Stein statt Putz, keine
// Wohnhausfenster). Hier kommen dazu: Fenster in der Bauart des Hauses (Spitzbogen, Rundbogen, kleine Burgfenster) mit
// Gewände und Sohlbank, Gesimsbänder, gequaderter Sockel, Zinnen an der Traufe, Strebepfeiler.
// Alles nach den Beschreibungen in recherche/referenz-coburg.md nachempfunden, nicht vermessen.
'use strict';

// Je Bauart: rows = Fensterreihen { y: Unterkante über dem Hausfuß, h: Höhe (stretch: bis knapp unter die Traufe),
// w: Breite, arch: 'gothic' | 'round' | 'rect' }, bay = Achsabstand, edge = Rand frei an den Wandenden,
// cornices = Gesimse (m über dem Hausfuß), eaveCornice = Gesims unter der Traufe, merlons = Zinnen auf waagrechten
// Traufen, plinth = gequaderter Sockel bis zu dieser Höhe, buttress = Strebepfeiler (Abstand), skip = Anteil
// weggelassener Fenster (unregelmäßige Burgfassaden), frame/glass/stone = Farben
const LANDMARK_DECO = {
  // Schloss Ehrenburg: neugotische Fassade nach Schinkel, Spitzbogenfenster, Zinnenkranz, Gesimsbänder
  ehrenburg: {
    rows: [{ y: 1.3, h: 2.6, w: 1.35, arch: 'gothic' }, { y: 5.8, h: 3.0, w: 1.4, arch: 'gothic' },
      { y: 10.4, h: 3.0, w: 1.4, arch: 'gothic' }, { y: 14.9, h: 2.4, w: 1.25, arch: 'gothic' }],
    bay: 3.5, edge: 1.4, cornices: [4.9, 9.4, 14.0], eaveCornice: true, merlons: true, plinth: 1.0,
    frame: '#ebe3cd', glass: '#262b30', stone: '#c4b693',
  },
  // Landestheater: klassizistisch, gequadertes Erdgeschoss mit Bogenöffnungen, hohe Rundbogenfenster darüber
  theater: {
    rows: [{ y: 0.6, h: 3.4, w: 2.0, arch: 'round', door: true }, { y: 5.9, h: 4.3, w: 1.7, arch: 'round' },
      { y: 11.4, h: 1.5, w: 1.3, arch: 'rect' }],
    bay: 3.7, edge: 1.6, cornices: [5.2, 10.8], eaveCornice: true, plinth: 5.0,
    frame: '#efe7d3', glass: '#22272c', stone: '#cdbf9e',
  },
  // Morizkirche: hohe Maßwerkfenster mit Spitzbogen zwischen Strebepfeilern, dunkel verwitterter Sandstein
  moriz: {
    rows: [{ y: 4.2, h: 0, stretch: 3.2, maxH: 13, w: 2.3, arch: 'gothic', tracery: true }],
    bay: 6.6, edge: 2.2, buttress: 6.6, plinth: 1.2, minWall: 7,
    frame: '#9a8f7c', glass: '#2a2d33', stone: '#7a705f',
  },
  // Veste: Bruchsteinmauern mit wenigen kleinen Fenstern, Zinnen auf flachen Mauerkronen
  veste: {
    rows: [{ y: 3.2, h: 1.4, w: 0.95, arch: 'rect' }, { y: 7.2, h: 1.5, w: 1.0, arch: 'rect' },
      { y: 11.2, h: 1.5, w: 1.0, arch: 'rect' }, { y: 15.2, h: 1.4, w: 0.95, arch: 'rect' }],
    bay: 4.2, edge: 1.5, skip: 0.35, merlons: 'flat', plinth: 1.5,
    frame: '#cfc4ac', glass: '#22252a', stone: '#a89c84',
  },
};

const LandmarkKit = {
  build(W, scene) {
    const list = (W.landmarkLod2 || []).filter(L => L.lm && L.lm.deco && LANDMARK_DECO[L.lm.deco]);
    if (!list.length) return null;
    const G = new LandmarkGeo();
    let n = 0;
    for (const L of list) n += this.decorate(W, L, LANDMARK_DECO[L.lm.deco], G);
    const mesh = G.mesh(W.surfaceMat ? W.surfaceMat({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    if (mesh) scene.add(mesh);
    console.info(`Wahrzeichen: ${list.length} LoD2-Teile mit ${n} Bauteilen`);
    return mesh;
  },

  // Bauteile für ein LoD2-Haus; gibt die Zahl der Bauteile zurück
  decorate(W, L, D, G) {
    const { b, X, Z, RY, y0 } = L;
    const rnd = U.rng(U.hashStr((L.name || L.lm.area || '') + b.o[0] + ',' + b.o[1]));
    const frame = new THREE.Color(D.frame), glass = new THREE.Color(D.glass), stone = new THREE.Color(D.stone);
    const wallC = new THREE.Color(L.lm.wall || '#cccccc');
    let count = 0;
    for (const poly of b.w) {
      const rings = W.lodRings(poly), ring = rings[0];
      const n = W.newell(ring, X, RY, Z);
      if (!n || Math.abs(n[1]) > 0.2) continue;           // nur senkrechte Wände
      const hl = Math.hypot(n[0], n[2]), nx = n[0] / hl, nz = n[2] / hl;
      const tx = -nz, tz = nx;                             // entlang der Wand
      const i0 = ring[0], ax = X[i0], az = Z[i0];
      const P = ring.map(i => [(X[i] - ax) * tx + (Z[i] - az) * tz, RY[i]]);
      let uMin = Infinity, uMax = -Infinity, top = -Infinity;
      for (const q of P) { uMin = Math.min(uMin, q[0]); uMax = Math.max(uMax, q[0]); top = Math.max(top, q[1]); }
      const len = uMax - uMin;
      if (len < 2.5 || top - y0 < 3) continue;
      // Brandwand (direkt an ein anderes Haus gebaut): keine Fenster
      const um = (uMin + uMax) / 2, mx = ax + tx * um, mz = az + tz * um;
      if (W.insideBuilding(mx + nx * 1.2, mz + nz * 1.2, 0)) continue;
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
      const at = (u, y, off) => [ax + tx * u + nx * off, y, az + tz * u + nz * off];
      const F = { at, tx, tz, nx, nz };
      const gnd = u => W.heightAt(ax + tx * u, az + tz * u);
      // Sockel (gequadert): etwas vorstehend, dunkler, mit Fugen
      if (D.plinth) {
        for (let u = uMin + 0.05; u < uMax - 0.05; u += 2.4) {
          const u1 = Math.min(uMax - 0.05, u + 2.4), s0 = span(u), s1 = span(u1);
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
        for (let u = uMin; u <= uMax + 1e-6; u += Math.max(0.5, len / 40)) {
          const s = span(Math.min(u, uMax - 0.01));
          const ok = s[1] >= y + h + 0.2 && s[0] <= y - 0.1;
          if (ok && a === null) a = u;
          if ((!ok || u >= uMax - 1e-6) && a !== null) { const e = ok ? uMax : u; if (e - a > 1) { G.box(F, a, e, y, y + h, out, col); count++; } a = null; }
        }
      };
      for (const c of D.cornices || []) band(y0 + c, 0.28, 0.2, stone);
      // Traufe: waagrechte obere Kanten (Gesims darunter, Zinnen darauf)
      for (let k = 0; k < P.length; k++) {
        const a = P[k], c = P[(k + 1) % P.length];
        if (Math.abs(a[1] - c[1]) > 0.15 || Math.abs(a[0] - c[0]) < 1.5) continue;
        const ue0 = Math.min(a[0], c[0]), ue1 = Math.max(a[0], c[0]), ye = (a[1] + c[1]) / 2;
        if (span((ue0 + ue1) / 2)[1] > ye + 0.2 || ye - y0 < 4) continue;   // nur Oberkanten
        if (D.eaveCornice) { G.box(F, ue0, ue1, ye - 0.45, ye - 0.05, 0.3, stone); count++; }
        const flatTop = this.flatAbove(L, ue0, ue1, ye, F, ax, az);
        if (D.merlons === true || (D.merlons === 'flat' && flatTop)) {
          const step = 1.9, m = Math.floor((ue1 - ue0 - 0.4) / step);
          if (m >= 1) {
            const o = ue0 + (ue1 - ue0 - (m * step - 1.0)) / 2;
            G.box(F, ue0, ue1, ye - 0.05, ye + 0.45, 0.35, wallC, -0.25);   // Brüstung
            for (let j = 0; j < m; j++) { G.box(F, o + j * step, o + j * step + 1.0, ye + 0.45, ye + 1.35, 0.35, wallC, -0.25); count++; }
          }
        }
      }
      // Strebepfeiler (Kirche): auf langen Wänden in gleichen Abständen, oben abgeschrägt
      const piers = [];
      if (D.buttress && len >= (D.minWall || 0)) {
        const m = Math.floor(len / D.buttress);
        for (let j = 0; j <= m; j++) {
          const u = uMin + (len - m * D.buttress) / 2 + j * D.buttress;
          if (u < uMin + 0.6 || u > uMax - 0.6) continue;
          const s = span(u), h = s[1] - y0;
          if (h < 6) continue;
          const yt = y0 + h * 0.72;
          G.box(F, u - 0.6, u + 0.6, gnd(u) - 0.6, yt - 1.6, 1.1, stone);
          G.box(F, u - 0.55, u + 0.55, yt - 1.6, yt, 0.6, stone);
          piers.push(u); count++;
        }
      }
      // Fenster
      const bay = D.bay, ncol = Math.floor((len - 2 * D.edge) / bay) + 1;
      if (ncol < 1) continue;
      const cols = [];
      if (piers.length >= 2) for (let j = 0; j + 1 < piers.length; j++) cols.push((piers[j] + piers[j + 1]) / 2);
      else { const u0 = uMin + (len - (ncol - 1) * bay) / 2; for (let j = 0; j < ncol; j++) cols.push(u0 + j * bay); }
      for (const r of D.rows) {
        for (const u of cols) {
          if (D.skip && rnd() < D.skip) continue;
          const w = r.w, yb = y0 + r.y;
          const sL = span(u - w / 2 - 0.3), sM = span(u), sR = span(u + w / 2 + 0.3);
          const topMin = Math.min(sL[1], sM[1], sR[1]);
          let h = r.h;
          if (r.stretch) h = Math.min(r.maxH || 99, topMin - yb - r.stretch);
          if (h < 1.2 || yb + h > topMin - 0.6 || Math.max(sL[0], sM[0], sR[0]) > yb - 0.2) continue;
          if (r.door && gnd(u) > yb - 0.1) continue;
          G.window(F, u, yb, w, h, r.arch, frame, glass, r.tracery);
          count++;
        }
      }
    }
    return count;
  },

  // Liegt über der Traufkante ein flaches Dach (Mauerkrone, Plattform)? Dann gehören Zinnen darauf
  flatAbove(L, u0, u1, ye, F, ax, az) {
    const { b, X, Z, RY } = L, um = (u0 + u1) / 2, px = ax + F.tx * um - F.nx * 0.8, pz = az + F.tz * um - F.nz * 0.8;
    for (const poly of b.r) {
      const ring = poly.filter(i => i >= 0);
      let flat = true, inside = false;
      for (const i of ring) if (Math.abs(RY[i] - ye) > 0.4) { flat = false; break; }
      if (!flat) continue;
      const pts = []; for (const i of ring) pts.push(X[i], Z[i]);
      inside = U.pointInPoly(px, pz, pts);
      if (inside) return true;
    }
    return false;
  },
};

// Sammelt Dreiecke (Position, Normale, Farbe) für ein gemeinsames Mesh
class LandmarkGeo {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  tri(a, b, c, n, col) {
    this.pos.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) { this.nor.push(n[0], n[1], n[2]); this.col.push(col.r, col.g, col.b); }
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
    if (back < 0) this.quad(p(u1, y0, b0), p(u0, y0, b0), p(u0, y1, b0), p(u1, y1, b0), [-nx, 0, -nz], col); // hinten (frei stehend)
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
  // Fenster: Gewände (hell, etwas größer), Glas zurückgesetzt wirkt durch dunkle Farbe, Sohlbank, Sprossen/Maßwerk
  window(F, u, yb, w, h, arch, frame, glass, tracery) {
    const N = [F.nx, 0, F.nz];
    this.flat(F, LandmarkGeo.outline(w, h, arch, 0.18), u, yb, 0.04, N, frame);
    this.flat(F, LandmarkGeo.outline(w, h, arch, 0), u, yb, 0.07, N, glass);
    this.box(F, u - w / 2 - 0.25, u + w / 2 + 0.25, yb - 0.24, yb - 0.06, 0.16, frame);       // Sohlbank
    const bar = (u0, u1, y0, y1) => this.box(F, u0, u1, y0, y1, 0.1, frame);
    if (tracery) {
      // Maßwerk: zwei Bahnen mit Mittelpfosten, Querriegel, Kreis im Bogenfeld (als Ring aus Stäben)
      const r = w / 2, ys = h - r * 1.25;
      bar(u - 0.06, u + 0.06, yb, yb + ys + r * 0.4);
      for (let y = yb + 2.6; y < yb + ys - 0.5; y += 2.6) bar(u - r, u + r, y - 0.05, y + 0.05);
      const cy = yb + ys + r * 0.62, cr = r * 0.42;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2, a2 = (k + 1) / 8 * Math.PI * 2;
        const x0 = u + Math.cos(a) * cr, y0 = cy + Math.sin(a) * cr, x1 = u + Math.cos(a2) * cr, y1 = cy + Math.sin(a2) * cr;
        bar(Math.min(x0, x1) - 0.04, Math.max(x0, x1) + 0.04, Math.min(y0, y1) - 0.04, Math.max(y0, y1) + 0.04);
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
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}
