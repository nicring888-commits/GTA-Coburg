// Lädt das Digitale Geländemodell der Bayerischen Vermessungsverwaltung (Open Data, CC BY 4.0).
// Aufruf: node tools/fetch-dgm.js          (DGM1 für den Kartenausschnitt und DGM5 für Stadt und Landkreis Coburg)
//         node tools/fetch-dgm.js dgm1     (nur DGM1)   ·   node tools/fetch-dgm.js dgm5   (nur DGM5)
// Ergebnis: data/raw/dgm1/{ost}_{nord}.tif  (1 × 1 km, 1-m-Raster, Float32-GeoTIFF mit LZW, UTM 32N EPSG:25832,
//           Höhen DHHN2016; Name = linke untere Ecke in km)
//           data/raw/dgm5/{ost}_{nord}.zip  (1 × 1 km, 5-m-Raster als XYZ-Text im ZIP)
//
// Quelle: https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=dgm1 (und pn=dgm5)
// Die Metalink-Dateien je Kreis (09463 Stadt Coburg, 09473 Landkreis Coburg) liefern Adressen, Größen und SHA-256.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { BBOX } = require('./config');
const { toUTM } = require('./utm');

const KREISE = ['09463', '09473'];
const SETS = {
  dgm1: { meta: k => `https://geodaten.bayern.de/odd/a/dgm/dgm1/meta/metalink/${k}.meta4`, out: 'dgm1', onlyBbox: true },
  dgm5: { meta: k => `https://geodaten.bayern.de/odd/a/dgm/dgm5xyz/meta/metalink/${k}.meta4`, out: 'dgm5', onlyBbox: false },
};

// 1-km-Kacheln, die den Ausschnitt berühren
const corners = [[BBOX.south, BBOX.west], [BBOX.south, BBOX.east], [BBOX.north, BBOX.west], [BBOX.north, BBOX.east]]
  .map(([la, lo]) => toUTM(la, lo));
const km = v => Math.floor(v / 1000);
const E0 = km(Math.min(...corners.map(c => c.E))), E1 = km(Math.max(...corners.map(c => c.E)));
const N0 = km(Math.min(...corners.map(c => c.N))), N1 = km(Math.max(...corners.map(c => c.N)));
const inBbox = name => { const m = /^(\d+)_(\d+)\./.exec(name); return m && +m[1] >= E0 && +m[1] <= E1 && +m[2] >= N0 && +m[2] <= N1; };

const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha256 = file => new Promise((res, rej) => {
  const h = crypto.createHash('sha256');
  fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej);
});

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const tmp = dest + '.part';
  const ws = fs.createWriteStream(tmp);
  for await (const chunk of res.body) ws.write(chunk);
  await new Promise(r => ws.end(r));
  fs.renameSync(tmp, dest);
}

async function fetchSet(key) {
  const S = SETS[key], OUT = path.join(__dirname, '..', 'data', 'raw', S.out);
  fs.mkdirSync(OUT, { recursive: true });
  const files = new Map();
  for (const k of KREISE) {
    const meta = await (await fetch(S.meta(k))).text();
    for (const m of meta.matchAll(/<file name="([^"]+)">([\s\S]*?)<\/file>/g)) {
      const body = m[2], size = /<size>(\d+)<\/size>/.exec(body), hash = /<hash type="sha-256">([0-9a-f]+)<\/hash>/.exec(body);
      const urls = [...body.matchAll(/<url[^>]*>([^<]+)<\/url>/g)].map(u => u[1].trim());
      if (size && hash && urls.length) files.set(m[1], { size: +size[1], hash: hash[1], urls });
    }
  }
  const list = [...files.keys()].filter(n => !S.onlyBbox || inBbox(n)).sort();
  const sum = list.reduce((a, n) => a + files.get(n).size, 0);
  console.log(`${key}: ${list.length} Kacheln, ${(sum / 1e6).toFixed(1)} MB${S.onlyBbox ? ` (E ${E0}–${E1}, N ${N0}–${N1})` : ''}`);
  let done = 0, have = 0;
  for (const name of list) {
    const inf = files.get(name), dest = path.join(OUT, name);
    done++;
    if (fs.existsSync(dest) && fs.statSync(dest).size === inf.size && await sha256(dest) === inf.hash) { have++; continue; }
    let ok = false;
    for (let attempt = 0; attempt < 5 && !ok; attempt++) {
      try {
        await download(inf.urls[attempt % inf.urls.length], dest);
        if (await sha256(dest) !== inf.hash) throw new Error('Prüfsumme falsch');
        ok = true;
      } catch (e) {
        console.log(`\n${name}: ${e.message}, neuer Versuch …`);
        await sleep(2000 * (attempt + 1));
      }
    }
    if (!ok) throw new Error(name + ' konnte nicht geladen werden');
    process.stdout.write(`\r${key}: ${done} / ${list.length}`);
  }
  console.log(`\r${key}: fertig, ${list.length} Kacheln (${have} waren schon da) in data/raw/${S.out}/`);
}

(async () => {
  const which = process.argv[2] ? [process.argv[2]] : ['dgm1', 'dgm5'];
  for (const k of which) { if (!SETS[k]) throw new Error('unbekannt: ' + k); await fetchSet(k); }
})().catch(e => { console.error(e.message); process.exit(1); });
