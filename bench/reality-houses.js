// PROJECT COBURG REALITY – Frontalaufnahmen je DB-Haus für die QA und Farbmessung (P4 Teil 2). In der Konsole mit ?bench:
//   await (await fetch('/bench/reality-houses.js')).text().then(eval)
//   await RH.shots('cr-p4b-haeuser')                 alle DB-Häuser, 13 Uhr klar, freie Sicht
//   await RH.shots('x', { nr: ['34', '32'], times: [8, 13, 17] })
//   await RH.measure()                               mittlere Wandfarbe je Haus (Bild) gegen merkmale.farbe
//   RH.point(q)                                      Kamerapunkt eines Hauses (FacadeLayout-Zeile)
// Kamerapunkt: Mitte der Hauptfassade (erste Straßenfassade der DB, ganze Front fl), Blick senkrecht darauf aus der
// Straße. Abstand so weit, wie die Straße frei ist (nicht im Gegenüber), Sichtfeld so, dass Front und Dach passen.
// Die Punkte schreibt RH.writePoints nach bench/shots/qa-punkte/<abschnitt>-haeuser.json (von dort nach bench/sections/), damit die QA
// immer dieselben Ansichten bekommt.
(function () {
  const g = window.game, B = g.bench, W = g.world, FL = window.FacadeLayout;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const nrOf = q => String(q.adr && q.adr.nummer || q.adr || q.id).replace(/^.*?(\d[\d-]*)$/, '$1');

  // Grundrissmitte eines LoD2-Hauses
  const center = i => {
    const b = window.COBURG_LOD2.buildings[i], v = b.v; let sx = 0, sz = 0, n = 0;
    for (let k = 0; k < v.length; k += 3) if (v[k + 1] < 1) { sx += v[k]; sz += v[k + 2]; n++; }
    return n ? [b.o[0] + sx / n / 10, b.o[1] + sz / n / 10] : b.o.slice();
  };

  function point(q) {
    const f = q.f[0];
    if (!f) return null;
    const [cx, cz] = center(q.i);
    let nx = f.t[1], nz = -f.t[0];
    const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2;
    if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
    // Frontmitte: bei geteilter Front (fl > L) liegt die Mitte der ganzen Front nicht auf diesem Stück – ohne Daten zur
    // Lage der übrigen Stücke bleibt die Stückmitte (Sichtfeld deckt fl ab)
    const Wf = Math.max(q.fl || 0, f.L), Ht = (q.m.firstLod2 || q.m.traufeLod2 || 12);
    // freie Straße vor der Fassade: bis zum Gegenüber, höchstens 30 m
    let free = 3;
    for (let d = 1.5; d < 30; d += 0.5) { if (W.insideBuilding(mx + nx * d, mz + nz * d, 0.4)) break; free = d; }
    const dist = Math.max(4, free - 1.2), h = Math.min(4.5, Ht * 0.3), lookH = Ht * 0.55;
    // vertikales Sichtfeld für Breite (16:9) und Höhe (Kamera auf h, Ziel lookH, Rand 1 m)
    const aspect = 16 / 9;
    const fH = 2 * Math.atan(Math.tan(Math.atan((Wf / 2 + 1) / dist)) / aspect) * 180 / Math.PI;
    const fV = 2 * Math.atan((Math.max(Ht - lookH, lookH) + 1) / dist) * 180 / Math.PI;
    const fov = Math.round(Math.min(95, Math.max(50, fH, fV)));
    const yaw = (Math.atan2(-nx, nz) * 180 / Math.PI + 360) % 360;   // Blick zur Fassade = gegen die Normale
    return { id: 'h' + nrOf(q), name: 'Steinweg ' + nrOf(q) + ' frontal', at: [+mx.toFixed(2), +mz.toFixed(2)], yaw: +yaw.toFixed(1), dist: +dist.toFixed(1), h: +h.toFixed(1), lookH: +lookH.toFixed(1), fov, row: q.row, clean: true };
  }

  // freie Sicht: alles außer Welt (Häuser, Boden), Licht und Himmel ausblenden; zurück mit dem Rückgabewert
  function clean() {
    const hidden = [];
    (g.peds.scene || W.scene).children.forEach(o => {
      if (o === W.group || o.isLight || !o.visible) return;
      if (o.geometry && o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 400) return;   // Himmel
      if (o.isMesh && o.material && o.material.side === THREE.BackSide) return;
      o.visible = false; hidden.push(o);
    });
    // Stadtmöbel, die in der Welt-Gruppe hängen (Markisen bleiben – sie gehören zur Fassade)
    return () => hidden.forEach(o => o.visible = true);
  }

  async function view(P, clock = 13, weather = 'clear') {
    B.fix();
    await B.go(P);
    B.sky(clock, weather);
    for (let i = 0; i < 4; i++) B.frame();
  }

  function rows(o = {}) { return FL.rows.slice(1).filter(q => !o.nr || o.nr.includes(nrOf(q))); }

  async function shots(label, o = {}) {
    const times = o.times || [13], out = [];
    try {
      for (const q of rows(o)) {
        const P = point(q); if (!P) continue;
        for (const t of times) {
          await view(P, t, o.weather || 'clear');
          // erst nach dem Hinstellen ausblenden (Spieler und Passanten werden beim Simulieren wieder sichtbar)
          const undo = clean(), name = `${P.id}_${String(t).replace('.', '-')}_${o.weather || 'clear'}.jpg`;
          try { await B.save(label, name, await B.snap()); } finally { undo(); }
          out.push(name);
        }
      }
    } finally { B.restore(); }
    return out;
  }

  // mittlere Wandfarbe: Bildpunkte der Hauptfassade (projiziertes Rechteck 1. OG bis unter die Traufe), Median je Kanal
  // nur über Pixel nahe der häufigsten Farbe (Fenster, Gesimse fallen heraus). Ergebnis sRGB 0–255.
  function sampleWall(q, P) {
    const cnv = g.post.renderer.domElement;
    B.frame();
    const c2 = document.createElement('canvas'); c2.width = cnv.width; c2.height = cnv.height;
    const x2 = c2.getContext('2d'); x2.drawImage(cnv, 0, 0);
    const f = q.f[0], cam = g.camera, y0 = W.heightAt(P.at[0], P.at[1]);
    const eave = q.m.traufeLod2 || 10, pts = [];
    for (let u = 0.15; u <= 0.85; u += 0.035) for (let hh = 4; hh < eave - 0.8; hh += 0.35) {
      const v = new THREE.Vector3(f.a[0] + (f.b[0] - f.a[0]) * u, y0 + hh, f.a[1] + (f.b[1] - f.a[1]) * u).project(cam);
      if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue;
      const px = Math.round((v.x + 1) / 2 * c2.width), py = Math.round((1 - v.y) / 2 * c2.height);
      const d = x2.getImageData(px, py, 1, 1).data; pts.push([d[0], d[1], d[2]]);
    }
    if (!pts.length) return null;
    const med = k => pts.map(p => p[k]).sort((a, b) => a - b)[pts.length >> 1];
    const m0 = [med(0), med(1), med(2)];
    const near = pts.filter(p => Math.hypot(p[0] - m0[0], p[1] - m0[1], p[2] - m0[2]) < 40);
    const med2 = k => near.map(p => p[k]).sort((a, b) => a - b)[near.length >> 1];
    return near.length > 8 ? [med2(0), med2(1), med2(2)] : m0;
  }
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));

  async function measure(o = {}) {
    const times = o.times || [13], res = [];
    try {
      for (const q of rows(o)) {
        if (!q.m.farbe || q.wallMat === 3) continue;   // Klinker trägt seine eigene Farbe
        const P = point(q); if (!P) continue;
        for (const t of times) {
          await view(P, t, o.weather || 'clear');
          const undo = clean();
          let s;
          try { s = sampleWall(q, P); } finally { undo(); }
          if (s) res.push({ nr: nrOf(q), t, soll: q.m.farbe, ein: FL.color(q.i), ist: hex(s) });
        }
      }
    } finally { B.restore(); }
    return res;
  }

  async function writePoints(section = 'steinweg-sued') {
    const pts = rows().map(point).filter(Boolean);
    const body = JSON.stringify({ abschnitt: section, hinweis: 'Frontale QA-Ansichten je DB-Haus (bench/reality-houses.js, RH.point): Blick senkrecht auf die Hauptfassade, Abstand bis zum Gegenüber, fov passend, clean = Passanten, Autos und Stadtmöbel ausgeblendet.', points: pts }, null, 1);
    await fetch(`/api/bench-save?label=qa-punkte&file=${section}-haeuser.json`, { method: 'POST', body });
    return pts.length;
  }

  window.RH = { point, clean, view, shots, measure, sampleWall, writePoints, rows, nrOf, hex, rgb };
})();
