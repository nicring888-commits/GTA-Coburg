// Verkehr: Autos fahren auf dem echten Straßennetz (Kanten zwischen Kreuzungen) rechts und
// biegen an Kreuzungen zufällig ab. Sie halten vor dem Spieler und vor anderen Autos, seit v3.14.0 auch an roten
// Ampeln, Stoppschildern, Wartelinien (Vorfahrt) und Zebrastreifen (Haltepunkte aus js/signals.js).
// Seit v3.35.0 reagieren sie auf das, was um sie herum passiert (react, crashStep): hupen, um stehende Hindernisse
// herumfahren, bei Gegenverkehr warten, frontal Entgegenkommenden ausweichen, Blaulicht Platz machen, vor Schüssen und
// Explosionen fliehen. Wer hart gerammt wird, verlässt die Schiene, rollt mit echter Fahrphysik aus, bleibt mit
// Warnblinker stehen und fährt danach selbst auf seine Spur zurück.
'use strict';

// Zivile Modelle im Verkehr (Mehrfachnennung = häufiger)
const TRAFFIC_CIVIL = ['car', 'car', 'car', 'car', 'kleinwagen', 'kleinwagen', 'kombi', 'kombi', 'suv', 'van', 'pickup', 'cabrio'];
const TRAFFIC = { count: 34, spawnMin: 90, spawnMax: 380, despawn: 470, lane: 1.7, crash: 3.5 };

class Traffic {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.cars = [];
    this.policeShare = 0.09;   // Anteil Streifenwagen im Verkehr
    const G = world.data.graph;
    this.nodes = G.nodes;
    this.edges = G.edges.map((e, gi) => {
      const p = e.p, cum = [0];
      for (let i = 2; i < p.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
      return { a: e.a, b: e.b, p, cum, len: cum[cum.length - 1], o: !!e.o, s: e.s, n: e.n, gi };
    }).filter(e => e.len > 1);
    this.peds = null;          // Fußgänger (game.js), für die Zebrastreifen
    // Abgehende Kanten pro Knoten: [Kante, Richtung]
    this.out = new Map();
    const add = (node, ei, dir) => { if (!this.out.has(node)) this.out.set(node, []); this.out.get(node).push([ei, dir]); };
    this.edges.forEach((e, i) => { add(e.a, i, 1); if (!e.o) add(e.b, i, -1); });
    this.findTraps();
    // Suchraster der Kanten, damit im großen Landkreis-Netz schnell Kanten in Spielernähe gefunden werden
    this.grid = new U.Grid(150);
    this.edges.forEach((e, i) => { const b = U.polyBBox(e.p); this.grid.insert(i, b.minX, b.minZ, b.maxX, b.maxZ); });
    this._near = [];
    this.onHorn = null;        // (Auto, Dauer) → Ton (game.js)
    this.stats = { horn: 0, pass: 0, crash: 0, rejoin: 0, turn: 0, yield: 0, evade: 0, ghost: 0, lost: 0 };
  }

  horn(car, dur = 0.35) {
    const ai = car.ai;
    if ((ai.hornT || 0) > 0) return;
    ai.hornT = 2.5 + Math.random() * 3; this.stats.horn++;
    if (this.onHorn) this.onHorn(car, dur);
  }

  // Schüsse oder Explosion bei (x, z): wer in der Nähe ist, gibt Gas und achtet auf keine Regeln mehr; wer darauf zufährt,
  // dreht um
  scare(x, z, r) {
    for (const c of this.cars) {
      const ai = c.ai;
      if (!ai || ai.crash) continue;
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
      if (d > r) continue;
      if (!(ai.panic > 0) && d > 6 && (dx * Math.sin(c.heading) + dz * Math.cos(c.heading)) / d > 0.5) this.turnRound(c);
      ai.panic = 6 + Math.random() * 4;
    }
  }

  // Hupe des Spielers: Fahrer direkt davor fahren etwas nach rechts
  honkedAt(car) {
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    for (const c of this.cars) {
      const dx = c.x - car.x, dz = c.z - car.z, ah = dx * fx + dz * fz;
      if (c.ai && !c.ai.crash && ah > 0 && ah < 22 && Math.abs(dx * fz - dz * fx) < 3 && Math.cos(c.heading - car.heading) > 0.5) c.ai.yield = Math.max(c.ai.yield || 0, 3);
    }
  }

