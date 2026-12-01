// PROJECT COBURG REALITY – Facade Layout (Phase 1, P1).
// Rechnet für Häuser aus der Gebäudedatenbank (js/reality.js) in JavaScript, wie ihre Fassaden gegliedert sind:
// Geschosse, Erdgeschosshöhe, Fensterachsen je Wand, Ladenzone, Fensterart und der Zufallswert je Haus (an der stabilen
// ID statt an der Farbe). Der Fassadenshader (world.js facadeShader) liest dieselben Werte über das Vertex-Attribut
// aBldg (x = 1000 + Zeile in der Datentextur, y = Achsen dieser Wand) und die Datentextur realityTex. Häuser ohne Eintrag
// haben kein aBldg (bzw. 0) und laufen unverändert durch den bisherigen Shadercode (Ausgabe bitgleich).
//
// Datentextur: eine Zeile je Haus (Zeile 0 = kein Eintrag), zwei Texel RGBA32F:
//   Texel 0: Geschosse (0 = wie bisher), EG-Verhältnis (EG-Höhe / OG-Höhe), Laden (0 wie bisher, 1 ja, 2 nein), Fensterart
//   Texel 1: Zufall 1, Zufall 2 (aus der ID), Fensterfamilie (P2), Nischentiefe in m (P2)
// Fensterfamilie: 1 Sprossen, 2 Kreuzstock, 3 modern, 4 Segmentbogen, 5 Rundbogen (0 = wie Sprossen)
// Debug: window.FacadeLayout.plan(FacadeLayout.house(index), { W, Hs, axes }) bzw. FacadeLayout.rows
const FacadeLayout = {
  rows: [],              // Zeile → Hausdaten (Index 0 leer)
  byIndex: new Map(),    // LoD2-Index → Hausdaten
  tex: null,

  // Grenzen, in denen DB-Werte übernommen werden; außerhalb gilt die bisherige Rechnung (Daten passen nicht zur Höhe)
  LIM: { geschoss: [2.5, 5.0], eg: [2.8, 5.6], achse: [1.4, 4.8] },
  FAMILY: { sprossen: 1, kreuzstock: 2, modern: 3, band: 3, segmentbogen: 4, rundbogen: 5 },
  // Nischentiefe (Mauerstärke bis zur Glasebene): Nachkrieg/Neubau flach, Gründerzeit/Klassizismus tief
  DEPTH: { nachkrieg: 0.09, neubau: 0.08, zwischenkrieg: 0.13, gruenderzeit: 0.2, klassizismus: 0.19, 'geschaeftshaus-historismus': 0.22 },
  EG_RATIO: { laden: 1.3, 'laden-pfeiler': 1.32, arkade: 1.38, rundbogen: 1.38, durchgang: 1.3, wohnen: 1.12 },

  // ID → zwei Zufallswerte in [0, 1) (FNV-1a), damit der Zufall nicht mehr an der Wandfarbe hängt
  seed(id) {
    let h = 2166136261 >>> 0, g = 0x9e3779b9;
    for (let i = 0; i < id.length; i++) { h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; g = Math.imul(g ^ id.charCodeAt(i), 2246822519) >>> 0; }
    return [(h >>> 8) / 16777216, (g >>> 8) / 16777216];
  },

  init(R) {
    this.rows = [null]; this.byIndex.clear(); this.tex = null;
    if (!R || !R.byIndex) return this;
    for (const r of [...R.byIndex.values()].sort((a, b) => a.i - b.i)) {
      const m = r.m || {};
      // nur Häuser mit belegten Merkmalen (Foto oder Nachbarfoto); „unbelegt“ bleibt wie bisher
      if (!m.sicherheit || m.sicherheit === 'unbelegt') continue;
      const s = this.seed(r.id);
      const info = {
        row: this.rows.length, i: r.i, id: r.id, adr: r.adr, m,
        nF: m.geschosse > 0 ? m.geschosse : 0,
        egRatio: this.EG_RATIO[m.eg] || 1.25,
        shop: !m.eg ? 0 : m.eg === 'wohnen' ? 2 : 1,
        winK: m.faschen === 'sandstein' ? 1 : 2,   // 1 Sandsteingewände, 2 Putzfaschen (Klappläden für DB-Häuser im Shader aus)
        family: this.FAMILY[m.fenster] || 0,
        depth: this.DEPTH[r.k] || 0.16,
        seed: s,
        f: (r.f || []).map(q => { const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz) || 1; return { a: [q[0], q[1]], b: [q[2], q[3]], t: [dx / L, dz / L], L }; }),
      };
      this.rows.push(info);
      this.byIndex.set(r.i, info);
    }
    return this;
  },
  house(index) { return this.byIndex.get(index) || null; },

  // Fassadenfarbe (P3) aus merkmale.farbe (Fotoeindruck) leicht entsättigt, damit sie in der Bildbearbeitung des Spiels
  // nicht greller wirkt als die Palette der Altstadt; null = Palette wie bisher
  color(index) {
    const info = this.house(index), hex = info && info.m.farbe;
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255);
    const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return '#' + c.map(v => Math.round(Math.max(0, Math.min(1, l + (v - l) * 0.9)) * 255).toString(16).padStart(2, '0')).join('');
  },

  // Straßenfassade der DB zu einer LoD2-Wand (Mitte cx, cz, Richtung tx, tz entlang der Wand): gleiche Richtung und die
  // Wandmitte liegt höchstens 1,5 m neben der Fassadenkante. Liefert den Index in info.f oder −1.
  matchWall(info, cx, cz, tx, tz) {
    let best = -1, bd = 1.5;
    info.f.forEach((f, k) => {
      if (Math.abs(f.t[0] * tx + f.t[1] * tz) < 0.97) return;
      const px = cx - f.a[0], pz = cz - f.a[1], u = px * f.t[0] + pz * f.t[1];
      if (u < -1 || u > f.L + 1) return;
      const d = Math.abs(px * f.t[1] - pz * f.t[0]);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  },

  // Achsen dieser Wand: Hauptfassade = merkmale.achsen (anteilig, falls LoD2 die Fassade in mehrere Wände teilt),
  // weitere Straßenfassaden im selben Achsmaß, übrige Wände 0 (= Shader rechnet wie bisher)
  axesFor(info, k, W) {
    const m = info.m;
    if (k < 0 || !(m.achsen > 0) || !info.f.length) return 0;
    const bwMain = info.f[0].L / m.achsen;
    const ax = Math.max(1, Math.round(W / bwMain));
    const bw = W / ax;
    return bw >= this.LIM.achse[0] && bw <= this.LIM.achse[1] ? ax : 0;
  },

  // Werte fürs Vertex-Attribut aBldg einer Wand
  wallAttr(index, cx, cz, tx, tz, W) {
    const info = this.house(index);
    if (!info) return null;
    // x = 1000 + Zeile: ein fehlendes Attribut liest im Shader 0 oder 1, nie ≥ 1000
    return [1000 + info.row, this.axesFor(info, this.matchWall(info, cx, cz, tx, tz), W)];
  },

  // Geschossraster einer Wand mit Traufhöhe Hs über Boden – dieselbe Rechnung wie im Shader (Altstadt-Zweig mit DB):
  // EG = Hs · r / (n − 1 + r), Obergeschosse gleich hoch. Ohne passende DB-Werte null (Shader rechnet wie bisher).
  floors(info, Hs) {
    const n = info.nF, r = info.egRatio;
    if (!(n >= 2) || Hs <= 5.5) return null;
    const eg = Hs * r / (n - 1 + r), og = (Hs - eg) / (n - 1);
    if (og < this.LIM.geschoss[0] || og > this.LIM.geschoss[1] || eg < this.LIM.eg[0] || eg > this.LIM.eg[1]) return null;
    return { n, eg, og };
  },

  // Gesamtplan einer Wand (für Geometrie-Module ab P2 und zum Prüfen): { axes, bw, floors, shop, winK }
  plan(info, wall) {
    if (!info) return null;
    const axes = wall.axes != null ? wall.axes : 0;
    return { axes, bw: axes ? wall.W / axes : null, floors: this.floors(info, wall.Hs), shop: info.shop, winK: info.winK };
  },

  // Datentextur für den Shader. Geschosse nur, wenn sie zur LoD2-Traufe der Straßenfassade passen; der Shader prüft
  // dieselben Grenzen zusätzlich je Wand (Hs der Wand), wie FacadeLayout.floors.
  texture(THREE) {
    if (this.tex) return this.tex;
    const H = Math.max(1, this.rows.length), d = new Float32Array(2 * H * 4);
    for (let r = 1; r < this.rows.length; r++) {
      const q = this.rows[r], o = r * 8;
      const Hs = q.m.traufeLod2 || 0;
      d[o] = Hs && this.floors(q, Hs) ? q.nF : 0;
      d[o + 1] = q.egRatio; d[o + 2] = q.shop; d[o + 3] = q.winK;
      d[o + 4] = q.seed[0]; d[o + 5] = q.seed[1]; d[o + 6] = q.family; d[o + 7] = q.depth;
    }
    const t = new THREE.DataTexture(d, 2, H, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    this.tex = t;
    return t;
  },
};
window.FacadeLayout = FacadeLayout;
