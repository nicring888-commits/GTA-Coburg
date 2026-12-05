// Realistische Menschen (seit 05.12.2026, PROJEKT.md 7.9): Rocketbox-Figuren (MIT) mit Quaternius-Bewegungen (CC0),
// aufbereitet mit bench/peopleprep.html (assets/people/*.glb, Bewegungen in assets/people/anim.glb).
// Die nächsten Fußgänger (bis PEOPLE.near m, höchstens PEOPLE.max) werden als animierte Figur gezeichnet, alle übrigen
// weiter mit den Instanz-Figuren aus js/pedestrians.js. Nur Stufe „voll“, three.js als ES-Modul; ?people=0 schaltet ab.
'use strict';

const PEOPLE = {
  max: 24,            // animierte Figuren gleichzeitig
  near: 25, release: 29,   // ab hier echte Figur, ab release wieder Instanz-Figur (kein Flackern an der Grenze)
  lod0: 12,           // bis hier volle Fassung, dahinter lod1 (2.500 Dreiecke)
  fade: 0.25,         // Überblenden zwischen Bewegungen (s)
  // beim Start geladen (vor game.js); die übrigen lädt PeopleModels.more() nach dem Start im Hintergrund nach
  boot: ['Female_Adult_01', 'Male_Adult_01', 'Male_Child_01'],
  later: ['Female_Adult_02', 'Male_Adult_02', 'Female_Child_01', 'Female_Adult_04', 'Male_Adult_03', 'Business_Female_01',
    'Female_Adult_05', 'Male_Adult_06', 'Male_Child_02', 'Female_Adult_06', 'Male_Adult_08', 'Business_Male_04', 'Female_Adult_09',
    'Male_Adult_14', 'Female_Child_02', 'Female_Adult_13', 'Male_Adult_16', 'Sports_Female_02', 'Female_Adult_17', 'Male_Adult_18'],
  laterDelay: 6000,   // ms nach dem Laden der ersten Figuren, bevor nachgeladen wird
  // Polizei (Aufnäher in bench/peopleprep.html auf „POLIZEI“ umgemalt): Streife und ab 4 Sternen SEK; werden als Erste
  // nachgeladen und nicht als Passanten benutzt
  police: ['Police_Male_01', 'Police_Male_03', 'Police_Male_07'], swat: 'Police_Male_02',
};
const isChild = n => /_Child_/.test(n || '');