  // Auf der Straße wenden (nicht in Einbahnstraßen)
  turnRound(car) {
    const ai = car.ai, e = this.edges[ai.edge];
    if (e.o) return false;
    ai.s = e.len - ai.s; ai.dir = -ai.dir; ai.next = null; ai.passed = null; ai.go = null; ai.wait = 0;
    ai.off = -(ai.off || 0) - 2 * TRAFFIC.lane; ai.goal = 0; ai.turning = 2.6; ai.stuck = 0; ai.speed = Math.min(ai.speed, 3);
    this.stats.turn++;
    return true;
  }

  // Punkt und Richtung bei Abstand s entlang der Kante (dir 1: a->b, -1: b->a)
  sample(e, s, dir, out) {
    if (dir < 0) s = e.len - s;
    s = U.clamp(s, 0, e.len);
    let i = 1;
    while (i < e.cum.length - 1 && e.cum[i] < s) i++;
    const p = e.p, t = (s - e.cum[i - 1]) / ((e.cum[i] - e.cum[i - 1]) || 1);
    const ax = p[(i - 1) * 2], az = p[(i - 1) * 2 + 1], bx = p[i * 2], bz = p[i * 2 + 1];
    let dx = bx - ax, dz = bz - az;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (dir < 0) { dx = -dx; dz = -dz; }
    out.x = ax + (bx - ax) * t; out.z = az + (bz - az) * t; out.dx = dx; out.dz = dz;
    return out;
  }

  spawn(px, pz) {
    const near = this.grid.query(px, pz, TRAFFIC.spawnMax, this._near);
    if (!near.length) return null;
    const q = {};
    for (let tries = 0; tries < 30; tries++) {
      const ei = near[Math.floor(Math.random() * near.length)];
      const e = this.edges[ei];
      const dir = e.o ? 1 : (Math.random() < 0.5 ? 1 : -1);
      const s = Math.random() * e.len;
      this.sample(e, s, dir, q);
      const d = Math.hypot(q.x - px, q.z - pz);
      if (d < TRAFFIC.spawnMin || d > TRAFFIC.spawnMax) continue;
      if (this.world.region && !this.world.region.walkable(q.x, q.z)) continue;
      if (this.trap.has(ei)) continue;
      if (this.cars.some(c => c.ai.edge === ei && Math.abs(c.ai.s - s) < 12)) continue;
      const r = Math.random();
      const kind = r < this.policeShare ? 'police' : r < this.policeShare + 0.1 ? 'taxi' : r < this.policeShare + 0.17 ? 'sport' : r < this.policeShare + 0.18 ? 'super'
        : TRAFFIC_CIVIL[Math.floor(Math.random() * TRAFFIC_CIVIL.length)];
      const car = new Vehicle(this.scene, null, kind);
      car.ai = { edge: ei, dir, s, speed: e.s * 0.6, target: e.s, bumped: 0, next: null };
      this.cars.push(car);
      this.placeCar(car, 1, true);
      return car;
    }
    return null;
  }

  // Einbahnstraßen ohne Ausfahrt (Sackgasse oder nur weiter in eine solche): dort bliebe ein Auto für immer am Ende stehen.
  // Sie werden aus den Abbiegemöglichkeiten genommen und nicht mit Autos besetzt.
  findTraps() {
    const trap = this.trap = new Set();
    for (let again = true; again;) {
      again = false;
      this.edges.forEach((e, i) => {
        if (!e.o || trap.has(i) || (this.out.get(e.b) || []).some(([k]) => k !== i && !trap.has(k))) return;
        trap.add(i); again = true;
      });
    }
    for (const [n, L] of this.out) if (L.some(([k]) => trap.has(k))) this.out.set(n, L.filter(([k]) => !trap.has(k)));
  }

