// Nebenjobs (seit v3.35.0, Plan in STORY.md 6): Geld verdienen neben der Story, jederzeit wiederholbar.
//   Taxi            im Taxi F: Fahrgäste einsammeln und zum Ziel bringen; Trinkgeld für Tempo und ruhige Fahrt
//   Bratwurst       bei Erwin am Markt: drei Lieferungen, solange die Würste warm sind
//   Pannendienst    bei Kfz Weber: liegengebliebenes Auto holen und heil in die Werkstatt fahren
//   Bestellung      bei Kfz Weber: ein bestimmtes Modell besorgen und abliefern
//   Voss-Plakate    20 Plakate in Stadt und Landkreis abreißen
// Das Ziel zeigt immer das Navi (js/navi.js, setJob). Ruht online, in Rennen und während Story-Missionen.
'use strict';

const JOBS = {
  taxi: { base: 25, perKm: 45, tip: 60 },
  wurst: { pay: 70, bonus: 60, n: 3 },
  weber: { base: 180, perKm: 60 },
  order: { factor: 1.5, kinds: ['kleinwagen', 'kombi', 'suv', 'van', 'pickup', 'cabrio', 'sport'] },
  poster: { pay: 75, all: 2500 },
};
// Haltepunkte der Plakate: nahe an diesen Zielen (UI.landmarks), dazu Straßen in der Innenstadt
const POSTER_SPOTS = ['Rathaus', 'Landestheater', 'Hofgarten', 'Veste Coburg', 'Albertsplatz', 'Kongresshaus Rosengarten', 'Bahnhof', 'Hexenturm',
  'Rödental', 'Neustadt bei Coburg', 'Bad Rodach', 'Seßlach', 'Sonnefeld', 'Ebersdorf bei Coburg', 'Dörfles-Esbach', 'Untersiemau', 'Ahorn', 'Meeder',
  'Lautertal (Tiefenlauter)', 'Schloss Callenberg'];
const FARES = [
  'Grüß Gott! Nach {ziel}, bitte.', 'Einmal {ziel}, ich bin spät dran!', 'Nach {ziel}. Aber gemütlich, ich hab grad gegessen.',
  'Servus! {ziel}, und nicht über die Dörfer.', 'Zu meiner Oma nach {ziel}, sie wartet mit Klößen.', '{ziel}, bitte. Schönes Taxi!',
];

class Jobs {
  // G: { world, scene, nav, navi, ui, audio, save, persist, addMoney, parked, places, player(), car(), mode(), stars(), blocked() }
  constructor(G) {
    this.G = G;
    this.job = null;                     // laufender Auftrag
    this.figs = [];
    this.panel = document.getElementById('job-panel');
    const S = G.save.jobs = Object.assign({ taxi: 0, wurst: 0, weber: 0, order: 0, earned: 0, posters: [] }, G.save.jobs);
    if (!Array.isArray(S.posters)) S.posters = [];
    this.S = S;
    this.givers = [];
    this.buildGivers();
    this.posters = [];
    this.buildPosters();
    this.show();
  }

