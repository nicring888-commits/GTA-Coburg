#!/usr/bin/env node
// PROJECT COBURG REALITY – Qualitätskontrolle: Bewertung eintragen und nur bei Bestehen „qa-bestanden“ setzen.
//
//   node tools/reality/qa.js <abschnitt> <nr|id|alle> --shots <bench-lauf> --werte proportionen=4,dach=4,fassade=4,fenster=4,material=4,referenz=4,einbindung=4 [--notiz "…"]
//   node tools/reality/qa.js <abschnitt> --zeigen
//
// Bestanden: alle sieben Kriterien bewertet, jedes ≥ 3, Mittel ≥ 4, Status „umgesetzt“ und der Bench-Lauf liegt
// vollständig in bench/shots/<lauf>/ (alle Kamerapunkte des Abschnitts × 4 Uhrzeiten × 3 Wetter, results.json ohne
// „partial“, Leistungswerte innerhalb des Budgets aus bench/sections/<abschnitt>.json).
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('./status');
const ROOT = path.join(__dirname, '..', '..');

const CRITERIA = ['proportionen', 'dach', 'fassade', 'fenster', 'material', 'referenz', 'einbindung'];
const [id, key] = process.argv.slice(2);
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const qaFile = path.join(ROOT, 'recherche', 'reality', 'qa', id + '.json');
const qa = fs.existsSync(qaFile) ? JSON.parse(fs.readFileSync(qaFile, 'utf8')) : { abschnitt: id, kriterien: CRITERIA, pruefungen: [] };

function shotsOk(label) {
  const sec = JSON.parse(fs.readFileSync(path.join(ROOT, 'bench', 'sections', id + '.json'), 'utf8'));
  const dir = path.join(ROOT, 'bench', 'shots', label);
  const res = path.join(dir, 'results.json');
  if (!fs.existsSync(res)) return `bench/shots/${label}/results.json fehlt`;
  const r = JSON.parse(fs.readFileSync(res, 'utf8'));
  if (r.partial) return 'Bench-Lauf unvollständig (partial)';
  const need = sec.points.length * 4 * 3;
  const have = r.shots.filter(s => fs.existsSync(path.join(dir, s.file))).length;
  if (have < need) return `nur ${have} von ${need} Bildern`;
  // Budget gegen den Ist-Lauf: Median GPU ≤ Basis + gpuMs, Median Aufrufe ≤ Basis + callsPct %, Median Dreiecke ≤ Basis + trisPct %
  // (Mediane über alle Aufnahmen, weil einzelne GPU-Messungen stark rauschen)
  const b = sec.budget;
  if (!b || !b.basis) return 'kein Leistungsbudget in bench/sections/' + id + '.json';
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'bench', 'shots', b.basis, 'results.json'), 'utf8'));
  const med = (rr, f) => { const a = rr.shots.map(f).filter(v => typeof v === 'number').sort((x, y) => x - y); return a[a.length >> 1]; };
  const m = rr => ({ gpu: med(rr, s => s.gpu && s.gpu.total), calls: med(rr, s => s.calls), tris: med(rr, s => s.tris) });
  const now = m(r), was = m(base);
  if (r.quality !== base.quality) return `Grafikstufe ${r.quality} ≠ Basis ${base.quality}`;
  if (!r.fov || r.fov !== base.fov) return `Sichtfeld ${r.fov || '?'}° ≠ Basis ${base.fov || '?'}° (Bench-Lauf mit festem FOV wiederholen)`;
  const over = [];
  if (now.gpu > was.gpu + b.gpuMs) over.push(`GPU ${now.gpu} ms > ${was.gpu} + ${b.gpuMs}`);
  if (now.calls > was.calls * (1 + b.callsPct / 100)) over.push(`Aufrufe ${now.calls} > ${was.calls} + ${b.callsPct} %`);
  if (now.tris > was.tris * (1 + b.trisPct / 100)) over.push(`Dreiecke ${now.tris} > ${was.tris} + ${b.trisPct} %`);
  return over.length ? 'Leistungsbudget überschritten: ' + over.join('; ') : null;
}

try {
  if (process.argv.includes('--zeigen')) {
    for (const p of qa.pruefungen) console.log(`${p.datum} ${p.adresse.padEnd(16)} ${p.bestanden ? 'bestanden' : 'NICHT bestanden'}  Ø ${p.mittel}  ${p.shots}${p.fehler ? '  – ' + p.fehler : ''}`);
    process.exit(0);
  }
  const werte = Object.fromEntries((arg('werte') || '').split(',').filter(Boolean).map(kv => { const [k, v] = kv.split('='); return [k.trim(), +v]; }));
  const shots = arg('shots');
  if (!shots) throw new Error('--shots <bench-lauf> fehlt');
  const db = S.load(id);
  const list = S.pick(db, key);
  if (!list.length) throw new Error('Kein Haus gefunden: ' + key);
  const shotErr = shotsOk(shots);
  for (const g of list) {
    const missing = CRITERIA.filter(c => !(werte[c] >= 0 && werte[c] <= 5));
    const mittel = missing.length ? null : +(CRITERIA.reduce((s, c) => s + werte[c], 0) / CRITERIA.length).toFixed(2);
    let fehler = null;
    if (missing.length) fehler = 'fehlende Kriterien: ' + missing.join(', ');
    else if (CRITERIA.some(c => werte[c] < 3)) fehler = 'Kriterium unter 3: ' + CRITERIA.filter(c => werte[c] < 3).join(', ');
    else if (mittel < 4) fehler = `Mittel ${mittel} < 4`;
    else if (g.status !== 'umgesetzt') fehler = `Status ist „${g.status || 'offen'}“, nicht „umgesetzt“`;
    else if (shotErr) fehler = shotErr;
    const ok = !fehler;
    qa.pruefungen.push({ datum: new Date().toISOString().slice(0, 10), gebaeude: g.id, adresse: S.label(g), werte, mittel, shots, bestanden: ok, ...(fehler ? { fehler } : {}), ...(arg('notiz') ? { notiz: arg('notiz') } : {}) });
    if (ok) S.transition(g, 'qa-bestanden', null, { qa: true });
    console.log(`${S.label(g).padEnd(16)} ${ok ? 'bestanden' : 'NICHT bestanden: ' + fehler}`);
  }
  fs.mkdirSync(path.dirname(qaFile), { recursive: true });
  fs.writeFileSync(qaFile, JSON.stringify(qa, null, 1) + '\n');
  S.save(id, db);
} catch (e) { console.error('Fehler: ' + e.message); process.exit(1); }
