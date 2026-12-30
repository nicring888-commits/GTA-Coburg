#!/usr/bin/env node
// PROJECT COBURG REALITY – Bearbeitungsstatus je Gebäude (Statusmaschine) und Fortschrittsbericht.
//
//   node tools/reality/status.js list   <abschnitt>
//   node tools/reality/status.js set    <abschnitt> <nr|id|alle> <status> --grund "…"
//   node tools/reality/status.js check  [abschnitt]          # Regeln prüfen (Exit 1 bei Verstoß)
//   node tools/reality/status.js report                      # → recherche/reality/fortschritt.md
//
// Status: offen → recherchiert → geplant → umgesetzt → qa-bestanden. Vorwärts nur Schritt für Schritt und nur, wenn
// die Bedingung erfüllt ist; zurück geht immer (mit Grund). „qa-bestanden“ setzt ausschließlich tools/reality/qa.js.
// Ein Abschnitt gilt erst als abgeschlossen, wenn alle Häuser im Abschnitt (imAbschnitt ≠ false) qa-bestanden sind.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'recherche', 'reality');

const STATES = ['offen', 'recherchiert', 'geplant', 'umgesetzt', 'qa-bestanden'];
const hasRefs = g => (g.quellen && g.quellen.length) ||
  ['mapillary', 'commons'].some(k => g.referenzen && g.referenzen[k] && g.referenzen[k].gesichtet && g.referenzen[k].gesichtet.length);
const RULES = {
  recherchiert: g => hasRefs(g) ? null : 'mindestens eine gesichtete Referenz (referenzen.*.gesichtet) oder Quelle (quellen) nötig',
  geplant: g => g.klasse && g.merkmale && Object.keys(g.merkmale).length ? null : 'klasse und merkmale (Geschosse, Achsen, Fassade, Dach …) nötig',
  umgesetzt: g => g.umsetzung && g.umsetzung.commit ? null : 'umsetzung.commit (Commit mit der Umsetzung) nötig',
  'qa-bestanden': () => 'nur über tools/reality/qa.js',
};