  // ---------- Welt ----------
  roadside(x, z, max = 250) {
    const G = this.G, r = G.places.onNet(x, z) || G.world.nearestRoad(x, z, max, s => s.k === 'road');
    if (!r) return null;
    const s = r.seg;
    let dx = s.bx - s.ax, dz = s.bz - s.az;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return { x: r.x, z: r.z, dx, dz, w: s.w || 6, at: off => ({ x: r.x - dz * off, z: r.z + dx * off }) };
  }
  // freier Platz zum Stehen am Rand der nächsten Straße (rechts, sonst links)
  curb(x, z, extra = 0.9) {
    const R = this.roadside(x, z);
    if (!R) return null;
    for (const e of [extra, extra + 0.8, 0, -0.8]) for (const sd of [1, -1]) {
      const p = R.at(sd * (R.w / 2 + e));
      if (!this.G.world.insideBuilding(p.x, p.z, 0.5) && !this.G.world.collideCircle(p.x, p.z, 0.45, {}).hit) return { ...p, R, sd };
    }
    return { x: R.x, z: R.z, R, sd: 1 };
  }
  beacon(x, z, color, r = 1.5, h = 14) {
    const G = this.G, b = makeBeacon(color, r, h);
    b.position.set(x, G.world.heightAt(x, z) - 0.3, z);
    if (G.world.region) G.world.region.anchor(b, x, z, -0.3);
    G.scene.add(b);
    return b;
  }
  buildGivers() {
    const G = this.G, W = G.world;
    const add = (id, name, sub, x, z, r) => {
      const b = this.beacon(x, z, '#ffb020', 1.4, 16), lab = makeLabel(name, '#ffb020', sub);
      lab.position.set(x, W.heightAt(x, z) + 4.4, z);
      if (W.region) W.region.anchor(lab, x, z, 4.4);
      lab.userData.range = 140;
      G.ui.addLabel(lab, G.scene);
      this.givers.push({ id, name, x, z, r, beacon: b, label: lab, type: 'job' });
    };
    // Erwins Stand: neben dem Bratwurststand am Markt
    const st = this.G.stall && this.G.stall(), m = st || { x: 14, z: 6 };
    let e = null;
    for (let k = 0; k < 24 && !e; k++) { const a = k * 0.7, d = 3.4 + k * 0.25, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (!W.insideBuilding(x, z, 0.6) && !W.collideCircle(x, z, 0.8, {}).hit) e = { x, z }; }
    if (e) add('wurst', 'Erwins Lieferdienst', 'Bratwürste ausfahren', e.x, e.z, 3);
    const p = G.places.list.find(q => q.name === 'Lackiererei Nord');
    if (p) {
      const R = this.roadside(p.x, p.z);
      const c = R ? this.curb(R.x + R.dx * 16, R.z + R.dz * 16, 0.6) : p;
      add('weber', 'Kfz Weber', 'Pannendienst und Bestellungen', c.x, c.z, 4.5);
      this.shop = { x: c.R ? c.R.x : c.x, z: c.R ? c.R.z : c.z };
    }
  }
  buildPosters() {
    const G = this.G, L = G.ui.landmarks;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 360;
    const c = cv.getContext('2d');
    c.fillStyle = '#12233f'; c.fillRect(0, 0, 256, 360);
    const g = c.createLinearGradient(0, 40, 0, 210); g.addColorStop(0, '#9fc4e8'); g.addColorStop(1, '#e8d9b8'); c.fillStyle = g; c.fillRect(14, 14, 228, 196);
    c.fillStyle = '#5d7fa6'; for (const [x, h] of [[26, 90], [66, 130], [112, 160], [158, 118], [200, 84]]) { c.fillRect(x, 210 - h, 34, h); c.fillStyle = '#dfe9f2'; for (let y = 218 - h; y < 200; y += 16) c.fillRect(x + 5, y, 24, 7); c.fillStyle = '#5d7fa6'; }
    c.textAlign = 'center'; c.fillStyle = '#e9c15a'; c.font = '800 46px Segoe UI, sans-serif'; c.fillText('VOSS', 128, 258);
    c.fillStyle = '#fff'; c.font = '600 21px Segoe UI, sans-serif'; c.fillText('Quartier Itzaue', 128, 290); c.font = '400 17px Segoe UI, sans-serif'; c.fillText('Neue Mitte Coburg 2030', 128, 316); c.fillText('Wir bauen Zukunft.', 128, 341);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const face = new THREE.MeshLambertMaterial({ map: tex }), steel = new THREE.MeshLambertMaterial({ color: '#59616b' });
    const board = new THREE.BoxGeometry(1.3, 1.83, 0.05), post = new THREE.BoxGeometry(0.07, 2.5, 0.07);
    POSTER_SPOTS.forEach((name, i) => {
      if (this.S.posters.includes(i)) return;
      const l = L.find(q => q.name === name);
      if (!l) return;
      const q = this.curb(l.x + 14, l.z + 10, 1.3);
      if (!q) return;
      const o = new THREE.Group(), mk = (geo, mat, x, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.castShadow = true; o.add(m); return m; };
      mk(post, steel, -0.6, 1.25); mk(post, steel, 0.6, 1.25); mk(board, [steel, steel, steel, steel, face, face], 0, 1.62).position.z = 0.06;
      // zur Straße schauen
      if (q.R) o.rotation.y = Math.atan2(q.R.x - q.x, q.R.z - q.z);
      o.position.set(q.x, G.world.heightAt(q.x, q.z), q.z);
      if (G.world.region) G.world.region.anchor(o, q.x, q.z, 0);
      G.scene.add(o);
      this.posters.push({ i, x: q.x, z: q.z, o, name });
    });
    this.posterTotal = POSTER_SPOTS.filter(n => L.some(q => q.name === n)).length;
  }

