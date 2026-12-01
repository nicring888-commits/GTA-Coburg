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
    sf.sort((x, y) => (y === main) - (x === main) || y.laenge - x.laenge);
    recs.push({
      i: g.lod2.index, o: g.lod2.o, id: g.id, a: g.abschnittId || f.slice(0, -5),
      adr: g.adresse ? `${g.adresse.strasse} ${g.adresse.nummer}` : null,
      k: g.klasse || null, q: g.qualitaet || 1, s: g.status || 'offen',
      m: g.merkmale || {},
      f: sf.map(x => [x.a[0], x.a[1], x.b[0], x.b[1]]),
    });
  }
}
recs.sort((a, b) => a.i - b.i);
const data = { v: 1, n: lod.buildings.length, erzeugt: new Date().toISOString().slice(0, 10), b: recs };
fs.writeFileSync(out, '// Erzeugt von tools/reality/build-db.js (PROJECT COBURG REALITY) – nicht von Hand bearbeiten\nwindow.COBURG_REALITY = ' + JSON.stringify(data) + ';\n');
console.log(`data/reality.js: ${recs.length} Häuser (${recs.filter(r => Object.keys(r.m).length).length} mit Merkmalen), ${skipped} ausgelassen, ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