const PeopleModels = {
  figs: {}, clips: {}, speed: {}, ready: false, adults: [], children: [],
  on() {
    return !!window.QUALITY && window.QUALITY.level === 'voll' && /build\/three\.module\.js$/.test(window.THREE_SRC || '') &&
      !/[?&]people=0\b/.test(location.search) && /^https?:$/.test(location.protocol);
  },
  async load() {
    if (!this.on()) return;
    const base = window.THREE_SRC.replace(/build\/three\.module\.js$/, '');
    const [gl, su] = await Promise.all([import(base + 'examples/jsm/loaders/GLTFLoader.js'), import(base + 'examples/jsm/utils/SkeletonUtils.js')]);
    this.SU = su;
    const L = this.L = new gl.GLTFLoader();
    const names = PEOPLE.boot;
    const [anim, ...figs] = await Promise.all(['anim'].concat(names).map(n => L.loadAsync('assets/people/' + n + '.glb')));
    for (const c of anim.animations) this.clips[c.name] = c;
    figs.forEach((g, i) => this.add(names[i], g.scene));
    // Laufgeschwindigkeit der Bewegungen am Ort (m/s bei timeScale 1): größter Fußabstand = Schrittlänge, zwei Schritte
    // je Durchlauf
    const ref = figs[0].scene;
    for (const k of ['Walk', 'Walk_Formal', 'Jog_Fwd', 'Sprint']) this.speed[k] = this.stride(ref, k);
    this.ready = true;
    console.info('Menschen:', Object.keys(this.figs).length + ' Figuren, ' + Object.keys(this.clips).length + ' Bewegungen, Schritt ' +
      Object.entries(this.speed).map(([k, v]) => k + ' ' + v.toFixed(2) + ' m/s').join(', '));
    setTimeout(() => this.more(), PEOPLE.laterDelay);
  },
  add(name, scene, police) {
    scene.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;   // liegende Figuren verlassen die Ruhe-Kugel
      if (o.material) o.material.side = THREE.FrontSide;
    });
    this.figs[name] = scene;
    if (!police) (isChild(name) ? this.children : this.adults).push(name);
  },
  // übrige Figuren nacheinander nachladen (eine nach der anderen, damit das Spiel nicht stockt); fehlende überspringen
  async more() {
    let n = 0;
    for (const name of PEOPLE.police.concat(PEOPLE.swat, PEOPLE.later)) {
      if (this.figs[name]) continue;
      try { this.add(name, (await this.L.loadAsync('assets/people/' + name + '.glb')).scene, /^Police_/.test(name)); n++; }
      catch (e) { console.warn('Figur nicht geladen:', name, e.message); }
    }
    console.info('Menschen: ' + n + ' weitere Figuren nachgeladen, zusammen ' + Object.keys(this.figs).length);
  },
  stride(scene, name) {
    const clip = this.clips[name]; if (!clip) return 1.3;
    const c = this.SU.clone(scene), mx = new THREE.AnimationMixer(c), a = mx.clipAction(clip); a.play();
    const lf = c.getObjectByName('L_Foot'), rf = c.getObjectByName('R_Foot'), p = new THREE.Vector3(), q = new THREE.Vector3();
    let mxd = 0;
    for (let i = 0; i < 24; i++) {
      a.time = clip.duration * i / 24; mx.update(0); c.updateMatrixWorld(true);
      lf.getWorldPosition(p); rf.getWorldPosition(q); mxd = Math.max(mxd, Math.abs(p.z - q.z));
    }
    return 2 * mxd / clip.duration;
  },
};
window.PeopleModels = PeopleModels; // für js/boot.js (lädt die Modelle vor game.js)

