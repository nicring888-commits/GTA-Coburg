// Baumgenerator (seit 05.12.2026, PROJEKT.md 7.10 „Bäume“): verzweigte Laubbäume (Stamm, Hauptäste, Seitenäste, Blattbüschel
// an den Zweigen) und Fichten (Stamm, Astquirle aus Zweigkarten), dazu Blatt-, Nadel- und Rindentextur aus der Leinwand.
// Eigener Code, Idee wie EZ-Tree (rekursive Äste mit Krümmung und Lichtwendung). Liefert nur Geometrien und Texturen;
// js/world.js treeAssets() baut daraus die Formen für Innenstadt, Umland und Impostors. ?treegen=0 → alte Formen.
// Konventionen wie bisher: Fuß bei y = 0, Laub mit Attributen position/normal/color(AO)/uv, Normalen von der Kronenmitte
// nach außen (weiche runde Schattierung), Blatttextur-Bereiche: Büschel u 0–0,5, Nadelzweig u 0,5–0,77, dichtes Laub
// u 0,78–0,97 (SOLID_U in js/world.js).
'use strict';

const TreeGen = {
  on() { return !/[?&]treegen=0\b/.test(location.search); },
  LEAF_U: [0.005, 0.495], NEEDLE_U: [0.505, 0.765],

  rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  },

  // ---------- Geometrie-Bausteine ----------
  // Sammler: Arrays für Position, Normale, Farbe, UV und Index
  buf() { return { P: [], N: [], C: [], UV: [], I: [] }; },
  geo(b, color = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
    if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.UV, 2));
    g.setIndex(b.I);
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  },
  // Röhre entlang Punkten pts ([x,y,z]) mit Radien rad; n Ecken im Umfang. Rahmen mit Paralleltransport (kein Verdrehen)
  tube(b, pts, rad, n, vScale = 1.1) {
    const V = THREE.Vector3, base = b.P.length / 3;
    const T = new V(), Nn = new V(), B = new V(), p = pts.map(q => new V(...q));
    // erster Normalenvektor quer zur Richtung
    T.subVectors(p[1], p[0]).normalize();
    Nn.set(Math.abs(T.y) < 0.9 ? 0 : 1, Math.abs(T.y) < 0.9 ? 1 : 0, 0).cross(T).normalize();
    let len = 0;
    for (let i = 0; i < p.length; i++) {
      const t2 = new V().subVectors(p[Math.min(i + 1, p.length - 1)], p[Math.max(i - 1, 0)]).normalize();
      // Paralleltransport des Normalenvektors auf die neue Richtung
      const ax = new V().crossVectors(T, t2);
      if (ax.lengthSq() > 1e-8) { const ang = Math.acos(Math.min(1, Math.max(-1, T.dot(t2)))); Nn.applyAxisAngle(ax.normalize(), ang); }
      T.copy(t2); B.crossVectors(T, Nn).normalize();
      if (i > 0) len += p[i].distanceTo(p[i - 1]);
      for (let j = 0; j <= n; j++) {
        const a = j / n * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a);
        const nx = Nn.x * cx + B.x * sy, ny = Nn.y * cx + B.y * sy, nz = Nn.z * cx + B.z * sy;
        b.P.push(p[i].x + nx * rad[i], p[i].y + ny * rad[i], p[i].z + nz * rad[i]);
        b.N.push(nx, ny, nz); b.C.push(1, 1, 1); b.UV.push(j / n, len / vScale);
      }
    }
    for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = base + i * (n + 1) + j, c = a + n + 1;
      b.I.push(a, c, a + 1, a + 1, c, c + 1);
    }
  },
  // Karte (Viereck) mit Mitte c, Achsen ax (Breite) und ay (Höhe), UV-Rechteck [u0,u1]×[v0,v1]; nrm(x,y,z) → Normale,
  // ao → Helligkeit. Beidseitig über das Material (DoubleSide)
  card(b, c, ax, ay, uv, nrm, ao) {
    const base = b.P.length / 3, [u0, u1, v0, v1] = uv;
    for (const [sx, sy, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
      const x = c.x + ax.x * sx + ay.x * sy, y = c.y + ax.y * sx + ay.y * sy, z = c.z + ax.z * sx + ay.z * sy;
      const n = nrm(x, y, z);
      b.P.push(x, y, z); b.N.push(n.x, n.y, n.z); b.C.push(ao, ao, ao); b.UV.push(u, v);
    }
    b.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  },

  // ---------- Laubbaum ----------
  // Arten: Form der Krone über Astwinkel, Längen und Leittrieb
  SPECIES: {
    linde: { H: 2.6, leader: 0.9, limbs: 5, limbAng: 0.75, limbLen: 3.3, sub: 4, subAng: 0.8, subLen: 1.7, bend: 0.22, up: 0.18, cards: 7, card: 0.95, r0: 0.27 },
    ahorn: { H: 2.2, leader: 0.4, limbs: 6, limbAng: 0.95, limbLen: 3.5, sub: 4, subAng: 0.85, subLen: 1.8, bend: 0.25, up: 0.12, cards: 7, card: 0.95, r0: 0.29 },
    eiche: { H: 1.9, leader: 0.2, limbs: 4, limbAng: 1.1, limbLen: 3.6, sub: 5, subAng: 0.9, subLen: 1.7, bend: 0.4, up: 0.05, cards: 7, card: 0.95, r0: 0.31 },
  },
  // detail 1 Innenstadt, 0 Umland. Liefert { wood, woodFar, leaves, leavesFar }
  broadleaf(kind, seed, detail = 1) {
    const S = this.SPECIES[kind], rnd = this.rng(seed), V = THREE.Vector3, up = new V(0, 1, 0);
    const branches = [];   // { pts, rad, lvl }
    // Ast wachsen lassen: Start p, Richtung d, Länge L, Radius r; Krümmung und Lichtwendung je Abschnitt
    const grow = (p, d, L, r, lvl, segs) => {
      const pts = [p.clone()], rad = [r], dir = d.clone();
      for (let i = 1; i <= segs; i++) {
        dir.add(new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(S.bend)).add(up.clone().multiplyScalar(S.up)).normalize();
        if (lvl === 2) dir.y -= 0.04 * i;   // Seitenäste hängen außen leicht durch
        dir.normalize();
        pts.push(pts[i - 1].clone().addScaledVector(dir, L / segs));
        rad.push(r * (1 - 0.62 * i / segs));
      }
      const br = { pts, rad, lvl, dir: dir.clone() }; branches.push(br); return br;
    };
    // Abzweig: um die Elternrichtung um az gedreht, Winkel ang von ihr weg
    const child = (pd, az, ang) => {
      const side = new V().crossVectors(pd, Math.abs(pd.y) > 0.95 ? new V(1, 0, 0) : up).normalize();
      return pd.clone().applyAxisAngle(side, ang).applyAxisAngle(pd, az).normalize();
    };
    const trunkTop = S.H + S.leader * 2.4;
    const trunk = grow(new V(0, -0.3, 0), up.clone(), trunkTop + 0.3, S.r0, 0, 4);
    trunk.rad[0] = S.r0 * 1.35;   // Stammfuß breiter
    let az = rnd() * 6.28;
    const limbs = [];
    for (let i = 0; i < S.limbs; i++) {
      az += 2.39996 + (rnd() - 0.5) * 0.5;   // goldener Winkel
      const t = (S.H + (trunkTop - S.H) * (i / S.limbs) * 0.85) / (trunkTop + 0.3);
      const idx = t * 4, k = Math.min(3, Math.floor(idx)), f = idx - k;
      const p = trunk.pts[k].clone().lerp(trunk.pts[k + 1], f);
      const d = child(up, az, S.limbAng * (0.8 + rnd() * 0.4) * (1 - 0.35 * i / S.limbs));
      const L = S.limbLen * (0.8 + rnd() * 0.35) * (1 - 0.25 * i / S.limbs);
      limbs.push(grow(p, d, L, S.r0 * 0.55 * (1 - 0.3 * i / S.limbs), 1, 3));
    }
    // Leittrieb oben als Hauptast
    if (S.leader > 0.3) limbs.push(grow(trunk.pts[4].clone(), up.clone(), S.limbLen * 0.75, S.r0 * 0.4, 1, 3));
    const subs = [];
    for (const lb of limbs) {
      let a2 = rnd() * 6.28;
      for (let j = 0; j < S.sub; j++) {
        a2 += 2.39996;
        const t = 0.35 + 0.6 * (j + rnd() * 0.5) / S.sub, idx = t * 3, k = Math.min(2, Math.floor(idx)), f = idx - k;
        const p = lb.pts[k].clone().lerp(lb.pts[k + 1], f), pd = lb.pts[k + 1].clone().sub(lb.pts[k]).normalize();
        const r = lb.rad[k] * (1 - f) + lb.rad[k + 1] * f;
        subs.push(grow(p, child(pd, a2, S.subAng * (0.75 + rnd() * 0.5)), S.subLen * (0.75 + rnd() * 0.5) * (1.05 - 0.3 * t), r * 0.6, 2, 2));
      }
    }
    // Holz: nah Stamm 8 Ecken, Äste 5/3; fern nur Stamm und Hauptäste mit 4/3 Ecken
    const wb = this.buf(), wf = this.buf();
    const nd = detail ? 1 : 0;
    for (const br of branches) {
      if (br.lvl === 0) { this.tube(wb, br.pts, br.rad, 7 + nd, 1.2); this.tube(wf, [br.pts[0], br.pts[4]], [br.rad[0], br.rad[4]], 4, 1.2); }
      else if (br.lvl === 1) { this.tube(wb, br.pts, br.rad, 4 + nd, 1.2); this.tube(wf, [br.pts[0], br.pts[3]], [br.rad[0], br.rad[3]], 3, 1.2); }
      else this.tube(wb, br.pts, br.rad, 3, 1.2);
    }
    // Blattbüschel: an den Seitenästen (äußere Hälfte und Spitze) und an der äußeren Hälfte der Hauptäste
    const spots = [];
    for (const br of subs) {
      const n = Math.round(S.cards * (detail ? 1 : 0.6));
      for (let i = 0; i < n; i++) {
        const t = 0.3 + 0.7 * (i + rnd()) / n, k = Math.min(1, Math.floor(t * 2)), f = t * 2 - k;
        spots.push(br.pts[k].clone().lerp(br.pts[k + 1], f).add(new V(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).multiplyScalar(1.1)));
      }
    }
    for (const br of limbs) for (let i = 0; i < (detail ? 3 : 2); i++) {
      const t = 0.6 + 0.4 * rnd(), k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k;
      spots.push(br.pts[k].clone().lerp(br.pts[k + 1], f).add(new V(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5).multiplyScalar(0.8)));
    }
    // Kronenmitte und -radius aus den Büscheln (für Normalen und Eigenschatten)
    const cen = new V(); spots.forEach(s => cen.add(s)); cen.divideScalar(spots.length);
    let R = 0; spots.forEach(s => { R = Math.max(R, Math.hypot(s.x - cen.x, (s.y - cen.y) * 1.2, s.z - cen.z)); });
    const nrm = (x, y, z) => { const n = new V(x - cen.x, y - cen.y + R * 0.45, z - cen.z); return n.normalize(); };
    const ao = s => Math.min(1.05, Math.max(0.35, 0.42 + 0.5 * Math.hypot(s.x - cen.x, s.y - cen.y, s.z - cen.z) / R + 0.18 * (s.y - cen.y) / R));
    const lb = this.buf(), lf = this.buf(), U0 = this.LEAF_U;
    const place = (b, s, size) => {
      // Karte schräg nach außen, mit zufälliger Drehung um die eigene Achse
      const out = new V(s.x - cen.x, (s.y - cen.y) * 0.6, s.z - cen.z).normalize();
      const n = out.clone().add(new V(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).multiplyScalar(0.75)).normalize();
      n.y *= 0.5; n.normalize();   // keine flach liegenden Karten (von der Seite nur ein Strich)
      const q = new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5);
      const ax = new V().crossVectors(n, q).normalize(), ay = new V().crossVectors(n, ax).normalize();
      this.card(b, s, ax.multiplyScalar(size), ay.multiplyScalar(size), [U0[0], U0[1], 0.25, 0.75], nrm, ao(s));
    };
    spots.forEach((s, i) => {
      place(lb, s, S.card * (0.8 + rnd() * 0.45) * (detail ? 1 : 1.18));
      if (i % 3 === 0) place(lf, s, S.card * 1.75);   // fern: jede dritte Stelle, größer
    });
    return { wood: this.geo(wb, false), woodFar: this.geo(wf, false), leaves: this.geo(lb), leavesFar: this.geo(lf), crown: { cen, R } };
  },

  // ---------- Fichte ----------
  // Stamm bis zur Spitze, Astquirle alle ≈ 0,5 m; jeder Ast eine flache Zweigkarte, leicht hängend, nach oben kürzer
  conifer(seed, detail = 1) {
    const rnd = this.rng(seed), V = THREE.Vector3, Ht = 9.2, y0 = 1.5, maxL = 2.4;
    const wb = this.buf(), wf = this.buf(), lb = this.buf(), lf = this.buf(), U0 = this.NEEDLE_U;
    this.tube(wb, [[0, -0.3, 0], [0, 3, 0], [0, 6, 0], [0, Ht, 0]], [0.3, 0.22, 0.13, 0.02], detail ? 6 : 5, 1.2);
    this.tube(wf, [[0, -0.3, 0], [0, Ht * 0.7, 0]], [0.28, 0.08], 4, 1.2);
    const cen = new V(0, Ht * 0.45, 0);
    const nrm = (x, y, z) => new V(x, (y - cen.y) * 0.5 + 1.2, z).normalize();
    const step = detail ? 0.46 : 0.6;
    let az = rnd() * 6.28;
    for (let y = y0, w = 0; y < Ht - 0.3; y += step * (0.85 + rnd() * 0.3), w++) {
      const f = (y - y0) / (Ht - y0), L = maxL * Math.pow(1 - f, 0.95) + 0.35, n = detail ? 5 : 4;
      for (let i = 0; i < n; i++) {
        az += 6.283 / n + (rnd() - 0.5) * 0.5;
        const d = new V(Math.cos(az), -0.12 - 0.25 * (1 - f) + (rnd() - 0.5) * 0.1, Math.sin(az)).normalize();
        const side = new V(-Math.sin(az), 0, Math.cos(az));
        // Karte: längs des Astes (u von Stamm zur Spitze), quer flach mit leichter Neigung
        const c = new V(0, y, 0).addScaledVector(d, L / 2);
        c.y -= 0.12 * L;   // Spitze hängt
        const ax = d.clone().multiplyScalar(L / 2), ay = side.clone().multiplyScalar(L * 0.3).add(new V(0, L * 0.08, 0));
        const ao = Math.min(1.05, 0.62 + 0.38 * f + 0.1 * rnd());
        this.card(lb, c, ax, ay, [U0[0], U0[1], 0.27, 0.73], nrm, ao);
        const v = new V(0, 1, 0).addScaledVector(d, -d.y).normalize().multiplyScalar(L * 0.22).addScaledVector(side, L * 0.08);
        if (detail) this.card(lb, c, ax, v, [U0[0], U0[1], 0.27, 0.73], nrm, ao * 0.92);
        // fern: jeder zweite Quirl, jeder zweite Ast, flach und steil gekreuzt, größer (füllt die Lücken)
        if (i % 2 === 0 && w % 2 === 0) {
          const cf = c.clone().addScaledVector(d, L * 0.05), axf = ax.clone().multiplyScalar(1.2);
          this.card(lf, cf, axf, ay.clone().multiplyScalar(1.9), [U0[0], U0[1], 0.27, 0.73], nrm, ao);
          this.card(lf, cf, axf, v.clone().multiplyScalar(2.2), [U0[0], U0[1], 0.27, 0.73], nrm, ao * 0.92);
        }
      }
    }
    // Spitze
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI / 2, ax = new V(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35), ay = new V(0, 0.55, 0);
      this.card(lb, new V(0, Ht - 0.15, 0), ax, ay, [U0[0], U0[1], 0.27, 0.73], nrm, 1);
      this.card(lf, new V(0, Ht - 0.15, 0), ax, ay, [U0[0], U0[1], 0.27, 0.73], nrm, 1);
    }
    return { wood: this.geo(wb, false), woodFar: this.geo(wf, false), leaves: this.geo(lb), leavesFar: this.geo(lf) };
  },

  // ---------- Texturen ----------
  // Blatttextur 1024²: Büschel (u 0–0,5) mit gezeichneten Blättern an Zweigen, Nadelzweig (u 0,5–0,77), dichtes Laub
  // (u 0,78–0,97 wie bisher, für Hüllen und Büsche)
  leafCanvas() {
    const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d'), rnd = this.rng(9);
    const leaf = (x, y, len, wid, rot, v, warm) => {
      c.save(); c.translate(x, y); c.rotate(rot);
      const r = Math.round(v * (140 + warm * 45)), g = Math.round(v * (200 + warm * 10)), b = Math.round(v * (92 - warm * 30));
      const gr = c.createLinearGradient(0, -wid, 0, wid);
      gr.addColorStop(0, `rgb(${Math.min(255, r + 25)},${Math.min(255, g + 25)},${b + 10})`); gr.addColorStop(1, `rgb(${r},${g},${b})`);
      c.fillStyle = gr;
      // Blatt mit Spitze (zwei Bögen), Stiel
      c.beginPath(); c.moveTo(-len, 0);
      c.quadraticCurveTo(-len * 0.2, -wid * 1.5, len, 0); c.quadraticCurveTo(-len * 0.2, wid * 1.5, -len, 0); c.fill();
      c.strokeStyle = `rgba(30,40,15,0.35)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-len * 1.35, 0); c.lineTo(len * 0.85, 0); c.stroke();
      c.restore();
    };
    // Büschel (Feld x 0–512, y 256–768): kurze Zweige vom unteren Rand in die Wolke, Blätter an den Zweigen, gefüllte
    // ovale Wolke, außen locker; hinten dunkler, vorn heller
    const cx = 256, cy = 512, RX = 232, RY = 236;
    const inside = (x, y) => ((x - cx) / RX) ** 2 + ((y - cy) / RY) ** 2;
    c.lineCap = 'round';
    const twigs = [];
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i - 5) * 0.3 + (rnd() - 0.5) * 0.15, bx = cx + (rnd() - 0.5) * 40, by = cy + RY * 0.92;
      let L = 120; while (inside(bx + Math.cos(a) * (L + 10), by + Math.sin(a) * (L + 10)) < 0.72) L += 10;
      const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L;
      c.strokeStyle = 'rgb(82,66,46)'; c.lineWidth = 4.5 - Math.abs(i - 5) * 0.3;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2 + (rnd() - 0.5) * 30, (by + ey) / 2, ex, ey); c.stroke();
      twigs.push([bx, by, ex, ey]);
    }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 700; i++) {
      // Lage: an einem Zweig (äußere 70 %) oder frei in der Wolke
      let x, y;
      if (rnd() < 0.7) { const tw = twigs[Math.floor(rnd() * twigs.length)], s = 0.3 + 0.7 * rnd(); x = tw[0] + (tw[2] - tw[0]) * s + (rnd() - 0.5) * 60; y = tw[1] + (tw[3] - tw[1]) * s + (rnd() - 0.5) * 60; }
      else { const a = rnd() * 6.283, rr = Math.sqrt(rnd()); x = cx + Math.cos(a) * rr * RX; y = cy + Math.sin(a) * rr * RY; }
      const d = inside(x, y); if (d > 0.92 || (d > 0.7 && rnd() < 0.5)) continue;
      const v = 0.5 + pass * 0.17 + rnd() * 0.16 - 0.12 * d;
      leaf(x, y, 15 + rnd() * 8, 6.5 + rnd() * 3, rnd() * 6.283, Math.min(1, v), rnd() < 0.1 ? 1 : 0);
    }
    // Nadelzweig: Mitteltrieb von links nach rechts, Seitentriebe, dichte kurze Nadeln (Fichte)
    const x0 = 520, x1 = 780, my = 512;
    const needle = (x, y, a, l, v) => {
      c.strokeStyle = `rgb(${Math.round(100 * v)},${Math.round(165 * v)},${Math.round(86 * v)})`; c.lineWidth = 2.2;   // hell genug für die dunkle Instanzfarbe der Fichten
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    };
    const shoot = (ax, ay, bx, by, w) => {
      const n = Math.hypot(bx - ax, by - ay) / 2.4, a = Math.atan2(by - ay, bx - ax);
      for (let i = 0; i < n; i++) {
        const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, l = w * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)));
        for (const s of [-1, 1]) needle(x, y, a + s * (0.9 + rnd() * 0.3), l * (0.8 + rnd() * 0.4), 0.6 + rnd() * 0.5);
      }
      c.strokeStyle = 'rgb(84,64,40)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    };
    for (let i = 0; i < 14; i++) {
      const t = 0.08 + i / 15 * 0.85, sx = x0 + (x1 - x0) * t, len = (1 - t) * 230 + 50;
      for (const s of [-1, 1]) shoot(sx, my, sx + len * 0.45, my + s * len * (0.75 + rnd() * 0.2), 26 * (1 - t * 0.5));
    }
    shoot(x0, my, x1 - 4, my, 34);
    // dichtes Laub (für Hüllen, Büsche, ferne Formen)
    c.fillStyle = 'rgb(88,108,62)'; c.fillRect(798, 0, 196, S);
    for (let i = 0; i < 2600; i++) leaf(800 + rnd() * 192, rnd() * S, 13 + rnd() * 8, 6 + rnd() * 3, rnd() * 6.283, 0.42 + rnd() * 0.55, rnd() < 0.25 ? 1 : 0);
    return cv;
  },
  // Rinde 256 × 512: Längsfurchen und kurze Querrisse, braungrau; wiederholt sich (RepeatWrapping)
  barkCanvas() {
    const W = 256, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), rnd = this.rng(31);
    c.fillStyle = '#6b5d4e'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) { const v = 70 + rnd() * 60; c.fillStyle = `rgba(${v + 18},${v + 8},${v - 6},0.35)`; c.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 6, 6 + rnd() * 30); }
    for (let i = 0; i < 46; i++) {
      // Furche: wellige dunkle Linie über die ganze Höhe (oben und unten gleich, damit es sich wiederholt)
      const x = rnd() * W, w = 2 + rnd() * 4, ph = rnd() * 6.28;
      c.strokeStyle = `rgba(32,24,18,${0.45 + rnd() * 0.35})`; c.lineWidth = w; c.beginPath();
      for (let y = 0; y <= H; y += 8) { const xx = x + Math.sin(y / H * 6.283 * 2 + ph) * 6; y ? c.lineTo(xx, y) : c.moveTo(xx, y); }
      c.stroke();
    }
    for (let i = 0; i < 160; i++) { c.strokeStyle = 'rgba(30,22,16,0.4)'; c.lineWidth = 1.5; const x = rnd() * W, y = rnd() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 + rnd() * 14, y + (rnd() - 0.5) * 4); c.stroke(); }
    return cv;
  },
};
window.TreeGen = TreeGen;
