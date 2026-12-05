// Realistische Menschen (seit 05.12.2026, PROJEKT.md 7.9): Rocketbox-Figuren (MIT) mit Quaternius-Bewegungen (CC0),
// aufbereitet mit bench/peopleprep.html (assets/people/*.glb, Bewegungen in assets/people/anim.glb).
// Die nächsten Fußgänger (bis PEOPLE.near m, höchstens PEOPLE.max) werden als animierte Figur gezeichnet, alle übrigen
// weiter mit den Instanz-Figuren aus js/pedestrians.js. Nur Stufe „voll“, three.js als ES-Modul; ?people=0 schaltet ab.
'use strict';

const PEOPLE = {
  max: 40,            // animierte Figuren gleichzeitig (bis 05.12.2026: 24)
  near: 40, release: 45,   // (bis 05.12.2026: 25/29) ab hier echte Figur, ab release wieder Instanz-Figur (kein Flackern an der Grenze)
  lod0: 12,           // bis hier volle Fassung, dahinter lod1 (2.500 Dreiecke)
  fade: 0.25,         // Überblenden zwischen Bewegungen (s)
  // beim Start geladen (vor game.js); die übrigen lädt PeopleModels.more() nach dem Start im Hintergrund nach
  boot: ['Female_Adult_01', 'Male_Adult_01', 'Male_Child_01', 'Male_Adult_06'],   // + Spielfigur (Leon)
  later: ['Female_Adult_02', 'Male_Adult_02', 'Female_Child_01', 'Female_Adult_04', 'Male_Adult_03', 'Business_Female_01',
    'Female_Adult_05', 'Male_Adult_06', 'Male_Child_02', 'Female_Adult_06', 'Male_Adult_08', 'Business_Male_04', 'Female_Adult_09',
    'Male_Adult_14', 'Female_Child_02', 'Female_Adult_13', 'Male_Adult_16', 'Sports_Female_02', 'Female_Adult_17', 'Male_Adult_18'],
  laterDelay: 6000,   // ms nach dem Laden der ersten Figuren, bevor nachgeladen wird
  // Polizei (Aufnäher in bench/peopleprep.html auf „POLIZEI“ umgemalt): Streife und ab 4 Sternen SEK; werden als Erste
  // nachgeladen und nicht als Passanten benutzt
  police: ['Police_Male_01', 'Police_Male_03', 'Police_Male_07'], swat: 'Police_Male_02',
  // Spielfigur und Story-Figuren (STORY_CAST in js/story-dialogue.js) → Modell. Die Hauptfiguren (reserved) kommen nicht
  // als Passanten vor; Nebenfiguren teilen sich Modelle mit Passanten, solange es nicht mehr Männer-Modelle gibt
  cast: {
    leon: 'Male_Adult_06', max: 'Male_Adult_18', voss: 'Male_Adult_03', sarah: 'Sports_Female_02', tobi: 'Male_Adult_08',
    erwin: 'Male_Adult_14', gundermann: 'Female_Adult_02', kraus: 'Male_Adult_14', lenz: 'Business_Female_01',
    gul: 'Female_Adult_05', rocco: 'Male_Adult_02', dragan: 'Business_Male_04', brandt: 'Male_Adult_03',
    hellmuth: 'Business_Male_04', hofmann: 'Male_Adult_01', kessler: 'Male_Adult_16', roth: 'Female_Adult_04',
    hessler: 'Male_Adult_14', wache: 'Male_Adult_18',
  },
  reserved: ['Male_Adult_06', 'Male_Adult_18', 'Male_Adult_03', 'Sports_Female_02', 'Male_Adult_08'],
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
    if (!police && !PEOPLE.reserved.includes(name)) (isChild(name) ? this.children : this.adults).push(name);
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

// Blockfiguren (Player aus js/player.js: Spielfigur, Story-Figuren, Polizisten) mit Rocketbox-Figur: die Blockfigur bleibt
// für Lage, Kollision und Spiellogik; ihre Teile werden versteckt und die echte Figur hängt als Kind an ihrer Gruppe.
// Bewegung aus dem Zustand der Blockfigur (moveSpeed, onGround, swimming, pose.aim/pitch/swing, weapon), in zwei
// Schichten: Unterkörper (Becken, Beine) läuft, Oberkörper (Rücken, Kopf, Arme) läuft mit oder zielt. Aufruf je Bild aus
// Player.sync(); liegende Figuren (rbDown, js/police.js) rufen pose() selbst.
const UPPER = new Set(['Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  ...['L', 'R'].flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand'].map(b => s + '_' + b))]);
const RealLook = {
  parts: {},
  // Teil-Clip: nur Oberkörper ('U') oder nur Unterkörper ('L')
  part(name, side) {
    const k = side + ':' + name;
    if (this.parts[k]) return this.parts[k];
    const c = PeopleModels.clips[name]; if (!c) return null;
    const tr = c.tracks.filter(t => UPPER.has(t.name.split('.')[0]) === (side === 'U'));
    return (this.parts[k] = new THREE.AnimationClip(k, c.duration, tr));
  },
  can(key) { return PeopleModels.ready && !!PeopleModels.figs[key]; },
  // Figur vormerken: wird angezogen, sobald das Modell geladen ist (Player.sync ruft dress nach)
  want(fig, key) { if (PeopleModels.on()) fig.rbWant = key; },
  dress(fig, key) {
    if (!this.can(key)) return false;
    if (fig.rb) this.undress(fig);
    const root = PeopleModels.SU.clone(PeopleModels.figs[key]), meshes = {};
    root.traverse(o => { if (o.isSkinnedMesh) meshes[o.name] = o; });
    const hidden = [];
    for (const c of fig.group.children) if (c.visible) { c.visible = false; hidden.push(c); }
    fig.group.add(root);
    fig.rb = { key, root, meshes, mixer: new THREE.AnimationMixer(root), acts: {}, w: {}, hidden, hand: root.getObjectByName('R_Hand'),
      gun: null, gunId: null, loco: null, t: performance.now() };
    fig.rbWant = null;
    return true;
  },
  undress(fig) {
    const s = fig.rb; if (!s) return;
    s.mixer.stopAllAction(); fig.group.remove(s.root);
    if (s.gun && s.gun.parent) s.gun.parent.remove(s.gun);
    for (const c of s.hidden) c.visible = true;
    fig.rb = null;
  },
  // Lage einer Waffe in der Hand: aus der Zielhaltung (Pistol_Aim_Neutral, Blick nach +z) so, dass der Lauf nach vorn zeigt
  grip() {
    if (this._grip) return this._grip;
    const c = PeopleModels.SU.clone(PeopleModels.figs[Object.keys(PeopleModels.figs)[0]]);
    const mx = new THREE.AnimationMixer(c), clip = PeopleModels.clips.Pistol_Aim_Neutral;
    if (clip) { mx.clipAction(clip).play(); mx.update(0); }
    c.updateMatrixWorld(true);
    const qh = c.getObjectByName('R_Hand').getWorldQuaternion(new THREE.Quaternion()), inv = qh.clone().invert();
    return (this._grip = { q: inv, p: new THREE.Vector3(-0.01, -0.035, 0.085).applyQuaternion(inv) });
  },
  act(s, clip) {
    let a = s.acts[clip.name];
    if (!a) { a = s.acts[clip.name] = s.mixer.clipAction(clip); a.setEffectiveWeight(0); s.w[clip.name] = 0; }
    return a;
  },
  // Ziele: { Clipname: Gewicht }; alle übrigen blenden aus. Gewichte folgen mit fade s, ausgeblendete werden angehalten
  blend(s, tgt, dt, fade = 0.2) {
    const k = Math.min(1, dt / fade);
    for (const name in s.acts) {
      const a = s.acts[name], want = tgt[name] || 0;
      let w = s.w[name]; w += (want - w) * (fade <= 0 ? 1 : k); if (Math.abs(w - want) < 0.01) w = want;
      s.w[name] = w;
      if (w <= 0 && want <= 0) { if (a.isRunning()) a.stop(); continue; }
      if (!a.isRunning()) a.play();
      a.setEffectiveWeight(w);
    }
  },
  pose(fig) {
    const s = fig.rb; if (!s) return;
    const now = performance.now(), dt = Math.min(0.1, (now - s.t) / 1000); s.t = now;
    const P = fig.pose || {}, mv = fig.moveSpeed || 0, sp = PeopleModels.speed, tgt = {};
    // Waffe in die Hand (gleiches Modell wie bei der Blockfigur)
    if (fig.weapon !== s.gunId) {
      if (s.gun && s.gun.parent) s.gun.parent.remove(s.gun);
      s.gun = null; s.gunId = fig.weapon;
      const g = fig.weapon && s.hand && typeof weaponModel === 'function' ? weaponModel(fig.weapon) : null;
      if (g) { const o = this.grip(); g.position.copy(o.p); g.quaternion.copy(o.q); s.hand.add(g); s.gun = g; }
    }
    s.root.rotation.x = 0; s.root.position.set(0, 0, 0);
    if (fig.swimming) this.swimPlace(fig, s);
    let loco, ts = 1, once = null, full = null;
    if (fig.rbDown) full = 'Death01';
    else if (fig.swimming) loco = mv > 0.3 ? 'Swim_Fwd' : 'Swim_Idle';
    else if (!fig.onGround) loco = 'Jump';
    else if (mv > 6) { loco = 'Sprint'; ts = mv / (sp.Sprint || 3.2); }
    else if (mv > 2.3) { loco = 'Jog_Fwd'; ts = mv / (sp.Jog_Fwd || 2.47); }
    else if (mv > 0.3) { loco = 'Walk'; ts = mv / (sp.Walk || 0.93); }
    else loco = fig.rbTalk ? 'Idle_Talking' : fig.rbIdle || 'Idle';
    ts = Math.max(0.6, Math.min(1.8, ts));
    if (full) {
      for (const side of ['U', 'L']) { const a = this.act(s, this.part(full, side)); if (!s.w[a.getClip().name]) { a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } tgt[a.getClip().name] = 1; }
      this.blend(s, tgt, dt, 0.12); s.mixer.update(dt); this.lod(fig, s); if (s.gun) s.gun.visible = false; return;
    }
    // Fortbewegung: Ober- und Unterkörper gleichzeitig starten (gleiche Zeit, gleiches Tempo)
    const lo = this.act(s, this.part(loco, 'L')), up = this.act(s, this.part(loco, 'U'));
    if (s.loco !== loco) {
      const t0 = s.loco ? 0 : Math.random() * lo.getClip().duration;
      for (const a of [lo, up]) { a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.time = t0; a.play(); }
      s.loco = loco;
    }
    lo.timeScale = up.timeScale = ts;
    tgt[lo.getClip().name] = 1;
    // Oberkörper: Zielen (Höhe aus pose.pitch: Up/Neutral/Down), Schlag (pose.swing 1 → 0) oder mitlaufen
    let upW = 1;
    if (P.aim > 0 && !fig.swimming) {
      const p = Math.max(-1, Math.min(1, (P.pitch || 0) / 1.4));   // Aim_Up/Down zeigen ≈ 70° nach oben/unten
      const W = { Pistol_Aim_Up: Math.max(0, p), Pistol_Aim_Down: Math.max(0, -p) }; W.Pistol_Aim_Neutral = 1 - W.Pistol_Aim_Up - W.Pistol_Aim_Down;
      for (const n in W) { const a = this.act(s, this.part(n, 'U')); a.setLoop(THREE.LoopRepeat, Infinity); tgt[a.getClip().name] = W[n]; }
      upW = 0;
    } else if (P.swing > 0) {
      const a = this.act(s, this.part('Punch_Cross', 'U'));
      a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.time = (1 - P.swing) * a.getClip().duration * 0.999;
      tgt[a.getClip().name] = 1; upW = 0;
    }
    tgt[up.getClip().name] = upW;
    this.blend(s, tgt, dt, 0.15);
    s.mixer.update(dt);
    if (s.gun) s.gun.visible = P.aim > 0 || P.swing > 0 || fig.weapon === 'bat';
    this.lod(fig, s);
  },
  // im Wasser: die Blockfigur kippt beim Kraulen um die Hüfte (Player.sync); die echte Figur bleibt aufrecht (Swim_Fwd liegt
  // selbst waagrecht) und sitzt fest zum Wasserspiegel (Kopf über Wasser)
  swimPlace(fig, s) {
    const p = fig.swimPitch || 0, H = fig.heading, c = SWIM.pivot, sp = Math.sin(p) * c, k = Math.min(1, p / SWIM.pitch);
    const wl = fig.waterLevel !== null && fig.waterLevel !== undefined ? fig.waterLevel : fig.y + SWIM.tread;
    // Quaternius-Schwimmclips haben den Wasserspiegel schon eingebaut (Höhe 0 der Figur ≈ Oberfläche, Kopf knapp darüber)
    const h = -0.05 + 0.12 * k, gy = fig.y + c - Math.cos(p) * c;
    const v = new THREE.Vector3(Math.sin(H) * sp, wl + h - gy, Math.cos(H) * sp);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -H).applyAxisAngle(new THREE.Vector3(1, 0, 0), -p);
    s.root.position.copy(v); s.root.rotation.x = -p;
  },
  lod(fig, s) {
    if (!s.meshes.lod0 || !s.meshes.lod1) return;
    const cam = window.game && window.game.camera, near = !cam || Math.hypot(cam.position.x - fig.x, cam.position.z - fig.z) < PEOPLE.lod0;
    s.meshes.lod0.visible = near; s.meshes.lod1.visible = !near;
  },
};
window.RealLook = RealLook;