  pickNext(car) {
    const e = this.edges[car.ai.edge];
    const node = car.ai.dir > 0 ? e.b : e.a;
    const opts = (this.out.get(node) || []).filter(([ei]) => ei !== car.ai.edge);
    if (!opts.length) {
      // Sackgasse: umdrehen, wenn erlaubt
      if (!e.o) return [car.ai.edge, -car.ai.dir];
      return null;
    }
    return opts[Math.floor(Math.random() * opts.length)];
  }

  placeCar(car, dt, snap) {
    const ai = car.ai, e = this.edges[ai.edge];
    const q = this.sample(e, ai.s, ai.dir, this._q || (this._q = {}));
    const lane = (e.o ? 0 : TRAFFIC.lane) + (ai.off || 0);
    // rechts fahren: rechts von der Fahrtrichtung (dx, dz) liegt (-dz, dx)
    const tx = q.x - q.dz * lane, tz = q.z + q.dx * lane;
    // beim Spurwechsel zeigt das Auto dorthin, wohin es fährt
    const head = Math.atan2(q.dx, q.dz) - (ai.slide ? Math.atan2(ai.slide, Math.max(ai.speed, 2)) : 0);
    if (snap) { car.x = tx; car.z = tz; car.heading = head; }
    else {
      car.x = U.damp(car.x, tx, 8, dt); car.z = U.damp(car.z, tz, 8, dt);
      const dh = U.wrapAngle(head - car.heading);
      const dhs = dh * (1 - Math.exp(-6 * dt));
      car.heading += ai.turning > 0 ? U.clamp(dhs, -1.7 * dt, 1.7 * dt) : dhs;
      car.steer = U.clamp(dh * 2, -0.5, 0.5);
    }
    car.vx = Math.sin(car.heading) * ai.speed; car.vz = Math.cos(car.heading) * ai.speed;
    car.updateGround(this.world, dt, snap);
  }

  // env: { statics: stehende Autos ohne Fahrer, player: Spieler (Auto oder Figur) }
  update(dt, px, pz, obstacles, env = {}) {
    this.env = env;
    this.collect(px, pz, obstacles, env);
    // auffüllen und entfernen
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (!c.ai) { this.cars.splice(i, 1); continue; } // vom Spieler übernommen
      if (Math.hypot(c.x - px, c.z - pz) > TRAFFIC.despawn) { c.dispose(this.scene); this.cars.splice(i, 1); }
    }
    let spawned = 0;
    while (this.cars.length < TRAFFIC.count && spawned++ < 3) if (!this.spawn(px, pz)) break;

