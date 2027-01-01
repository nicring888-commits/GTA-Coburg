// Hauptprogramm von GTA Coburg: Szene, Licht, Eingabe, Kamera, Spielzustand (Geld, Fahndung, Leben),
// Polizei, Rennen, Explosionen und die Hauptschleife.
'use strict';

(function () {
  const $ = id => document.getElementById(id);
  // Lader aus js/boot.js (Fortschritt, Fehlermeldung); ohne ihn nur den Ladetext setzen
  const boot = window.Boot || { progress: (t, f) => { $('load-text').textContent = t; $('load-bar').style.width = Math.round(f * 100) + '%'; },
    fail: (t, d) => { $('load-text').textContent = t + (d ? ' ' + d : ''); }, done() {} };
  const Q = window.QUALITY || { antialias: true, shadow: 0, ensure: 1400 };
  if (!window.THREE) { boot.fail('three.js konnte nicht geladen werden.', 'Bitte Internetverbindung prüfen.'); return; }
  if (!window.COBURG) { boot.fail('Kartendaten fehlen (data/coburg.js).', 'Bitte tools/convert.js ausführen.'); return; }

  // ---------- Renderer und Szene ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: Q.antialias !== false, powerPreference: Q.phone ? 'default' : 'high-performance' });
  } catch (e) {
    boot.fail('3D-Grafik (WebGL) ist auf diesem Gerät nicht verfügbar.',
      'Auf dem iPhone: Blockierungsmodus für diese Seite ausschalten (Safari: aA → Website-Einstellungen) oder andere Tabs schließen und neu laden.');
    return;
  }
  renderer.shadowMap.enabled = true;
  // weiche Schatten: three.js ab r180 kennt PCFSoftShadowMap nicht mehr, dort filtert PCF über shadow.radius
  const softPCF = +THREE.REVISION < 180;
  renderer.shadowMap.type = softPCF ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  // Nachbearbeitung (js/post.js): HDR mit MSAA, Umgebungsverdeckung, Luftperspektive, Bloom, filmische Tonwertkurve
  // und Farbkorrektur; setzt Auflösung und Tonwertkurve je Qualitätsstufe (Taste O)
  const post = new PostFX(renderer);
  $('app').appendChild(renderer.domElement);
  // Grafikspeicher voll (häufig auf dem iPhone): verständlich melden statt schwarzes Bild
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    const msg = 'Die 3D-Grafik wurde vom Gerät beendet (zu wenig Grafikspeicher).';
    if (!boot.finished) { boot.fail(msg, 'Bitte die leichte Grafik laden.'); return; }
    $('loading').classList.remove('hidden'); $('loading').classList.add('error');
    $('load-text').textContent = msg; $('load-detail').textContent = 'Neu laden oder die leichte Grafik wählen.';
    $('load-actions').classList.remove('hidden');
  });

  const scene = new THREE.Scene();
  const BASE_FOV = 65;
  const camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.3, typeof REGION !== 'undefined' && REGION.far > 0 ? 6500 : 4000);
  scene.fog = new THREE.Fog('#c8dbec', 300, 2800);

  const hemi = new THREE.HemisphereLight('#cfe2ff', '#6f6a55', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 3);
  // Sonne aus Südsüdost wie zur Aufnahmezeit der Luftbilder, damit 3D-Schatten und Fotoschatten zusammenpassen
  const SUN_DIR = new THREE.Vector3(0.15, 1.3, 0.95).normalize();
  sun.castShadow = true;
  // große Schattenkarte, wenn die Grafikkarte sie kann (schärfere Schatten bei gleicher Reichweite)
  const MAX_SHADOW = Math.min(renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048, Q.shadow || Infinity);
  let SC = 110;
  sun.shadow.bias = -0.0005;
  if (!softPCF) sun.shadow.radius = 2;
  const setShadow = q => {
    const px = Math.min(q.shadow, MAX_SHADOW);
    if (sun.shadow.mapSize.x !== px) {
      sun.shadow.mapSize.set(px, px);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    // Smartphones: kleinere Schattenkarte (Q.shadow) über kürzere Reichweite
    SC = px > 2048 ? 135 : px < 2048 ? 85 : 110;
    Object.assign(sun.shadow.camera, { left: -SC, right: SC, top: SC, bottom: -SC, near: 1, far: 700 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = px > 2048 ? 0.4 : px < 2048 ? 0.8 : 0.6;
  };
  scene.add(sun, sun.target);
  post.sunLight = sun;   // Schattenkarte für den räumlichen Dunst (js/post.js)
  // Gestaffelte Schatten (seit v3.15.0, Grafik-Phase 10a): ein zweites Richtungslicht ohne eigene Helligkeit liefert eine
  // grobe Schattenkarte bis ≈ 700 m vor der Kamera; der Lichtbaustein von three.js nimmt für die Sonne innen die scharfe
  // Karte, am Rand und außerhalb die grobe (weich überblendet). Die grobe Karte wird nur alle 0,8 s neu gezeichnet.
  const CSM = { far: 720, size: 2048, every: 0.8, t: 0, on: false, patched: false };
  CSM.patched = (() => {
    const key = 'lights_fragment_begin', src = THREE.ShaderChunk[key];
    const re = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \], ([^;]*?), vDirectionalShadowCoord\[ i \] \) : 1\.0;/;
    const m = src.match(re);
    if (!m) return false;
    const args = m[1], far = args.replace(/directionalLightShadow\./g, 'directionalLightShadows[ 1 ].');
    THREE.ShaderChunk[key] = src.replace(re, `
      #if NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 0
        vec3 csmP = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
        float csmW = smoothstep( 0.5, 0.43, max( abs( csmP.x - 0.5 ), abs( csmP.y - 0.5 ) ) );
        float csmNear = csmW > 0.0 ? getShadow( directionalShadowMap[ 0 ], ${args}, vDirectionalShadowCoord[ 0 ] ) : 1.0;
        float csmFar = csmW < 1.0 ? getShadow( directionalShadowMap[ 1 ], ${far}, vDirectionalShadowCoord[ 1 ] ) : 1.0;
        directLight.color *= ( directLight.visible && receiveShadow ) ? mix( csmFar, csmNear, csmW ) : 1.0;
      #elif NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 1
        directLight.color = vec3( 0.0 ); // grobe Karte: nur Schatten, kein Licht
      #else
        ${m[0]}
      #endif`);
    return true;
  })();
  const sunFar = new THREE.DirectionalLight('#ffffff', 0);
  sunFar.shadow.autoUpdate = false;
  sunFar.shadow.bias = -0.0015; sunFar.shadow.normalBias = 1.6;
  if (!softPCF) sunFar.shadow.radius = 1;
  sunFar.shadow.mapSize.set(CSM.size, CSM.size);
  Object.assign(sunFar.shadow.camera, { left: -CSM.far, right: CSM.far, top: CSM.far, bottom: -CSM.far, near: 10, far: 4000 });
  sunFar.shadow.camera.updateProjectionMatrix();
  // nur auf den großen Stufen (Ultra, Hoch); sonst ist das Licht nicht in der Szene und alles bleibt wie bisher
  const setCSM = q => {
    // nicht mit der WebGPU-Probe: dort hat der Renderer eigene gestaffelte Schatten (js/gfx-webgpu.js, Phase 11f), und ein
    // Licht mit shadow.autoUpdate = false zerstört dort die Schattentextur
    const on = CSM.patched && q.shadow >= 4096 && MAX_SHADOW >= 4096 && !GfxProbe.wanted;
    if (on === CSM.on) return;
    CSM.on = on; sunFar.castShadow = on;
    if (on) { scene.add(sunFar, sunFar.target); sunFar.shadow.needsUpdate = true; } else scene.remove(sunFar, sunFar.target);
  };
  post.onChange = q => { setShadow(q); setCSM(q); };
  post.onChange(post.q);
  // Himmel, Wolken, Tageszeit, Wetter und Spiegelungen (js/atmosphere.js) steuern ab jetzt Sonne, Himmelslicht und
  // Nebel; SUN_DIR wird dabei mit dem Sonnenstand gedreht
  const atmo = new Atmosphere({ scene, renderer, sun, hemi, sunDir: SUN_DIR });
  atmo.post = post;

  // Scheinwerfer für das gefahrene Auto (nachts)
  const headlight = new THREE.SpotLight('#fff1d0', 0, 70, 0.55, 0.5, 1.2);
  headlight.castShadow = false;
  scene.add(headlight, headlight.target);
  // Scheinwerferkegel aller anderen Autos (js/carlights.js, seit v3.15.0)
  const carLights = new CarLights(scene);

  // ---------- Spielstand (bleibt im Browser gespeichert) ----------
  const SAVE_KEY = 'gta-coburg-v1';
  let save = null;
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { save = null; }
  if (!save || typeof save.money !== 'number') save = { money: 500, best: {} };
  save.best = save.best || {};
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ohne Speicher weiter */ } };

  // ---------- Welt laden ----------
  if (window.Reality) Reality.init();   // PROJECT COBURG REALITY: Gebäudedatenbank prüfen (vor dem Bau der Häuser)
  if (window.FacadeLayout) FacadeLayout.init(window.Reality);   // Fassadenplan je DB-Haus (Datentextur, aBldg)
  const world = new World(window.COBURG, scene, renderer);
  let ui, traffic, player, nav, navi, fx, police, races, places, spawn, peds, props, property, life, net, lobby, weapons;
  let buses = null;   // Stadtbusse und Haltestellen (js/bus.js, seit v3.20.0)
  let heli = null, heliPads = null;   // Helikopter (js/heli.js, seit v3.20.0): geflogener Hubschrauber, Landeplätze
  let carpet = null; // Lichterteppich und Lichtglocke (js/lightcarpet.js, seit v3.19.0)
  let ride = null;         // Mehrspieler: Auto eines anderen Spielers, in dem man mitfährt
  let lastBoom = null;     // letzte Explosion (scheucht Tauben auf)
  const parked = [];       // Autos ohne KI (auch das eigene)
  const wrecks = [];       // ausgebrannte oder brennende Autos
  let car = null;          // Auto, in dem der Spieler sitzt
  let mode = 'walk';
  let night = false;
  let camMode = 0;         // 0 Verfolger, 1 Motorhaube
  let over = null;         // Verhaftet/Erledigt-Sequenz
  let menu = null;         // Hauptmenü und Pausenmenü (js/mainmenu.js, seit v3.21.0)
  let story = null;        // Story-Modus „Zurück in der Heimat“ (js/story-*.js, seit v3.22.0)
  let jobs = null;         // Nebenjobs (js/jobs.js, seit v3.35.0)
  let tut = null;          // Tutorial bei neuem Spiel (js/tutorial.js, seit v3.34.0)
  let session = false;     // in dieser Seite schon gespielt (Menü zeigt „Fortsetzen“)
  let paused = false;      // Pausenmenü offen
  let halted = false;      // „Beenden“: keine Bilder mehr zeichnen
  const VERSION = '3.36.0';
  const AUTOPLAY_KEY = 'gta-coburg-autoplay';

  const progress = (text, f) => boot.progress(text, f);
  world.build(progress).then(() => {
    progress('Polizei und Rennstrecken …', 0.98);
    $('attr-ortho').classList.toggle('hidden', !world.ortho);
    $('attr-lod2').classList.toggle('hidden', !world.lod2);
    $('attr-bvv').classList.toggle('hidden', !world.ortho && !world.lod2);
    $('attr-th').classList.toggle('hidden', !(world.region && world.region.ortho && world.region.ortho.th));
    ui = new UI(world);
    ui.addLabels(scene);
    traffic = new Traffic(world, scene);
    player = new Player(scene);
    if (window.RealLook) RealLook.want(player, PEOPLE.cast.leon);   // echte Spielfigur (js/people.js, nur Stufe „voll“)
    player.onSplash = (x, y, z) => fx.splash(x, y, z, 1);   // Sprung ins Wasser
    player.setOutfit(save.outfit);
    nav = new RoadNav(world);
    navi = new Navi({ world, scene, nav, ui, audio, save, persist });
    ui.navi = navi;
    fx = new FX(scene);
    police = new Police({ world, scene, nav, traffic, fx, ui,
      others: () => nonPlayerCars().concat(races.cars()),
      onBusted: busted,
      onLost: c => { if (!wrecks.includes(c)) wrecks.push(c); },
      onEscaped: (stars, reward) => { ui.bigMessage('ENTKOMMEN', 2.5, '#7ee36f', `Die Polizei hat dich verloren · € ${reward}`); addMoney(reward); },
      armed: () => weapons && weapons.armed(),
      onShot: policeShot,
      onDown: o => { if (weapons && o.hp <= 0) weapons.drop('weapon', o.fig.x, o.fig.z, 'pistol', 12); },
    });
    races = new Races({ world, scene, nav, ui, audio, save, persist,
      addMoney: (n, why) => addMoney(n),
      adopt: c => { if (!wrecks.includes(c)) wrecks.push(c); },
    });
    places = new Places({ world, scene, ui, nav });
    property = new Property({ world, scene, ui, save, persist, audio, addMoney, parkCarNear, parked, hemi, sun, cam,
      player: () => player, car: () => car, mode: () => mode, stars: () => police.stars, night: () => night,
      setIndoor, sleep, lockPointer,
    });
    progress('Fußgänger und Stadtleben …', 0.99);
    peds = new Pedestrians(world, scene);
    traffic.peds = peds;
    // Hupen im Verkehr: leiser mit der Entfernung
    traffic.onHorn = (c, dur) => {
      const p = mode === 'drive' ? car : player, d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > 90 || !started || paused || property.inside) return;
      const k = 0.05 * (1 - d / 90), f = 0.92 + (c.flashSeed || 0.5) * 0.1;
      audio.beep(392 * f, dur, 0, 'square', k); audio.beep(494 * f, dur, 0, 'square', k);
    };
    // Waffen (js/weapons.js): Waffenläden, Schüsse, Granaten, Pickups
    weapons = new Weapons({ world, scene, fx, ui, audio, peds, police, property, camera, cam, save, persist, addMoney, keys, pressed,
      player: () => player, car: () => car, ride: () => ride, mode: () => mode, cars: allCars, blast });
    props = new CityProps(world, scene, peds, fx, ui);
    props.build();
    life = new TownLife(world, scene, peds, props, ui);
    if (typeof BusSystem !== 'undefined' && !/[?&]bus=0/.test(location.search)) buses = new BusSystem({ world, scene, traffic, peds });
    spawn = bahnhofSpawn();
    if (typeof HeliPads !== 'undefined' && !/[?&]heli=0/.test(location.search)) heliPads = new HeliPads({ world, scene, spawn });
    if (world.region) {
      // Laternen, Ladenschilder und Lokale in den Orten nutzen dieselben Bausteine wie die Innenstadt
      world.region.props = props; world.region.property = property;
      // geparkte Autos in der Innenstadt (js/parking.js, seit v3.19.0; nur Stufe „voll“)
      if (typeof ParkKit !== 'undefined' && Q.level === 'voll' && !/[?&]corepark=0\b/.test(location.search)) ParkKit.buildCore(world.region);
      if (typeof LightCarpet !== 'undefined') { carpet = new LightCarpet(world.region, scene, atmo.skyMat); window.CARPET_DEBUG = carpet; }
      progress('Landkreis um den Bahnhof aufbauen …', 0.995);
      world.region.ensure(spawn.x, spawn.z, Q.ensure);
      // Übersichtskarte des Landkreises nebenbei malen
      setTimeout(() => world.region.paintMap((canvas, scale) => { world.regionMap = { canvas, scale }; }), 1500);
    }
    respawn(true);
    // Mehrspieler (js/net.js): Schnittstelle zum Spiel
    net = new NetClient({ scene, ui, atmo, audio, camera, parked, lockPointer,
      car: () => car, stars: () => police.stars,
      pos: () => (mode === 'drive' ? { x: car.x, y: car.y, z: car.z } : { x: player.x, y: player.y, z: player.z }),
      look: () => ({ shirt: (save.outfit || {}).shirt, pants: (save.outfit || {}).pants }),
      enterCar, startRide, endRide, remoteBoom, correct,
      forceExit: () => { if (car) { ui.toast('Jemand anderes sitzt schon am Steuer', 2); exitCar(); } },
    });
    // Online-Modus (Fenster im Hauptmenü): nach dem Beitreten in die Welt bzw. zurück in die laufende Sitzung
    lobby = new NetLobby(net, w => {
      const hello = () => {
        ui.bigMessage('ONLINE', 3, '#3aa0ff', `${w.room.name} · ${w.players.length + 1} Spieler · Code ${w.room.code}`);
        net.sys(`Willkommen, ${w.name}! T = Chat, Tab = Spielerliste und Einladungslink`);
      };
      if (session) { menu.hide(); resume(); hello(); } else { menu.busy = true; menu.audio.start(); menu.hide(); enterWorld({ how: 'online' }).then(hello).finally(() => { menu.busy = false; }); }
    });
    // Hauptmenü (js/mainmenu.js) mit Kamerafahrt durch die Welt
    menu = new MainMenu(menuApi);
    // Story-Modus (js/story-core.js): läuft im normalen Spiel (Neues Spiel, Weiterspielen, Spiel laden), nie online
    if (typeof Story !== 'undefined' && !/[?&]story=0\b/.test(location.search)) story = new Story({
      scene, world, ui, nav, audio, save, persist, addMoney, parkCarNear, parked, cam, places, property, props, atmo, spawn, camera, keys,
      get net() { return net; }, get police() { return police; }, get fx() { return fx; },
      player: () => player, car: () => car, mode: () => mode, stars: () => police.stars,
      enterCar, exitCar, lockPointer, landmarks: () => ui.landmarks, trafficCars: () => traffic.cars,
      over: () => !!over, busy: () => !!(races.active || property.inside || ride || property.menuOpen),
      menuOpen: () => !!(menu && menu.open) || paused, playing: () => started,
    });
    if (typeof Jobs !== 'undefined' && !/[?&]jobs=0\b/.test(location.search)) jobs = new Jobs({
      world, scene, nav, navi, ui, audio, save, persist, addMoney, parked, places, exitCar,
      player: () => player, car: () => car, mode: () => mode, stars: () => police.stars,
      stall: () => props.grill || null,
      blocked: () => !!(over || races.active || property.inside || ride || net.online || (story && (story.run || story.lockInput))),
    });
    if (typeof Tutorial !== 'undefined') tut = new Tutorial({
      save, persist, cam, keys, audio, player: () => player, car: () => car, mode: () => mode, stars: () => police.stars, story: () => story,
      cars: () => parked.concat(traffic.cars), toast: (t, s) => ui.toast(t, s),
      busy: () => !!(over || races.active || property.inside || ride || property.menuOpen),
    });
    progress('Fertig', 1);
    boot.done();
    renderer.compile(scene, camera);
    player.visible = false;
    requestAnimationFrame(loop);
    // Spielstand geladen / neues Spiel (Seite neu geladen): Ladebildschirm bleibt, gleich in die Welt
    let auto = null;
    try { auto = sessionStorage.getItem(AUTOPLAY_KEY); sessionStorage.removeItem(AUTOPLAY_KEY); } catch (e) { /* ohne Speicher */ }
    if (auto === 'new' || auto === 'continue') enterWorld({ how: auto, keepLoader: true });
    else {
      // Menü erst zeigen, wenn die erste Szene steht (Kacheln gebaut), dann den Ladebildschirm ausblenden
      menuSky(true);
      menu.show('main');
      if (window.LoadScreen) LoadScreen.hide(null, 1400); else $('loading').classList.add('hidden');
      if (lobby.invite) setTimeout(() => menu.openPanel('online'), 900);
    }
  }).catch(err => {
    console.error(err);
    boot.fail('Fehler beim Aufbau der Welt.', err && err.message);
  });

  const drivable = s => s.k === 'road' && !/motorway|trunk/.test(s.h || '');

  // Auto am Straßenrand neben einem Punkt abstellen
  function parkCarNear(x, z, color, kind) {
    const r = world.nearestRoad(x, z, 250, s => drivable(s) && s.h !== 'service' && s.w >= 6)
      || world.nearestRoad(x, z, 250, drivable);
    if (!r) return null;
    const s = r.seg;
    let dx = s.bx - s.ax, dz = s.bz - s.az;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    // am rechten Rand parken, aber nicht in einer Hauswand
    let off = U.clamp(s.w / 2 - 1.2, 0, 2.5);
    const free = o => [-1.6, 0, 1.6].every(t => !world.collideCircle(r.x - dz * o + dx * t, r.z + dx * o + dz * t, 1, {}).hit);
    while (off > 0 && !free(off)) off -= 0.5;
    off = Math.max(0, off);
    const px = r.x - dz * off, pz = r.z + dx * off;
    // in die Richtung mit mehr freier Strecke schauen
    const room = sgn => { let d = 0; for (let t = 3; t <= 30; t += 3) { if (world.collideCircle(px + dx * t * sgn, pz + dz * t * sgn, 1, {}).hit) break; d = t; } return d; };
    const flip = room(-1) > room(1);
    const c = new Vehicle(scene, color, kind);
    c.place(px, pz, Math.atan2(dx, dz) + (flip ? Math.PI : 0), world);
    parked.push(c);
    return c;
  }

  // Spawnpunkt: Vorplatz des Coburger Bahnhofs, Blick zur Straße
  function bahnhofSpawn() {
    const st = ui.landmarks.find(l => l.name === 'Bahnhof') || { x: 0, z: 0 };
    const r = world.nearestRoad(st.x, st.z, 200, drivable) || { x: st.x, z: st.z };
    let dx = st.x - r.x, dz = st.z - r.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let p = { x: r.x, z: r.z };
    for (let t = 10; t >= 3; t -= 1) {
      const x = r.x + dx * t, z = r.z + dz * t;
      if (!world.insideBuilding(x, z, 0.8) && !world.collideCircle(x, z, 0.8, {}).hit) { p = { x, z }; break; }
    }
    return { x: p.x, z: p.z, heading: Math.atan2(-dx, -dz), roadX: r.x, roadZ: r.z };
  }

  // Neustart am Bahnhof (Spielbeginn, nach Festnahme oder Krankenhaus)
  function respawn(first) {
    if (races.active) races.stop();
    police.reset();
    if (ride) { ride = null; net.endedRide(); }
    if (car) { car.isPlayer = false; car = null; net.exited(); }
    mode = 'walk';
    player.health = 100;
    player.visible = true;
    player.place(spawn.x, spawn.z, world);
    player.heading = spawn.heading;
    cam.yaw = spawn.heading; cam.pitch = 0.3; cam.init = false;
    // ein Auto steht bereit
    if (!parked.some(c => !c.wrecked && Math.hypot(c.x - spawn.x, c.z - spawn.z) < 40)) parkCarNear(spawn.roadX, spawn.roadZ, '#c0392b');
    over = null;
    $('fade').classList.add('hidden');
    if (!first) { ui.toast('Zurück am Bahnhof', 2); net.teleported(); }
  }

  // ---------- Eingabe ----------
  const keys = {};
  const pressed = {};
  let started = false;
  // Tastenbelegung (Einstellungen → Steuerung): eigene Tasten werden in die Standardcodes übersetzt, die das Spiel abfragt
  const keyCode = code => (typeof Settings !== 'undefined' ? Settings.mapKey(code) : code);
  addEventListener('keydown', e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; // Namen, Lobby-Code, Chat tippen
    if (menu && menu.open) return;   // Menü bedient sich selbst (Pfeile, Enter, Esc)
    if (e.code === 'F1' || e.code === 'Tab') e.preventDefault();
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    const code = keyCode(e.code);
    if (!code) return;
    if (!keys[code]) pressed[code] = true;
    keys[code] = true;
  });
  addEventListener('keyup', e => { const code = keyCode(e.code); if (code) keys[code] = false; keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  const cam = { yaw: 0, pitch: 0.28, dist: 6.5, lastMouse: -10, x: 0, y: 0, z: 0, init: false };
  const canvas = renderer.domElement;
  let dragging = false;
  const lockPointer = () => {
    try { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ohne Mausfang weiter */ }
  };
  // Maustasten als keys.Mouse0 (schießen) und keys.Mouse2 (zielen); der erste Klick fängt nur die Maus ein
  let touchT = -1e9; // nach einem Fingertipp kommt ein nachgemachter Mausklick: der soll nicht schießen
  addEventListener('touchstart', () => { touchT = performance.now(); }, { passive: true });
  canvas.addEventListener('mousedown', e => {
    if (!started || performance.now() - touchT < 1000) return;
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) lockPointer();
    else { const k = 'Mouse' + e.button; if (!keys[k]) pressed[k] = true; keys[k] = true; }
    dragging = true;
  });
  addEventListener('mouseup', e => { dragging = false; keys['Mouse' + e.button] = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => {
    if (!started || ui.mapOpen || property.menuOpen) return;
    if (document.pointerLockElement === canvas || dragging) {
      const aim = weapons && weapons.aiming;
      const C = typeof Settings !== 'undefined' ? Settings.get('controls') : { sens: 1, invertY: false };
      cam.yaw -= e.movementX * (aim ? 0.0022 : 0.0032) * C.sens;
      cam.pitch = U.clamp(cam.pitch + e.movementY * (aim ? 0.0018 : 0.0025) * C.sens * (C.invertY ? -1 : 1), aim ? -0.9 : -0.35, 1.25);
      cam.lastMouse = performance.now() / 1000;
    }
  });
  canvas.addEventListener('wheel', e => {
    cam.dist = U.clamp(cam.dist * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 2.2, 40);
  }, { passive: true });

  // ---------- Hauptmenü, Ladebildschirm, Pause (seit v3.21.0) ----------
  // Spiel läuft: HUD an, Eingabe an, Ton an
  let introT = 0, introDist = 6.5;
  function begin() {
    $('hud').classList.remove('hidden');
    started = true; session = true; paused = false;
    audio.init();
    applyVolume();
    applyHints();
    lockPointer();
  }
  // Uhrzeit und Wetter des Spiels merken, solange das Menü eigene Szenen zeigt
  let worldSky = null;
  function menuSky(on) {
    if (on && !worldSky) worldSky = { clock: atmo.clock, kind: atmo.kind, auto: atmo.auto };
    if (on) atmo.auto = false;
    if (!on && worldSky) { atmo.clock = worldSky.clock; atmo.setWeather(worldSky.kind, true); atmo.auto = worldSky.auto; worldSky = null; post.eye.reset = true; }
  }
  const nextFrame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 120); });
  // Kacheln um einen Punkt in Zeitscheiben bauen; meldet den echten Anteil fertiger Kacheln und Bäume
  async function prepareArea(x, z, onProgress, maxMs = 15000) {
    const R = world.region;
    if (!R) return;
    const rad = Math.min(Q.ensure || 1400, 1100);
    const [pi, pj] = R.tileOf(x, z), list = [];
    for (let tj = pj - 3; tj <= pj + 3; tj++) for (let ti = pi - 3; ti <= pi + 3; ti++) {
      const st = R.stateOf(ti, tj), d = R.rectDist(ti, tj, x, z);
      if (st && d < rad) list.push({ key: tileKey(ti, tj), trees: st === 2 && d < REGION.trees });
    }
    const total = list.length + list.filter(t => t.trees).length || 1;
    const t0 = performance.now();
    for (;;) {
      R.update(x, z);
      let n = 0;
      for (const t of list) { const T = R.loaded.get(t.key); if (T && T.ready) n++; if (t.trees && R.treesOn.has(t.key) && !(R.job && R.job.kind === 'trees' && R.job.t.key === t.key)) n++; }
      onProgress(n / total);
      if (n >= total) break;
      if (performance.now() - t0 > maxMs) { R.ensure(x, z, rad); onProgress(1); break; }
      await nextFrame();
    }
  }
  // Aus dem Menü in die Welt: Ladebildschirm mit echtem Fortschritt, dann weicher Übergang zur Spielkamera
  async function enterWorld(o) {
    const L = window.LoadScreen;
    const title = o.how === 'online' ? 'Online-Sitzung' : o.how === 'new' ? 'Neues Spiel' : 'Weiterspielen';
    if (L) { if (!L.visible || !o.keepLoader) L.show(title); else $('ls-title').textContent = title; L.set('Spielwelt vorbereiten …', null); }
    if (menu.director.active) menu.director.stop();
    await nextFrame();
    menuSky(false);
    respawn(true);
    // Weiterspielen: an der zuletzt gemerkten Stelle (draußen, ohne Fahndung), sonst am Bahnhof
    const P = save.pos;
    if (o.how === 'continue' && P && Settings.get('general', 'autosave') && isFinite(P.x) && isFinite(P.z) && (world.inCoreRect(P.x, P.z) || (world.region && world.region.stateOf(...world.region.tileOf(P.x, P.z))))) {
      if (world.region) world.region.ensure(P.x, P.z, 400);
      let x = P.x, z = P.z;
      if (world.insideBuilding(x, z, 0.6)) { const r = world.nearestRoad(x, z, 300); if (r) { x = r.x; z = r.z; } }
      player.place(x, z, world); player.heading = P.h || 0; cam.yaw = player.heading;
    }
    if (o.how === 'new') { delete save.pos; persist(); }
    await prepareArea(player.x, player.z, f => L && L.set(f < 1 ? 'Coburg wird aufgebaut …' : 'Fast fertig …', 0.05 + f * 0.85));
    if (L) L.set('Grafik vorbereiten …', 0.93);
    await nextFrame();
    renderer.compile(scene, camera);
    // Fußgänger und Verkehr kurz anlaufen lassen, damit die Stadt beim Aufblenden schon lebt
    started = true;
    for (let i = 0; i < 20; i++) { step(1 / 30); for (const k in pressed) delete pressed[k]; }
    started = false;
    if (L) L.set('Bereit', 1);
    cam.init = false; introDist = cam.dist; cam.dist = 26; cam.pitch = 0.78; introT = 3.2;
    await nextFrame();
    begin();
    if (story) story.start(o.how);
    if (tut) { if (o.how === 'online') tut.stop(); else tut.start(o.how); }
    if (L) await new Promise(r => L.hide(r, 1300));
    if (o.how === 'new' && !story) ui.bigMessage('GTA COBURG', 2.8, '#e9b949', 'Willkommen am Bahnhof. Schnapp dir ein Auto!');
    else if (o.how === 'continue') ui.bigMessage('GTA COBURG', 2.2, '#e9b949', `Willkommen zurück · € ${Math.round(save.money).toLocaleString('de-DE')}`);
  }
  function resume() {
    paused = false;
    begin();
  }
  function openPause() {
    if (!menu) return;
    paused = true; started = false;
    for (const k in keys) keys[k] = false;
    if (car) audio.engine(false, 0, 0);
    audio.horn(false);
    applyVolume();
    document.exitPointerLock?.();
    $('hud').classList.add('hidden');
    $('help').classList.add('hidden');
    menu.show('pause');
  }
  // Pausenmenü → Hauptmenü: speichern, Online-Lobby verlassen, Kamera-Regie wieder an
  function toMenu() {
    if (story) story.suspend();
    if (tut) tut.stop();
    persist();
    if (net.online) net.leave();
    if (ui.mapOpen) ui.closeMap();
    if (property.menuOpen) property.closeMenu();
    if (property.inside) property.exit();
    if (mode === 'fly') exitHeli();
    if (races.active) races.stop();
    paused = false; started = false; session = false;
    audio.engine(false, 0, 0); audio.siren(0); audio.crowd(0); audio.horn(false);
    applyVolume();
    $('hud').classList.add('hidden');
    player.visible = false;
    menuSky(true);
  }
  // Lautstärke aus den Einstellungen; im Menü und im Hintergrund stumm
  function applyVolume() {
    if (!audio.ctx) return;
    const A = typeof Settings !== 'undefined' ? Settings.get('audio') : { master: 1, sfx: 1, ambient: 1 };
    const mute = !started || halted || (A.muteHidden && document.hidden);
    const t = audio.ctx.currentTime;
    audio.master.gain.setTargetAtTime(mute ? 0 : 0.5 * A.master * A.sfx, t, 0.12);
    if (audio.amb) audio.amb.gain.setTargetAtTime(mute ? 0 : 0.5 * A.master * A.ambient, t, 0.12);
  }
  const applyHints = () => $('help-hint').classList.toggle('hidden', typeof Settings !== 'undefined' && !Settings.get('general', 'hints'));
  document.addEventListener('visibilitychange', applyVolume);
  if (typeof Settings !== 'undefined') Settings.onChange(() => { applyVolume(); applyHints(); });
  // Schnittstelle für das Menü (js/mainmenu.js)
  const menuApi = {
    version: VERSION, world, atmo, post, renderer, camera,
    get net() { return net; }, get lobby() { return lobby; },
    landmarks: () => ui.landmarks,
    session: () => session,
    persist: () => persist(),
    prepare: (x, z) => { if (world.region) world.region.ensure(x, z, 650); },
    enterWorld, resume, toMenu,
    whereText: () => { const s = $('loc-street').textContent, m = $('loc-mode').textContent; return /·/.test(m) ? s + ', ' + m.split('·')[0].trim() : s; },
    reloadInto(how) { try { sessionStorage.setItem(AUTOPLAY_KEY, how); } catch (e) { /* ohne Speicher */ } location.reload(); },
    reloadGraphics(lv) {
      persist();
      try { localStorage.setItem('gta-coburg-grafik', lv); localStorage.removeItem('gta-coburg-start'); if (session) sessionStorage.setItem(AUTOPLAY_KEY, 'continue'); } catch (e) { /* ohne Speicher */ }
      const u = new URL(location.href); u.searchParams.delete('grafik'); location.replace(u.toString());
    },
    stopRendering() { halted = true; applyVolume(); },
    resumeRendering() { halted = false; last = performance.now(); },
  };
  $('help-close').onclick = () => { $('help').classList.add('hidden'); };

  // ---------- Wasser (seit v3.30.0): Gischt, wenn ein Auto durch einen Fluss oder See fährt ----------
  function waterSpray(c, dt) {
    if (!(c.waterDepth > 0.1)) return;
    const sp = Math.hypot(c.vx, c.vz), wl = c.y + c.waterDepth;
    if (sp < 1.5 || Math.random() > dt * (4 + sp)) return;
    const fx0 = Math.sin(c.heading), fz0 = Math.cos(c.heading), sd = Math.random() < 0.5 ? 1 : -1;
    fx.splash(c.x + fx0 * 2 + fz0 * 0.9 * sd, wl, c.z + fz0 * 2 - fx0 * 0.9 * sd, Math.min(1, sp / 12) * Math.min(1, c.waterDepth / 0.6), c.vx, c.vz);
  }

  // ---------- Reifen: Bremsspuren, Qualm, Quietschen, Drift-Anzeige ----------
  let driftT = 0, driftM = 0;
  function tireMarks(c, input, dt) {
    const sp = Math.hypot(c.vx, c.vz), slip = Math.abs(c.slip || 0);
    const braking = input.throttle < 0 && c.speed > 14;
    const level = c.wrecked ? 0 : U.clamp(Math.max((slip - 0.14) * 2.5, input.handbrake && sp > 4 ? 0.7 : 0, braking ? 0.45 : 0), 0, 1) * Math.min(1, sp / 8);
    audio.squeal(level * 0.6);
    const fx0 = Math.sin(c.heading), fz0 = Math.cos(c.heading), rx = -fz0, rz = fx0;
    for (const w of [0, 1]) {
      if (level < 0.25) { fx.skid(w, null); continue; }
      const sd = w ? 1 : -1, x = c.x + rx * WHEEL_X * sd - fx0 * WHEEL_Z, z = c.z + rz * WHEEL_X * sd - fz0 * WHEEL_Z;
      fx.skid(w, x, c.y + 0.13, z);   // knapp über Fahrbahn und Markierungen
      if (Math.random() < level * dt * 14) fx.smoke(x, c.y + 0.3, z, 0.05);
    }
    // Drift: Zeit und Strecke mitzählen, bei langen Drifts kurz anzeigen
    if (slip > 0.3 && sp > 8 && !input.handbrake) { driftT += dt; driftM += sp * dt; }
    else if (slip < 0.15) {
      if (driftT > 1.4) ui.toast(`Drift! ${Math.round(driftM)} m · ${driftT.toFixed(1).replace('.', ',')} s`, 1.6);
      driftT = 0; driftM = 0;
    }
  }

  // ---------- Ton ----------
  const audio = {
    ctx: null,
    init() {
      if (this.ctx) return;
      try {
        const A = window.AudioContext || window.webkitAudioContext;
        this.ctx = new A();
        const c = this.ctx;
        this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
        // Motor: zwei Oszillatoren durch einen Tiefpass
        this.engGain = c.createGain(); this.engGain.gain.value = 0;
        this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 600;
        this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
        this.o2 = c.createOscillator(); this.o2.type = 'square';
        const g2 = c.createGain(); g2.gain.value = 0.35;
        this.o1.connect(this.filter); this.o2.connect(g2); g2.connect(this.filter);
        this.filter.connect(this.engGain); this.engGain.connect(this.master);
        this.o1.start(); this.o2.start();
        // Hupe
        this.hornGain = c.createGain(); this.hornGain.gain.value = 0; this.hornGain.connect(this.master);
        for (const f of [392, 494]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(this.hornGain); o.start(); }
        // Martinshorn (Tatü-tata, Quarte a′–d″)
        this.sirenGain = c.createGain(); this.sirenGain.gain.value = 0;
        const sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1800;
        this.sirenOsc = c.createOscillator(); this.sirenOsc.type = 'sawtooth'; this.sirenOsc.frequency.value = 440;
        // Umgebung (Martinshorn, Stimmengewirr) über eigenen Regler (Einstellungen → Audio → Umgebung)
        this.amb = c.createGain(); this.amb.gain.value = 0.5; this.amb.connect(c.destination);
        this.sirenOsc.connect(sf); sf.connect(this.sirenGain); this.sirenGain.connect(this.amb); this.sirenOsc.start();
        // Stimmengewirr in der Fußgängerzone: gefiltertes Rauschen in einer Schleife
        const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = b * (0.6 + 0.4 * Math.sin(i / c.sampleRate * 7.3) * Math.sin(i / c.sampleRate * 2.1)); }
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
        this.crowdGain = c.createGain(); this.crowdGain.gain.value = 0;
        src.connect(bp); bp.connect(this.crowdGain); this.crowdGain.connect(this.amb); src.start();
        // Reifenquietschen: Rauschen durch einen schmalen Bandpass
        const sq = c.createBuffer(1, c.sampleRate, c.sampleRate), sd = sq.getChannelData(0);
        for (let i = 0; i < sd.length; i++) sd[i] = Math.random() * 2 - 1;
        const ss = c.createBufferSource(); ss.buffer = sq; ss.loop = true;
        this.squealBp = c.createBiquadFilter(); this.squealBp.type = 'bandpass'; this.squealBp.frequency.value = 1700; this.squealBp.Q.value = 9;
        this.squealGain = c.createGain(); this.squealGain.gain.value = 0;
        ss.connect(this.squealBp); this.squealBp.connect(this.squealGain); this.squealGain.connect(this.master); ss.start();
      } catch (e) { this.ctx = null; }
    },
    engine(on, speed, throttle) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const gear = Math.min(4, Math.floor(Math.abs(speed) / 11));
      const rpm = 0.25 + (Math.abs(speed) - gear * 11) / 11 * 0.75;
      const f = 38 + rpm * 70 + gear * 6;
      this.o1.frequency.setTargetAtTime(f, t, 0.05);
      this.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      this.filter.frequency.setTargetAtTime(350 + Math.abs(throttle) * 900 + rpm * 400, t, 0.08);
      this.engGain.gain.setTargetAtTime(on ? 0.11 + Math.abs(throttle) * 0.12 : 0, t, 0.1);
      if (!on) this.squeal(0);
    },
    squeal(v) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.squealGain.gain.setTargetAtTime(v * 0.5, t, 0.06);
      this.squealBp.frequency.setTargetAtTime(1500 + v * 500, t, 0.1);
    },
    horn(on) { if (this.ctx) this.hornGain.gain.setTargetAtTime(on ? 0.12 : 0, this.ctx.currentTime, 0.02); },
    siren(vol) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.sirenOsc.frequency.setValueAtTime(Math.floor(t / 0.62) % 2 ? 587 : 440, t);
      this.sirenGain.gain.setTargetAtTime(vol, t, 0.15);
    },
    noise(len, freq, gain) {
      if (!this.ctx) return;
      const c = this.ctx, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const src = c.createBufferSource(); src.buffer = buf;
      const g = c.createGain(); g.gain.value = gain;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
    },
    thump(strength) { if (strength >= 2) this.noise(0.25, 700, Math.min(1, strength / 15) * 0.8); },
    boom(dist) { this.noise(1.6, 380, U.clamp(1.4 - dist / 200, 0.1, 1.4)); },
    beep(freq, dur, when = 0, type = 'square', vol = 0.12) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    },
    cash() { this.beep(1320, 0.12, 0, 'triangle', 0.2); this.beep(1760, 0.25, 0.09, 'triangle', 0.2); },
    fanfare(win) {
      const notes = win ? [523, 659, 784, 1047] : [523, 494, 440];
      notes.forEach((f, i) => this.beep(f, i === notes.length - 1 ? 0.5 : 0.16, i * 0.15, 'square', 0.1));
    },
    crowd(level) { if (this.ctx) this.crowdGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.5); },
    sting() { [392, 370, 349, 262].forEach((f, i) => this.beep(f, 0.4, i * 0.22, 'sawtooth', 0.09)); },
  };

  // ---------- Geld ----------
  function addMoney(n) {
    save.money = Math.max(0, Math.round((save.money + n) * 100) / 100); // auf Cent genau (Essen, Einkäufe)
    persist();
    if (n > 0) audio.cash();
  }

  // ---------- Autos ----------
  // alle Autos außer dem, in dem der Spieler gerade fährt (Polizei und Rennen kümmern sich um ihre eigenen)
  // (Mehrspieler: dazu die sichtbaren Autos der anderen Spieler, net.remoteCars)
  function nonPlayerCars() {
    const list = traffic.cars.concat(parked, wrecks, net.remoteCars);
    return mode === 'drive' ? list.filter(c => c !== car) : list;
  }
  function allCars() { return traffic.cars.concat(parked, wrecks, police.cars(), races.cars(), net.remoteCars, story ? story.driven : []); }

  // Autos, in die der Spieler einsteigen kann
  function enterable() {
    const list = traffic.cars.filter(c => !c.burning).concat(parked.filter(c => !c.wrecked && !c.burning));
    for (const u of police.units) if ((u.officer || u.mode === 'block') && !u.car.burning) list.push(u.car);
    for (const c of net.remoteCars) if (!c.burning && net.canEnter(c)) list.push(c);
    return list;
  }

  // geparktes Auto auf einem Parkplatz (js/parking.js) in Reichweite; take: als echtes Auto aufstellen und zurückgeben
  function lotCar(x, z, take) {
    if (!world.region || typeof ParkKit === 'undefined') return null;
    const L = ParkKit.nearest(world.region, x, z, 3.2);
    if (!L || !take) return L;
    ParkKit.hide(L);
    const v = new Vehicle(scene, L.color, L.kind);
    v.place(L.x, L.z, L.h, world);
    v.lotTheft = true;
    parked.push(v);
    return v;
  }

  function nearestCar(x, z, maxD) {
    let best = null, bd = maxD;
    for (const c of enterable()) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function enterCar(c) {
    const unit = police.units.find(u => u.car === c);
    if (unit) {
      police.takeCar(c); parked.push(c);
      police.crime(1, 'Streifenwagen geklaut!', 2);
    } else if (c.lotTheft) {
      c.lotTheft = false;
      if (police.witness(c.x, c.z, 120) || Math.random() < 0.3) police.crime(0, 'Autodiebstahl! Jemand hat die Polizei gerufen', 1);
      else ui.toast(`${c.spec.name} geklaut`, 1.8);
    } else if (c.ai) {
      traffic.release(c); parked.push(c);
      if (c.kind === 'police') police.crime(1, 'Streifenwagen geklaut!', 2);
      else if (police.witness(c.x, c.z, 120) || Math.random() < 0.3) police.crime(0, 'Autodiebstahl! Jemand hat die Polizei gerufen', 1);
      else ui.toast(`${c.spec.name} geklaut`, 1.8);
    }
    car = c; car.isPlayer = true; car.sleeping = false;
    mode = 'drive';
    player.visible = false;
    cam.yaw = car.heading;
    net.entered(c);
  }

  // ---------- Helikopter (js/heli.js) ----------
  function enterHeli(h) {
    heli = h; h.engine = true;
    if (heliPads) heliPads.take(h);
    mode = 'fly';
    player.visible = false;
    cam.yaw = h.yaw; cam.pitch = 0.32; cam.init = false;
    ui.toast('Helikopter: Leertaste steigen · Shift sinken · W/S vor/zurück · A/D drehen · E aussteigen (gelandet)', 4);
  }
  // Aussteigen links neben der Kabine; force: ohne Prüfung (Absturz, Erledigt)
  function exitHeli(force) {
    const h = heli;
    if (!h) { mode = 'walk'; return; }
    h.engine = false;
    const lx = Math.cos(h.yaw), lz = -Math.sin(h.yaw);
    let x = h.x + lx * 2.6, z = h.z + lz * 2.6;
    if (world.insideBuilding(x, z, 0.4)) { x = h.x - lx * 2.6; z = h.z - lz * 2.6; }
    player.place(x, z, world);
    player.heading = h.yaw; player.visible = true;
    heli = null; mode = 'walk';
    if (!force && heliPads) heliPads.park(h);
    audio.engine(false, 0, 0);
  }

  // ---------- Mehrspieler ----------
  // Mitfahren im Auto eines anderen Spielers (der Server hat den Platz bestätigt)
  function startRide(c, driver) {
    ride = c;
    player.visible = false;
    cam.yaw = c.heading; cam.init = false;
    ui.toast(`Du fährst bei ${driver} mit · E aussteigen`, 2.5);
  }
  // Aussteigen auf der Beifahrerseite (byPlayer: mit E; sonst hat der Server die Fahrt beendet)
  function endRide(byPlayer) {
    if (!ride) return;
    const c = ride;
    ride = null;
    const lx = Math.cos(c.heading), lz = -Math.sin(c.heading);
    let x = c.x - lx * 2.1, z = c.z - lz * 2.1;
    if (world.insideBuilding(x, z, 0.4)) { x = c.x + lx * 2.1; z = c.z + lz * 2.1; }
    player.place(x, z, world);
    player.heading = c.heading;
    player.visible = true;
    cam.init = false;
    net.endedRide();
    if (!byPlayer) ui.toast('Fahrt beendet', 1.5);
  }
  // Explosion eines fremden Autos: Bild, Ton, Druckwelle auf die eigene Figur bzw. das eigene Auto
  function remoteBoom(c, inside) {
    fx.explosion(c.x, c.y, c.z);
    peds.panic(c.x, c.z, 45);
    lastBoom = { x: c.x, z: c.z, t: 0.5 };
    const p = net.G.pos();
    audio.boom(Math.hypot(c.x - p.x, c.z - p.z));
    if (inside) { endRide(false); wasted('Im Auto verbrannt'); return; }
    if (car) {
      const d = Math.hypot(car.x - c.x, car.z - c.z);
      if (d < 9) { car.damage((9 - d) * 9); const k = (9 - d) * 1.5 / (d || 1); car.vx += (car.x - c.x) * k; car.vz += (car.z - c.z) * k; }
    } else if (!property.inside) {
      const d = Math.hypot(player.x - c.x, player.z - c.z);
      if (d < 9) hurtPlayer((9 - d) * 14, c.x, c.z);
    }
  }
  // Server hat eine unplausible Bewegung verworfen: zurück an die letzte gültige Stelle
  function correct(m) {
    if (m.car && car) {
      car.x = m.x; car.z = m.z; car.heading = m.h; car.vx = car.vz = 0;
      car.updateGround(world, 1, true); car.sync();
    } else if (!car && !ride && !property.inside) player.place(m.x, m.z, world);
  }

  function exitCar() {
    const lx = Math.cos(car.heading), lz = -Math.sin(car.heading);
    let x = car.x + lx * 2.1, z = car.z + lz * 2.1;
    if (world.insideBuilding(x, z, 0.4)) { x = car.x - lx * 2.1; z = car.z - lz * 2.1; }
    player.place(x, z, world);
    player.heading = car.heading;
    player.visible = true;
    car.vx *= 0.3; car.vz *= 0.3;
    car.isPlayer = false;
    car = null;
    mode = 'walk';
    audio.engine(false, 0, 0);
    net.exited();
    // nicht zu viele abgestellte Autos behalten
    while (parked.filter(c => !c.story).length > 8) {   // Missionsautos bleiben
      const far = parked.filter(c => !c.story).reduce((a, b) => Math.hypot(b.x - player.x, b.z - player.z) > Math.hypot(a.x - player.x, a.z - player.z) ? b : a);
      parked.splice(parked.indexOf(far), 1); far.dispose(scene);
    }
  }

  function resetCar() {
    const r = world.nearestRoad(car.x, car.z, 300, s => s.k === 'road');
    if (!r) return;
    const s = r.seg;
    let h = Math.atan2(s.bx - s.ax, s.bz - s.az);
    if (Math.cos(U.wrapAngle(h - car.heading)) < 0) h += Math.PI;
    car.place(r.x, r.z, h, world);
    ui.toast('Auto zurückgesetzt', 1.5);
    net.teleported();
  }

  // Auto beim Händler verkaufen
  function sellPrice(c) { return Math.round(c.spec.value * (0.25 + 0.75 * c.health / 100) / 10) * 10; }
  function sellCar(pl) {
    const c = car, price = sellPrice(c);
    exitCar();
    parked.splice(parked.indexOf(c), 1);
    c.dispose(scene);
    const mine = property.carSold(c);
    addMoney(price);
    pl.cool = 3;
    ui.bigMessage('VERKAUFT', 2, '#ff9a2e', `${mine ? 'Dein ' : ''}${c.spec.name} für € ${price}`);
  }

  // In die Lackiererei fahren
  function sprayCar(pl) {
    const stars = police.stars;
    if (stars > 0 && police.seen) { ui.toast('Die Polizei sieht dich! Erst abhängen.', 1.5); pl.cool = 1.5; return; }
    if (stars === 0 && car.health >= 99) { ui.toast('Dein Auto ist in Ordnung', 1.5); pl.cool = 4; return; }
    const cost = stars > 0 ? SPRAY_COST.wanted : SPRAY_COST.repair;
    if (save.money < cost) { ui.toast(`Zu wenig Geld (€ ${cost})`, 2); pl.cool = 3; return; }
    addMoney(-cost);
    let color = null;
    if (car.kind !== 'police' && car.kind !== 'taxi') {
      const pal = kindPalette(car.kind);
      do color = pal[Math.floor(Math.random() * pal.length)]; while (pal.length > 1 && color === car.color);
      car.color = color;
    }
    car.repair(color);
    if (stars > 0) police.clear();
    pl.cool = 8;
    ui.bigMessage('FRISCH LACKIERT', 2.2, '#38d97a', (stars > 0 ? 'Fahndung aufgehoben · ' : 'Auto repariert · ') + `€ ${cost}`);
    audio.noise(1.2, 3000, 0.25);
  }

  function travel(x, z, name) {
    ui.closeMap();
    if (world.region) world.region.ensure(x, z); // Kacheln am Ziel sofort bauen
    if (mode === 'drive') {
      const r = world.nearestRoad(x, z, 400, drivable);
      if (r) {
        const s = r.seg;
        car.place(r.x, r.z, Math.atan2(s.bx - s.ax, s.bz - s.az), world);
        cam.yaw = car.heading;
      }
    } else {
      let p = { x, z };
      if (world.insideBuilding(x, z, 0)) {
        const r = (world.inCoreRect(x, z) && navi.walkLocate(x, z)) || world.nearestRoad(x, z, 300); // nicht auf Wege durch Häuser
        if (r) p = { x: r.x, z: r.z };
      }
      player.place(p.x, p.z, world);
    }
    cam.init = false;
    post.eye.reset = true; // Augenanpassung am neuen Ort sofort
    ui.toast(name ? 'Willkommen: ' + name : 'Schnellreise', 2);
    net.teleported();
  }

  // Taste N: Zeitraffer bis 22 bzw. 9 Uhr (drinnen sofort); online gilt die Uhr der Lobby für alle
  function toggleNight() {
    if (net.online) { net.sky('night'); return; }
    const toNight = !night;
    atmo.setNight(toNight, !!property.inside);
    if (property.inside) { atmo.update(0, null, true); syncNight(); }
    ui.toast(toNight ? 'Zeitraffer bis 22 Uhr' : 'Zeitraffer bis 9 Uhr', 1.4);
  }
  // Lichter, Fenster und Stadtleben folgen der Uhr der Atmosphäre
  function syncNight() {
    if (atmo.isNight === night) return;
    night = atmo.isNight;
    applySky();
  }
  function cycleWeather() {
    if (net.online) { net.sky('weather'); return; }
    atmo.auto = false; // von Hand gewählt: bleibt, bis man wieder wechselt
    ui.toast('Wetter: ' + atmo.cycleWeather(), 1.6);
  }
  // instant: ohne Überblendung (z. B. nach dem Verlassen einer Wohnung)
  function applySky(instant) {
    atmo.setNight(night, instant);
    if (instant) atmo.update(0, camera, true);
    world.setNight(night);
    if (world.region) world.region.setNight(night);
    props.setNight(night);
    life.setNight(night);
    carMaterials().head.emissiveIntensity = night ? 2.5 : 0.2;
    if (typeof CarModels !== 'undefined') for (const m of CarModels.headMats) m.emissiveIntensity = night ? 2.5 : 0.2;
    carMaterials().tail.emissiveIntensity = night ? 1.6 : 0.25;
    property.setNight(night);
  }

  // ---------- Wohnungen ----------
  // drinnen: die Stadt ausblenden (nur Raum, Spielfigur und Licht bleiben), draußen alles wiederherstellen
  let hiddenOutdoor = null;
  function setIndoor(room) {
    if (room) {
      const keep = new Set([property.indoorRoot, player.group, sun, sun.target, sunFar, sunFar.target, hemi]);
      hiddenOutdoor = scene.children.filter(o => o.visible && !keep.has(o));
      for (const o of hiddenOutdoor) o.visible = false;
      audio.engine(false, 0, 0); audio.siren(0); audio.crowd(0); audio.horn(false);
    } else {
      for (const o of hiddenOutdoor || []) o.visible = true;
      hiddenOutdoor = null;
      applySky(true);
    }
    $('minimap-wrap').classList.toggle('hidden', !!room);
    $('location').classList.toggle('hidden', !!room);
    cam.init = false;
  }

  // im eigenen Bett schlafen: Leben voll, Tag/Nacht wechseln, speichern
  function sleep() {
    if (net.online) ui.toast('Online läuft die Uhr für alle weiter (N: Zeitraffer für die Lobby)', 2.5);
    else toggleNight();
    player.health = 100;
    if (story) story.event('sleep');
    persist();
  }

  // ---------- Feuer, Explosionen, Verletzungen ----------
  let puffT = 0;
  function vehicleLife(dt, px, pz) {
    puffT += dt;
    const puff = puffT > 0.07;
    if (puff) puffT = 0;
    for (const c of allCars()) {
      if (c.disposed) continue;
      const near = Math.abs(c.x - px) < 180 && Math.abs(c.z - pz) < 180;
      if (c.remote) { // Auto eines anderen Spielers: sein Spiel entscheidet über die Explosion, hier nur Feuer und Rauch
        if (puff && near && c.burning) { fx.fire(c.x, c.y + 1.1, c.z); fx.smoke(c.x, c.y + 1.8, c.z, 0.9); }
        continue;
      }
      if (c.burning > 0) {
        c.burning -= dt;
        if (puff && near) { fx.fire(c.x, c.y + 1.1, c.z); fx.smoke(c.x, c.y + 1.8, c.z, 0.9); }
        if (c.burning <= 0) explode(c);
      } else if (c.wrecked) {
        if (puff && near && c.smokeT > 0 && Math.random() < 0.4) fx.smoke(c.x, c.y + 1.4, c.z, 0.85);
        c.smokeT -= dt;
      } else if (c.health < 40 && puff && near && Math.random() < 0.25 + (40 - c.health) / 60) {
        fx.smoke(c.x + Math.sin(c.heading) * 1.7, c.y + 1, c.z + Math.cos(c.heading) * 1.7, 0.2 + (40 - c.health) / 60);
      }
    }
    // weit entfernte Wracks abräumen
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i];
      if (!w.burning && (wrecks.length > 12 || Math.hypot(w.x - px, w.z - pz) > 450)) { w.dispose(scene); wrecks.splice(i, 1); }
    }
  }

  function explode(c) {
    c.wreck(); c.smokeT = 12;
    net.boom(c);
    if (c.ai) traffic.release(c);
    const pi = parked.indexOf(c);
    if (pi >= 0 && c !== car) parked.splice(pi, 1);
    if (!wrecks.includes(c) && c !== car) wrecks.push(c);
    if (c.kind === 'police' && police.stars > 0) police.crime(0.5, 'Streifenwagen zerstört!', 2);
    blast(c.x, c.y, c.z, c);
    if (car === c) {
      parked.splice(parked.indexOf(c), 1); wrecks.push(c);
      wasted('Im Auto verbrannt');
    }
  }

  // Druckwelle (explodierendes Auto src oder Granate): Autos, Spieler zu Fuß, Passanten und Polizisten in der Nähe.
  // Gibt die Zahl der umgeworfenen Passanten zurück.
  function blast(x, y, z, src) {
    fx.explosion(x, y, z);
    peds.panic(x, z, 45);
    traffic.scare(x, z, 90);
    lastBoom = { x, z, t: 0.5 };
    const px = mode === 'drive' ? car.x : player.x, pz = mode === 'drive' ? car.z : player.z;
    audio.boom(Math.hypot(x - px, z - pz));
    for (const o of allCars()) {
      if (o === src || o.disposed || o.remote) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d > 9) continue;
      o.damage((9 - d) * 9);
      if (o.ai && !o.ai.crash) o.ai.crash = {};
      { const k = (9 - d) * 1.5 / (d || 1); o.vx += (o.x - x) * k; o.vz += (o.z - z) * k; o.sleeping = false; }
    }
    if (mode === 'walk' && !ride && !over) {
      const d = Math.hypot(player.x - x, player.z - z);
      if (d < 9) hurtPlayer((9 - d) * 14, x, z, 'Explosion');
    }
    police.knockDown(x, z, 6);
    return peds.knockDown(x, z, 5.5);
  }

  // Polizist schießt auf den Spieler (Treffer gewürfelt in police.js)
  function policeShot(hit, fig) {
    if (over || property.inside) return;
    const t = mode === 'drive' ? car : ride || player;
    weapons.npcShot(fig, { x: t.x, y: t.y + (mode === 'drive' || ride ? 1 : 1.3), z: t.z }, hit);
    if (!hit) return;
    if (mode === 'drive') car.hit(WANTED.shotCarDamage);
    else if (!ride) hurtPlayer(WANTED.shotDamage, fig.x, fig.z, 'Erschossen', false);
  }

  let hurtCool = 0, sinceHurt = 99;
  // knock: zur Seite stoßen (Auto, Explosion); die Schutzweste fängt den Schaden zuerst ab
  function hurtPlayer(dmg, fromX, fromZ, reason = 'Überfahren', knock = true) {
    const vest = Math.min(save.armor || 0, dmg);
    if (vest > 0) { save.armor -= vest; dmg -= vest; }
    player.health -= dmg;
    sinceHurt = 0;
    audio.thump(knock ? 8 : 4);
    if (knock) {
      const dx = player.x - fromX, dz = player.z - fromZ, d = Math.hypot(dx, dz) || 1;
      const r = world.collideCircle(player.x + dx / d * 1.6, player.z + dz / d * 1.6, WALK.radius, {});
      player.x = r.x; player.z = r.z; player.vy = 4.5; player.onGround = false;
    }
    if (player.health <= 0) wasted(reason);
  }

  // Autos, die den Spieler zu Fuß erwischen
  function carHits(dt) {
    hurtCool -= dt;
    if (mode !== 'walk' || hurtCool > 0 || ride) return;
    for (const c of allCars()) {
      const sp = c.ai ? c.ai.speed : Math.hypot(c.vx, c.vz);
      if (sp < 5) continue;
      const dx = player.x - c.x, dz = player.z - c.z;
      if (dx * dx + dz * dz > 16) continue;
      const fx_ = Math.sin(c.heading), fz_ = Math.cos(c.heading);
      const lf = dx * fx_ + dz * fz_, ll = dx * fz_ - dz * fx_;
      if (Math.abs(lf) < CAR.length / 2 + 0.6 && Math.abs(ll) < CAR.width / 2 + 0.6) {
        hurtPlayer((sp - 4) * 5, c.x, c.z);
        hurtCool = 0.8;
        return;
      }
    }
  }

  // ---------- Verhaftet / Erledigt ----------
  function busted() {
    if (over) return;
    const fine = Math.min(save.money, 100 + 100 * police.stars);
    addMoney(-fine);
    over = { t: 0 };
    if (story) story.onDown('busted');
    const guns = weapons.confiscate();
    ui.bigMessage('VERHAFTET', 4, '#5fa0ff', (fine ? `Strafe: € ${fine}` : 'Diesmal ohne Strafe') + (guns ? ' · Waffen beschlagnahmt' : ''));
    audio.sting(); audio.engine(false, 0, 0); audio.siren(0);
    $('fade').classList.remove('hidden');
  }

  function wasted(reason) {
    if (over) return;
    const fee = Math.min(save.money, 100);
    addMoney(-fee);
    save.armor = 0;
    if (car) { car.isPlayer = false; car = null; mode = 'walk'; player.visible = true; net.exited(); }
    if (mode === 'fly') exitHeli(true);
    if (ride) { ride = null; player.visible = true; net.endedRide(); }
    over = { t: 0 };
    if (story) story.onDown('wasted');
    ui.bigMessage('ERLEDIGT', 4, '#e2463f', `${reason} · Krankenhaus: € ${fee}`);
    audio.sting(); audio.engine(false, 0, 0); audio.siren(0);
    $('fade').classList.remove('hidden');
  }

  // ---------- Drinnen ----------
  // Laufrichtung aus WASD relativ zur Kamera
  function walkInput() {
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const side = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    // Kamera-Vorwärts ist (sin yaw, cos yaw), links davon (cos yaw, -sin yaw)
    const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw);
    let mx = sx * fwd + sz * side, mz = sz * fwd - sx * side;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    return { x: mx, z: mz, run: keys.ShiftLeft || keys.ShiftRight, jump: !!pressed.Space };
  }

  // Spielschritt in einer Wohnung: die Stadt ruht, nur Figur, Raum und HUD laufen
  function indoorStep(dt) {
    if (pressed.F1) $('help').classList.toggle('hidden');
    if (pressed.KeyN) toggleNight();
    if (pressed.KeyK) cycleWeather();
    if (pressed.KeyO) ui.toast('Grafik: ' + post.cycle(), 1.6);
    if (pressed.KeyB) ui.toast('Bewegungsunschärfe ' + (post.toggleBlur() ? 'an' : 'aus'), 1.6);
    if (pressed.KeyM || pressed.KeyG) ui.toast(property.inside.home.venue ? 'Erst nach draußen gehen' : 'Erst die Wohnung verlassen', 1.5);
    const io = property.inside, mv = walkInput();
    mv.run = false; // drinnen wird nicht gerannt
    weapons.holster();
    player.update(dt, mv, io.room.walker, []);
    sinceHurt += dt;
    if (sinceHurt > 8 && player.health < 100) player.health = Math.min(100, player.health + dt * 2);
    const prompt = property.indoorStep(dt, pressed);
    ui.setMoney(save.money);
    ui.setWanted(police.stars, false);
    ui.setBars(player.health, null);
    ui.setBust(0); ui.setSpeed(0, '', false);
    ui.setPrompt(property.menuOpen ? null : prompt);
    if (property.inside) ui.setLocation(io.home.name, io.home.venue ? INTERIOR_TYPES[io.home.type].title : io.viewing ? 'Besichtigung' : 'zu Hause');
  }

  // Kamera drinnen: näher dran und immer innerhalb der Wände
  function indoorCamera(dt) {
    const R = property.inside.room;
    const tx = player.x, ty = player.y + 1.45, tz = player.z;
    // vor einer Wand steiler von oben schauen, statt am Hinterkopf zu kleben
    const dist = Math.min(cam.dist, 4.2);
    let p = null;
    for (const pitch of [cam.pitch, 0.75, 1.05, 1.3]) {
      if (pitch < cam.pitch) continue;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const q = R.clampCam(tx, ty, tz, tx - Math.sin(cam.yaw) * dist * cp, ty + dist * sp + 0.3, tz - Math.cos(cam.yaw) * dist * cp);
      const d = Math.hypot(q[0] - tx, q[1] - ty, q[2] - tz);
      if (!p || d > p.d + 0.3) p = { q, d };
      if (d > Math.min(dist, 2.6) - 0.05) break;
    }
    p = p.q;
    if (!cam.init) { cam.x = p[0]; cam.y = p[1]; cam.z = p[2]; cam.init = true; }
    cam.x = U.damp(cam.x, p[0], 20, dt); cam.y = U.damp(cam.y, p[1], 20, dt); cam.z = U.damp(cam.z, p[2], 20, dt);
    const q = R.clampCam(tx, ty, tz, cam.x, cam.y, cam.z);
    camera.position.set(q[0], q[1], q[2]);
    camera.lookAt(tx, ty, tz);
  }

  // ---------- Kamera ----------
  const tmpV = new THREE.Vector3();
  function updateCamera(dt) {
    if (window.game.debugCam) { // freie Kamera für Tests: game.debugCam = { pos: [x,y,z], look: [x,y,z] }
      camera.position.fromArray(window.game.debugCam.pos); camera.lookAt(...window.game.debugCam.look); return;
    }
    if (menu && menu.director.active) { menu.director.apply(camera); return; }   // Kamerafahrt im Hauptmenü
    if (story && story.cut.active) { story.cut.apply(camera, dt); return; }       // Story: Zwischensequenz, Dialogkamera
    // Übergang aus dem Ladebildschirm: von weit oben langsam hinter die Figur
    if (introT > 0) {
      introT -= dt;
      cam.dist = U.damp(cam.dist, introDist, 1.5, dt); cam.pitch = U.damp(cam.pitch, 0.3, 1.5, dt);
      if (introT <= 0) cam.dist = introDist;
    }
    if (property.inside) { indoorCamera(dt); return; }
    let tx, ty, tz, follow = false, heading = 0;
    // eigenes Auto, (Mehrspieler) das Auto, in dem man mitfährt, oder der Helikopter (weiter weg, etwas höher)
    const vc = mode === 'drive' ? car : mode === 'fly' && heli ? { x: heli.x, y: heli.y + 0.9, z: heli.z, heading: heli.yaw, speed: heli.speed } : ride;
    if (vc) {
      tx = vc.x; ty = vc.y + 1.3; tz = vc.z; follow = true; heading = vc.heading;
      // Blickrichtung folgt dem Auto, wenn die Maus ruht
      const idle = performance.now() / 1000 - cam.lastMouse > 1.2;
      if (idle) {
        cam.yaw += U.wrapAngle(heading - cam.yaw) * (1 - Math.exp(-3.2 * dt));
        cam.pitch = U.damp(cam.pitch, mode === 'fly' ? 0.3 : 0.22, 2, dt);
      }
    } else if (weapons && weapons.aiming) {
      aimCamera(dt);
      return;
    } else {
      tx = player.x; ty = player.y + 1.6; tz = player.z;
      cam.pitch = Math.max(cam.pitch, -0.35); // nach dem Zielen wieder normale Neigung
    }
    if (vc && camMode === 1 && mode !== 'fly') {
      // Motorhaubenkamera
      const fx = Math.sin(vc.heading), fz = Math.cos(vc.heading);
      camera.position.set(vc.x + fx * 0.6, vc.y + 1.55, vc.z + fz * 0.6);
      const lookYaw = vc.heading + U.wrapAngle(cam.yaw - vc.heading);
      tmpV.set(camera.position.x + Math.sin(lookYaw) * 10, camera.position.y - Math.sin(cam.pitch - 0.22) * 10 - 0.3, camera.position.z + Math.cos(lookYaw) * 10);
      camera.lookAt(tmpV);
      cam.init = false;
      return;
    }
    const dist = mode === 'fly' && vc ? 14 + Math.min(vc.speed, 50) * 0.12 : vc ? Math.max(cam.dist, 6.5) + Math.min(Math.abs(vc.speed), 40) * 0.06 : cam.dist;
    const cp = Math.cos(cam.pitch), spch = Math.sin(cam.pitch);
    let wx = tx - Math.sin(cam.yaw) * dist * cp, wy = ty + dist * spch + 0.4, wz = tz - Math.cos(cam.yaw) * dist * cp;
    // Kamera nicht in Gebäuden verschwinden lassen
    const steps = Math.ceil(dist / 0.8);
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const x = tx + (wx - tx) * f, y = ty + (wy - ty) * f, z = tz + (wz - tz) * f;
      const b = world.insideBuilding(x, z, 0);
      if (b && y < b.top + 1) {
        const f2 = Math.max(0.05, (i - 1.5) / steps);
        wx = tx + (wx - tx) * f2; wy = ty + (wy - ty) * f2; wz = tz + (wz - tz) * f2;
        break;
      }
    }
    wy = Math.max(wy, world.heightAt(wx, wz) + 0.6);
    if (!cam.init) { cam.x = wx; cam.y = wy; cam.z = wz; cam.init = true; }
    const lam = follow ? 12 : 30;
    cam.x = U.damp(cam.x, wx, lam, dt); cam.y = U.damp(cam.y, wy, lam, dt); cam.z = U.damp(cam.z, wz, lam, dt);
    // bei hohem Tempo etwas weiteres Sichtfeld (Geschwindigkeitsgefühl, ohne Verzerrung)
    const fov = (typeof Settings !== 'undefined' ? Settings.get('controls', 'fov') : BASE_FOV) + (vc ? Math.min(Math.abs(vc.speed), 45) * 0.16 : 0);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = U.damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); }
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(tx, ty, tz);
  }

  // Zielen (rechte Maustaste): Kamera über der rechten Schulter, Fadenkreuz in der Bildmitte, etwas Zoom
  function aimCamera(dt) {
    const yaw = cam.yaw, p = U.clamp(cam.pitch, -0.9, 0.9);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx; // rechts von der Blickrichtung
    if (weapons.sighting) {
      // über das Visier (V): Augen der Figur, enges Sichtfeld je Waffe
      const ex = player.x + fx * 0.12, ey = player.y + 1.6, ez = player.z + fz * 0.12;
      cam.x = U.damp(cam.x, ex, 30, dt); cam.y = U.damp(cam.y, ey, 30, dt); cam.z = U.damp(cam.z, ez, 30, dt);
      camera.position.set(cam.x, cam.y, cam.z);
      tmpV.set(cam.x + fx * Math.cos(p) * 30, cam.y - Math.sin(p) * 30, cam.z + fz * Math.cos(p) * 30);
      camera.lookAt(tmpV);
      const sf = weapons.def.sightFov || 45;
      if (Math.abs(camera.fov - sf) > 0.01) { camera.fov = U.damp(camera.fov, sf, 14, dt); camera.updateProjectionMatrix(); }
      return;
    }
    const hx = player.x, hy = player.y + 1.62, hz = player.z;
    let back = 2.3;
    let wx = hx + rx * 0.62 - fx * back * Math.cos(p), wy = hy + back * Math.sin(p) + 0.1, wz = hz + rz * 0.62 - fz * back * Math.cos(p);
    // nicht in eine Hauswand hinter dem Spieler
    for (let i = 0; i < 4 && world.insideBuilding(wx, wz, 0.2); i++) {
      back *= 0.6;
      wx = hx + rx * 0.45 - fx * back * Math.cos(p); wz = hz + rz * 0.45 - fz * back * Math.cos(p);
    }
    wy = Math.max(wy, world.heightAt(wx, wz) + 0.4);
    cam.x = U.damp(cam.x, wx, 25, dt); cam.y = U.damp(cam.y, wy, 25, dt); cam.z = U.damp(cam.z, wz, 25, dt);
    camera.position.set(cam.x, cam.y, cam.z);
    tmpV.set(cam.x + fx * Math.cos(p) * 30, cam.y - Math.sin(p) * 30, cam.z + fz * Math.cos(p) * 30);
    camera.lookAt(tmpV);
    const fov = weapons.def.zoom || 50;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = U.damp(camera.fov, fov, 10, dt); camera.updateProjectionMatrix(); }
  }

  // ---------- Schleife ----------
  let last = performance.now();
  let hudTimer = 0;
  let prevPX = 0, prevPZ = 0, pedCapT = 0, posSaveT = 20;
  let burnWarned = null;
  let lastTown = null;
  function loop(now) {
    requestAnimationFrame(loop);
    // Messlauf (js/bench.js) zeichnet selbst: Spiel anhalten
    if ((window.game && window.game.hold) || halted) { last = now; return; }
    fitCanvas();   // Größe geändert, ohne dass ein resize kam (iOS)?
    const dt = Math.min(0.05, (now - last) / 1000);
    if (started || (menu && menu.director.active)) post.adapt(now - last);
    last = now;
    if (started && ui.mapOpen && (pressed.KeyM || pressed.Escape)) ui.closeMap();
    else if (started && property.menuOpen) { if (pressed.Escape || pressed.KeyF || pressed.KeyG) property.closeMenu(); }
    else if (started && !ui.mapOpen) step(dt);
    else if (!started && menu && menu.director.active) menuStep(dt);
    if (started || (paused && net.online)) netStep(dt);
    render(dt);
    for (const k in pressed) delete pressed[k];
  }

  // Hauptmenü: Kamera-Regie, und die Stadt lebt um die gezeigte Stelle (Verkehr, Busse, Fußgänger, Tauben)
  function menuStep(dt) {
    const D = menu.director;
    D.update(dt);
    menu.tick();
    const f = D.focus;
    if (world.region) {
      world.region.update(f.x, f.z);
      if (world.region.lifeChanged) { world.region.lifeChanged = false; peds.setExtra(world.region.lifeSegments()); }
      if ((pedCapT -= dt) <= 0) {
        pedCapT = 1;
        const c = atmo.clock, day = c < 5 ? 0.08 : c < 7 ? 0.3 : c < 9 ? 0.75 : c < 18 ? 1 : c < 21 ? 0.6 : 0.25;
        peds.cap = world.inCoreRect(f.x, f.z) ? Math.round(PEDS.max * Math.max(0.3, day)) : peds.capacity(f.x, f.z, day);
      }
    }
    fx.update(dt);
    traffic.update(dt, f.x, f.z, buses ? buses.obstacles() : []);
    if (buses) buses.update(dt, f.x, f.z, []);
    peds.update(dt, f.x, f.z, [], traffic.cars, false);
    props.update(dt, f.x, f.z, [], performance.now() / 1000);
    life.update(dt, f.x, f.z);
  }

  // Mehrspieler-Takt: Zustand senden, andere Spieler darstellen, Chat und Spielerliste
  function netStep(dt) {
    if (!net.online) return;
    if (!net.typing && (pressed.KeyT || pressed.Enter)) { for (const k in keys) keys[k] = false; net.openChat(); }
    if (!net.typing && pressed.Tab) net.toggleList();
    net.update(dt, { player, car: mode === 'drive' ? car : null, indoor: !!property.inside, stars: police.stars,
      horn: mode === 'drive' && !!keys.KeyH, walking: mode === 'walk' && !ride && !property.inside && !over });
  }

  // Lage für das Navi (js/navi.js)
  function navMe() {
    const p = mode === 'drive' ? car : ride || (mode === 'fly' && heli ? heli : player);
    return { x: p.x, z: p.z, drive: mode === 'drive' || !!ride, fly: mode === 'fly', heading: mode === 'fly' && heli ? heli.yaw : p.heading,
      hide: !!(races.active || property.inside || over || (story && story.lockInput)) };
  }
  function mapExtra() {
    const locked = police.stars > 0 ? 'Schnellreise gesperrt: Die Polizei sucht dich!' : races.active ? 'Schnellreise gesperrt: Rennen läuft'
      : ride ? 'Schnellreise gesperrt: Du fährst mit' : null;
    const players = net.blips().map(b => ({ name: 'Spieler: ' + b.name, x: b.x, z: b.z, type: 'player', color: b.color }));
    return { locked, me: navMe(), raceStarts: races.list, places: places.list.concat(property.mapPlaces(), weapons.mapPlaces(), heliPads ? heliPads.mapPlaces() : [], story ? story.blips() : [], jobs ? jobs.mapPlaces() : [], players) };
  }

  function step(dt) {
    fx.update(dt);
    ui.tick(dt);
    if (over) {
      over.t += dt;
      ui.setBust(0); ui.setPrompt(null); ui.setSpeed(0, '', false);
      if (over.t > 3.8) respawn(false);
      return;
    }
    // Pausenmenü: P (änderbar) oder Esc, wenn die Maus schon frei ist und nichts anderes offen ist
    if (pressed.KeyP || (pressed.Escape && !document.pointerLockElement && $('help').classList.contains('hidden') && $('menu').classList.contains('hidden') && !net.typing)) { openPause(); return; }
    // Ort für „Weiterspielen“ merken (draußen, ohne Fahndung, nicht im Rennen, nicht in der Luft)
    if ((posSaveT -= dt) <= 0) {
      posSaveT = 20;
      if (Settings.get('general', 'autosave') && !property.inside && police.stars === 0 && !races.active && !ride && mode !== 'fly') {
        const p = mode === 'drive' ? car : player;
        save.pos = { x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10, h: Math.round(p.heading * 100) / 100 };
        persist();
      }
    }
    // Story: Takt, und während Szenen keine Eingabe an Figur und Auto
    if (story) story.update(dt);
    if (tut) tut.update(dt, pressed);
    const SL = !!(story && story.lockInput);
    if (SL) for (const k in pressed) if (k !== 'KeyP') delete pressed[k];
    navi.update(dt, navMe());
    if (jobs) jobs.update(dt);
    if (property.inside) { indoorStep(dt); return; }
    // Tasten mit einmaliger Wirkung
    if (pressed.KeyM) { ui.openMap(mode === 'drive' ? car.x : player.x, mode === 'drive' ? car.z : player.z, travel, mapExtra()); document.exitPointerLock?.(); return; }
    if (pressed.F1) $('help').classList.toggle('hidden');
    if (pressed.KeyN) toggleNight();
    if (pressed.KeyK) cycleWeather();
    if (pressed.KeyO) ui.toast('Grafik: ' + post.cycle(), 1.6);
    if (pressed.KeyB) ui.toast('Bewegungsunschärfe ' + (post.toggleBlur() ? 'an' : 'aus'), 1.6);
    if (pressed.KeyC && (mode === 'drive' || ride)) camMode = 1 - camMode;
    const freeze = !!(races.active && races.active.t < 0) || SL;
    if (pressed.KeyE && story && story.useKey()) delete pressed.KeyE;   // Story-Gespräche, Kisten …
    if (pressed.KeyE && !freeze && jobs && jobs.use()) delete pressed.KeyE;
    if (pressed.KeyE && !freeze) {
      if (ride) endRide(true);
      else if (mode === 'fly') {
        const onRoof = heli.y - world.heightAt(heli.x, heli.z) > 1.5 && heliPads.padAt(heli.x, heli.z) === null;
        if (onRoof && (heli.landed || heli.y - heli.ground < 1.2)) ui.toast('Auf Dächern kann man nicht aussteigen – auf dem Boden oder einem Landeplatz landen', 2.2);
        else if (heli.landed || (heli.y - heli.ground < 1.2 && heli.speed < 3)) exitHeli();
        else ui.toast('Erst landen (Shift sinken)', 1.4);
      } else if (mode === 'drive') {
        if (Math.abs(car.speed) < 6 || car.burning) { exitCar(); if (races.active) races.stop('Rennen abgebrochen'); }
        else ui.toast('Erst langsamer fahren', 1.2);
      } else {
        const h = heliPads && police.stars === 0 ? heliPads.nearest(player.x, player.z, 6) : null;
        const c = h ? null : nearestCar(player.x, player.z, 4.2) || lotCar(player.x, player.z, true);
        if (h) enterHeli(h);
        else if (heliPads && police.stars > 0 && heliPads.nearest(player.x, player.z, 6)) ui.toast('Mit Fahndung startet hier kein Hubschrauber', 1.8);
        else if (c && c.remote) net.requestEnter(c); else if (c) enterCar(c);
      }
    }
    if (pressed.KeyR && mode === 'drive' && !freeze) resetCar();
    if (pressed.KeyG && !freeze && !ride) { property.openGarage(); return; }

    const pl = mode === 'drive' ? places.at(car.x, car.z) : null;
    const door = mode === 'walk' && !ride ? property.doorAt(player.x, player.z) : null;
    const shop = ride ? null : property.shopAt(mode === 'drive' ? car.x : player.x, mode === 'drive' ? car.z : player.z);
    const gunShop = mode === 'walk' && !ride ? weapons.shopAt(player.x, player.z) : null;
    if (pressed.KeyF && !ride) {
      const nearRace = mode === 'drive' && races.near({ x: car.x, z: car.z, inCar: true });
      if (races.active) races.stop('Rennen abgebrochen');
      else if (!door && !gunShop && !shop && !nearRace && jobs && jobs.key()) { /* Nebenjob */ }
      else if (door) { property.openHome(door); return; }
      else if (gunShop) { weapons.openShop(gunShop); return; }
      else if (shop && (mode === 'walk' || Math.abs(car.speed) < 4)) { property.openShop(shop); return; }
      else if (pl && pl.type === 'dealer' && pl.cool <= 0 && Math.abs(car.speed) < 4) {
        if (car.kind === 'police') ui.toast('Streifenwagen kauft hier keiner!', 1.8);
        else sellCar(pl);
      } else if (mode === 'drive') {
        const r = races.near({ x: car.x, z: car.z, inCar: true });
        if (r && police.stars > 0) ui.toast('Erst die Polizei abhängen!', 1.8);
        else if (r) { car.vx = car.vz = 0; races.start(r, car); cam.yaw = car.heading; cam.init = false; }
      }
    }

    // Spieler bewegen
    if (mode === 'drive') {
      const input = freeze ? { throttle: 0, steer: 0, handbrake: true } : {
        throttle: (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0),
        steer: (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0),
        handbrake: !!keys.Space,
      };
      car.update(dt, input, world);
      const now = performance.now() / 1000;
      const pvx = car.vx, pvz = car.vz; // Geschwindigkeit vor dem Aufprall
      for (const o of allCars()) {
        if (o === car) continue;
        const imp = collideCars(car, o);
        if (imp < 3 || (o.hitT && now - o.hitT < 1)) continue;
        o.hitT = now;
        // nur zählen, wenn der Spieler auf das andere Auto zufährt (nicht, wenn die Polizei ihn rammt)
        const dx = o.x - car.x, dz = o.z - car.z, dl = Math.hypot(dx, dz) || 1;
        const mine = (pvx * dx + pvz * dz) / dl > 4;
        if (!mine) continue;
        if (o.kind === 'police' && !o.isPlayer && !o.wrecked) police.crime(0.4, 'Polizei gerammt!', 1);
        else if (o.ai && imp > 7 && police.stars === 0 && police.witness(car.x, car.z, 80)) police.crime(0, 'Unfall vor den Augen der Polizei!', 1);
      }
      police.hitOfficers(car);
      car.updateGround(world, dt, false);
      car.sync();
      if (car.lastImpact > 3) { audio.thump(car.lastImpact); if (jobs) jobs.bump(car.lastImpact); }
      audio.engine(true, car.speed, input.throttle);
      tireMarks(car, input, dt);
      waterSpray(car, dt);
      audio.horn(!!keys.KeyH);
      if (pressed.KeyH) peds.panic(car.x + Math.sin(car.heading) * 7, car.z + Math.cos(car.heading) * 7, 8, 0.5); // Hupe: aus dem Weg!
      if (pressed.KeyH) traffic.honkedAt(car);
      if (car.burning && burnWarned !== car) { burnWarned = car; ui.toast('Das Auto brennt! Schnell raus: E', 2.5); }
      if (car.siren) car.flash(performance.now() / 1000);
    } else if (mode === 'fly') {
      // Helikopter: W/S neigen, A/D drehen, Leertaste steigen, Shift sinken
      const input = freeze ? { fwd: 0, yaw: 0, lift: 0 } : {
        fwd: (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0),
        yaw: (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0),
        lift: (keys.Space ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 1 : 0),
      };
      const imp = heli.update(dt, input, heliPads.worldWithPads());
      heli.sync(dt);
      if (imp > 7) audio.thump(Math.min(14, imp));
      player.x = heli.x; player.y = heli.y + 1.2; player.z = heli.z; player.heading = heli.yaw; player.moveSpeed = 0;
      audio.engine(heli.rpm > 0.02, 8 + heli.rpm * 26 + Math.abs(input.lift) * 4, 0.3 + heli.rpm * 0.5);
      audio.horn(false);
      if (heli.wrecked) { const h = heli; exitHeli(true); blast(h.x, h.y + 1, h.z); heliPads.remove(h); h.dispose(); if (!over) wasted('Hubschrauber abgestürzt'); return; }
    } else if (ride) {
      // Mitfahrer: Figur sitzt unsichtbar im Auto des anderen Spielers
      player.x = ride.x; player.y = ride.y; player.z = ride.z; player.heading = ride.heading; player.moveSpeed = 0;
      audio.horn(false);
    } else {
      const mv = SL ? { x: 0, z: 0, run: false, jump: false } : walkInput();
      if (weapons.aiming) mv.run = false; // beim Zielen nur gehen
      player.update(dt, mv, world, allCars());
      // Schwimmen: kleine Spritzer an den Händen
      if (player.swimming && player.moveSpeed > 0.5 && Math.random() < dt * 5) fx.splash(player.x + Math.sin(player.heading) * 0.9, player.waterLevel, player.z + Math.cos(player.heading) * 0.9, 0.12);
      audio.horn(false);
    }
    weapons.update(dt, freeze || mode === 'fly');
    if (over) return;
    // abgestellte Autos und Wracks rollen aus, wenn sie angestoßen wurden
    for (const c of parked.concat(wrecks)) {
      if (c === car || c.sleeping) continue;
      c.update(dt, { throttle: 0, steer: 0, handbrake: true }, world);
      c.updateGround(world, dt, false);
      c.sync();
    }
    const px = mode === 'drive' ? car.x : player.x, pz = mode === 'drive' ? car.z : player.z;
    const T = {
      x: px, z: pz, inCar: mode === 'drive' || mode === 'fly', car: mode === 'drive' ? car : null,
      vx: mode === 'drive' ? car.vx : (px - prevPX) / dt, vz: mode === 'drive' ? car.vz : (pz - prevPZ) / dt,
    };
    T.speed = Math.hypot(T.vx, T.vz);
    if (mode === 'fly' && !heli.landed) T.speed = Math.max(T.speed, 30);   // in der Luft: keine Festnahme von unten
    prevPX = px; prevPZ = pz;

    if (world.region) {
      world.region.update(px, pz);
      if (world.region.lifeChanged) { world.region.lifeChanged = false; peds.setExtra(world.region.lifeSegments()); }
      // Fußgängerzahl nach Gegend und Tageszeit: Innenstadt voll (nachts weniger), im Landkreis nach Belebtheit der
      // Straßen (Pedestrians.capacity), jede Sekunde neu
      if ((pedCapT -= dt) <= 0) {
        pedCapT = 1;
        const c = atmo.clock, day = c < 5 ? 0.08 : c < 7 ? 0.3 : c < 9 ? 0.75 : c < 18 ? 1 : c < 21 ? 0.6 : 0.25;
        peds.cap = world.inCoreRect(px, pz) ? Math.round(PEDS.max * Math.max(0.3, day)) : peds.capacity(px, pz, day);
      }
    }
    const obstacles = (mode === 'drive' ? [car] : [{ x: player.x, z: player.z }]).concat(police.cars(), races.cars(), net.remoteCars, net.walkers, story ? story.driven : []);
    traffic.update(dt, px, pz, buses ? obstacles.concat(buses.obstacles()) : obstacles, { statics: parked.concat(wrecks).filter(c => c !== car), player: mode === 'drive' ? car : obstacles[0] });
    if (buses) {
      buses.update(dt, px, pz, obstacles);
      // Busse sind feste Hindernisse für Spieler und eigenes Auto (Quader 11,5 × 2,6 m)
      if (mode === 'drive' && car) {
        const o = { x: car.x, z: car.z, y: car.y };
        if (buses.push(o, 1.3)) {
          const sp = Math.hypot(car.vx, car.vz);
          car.x = o.x; car.z = o.z; car.vx *= 0.35; car.vz *= 0.35;
          const tb = performance.now() / 1000; if (sp > 7 && tb - (car.lastBus || 0) > 0.6) { car.lastBus = tb; audio.thump(Math.min(14, sp)); car.damage(sp); }
        }
      } else if (mode === 'walk' && !ride) {
        const o = { x: player.x, z: player.z, y: player.y };
        if (buses.push(o, 0.45)) { player.x = o.x; player.z = o.z; }
      }
    }
    police.update(dt, T, cam.yaw);
    if (over) return;
    races.update(dt, T, nonPlayerCars().concat(police.cars()));
    places.update(dt);
    property.update(dt);
    if (heliPads) heliPads.update(dt, px, pz, mode === 'fly' ? heli : null);

    // Fußgänger: laufen, ausweichen, angefahren werden
    const physCars = (mode === 'drive' ? [car] : []).concat(police.cars(), races.cars(), net.remoteCars);
    for (const h of peds.update(dt, px, pz, physCars, traffic.cars, mode === 'walk' && !ride)) {
      audio.thump(Math.min(14, h.speed));
      peds.panic(h.ped.x, h.ped.z, 18);
      if (h.car === car && mode === 'drive') {
        if (police.witness(h.ped.x, h.ped.z, 100)) police.crime(0.5, 'Passant angefahren!', 1);
        else if (Math.random() < 0.4) police.crime(0, 'Passant angefahren! Zeugen rufen die Polizei', 1);
        else ui.toast('Passant angefahren!', 1.5);
      }
    }
    // Tauben, Brunnen, Grillrauch
    const threats = [{ x: px, z: pz, r: mode === 'drive' ? (Math.abs(car.speed) > 2 ? 14 : 4) : 3.5 }];
    if (lastBoom && (lastBoom.t -= dt) > 0) threats.push({ x: lastBoom.x, z: lastBoom.z, r: 60 });
    props.update(dt, px, pz, threats, performance.now() / 1000);
    life.update(dt, px, pz);
    audio.crowd(Math.min(0.09, peds.countNear(px, pz, 25) * 0.005));
    vehicleLife(dt, px, pz);
    if (over) return;
    carHits(dt);
    if (over) return;
    sinceHurt += dt;
    if (sinceHurt > 8 && player.health < 100) player.health = Math.min(100, player.health + dt * 2);

    // Lackiererei: einfach hineinfahren
    if (pl && pl.type === 'spray' && pl.cool <= 0 && Math.abs(car.speed) < 6 && !car.burning) sprayCar(pl);

    // Martinshorn
    audio.siren(police.sirenDist < 260 ? 0.07 * (1 - police.sirenDist / 260) : 0);

    // HUD
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.25;
      $('clock').textContent = atmo.timeText + ' · ' + atmo.weatherName;
      const r = world.nearestRoad(px, pz, 35, s => !!s.n);
      const b = world.insideBuilding(px, pz, 0);
      const how = mode === 'drive' ? (car.kind === 'car' ? 'im Auto' : 'im ' + car.spec.name) : mode === 'fly' ? 'im Helikopter · ' + Math.round(heli.y - heli.ground) + ' m' : ride ? 'Mitfahrer bei ' + net.nameOf(ride.net.driver) : player.swimming ? 'schwimmt' : 'zu Fuß';
      // im Landkreis: Ort zur Straße, beim Ankommen ein Ortsschild
      const place = world.region && !world.inCoreRect(px, pz) ? world.region.placeAt(px, pz) : null;
      const town = place ? place.n : 'Coburg';
      if (town !== lastTown) { if (lastTown !== null && place) ui.toast(town, 2.2); lastTown = town; }
      ui.setLocation(r ? r.seg.n : (b && b.n) || town, place ? town + ' · ' + how : how);
    }
    ui.setMoney(save.money);
    ui.setWanted(police.stars, police.stars > 0 && !police.seen);
    ui.setBars(player.health, mode === 'drive' ? car.health : mode === 'fly' ? heli.health : null);
    ui.setBust(police.bust);
    let prompt = null;
    if (mode === 'drive') {
      const sp = car.speed;
      ui.setSpeed(Math.abs(sp) * 3.6, sp < -0.5 ? 'R' : Math.abs(sp) < 0.5 ? 'N' : 'D', true);
      const r = races.near({ x: car.x, z: car.z, inCar: true });
      if (pl && pl.type === 'dealer') prompt = car.kind === 'police' ? 'Streifenwagen kauft hier keiner' : `<kbd>F</kbd> ${car.ownedId ? 'Deinen ' : ''}${car.spec.name} verkaufen: € ${sellPrice(car)}`;
      else if (shop && Math.abs(sp) < 6) prompt = property.prompt(car.x, car.z, false);
      else if (r) prompt = police.stars > 0 ? 'Rennen: erst die Polizei abhängen' : `<kbd>F</kbd> Rennen starten: ${r.name}`;
      else if (Math.abs(sp) < 6 || car.burning) prompt = '<kbd>E</kbd> Aussteigen';
    } else if (ride) {
      ui.setSpeed(Math.abs(ride.speed) * 3.6, 'D', true);
      prompt = '<kbd>E</kbd> Aussteigen';
    } else if (mode === 'fly' && heli) {
      ui.setSpeed(heli.speed * 3.6, heli.landed ? 'L' : 'F', true);
      if (heli.landed) prompt = '<kbd>E</kbd> Aussteigen · <kbd>Leertaste</kbd> starten';
    } else {
      ui.setSpeed(0, '', false);
      const c = nearestCar(player.x, player.z, 4.2);
      const lc = !c && lotCar(player.x, player.z, false);
      if (lc) prompt = `<kbd>E</kbd> ${VEHICLE_KINDS[lc.kind].name} klauen`;
      if (!c && heliPads && heliPads.nearest(player.x, player.z, 6)) prompt = '<kbd>E</kbd> Helikopter fliegen';
      if (c && c.remote) prompt = net.prompt(c);
      else if (c) prompt = c.kind === 'police' && (c.ai || police.units.some(u => u.car === c)) ? '<kbd>E</kbd> Streifenwagen klauen'
        : c.ai ? `<kbd>E</kbd> ${c.spec.name} klauen` : c.ownedId ? `<kbd>E</kbd> Einsteigen: dein ${c.spec.name}` : '<kbd>E</kbd> Einsteigen';
      const pp = gunShop ? `<kbd>F</kbd> ${gunShop.name}: Waffen und Munition` : property.prompt(player.x, player.z, true);
      if (pp) prompt = prompt ? prompt + ' · ' + pp : pp;
    }
    if (jobs) prompt = jobs.prompt(prompt);
    if (story) prompt = story.prompt(prompt);
    ui.setPrompt(prompt);
    const ri = races.mapInfo();
    const vc = mode === 'drive' ? car : ride;
    ui.drawMinimap(px, pz, vc ? vc.heading : player.heading, cam.yaw, traffic.cars, vc ? vc.speed : 0, {
      police: police.cars(), officers: police.officers.filter(o => o.state === 'run').map(o => o.fig),
      race: ri, places: places.list.concat(property.mapPlaces(), weapons.mapPlaces(), heliPads ? heliPads.mapPlaces() : [], story ? story.blips() : [], jobs ? jobs.mapPlaces() : []), raceStarts: races.list, wanted: police.stars > 0,
      route: story ? story.route : null, navi: navi.mapInfo(),
      players: net.blips(),
    });
  }

  // Sichtweite (seit v3.12.0): Gelände und vereinfachte ferne Kacheln (js/region.js) reichen bis 6,5 km, alles andere
  // (Innenstadt, Autos, Requisiten) wird wie bisher hinter 4 km nicht gezeichnet – nur für dieses Bild ausgeblendet.
  const FAR_OBJ = 4000, farHidden = [], _fs = new THREE.Sphere();
  function hideFar() {
    if (typeof UrbanKit !== 'undefined') UrbanKit.cull(camera, farHidden);   // Stadtboden nur im Nahbereich
    if (camera.far <= FAR_OBJ) return;
    const cp = camera.position, regionGroups = world.group.children;
    const test = o => {
      if (!o.visible) return;
      if (o.isMesh || o.isPoints || o.isLine) {
        const s = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere));
        if (o.frustumCulled && s) {
          _fs.copy(s).applyMatrix4(o.matrixWorld);
          if (_fs.center.distanceTo(cp) - _fs.radius > FAR_OBJ) { o.visible = false; farHidden.push(o); return; }
        }
      }
      for (const c of o.children) test(c);
    };
    for (const o of scene.children) if (o !== world.group) test(o);
    // Innenstadt: Meshes direkt in world.group (Umland-Kacheln sind Gruppen und bleiben)
    for (const o of regionGroups) if (!o.isGroup) test(o);
  }

  function render(dt) {
    if (!player) return;
    updateCamera(dt);
    const t = menu && menu.director.active ? menu.director.focus : mode === 'drive' ? car : player;
    // Sonne folgt dem Spieler (auf Schattentexel gerastert, damit nichts flimmert)
    const texel = (SC * 2) / sun.shadow.mapSize.x;
    const sx = Math.round(t.x / texel) * texel, sz = Math.round(t.z / texel) * texel;
    sun.target.position.set(sx, t.y, sz);
    sun.position.set(sx + SUN_DIR.x * 300, t.y + SUN_DIR.y * 300, sz + SUN_DIR.z * 300);
    // grobe Schattenkarte: Mitte ein Stück vor der Kamera, auf 20 m gerastet, nur alle CSM.every Sekunden neu (dazwischen
    // bleibt das Licht stehen, damit Karte und Matrix zusammenpassen)
    if (CSM.on && !property.inside && (CSM.t -= dt) <= 0) {
      CSM.t = CSM.every;
      const fx = -camera.matrixWorld.elements[8], fz = -camera.matrixWorld.elements[10], fl = Math.hypot(fx, fz) || 1;
      const cx = Math.round((camera.position.x + fx / fl * CSM.far * 0.5) / 20) * 20, cz = Math.round((camera.position.z + fz / fl * CSM.far * 0.5) / 20) * 20;
      sunFar.target.position.set(cx, t.y, cz);
      sunFar.position.set(cx + SUN_DIR.x * 2000, t.y + SUN_DIR.y * 2000, cz + SUN_DIR.z * 2000);
      sunFar.target.updateMatrixWorld(); sunFar.updateMatrixWorld();
      sunFar.shadow.needsUpdate = true;
    }
    if (mode === 'drive' && night) {
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      headlight.intensity = 60;
      headlight.position.set(car.x + fx * 2.2, car.y + 0.8, car.z + fz * 2.2);
      headlight.target.position.set(car.x + fx * 20, car.y - 1, car.z + fz * 20);
    } else headlight.intensity = 0;
    if (!property.inside) {
      const w = atmo.w, drivenCars = traffic.cars.concat(police.cars(), races.cars(), net.remoteCars, mode === 'drive' ? [car] : []);
      carLights.update(drivenCars, mode === 'drive' ? car : null, atmo.night, U.clamp(w.rain + (1 - w.vis) * 0.8, 0, 1), atmo.wet, camera.position);
    } else carLights.update([], null, 0, 0, 0, camera.position);
    if (!property.inside) { atmo.update(dt, camera); syncNight(); }
    if (carpet) carpet.update(camera.position, night, !!property.inside, renderer);
    peds.draw(camera.position.x, camera.position.z);
    world.updateTreeLod(camera.position.x, camera.position.z);
    if (world.coreLots) ParkKit.updateCore(world, camera.position.x, camera.position.z);
    if (world.region && world.region.land) world.region.land.update(camera.position.x, camera.position.z, !property.inside);
    waterTick(dt);
    ui.updateLabels(camera);
    // Menü: keine Ortsschilder, Säulen und Marker im Bild (nur für dieses Bild ausgeblendet)
    if ((menu && menu.director.active) || (story && story.cut.active)) for (const o of (ui.labels || []).concat(typeof GAME_MARKERS !== "undefined" ? GAME_MARKERS : [])) if (o.visible) { o.visible = false; farHidden.push(o); }
    // WebGPU-Probe (?gfx=webgpu, js/gfx-webgpu.js) zeichnet statt der WebGL-Kette; ?gfx=stats misst die WebGL-Kette
    hideFar();
    if (GfxProbe.ready) GfxProbe.render(scene, camera, scene.fog && scene.fog.color, property.inside ? null : atmo);
    else { const t0 = performance.now(); if (MarketKit.U) MarketKit.render(renderer, scene, camera, atmo.w.rain, atmo.rain, ui.labels); post.render(scene, camera); GfxProbe.measureWebGL(renderer, performance.now() - t0, post); }
    for (const o of farHidden) o.visible = true;
    farHidden.length = 0;
  }

  // Leinwand an die echte Anzeigegröße anpassen (v3.23.1). Gemessen wird die Leinwand selbst (CSS: 100 % × 100 %),
  // nicht innerWidth: iOS meldet beim Drehen und beim Ein-/Ausblenden der Adressleiste oft noch die alte Größe. Früher
  // schrieb setSize diese Größe als Pixelmaß in den Stil der Leinwand – dann blieb sie zu schmal, rechts sah man den
  // schwarzen Hintergrund (Hälfte bzw. Viertel), HUD und Touch-Tasten darüber blieben sichtbar. Jetzt ohne Inline-Maße
  // und mit Prüfung in jedem Bild, damit eine verpasste oder zu frühe Größenmeldung sich von selbst korrigiert.
  let fitW = 0, fitH = 0;
  function fitCanvas(force) {
    const el = renderer.domElement;
    if (el.style.width || el.style.height) { el.style.width = el.style.height = ''; force = true; }
    const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    if (!force && w === fitW && h === fitH) return;
    fitW = w; fitH = h;
    renderer.setSize(w, h, false);
    post.scale = 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => fitCanvas(true));
  addEventListener('orientationchange', () => { fitCanvas(true); setTimeout(() => fitCanvas(true), 400); });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => fitCanvas());
  fitCanvas(true);

  // für Tests in der Konsole
  GfxProbe.start(renderer, scene);
  post.timing = GfxProbe.statsOnly;
  // Laternen für das Licht an Fassaden (js/post.js, Grafik-Phase G8): Lampenköpfe in der Innenstadt (props) und in den
  // Ortskacheln des Landkreises (region life.lamps), die nächsten max Stück zur Kamera
  post.lamps.source = (cx, cz, out, max) => {
    const cand = [];
    const push = (x, y, z) => { const d = (x - cx) * (x - cx) + (z - cz) * (z - cz); if (d < 6400) cand.push({ x, y, z, d }); };
    const P = props.items || {};
    for (const l of P.lamp || []) push(l.x + Math.sin(l.ry) * 0.9, l.y + 5.0, l.z + Math.cos(l.ry) * 0.9);
    for (const l of P.lantern || []) push(l.x, l.y + 3.9, l.z);
    const R = world.region;
    if (R) for (const key of R.lifeOn) {
      const t = R.loaded.get(key);
      if (t && t.life && t.life.lamps) for (const l of t.life.lamps) push(l.x + Math.sin(l.ry) * 0.9, l.y + 5.0, l.z + Math.cos(l.ry) * 0.9);
    }
    cand.sort((a, b) => a.d - b.d);
    out.length = 0;
    for (let i = 0; i < Math.min(max, cand.length); i++) out.push(cand[i]);
  };
  window.game = { gfx: GfxProbe, world, parked, wrecks, cam, save, get car() { return car; }, get player() { return player; }, get traffic() { return traffic; }, get navi() { return navi; }, get jobs() { return jobs; },
    get police() { return police; }, get peds() { return peds; }, get buses() { return buses; }, set buses(v) { buses = v; }, get heli() { return heli; }, get heliPads() { return heliPads; }, enterHeli, get props() { return props; }, get life() { return life; }, get races() { return races; }, get places() { return places; }, get nav() { return nav; },
    get mode() { return mode; }, get spawn() { return spawn; }, get property() { return property; }, get atmo() { return atmo; }, get net() { return net; }, get ride() { return ride; }, get weapons() { return weapons; }, camera, post, csm: CSM, sunFar, bench: typeof Bench !== 'undefined' ? Bench : null, travel, toggleNight, cycleWeather, enterCar, exitCar, explode, busted, wasted, addMoney,
    keys, pressed, get menu() { return menu; }, get story() { return story; }, get tutorial() { return tut; }, menuStep, openPause,
    // Simulation ohne Bildschirm (z. B. im Hintergrund-Tab): game.simulate(5) rechnet 5 Sekunden
    simulate(secs, dt = 1 / 30, draw = true) { for (let t = 0; t < secs; t += dt) { step(dt); netStep(dt); for (const k in pressed) delete pressed[k]; } if (draw) render(dt); } };
})();
