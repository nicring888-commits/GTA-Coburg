// Tutorial beim Start eines neuen Spiels (seit v3.34.0). Kleine Tafel oben links, ein Schritt nach dem anderen; jeder
// Schritt ist erledigt, sobald man ihn wirklich macht (umschauen, laufen, rennen, springen, Stadtplan …). Die Schritte
// zum Fahren kommen, wenn man das erste Mal an einem Auto steht bzw. einsteigt; der Hinweis zur Polizei bei der ersten
// Fahndung. Während Zwischensequenzen, Gesprächen und Menüs ruht die Tafel.
// Stand im Spielstand (save.tut), damit „Weiterspielen“ dort fortsetzt; Entf oder ✕ überspringt, abschaltbar unter
// Einstellungen → Allgemein → „Tutorial bei neuem Spiel“.
// G: Schnittstelle aus js/game.js (player, car, mode, cam, stars, story, cars, save, persist, toast).
'use strict';

class Tutorial {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.cur = null;      // laufender Schritt
    this.t = 0;           // Zeit im Schritt
    this.prog = 0;        // Fortschritt im Schritt (0 … 1)
    this.idle = 0;        // Pause zwischen zwei Schritten
    this.el = null;
  }

  // ---------- Tasten (eigene Belegung aus den Einstellungen) ----------
  k(code) {
    const S = window.Settings;
    return `<kbd>${S ? S.label(S.keyFor(code)) : code.replace(/^Key/, '')}</kbd>`;
  }
  get touch() { return document.body.classList.contains('touch'); }

  // ---------- Schritte ----------
  // foot: der Reihe nach zu Fuß; ctx: bei Gelegenheit (when), auch mitten in den Fuß-Schritten
  steps() {
    const T = this, k = c => T.k(c), touch = this.touch;
    const story = () => T.G.story();
    return {
      foot: [
        { id: 'look', title: 'Umschauen',
          text: () => touch ? 'Wische mit dem Finger über die <b>rechte Bildschirmhälfte</b>, um dich umzusehen.'
            : 'Bewege die <b>Maus</b>, um dich umzusehen.' + (document.pointerLockElement ? '' : '<br><small>Erst einmal ins Bild klicken, dann folgt die Kamera der Maus.</small>'),
          start() { this.a = T.G.cam.yaw; this.b = T.G.cam.pitch; this.sum = 0; },
          tick() { const c = T.G.cam; this.sum += Math.abs(c.yaw - this.a) + Math.abs(c.pitch - this.b); this.a = c.yaw; this.b = c.pitch; return this.sum / 1.6; } },
        { id: 'move', title: 'Laufen',
          text: () => touch ? 'Der <b>Stick links unten</b> bewegt Leon.' : `${k('KeyW')}${k('KeyA')}${k('KeyS')}${k('KeyD')} – laufen.`,
          start() { this.d = 0; this.p = T.pos(); },
          tick() { const p = T.pos(); if (T.G.mode() === 'walk') this.d += Math.min(2, Math.hypot(p.x - this.p.x, p.z - this.p.z)); this.p = p; return this.d / 12; } },
        { id: 'run', title: 'Rennen',
          text: () => touch ? 'Halte <b>»</b> gedrückt, während du läufst: Leon rennt.' : `${k('ShiftLeft')} halten, während du läufst: rennen.`,
          start() { this.s = 0; this.p = T.pos(); },
          tick(dt) {
            const p = T.pos(), v = Math.hypot(p.x - this.p.x, p.z - this.p.z) / Math.max(dt, 1e-3); this.p = p;
            const K = T.G.keys; if ((K.ShiftLeft || K.ShiftRight) && v > 2 && T.G.mode() === 'walk') this.s += dt;
            return this.s / 1.5;
          } },
        { id: 'jump', title: 'Springen',
          text: () => touch ? 'Tippe auf <b>⤒</b>: springen.' : `${k('Space')} – springen.`,
          tick(dt, P) { return P.Space && T.G.mode() === 'walk' ? 1 : 0; } },
        { id: 'goal', title: 'Dein Ziel', info: 9, need: () => !!story(),
          text: () => 'Die <b>gelbe Zeile</b> unten sagt dir, was zu tun ist. Den Weg zeigt die <b>Linie auf der Minikarte</b>, das Ziel ein gelber Lichtstrahl.' },
        { id: 'map', title: 'Stadtplan',
          text: () => touch ? 'Tippe auf <b>🗺</b>: der Stadtplan. Dort siehst du Ziele, Läden und Wohnungen und kannst schnell reisen.'
            : `${k('KeyM')} öffnet den <b>Stadtplan</b>: Ein Klick setzt einen <b>Wegpunkt</b> mit Navigation, daneben gibt es Schnellreise. ${k('KeyM')} oder <kbd>Esc</kbd> schließt ihn.`,
          tick(dt, P) { return P.KeyM ? 1 : 0; } },
        { id: 'journal', title: 'Tagebuch', need: () => !!story() && !touch,
          text: () => '<kbd>J</kbd> öffnet das <b>Tagebuch</b>: Missionen, Personen und was bisher geschah. <kbd>J</kbd> schließt es wieder.',
          tick() { const el = document.getElementById('st-journal'); return el && !el.classList.contains('hidden') ? 1 : 0; } },
        { id: 'pause', title: 'Pause und Hilfe', info: 10,
          text: () => touch ? 'Oben rechts <b>❚❚</b>: Pausenmenü mit Speichern, Laden und Einstellungen.'
            : `${k('KeyP')} oder <kbd>Esc</kbd>: <b>Pausenmenü</b> (Speichern, Laden, Einstellungen). <kbd>F1</kbd> zeigt alle Tasten.` },
      ],
      ctx: [
        { id: 'enter', title: 'Einsteigen', info: 14,
          when: () => T.footDone() && T.G.mode() === 'walk' && T.nearCar(6),
          text: () => touch ? 'Tippe auf <b>E</b>, um in das Auto zu steigen.' : `${k('KeyE')} – ins Auto steigen. So lässt sich auch ein fremdes Auto „ausleihen“.`,
          tick() { return T.G.mode() === 'drive' ? 1 : 0; } },
        { id: 'drive', title: 'Fahren',
          when: () => T.G.mode() === 'drive',
          text: () => touch ? 'Der <b>Stick</b> gibt Gas, bremst und lenkt.' : `${k('KeyW')} Gas · ${k('KeyS')} Bremse und rückwärts · ${k('KeyA')}${k('KeyD')} lenken.`,
          start() { this.d = 0; this.p = T.pos(); },
          tick() { const p = T.pos(); if (T.G.mode() === 'drive') this.d += Math.min(5, Math.hypot(p.x - this.p.x, p.z - this.p.z)); this.p = p; return this.d / 60; } },
        { id: 'brake', title: 'Handbremse', after: 'drive',
          when: () => T.G.mode() === 'drive',
          text: () => touch ? '<b>■</b> ist die Handbremse – damit kommst du um enge Ecken.' : `${k('Space')} ist die <b>Handbremse</b> – damit kommst du um enge Ecken.`,
          tick(dt, P) { return P.Space && T.G.mode() === 'drive' ? 1 : 0; } },
        { id: 'cam', title: 'Kamera', after: 'brake', info: 10,
          when: () => T.G.mode() === 'drive',
          text: () => touch ? '<b>◎</b> wechselt die Kamera, <b>⟳</b> stellt ein umgekipptes Auto wieder auf.'
            : `${k('KeyC')} wechselt die Kamera, ${k('KeyR')} stellt ein umgekipptes Auto wieder auf, ${k('KeyH')} hupt.`,
          tick(dt, P) { return P.KeyC ? 1 : 0; } },
        { id: 'exit', title: 'Aussteigen', after: 'cam',
          when: () => T.G.mode() === 'drive',
          text: () => touch ? 'Tippe auf <b>E</b>, um wieder auszusteigen.' : `${k('KeyE')} – aussteigen.`,
          tick() { return T.G.mode() === 'walk' ? 1 : 0; } },
        { id: 'wanted', title: 'Polizei', info: 11,
          when: () => T.G.stars() > 0,
          text: () => 'Die <b>Sterne</b> oben rechts zeigen, wie sehr die Polizei dich sucht. Fahr weg und bleib außer Sicht, bis sie verblassen – sonst wirst du festgenommen.' },
      ],
    };
  }

  // ---------- Steuerung ----------
  // Spielstart: 'new' beginnt von vorn (wenn eingeschaltet), 'continue' setzt einen offenen Stand fort
  start(how) {
    const S = this.G.save;
    if (how === 'new') {
      const want = !window.Settings || Settings.get('general', 'tutorial') !== false;
      S.tut = want ? { done: [], off: false } : { done: [], off: true };
      this.G.persist();
    }
    this.def = this.steps();
    this.on = !!(S.tut && !S.tut.off && !this.finished());
    this.cur = null; this.idle = how === 'new' ? 4 : 3;
    if (!this.on) { this.hide(); return; }
    this.build();
  }
  stop() { this.on = false; this.cur = null; this.hide(); }
  skip() {
    const S = this.G.save;
    if (S.tut) S.tut.off = true;
    this.G.persist();
    this.stop();
    this.G.toast('Tutorial übersprungen · Alle Tasten mit F1, abschaltbar unter Einstellungen', 3);
  }

  done(id) { const S = this.G.save; return !!(S.tut && S.tut.done.includes(id)); }
  footDone() { return this.def.foot.every(s => this.done(s.id) || (s.need && !s.need())); }
  finished() {
    const d = this.def || this.steps();
    return d.foot.concat(d.ctx).every(s => this.done(s.id) || (s.need && !s.need()));
  }
  pos() { const o = this.G.mode() === 'drive' && this.G.car() ? this.G.car() : this.G.player(); return { x: o.x, z: o.z }; }
  nearCar(r) {
    const p = this.G.player();
    return this.G.cars().some(c => c && !c.dead && !c.burning && Math.hypot(c.x - p.x, c.z - p.z) < r);
  }

  // ruhen: Zwischensequenz, Gespräch, Missions-Sperre, im Haus, Spielende
  quiet() {
    const st = this.G.story();
    return !!((st && (st.lockInput || st.cut.active || st.dialog.busy)) || this.G.busy());
  }

  // nächster Schritt: Gelegenheiten zuerst, dann der nächste Fuß-Schritt
  pick() {
    for (const s of this.def.ctx) {
      if (this.done(s.id) || (s.after && !this.done(s.after))) continue;
      if (s.when()) return s;
    }
    if (this.G.mode() !== 'walk') return null;
    return this.def.foot.find(s => !this.done(s.id) && (!s.need || s.need())) || null;
  }

  update(dt, pressed) {
    if (!this.on) return;
    if (pressed.Delete) { this.skip(); return; }
    const q = this.quiet();
    if (this.el) this.el.classList.toggle('tut-quiet', q);
    if (q) return;
    if (!this.cur) {
      if ((this.idle -= dt) > 0) return;
      const s = this.pick();
      if (!s) { if (this.finished()) this.complete(); return; }
      this.cur = s; this.t = 0; this.prog = 0;
      if (s.start) s.start();
      this.show(s);
    }
    const s = this.cur;
    // ein Fahr-Schritt endet, wenn man aussteigt (kommt beim nächsten Einsteigen wieder)
    if (s.when && !s.when() && s.id !== 'exit' && s.id !== 'enter' && s.id !== 'wanted') { this.cur = null; this.hide(); this.idle = 0.5; return; }
    if (s.id === 'enter' && !this.nearCar(12) && this.G.mode() === 'walk') { this.cur = null; this.hide(); this.idle = 1; return; }
    this.t += dt;
    const p = s.tick ? s.tick(dt, pressed) : this.t / s.info;
    this.prog = Math.max(this.prog, Math.min(1, p || 0));
    if (s.info && s.tick) this.prog = Math.max(this.prog, this.t / s.info);   // Hinweis mit Aufgabe: geht auch nach Zeit weiter
    this.bar(this.prog);
    if (s.id === 'look' && !this.touch) this.text(s);   // Hinweis zum Mausfang verschwindet, sobald gefangen
    if (this.prog >= 1) this.next(s);
  }

  next(s) {
    this.G.save.tut.done.push(s.id);
    this.G.persist();
    this.cur = null;
    this.idle = 1.1;
    if (this.el) { this.el.classList.add('tut-ok'); setTimeout(() => { if (!this.cur) this.hide(); }, 650); }
    if (this.G.audio && this.G.audio.beep) this.G.audio.beep(1180, 0.06, 0, 'sine', 0.05);
    if (this.finished()) this.complete();
  }

  complete() {
    this.on = false;
    setTimeout(() => this.hide(), 700);
    const st = this.G.story();
    const msg = '<b>Tutorial abgeschlossen</b><br>Alle Tasten jederzeit mit <kbd>F1</kbd> · Viel Spaß in Coburg!';
    if (st && st.active) st.hud.flash(msg, 5); else this.G.toast('Tutorial abgeschlossen · Alle Tasten mit F1', 4);
  }

  // ---------- Tafel ----------
  build() {
    if (this.el) return;
    const el = document.createElement('div');
    el.id = 'tut';
    el.className = 'hidden';
    el.innerHTML = '<div class="tut-head"><span class="tut-tag">Tutorial</span><span class="tut-n"></span><button class="tut-x" title="Tutorial überspringen" aria-label="Tutorial überspringen">✕</button></div>' +
      '<div class="tut-title"></div><div class="tut-text"></div><div class="tut-bar"><i></i></div>' +
      '<div class="tut-skip"><kbd>Entf</kbd> überspringen</div>';
    el.querySelector('.tut-x').onclick = () => this.skip();
    (document.getElementById('hud') || document.body).appendChild(el);
    this.el = el;
  }
  show(s) {
    if (!this.el) this.build();
    const el = this.el, foot = this.def.foot.filter(x => !x.need || x.need());
    const i = foot.indexOf(s);
    el.querySelector('.tut-n').textContent = i >= 0 ? `${i + 1} / ${foot.length}` : 'Tipp';
    el.querySelector('.tut-title').textContent = s.title;
    this.text(s);
    el.querySelector('.tut-skip').classList.toggle('hidden', this.touch);
    el.classList.remove('hidden', 'tut-ok');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    this.bar(0);
  }
  text(s) {
    const h = s.text();
    const t = this.el.querySelector('.tut-text');
    if (t.dataset.h !== h) { t.dataset.h = h; t.innerHTML = h; }
  }
  bar(f) { if (this.el) this.el.querySelector('.tut-bar i').style.width = Math.round(f * 100) + '%'; }
  hide() { if (this.el) this.el.classList.add('hidden'); }
}
window.Tutorial = Tutorial;