  // ---------- Figuren (Fahrgäste) ----------
  figure(x, z, heading) {
    const G = this.G, pick = a => a[Math.floor(Math.random() * a.length)];
    const p = new Player(G.scene, { shirt: pick(['#8a3b3b', '#3b6a8a', '#5c7a3f', '#c9b48a', '#6a4d86']), pants: pick(['#2c2f38', '#4a4238', '#27364a']), hair: pick(['#4a3020', '#1f1a17', '#a98a5a', '#8c8c8c']) });
    if (window.RealLook) RealLook.want(p, pick(['Female_Adult_01', 'Male_Adult_01', 'Female_Adult_04', 'Male_Adult_16', 'Female_Adult_09']));
    p.place(x, z, G.world); p.heading = heading; p.sync();
    const f = { p, goal: null, t: 0 };
    this.figs.push(f);
    return f;
  }
  dropFig(f) {
    const i = this.figs.indexOf(f);
    if (i < 0) return;
    this.figs.splice(i, 1);
    this.G.scene.remove(f.p.group);
    if (window.RealLook && RealLook.undress) RealLook.undress(f.p);
  }
  moveFigs(dt) {
    for (const f of this.figs.slice()) {
      const p = f.p, g = f.goal;
      let mv = { x: 0, z: 0, run: false, jump: false };
      f.t += dt;
      if (g) {
        const gx = g.car ? g.car.x - Math.cos(g.car.heading) * 1.7 : g.x, gz = g.car ? g.car.z + Math.sin(g.car.heading) * 1.7 : g.z;
        const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
        if (d < 0.7 || f.t > 9) { f.goal = null; const cb = g.then; if (cb) cb(f); continue; }
        mv = { x: dx / d, z: dz / d, run: d > 6, jump: false };
      }
      p.update(dt, mv, this.G.world, []);
    }
  }

  // ---------- Ablauf ----------
  start(J) {
    this.job = Object.assign({ t: 0, hits: 0 }, J);
    this.G.audio.beep(660, 0.1, 0, 'triangle', 0.15); this.G.audio.beep(880, 0.18, 0.11, 'triangle', 0.15);
  }
  stop(msg, bad) {
    const J = this.job;
    if (!J) return;
    this.job = null;
    if (J.fig) this.dropFig(J.fig);
    if (J.car && !J.car.disposed) { J.car.story = false; J.car.hazard = false; }
    this.G.navi.setJob(null);
    if (msg) this.G.ui.toast(msg, 3);
    if (bad) this.G.audio.fanfare(false);
    this.show();
  }
  pay(n, title, sub) {
    n = Math.round(n);
    this.S.earned += n;
    this.G.addMoney(n);
    this.G.ui.bigMessage(title, 2.6, '#ffb020', `${sub ? sub + ' · ' : ''}€ ${n}`);
  }
  target(p, name, r) { this.job.to = { ...p, name, r }; this.G.navi.setJob(p.x, p.z, name, r); }
  me() { const G = this.G; return G.mode() === 'drive' ? G.car() : G.player(); }
  // zufälliges Ziel aus den Sehenswürdigkeiten und Orten, min bis max Meter entfernt; liefert Straßenrand
  place(x, z, min, max) {
    const all = this.G.ui.landmarks, L = all.filter(l => { const d = Math.hypot(l.x - x, l.z - z); return d > min && d < max; });
    for (let k = 0; k < 8 && L.length; k++) {
      const l = L.splice(Math.floor(Math.random() * L.length), 1)[0], c = this.curb(l.x, l.z);
      if (c && Math.hypot(c.x - x, c.z - z) > min * 0.6) return { ...c, name: l.name };
    }
    return null;
  }
  // Zufallspunkt am Straßenrand
  spot(x, z, min, max) {
    const G = this.G, q = G.nav.randomPoint(x, z, min, max, p => { const n = G.world.region ? G.places.onNet(p.x, p.z) : null; return !n || n.seg.w >= 4; });
    return q ? this.curb(q.x, q.z) : null;
  }
  // Fahrstrecke und Fahrzeit über das Navi
  trip(a, b) {
    const R = this.G.navi.find({ x: b.x, z: b.z, tab: {} }, a.x, a.z, true), d = Math.hypot(a.x - b.x, a.z - b.z);
    return R ? { len: R.len, time: R.time } : { len: d * 1.4, time: d * 1.4 / 10 };
  }