// Polizisten zu Fuß (js/police.js): Streife zufällig, ab 4 Sternen SEK; Pistole wie die Blockfigur (setWeapon)
const PoliceLook = {
  on() { return PeopleModels.ready && PEOPLE.police.some(n => PeopleModels.figs[n]); },
  dress(fig, swat) {
    const avail = PEOPLE.police.filter(n => PeopleModels.figs[n]);
    const key = swat && PeopleModels.figs[PEOPLE.swat] ? PEOPLE.swat : avail[Math.floor(Math.random() * avail.length)];
    if (!key) return false;
    fig.rbIdle = 'Pistol_Idle';
    return RealLook.dress(fig, key);
  },
  // liegend (Blockfigur wird nicht mehr aktualisiert): Death01 selbst weiterspielen
  pose(fig, dt, down) { if (down) fig.rbDown = true; RealLook.pose(fig); },
  // umgefallen: die Blockfigur wird in js/police.js gekippt, die echte Figur fällt selbst – Kippen zurücknehmen
  down(fig) {
    if (!fig.rb) return;
    fig.group.rotation.x = 0; fig.group.position.y = fig.y; fig.rbDown = true;
    RealLook.pose(fig);
  },
  undress(fig) { RealLook.undress(fig); },
};
window.PoliceLook = PoliceLook;
