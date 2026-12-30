#!/usr/bin/env node
// PROJECT COBURG REALITY – Building Database fürs Spiel erzeugen.
//
//   node tools/reality/build-db.js
//
// Liest alle recherche/reality/gebaeude/*.json und schreibt data/reality.js (window.COBURG_REALITY). Neue, zusätzliche
// Datei: data/lod2.js und alle anderen Kartendaten bleiben unverändert. Fehlt data/reality.js, sieht das Spiel aus wie
// bisher. Jeder Eintrag trägt Index und Ursprung o des LoD2-Hauses; js/reality.js prüft beides beim Laden und lässt
// Einträge weg, die nicht mehr passen. Wahrzeichen werden hier ein zweites Mal ausgeschlossen.
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lod2');

const DIR = path.join(L.ROOT, 'recherche', 'reality', 'gebaeude');
const out = path.join(L.ROOT, 'data', 'reality.js');
const lod = L.loadLod2();
const rules = L.landmarkRules();

const recs = [];
const seen = new Set();
let skipped = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort()) {
  const db = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  // Straßenrichtung des Abschnitts = Richtung, in der die Häuser aufgereiht sind (Hauptachse der Hausmittelpunkte).
  // Die Hauptfassade eines Hauses muss parallel zur Straße laufen – sonst wäre bei tiefen Grundstücken oft die lange
  // Seitenwand „die längste Straßenfassade“ (Nr. 23, 27, 32).
  const P = db.gebaeude.filter(g => g.imAbschnitt !== false && g.geo && g.geo.mitte).map(g => g.geo.mitte);
  const mx = P.reduce((t, p) => t + p[0], 0) / P.length, mz = P.reduce((t, p) => t + p[1], 0) / P.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const p of P) { sxx += (p[0] - mx) ** 2; szz += (p[1] - mz) ** 2; sxz += (p[0] - mx) * (p[1] - mz); }
  const sa = 0.5 * Math.atan2(2 * sxz, sxx - szz), sdir = [Math.cos(sa), Math.sin(sa)];
  const par = x => Math.abs(((x.b[0] - x.a[0]) * sdir[0] + (x.b[1] - x.a[1]) * sdir[1]) / (x.laenge || 1)) > 0.9;
  for (const g of db.gebaeude) {
    const b = lod.buildings[g.lod2.index];
    if (!b || b.o[0] !== g.lod2.o[0] || b.o[1] !== g.lod2.o[1]) { console.warn(`${f}: ${g.id} passt nicht mehr zu data/lod2.js – ausgelassen`); skipped++; continue; }
    if (L.isLandmark(b, rules, L.footprint(b))) { console.warn(`${f}: ${g.id} ist ein Wahrzeichen – ausgelassen`); skipped++; continue; }
    if (seen.has(g.lod2.index)) { console.warn(`${f}: ${g.id} doppelt – ausgelassen`); skipped++; continue; }
    seen.add(g.lod2.index);
    // Straßenfassaden [ax, az, bx, bz] (Weltkoordinaten, 0,1 m) – erste = Hauptfassade (längste bzw. merkmale.hauptkante),
    // für sie gilt merkmale.achsen; FacadeLayout ordnet die LoD2-Wände darüber zu
    const sf = (g.fassaden || []).filter(x => x.strasse);
    const main = g.merkmale && g.merkmale.hauptkante != null ? sf.find(x => x.kante === g.merkmale.hauptkante) : null;
    // Reihenfolge: Hauptkante (von Hand) → parallel zur Straße → länger
    sf.sort((x, y) => (y === main) - (x === main) || par(y) - par(x) || y.laenge - x.laenge);
    // Gesamtlänge der Front (alle zur Straße parallelen Stücke, die mit der Hauptfassade in einer Flucht liegen)
    const m0 = sf[0];
    const flu = m0 ? sf.filter(x => par(x) && Math.abs((x.a[0] - m0.a[0]) * m0.normale[0] + (x.a[1] - m0.a[1]) * m0.normale[1]) < 1.5)
      .reduce((t, x) => t + x.laenge, 0) : 0;
    recs.push({
      i: g.lod2.index, o: g.lod2.o, id: g.id, a: g.abschnittId || f.slice(0, -5),
      adr: g.adresse ? `${g.adresse.strasse} ${g.adresse.nummer}` : null,
      k: g.klasse || null, q: g.qualitaet || 1, s: g.status || 'offen',
      m: g.merkmale || {},
      f: sf.map(x => [x.a[0], x.a[1], x.b[0], x.b[1]]),
      fl: +(flu || (m0 ? m0.laenge : 0)).toFixed(1),
    });
  }
}
recs.sort((a, b) => a.i - b.i);
const data = { v: 1, n: lod.buildings.length, erzeugt: new Date().toISOString().slice(0, 10), b: recs };
fs.writeFileSync(out, '// Erzeugt von tools/reality/build-db.js (PROJECT COBURG REALITY) – nicht von Hand bearbeiten\nwindow.COBURG_REALITY = ' + JSON.stringify(data) + ';\n');
console.log(`data/reality.js: ${recs.length} Häuser (${recs.filter(r => Object.keys(r.m).length).length} mit Merkmalen), ${skipped} ausgelassen, ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
