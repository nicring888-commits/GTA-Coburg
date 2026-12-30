#!/usr/bin/env node
// PROJECT COBURG REALITY – Gebäude eines Straßenabschnitts erfassen (Grundstock der Building Database).
//
//   node tools/reality/section.js steinweg-sued
//
// Liest recherche/reality/abschnitte/<id>.json, data/lod2.js (nur lesen) und data/raw/coburg.osm.json und schreibt
// recherche/reality/gebaeude/<id>.json. Von Hand gepflegte Felder (klasse, qualitaet, status, merkmale, notizen,
// quellen, referenzen …) bleiben bei einem erneuten Lauf erhalten; nur die erzeugten Felder werden aufgefrischt.
// Wahrzeichen (LANDMARK_LOD2/LANDMARK_AREAS aus js/world.js) werden nie aufgenommen.
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./geo');
const L = require('./lod2');

const id = process.argv[2];
if (!id) { console.error('Aufruf: node tools/reality/section.js <abschnitt-id>'); process.exit(1); }
const defFile = path.join(L.ROOT, 'recherche', 'reality', 'abschnitte', id + '.json');
const def = JSON.parse(fs.readFileSync(defFile, 'utf8'));
const outFile = path.join(L.ROOT, 'recherche', 'reality', 'gebaeude', id + '.json');

// ---- OSM: Straßenachse, Gebäude mit Adresse, Adresspunkte
const osm = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'data', 'raw', 'coburg.osm.json'), 'utf8'));
const nodes = new Map();
for (const e of osm.elements) if (e.type === 'node') nodes.set(e.id, e);
const xz = n => G.toXZ(n.lat, n.lon);
const axis = [];      // Liste von Polylinien
const osmBld = [];    // { id, ring, tags }
const addrPts = [];   // { p, tags }
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === 'way' && t.highway && def.osmStrassennamen.includes(t.name)) {
    const line = e.nodes.map(i => nodes.get(i)).filter(Boolean).map(xz);
    if (line.length > 1) axis.push(line);
  }
  if (e.type === 'way' && t.building) {
    const ring = e.nodes.map(i => nodes.get(i)).filter(Boolean).map(xz);
    if (ring.length > 3) osmBld.push({ id: 'way/' + e.id, ring, tags: t });
  } else if (e.type === 'node' && t['addr:housenumber']) addrPts.push({ id: 'node/' + e.id, p: xz(e), tags: t });
}
if (!axis.length) throw new Error('Straßenachse nicht gefunden: ' + def.osmStrassennamen.join(', '));
const axisDist = (x, z) => { let best = { d: Infinity }; for (const l of axis) { const r = G.polyDist(x, z, l); if (r.d < best.d) best = r; } return best; };

// ---- LoD2-Häuser am Abschnitt
const lod = L.loadLod2();
const rules = L.landmarkRules();
const [zMin, zMax] = def.zBereich;
const found = [];
let skippedLm = 0;
lod.buildings.forEach((b, index) => {
  const ring = L.footprint(b);
  if (!ring) return;
  const c = G.centroid(ring);
  if (c[1] < zMin - 40 || c[1] > zMax + 40 || axisDist(c[0], c[1]).d > 60) return;
  const fac = L.facades(ring);
  // Straßenfassade: Kante nah an der Achse, Normale zeigt zur Straße, Fußpunkt im z-Bereich
  let front = false;
  for (const f of fac) {
    const r = axisDist(f.m[0], f.m[1]);
    const toward = (r.q[0] - f.m[0]) * f.n[0] + (r.q[1] - f.m[1]) * f.n[1];
    f.strasse = r.d < def.reichweite && toward > 0 && r.q[1] >= zMin && r.q[1] <= zMax;
    if (f.strasse) front = true;
  }
  if (!front) return;
  if (L.isLandmark(b, rules, ring)) { skippedLm++; return; }
  found.push({ b, index, ring, c, fac });
});

// ---- Adresse zuordnen: OSM-Gebäude unter dem Mittelpunkt, sonst Adresspunkt im Grundriss, sonst nächster (unsicher)
const nr = s => parseInt(String(s), 10);
function addressOf(ring, c) {
  const hit = osmBld.find(o => o.tags['addr:housenumber'] && G.pointInRing(c[0], c[1], o.ring));
  if (hit) return { strasse: hit.tags['addr:street'], nummer: hit.tags['addr:housenumber'], quelle: hit.id, sicher: true, osm: hit };
  const inside = addrPts.find(a => G.pointInRing(a.p[0], a.p[1], ring));
  if (inside) return { strasse: inside.tags['addr:street'], nummer: inside.tags['addr:housenumber'], quelle: inside.id, sicher: true };
  let best = null, bd = 12;
  for (const a of addrPts) { const d = Math.hypot(a.p[0] - c[0], a.p[1] - c[1]); if (d < bd) { bd = d; best = a; } }
  if (best) return { strasse: best.tags['addr:street'], nummer: best.tags['addr:housenumber'], quelle: best.id, sicher: false, abstand: +bd.toFixed(1) };
  return null;
}