const sections = () => fs.readdirSync(path.join(DIR, 'gebaeude')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
const file = id => path.join(DIR, 'gebaeude', id + '.json');
const load = id => JSON.parse(fs.readFileSync(file(id), 'utf8'));
const save = (id, db) => fs.writeFileSync(file(id), JSON.stringify(db, null, 1) + '\n');
const label = g => g.adresse ? `${g.adresse.strasse} ${g.adresse.nummer}` : g.id;
// Hausnummern gelten nur für Häuser im Abschnitt (sonst träfe „1“ auch „Kleine Mauer 1“ aus der Umgebung); IDs immer.
const pick = (db, key) => key === 'alle' ? db.gebaeude.filter(g => g.imAbschnitt !== false)
  : db.gebaeude.filter(g => g.id === key || (g.imAbschnitt !== false && g.adresse && String(g.adresse.nummer) === key));

// Wird auch von qa.js benutzt
function transition(g, to, grund, opt = {}) {
  const from = g.status || 'offen';
  const a = STATES.indexOf(from), b = STATES.indexOf(to);
  if (b < 0) throw new Error(`Unbekannter Status „${to}“ (${STATES.join(', ')})`);
  if (b === a) return false;
  if (b > a) {
    if (b !== a + 1) throw new Error(`${label(g)}: ${from} → ${to} überspringt Stufen`);
    if (to === 'qa-bestanden' && !opt.qa) throw new Error(`${label(g)}: ${RULES[to]()}`);
    if (to !== 'qa-bestanden') { const err = RULES[to](g); if (err) throw new Error(`${label(g)}: ${err}`); }
  } else if (!grund) throw new Error(`${label(g)}: zurücksetzen nur mit --grund`);
  g.status = to;
  (g.verlauf = g.verlauf || []).push({ datum: new Date().toISOString().slice(0, 10), von: from, nach: to, ...(grund ? { grund } : {}) });
  return true;
}

function check(ids) {
  const errs = [];
  for (const id of ids) {
    const db = load(id);
    const qaFile = path.join(DIR, 'qa', id + '.json');
    const qa = fs.existsSync(qaFile) ? JSON.parse(fs.readFileSync(qaFile, 'utf8')) : { pruefungen: [] };
    for (const g of db.gebaeude) {
      const s = g.status || 'offen';
      if (!STATES.includes(s)) { errs.push(`${id}/${label(g)}: unbekannter Status ${s}`); continue; }
      for (let k = 1; k <= Math.min(STATES.indexOf(s), 3); k++) { const e = RULES[STATES[k]](g); if (e) errs.push(`${id}/${label(g)} (${s}): ${e}`); }
      if (s === 'qa-bestanden' && !qa.pruefungen.some(p => p.gebaeude === g.id && p.bestanden)) errs.push(`${id}/${label(g)}: qa-bestanden ohne bestandene Prüfung in qa/${id}.json`);
    }
  }
  return errs;
}

function report() {
  let md = '# PROJECT COBURG REALITY – Fortschritt\n\n> Erzeugt von `node tools/reality/status.js report`. Nicht von Hand bearbeiten.\n\n' +
    '| Abschnitt | Häuser | ' + STATES.join(' | ') + ' | abgeschlossen |\n|---|---|' + STATES.map(() => '---|').join('') + '---|\n';
  const details = [];
  for (const id of sections()) {
    const db = load(id);
    const gs = db.gebaeude.filter(g => g.imAbschnitt !== false);
    const n = s => gs.filter(g => (g.status || 'offen') === s).length;
    const done = gs.length && gs.every(g => g.status === 'qa-bestanden');
    md += `| ${db.name} | ${gs.length} | ${STATES.map(n).join(' | ')} | ${done ? 'ja' : 'nein'} |\n`;
    details.push(`\n## ${db.name}\n\n| Haus | ID | Klasse | Q | Status | Referenzen (Mapillary/Commons, gesichtet) |\n|---|---|---|---|---|---|\n` +
      gs.map(g => {
        const r = g.referenzen || {}, m = r.mapillary || {}, c = r.commons || {};
        const gs2 = ((m.gesichtet || []).length + (c.gesichtet || []).length);
        return `| ${label(g)} | \`${g.id}\` | ${g.klasse || '–'} | ${g.qualitaet || 1} | ${g.status || 'offen'} | ${(m.bilder || []).length}/${(c.bilder || []).length}, ${gs2} |`;
      }).join('\n') + '\n');
  }
  fs.writeFileSync(path.join(DIR, 'fortschritt.md'), md + details.join(''));
  console.log('→ recherche/reality/fortschritt.md');
}

if (require.main === module) {
  const [cmd, id, key, to] = process.argv.slice(2);
  const gi = process.argv.indexOf('--grund');
  const grund = gi > 0 ? process.argv[gi + 1] : null;
  try {
    if (cmd === 'list') {
      for (const g of load(id).gebaeude) console.log(`${label(g).padEnd(16)} ${g.id.padEnd(18)} ${(g.status || 'offen').padEnd(13)} ${g.imAbschnitt === false ? '(Umgebung)' : ''}`);
    } else if (cmd === 'set') {
      const db = load(id);
      const list = pick(db, key);
      if (!list.length) throw new Error('Kein Haus gefunden: ' + key);
      let n = 0;
      for (const g of list) if (transition(g, to, grund)) n++;
      save(id, db);
      console.log(`${n} Häuser auf „${to}“ gesetzt`);
    } else if (cmd === 'check') {
      const errs = check(id ? [id] : sections());
      if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
      console.log('Status ok');
    } else if (cmd === 'report') report();
    else { console.error('Befehle: list, set, check, report'); process.exit(1); }
  } catch (e) { console.error('Fehler: ' + e.message); process.exit(1); }
}

module.exports = { STATES, transition, check, load, save, label, pick, report };