  // F gedrückt; true = verbraucht
  key() {
    const G = this.G;
    if (G.blocked()) return false;
    const c = G.mode() === 'drive' ? G.car() : null, J = this.job, g = this.giver();
    if (g) { this.menu(g); return true; }
    if (J && !(c && G.places.at(c.x, c.z))) { this.stop('Auftrag beendet'); return true; }
    if (!J && c && c.kind === 'taxi' && Math.abs(c.speed) < 6 && !G.places.at(c.x, c.z)) { this.startTaxi(); return true; }
    return false;
  }
  giver() {
    if (this.job) return null;
    const G = this.G, m = this.me();
    if (G.mode() === 'drive' ? Math.abs(m.speed) > 4 : G.mode() !== 'walk') return null;
    return this.givers.find(g => Math.hypot(g.x - m.x, g.z - m.z) < g.r + (G.mode() === 'drive' ? 3 : 0)) || null;
  }
  // E zu Fuß: Plakat abreißen
  use() {
    const p = this.nearPoster();
    if (!p || this.G.blocked()) return false;
    this.G.scene.remove(p.o);
    this.posters.splice(this.posters.indexOf(p), 1);
    this.S.posters.push(p.i);
    const n = this.S.posters.length, all = n >= this.posterTotal;
    this.pay(all ? JOBS.poster.pay + JOBS.poster.all : JOBS.poster.pay, all ? 'ALLE PLAKATE WEG' : 'PLAKAT ABGERISSEN', `${n} von ${this.posterTotal}`);
    return true;
  }
  nearPoster() {
    if (this.G.mode() !== 'walk') return null;
    const m = this.G.player();
    return this.posters.find(p => Math.hypot(p.x - m.x, p.z - m.z) < 2.6) || null;
  }
  prompt(p) {
    const G = this.G;
    if (G.blocked()) return p;
    if (this.nearPoster()) return '<kbd>E</kbd> Voss-Plakat abreißen';
    const g = this.giver();
    if (g) return `<kbd>F</kbd> ${g.id === 'wurst' ? 'Bratwürste ausfahren' : 'Auftrag bei Kfz Weber'}`;
    if (!this.job && G.mode() === 'drive' && G.car().kind === 'taxi' && Math.abs(G.car().speed) < 6) return '<kbd>F</kbd> Taxi-Schicht beginnen · <kbd>E</kbd> Aussteigen';
    return p;
  }
  menu(g) {
    if (this.G.stars() > 0) { this.G.ui.toast('Erst die Polizei abhängen!', 1.8); return; }
    if (g.id === 'wurst') this.startWurst(g);
    else if (this.S.weber <= this.S.order) this.startWeber(g); else this.startOrder(g);
  }

