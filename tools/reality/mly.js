#!/usr/bin/env node
// PROJECT COBURG REALITY – Mapillary-Aufnahmen für einen Straßenabschnitt finden und den Gebäuden zuordnen.
//
//   node tools/reality/mly.js <abschnitt> [fetch|match|thumbs|all] [--refresh] [--max N] [--radius M]
//
//   fetch   Bilder (nur Metadaten) im Abschnitt + Rand abrufen → data/raw/mapillary/<abschnitt>.json (lokal)
//   match   Bilder den Fassaden zuordnen (Sichtkegel, Abstand, Verdeckung durch LoD2-Häuser) und eintragen:
//             recherche/reality/gebaeude/<abschnitt>.json → referenzen.mapillary (Handpflege bleibt)
//             recherche/reality/mapillary/<abschnitt>.json (Referenzliste mit Lizenz, ohne Bild-URLs)
//             recherche/reality/referenzen.md (Übersicht aller Abschnitte)
//   thumbs  Vorschaubilder der besten Treffer je Haus NUR lokal ablegen (data/raw/mapillary/thumbs, für die
//           Recherche am Bildschirm; nicht im Repository, nicht im Spiel). --max N je Haus (Standard 2)
//   all     fetch + match (ohne thumbs)
//
// Token: nur MAPILLARY_ACCESS_TOKEN (siehe tools/reality/mapillary.js). Mapillary ist hier ausschließlich
// Recherche- und Referenzquelle; Bildinhalte gehen nicht ins Spiel (siehe recherche/reality/MAPILLARY.md).
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./geo');
const L = require('./lod2');
const M = require('./mapillary');

const args = process.argv.slice(2);
const id = args[0];
const cmd = args[1] && !args[1].startsWith('--') ? args[1] : 'all';
const flag = n => args.includes('--' + n);
const num = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? +args[i + 1] : d; };
if (!id) { console.error('Aufruf: node tools/reality/mly.js <abschnitt> [fetch|match|thumbs|all]'); process.exit(1); }

const R = L.ROOT;
const defFile = path.join(R, 'recherche', 'reality', 'abschnitte', id + '.json');
const dbFile = path.join(R, 'recherche', 'reality', 'gebaeude', id + '.json');
const rawFile = path.join(R, 'data', 'raw', 'mapillary', id + '.json');
const refFile = path.join(R, 'recherche', 'reality', 'mapillary', id + '.json');
const mdFile = path.join(R, 'recherche', 'reality', 'referenzen.md');
const LICENSE = {
  quelle: 'Mapillary (Meta Platforms Ireland Ltd.)',
  lizenz: 'CC BY-SA 4.0 (Nutzerinhalte laut Mapillary-Nutzungsbedingungen, Stand 15.02.2024; Ausnahmen je Datensatz möglich)',
  bedingungen: 'https://www.mapillary.com/terms',
  nutzung: 'nur Recherche und Referenz; keine Bildinhalte oder daraus abgeleitete Texturen im Spiel',
};

const def = JSON.parse(fs.readFileSync(defFile, 'utf8'));
const readDb = () => { if (!fs.existsSync(dbFile)) throw new Error(`Erst die Gebäude erfassen: node tools/reality/section.js ${id}`); return JSON.parse(fs.readFileSync(dbFile, 'utf8')); };

// bbox des Abschnitts (Grundrisse + Rand) in Grad
function sectionBBox(db) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const g of db.gebaeude) for (const [x, z] of g.geo.grundriss) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = def.rand ?? 25;
  const [latA, lonA] = G.toLatLon(x0 - m, z1 + m), [latB, lonB] = G.toLatLon(x1 + m, z0 - m);
  return [Math.min(lonA, lonB), Math.min(latA, latB), Math.max(lonA, lonB), Math.max(latA, latB)];
}

