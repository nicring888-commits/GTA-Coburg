// Oberfläche: Minikarte, Stadtplan mit Schnellreise, Anzeigen, Hinweise, Ortsschilder in der Welt.
'use strict';

// Farben der Orte auf Minikarte und Stadtplan
const PLACE_COLOR = { job: '#ffb020', spray: '#38d97a', dealer: '#ff9a2e', shop: '#2ed3c6', flat: '#b57cff', home: '#e9b949', mycar: '#ffe066', food: '#ff8a3d', store: '#ff5fa2', guns: '#e2463f', story: '#ffd23a', storyTarget: '#ffe14d' };

class UI {
  constructor(world) {
    this.world = world;
    this.$ = id => document.getElementById(id);
    this.mini = this.$('minimap');
    this.miniCtx = this.mini.getContext('2d');
    this.big = this.$('bigmap');
    this.bigCtx = this.big.getContext('2d');
    this.mapOpen = false;
    this.view = null;     // Ausschnitt des großen Plans {cx, cz, scale}
    this.toastTimer = 0;
    this.landmarks = this.findLandmarks();
  }

  findLandmarks() {
    const P = this.world.data.pois;
    const find = re => P.find(p => re.test(p.n));
    const station = this.world.data.buildings.filter(b => b.t === 'train_station')
      .sort((a, b) => Math.abs(U.polyArea(b.p)) - Math.abs(U.polyArea(a.p)))[0];
    const centroid = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return { x: x / (p.length / 2), z: z / (p.length / 2) }; };
    const list = [
      ['Marktplatz', { x: 0, z: 0 }],
      ['Rathaus', find(/^Rathaus$/)],
      ['Stadtkirche St. Moriz', find(/Sankt Moriz|St\.? Moriz|Morizkirche/)],
      ['Schloss Ehrenburg', find(/Ehrenburg/)],
      ['Landestheater', find(/Landestheater/)],
      ['Hofgarten', find(/^Hofgarten$/)],
      ['Veste Coburg', find(/Kunstsammlungen der Veste/) || find(/Veste Coburg/)],
      ['Albertsplatz', find(/Albertsplatz/)],
      ['Kongresshaus Rosengarten', find(/Kongresshaus Rosengarten/)],
      ['Bahnhof', station && centroid(station.p)],
      ['Bismarckturm', find(/Bismarckturm/)],
      ['Hexenturm', find(/Hexenturm/)],
    ];
    const out = list.filter(l => l[1]).map(([name, p]) => ({ name, x: p.x, z: p.z }));
    // Landkreis: Städte, Märkte und Sehenswürdigkeiten
    const R = this.world.region;
    if (R) {
      const findR = (re, k) => R.places.find(p => re.test(p.n) && (!k || k.test(p.k)));
      const towns = [
        ['Rödental', /^Rödental$/], ['Neustadt bei Coburg', /^Neustadt bei Coburg$/], ['Bad Rodach', /^Bad Rodach$/],
        ['Seßlach', /^Seßlach$/], ['Sonnefeld', /^Sonnefeld$/], ['Ebersdorf bei Coburg', /^Ebersdorf b(ei|\.) Coburg$/],
        ['Dörfles-Esbach', /^Dörfles-Esbach$/], ['Untersiemau', /^Untersiemau$/], ['Großheirath', /^Großheirath$/],
        ['Ahorn', /^Ahorn$/], ['Meeder', /^Meeder$/], ['Lautertal (Tiefenlauter)', /^Tiefenlauter$/], ['Weitramsdorf', /^Weitramsdorf$/],
        ['Grub am Forst', /^Grub am Forst$/], ['Niederfüllbach', /^Niederfüllbach$/], ['Weidhausen', /^Weidhausen b(ei|\.) Coburg$/],
        ['Itzgrund (Kaltenbrunn)', /^Kaltenbrunn$/], ['Frohnlach', /^Frohnlach$/],
      ];
      const sights = [
        ['Schloss Rosenau', /^Schloss Rosenau$/], ['Schloss Callenberg', /^Schloss Callenberg$/], ['Schloss Hohenstein', /Hohenstein/],
        ['Schloss Tambach', /^Schloss Tambach$/], ['Wildpark Tambach', /Wildpark Schloss Tambach|Wildpark Tambach/],
        ['Goldbergsee', /^Goldbergsee$/], ['Froschgrundsee', /^Froschgrundsee$/], ['Muppberg', /^Muppberg$/],
        ['Schloss Ahorn', /^Schloss Ahorn$/], ['Thermalbad Bad Rodach', /ThermeNatur|Thermalbad/],
      ];
      const seen = new Set(out.map(l => l.name));
      for (const [name, re] of towns.concat(sights)) {
        const p = findR(re);
        if (p && !seen.has(name)) { out.push({ name, x: p.x, z: p.z, region: true }); seen.add(name); }
      }
    }
    return out;
  }

  // Schwebende Ortsschilder über den Sehenswürdigkeiten
  addLabels(scene) {
    this.labels = [];
    for (const l of this.landmarks) {
      const cv = document.createElement('canvas');
      const ctx = cv.getContext('2d');
      ctx.font = '600 44px Segoe UI, sans-serif';
      const w = Math.ceil(ctx.measureText(l.name).width) + 48;
      cv.width = w; cv.height = 76;
      ctx.font = '600 44px Segoe UI, sans-serif';
      ctx.fillStyle = 'rgba(18,22,30,0.78)';
      const r = 18;
      ctx.beginPath(); ctx.roundRect(0, 0, w, 76, r); ctx.fill();
      ctx.fillStyle = '#e9b949'; ctx.fillRect(18, 62, w - 36, 4);
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(l.name, 24, 36);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
      const b = this.world.insideBuilding(l.x, l.z, 0);
      const ground = this.world.heightAt(l.x, l.z);
      sp.position.set(l.x, Math.max(b ? b.top + 6 : ground + 14, ground + 14), l.z);
      sp.scale.set(w / 76 * 4, 4, 1);
      sp.userData.base = sp.scale.clone();
      scene.add(sp);
      this.labels.push(sp);
    }
  }

  // weitere Schilder (Rennen, Läden) mit derselben Größenanpassung
  addLabel(sp, scene) {
    sp.userData.base = sp.scale.clone();
    scene.add(sp);
    (this.labels || (this.labels = [])).push(sp);
  }

  removeLabel(sp) {
    const i = this.labels.indexOf(sp);
    if (i >= 0) this.labels.splice(i, 1);
    sp.parent && sp.parent.remove(sp);
  }

  updateLabels(cam) {
    if (!this.labels) return;
    for (const sp of this.labels) {
      const d = cam.position.distanceTo(sp.position);
      // near: ab welcher Nähe das Schild verschwindet (Standard 12 m); minScale: kleinste Größe aus der Nähe
      sp.visible = !sp.userData.hidden && d < (sp.userData.range || 900) && d > (sp.userData.near ?? 12);
      const f = U.clamp(d / 120, sp.userData.minScale || 0.6, 4);
      sp.scale.copy(sp.userData.base).multiplyScalar(f);
    }
  }

  setLocation(street, mode) {
    if (street !== this._street) { this.$('loc-street').textContent = street; this._street = street; }
    if (mode !== this._mode) { this.$('loc-mode').textContent = mode; this._mode = mode; }
  }

  setSpeed(kmh, gear, visible) {
    this.$('speedo').classList.toggle('hidden', !visible);
    if (!visible) return;
    const v = Math.round(kmh);
    if (v !== this._v) { this.$('speed-val').textContent = v; this._v = v; }
    if (gear !== this._g) { this.$('gear').textContent = gear; this._g = gear; }
  }

  setPrompt(text) {
    const el = this.$('prompt');
    if (!text) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    if (el.innerHTML !== text) el.innerHTML = text;
  }

  toast(text, secs = 2.5) {
    const el = this.$('toast');
    el.textContent = text; el.classList.remove('hidden');
    this.toastTimer = secs;
  }

  tick(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.$('toast').classList.add('hidden');
    }
    if (this.bigTimer > 0) {
      this.bigTimer -= dt;
      if (this.bigTimer <= 0) this.$('bigmsg').classList.add('hidden');
    }
  }

  // ---------- Minikarte ----------
  drawMinimap(px, pz, heading, camYaw, cars, speed, extra = {}) {
    const ctx = this.miniCtx, W = this.mini.width, H = this.mini.height;
    const w = this.world, S = w.mapScale, B = w.bounds;
    const metersAcross = 300 + Math.min(Math.abs(speed), 40) * 9;
    const k = W / metersAcross; // Pixel pro Meter auf der Minikarte
    const rot = camYaw - Math.PI;
    ctx.save();
    ctx.fillStyle = '#d9d3c5'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rot);
    ctx.scale(k, k);
    ctx.translate(-px, -pz);
    ctx.imageSmoothingEnabled = true;
    const RM = w.regionMap, outside = w.region && !w.inCoreRect(px, pz);
    if (RM && !outside) {
      const L = w.limits;
      ctx.drawImage(RM.canvas, L.minX, L.minZ, RM.canvas.width / RM.scale, RM.canvas.height / RM.scale);
    }
    ctx.drawImage(w.mapCanvas, B.minX, B.minZ, w.mapCanvas.width / S, w.mapCanvas.height / S);
    // Umland: Häuser und Straßen der gebauten Kacheln scharf darüber
    if (outside) w.region.drawNear(ctx, px, pz, metersAcross * 0.75, k);
    // Rennstrecke
    const race = extra.race;
    if (race) {
      ctx.strokeStyle = 'rgba(255,196,0,0.85)'; ctx.lineWidth = 5 / k; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < race.path.length; i += 2) i ? ctx.lineTo(race.path[i], race.path[i + 1]) : ctx.moveTo(race.path[0], race.path[1]);
      ctx.stroke();
    }
    // Story: Route zum Missionsziel (js/story-core.js)
    if (extra.route && !race) {
      const rp = extra.route.path;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(20,10,30,0.55)'; ctx.lineWidth = 8 / k;
      ctx.beginPath(); for (let i = 0; i < rp.length; i += 2) i ? ctx.lineTo(rp[i], rp[i + 1]) : ctx.moveTo(rp[0], rp[1]); ctx.stroke();
      ctx.strokeStyle = 'rgba(194,123,255,0.95)'; ctx.lineWidth = 4.5 / k; ctx.stroke();
    }
    // Navi: Route zum Wegpunkt oder Jobziel (js/navi.js)
    const NV = extra.navi;
    if (NV && NV.path && !race) this.drawRoute(ctx, NV.path, NV.color, k);
    // andere Autos
    ctx.fillStyle = '#3b6fd1';
    for (const c of cars) if (c.kind !== 'police') { ctx.beginPath(); ctx.arc(c.x, c.z, 3.2 / k * 0.9, 0, 6.283); ctx.fill(); }
    ctx.restore();

    // Markierungen in Bildschirmkoordinaten, ferne am Rand festgehalten
    const cr = Math.cos(rot), sr = Math.sin(rot), R = W / 2 - 9;
    const blip = (x, z, color, size, clamp, shape) => {
      const dx = (x - px) * k, dz = (z - pz) * k;
      let sx = dx * cr - dz * sr, sy = dx * sr + dz * cr;
      const d = Math.hypot(sx, sy);
      if (d > R) { if (!clamp) return; sx *= R / d; sy *= R / d; }
      ctx.fillStyle = color; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (shape === 'sq') ctx.rect(W / 2 + sx - size, H / 2 + sy - size, size * 2, size * 2);
      else ctx.arc(W / 2 + sx, H / 2 + sy, size, 0, 6.283);
      ctx.fill(); ctx.stroke();
    };
    for (const c of cars) if (c.kind === 'police') blip(c.x, c.z, '#2a5bd7', 3.5, false);
    for (const p of extra.places || []) blip(p.x, p.z, PLACE_COLOR[p.type] || '#fff', p.type === 'flat' ? 3.5 : p.type === 'storyTarget' ? 6.5 : 5, p.type !== 'flat', p.type === 'mycar' || p.type === 'storyTarget' ? 'dot' : 'sq');
    if (NV && !race) blip(NV.x, NV.z, NV.color, 6.5, true);
    if (!race) for (const r of extra.raceStarts || []) blip(r.x, r.z, '#3aa0ff', 5, true, 'sq');
    if (race) {
      for (const c of race.rivals) blip(c.x, c.z, '#ffffff', 4, false);
      if (race.cp) blip(race.cp.x, race.cp.z, '#ffd23a', 6.5, true);
    }
    const blink = Math.floor(performance.now() / 250) % 2;
    for (const c of extra.police || []) blip(c.x, c.z, blink ? '#ff3030' : '#2a6bff', 5, !!extra.wanted);
    for (const o of extra.officers || []) blip(o.x, o.z, '#2a6bff', 3, false);
    // Mehrspieler: andere Spieler in ihrer Farbe, ferne am Rand
    for (const p of extra.players || []) blip(p.x, p.z, p.color, 5.5, true);

    // Spieler-Pfeil
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rot - heading + Math.PI);
    ctx.fillStyle = '#e9b949'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    this.$('compass').style.transform = `rotate(${rot}rad)`;
    this.$('minimap-wrap').classList.toggle('alarm', !!extra.wanted);
  }

  drawRoute(ctx, p, color, k) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i < p.length; i += 2) i ? ctx.lineTo(p[i], p[i + 1]) : ctx.moveTo(p[0], p[1]);
    ctx.strokeStyle = 'rgba(8,20,34,0.6)'; ctx.lineWidth = 8 / k; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 4.5 / k; ctx.stroke();
  }

  // ---------- Spielstand-Anzeigen ----------
  setMoney(m) {
    if (m === this._money) return;
    this._money = m;
    const cents = Math.abs(m - Math.round(m)) > 0.004;
    this.$('money').textContent = '€ ' + m.toLocaleString('de-DE', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 });
  }

  setWanted(stars, flashing) {
    const key = stars + (flashing ? 'f' : '');
    if (key === this._wanted) return;
    this._wanted = key;
    const el = this.$('stars');
    el.innerHTML = [1, 2, 3, 4, 5].map(i => `<span class="${i <= stars ? 'on' : ''}">★</span>`).join('');
    el.classList.toggle('flash', !!flashing && stars > 0);
  }

  setBars(hp, carHp) {
    this.$('hp-bar').style.width = U.clamp(hp, 0, 100) + '%';
    this.$('hp-bar').classList.toggle('low', hp < 30);
    this.$('car-row').classList.toggle('hidden', carHp === null);
    if (carHp !== null) {
      this.$('car-bar').style.width = U.clamp(carHp, 0, 100) + '%';
      this.$('car-bar').classList.toggle('low', carHp < 30);
    }
  }

  setBust(f) {
    this.$('bust').classList.toggle('hidden', f <= 0.01);
    this.$('bust-bar').style.width = Math.round(f * 100) + '%';
  }

  // Große Meldung in der Bildmitte
  bigMessage(text, secs = 2, color = '#fff', sub = '') {
    const el = this.$('bigmsg');
    el.innerHTML = `<div class="bm-main" style="color:${color}">${text}</div>${sub ? `<div class="bm-sub">${sub}</div>` : ''}`;
    el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    this.bigTimer = secs;
  }

  // ---------- Großer Stadtplan ----------
  openMap(px, pz, onTravel, extra = {}) {
    this.mapOpen = true;
    this.mapExtra = extra;
    this.onTravel = onTravel;
    this.$('map-overlay').classList.remove('hidden');
    const wrap = this.$('map-canvas-wrap');
    this.big.width = wrap.clientWidth * devicePixelRatio;
    this.big.height = wrap.clientHeight * devicePixelRatio;
    const B = this.world.bounds, L = this.world.limits;
    if (!this.view) {
      // Start auf die Innenstadt, herauszoomen bis zum ganzen Landkreis
      const fit = Math.min(this.big.width / (B.maxX - B.minX), this.big.height / (B.maxZ - B.minZ));
      const all = Math.min(this.big.width / (L.maxX - L.minX), this.big.height / (L.maxZ - L.minZ));
      this.view = { cx: (B.minX + B.maxX) / 2, cz: (B.minZ + B.maxZ) / 2, scale: fit, min: all * 0.9 };
    }
    // außerhalb der Innenstadt auf den Spieler zentrieren
    if (this.world.region && !this.world.inCoreRect(px, pz)) {
      this.view.cx = px; this.view.cz = pz; this.view.scale = Math.min(this.view.scale, 0.35);
    }
    this.player = { x: px, z: pz };
    if (!this._mapBound) this.bindMap();
    const ul = this.$('landmarks');
    ul.innerHTML = '';
    const ex = this.mapExtra;
    this.$('map-tip').textContent = 'Klick = Wegpunkt mit Navigation setzen · Klick auf den Wegpunkt = löschen';
    const entries = this.landmarks.map(l => ({ ...l, cls: '' }))
      .concat((ex.raceStarts || []).map(r => ({ name: 'Rennen: ' + r.name, x: r.x, z: r.z, cls: 'race' })))
      .concat((ex.places || []).map(p => ({ name: p.name, x: p.x, z: p.z, cls: p.type })));
    this.mapPoints = entries;
    this.drawTarget();
    for (const l of entries) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.textContent = l.name;
      btn.className = l.cls;
      btn.onclick = () => this.pickTarget(l.x, l.z, l.name);
      li.appendChild(btn); ul.appendChild(li);
    }
    this.drawBigMap();
  }

  // Wegpunkt setzen (Klick auf Karte oder Liste); auf den vorhandenen geklickt: löschen
  pickTarget(x, z, name) {
    const N = this.navi, r = 14 * devicePixelRatio / this.view.scale;
    if (!N) return;
    if (!name) {
      if (N.user && Math.hypot(N.user.x - x, N.user.z - z) < r) { N.clear(); this.afterTarget(); return; }
      // auf ein Symbol geklickt: genau diesen Ort nehmen
      let best = null, bd = r;
      for (const l of this.mapPoints || []) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd) { bd = d; best = l; } }
      if (best) { x = best.x; z = best.z; name = best.name; }
    }
    N.set(x, z, name);
    this.afterTarget();
  }
  afterTarget() {
    const P = this.mapExtra.me || { ...this.player, drive: false };
    this.navi.refresh(P.x, P.z, P.drive, P.heading);
    this.drawTarget(); this.drawBigMap();
  }
  // Kasten „Wegpunkt“ über der Liste: Entfernung, Schnellreise, löschen
  drawTarget() {
    const box = this.$('map-target'), N = this.navi, ex = this.mapExtra;
    if (!box || !N) return;
    const U0 = N.user, T = N.target;
    box.innerHTML = '';
    const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; box.appendChild(e); return e; };
    if (N.job) add('p', 'Auftrag: ' + N.job.name, 'mt-job');
    if (!U0) { if (!N.job) add('p', 'Noch kein Wegpunkt gesetzt.', 'muted'); return; }
    add('b', U0.name);
    const R = T === U0 && N.route;
    add('p', R ? `${N.dist(R.len)}${(ex.me || {}).drive ? ' · ' + Math.max(1, Math.round(R.time / 60)) + ' min' : ' Fußweg'}` : `${N.dist(Math.hypot(U0.x - this.player.x, U0.z - this.player.z))} Luftlinie`, 'muted');
    const go = add('button', 'Schnellreise', 'mt-go'), del = add('button', 'Löschen', 'mt-del');
    go.disabled = !!ex.locked;
    if (ex.locked) add('p', ex.locked, 'mt-lock');
    go.onclick = () => { const w = N.user; N.clear(); this.onTravel(w.x, w.z, w.name === 'Wegpunkt' ? null : w.name); };
    del.onclick = () => { N.clear(); this.afterTarget(); };
  }

  closeMap() {
    this.mapOpen = false;
    this.$('map-overlay').classList.add('hidden');
  }

  bindMap() {
    this._mapBound = true;
    let drag = null;
    const toWorld = (e) => {
      const r = this.big.getBoundingClientRect();
      const sx = (e.clientX - r.left) * devicePixelRatio, sy = (e.clientY - r.top) * devicePixelRatio;
      const v = this.view;
      return { x: v.cx + (sx - this.big.width / 2) / v.scale, z: v.cz + (sy - this.big.height / 2) / v.scale };
    };
    this.big.addEventListener('mousedown', e => { drag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cz: this.view.cz, moved: false }; });
    window.addEventListener('mousemove', e => {
      if (!drag || !this.mapOpen) return;
      const dx = (e.clientX - drag.x) * devicePixelRatio, dy = (e.clientY - drag.y) * devicePixelRatio;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      this.view.cx = drag.cx - dx / this.view.scale; this.view.cz = drag.cz - dy / this.view.scale;
      this.drawBigMap();
    });
    window.addEventListener('mouseup', e => {
      if (!drag || !this.mapOpen) { drag = null; return; }
      if (!drag.moved && e.target === this.big) { const p = toWorld(e); this.pickTarget(p.x, p.z, null); }
      drag = null;
    });
    // Touch: ein Finger verschiebt/tippt = Wegpunkt, zwei Finger zoomen
    const tp = new Map();
    let pinch = 0, tdrag = null;
    this.big.style.touchAction = 'none';
    this.big.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      tp.set(e.pointerId, e);
      if (tp.size === 1) tdrag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cz: this.view.cz, moved: false };
      else { tdrag = null; const [a, b] = [...tp.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    });
    this.big.addEventListener('pointermove', e => {
      if (!tp.has(e.pointerId)) return;
      tp.set(e.pointerId, e);
      if (tp.size >= 2) {
        const [a, b] = [...tp.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch) { this.view.scale = U.clamp(this.view.scale * d / pinch, this.view.min, 4); this.drawBigMap(); }
        pinch = d;
      } else if (tdrag) {
        const dx = (e.clientX - tdrag.x) * devicePixelRatio, dy = (e.clientY - tdrag.y) * devicePixelRatio;
        if (Math.abs(dx) + Math.abs(dy) > 10) tdrag.moved = true;
        if (tdrag.moved) { this.view.cx = tdrag.cx - dx / this.view.scale; this.view.cz = tdrag.cz - dy / this.view.scale; this.drawBigMap(); }
      }
    });
    const tend = e => {
      if (!tp.has(e.pointerId)) return;
      tp.delete(e.pointerId);
      if (e.type === 'pointerup' && tdrag && !tdrag.moved && tp.size === 0) {
        const p = toWorld(e); this.pickTarget(p.x, p.z, null);
      }
      if (tp.size === 0) tdrag = null;
      pinch = 0;
    };
    this.big.addEventListener('pointerup', tend); this.big.addEventListener('pointercancel', tend);
    this.big.addEventListener('wheel', e => {
      e.preventDefault();
      const before = toWorld(e);
      this.view.scale = U.clamp(this.view.scale * (e.deltaY < 0 ? 1.25 : 1 / 1.25), this.view.min, 4);
      const after = toWorld(e);
      this.view.cx += before.x - after.x; this.view.cz += before.z - after.z;
      this.drawBigMap();
    }, { passive: false });
    this.$('map-close').onclick = () => this.closeMap();
  }

  drawBigMap() {
    const ctx = this.bigCtx, W = this.big.width, H = this.big.height, v = this.view;
    const w = this.world, S = w.mapScale, B = w.bounds;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2c3528'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(v.scale, 0, 0, v.scale, W / 2 - v.cx * v.scale, H / 2 - v.cz * v.scale);
    if (w.regionMap) {
      const L = w.limits, RM = w.regionMap;
      ctx.drawImage(RM.canvas, L.minX, L.minZ, RM.canvas.width / RM.scale, RM.canvas.height / RM.scale);
    }
    ctx.drawImage(w.mapCanvas, B.minX, B.minZ, w.mapCanvas.width / S, w.mapCanvas.height / S);
    const px = 1 / v.scale;
    // Ortsnamen im Landkreis (beim Herauszoomen nur die größeren)
    if (w.region) {
      ctx.textAlign = 'center';
      for (const p of w.region.places) {
        const big = p.k === 'town' || p.k === 'city', vil = p.k === 'village';
        if (!(big || (vil && v.scale > 0.06) || (/suburb|hamlet/.test(p.k) && v.scale > 0.25))) continue;
        if (w.inCoreRect(p.x, p.z) && v.scale > 0.3) continue;
        const fs = (big ? 15 : vil ? 12 : 10.5) * devicePixelRatio * px;
        ctx.font = `${big ? 700 : 600} ${fs}px Segoe UI, sans-serif`;
        ctx.lineWidth = 3 * devicePixelRatio * px; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.strokeText(p.n, p.x, p.z); ctx.fillStyle = big ? '#1d2430' : '#3b4150'; ctx.fillText(p.n, p.x, p.z);
      }
      ctx.textAlign = 'left';
    }
    ctx.font = `600 ${13 * devicePixelRatio * px}px Segoe UI, sans-serif`;
    for (const l of this.landmarks) {
      if (!l.region && v.scale < 0.12) continue; // Innenstadt-Ziele erst beim Hineinzoomen
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(l.x, l.z, 5 * devicePixelRatio * px, 0, 6.283); ctx.fill();
      ctx.lineWidth = 3 * devicePixelRatio * px; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(l.name, l.x + 8 * devicePixelRatio * px, l.z + 4 * devicePixelRatio * px);
      ctx.fillStyle = '#222'; ctx.fillText(l.name, l.x + 8 * devicePixelRatio * px, l.z + 4 * devicePixelRatio * px);
    }
    const ex = this.mapExtra || {};
    const icon = (x, z, color, label) => {
      const r = 7 * devicePixelRatio * px;
      ctx.fillStyle = color; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5 * devicePixelRatio * px;
      ctx.fillRect(x - r, z - r, r * 2, r * 2); ctx.strokeRect(x - r, z - r, r * 2, r * 2);
      ctx.lineWidth = 3 * devicePixelRatio * px; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(label, x + 10 * devicePixelRatio * px, z + 4 * devicePixelRatio * px);
      ctx.fillStyle = '#222'; ctx.fillText(label, x + 10 * devicePixelRatio * px, z + 4 * devicePixelRatio * px);
    };
    for (const r of ex.raceStarts || []) icon(r.x, r.z, '#3aa0ff', 'Rennen: ' + r.name);
    for (const p of ex.places || []) icon(p.x, p.z, p.color || PLACE_COLOR[p.type] || '#fff', p.name);
    // Navi: Route und Stecknadel
    const NV = this.navi && this.navi.mapInfo();
    if (NV) {
      if (NV.path) this.drawRoute(ctx, NV.path, NV.color, v.scale / devicePixelRatio);
      const r = 8 * devicePixelRatio * px;
      ctx.fillStyle = NV.color; ctx.strokeStyle = '#0b1420'; ctx.lineWidth = 2 * devicePixelRatio * px;
      ctx.beginPath(); ctx.arc(NV.x, NV.z - r * 2.2, r, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(NV.x, NV.z); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(NV.x, NV.z - r * 2.2, r * 0.38, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = '#e9b949'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2 * devicePixelRatio * px;
    ctx.beginPath(); ctx.arc(this.player.x, this.player.z, 8 * devicePixelRatio * px, 0, 6.283); ctx.fill(); ctx.stroke();
  }
}