  // ---------- Taxi ----------
  startTaxi() {
    this.start({ id: 'taxi', name: 'Taxi-Schicht', n: 0, sum: 0, car: this.G.car() });
    this.nextFare();
  }
  nextFare() {
    const J = this.job, m = this.me(), p = this.spot(m.x, m.z, 90, 450) || this.spot(m.x, m.z, 60, 1200);
    if (!p) { this.stop('Hier gibt es keine Fahrgäste'); return; }
    J.phase = 'hin'; J.text = 'Fahrgast abholen';
    J.fig = this.figure(p.x, p.z, Math.atan2(p.R.x - p.x, p.R.z - p.z));
    this.target(p, 'Fahrgast', 9);
  }
  taxi(dt, m) {
    const J = this.job, G = this.G, c = J.car;
    if (c.disposed || c.wrecked || c.burning) { this.stop('Das Taxi ist hinüber', true); return; }
    if (G.mode() !== 'drive' || G.car() !== c) { if ((J.away = (J.away || 0) + dt) > 20) this.stop('Taxi-Schicht beendet'); return; }
    J.away = 0;
    const near = Math.hypot(J.to.x - c.x, J.to.z - c.z) < J.to.r, slow = Math.abs(c.speed) < 1.2;
    if (J.phase === 'hin') {
      if (near && slow) {
        if (G.stars() > 0) { G.ui.toast('Mit der Polizei im Nacken steigt niemand ein', 1.8); return; }
        J.phase = 'ein'; J.text = 'Fahrgast steigt ein …'; J.fig.t = 0;
        J.fig.goal = { car: c, then: f => {
          if (this.job !== J) return;
          this.dropFig(f); J.fig = null;
          const z = this.place(c.x, c.z, 500, 2600) || this.place(c.x, c.z, 500, 9000) || this.spot(c.x, c.z, 500, 2500);
          if (!z) { this.stop('Kein Ziel gefunden'); return; }
          const T = this.trip(c, z), name = z.name || 'die angegebene Adresse';
          Object.assign(J, { phase: 'fahrt', len: T.len, limit: T.time * 1.35 + 25, t: 0, hits: 0, text: 'Zum Ziel fahren' });
          this.target(z, name, 11);
          G.ui.toast('„' + FARES[Math.floor(Math.random() * FARES.length)].replace('{ziel}', name) + '“', 4);
        } };
      }
    } else if (J.phase === 'fahrt') {
      J.t += dt;
      if (J.hits >= 5) { this.leave(c); J.phase = 'pause'; J.wait = 3; J.text = ''; G.ui.toast('„Lassen Sie mich raus!“ Der Fahrgast steigt aus, ohne zu zahlen', 3); G.navi.setJob(null); return; }
      if (near && slow) {
        const quick = U.clamp((J.limit - J.t) / (J.limit * 0.45), 0, 1), calm = Math.max(0, 1 - J.hits * 0.3);
        const tip = JOBS.taxi.tip * (0.6 * quick + 0.4 * calm) * U.clamp(J.len / 2000, 0.6, 2), sum = JOBS.taxi.base + JOBS.taxi.perKm * J.len / 1000 + tip;
        this.S.taxi++; J.n++; J.sum += Math.round(sum);
        this.leave(c);
        this.pay(sum, 'FAHRT BEENDET', `davon Trinkgeld € ${Math.round(tip)}`);
        G.navi.setJob(null); J.phase = 'pause'; J.wait = 3.5; J.text = 'Nächster Fahrgast …';
      }
    } else if (J.phase === 'pause' && (J.wait -= dt) <= 0) this.nextFare();
  }
  // Fahrgast steigt rechts aus und geht davon
  leave(c) {
    const s = 1.9, x = c.x - Math.cos(c.heading) * s, z = c.z + Math.sin(c.heading) * s, f = this.figure(x, z, c.heading);
    f.goal = { x: x - Math.cos(c.heading) * 7, z: z + Math.sin(c.heading) * 7, then: q => this.dropFig(q) };
  }