// ---- Zusammenführen mit vorhandener Datei (Handpflege bleibt)
const old = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : null;
const oldById = new Map((old ? old.gebaeude : []).map(g => [g.id, g]));
const r1 = v => Math.round(v * 10) / 10;
const gebaeude = found.map(({ b, index, ring, c, fac }) => {
  const bid = L.buildingId(b);
  const adr = addressOf(ring, c);
  const [lat, lon] = G.toLatLon(c[0], c[1]);
  const osmTags = adr && adr.osm ? adr.osm.tags : {};
  const gen = {
    id: bid,
    lod2: { index, o: b.o, alkis: b.k || null, osmTyp: b.t || null },
    adresse: adr ? { strasse: adr.strasse || null, nummer: adr.nummer, quelle: adr.quelle, sicher: adr.sicher, ...(adr.abstand ? { abstand: adr.abstand } : {}) } : null,
    denkmal: osmTags['ref:BLfD'] || null,
    geo: { mitte: [r1(c[0]), r1(c[1])], lat: +lat.toFixed(7), lon: +lon.toFixed(7), grundriss: ring.map(p => [r1(p[0]), r1(p[1])]) },
    fassaden: fac.map(f => ({ kante: f.i, a: [r1(f.a[0]), r1(f.a[1])], b: [r1(f.b[0]), r1(f.b[1])], laenge: r1(f.len), normale: [+f.n[0].toFixed(3), +f.n[1].toFixed(3)], strasse: !!f.strasse })),
  };
  const prev = oldById.get(bid) || {};
  // Von Hand gesetzte Adresse hat Vorrang vor der automatischen Zuordnung
  if (prev.adresseManuell) gen.adresse = { ...prev.adresseManuell, manuell: true };
  return {
    ...gen,
    ...(prev.adresseManuell ? { adresseManuell: prev.adresseManuell } : {}),
    imAbschnitt: prev.imAbschnitt ?? true,
    klasse: prev.klasse ?? null,
    qualitaet: prev.qualitaet ?? 1,
    status: prev.status ?? 'offen',
    merkmale: prev.merkmale ?? {},
    quellen: prev.quellen ?? [],
    referenzen: prev.referenzen ?? {},
    notizen: prev.notizen ?? '',
  };
});
gebaeude.sort((a, b) => (a.adresse && b.adresse ? nr(a.adresse.nummer) - nr(b.adresse.nummer) : 0) || a.geo.mitte[1] - b.geo.mitte[1]);
const lost = [...oldById.keys()].filter(k => !gebaeude.some(g => g.id === k));

const out = {
  schema: 1,
  abschnitt: def.id,
  name: def.name,
  erzeugt: new Date().toISOString().slice(0, 10),
  hinweis: 'Grundstock der Building Database (PROJECT COBURG REALITY). Erzeugte Felder: id, lod2, adresse, denkmal, geo, fassaden. Handpflege: adresseManuell, imAbschnitt (false = nur Umgebung), klasse, qualitaet, status, merkmale, quellen, referenzen, notizen. status nur über tools/reality/status.js ändern.',
  gebaeude,
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 1) + '\n');

const inRange = g => g.adresse && g.adresse.strasse === def.strasse && nr(g.adresse.nummer) >= def.hausnummern[0] && nr(g.adresse.nummer) <= def.hausnummern[1];
console.log(`${def.name}: ${gebaeude.length} Häuser (${gebaeude.filter(inRange).length} mit Adresse ${def.strasse} ${def.hausnummern.join('–')}, ` +
  `${gebaeude.filter(g => !g.adresse).length} ohne Adresse, ${gebaeude.filter(g => g.adresse && !g.adresse.sicher).length} unsicher), ${skippedLm} Wahrzeichen ausgelassen`);
for (const g of gebaeude) console.log(`  ${g.id.padEnd(18)} ${g.adresse ? (g.adresse.strasse + ' ' + g.adresse.nummer + (g.adresse.sicher ? '' : ' (?)')) : '–'}${g.denkmal ? '  Denkmal' : ''}`);
if (lost.length) console.warn('Achtung: nicht mehr gefunden (Handpflege bleibt in der alten Fassung): ' + lost.join(', '));
console.log('→ ' + path.relative(L.ROOT, outFile));