// Pool animierter Figuren für js/pedestrians.js
class Crowd {
  constructor(scene) {
    this.scene = scene; this.pool = {}; this.active = new Set(); this.t = performance.now();
  }
  get on() { return PeopleModels.ready; }
  figOf(p) {
    if (!p.fig) {
      const A = p.scale < 0.8 && PeopleModels.children.length ? PeopleModels.children : PeopleModels.adults;
      p.fig = A[Math.floor(Math.random() * A.length)];
      p.idleClip = Math.random() < 0.35 ? 'Idle_Talking' : 'Idle';
      p.sitClip = Math.random() < 0.45 ? 'Sitting_Talking' : 'Sitting_Idle';
    }
    return p.fig;
  }
  take(key) {
    const P = this.pool[key] || (this.pool[key] = []);
    let s = P.find(x => !x.p);
    if (!s) {
      const root = PeopleModels.SU.clone(PeopleModels.figs[key]);
      const meshes = {}; root.traverse(o => { if (o.isSkinnedMesh) meshes[o.name] = o; });
      s = { root, meshes, mixer: new THREE.AnimationMixer(root), acts: {}, cur: null, p: null };
      P.push(s);
    }
    this.scene.add(s.root);
    return s;
  }
  act(s, name) {
    return s.acts[name] || (s.acts[name] = s.mixer.clipAction(PeopleModels.clips[name]));
  }
  play(s, name, once) {
    if (s.cur === name) return s.acts[name];
    const a = this.act(s, name), old = s.cur && s.acts[s.cur];
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
    a.play();
    if (old) old.crossFadeTo(a, PEOPLE.fade, false); else a.time = Math.random() * a.getClip().duration;
    s.cur = name;
    return a;
  }
  release(p) {
    const s = p._rb; if (!s) return;
    s.p = null; p._rb = null; s.cur = null; s.mixer.stopAllAction();
    this.scene.remove(s.root);
  }
  // Auswahl der nächsten Figuren und Stellung; gibt die Menge der so gezeichneten Fußgänger zurück
  update(cands, camX, camZ) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.t) / 1000); this.t = now;
    const keep = [];
    for (const p of cands) {
      const d = Math.hypot(p.x - camX, p.z - camZ);
      if (d < (p._rb ? PEOPLE.release : PEOPLE.near)) keep.push([d, p]);
    }
    keep.sort((a, b) => a[0] - b[0]);
    const want = new Set(keep.slice(0, PEOPLE.max).map(e => e[1]));
    for (const p of this.active) if (!want.has(p)) this.release(p);
    this.active = want;
    for (const [d, p] of keep) {
      if (!want.has(p)) continue;
      if (!p._rb) { const s = this.take(this.figOf(p)); s.p = p; p._rb = s; }
      this.pose(p._rb, p, d, dt);
    }
    return want;
  }
  pose(s, p, d, dt) {
    const R = s.root, sc = isChild(p.fig) ? 1 : Math.max(0.94, Math.min(1.05, p.scale));
    R.position.set(p.x, p.y, p.z); R.rotation.set(0, p.heading, 0); R.scale.setScalar(sc);
    const near = d < PEOPLE.lod0;
    if (s.meshes.lod0) s.meshes.lod0.visible = near;
    if (s.meshes.lod1) s.meshes.lod1.visible = !near;
    const mv = p.moving || 0;
    let a;
    if (p.state === 'down') a = this.play(s, 'Death01', true);
    else if (p.state === 'sit') a = this.play(s, p.sitClip);
    else if (p.state === 'flee' || mv > 3.5) { a = this.play(s, 'Sprint'); a.timeScale = Math.max(0.6, mv / (PeopleModels.speed.Sprint || 5) / sc); }
    else if (mv > 2.2) { a = this.play(s, 'Jog_Fwd'); a.timeScale = mv / (PeopleModels.speed.Jog_Fwd || 3) / sc; }
    else if (mv > 0.2) { a = this.play(s, 'Walk'); a.timeScale = mv / (PeopleModels.speed.Walk || 1.3) / sc; }
    else { a = this.play(s, p.idleClip); a.timeScale = 1; }
    s.mixer.update(dt);
  }
  count() { return this.active.size; }
}
window.Crowd = Crowd;