  // ---------- Bratwurst ----------
  startWurst(g) {
    const m = this.me(), stops = [];
    let from = g;
    for (let k = 0; k < JOBS.wurst.n; k++) { const p = this.spot(from.x, from.z, 180, 480); if (!p) break; stops.push(p); from = p; }
    if (stops.length < JOBS.wurst.n) { this.G.ui.toast('Gerade keine Bestellungen', 2); return; }
    // Zeit nach Strecke: das Kürzere aus Autofahrt (mit etwas Luft) und Rennen zu Fuß durch die Gassen
    let time = 30, a = m;
    for (const p of stops) { const d = Math.hypot(a.x - p.x, a.z - p.z); time += Math.min(this.trip(a, p).time * 1.35, d * 0.3) + 12; a = p; }
    this.start({ id: 'wurst', name: 'Erwins Lieferdienst', stops, k: 0, limit: time, left: time });
    this.G.ui.toast('Erwin: „Drei Bestellungen, und heiß müssen sie ankommen!“', 3.5);
    this.wurstNext();
  }
  wurstNext() { const J = this.job, p = J.stops[J.k]; J.text = `Lieferung ${J.k + 1} von ${J.stops.length}`; this.target(p, `Kundschaft ${J.k + 1}`, 8); if (J.fig) this.dropFig(J.fig); J.fig = this.figure(p.x, p.z, Math.atan2(p.R.x - p.x, p.R.z - p.z)); }
  wurst(dt, m) {
    const J = this.job;
    if ((J.left -= dt) <= 0) { this.stop('Kalt geworden! Erwin nimmt die Würste zurück', true); return; }
    if (Math.hypot(J.to.x - m.x, J.to.z - m.z) > (this.G.mode() === 'drive' ? 7.5 : 3) || (this.G.mode() === 'drive' && Math.abs(m.speed) > 2)) return;
    this.G.audio.cash();
    if (++J.k < J.stops.length) { this.G.ui.toast('„Danke, noch heiß!“', 1.6); this.wurstNext(); return; }
    const warm = J.left / J.limit, sum = JOBS.wurst.pay * J.stops.length + JOBS.wurst.bonus * warm * 2;
    this.S.wurst++;
    this.pay(sum, 'ALLES AUSGELIEFERT', `noch ${Math.round(warm * 100)} % heiß`);
    this.stop();
  }

  // ---------- Kfz Weber ----------
  startWeber() {
    const G = this.G, g = this.shop;
    let p = null, car = null;
    for (let k = 0; k < 6 && !car; k++) {
      p = this.spot(g.x, g.z, 700, 2600);
      if (!p) continue;
      const kind = ['kombi', 'kleinwagen', 'van', 'suv', 'pickup'][Math.floor(Math.random() * 5)];
      const q = p.R.at(p.sd * Math.max(0, p.R.w / 2 - 1.1));
      car = new Vehicle(G.scene, null, kind);
      car.place(q.x, q.z, Math.atan2(p.R.dx * p.sd, p.R.dz * p.sd), G.world);
    }
    if (!car) { G.ui.toast('Gerade kein Auftrag', 2); return; }
    car.hit(car.spec.armor * 45); car.hazard = true; car.story = true;       // Panne: halb hinüber, wird nicht weggeräumt
    G.parked.push(car);
    this.start({ id: 'weber', name: 'Pannendienst Weber', phase: 'hin', car, text: `${car.spec.name} mit Panne finden`, health0: car.health });
    this.job.len = this.trip(car, g).len;
    this.target({ x: car.x, z: car.z }, car.spec.name + ' mit Panne', 0);
    G.ui.toast(`Weber: „Da steht ein ${car.spec.name} mit Panne. Hol ihn her, aber heil!“`, 4);
  }
  weber(dt) {
    const J = this.job, G = this.G, c = J.car, inIt = G.mode() === 'drive' && G.car() === c;
    if (c.disposed || c.wrecked || c.burning) { this.stop('Das Kundenauto ist hinüber', true); return; }
    if (J.phase === 'hin' && inIt) { J.phase = 'zurück'; J.text = 'Vorsichtig zur Werkstatt fahren'; c.hazard = false; this.target(this.shop, 'Kfz Weber', 9); }
    else if (J.phase === 'zurück') {
      if (!inIt) { J.text = 'Zurück ins Kundenauto'; return; }
      J.text = 'Vorsichtig zur Werkstatt fahren';
      if (Math.hypot(this.shop.x - c.x, this.shop.z - c.z) < 9 && Math.abs(c.speed) < 2) {
        const q = U.clamp(c.health / J.health0, 0, 1), sum = (JOBS.weber.base + JOBS.weber.perKm * J.len / 1000) * (0.4 + 0.6 * q);
        this.S.weber++;
        this.handIn(c); this.pay(sum, 'AUFTRAG ERLEDIGT', q > 0.98 ? 'ohne einen Kratzer' : `Zustand ${Math.round(q * 100)} %`);
        this.stop();
      }
    }
  }
  startOrder() {
    const K = JOBS.order.kinds, kind = K[(this.S.order * 3 + 2) % K.length], n = VEHICLE_KINDS[kind].name;
    this.start({ id: 'order', name: 'Bestellung bei Weber', kind, text: `Besorge: ${n}` });
    this.G.ui.toast(`Weber: „Ein Kunde sucht einen ${n}. Frag nicht, wofür. Ich frag auch nicht, woher.“`, 4.5);
  }
  order() {
    const J = this.job, G = this.G, c = G.mode() === 'drive' ? G.car() : null, ok = !!c && c.kind === J.kind;
    if (ok !== J.has) {
      J.has = ok;
      if (ok && c.ownedId) { G.ui.toast('Das ist dein eigenes Auto – Weber will ein anderes', 2.5); }
      const go = ok && !c.ownedId;
      J.text = go ? 'Bring das Auto zu Weber' : `Besorge: ${VEHICLE_KINDS[J.kind].name}`;
      if (go) this.target(this.shop, 'Kfz Weber', 9); else { J.to = null; G.navi.setJob(null); }
    }
    if (!ok || c.ownedId || Math.hypot(this.shop.x - c.x, this.shop.z - c.z) > 9 || Math.abs(c.speed) > 2) return;
    if (G.stars() > 0) { if (!(J.warn > 0)) { G.ui.toast('Weber: „Nicht mit der Polizei auf den Hof!“', 2); J.warn = 1; } return; }
    const sum = c.spec.value * JOBS.order.factor * (0.3 + 0.7 * c.health / 100);
    this.S.order++;
    this.handIn(c); this.pay(sum, 'BESTELLUNG GELIEFERT', c.spec.name);
    this.stop();
  }
  // Auto abgeben: aussteigen, Auto verschwindet
  handIn(c) {
    const G = this.G;
    if (G.car() === c) G.exitCar();
    const i = G.parked.indexOf(c);
    if (i >= 0) G.parked.splice(i, 1);
    c.dispose(G.scene);
  }

