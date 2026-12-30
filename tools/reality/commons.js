#!/usr/bin/env node
// PROJECT COBURG REALITY â€“ Wikimedia-Commons-Fotos je Hausnummer finden und den GebÃ¤uden zuordnen.
//
//   node tools/reality/commons.js <abschnitt> [fetch|match|thumbs|all] [--refresh] [--max N]
//
// Sucht die Kategorien â€ž<StraÃŸe> <Nr> (Coburg)â€œ (eine Ebene Unterkategorien), liest je Datei Lizenz, Urheber,
// Aufnahmedatum und Beschreibungsseite (Commons-API, ohne Anmeldung) und trÃ¤gt sie in der Building Database unter
// referenzen.commons ein. Gespeichert werden nur Titel, Seite, Lizenz, Urheber und Datum; Bilder nur lokal mit
// â€žthumbsâ€œ (data/raw/commons/thumbs, nicht im Repository). Ins Spiel kommen keine Bilder.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const L = require('./lod2');

const args = process.argv.slice(2);
const id = args[0];
const cmd = args[1] && !args[1].startsWith('--') ? args[1] : 'all';
const flag = n => args.includes('--' + n);
const num = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? +args[i + 1] : d; };
if (!id) { console.error('Aufruf: node tools/reality/commons.js <abschnitt> [fetch|match|thumbs|all]'); process.exit(1); }

const R = L.ROOT;
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'CoburgRealityResearch/0.1 (Recherche-Skript fuer ein Spielprojekt; geringe Last)';
const CACHE = path.join(R, 'data', 'raw', 'commons', 'cache');
const THUMBS = path.join(R, 'data', 'raw', 'commons', 'thumbs');
const def = JSON.parse(fs.readFileSync(path.join(R, 'recherche', 'reality', 'abschnitte', id + '.json'), 'utf8'));
const dbFile = path.join(R, 'recherche', 'reality', 'gebaeude', id + '.json');
const rawFile = path.join(R, 'data', 'raw', 'commons', id + '.json');
const refFile = path.join(R, 'recherche', 'reality', 'commons', id + '.json');
const stats = { requests: 0, cacheHits: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ format: 'json', formatversion: 2, maxlag: 5, ...params })) u.searchParams.set(k, v);
  const url = u.toString();
  const file = path.join(CACHE, crypto.createHash('sha1').update(url).digest('hex') + '.json');
  if (!flag('refresh') && fs.existsSync(file)) { const c = JSON.parse(fs.readFileSync(file, 'utf8')); if (Date.now() - c.at < 30 * 86400e3) { stats.cacheHits++; return c.data; } }
  for (let a = 0; ; a++) {
    const wait = last + 1500 - Date.now(); if (wait > 0) await sleep(wait); last = Date.now();
    stats.requests++;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    const data = res.ok ? await res.json() : null;
    if (data && !data.error) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, JSON.stringify({ url, at: Date.now(), data })); return data; }
    if (a < 4) { const ra = +res.headers.get('retry-after'); await sleep(ra > 0 ? ra * 1000 + 500 : 5000 * 2 ** a); continue; }
    throw new Error(`Commons-API: ${res.status} ${data && data.error ? data.error.info : ''}`);
  }
}
const members = async (cat, type) => ((await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmtype: type, cmlimit: 500 })).query || {}).categorymembers || [];
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function fetchAll() {
  const [a, b] = def.hausnummern;
  const subs = await members(`Category:${def.strasse} (Coburg)`, 'subcat');
  const re = new RegExp(`^Category:${def.strasse} (\\d+)([a-z]?(?:/\\d+)?) \\(Coburg\\)$`);
  const out = [];
  for (const s of subs) {
    const m = s.title.match(re);
    if (!m || +m[1] < a || +m[1] > b) continue;
    const titles = (await members(s.title, 'file')).map(f => f.title);
    for (const sc of await members(s.title, 'subcat')) titles.push(...(await members(sc.title, 'file')).map(f => f.title));
    const files = [];
    for (let i = 0; i < titles.length; i += 40) {
      const r = await api({ action: 'query', titles: titles.slice(i, i + 40).join('|'), prop: 'imageinfo|coordinates', iiprop: 'url|extmetadata|size', iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|DateTimeOriginal|ImageDescription|Credit|AttributionRequired' });
      for (const p of (r.query && r.query.pages) || []) {
        const ii = p.imageinfo && p.imageinfo[0]; if (!ii) continue;
        const em = ii.extmetadata || {};
        files.push({
          titel: p.title, seite: ii.descriptionurl, breite: ii.width, hoehe: ii.height,
          lizenz: strip(em.LicenseShortName && em.LicenseShortName.value), lizenzUrl: strip(em.LicenseUrl && em.LicenseUrl.value) || null,
          urheber: strip(em.Artist && em.Artist.value), datum: strip(em.DateTimeOriginal && em.DateTimeOriginal.value).slice(0, 10) || null,
          beschreibung: strip(em.ImageDescription && em.ImageDescription.value).slice(0, 200),
          ...(p.coordinates ? { lat: p.coordinates[0].lat, lon: p.coordinates[0].lon } : {}),
        });
      }
    }
    out.push({ nummer: m[1] + m[2], kategorie: s.title, dateien: files });
  }
  fs.mkdirSync(path.dirname(rawFile), { recursive: true });
  fs.writeFileSync(rawFile, JSON.stringify({ abschnitt: id, abgerufen: new Date().toISOString(), hausnummern: out }, null, 1));
  console.log(`fetch: ${out.length} Hausnummer-Kategorien, ${out.reduce((s, h) => s + h.dateien.length, 0)} Dateien â€“ Anfragen ${stats.requests}, Cache ${stats.cacheHits}`);
}

// Lizenzen, die eine Nutzung als Referenz und Zitat mit Namensnennung erlauben (Spiel bleibt ohne Bilder)
const okLicense = l => /^(CC0|Public domain|CC BY(-SA)? [1-4]\.0( de)?|CC BY(-SA)? 3\.0 de|GFDL)/i.test(l || '');
const nums = s => { const m = String(s).match(/^(\d+)(?:-(\d+))?(?:\/(\d+))?/); if (!m) return []; const a = +m[1], b = +(m[2] || m[3] || m[1]); const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };

function match() {
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const raw = JSON.parse(fs.readFileSync(rawFile, 'utf8'));
  const all = [];
  let linked = 0;
  for (const g of db.gebaeude) {
    if (!g.adresse || g.adresse.strasse !== def.strasse) continue;
    const mine = nums(g.adresse.nummer);
    const cats = raw.hausnummern.filter(h => nums(h.nummer).some(n => mine.includes(n)));
    const files = cats.flatMap(h => h.dateien.map(f => ({ ...f, kategorie: h.kategorie })));
    g.referenzen = g.referenzen || {};
    const prev = g.referenzen.commons || {};
    g.referenzen.commons = {
      stand: new Date().toISOString().slice(0, 10),
      kategorien: cats.map(h => h.kategorie),
      bilder: files.map(f => ({ titel: f.titel, seite: f.seite, lizenz: f.lizenz, lizenzOk: okLicense(f.lizenz), urheber: f.urheber, datum: f.datum })),
      gesichtet: prev.gesichtet || [],
      notiz: prev.notiz || '',
    };
    if (files.length) linked++;
    for (const f of files) all.push({ ...f, gebaeude: g.id, adresse: `${g.adresse.strasse} ${g.adresse.nummer}` });
  }
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 1) + '\n');
  fs.mkdirSync(path.dirname(refFile), { recursive: true });
  fs.writeFileSync(refFile, JSON.stringify({
    abschnitt: id, stand: new Date().toISOString().slice(0, 10), quelle: 'Wikimedia Commons',
    nutzung: 'nur Recherche und Referenz; keine Bilder oder daraus abgeleiteten Texturen im Spiel',
    bilder: all.map(f => ({ titel: f.titel, seite: f.seite, lizenz: f.lizenz, lizenzUrl: f.lizenzUrl, urheber: f.urheber, datum: f.datum, gebaeude: f.gebaeude, adresse: f.adresse })),
  }, null, 1) + '\n');
  const bad = all.filter(f => !okLicense(f.lizenz));
  console.log(`match: ${all.length} Fotos, ${linked} HÃ¤user mit Commons-Foto` + (bad.length ? `; ${bad.length} mit ungeprÃ¼fter Lizenz: ${[...new Set(bad.map(f => f.lizenz))].join(', ')}` : ''));
  for (const g of db.gebaeude.filter(g => g.imAbschnitt !== false)) {
    const c = g.referenzen.commons, m = g.referenzen.mapillary;
    console.log(`  ${(g.adresse ? g.adresse.nummer : 'â€“').padEnd(6)} Commons ${String(c ? c.bilder.length : 0).padStart(2)}  Mapillary ${String(m ? m.bilder.length : 0).padStart(2)}`);
  }
}