// Polizisten zu Fuß (js/police.js): die Blockfigur (Player) bleibt für Lage, Kollision und Spiellogik; sichtbar ist statt
// ihrer eine Rocketbox-Polizeifigur als Kind der Gruppe. Pistole (Modell aus js/weapons.js) in der rechten Hand, nur beim
// Zielen; beim Rennen steckt sie im Holster (Teil der Figur).
const PoliceLook = {
  on() { return PeopleModels.ready && PEOPLE.police.some(n => PeopleModels.figs[n]); },
  // Figur anziehen; swat = SEK (ab 4 Sternen). Gibt false zurück, wenn noch nichts geladen ist (dann bleibt die Blockfigur)
  dress(fig, swat) {
    const avail = PEOPLE.police.filter(n => PeopleModels.figs[n]);
    const key = swat && PeopleModels.figs[PEOPLE.swat] ? PEOPLE.swat : avail[Math.floor(Math.random() * avail.length)];
    if (!key) return false;
    const root = PeopleModels.SU.clone(PeopleModels.figs[key]), meshes = {};
    root.traverse(o => { if (o.isSkinnedMesh) meshes[o.name] = o; });
    const hidden = [];
    for (const c of fig.group.children) if (c.visible) { c.visible = false; hidden.push(c); }
    fig.group.add(root);
    const s = { key, root, meshes, mixer: new THREE.AnimationMixer(root), acts: {}, cur: null, hidden, gun: null };
    const hand = root.getObjectByName('R_Hand');
    if (hand && typeof weaponModel === 'function') {
      const g = weaponModel('pistol');
      if (g) { const o = this.grip(); g.position.copy(o.p); g.quaternion.copy(o.q); g.visible = false; hand.add(g); s.gun = g; }
    }
    fig.rb = s;
    return true;
  },
  // Lage der Pistole in der Hand: aus der Zielhaltung (Pistol_Aim_Neutral, Figur blickt nach +z) so, dass der Lauf nach
  // vorn zeigt; Griff in der Handfläche (8 cm vor dem Handgelenk). Einmal berechnet.
  grip() {
    if (this._grip) return this._grip;
    const c = PeopleModels.SU.clone(PeopleModels.figs[PEOPLE.police.find(n => PeopleModels.figs[n])]);
    const mx = new THREE.AnimationMixer(c), clip = PeopleModels.clips.Pistol_Aim_Neutral;
    if (clip) { mx.clipAction(clip).play(); mx.update(0); }
    c.updateMatrixWorld(true);
    const h = c.getObjectByName('R_Hand'), qh = h.getWorldQuaternion(new THREE.Quaternion()), inv = qh.clone().invert();
    this._grip = { q: inv, p: new THREE.Vector3(-0.01, -0.035, 0.085).applyQuaternion(inv) };
    return this._grip;
  },
  play(s, name, once, fade = 0.2) {
    if (s.cur === name) return s.acts[name];
    const clip = PeopleModels.clips[name]; if (!clip) return null;
    const a = s.acts[name] || (s.acts[name] = s.mixer.clipAction(clip)), old = s.cur && s.acts[s.cur];
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
    a.play();
    if (old) old.crossFadeTo(a, fade, false);
    s.cur = name;
    return a;
  },
  // je Bild nach fig.update (Lauftempo fig.moveSpeed, Zielen fig.pose.aim)
  pose(fig, dt, down) {
    const s = fig.rb; if (!s) return;
    let gun = false;
    if (down) this.play(s, 'Death01', true, 0.1);
    else if (fig.pose.aim > 0) { this.play(s, 'Pistol_Aim_Neutral'); gun = true; }
    else if (fig.moveSpeed > 2.2) { const a = this.play(s, 'Sprint'); if (a) a.timeScale = Math.min(1.8, Math.max(0.8, fig.moveSpeed / (PeopleModels.speed.Sprint || 3.2))); }
    else if (fig.moveSpeed > 0.3) { const a = this.play(s, 'Walk'); if (a) a.timeScale = fig.moveSpeed / (PeopleModels.speed.Walk || 0.93); }
    else { this.play(s, 'Pistol_Idle'); gun = true; }
    if (s.gun) s.gun.visible = gun;
    if (s.meshes.lod0 && s.meshes.lod1) {
      const cam = window.game && window.game.camera, near = !cam || Math.hypot(cam.position.x - fig.x, cam.position.z - fig.z) < PEOPLE.lod0;
      s.meshes.lod0.visible = near; s.meshes.lod1.visible = !near;
    }
    s.mixer.update(dt);
  },
  // umgefallen: die Blockfigur wird in js/police.js gekippt, die echte Figur fällt selbst (Death01) – Kippen zurücknehmen
  down(fig) {
    if (!fig.rb) return;
    fig.group.rotation.x = 0; fig.group.position.y = fig.y;
    this.pose(fig, 0, true);
  },
  // vor dem Aufräumen: echte Figur abnehmen (Geometrie und Material gehören allen Kopien)
  undress(fig) {
    const s = fig.rb; if (!s) return;
    s.mixer.stopAllAction(); fig.group.remove(s.root);
    if (s.gun) s.gun.parent && s.gun.parent.remove(s.gun);
    for (const c of s.hidden) c.visible = true;
    fig.rb = null;
  },
};
window.PoliceLook = PoliceLook;