  // ---------- Takt ----------
  // Aufprall des eigenen Autos (game.js): schadet dem Trinkgeld
  bump(v) { const J = this.job, now = performance.now(); if (J && v > 4 && now - (J.bumpT || 0) > 900) { J.bumpT = now; J.hits++; if (J.phase === 'fahrt') this.G.ui.toast(['„He, vorsichtig!“', '„Mein Kaffee!“', '„Haben Sie einen Führerschein?“', '„Mir wird schlecht …“'][Math.min(3, J.hits - 1)], 1.6); } }
  // verhaftet, erledigt, Story-Mission, Rennen oder online
  update(dt) {
    const G = this.G, off = G.blocked();
    if (off !== this.off) { this.off = off; for (const g of this.givers) { g.beacon.visible = !off; g.label.userData.hidden = off; } }
    if (this.job && off) this.stop('Auftrag beendet');
    this.moveFigs(dt);
    if (this.job) this[this.job.id](dt, this.me());
    if ((this.hud = (this.hud || 0) - dt) <= 0) { this.hud = 0.2; this.show(); }
  }
  clock(t) { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
  show() {
    const J = this.job, el = this.panel;
    el.classList.toggle('hidden', !J);
    if (!J) { this._html = ''; return; }
    const row = (a, b, cls) => `<div class="rp-row"><span>${a}</span><b class="${cls || ''}">${b}</b></div>`;
    const bar = f => `<div class="jp-bar"><div style="width:${Math.round(U.clamp(f, 0, 1) * 100)}%"></div></div>`;
    let h = `<div class="jp-name">${J.name}</div><div>${J.text || ''}</div>`;
    if (J.id === 'taxi') { if (J.phase === 'fahrt') h += row('Trinkgeld-Zeit', J.limit > J.t ? this.clock(J.limit - J.t) : 'vorbei', J.limit - J.t < 15 ? 'low' : ''); h += row('Fahrten', `${J.n} · € ${J.sum}`); }
    if (J.id === 'wurst') h += row('Noch heiß', this.clock(J.left), J.left < 20 ? 'low' : '') + bar(J.left / J.limit);
    if (J.id === 'weber') h += row('Zustand', Math.round(100 * U.clamp(J.car.health / J.health0, 0, 1)) + ' %') + bar(J.car.health / J.health0);
    h += '<div class="rp-hint"><kbd>F</kbd> beenden</div>';
    if (h !== this._html) { el.innerHTML = h; this._html = h; }
  }
  mapPlaces() { return this.off ? [] : this.givers; }
}
