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
//   Texel 2: Wandmaterial, Erdgeschossmaterial (P3; 0 = wie bisher, sonst Ebene + 1 in den Material-Arrays),
//            Dachdeckung (P3: 0 wie bisher, 1 Biberschwanz als Form im Shader, 2 Schiefer, 3 Falzziegel), frei
//   Texel 3 (P4 Teil 2): Gesimse (Gurtgesimse 0–3 + 4 Traufgesims + 8 Konsolen + 16 Zahnschnitt), Verdachungen (Bit je OG,
//            1 = 1. OG), Lisenen/Felder (1 glatte, 2 gequaderte Ecklisenen + 4 Brüstungsfelder + 8 oberste Reihe
//            Segmentbogen), Gliederung vorhanden (1)
//   Texel 4: Farbe der Gliederung (Gesimse, Faschen, Lisenen) linear RGB aus merkmale.gliederung
//   Texel 5 (P4 Teil 3): Fensterformat – Glasbreite / Achsweite (merkmale.fensterAchse), Höhe / Breite (fensterHB); 0 = Regel;
//            Achsrhythmus „a+b“ (merkmale.rhythmus, a + b = achsen): Achsen vor der Pause, Pausenbreite in Achsweiten
//   Texel 6 (P4 Teil 3): Erdgeschoss/Ladenzone – Farbe linear (merkmale.egFarbe), Art (egArt: 1 Putz, 2 Steinquader/-platten
//            mit Pfeilern und Öffnungen bis zum Boden, 3 polierter Granit, 4 Fliesen); 0 = wie bisher (Wandfarbe)
// Fensterfamilie: 1 Sprossen, 2 Kreuzstock, 3 modern, 4 Segmentbogen, 5 Rundbogen (0 = wie Sprossen)
// Debug: window.FacadeLayout.plan(FacadeLayout.house(index), { W, Hs, axes }) bzw. FacadeLayout.rows
const FacadeLayout = {
  rows: [],              // Zeile → Hausdaten (Index 0 leer)
  byIndex: new Map(),    // LoD2-Index → Hausdaten
  tex: null,
  RHYTHM_GAP: 0.8,       // Pause zwischen den Achsgruppen eines Rhythmus „3+3“ in Achsweiten (Nr. 18: breiter Mittelpfeiler)
  TEX_W: 7,              // Texel je Haus in der Datentextur (Shader: realityTex mit x = (k + 0.5) / 7)
  EG_ART: { putz: 1, quader: 2, granit: 3, fliesen: 4, arkade: 5, segment: 6 },   // 5 Rundbogenarkade, 6 Segmentbögen (P5)

  // Grenzen, in denen DB-Werte übernommen werden; außerhalb gilt die bisherige Rechnung (Daten passen nicht zur Höhe)
  LIM: { geschoss: [2.5, 5.0], eg: [2.8, 5.6], achse: [1.4, 4.8], achseHaupt: 6.0 },
  // Materialebenen (P3, assets/materials): 1 Putz, 2 Sandstein, 3 Klinker. Platten, Fliesen, Granit: wie bisher (0)
  MAT: { putz: 1, fachwerk: 1, sandstein: 2, 'sandstein-quader': 2, 'steinplatten-quader': 2, 'klinker-sandstein': 3, klinker: 3 },
  MAT_DIRS: ['putz', 'sandstein', 'klinker'],
  DECK: { biber: 1, schiefer: 2, falz: 3 },
  ROOF_DIRS: ['schiefer', 'falzziegel'],   // Ebenen der Dach-Arrays (Deckung 2 → 0, 3 → 1), 512², Kachel 2 m
  MAT_SCALE: [2.2, 3.0, 1.6],          // Kachelgröße in m (Wand-UV in Metern)
  mats: null,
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
        egRatio: m.egVerhaeltnis > 0.9 && m.egVerhaeltnis < 1.8 ? m.egVerhaeltnis : this.EG_RATIO[m.eg] || 1.25,   // egVerhaeltnis: aus dem Foto gemessen (EG-Höhe / OG-Höhe)
        shop: !m.eg ? 0 : m.eg === 'wohnen' ? 2 : 1,
        winK: m.faschen === 'sandstein' || m.material === 'klinker-sandstein' ? 1 : 2,   // 1 Sandsteingewände, 2 Putzfaschen (Klappläden für DB-Häuser im Shader aus)
        family: this.FAMILY[m.fenster] || 0,
        depth: this.DEPTH[r.k] || 0.16,
        wallMat: this.MAT[m.material] || 0,
        egMat: this.MAT[m.egMaterial] || 0,
        deck: (m.dach && this.DECK[m.dach.deckung]) || 0,
        ...this.ornament(m),
        seed: s,
        fl: r.fl || 0,
        f: (r.f || []).map(q => { const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz) || 1; return { a: [q[0], q[1]], b: [q[2], q[3]], t: [dx / L, dz / L], L }; }),
      };
      this.rows.push(info);
      this.byIndex.set(r.i, info);
    }
    return this;
  },
  house(index) { return this.byIndex.get(index) || null; },

  // Dachersatz (P6): merkmale.dachErsatz { kante, tiefe, form: walm|sattel, giebel: [Ende0, Ende1] (true = Giebelwand statt
  // Walm), traufe, first } – Rechteck hinter der Straßenfassade info.f[kante], tiefe Meter ins Haus. Dort ersetzt
  // World.dbRoof das LoD2-Dach (LoD2 fasst Häuser zusammen bzw. hat eine andere Dachform; data/lod2.js bleibt unverändert).
  roofZone(index, foot) {
    const q = this.house(index), z = q && q.m.dachErsatz;
    if (!z || !q.f[z.kante || 0] || !(z.tiefe > 2)) return null;
    const F = q.f[z.kante || 0];
    let cx = 0, cz = 0; const o = foot[0][0]; for (let i = 0; i < o.length; i += 2) { cx += o[i]; cz += o[i + 1]; } cx /= o.length / 2; cz /= o.length / 2;
    let nx = -F.t[1], nz = F.t[0];   // senkrecht zur Kante, ins Haus (zur Grundrissmitte)
    if (nx * (cx - F.a[0]) + nz * (cz - F.a[1]) < 0) { nx = -nx; nz = -nz; }
    const L = F.L, D = z.tiefe, A = F.a, t = F.t;
    return {
      A, t, n: [nx, nz], L, D, form: z.form || 'walm', giebel: z.giebel || [false, false], wandHoch: z.wandHoch || [0, 0],
      eave: z.traufe || q.m.traufeLod2 || 10, ridge: z.first || q.m.firstLod2 || 15, house: q,
      inside(x, zz, m = 0) { const px = x - A[0], pz = zz - A[1], u = px * t[0] + pz * t[1], v = px * nx + pz * nz; return u > -m && u < L + m && v > -m && v < D + m; },
    };
  },
  lin(hex) { return [1, 3, 5].map(i => { const c = parseInt(hex.substr(i, 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); },

  // Gliederung der Fassade (P4 Teil 2) aus merkmale: gesimse ["gurt", "gurt", "trauf", "konsol", "zahnschnitt"],
  // verdachung "1. OG gerade" / "1. und 2. OG", lisenen glatt|gequadert, bruestung feld, obersteReihe segmentbogen
  ornament(m) {
    const ges = Array.isArray(m.gesimse) ? m.gesimse : [];
    const gurt = Math.min(3, ges.filter(x => x === 'gurt').length);
    const ges3 = gurt + (ges.includes('trauf') || ges.includes('konsol') || ges.includes('zahnschnitt') ? 4 : 0) + (ges.includes('konsol') ? 8 : 0) + (ges.includes('zahnschnitt') ? 16 : 0) + (ges.includes('eg-stark') ? 32 : 0) + (ges.includes('gurt-stark') ? 64 : 0);
    let ver = 0;
    if (typeof m.verdachung === 'string') for (const k of m.verdachung.matchAll(/(\d)\./g)) ver |= 1 << (+k[1] - 1);
    const lis = (m.lisenen === 'paarweise' ? 3 : m.lisenen === 'gequadert' ? 2 : m.lisenen ? 1 : 0) + (m.bruestung ? 4 : 0) + (m.obersteReihe === 'segmentbogen' ? 8 : 0) + (m.faschen === 'keine' ? 16 : 0);
    const gl = this.tone(m.gliederung);
    return { ges3, ver, lis, gl: gl ? [1, 3, 5].map(i => { const c = parseInt(gl.substr(i, 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }) : null };
  },

  // Gauben und Zwerchhaus (P4) für eine Dachfläche mit Normale n eines DB-Hauses (Grundrissmitte cx, cz): nur die
  // Fläche über der Hauptfassade (erste Straßenfassade) bekommt die recherchierten Aufbauten, alle anderen Flächen keine.
  // Liefert { count, sattel, w, rows, zw } für World.lodDormers, null = keine Aufbauten, undefined = kein DB-Haus.
  GAUBE: { sattel: [true, 1.3], 'sattel-doppel': [true, 2.3], schiefer: [true, 1.3], segment: [true, 1.35], schlepp: [false, 1.6] },
  dormerPlan(index, n, cx, cz) {
    const q = this.house(index);
    if (!q) return undefined;
    const m = q.m, f = q.f[0];
    if (!f || (!m.gauben && !m.zwerchhaus)) return null;
    const hl = Math.hypot(n[0], n[2]);
    if (hl < 0.2) return null;
    let nx = f.t[1], nz = -f.t[0];
    const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2;
    if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    if ((n[0] * nx + n[2] * nz) / hl < 0.8) return null;
    const g = m.gauben || {}, t = this.GAUBE[g.typ] || this.GAUBE.sattel, z = m.zwerchhaus;
    // mehrere Dachhäuser nebeneinander (z. B. Nr. 32) = breite Satteldachgauben statt eines Zwerchhauses
    // je Haus nur so viele Aufbauten wie recherchiert, auch wenn mehrere Dachflächen (Mansarde) zur Front zeigen
    const done = q._dormers || 0;
    // Gaubenfarben (P4 Runde 3): merkmale.gauben.farbe = Front, .wangen = Seiten; sonst Wandfarbe
    const gc = h => h && /^#[0-9a-f]{6}$/i.test(h) && typeof THREE !== 'undefined' ? new THREE.Color(this.tone(h, 0.85)) : null;
    const col = gc(g.farbe), cheek = gc(g.wangen) || col;
    if (z && z.anzahl > 1) return z.anzahl - done > 0 ? { count: z.anzahl - done, sattel: true, w: Math.min(2.6, (z.fenster || 2) * 1.0 + 0.5), win: z.fenster || 1, rows: null, zw: null, house: q, col: gc(z.farbe), cheek: gc(z.wangen) } : null;
    const left = Math.max(0, (g.anzahl || 0) - done), zwLeft = z && !q._zw;
    if (!left && !zwLeft) return null;
    return {
      count: left, sattel: t[0], w: t[1], house: q, seg: g.typ === 'segment', col, cheek,
      rows: g.reihen && !done ? [[0.28, 1.0, 3], [0.62, 0.75, 2]] : null,
      zw: zwLeft ? { fenster: z.fenster || 2, dreieck: z.giebel !== 'schiefer-flach', seg: /segment/.test(z.giebel || ''), col: gc(z.farbe) } : null,
    };
  },

  // Dachflächen eines DB-Hauses: aBldg (Zeile, 0) und Dachfarbe aus merkmale.dach.farbe – nur bei bekannter Deckung
  roofAttr(index) { const q = this.house(index); return q && q.deck ? [1000 + q.row, 0] : null; },
  roofColor(index) { const q = this.house(index); return q && q.deck && q.m.dach && q.m.dach.farbe ? this.tone(q.m.dach.farbe) : null; },
  tone(hex, sat = 0.9) {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255);
    const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return '#' + c.map(v => Math.round(Math.max(0, Math.min(1, l + (v - l) * sat)) * 255).toString(16).padStart(2, '0')).join('');
  },

  // Fassadenfarbe (P3) aus merkmale.farbe (Fotoeindruck) leicht entsättigt, damit sie in der Bildbearbeitung des Spiels
  // nicht greller wirkt als die Palette der Altstadt; null = Palette wie bisher
  // P4 Teil 2 – Farbkalibrierung, gemessen mit bench/reality-houses.js (RH.measure, Median der Wandpixel, 02.12.2026):
  // in der Vormittagssonne kommt die Farbe in der richtigen Helligkeit, aber satter an (Nr. 19 Soll #e9c8a4 → #ddb883),
  // daher 20 % statt 10 % Entsättigung. Eine warme Gegen-Tönung gegen den Blaustich im Schatten wurde verworfen (macht
  // sonnige Wände gelb). Schatten (≈ 35 % Helligkeit, blaugrau) und Nachmittagssonne (orange) sind die Beleuchtung aller
  // Häuser, nicht die Hausfarbe – eigener Befund in PROJEKT.md.
  // P4 Teil 3 (QA Runde 1): kräftige Töne kippten in der Sonne trotzdem (Nr. 34 Altrosa → korallenrot, Nr. 23 Ocker →
  // gelb). Die Entsättigung hängt jetzt von der Sättigung s = (max − min) / max ab: Faktor WALL_SAT[0] − WALL_SAT[1] · s
  // (Pastell s ≈ 0,1 → 0,82, Nr. 19 s 0,3 → 0,75, Nr. 34 s 0,42 → 0,70, Nr. 23 s 0,66 → 0,62).
  WALL_SAT: [0.85, 0.4],   // QA Runde 3: Nr. 23 Ocker in der Sonne noch zu gelb → kräftige Töne etwas stärker gedämpft
  color(index) {
    const info = this.house(index), hex = info && info.m.farbe;
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16)), mx = Math.max(...c), s = mx ? (mx - Math.min(...c)) / mx : 0;
    return this.tone(hex, this.WALL_SAT[0] - this.WALL_SAT[1] * s);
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
    // achsenJe: recherchierte Achsen je Straßenfassade (Reihenfolge wie info.f), anteilig bei geteilten Stücken
    if (k >= 0 && Array.isArray(m.achsenJe) && m.achsenJe[k] > 0) { const ax = Math.max(1, Math.round(m.achsenJe[k] * W / info.f[k].L)), bw = W / ax; return bw >= this.LIM.achse[0] && bw <= this.LIM.achse[1] ? ax : 0; }
    if (k < 0 || !(m.achsen > 0) || !info.f.length) return 0;
    const bwMain = (info.fl || info.f[0].L) / m.achsen;   // fl: ganze Front, auch wenn LoD2 sie in Stücke teilt
    // mit recherchiertem Rhythmus „a+b“ trägt die Hauptfassade genau die recherchierten Achsen (sonst passt die Pause nicht)
    const rhy = k === 0 && /^\d+\+\d+$/.test(m.rhythmus || '');
    // achsMassSeite: recherchiertes Achsmaß der übrigen Straßenfassaden (z. B. Nr. 4: Schmalseite weit, Längsseite dicht)
    const bwRef = k > 0 && m.achsMassSeite > 1.4 ? m.achsMassSeite : bwMain;
    const ax = rhy ? m.achsen : Math.max(1, Math.round(W / bwRef));
    const bw = W / ax;
    // Hauptfassade mit recherchierter Achszahl: weit gestellte Achsen alter Schmalseiten bis 6 m erlaubt
    const hi = k === 0 ? this.LIM.achseHaupt : this.LIM.achse[1];
    return bw >= this.LIM.achse[0] && bw <= hi ? ax : 0;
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
    const TW = this.TEX_W, H = Math.max(1, this.rows.length), d = new Float32Array(TW * H * 4);
    for (let r = 1; r < this.rows.length; r++) {
      const q = this.rows[r], o = r * TW * 4;
      d[o] = q.nF;   // Grenzen prüft der Shader je Wand (Traufe der Wand), wie FacadeLayout.floors
      d[o + 1] = q.egRatio; d[o + 2] = q.shop; d[o + 3] = q.winK;
      d[o + 4] = q.seed[0]; d[o + 5] = q.seed[1]; d[o + 6] = q.family; d[o + 7] = q.depth;
      d[o + 8] = q.wallMat; d[o + 9] = q.egMat; d[o + 10] = q.deck; d[o + 11] = (({ braun: 1, dunkel: 2 })[q.m.rahmen] || 0) + (q.m.giebelFenster ? 4 : 0);   // Rahmen: 0 weiß, 1 braun, 2 dunkel; + 4 Fensterreihen im Giebel
      d[o + 12] = q.ges3; d[o + 13] = q.ver; d[o + 14] = q.lis; d[o + 15] = q.gl ? 1 : 0;
      if (q.gl) { d[o + 16] = q.gl[0]; d[o + 17] = q.gl[1]; d[o + 18] = q.gl[2]; }
      d[o + 20] = q.m.fensterAchse > 0.2 && q.m.fensterAchse < 0.8 ? q.m.fensterAchse : 0;
      d[o + 21] = q.m.fensterHB > 0.8 && q.m.fensterHB < 2.5 ? q.m.fensterHB : 0;
      const rh = /^(\d+)\+(\d+)$/.exec(q.m.rhythmus || '');
      if (rh && +rh[1] + +rh[2] === q.m.achsen) { d[o + 22] = +rh[1]; d[o + 23] = this.RHYTHM_GAP; }
      const egA = this.EG_ART[q.m.egArt] || 0, egC = egA && /^#[0-9a-f]{6}$/i.test(q.m.egFarbe || '') ? this.lin(q.m.egFarbe) : null;
      if (egC) { d[o + 24] = egC[0]; d[o + 25] = egC[1]; d[o + 26] = egC[2]; d[o + 27] = egA; }
    }
    const t = new THREE.DataTexture(d, TW, H, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    this.tex = t;
    return t;
  },

  // Materialtexturen (P3, nur Stufe „voll“): zwei Textur-Arrays mit je einer Ebene pro Material – Farbe + Rauheit (A)
  // und Normale (OpenGL). Sie werden gleich angelegt (leer) und nachgeladen; bis dahin ist ready = 0 und der Shader
  // rechnet wie ohne Texturen. mean: mittlere Farbe je Ebene, damit die Textur nur Struktur liefert und die Hausfarbe
  // aus der Recherche bleibt.
  materials(THREE) {
    if (this.mats) return this.mats;
    const N = this.MAT_DIRS.length, S = 1024;
    const on = this.rows.length > 1 && (typeof Mat === 'undefined' || Mat.budget.level === 'voll');   // mobil/leicht: nie
    const mk = (S = 1024, N = this.MAT_DIRS.length) => { const t = new THREE.DataArrayTexture(new Uint8Array(on ? S * S * 4 * N : 4 * N), on ? S : 1, on ? S : 1, N);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = on; t.anisotropy = 8; return t; };
    const RS = 512, RN = this.ROOF_DIRS.length;
    const M = this.mats = { color: mk(), normal: mk(), roofColor: mk(RS, RN), roofNormal: mk(RS, RN), roofMean: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] }, ready: { value: 0 }, mean: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] }, scale: { value: new THREE.Vector3(...this.MAT_SCALE) } };
    M.color.colorSpace = M.roofColor.colorSpace = THREE.SRGBColorSpace;   // Farbe als sRGB, Mittelwert unten linear
    if (!on) return M;
    const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    const load = async (src, S2 = S) => { const r = await fetch(src); if (!r.ok) throw new Error(src + ' ' + r.status); const bm = await createImageBitmap(await r.blob());
      const c = document.createElement('canvas'); c.width = c.height = S2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0, S2, S2); return x.getImageData(0, 0, S2, S2).data; };
    (async () => {
      const C = M.color.image.data, Nn = M.normal.image.data, L = S * S * 4;
      for (let k = 0; k < N; k++) {
        const dir = 'assets/materials/' + this.MAT_DIRS[k] + '/', arm = this.MAT_DIRS[k] === 'sandstein';
        const [col, nor, rgh] = await Promise.all([load(dir + 'color.jpg'), load(dir + 'normal.jpg'), load(dir + (arm ? 'arm.jpg' : 'rough.jpg'))]);
        let sr = 0, sg = 0, sb = 0;
        for (let i = 0; i < L; i += 4) {
          C[k * L + i] = col[i]; C[k * L + i + 1] = col[i + 1]; C[k * L + i + 2] = col[i + 2]; C[k * L + i + 3] = arm ? rgh[i + 1] : rgh[i];
          Nn[k * L + i] = nor[i]; Nn[k * L + i + 1] = nor[i + 1]; Nn[k * L + i + 2] = nor[i + 2]; Nn[k * L + i + 3] = 255;
          sr += lin[col[i]]; sg += lin[col[i + 1]]; sb += lin[col[i + 2]];
        }
        const n = L / 4;
        M.mean.value[k].set(sr / n, sg / n, sb / n);
      }
      // Dachdeckungen (512²)
      const RC = M.roofColor.image.data, RNn = M.roofNormal.image.data, RL = RS * RS * 4;
      for (let k = 0; k < RN; k++) {
        const dir = 'assets/materials/' + this.ROOF_DIRS[k] + '/';
        const [col, nor, rgh] = await Promise.all([load(dir + 'color.jpg', RS), load(dir + 'normal.jpg', RS), load(dir + 'rough.jpg', RS)]);
        let sr = 0, sg = 0, sb = 0;
        for (let i = 0; i < RL; i += 4) {
          RC[k * RL + i] = col[i]; RC[k * RL + i + 1] = col[i + 1]; RC[k * RL + i + 2] = col[i + 2]; RC[k * RL + i + 3] = rgh[i];
          RNn[k * RL + i] = nor[i]; RNn[k * RL + i + 1] = nor[i + 1]; RNn[k * RL + i + 2] = nor[i + 2]; RNn[k * RL + i + 3] = 255;
          sr += lin[col[i]]; sg += lin[col[i + 1]]; sb += lin[col[i + 2]];
        }
        M.roofMean.value[k].set(sr / (RL / 4), sg / (RL / 4), sb / (RL / 4));
      }
      M.color.needsUpdate = M.normal.needsUpdate = M.roofColor.needsUpdate = M.roofNormal.needsUpdate = true; M.ready.value = 1;
    })().catch(e => console.warn('Materialtexturen nicht geladen – Fassaden wie ohne Texturen:', e.message));
    return M;
  },
};
window.FacadeLayout = FacadeLayout;