async function fetchImages() {
  const db = readDb();
  const bbox = sectionBBox(db);
  const list = await M.imagesInBBox(bbox, { refresh: flag('refresh') });
  fs.mkdirSync(path.dirname(rawFile), { recursive: true });
  fs.writeFileSync(rawFile, JSON.stringify({ abschnitt: id, abgerufen: new Date().toISOString(), bbox, bilder: list }, null, 1));
  console.log(`fetch: ${list.length} Bilder in bbox ${bbox.map(v => v.toFixed(5)).join(', ')} – Anfragen ${M.stats.requests}, aus dem Cache ${M.stats.cacheHits}`);
}

// ---- Zuordnung
function camOf(im) {
  const geo = im.computed_geometry || im.geometry;
  if (!geo) return null;
  const [lon, lat] = geo.coordinates;
  const p = G.toXZ(lat, lon);
  const comp = im.computed_compass_angle ?? im.compass_angle;
  let hfov = 60;
  const cp = im.camera_parameters;
  if (!im.is_pano && cp && cp[0] > 0.2 && cp[0] < 5) {   // Brennweite normiert auf die längere Bildseite
    const f = cp[0], aspect = im.width && im.height ? im.width / im.height : 4 / 3;
    hfov = 2 * Math.atan(aspect >= 1 ? 0.5 / f : 0.5 * aspect / f) * 180 / Math.PI;
  }
  return { p, comp, hfov, pano: !!im.is_pano || im.camera_type === 'equirectangular' || im.camera_type === 'spherical' };
}