async function thumbs() {
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const max = num('max', 1);
  let n = 0;
  for (const g of db.gebaeude) {
    for (const b of ((g.referenzen.commons || {}).bilder || []).slice(0, max)) {
      const file = path.join(THUMBS, b.titel.replace(/^File:/, '').replace(/[^\w.-]+/g, '_').replace(/\.\w+$/, '') + '_1024.jpg');
      if (fs.existsSync(file)) { n++; continue; }
      const r = await api({ action: 'query', titles: b.titel, prop: 'imageinfo', iiprop: 'url', iiurlwidth: 1024 });
      const u = r.query.pages[0].imageinfo[0].thumburl;
      const wait = last + 1500 - Date.now(); if (wait > 0) await sleep(wait); last = Date.now();
      const res = await fetch(u, { headers: { 'User-Agent': UA } });
      if (!res.ok) { console.warn(`  ${b.titel}: HTTP ${res.status}`); continue; }
      fs.mkdirSync(THUMBS, { recursive: true });
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      n++;
    }
  }
  console.log(`thumbs: ${n} Vorschaubilder lokal in ${path.relative(R, THUMBS)} (nicht im Repository)`);
}

(async () => {
  try {
    if (cmd === 'fetch' || cmd === 'all') await fetchAll();
    if (cmd === 'match' || cmd === 'all') match();
    if (cmd === 'thumbs') await thumbs();
  } catch (e) { console.error('Fehler: ' + e.message); process.exit(1); }
})();
