// Startlader: wählt die Grafikstufe, lädt three.js, Kartendaten und Spielskripte mit Fortschritt, erkennt hängendes
// Laden (Zeitlimit), Ladefehler und Abstürze beim Aufbau (iPhone: Safari lädt die Seite nach zu viel Speicher neu)
// und zeigt dann eine verständliche Meldung mit „Neu laden“ und „Leichte Grafik“.
'use strict';

(function () {
  const $ = id => document.getElementById(id);
  const LEVELS = ['voll', 'mobil', 'leicht'];
  const QKEY = 'gta-coburg-grafik', BOOTKEY = 'gta-coburg-start';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher weiter */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ohne Speicher weiter */ } },
  };

  // ---------- Gerät und Grafikstufe ----------
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const phone = ios || /Android|Mobile/.test(ua) || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820);
  const param = new URLSearchParams(location.search).get('grafik');
  let level = LEVELS.includes(param) ? param : LEVELS.includes(store.get(QKEY)) ? store.get(QKEY) : (phone ? 'mobil' : 'voll');
  if (LEVELS.includes(param)) store.set(QKEY, param);

  // Ist der letzte Start beim Aufbau abgebrochen (Tab abgestürzt und neu geladen), eine Stufe leichter starten
  let crashNote = '';
  try {
    const last = JSON.parse(store.get(BOOTKEY) || 'null');
    if (last && last.stage === 'aufbau' && Date.now() - last.t < 10 * 60 * 1000 && !LEVELS.includes(param)) {
      const i = LEVELS.indexOf(last.level);
      if (i >= 0 && i < LEVELS.length - 1 && LEVELS.indexOf(level) <= i) {
        level = LEVELS[i + 1];
        store.set(QKEY, level);
        store.del('gta-coburg-quality'); // Nachbearbeitung (Taste O) wieder auf den Standard der Stufe
        crashNote = `Der letzte Start ist abgebrochen (vermutlich zu wenig Speicher). Grafik jetzt: ${level}.`;
      }
    }
  } catch (e) { /* kaputter Eintrag: ignorieren */ }

  // Was die Stufen ändern (gelesen von game.js, region.js, atmosphere.js und world.js)
  const Q = {
    voll: { level: 'voll', pixelRatio: 0, antialias: true, shadow: 0, lod2: true, hd: true, ensure: 1400, fogFar: 0, region: null },
    mobil: { level: 'mobil', pixelRatio: 1.25, antialias: false, post: 'niedrig', shadow: 1024, lod2: true, hd: false, ensure: 900, fogFar: 1500,
      region: { load: 1200, drop: 1700, trees: 700, treesDrop: 1000, life: 500, lifeDrop: 750, far: 0 } },
    leicht: { level: 'leicht', pixelRatio: 1, antialias: false, post: 'niedrig', postForce: true, shadow: 1024, lod2: false, hd: false, ensure: 600, fogFar: 1000,
      region: { load: 800, drop: 1200, trees: 450, treesDrop: 700, life: 400, lifeDrop: 600, far: 0 } },
  }[level];
  Q.phone = phone; Q.ios = ios;
  // Budget je Stufe (js/materials.js): Materialart (physical → standard → lambert), Anisotropie, Größe gemalter
  // Texturen, KTX2-Luftbilder (Grafik-Phase 7)
  Q.budget = { voll: { level, pbr: 'physical', aniso: 16, texScale: 1, ktx2: true },
    mobil: { level, pbr: 'standard', aniso: 4, texScale: 0.5, ktx2: true },
    leicht: { level, pbr: 'lambert', aniso: 2, texScale: 0.5, ktx2: true } }[level];
  if (/[?&]ktx2=0\b/.test(location.search)) Q.budget.ktx2 = false;   // zum Vergleich: Luftbilder als JPG
  Q.freeGeometry = level !== 'voll';
  window.QUALITY = Q;

  // ---------- Anzeige ----------
  const SCRIPT_SHARE = 0.25;    // Anteil des Balkens für das Herunterladen der Skripte
  let lastChange = Date.now(), finished = false, failed = false, warned = false, building = false;
  // Ladebildschirm (js/loadscreen.js): echter Anteil oder – solange es keinen gibt (three.js lädt) – unbestimmt
  const setText = (text, f) => {
    if (window.LoadScreen) window.LoadScreen.set(text, f == null || f < 0.02 ? null : f);
    else {
      $('load-text').textContent = text;
      if (f != null) $('load-bar').style.width = Math.round(Math.min(1, f) * 100) + '%';
    }
    lastChange = Date.now();
    if (warned && !failed) { warned = false; $('load-detail').textContent = note(); $('load-actions').classList.add('hidden'); }
  };
  const note = () => crashNote || (level !== 'voll' ? `Grafik: ${level} (für Smartphones angepasst)` : '');

  function showActions() {
    $('load-actions').classList.remove('hidden');
    $('load-light').classList.toggle('hidden', level === 'leicht');
  }
  function fail(msg, detail) {
    if (finished) { console.error(msg, detail || ''); return; }
    if (failed) return;
    failed = true;
    $('loading').classList.add('error');
    $('load-text').textContent = msg;
    $('load-detail').textContent = detail ? String(detail).slice(0, 300) : '';
    showActions();
    mark('fehler');
  }
  // Startzustand merken: „aufbau“ ohne „fertig“ beim nächsten Start heißt, die Seite ist dabei abgestürzt
  function mark(stage) {
    if (stage === 'fertig') store.del(BOOTKEY);
    else store.set(BOOTKEY, JSON.stringify({ stage, level, t: Date.now() }));
  }

  window.Boot = {
    level,
    // f: Anteil 0…1 des Weltaufbaus (nach dem Laden der Skripte)
    progress(text, f) { building = true; if (!failed) setText(text, SCRIPT_SHARE + (1 - SCRIPT_SHARE) * f); },
    fail,
    done() {
      finished = true; clearInterval(watch); mark('fertig');
      // Auf dem Startbildschirm die Grafikstufe zeigen und wechseln lassen
      const el = $('grafik-line');
      if (!el) return;
      el.textContent = `Grafik: ${level} · `;
      for (const lv of LEVELS) if (lv !== level) {
        const b = document.createElement('button'); b.textContent = lv; b.onclick = () => reloadWith(lv); el.appendChild(b);
      }
      // Bewegungsunschärfe an/aus (seit v3.18.0; im Spiel auch Taste B)
      const bl = document.createElement('button');
      const blurOn = () => { try { return localStorage.getItem('gta-coburg-blur') !== '0'; } catch (e) { return true; } };
      const label = () => { bl.textContent = 'Bewegungsunschärfe: ' + (blurOn() ? 'an' : 'aus'); };
      bl.onclick = () => {
        const on = !blurOn();
        if (window.game && window.game.post) window.game.post.toggleBlur(on);
        else try { localStorage.setItem('gta-coburg-blur', on ? '1' : '0'); } catch (e) { /* ohne Speicher */ }
        label();
      };
      label(); el.append(' · ', bl);
      el.classList.remove('hidden');
    },
    get finished() { return finished; },
  };

  // ---------- Knöpfe ----------
  const reloadWith = lv => {
    const u = new URL(location.href);
    u.searchParams.delete('grafik');
    if (lv) store.set(QKEY, lv);
    store.del(BOOTKEY);
    location.replace(u.toString());
  };
  $('load-retry').onclick = () => reloadWith(null);
  $('load-light').onclick = () => reloadWith(LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + 1)]);
  $('load-detail').textContent = note();

  // ---------- Zeitlimit: hängt das Laden, Hinweis mit Knöpfen zeigen (Laden läuft weiter) ----------
  const STALL_WARN = 45000, STALL_FAIL = 150000;
  const watch = setInterval(() => {
    if (finished || failed) return;
    const idle = Date.now() - lastChange;
    if (idle > STALL_FAIL) fail('Das Laden hängt.', `Seit ${Math.round(idle / 1000)} s kein Fortschritt bei „${$('load-text').textContent}“. Bitte neu laden oder die leichte Grafik wählen.`);
    else if (idle > STALL_WARN && !warned) {
      warned = true;
      $('load-detail').textContent = 'Das dauert ungewöhnlich lange (langsame Verbindung oder wenig Speicher). Es lädt weiter …';
      showActions();
    }
  }, 2000);

  // ---------- Fehler während des Ladens ----------
  addEventListener('error', e => {
    if (finished) return;
    const t = e.target;
    if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) return; // meldet der Skriptlader selbst
    fail('Beim Laden ist ein Fehler aufgetreten.', e.message || (e.error && e.error.message));
  }, true);
  addEventListener('unhandledrejection', e => {
    if (!finished) fail('Beim Laden ist ein Fehler aufgetreten.', e.reason && (e.reason.message || e.reason));
  });
  // Tab verlassen oder selbst neu geladen ist kein Absturz
  addEventListener('pagehide', () => { if (!finished && !failed) mark('verlassen'); });

  // ---------- Daten und Skripte laden ----------
  // Pflichtteile brechen bei Fehlern ab, optionale Daten fehlen dann nur (das Spiel hat für alle einen Ersatz)
  // three.js (seit v3.9.0, Grafik-Phase 5): aktuelle Version als ES-Modul, als window.THREE für die Spielskripte bereitgestellt
  // (WebGLRenderer wie bisher). Ersatz, falls kein CDN das Modul liefert: die alte Skriptfassung r160. Mit ?three=160 lässt
  // sich die alte Fassung zum Vergleich erzwingen.
  const THREE_VERSION = '0.186.1';
  const THREE_MODULES = [`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js`, `https://unpkg.com/three@${THREE_VERSION}/build/three.module.js`];
  const THREE_URLS = ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', 'https://unpkg.com/three@0.160.0/build/three.min.js'];
  const THREE_LEGACY = /[?&]three=160\b/.test(location.search);
  // PeerJS nur für „Online spielen“ ohne eigenen Server; fehlt es, geht der Rest trotzdem
  const PEER_URLS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  const DATA = [
    { src: 'data/coburg.js', need: true, what: 'Stadtplan' },
    { src: 'data/terrain-fine.js', what: 'Geländemodell' },
    { src: 'data/ortho/tiles.js', what: 'Luftbilder' },
    Q.lod2 && { src: 'data/lod2.js', what: '3D-Gebäude' },
    Q.lod2 && { src: 'data/facades.js', what: 'Fassaden' },
    Q.lod2 && { src: 'data/reality.js', what: 'Gebäudedatenbank' },
    { src: 'data/shops.js', what: 'Läden' },
    { src: 'data/region.js', what: 'Landkreis' },
    { src: 'data/region/ortho.js', what: 'Luftbilder Landkreis' },
    { src: 'data/region/ortho-ktx2.js', what: 'Luftbilder (KTX2)' },
    { src: 'data/region-rural.js', what: 'Feldwege und Hecken' },
    { src: 'data/baeume.js', what: 'Bäume' },
    { src: 'data/roadnodes.js', what: 'Zebrastreifen und Ampeln' },
    { src: 'data/busstops.js', what: 'Bushaltestellen' },
    Q.hd && { src: 'data/region/ortho-hd.js', what: 'scharfe Luftbilder' },
  ].filter(Boolean);
  const CODE = ['mp/protocol.js', 'js/mp-config.js'].concat(['settings', 'util', 'materials', 'post', 'atmosphere', 'water', 'landscape', 'ground', 'reality', 'facade-layout', 'treegen', 'treedata', 'world', 'urbanground', 'houses', 'archetypes', 'tile-worker', 'signals', 'region',
    'vehicle', 'parking', 'carlights', 'lightcarpet', 'traffic', 'player', 'ui', 'fx', 'pedestrians', 'people', 'worldmodels', 'market', 'landmarks', 'props', 'townlife', 'bus', 'heli', 'driver', 'navi', 'police', 'race', 'places', 'weapons', 'interiors',
    'property', 'venues', 'net-p2p', 'net', 'tsl-materials', 'tsl-facade', 'tsl-post', 'gfx-webgpu', 'mainmenu', 'story-dialogue', 'story-core', 'story-k1', 'story-k2', 'story-k3', 'story-k4', 'story-k5', 'story-k6', 'story-k7', 'jobs', 'tutorial'].concat(/[?&]bench\b/.test(location.search) ? ['bench'] : [], ['game', 'touch']).map(n => `js/${n}.js`));

  const TIMEOUT = 90000;  // ohne jeden Fortschritt; große Dateien bei langsamer Mobilverbindung
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = false; // parallel laden, in Reihenfolge ausführen
      const timer = setTimeout(() => rej(new Error('Zeitüberschreitung')), TIMEOUT);
      s.onload = () => { clearTimeout(timer); res(); };
      s.onerror = () => { clearTimeout(timer); rej(new Error('nicht erreichbar')); };
      document.body.appendChild(s);
    });
  }

  // Datendatei „window.NAME = {…};“ als Text holen und mit JSON.parse auspacken: braucht viel weniger Speicher als
  // ein Skript dieser Größe (Safari baut sonst für Millionen Zahlen einen Syntaxbaum und behält den Quelltext).
  // Zeitlimit ohne Fortschritt; bei Fehlern oder file:// als normales Skript nachladen.
  let bytes = 0;
  async function fetchData(src, onBytes) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => ctl && ctl.abort(), TIMEOUT); };
    arm();
    try {
      const r = await fetch(src, ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      let text = '';
      if (r.body && r.body.getReader && typeof TextDecoder !== 'undefined') {
        const rd = r.body.getReader(), dec = new TextDecoder();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          arm(); onBytes(value.length);
          text += dec.decode(value, { stream: true });
        }
        text += dec.decode();
      } else text = await r.text();
      const m = /window\.(\w+)\s*=\s*/.exec(text);
      if (!m) throw new Error('unerwarteter Inhalt');
      const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1;
      let obj;
      try { obj = JSON.parse(text.slice(m.index + m[0].length, end)); } catch (e) {
        const err = new Error('Daten beschädigt oder unvollständig (' + e.message + ')'); err.corrupt = true; throw err;
      }
      window[m[1]] = obj;
    } finally { clearTimeout(timer); }
  }
  const loadData = (src, onBytes) => /^https?:$/.test(location.protocol)
    ? fetchData(src, onBytes).catch(e => {
      if (e.corrupt) throw e; // als Skript wäre es genauso kaputt
      console.warn(src, 'per fetch fehlgeschlagen:', e.message, '– lade als Skript'); return loadScript(src);
    })
    : loadScript(src);

  // three.js als ES-Modul (dynamischer Import mit Zeitlimit); gibt true zurück, wenn window.THREE gesetzt ist
  async function loadThreeModule() {
    if (THREE_LEGACY) return false;
    for (const u of THREE_MODULES) {
      try {
        const mod = await Promise.race([import(u), new Promise((_, rej) => setTimeout(() => rej(new Error('Zeitüberschreitung')), TIMEOUT))]);
        if (mod && mod.WebGLRenderer) { window.THREE = mod; window.THREE_SRC = u; return true; }
      } catch (e) { console.warn(u, 'nicht geladen:', e.message); }
    }
    return false;
  }

  // erste erreichbare Adresse nehmen
  async function loadFirst(urls, check) {
    for (const u of urls) {
      try { await loadScript(u); if (check()) return true; } catch (e) { console.warn(u, 'nicht geladen:', e.message); }
    }
    return false;
  }

  async function start() {
    mark('laden');
    setText('Lade 3D-Grafik (three.js) …', 0.01);
    const ok = await loadThreeModule() || await loadFirst(THREE_URLS, () => !!window.THREE);
    if (ok) console.info('three.js r' + window.THREE.REVISION);
    if (!ok) return fail('three.js konnte nicht geladen werden.', 'Bitte Internetverbindung prüfen und neu laden.');
    mark('aufbau'); // ab hier wird viel Speicher gebraucht (Daten auspacken, Welt bauen)

    // Kartendaten gleichzeitig holen
    const total = DATA.length + CODE.length;
    let done = 0;
    const show = () => {
      if (failed || building) return;
      const mb = bytes > 3e5 ? ` · ${(bytes / 1e6).toFixed(1).replace('.', ',')} MB` : '';
      setText(`Lade Kartendaten … (${done}/${total})${mb}`, 0.02 + (SCRIPT_SHARE - 0.02) * done / total);
    };
    const settle = it => r => {
      done++; show();
      if (r === true) return;
      if (it.need) fail(`${it.what}: ${it.src} konnte nicht geladen werden.`, `${r.message}. Bitte Verbindung prüfen und neu laden.`);
      else console.warn(`${it.src} fehlt (${r.message}), Spiel läuft ohne`);
    };
    let shown = 0;
    const peer = loadFirst(PEER_URLS, () => typeof window.Peer === 'function').then(ok => { if (!ok) console.warn('PeerJS fehlt: Online nur mit eigenem Server'); });
    await Promise.all(DATA.map(it => loadData(it.src, n => { bytes += n; if (bytes - shown > 2e5) { shown = bytes; show(); } })
      .then(() => true, e => e).then(settle(it))).concat(peer));
    if (failed) return;
    // dann die Spielskripte (gleichzeitig geladen, in Reihenfolge ausgeführt; game.js beginnt sofort mit dem Aufbau).
    // Vor game.js die Automodelle (js/vehicle.js, seit v3.19.0): höchstens 25 s, sonst gebaute Formen
    const late = CODE.filter(s => /\/(game|touch)\.js$/.test(s)), early = CODE.filter(s => !late.includes(s));
    await Promise.all(early.map(src => loadScript(src).then(() => true, e => e).then(settle({ src, need: true, what: 'Spiel' }))));
    if (failed) return;
    // dazu die Menschen (js/people.js, seit 05.12.2026, nur Stufe „voll“), gleichzeitig mit den Autos
    // und die Weltobjekte (js/worldmodels.js, seit 05.12.2026, nur Stufe „voll“): Laternen, Bänke, Café-Möbel
    const cm = window.CarModels && window.CarModels.on(), pm = window.PeopleModels && window.PeopleModels.on();
    const wm = window.WorldModels && window.WorldModels.on();
    const mk = window.MarketKit && window.MarketKit.on();   // Marktplatz (js/market.js, seit v3.36.0)
    if (cm || pm || wm || mk) {
      setText(cm ? 'Lade Automodelle …' : 'Lade Figuren …', SCRIPT_SHARE);
      await Promise.race([Promise.all([
        cm ? window.CarModels.load().catch(e => console.warn('Automodelle nicht geladen:', e.message)) : null,
        pm ? window.PeopleModels.load().catch(e => console.warn('Figuren nicht geladen:', e.message)) : null,
        mk ? window.MarketKit.load().catch(e => console.warn('Marktplatz-Modelle nicht geladen:', e.message)) : null,
        wm ? window.WorldModels.load().catch(e => console.warn('Weltobjekte nicht geladen:', e.message)) : null]), new Promise(r => setTimeout(r, 25000))]);
    }
    await Promise.all(late.map(src => loadScript(src).then(() => true, e => e).then(settle({ src, need: true, what: 'Spiel' }))));
  }
  start();
})();