function match() {
  const db = readDb();
  if (!fs.existsSync(rawFile)) throw new Error(`Erst abrufen: node tools/reality/mly.js ${id} fetch`);
  const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
  const radius = num('radius', 55);

  // Verdeckung: alle LoD2-Grundrisse im Umkreis (nicht nur die des Abschnitts)
  const lod = L.loadLod2();
  const cx = db.gebaeude.reduce((s, g) => s + g.geo.mitte[0], 0) / db.gebaeude.length;
  const cz = db.gebaeude.reduce((s, g) => s + g.geo.mitte[1], 0) / db.gebaeude.length;
  const blockers = [];
  for (const b of lod.buildings) {
    if (Math.hypot(b.o[0] - cx, b.o[1] - cz) > 400) continue;
    const ring = L.footprint(b);
    if (ring) blockers.push({ id: L.buildingId(b), ring });
  }
  const blocked = (cam, p, ownId, ownEdge) => {
    for (const bl of blockers) {
      const r = bl.ring;
      for (let i = 0; i < r.length; i++) {
        if (bl.id === ownId && i === ownEdge) continue;
        if (G.segCross(cam, p, r[i], r[(i + 1) % r.length])) return true;
      }
    }
    return false;
  };

  // GPS-Fehler: liegt eine Kamera in einem Grundriss (enge Gassen), an die nächste Wand nach außen schieben
  const unInside = c => {
    for (const bl of blockers) {
      if (!G.pointInRing(c.p[0], c.p[1], bl.ring)) continue;
      let best = null;
      for (let i = 0; i < bl.ring.length; i++) {
        const r = G.segDist(c.p[0], c.p[1], bl.ring[i], bl.ring[(i + 1) % bl.ring.length]);
        if (!best || r.d < best.d) best = r;
      }
      const dx = best.q[0] - c.p[0], dz = best.q[1] - c.p[1], d = Math.hypot(dx, dz) || 1;
      c.p = [best.q[0] + dx / d * 0.6, best.q[1] + dz / d * 0.6];
      c.versetzt = +(best.d + 0.6).toFixed(1);
      break;
    }
    return c;
  };
  const cams = raw.bilder.map(im => ({ im, c: camOf(im) })).filter(x => x.c).map(x => (unInside(x.c), x));
  const now = Date.now();
  const allRefs = new Map();
  let linked = 0;
  for (const g of db.gebaeude) {
    const hits = [];
    for (const { im, c } of cams) {
      let seen = 0, best = null;
      const faces = [];
      for (const f of g.fassaden) {
        let fseen = 0;
        for (const t of [0.2, 0.5, 0.8]) {
          const p = [f.a[0] + (f.b[0] - f.a[0]) * t, f.a[1] + (f.b[1] - f.a[1]) * t];
          const dx = c.p[0] - p[0], dz = c.p[1] - p[1], d = Math.hypot(dx, dz);
          if (d < 2 || d > radius) continue;
          if ((dx * f.normale[0] + dz * f.normale[1]) / d < 0.17) continue;        // Kamera vor der Fassade
          const bearing = G.compassOf(p[0] - c.p[0], p[1] - c.p[1]);
          const off = c.pano ? 0 : G.angDiff(bearing, c.comp);
          if (off > c.hfov / 2) continue;                                           // im Bildausschnitt
          if (blocked(c.p, p, g.id, f.kante)) continue;                             // nicht verdeckt
          fseen++;
          const s = (1 - d / radius) * (1 - off / 90);
          if (!best || s > best.s) best = { s, d, off };
        }
        if (fseen) faces.push({ kante: f.kante, strasse: f.strasse, anteil: +(fseen / 3).toFixed(2) });
        seen += fseen;
      }
      if (!best) continue;
      const frontSeen = faces.some(f => f.strasse);
      const ageY = (now - im.captured_at) / 31557600e3;
      const q = im.quality_score ?? 0.5;
      const score = best.s * (0.4 + 0.6 * Math.min(1, seen / 3)) * (frontSeen ? 1 : 0.6) * (0.7 + 0.3 * q) * Math.max(0.5, 1 - ageY / 20);
      hits.push({
        id: String(im.id), url: M.pageUrl(im.id),
        aufgenommen: new Date(im.captured_at).toISOString().slice(0, 10),
        ersteller: im.creator && im.creator.username || null,
        pano: c.pano, abstand: +best.d.toFixed(1), winkel: +best.off.toFixed(0),
        fassaden: faces, strassenfassade: frontSeen, wertung: +score.toFixed(3),
        ...(c.versetzt ? { gpsVersetzt: c.versetzt } : {}),
      });
    }
    hits.sort((a, b) => b.wertung - a.wertung);
    const top = hits.slice(0, 8);
    if (top.length) linked++;
    for (const h of top) {
      const r = allRefs.get(h.id) || { id: h.id, url: h.url, aufgenommen: h.aufgenommen, ersteller: h.ersteller, pano: h.pano, gebaeude: [] };
      r.gebaeude.push(g.id);
      allRefs.set(h.id, r);
    }
    g.referenzen = g.referenzen || {};
    const prev = g.referenzen.mapillary || {};
    g.referenzen.mapillary = {
      stand: new Date().toISOString().slice(0, 10),
      treffer: hits.length,
      bilder: top,
      gesichtet: prev.gesichtet || [],   // Handpflege: Bild-IDs, die jemand angesehen und als passend bestätigt hat
      notiz: prev.notiz || '',
    };
  }
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 1) + '\n');

  const refs = {
    abschnitt: id, stand: new Date().toISOString().slice(0, 10), ...LICENSE,
    hinweis: 'Nur Bild-IDs und Metadaten zur Zuordnung; keine Bilddateien, keine Bild-URLs. Zum Ansehen den Link öffnen.',
    bilderImGebiet: raw.bilder.length, bilderZugeordnet: allRefs.size,
    bilder: [...allRefs.values()].sort((a, b) => a.id.localeCompare(b.id)),
  };
  fs.mkdirSync(path.dirname(refFile), { recursive: true });
  fs.writeFileSync(refFile, JSON.stringify(refs, null, 1) + '\n');
  writeMarkdown();

  const none = db.gebaeude.filter(g => !g.referenzen.mapillary.bilder.length);
  console.log(`match: ${raw.bilder.length} Bilder im Gebiet, ${allRefs.size} einem Haus zugeordnet; ${linked}/${db.gebaeude.length} Häuser mit mindestens einer Aufnahme`);
  for (const g of db.gebaeude) {
    const m = g.referenzen.mapillary;
    const a = g.adresse ? `${g.adresse.strasse} ${g.adresse.nummer}` : '–';
    console.log(`  ${g.id.padEnd(18)} ${a.padEnd(22)} ${String(m.bilder.length).padStart(2)} Bilder` + (m.bilder[0] ? `, beste ${m.bilder[0].abstand} m, ${m.bilder[0].aufgenommen}${m.bilder[0].strassenfassade ? '' : ' (nur Seite)'}` : ''));
  }
  if (none.length) console.log(`  ohne Aufnahme: ${none.length} Häuser`);
}