    for (const car of this.cars) {
      const ai = car.ai, e = this.edges[ai.edge];
      if (ai.hornT > 0) ai.hornT -= dt;
      if (ai.crash) { this.crashStep(car, dt, px, pz); continue; }
      // Vor Kurven am Kantenende bremsen
      let target = e.s;
      const remain = e.len - ai.s;
      if (!ai.next) ai.next = this.pickNext(car);
      if (ai.next && remain < 25) {
        const ne = this.edges[ai.next[0]];
        const q1 = this.sample(e, e.len - 0.1, ai.dir, {}), q2 = this.sample(ne, 0.1, ai.next[1], {});
        const turn = Math.acos(U.clamp(q1.dx * q2.dx + q1.dz * q2.dz, -1, 1));
        target = Math.min(target, U.lerp(e.s, 4.5, U.clamp(turn / 1.6, 0, 1)));
      }
      if (ai.panic > 0) { ai.panic -= dt; target *= 1.55; }
      const rule = ai.panic > 0 ? Infinity : this.ruleLimit(car, e, obstacles, dt);
      target = Math.min(target, rule, this.react(car, e, rule, dt));
      if (ai.turning > 0) { ai.turning -= dt; target = Math.min(target, 2.2); }
      if (ai.bumped > 0) { ai.bumped -= dt; target = 0; }
      if (car.burning || car.health < 15) target = 0;
      const acc = target > ai.speed ? (ai.panic > 0 ? 6 : 3) : ai.brake ? 11 : 8;
      ai.speed = Math.max(0, ai.speed + U.clamp(target - ai.speed, -acc * dt, acc * dt));
      ai.s += ai.speed * dt;
      if (ai.s >= e.len) {
        if (ai.next) {
          ai.s -= e.len; ai.edge = ai.next[0]; ai.dir = ai.next[1]; ai.next = null; ai.passed = null; ai.go = null; ai.wait = 0;
        } else { ai.s = e.len; ai.speed = 0; }
      }
      this.placeCar(car, dt, false);
      car.spin += ai.speed * dt / CAR.wheelR;
      car.sync();
    }
  }

  // ---------- Reaktionen ----------
  // Alles, was auf der Straße im Weg sein kann, einmal je Bild einsammeln: { o, x, z, vx, vz, ai, r (halbe Breite), hum }
  collect(px, pz, obstacles, env) {
    const L = this.things = [];
    for (const o of obstacles) {
      const hum = o.vx === undefined && !o.bus;
      L.push({ o, x: o.x, z: o.z, y: o.y, vx: o.vx || 0, vz: o.vz || 0, hum, w: hum ? 1.35 : 2.0, held: !!(o.bus && o.held), siren: !!o.siren });
    }
    for (const o of env.statics || []) if (!o.disposed && Math.abs(o.x - px) < TRAFFIC.despawn && Math.abs(o.z - pz) < TRAFFIC.despawn) L.push({ o, x: o.x, z: o.z, y: o.y, vx: o.vx, vz: o.vz, w: 2.0, parked: true });
    for (const o of this.cars) if (o.ai) L.push({ o, x: o.x, z: o.z, y: o.y, vx: o.vx, vz: o.vz, w: 2.0, ai: o.ai, siren: false });
    // Fußgänger nur nahe am Spieler (weiter weg sieht es niemand)
    if (this.peds) for (const p of this.peds.list) if (Math.abs(p.x - px) < 120 && Math.abs(p.z - pz) < 120 && p.state !== 'sit') L.push({ o: p, x: p.x, z: p.z, y: p.y, vx: 0, vz: 0, hum: true, ped: true, w: 1.2 });
  }

  // Tempogrenze aus dem Verkehrsgeschehen; setzt nebenbei das Ausweichziel ai.goal (Querversatz zur eigenen Spur, rechts +)
  react(car, e, rule, dt) {
    const ai = car.ai, v = ai.speed, fx = Math.sin(car.heading), fz = Math.cos(car.heading), rx = -fz, rz = fx;
    const L0 = e.o ? 0 : TRAFFIC.lane, g = this.world.data.graph.edges[e.gi], hw = ((g && g.w) || (e.o ? 4 : 6)) / 2;
    const cur = L0 + (ai.off || 0), q = this._r || (this._r = {}), held = rule < 3;
    const seen = [];
    let lead = null, evade = null, siren = false;
    for (const t of this.things) {
      if (t.o === car) continue;
      const dx = t.x - car.x, dz = t.z - car.z;
      if (dx > 75 || dx < -75 || dz > 75 || dz < -75) continue;
      if (t.y !== undefined && Math.abs(t.y - car.y) > 3) continue;             // nicht unter/auf Brücken
      const ah = dx * fx + dz * fz, side = dx * rx + dz * rz, va = t.vx * fx + t.vz * fz;
      if (t.siren && ah < -3 && ah > -55 && Math.abs(side) < 7 && va > v - 1) siren = true;
      if (ah < -6 || Math.abs(side) > 14) continue;
      // Querlage zur Straßenmitte dort, wo das Hindernis steht (stimmt so auch in Kurven)
      let lat = cur + side;
      if (ah > 4) {
        const s = ai.s + ah;
        if (s <= e.len) this.sample(e, s, ai.dir, q);
        else if (ai.next) this.sample(this.edges[ai.next[0]], s - e.len, ai.next[1], q);
        else continue;
        lat = (t.x - q.x) * -q.dz + (t.z - q.z) * q.dx;
      }
      const T = { t, ah, lat, va, sp: Math.hypot(t.vx, t.vz) };
      if (t.ped && Math.abs(lat - cur) > 1.05) continue;
      seen.push(T);
      if (ah > 0 && Math.abs(lat - cur) < (t.hum ? 1.3 : 1.85)) {
        // Gegenverkehr aus dem eigenen Netz blockiert nur kurz (sonst stehen sich zwei ewig gegenüber)
        if (t.ai && va < -0.5 && ah > 18) continue;
        if (t.ai && !t.ai.crash && ai.stuck > 4 && fx * Math.sin(t.o.heading) + fz * Math.cos(t.o.heading) < 0) continue;
        if (ai.ghost > 0 && t.o !== this.env.player) continue;
        if (ah < Math.max(18, v * 2.2 + 8) && (!lead || ah < lead.ah)) lead = T;
      }
      // jemand kommt schnell frontal entgegen
      if (!t.ai && !t.hum && va < -4 && ah > 3 && ah / (v - va) < 1.9 && Math.abs(lat - cur) < 2.7 && (!evade || ah < evade.ah)) evade = T;
    }
    if (ai.ghost > 0) ai.ghost -= dt;
    ai.brake = false;

    // stehende Hindernisse auf der eigenen Spur (kein Stau vor der Ampel) und ein Weg daran vorbei
    const still = T => T.sp < 0.7 && !T.t.held && (!T.t.ai || T.t.ai.crash);
    const block = seen.filter(T => still(T) && T.ah > -5.5 && T.ah < 27 && Math.abs(T.lat - L0) < T.t.w - 0.05 && !(ai.ghost > 0 && T.t.o !== this.env.player));
    let goal = 0, passing = false;
    if (block.length && !held) {
      const far = Math.max(...block.map(T => T.ah)), last = e.len - ai.s < far + 6 && ai.stuck < 8;
      const all = seen.filter(T => T.ah > -5 && T.ah < far + 12 && !(T.t.ai && !T.t.ai.crash && T.va > 0.5) && !T.t.ped);
      const ok = p => all.every(T => Math.abs(T.lat - p) >= T.t.w);
      let best = null;
      for (let p = -(hw - 0.6); p <= hw - 0.3; p += 0.2) if (ok(p) && (best === null || Math.abs(p - L0) < Math.abs(best - L0))) best = p;
      const cross = best !== null && !e.o && best < 0.9;
      // auf die Gegenfahrbahn nur, wenn dort niemand kommt, und erst nach kurzem Warten
      const clear = !cross || !seen.some(T => T.va < -0.5 && T.lat < 1.2 && T.ah > -4 && T.ah < 70);
      const started = ai.passing || Math.abs(ai.off || 0) > 0.8;
      if (best !== null && !last && (started || (clear && (!cross || ai.stuck > 1.4)))) { goal = best - L0; passing = true; if (!ai.passing) this.stats.pass++; }
      else if (started) goal = ai.goal || 0;
    }
    ai.passing = passing;

    let target = Infinity;
    if (passing) target = 6.5;
    if (lead) {
      const fixed = still(lead), gap = fixed && !lead.t.hum ? 8.6 : lead.t.hum ? 6.8 : 6.3;
      // beim Vorbeifahren zählt das Hindernis nicht mehr, sobald genug Platz zum Ausscheren ist
      const skip = passing && block.includes(lead) && (lead.ah > (lead.t.hum ? 3.6 : 4.5) + Math.abs(goal - (ai.off || 0)) * 0.9 || ai.stuck > 5);
      if (!skip) target = Math.min(target, Math.max(0, Math.max(0, lead.va) + (lead.ah - gap) * 0.75));
      if (lead.va < -3 || lead.ah < 4 + v * 0.6) ai.brake = true;
    }
    // warum es nicht weitergeht: Regel (Ampel), Hindernis oder das Auto davor
    const la = lead && lead.t.ai;
    const why = held ? 'rule' : !lead ? null : lead.t.held ? 'rule' : la && !la.crash ? la.why || null : 'obst';
    ai.why = v < 1.5 ? why : null;
    if (v < 0.5 && why === 'obst') ai.stuck = (ai.stuck || 0) + dt;
    else if (v > 2.5 || why === 'rule') ai.stuck = 0;
    if (ai.stuck > 1.6 && lead && lead.ah < 14) {
      this.horn(car, ai.stuck > 8 ? 0.8 : 0.35);
      if (lead.t.ped && this.peds) this.peds.panic(lead.t.x, lead.t.z, 2.5, 0.4);
    }
    // kein Vorbeikommen: wenden; in Einbahnstraßen nach langer Zeit an fremden Hindernissen vorbei
    if (ai.stuck > 16) {
      const free = !seen.some(T => T.lat < 1 && T.ah > -6 && T.ah < 5);
      if (free && !(ai.turned > 1) && this.turnRound(car)) ai.turned = (ai.turned || 0) + 1;
      else if (ai.stuck > 28 && !(ai.ghost > 0)) { ai.ghost = 6; ai.stuck = 0; this.stats.ghost++; }
    }

    // Blaulicht von hinten oder Hupe: rechts heran und langsam
    if (siren) { if (!(ai.yield > 0)) this.stats.yield++; ai.yield = Math.max(ai.yield || 0, 1.5); ai.sir = 1.5; }
    if (ai.sir > 0) ai.sir -= dt;
    if (ai.yield > 0) {
      ai.yield -= dt;
      if (!passing) goal = Math.max(goal, Math.max(0, hw - 0.9 - L0));
      if (ai.sir > 0 && !(ai.panic > 0)) target = Math.min(target, 3.5);
    }
    // frontal: nach rechts weg und hart bremsen
    if (evade) {
      if (!ai.evading) this.stats.evade++;
      ai.evading = true; ai.brake = true;
      goal = evade.lat > cur + 0.6 ? Math.min(0, -1.2) : Math.max(0.9, hw + 0.2 - L0);
      target = Math.min(target, 4);
      this.horn(car, 0.7);
    } else ai.evading = false;

    // Querversatz: nur beim Rollen, höchstens so schräg, wie ein Auto lenken kann
    ai.goal = goal;
    const off = ai.off || 0, max = Math.min(evade ? 4.5 : 2.6, v * 0.62) * dt, d = U.clamp(goal - off, -max, max);
    ai.off = off + d; ai.slide = dt > 0 ? d / dt : 0;
    return target;
  }

  // ---------- Unfall ----------
  // Hart gerammt (collideCars in js/vehicle.js setzt ai.crash): ausrollen, stehen, zurück auf die Spur
  crashStep(car, dt, px, pz) {
    const ai = car.ai, C = ai.crash, dead = car.burning > 0 || car.health < 15 || car.wrecked;
    if (!C.seen) { C.seen = true; C.phase = 0; C.t = 0; C.tries = 0; this.stats.crash++; car.sleeping = false; }
    C.t += dt;
    let input = { throttle: 0, steer: 0, handbrake: true };
    if (C.phase === 0 && C.t > 0.6 && Math.hypot(car.vx, car.vz) < 0.4) { C.phase = 1; C.t = 0; C.wait = 3 + Math.random() * 4; if (!dead) this.horn(car, 0.9); }
    else if (C.phase === 1 && !dead && C.t > (ai.panic > 0 ? 0.8 : C.wait)) {
      C.driver = this.wayBack(car);
      C.phase = 2; C.t = 0;
    } else if (C.phase === 2) {
      const e = this.edges[ai.edge], n = this.project(e, ai.dir, car.x, car.z), L0 = e.o ? 0 : TRAFFIC.lane;
      const err = Math.abs(U.wrapAngle(Math.atan2(n.dx, n.dz) - car.heading));
      if (Math.abs(n.lat - L0) < 0.9 && err < 0.3) { this.onRails(car, n, L0); return; }
      // nicht in andere hineinfahren
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      const near = this.things.some(t => { if (t.o === car) return false; const dx = t.x - car.x, dz = t.z - car.z, ah = dx * fx + dz * fz; return ah > 0 && ah < 6.5 && Math.abs(dx * fz - dz * fx) < 1.9; });
      input = C.driver.steer(dt, null, near && C.t < 6 ? 0 : 5);
      if (near && C.t < 6) input = { throttle: 0, steer: 0, handbrake: true };
      if (C.t > 12) {
        if (Math.hypot(car.x - px, car.z - pz) > 70) { this.onRails(car, n, L0); return; }   // sieht niemand
        C.phase = 1; C.t = 0; C.wait = 5; C.tries++;
        if (C.tries > 2) { C.phase = 3; this.stats.lost++; }                                  // gibt auf, bleibt mit Warnblinker stehen
      }
    }
    car.update(dt, input, this.world);
    if (Math.hypot(car.vx, car.vz) > 0.5) for (const o of this.cars) if (o !== car && !o.disposed && Math.abs(o.x - car.x) < 6 && Math.abs(o.z - car.z) < 6) collideCars(car, o);
    car.updateGround(this.world, dt, false);
    ai.speed = Math.max(0, car.speed); ai.wait = 0; ai.why = 'obst';
    car.sync();
  }
  onRails(car, n, L0) {
    const ai = car.ai;
    ai.crash = null; ai.s = n.s; ai.off = n.lat - L0; ai.goal = 0; ai.stuck = 0; ai.bumped = 0; ai.next = null; ai.speed = Math.max(0, Math.min(5, car.speed));
    this.stats.rejoin++;
  }
  // Fahrer für den Rückweg: Pfad auf der eigenen Spur ab ein paar Metern voraus
  wayBack(car) {
    const ai = car.ai;
    let e = this.edges[ai.edge], n = this.project(e, ai.dir, car.x, car.z);
    // kurz vor dem Kantenende: gleich auf die nächste Kante
    if (e.len - n.s < 16) {
      const nx = ai.next || this.pickNext(car);
      if (nx) { ai.edge = nx[0]; ai.dir = nx[1]; ai.next = null; ai.passed = null; ai.go = null; e = this.edges[ai.edge]; n = this.project(e, ai.dir, car.x, car.z); }
    }
    const p = [], q = {}, L0 = e.o ? 0 : TRAFFIC.lane;
    for (let s = n.s + 2; s < Math.max(n.s + 6, Math.min(e.len, n.s + 90)); s += 4) { this.sample(e, s, ai.dir, q); p.push(q.x - q.dz * L0, q.z + q.dx * L0); }
    this.sample(e, e.len, ai.dir, q);
    if (p.length < 8 || e.len < n.s + 90) for (let k = 1; k < 5; k++) p.push(q.x - q.dz * L0 + q.dx * 4 * k, q.z + q.dx * L0 + q.dz * 4 * k);
    const d = new AutoDriver(car, { maxSpeed: 5, world: this.world });
    d.setPath(p, true);
    return d;
  }
  // nächster Punkt der Kante in Fahrtrichtung: { s, lat (rechts +), dx, dz }
  project(e, dir, x, z) {
    let bd = Infinity, bs = 0;
    for (let i = 1; i < e.cum.length; i++) {
      const k = (i - 1) * 2, c = U.closestOnSeg(x, z, e.p[k], e.p[k + 1], e.p[k + 2], e.p[k + 3]), d = (c[0] - x) ** 2 + (c[1] - z) ** 2;
      if (d < bd) { bd = d; bs = e.cum[i - 1] + (e.cum[i] - e.cum[i - 1]) * c[2]; }
    }
    const s = dir > 0 ? bs : e.len - bs, q = this.sample(e, s, dir, {});
    return { s, dx: q.dx, dz: q.dz, lat: (x - q.x) * -q.dz + (z - q.z) * q.dx };
  }

  // Verkehrsregeln: Tempogrenze aus den Haltepunkten voraus (aktuelle Kante, kurz vor dem Ende auch die nächste).
  // Ampel rot oder rot-gelb: halten; gelb: halten, wenn das noch bequem geht (sonst durchfahren, ai.go). Stopp: anhalten,
  // 1,2 s stehen, dann wie Vorfahrt achten: warten, solange ein bevorrechtigtes Auto auf die Kreuzung zufährt oder darauf
  // ist (nach 9 s Warten fährt es trotzdem, keine Blockade). Zebrastreifen: halten, solange jemand auf der Fahrbahn quert.
  ruleLimit(car, e, obstacles, dt) {
    const ctl = this.world.region && this.world.region.control, ai = car.ai;
    if (!ctl || e.gi === undefined) return Infinity;
    const v = ai.speed, now = performance.now() / 1000;
    let lim = Infinity, waiting = false;
    const check = (ed, dir, base) => {
      for (const st of ctl.stopsOn(ed.gi)) {
        if (st.dir !== dir || st === ai.passed) continue;
        // Abstand der Wagenmitte zum Haltepunkt 2,6 m vor der Linie
        const dist = base + (dir > 0 ? st.s : ed.len - st.s) - ai.s - 2.6;
        if (dist < -1.5 || dist > 45) continue;
        let halt = false;
        if (st.kind === 'signal') {
          const s = ctl.state(st.sig, st.g, now);
          if (s !== 2 && ai.go !== st) {
            // schon zu nah zum Bremsen (gelb oder gerade rot geworden): durchfahren
            if (dist < v * v / 12 + 0.5 && v > 3) ai.go = st; else halt = true;
          }
        } else if (st.kind === 'zebra') halt = this.crossingBusy(st, obstacles);
        else {
          const stopped = st.kind === 'stop' && (ai.wait || 0) < 1.2;
          halt = stopped || !this.clear(car, st, obstacles);
          if (!halt) lim = Math.min(lim, 4 + Math.max(0, dist) * 0.6); // vorsichtig hineinrollen
        }
        if (!halt) continue;
        if (dist < 1.2) {
          waiting = true;
          // an Stopp und Vorfahrt: weiter, sobald frei (Stopp erst nach dem Stehen), nach 9 s auf jeden Fall
          if ((st.kind === 'stop' || st.kind === 'give') && (ai.wait || 0) >= 1.2 && ((ai.wait || 0) > 9 || this.clear(car, st, obstacles))) { ai.passed = st; continue; }
        }
        lim = Math.min(lim, Math.max(0, dist) * 0.9);
      }
    };
    check(e, ai.dir, 0);
    const remain = e.len - ai.s;
    if (ai.next && remain < 45) { const ne = this.edges[ai.next[0]]; if (ne && ne !== e) check(ne, ai.next[1], remain); }
    ai.wait = waiting && v < 0.6 ? (ai.wait || 0) + dt : 0;
    return lim;
  }
  // Ist die Kreuzung für einen Wartepflichtigen frei? Kein anderes Auto (Verkehr, Spieler, Polizei) bis 9 m auf ihr und
  // keins, das bis 30 m mit über 2 m/s auf sie zufährt, außer es wartet selbst an diesem Knoten
  clear(car, st, obstacles) {
    const busy = o => {
      if (o === car || o.disposed) return false;
      const dx = st.x - o.x, dz = st.z - o.z, d = Math.hypot(dx, dz);
      if (d > 30) return false;
      if (o.ai && o.ai.wait > 0) return false;
      const sp = o.ai ? o.ai.speed : Math.hypot(o.vx || 0, o.vz || 0);
      if (d < 9) return sp > 0.5 || !o.ai;
      if (sp < 2) return false;
      const fx = o.ai ? Math.sin(o.heading) : o.vx / sp, fz = o.ai ? Math.cos(o.heading) : o.vz / sp;
      return (dx * fx + dz * fz) / d > 0.6;
    };
    for (const o of this.cars) if (busy(o)) return false;
    for (const o of obstacles) if (o.vx !== undefined && busy(o)) return false;
    return true;
  }
  // Steht oder läuft jemand (Fußgänger, Spieler zu Fuß) auf dem Zebrastreifen bzw. auf der Fahrbahn daneben?
  crossingBusy(st, obstacles) {
    const on = (x, z) => { const dx = x - st.x, dz = z - st.z; return Math.abs(dx * st.ux + dz * st.uz) < 3 && Math.abs(dx * st.uz - dz * st.ux) < st.half + 0.6; };
    for (const o of obstacles) if (o.vx === undefined && on(o.x, o.z)) return true;
    if (this.peds) for (const p of this.peds.list) if (p.state !== 'down' && on(p.x, p.z)) return true;
    return false;
  }

  // Auto wird vom Spieler übernommen
  release(car) {
    car.ai = null;
    const i = this.cars.indexOf(car);
    if (i >= 0) this.cars.splice(i, 1);
  }
}