// Übersicht über alle Abschnitte
function writeMarkdown() {
  const dir = path.join(R, 'recherche', 'reality', 'mapillary');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  let md = '# PROJECT COBURG REALITY – Referenzaufnahmen\n\n' +
    '> Erzeugt von `tools/reality/mly.js`. Nicht von Hand bearbeiten (Handpflege in `recherche/reality/gebaeude/*.json`,\n' +
    '> Feld `referenzen.mapillary.gesichtet`).\n\n' +
    `**Quelle:** ${LICENSE.quelle} · **Lizenz:** ${LICENSE.lizenz} · **Bedingungen:** ${LICENSE.bedingungen}\n\n` +
    `**Nutzung:** ${LICENSE.nutzung}. Es werden nur Bild-IDs und Metadaten gespeichert; die Bilder selbst bleiben bei\n` +
    'Mapillary. Namensnennung: Ersteller (Mapillary-Benutzername) und Link zur Bildseite stehen je Bild in der Tabelle.\n';
  for (const f of files) {
    const ref = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const dbf = path.join(R, 'recherche', 'reality', 'gebaeude', f);
    const db = fs.existsSync(dbf) ? JSON.parse(fs.readFileSync(dbf, 'utf8')) : { gebaeude: [] };
    md += `\n## ${db.name || ref.abschnitt} (Stand ${ref.stand})\n\n${ref.bilderImGebiet} Aufnahmen im Gebiet, ${ref.bilderZugeordnet} einem Haus zugeordnet.\n\n` +
      '| Haus | Adresse | Aufnahmen (beste zuerst) |\n|---|---|---|\n';
    for (const g of db.gebaeude) {
      const m = g.referenzen && g.referenzen.mapillary;
      const a = g.adresse ? `${g.adresse.strasse} ${g.adresse.nummer}${g.adresse.sicher ? '' : ' (?)'}` : '–';
      const pics = m && m.bilder.length ? m.bilder.slice(0, 4).map(b => `[${b.aufgenommen}${b.pano ? ' 360°' : ''}, ${b.abstand} m${b.strassenfassade ? '' : ', Seite'}](${b.url}) © ${b.ersteller || 'unbekannt'}`).join('<br>') : 'keine';
      md += `| \`${g.id}\` | ${a} | ${pics} |\n`;
    }
  }
  fs.writeFileSync(mdFile, md);
}

async function thumbs() {
  const db = readDb();
  const max = num('max', 2);
  let n = 0;
  for (const g of db.gebaeude) {
    for (const b of (g.referenzen.mapillary && g.referenzen.mapillary.bilder || []).slice(0, max)) {
      await M.thumbnail(b.id, 1024);
      n++;
    }
  }
  console.log(`thumbs: ${n} Vorschaubilder lokal in ${path.relative(R, M.THUMB_DIR)} (nicht im Repository) – Anfragen ${M.stats.requests}`);
}

(async () => {
  try {
    if (cmd === 'fetch' || cmd === 'all') await fetchImages();
    if (cmd === 'match' || cmd === 'all') match();
    if (cmd === 'thumbs') await thumbs();
  } catch (e) {
    console.error('Fehler: ' + M.redact(e.message));
    process.exit(1);
  }
})();
