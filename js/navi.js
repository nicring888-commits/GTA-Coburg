// Navi (seit v3.35.0): Wegpunkt auf dem Stadtplan setzen, Route auf dem echten Straßennetz, Abbiegehinweise im HUD.
// Zwei Ziele: `user` (selbst gesetzt, bleibt im Spielstand) und `job` (Nebenjobs, js/jobs.js, hat Vorrang).
// Im Auto achtet die Route auf Einbahnstraßen (Kreisverkehre, Autobahn-Fahrbahnen); zu Fuß gilt jede Straße in beide
// Richtungen. Eine Kostentabelle je Ziel (Dijkstra vom Ziel aus), danach ist der Weg von jeder Stelle nur Ablesen:
// Wer falsch abbiegt, bekommt ohne neue Suche sofort eine neue Route.
'use strict';

const NAVI = { every: 0.5, arrive: 14, turn: 0.6, color: '#35b6ff', job: '#ffb020' };

// Warteschlange nach Kosten (binärer Heap)
function naviHeap() {
  const K = [], V = [];
  return {
    size: () => K.length,
    push(d, v) {
      let i = K.length;
      while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= d) break; K[i] = K[p]; V[i] = V[p]; i = p; }
      K[i] = d; V[i] = v;
    },
    pop() {
      const d = K[0], v = V[0], ld = K.pop(), lv = V.pop(), m = K.length;
      if (m) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= m) break;
          if (c + 1 < m && K[c + 1] < K[c]) c++;
          if (K[c] >= ld) break;
          K[i] = K[c]; V[i] = V[c]; i = c;
        }
        K[i] = ld; V[i] = lv;
      }
      return [d, v];
    },
  };
}

class Navi {
  // ctx: { world, scene, nav (RoadNav), ui, audio, save, persist }
  constructor(ctx) {
    Object.assign(this, ctx);
    this.G = this.world.data.graph;
    this.user = null; this.job = null;
    this.route = null;       // { path: [x, z, …], len, time, turns: [{ d, kind, name, exit }], end: [x, z] }
    this.t = 0; this.ring = new Map();
    this.panel = document.getElementById('nav-panel');
    const w = this.save.wp;
    if (w && isFinite(w.x) && isFinite(w.z)) this.user = this.make(w.x, w.z, w.name, NAVI.color);
  }
  get target() { return this.job || this.user; }

  make(x, z, name, color, r) {
    const T = { x, z, name: name || 'Wegpunkt', color, r: r || NAVI.arrive, tab: {} };
    T.beacon = makeBeacon(color, 2.4, 40);
    T.beacon.position.set(x, this.world.heightAt(x, z) - 0.5, z);
    if (this.world.region) this.world.region.anchor(T.beacon, x, z, -0.5);
    this.scene.add(T.beacon);
    return T;
  }
  drop(T) { if (T) { this.scene.remove(T.beacon); T.beacon.geometry.dispose(); T.beacon.material.dispose(); } }

  // Wegpunkt des Spielers
  set(x, z, name) {
    this.drop(this.user);
    this.user = this.make(x, z, name, NAVI.color);
    this.save.wp = { x: Math.round(x), z: Math.round(z), name: name || undefined };
    this.persist(); this.t = 0; this.route = null;
  }
  clear() {
    this.drop(this.user); this.user = null; delete this.save.wp;
    this.persist(); this.t = 0; this.route = null;
  }
  // Ziel eines Nebenjobs (null = keins)
  setJob(x, z, name, r) {
    this.drop(this.job);
    this.job = x === null ? null : this.make(x, z, name, NAVI.job, r);
    this.t = 0; this.route = null;
  }

  // ---------- Suche ----------
  // Fahrzeit von jedem Knoten zum Ziel; via = Kante, auf der es von dort weitergeht (-1 = Zielkante)
  table(loc, oneway) {
    const N = this.nav, E = N.edges, g = this.G.edges, n = N.n;
    const dist = new Float64Array(n).fill(Infinity), via = new Int32Array(n).fill(-2);
    const H = naviHeap();
    const push = (node, d, ei) => { if (d < dist[node]) { dist[node] = d; via[node] = ei; H.push(d, node); } };
    const e = E[loc.edge];
    push(e.a, loc.s / e.s, -1);
    if (!(oneway && g[loc.edge].o)) push(e.b, (e.len - loc.s) / e.s, -1);
    while (H.size()) {
      const [d, node] = H.pop();
      if (d > dist[node]) continue;
      for (const ei of N.adj[node]) {
        const ed = E[ei];
        // gefahren wird vom anderen Ende hierher: bei Einbahnstraßen nur a → b
        if (ed.b === node) push(ed.a, d + ed.cost, ei);
        if (ed.a === node && !(oneway && g[ei].o)) push(ed.b, d + ed.cost, ei);
      }
    }
    return { dist, via, loc, oneway };
  }

  // Zusammenhängendes Netz: Kanten, die von überall erreichbar sind und wieder herausführen (abgetrennte Stücke etwa in
  // der Fußgängerzone am Rathaus fallen weg). Einmal je Verkehrsart berechnet.
  main(drive) {
    const key = drive ? 'mainCar' : 'mainFoot';
    if (this[key]) return this[key];
    const N = this.nav, E = N.edges, g = this.G.edges;
    const flood = (start, rev) => {
      const seen = new Uint8Array(N.n), st = [start]; seen[start] = 1;
      while (st.length) {
        const v = st.pop();
        for (const ei of N.adj[v]) {
          const e = E[ei], one = drive && g[ei].o;
          const o = e.a === v ? (one && rev ? -1 : e.b) : (one && !rev ? -1 : e.a);
          if (o >= 0 && !seen[o]) { seen[o] = 1; st.push(o); }
        }
      }
      return seen;
    };
    let best = null, bn = 0;
    for (let k = 0; k < 40 && bn < N.n * 0.5; k++) {
      const v = Math.floor((k * 0.618 % 1) * N.n), f = flood(v, false), b = flood(v, true);
      let c = 0;
      for (let i = 0; i < N.n; i++) c += f[i] &= b[i];
      if (c > bn) { bn = c; best = f; }
    }
    return this[key] = best;
  }
  locate(x, z, max, drive) {
    const M = this.main(drive), N = this.nav;
    let best = null, bd = max;
    for (let r = 50; !best; r = Math.min(r * 3, max)) {
      for (const code of N.segGrid.query(x, z, r, this._q || (this._q = []))) {
        const ei = Math.floor(code / 4096), k = (code % 4096) * 2, e = N.edges[ei];
        if (!M[e.a] || !M[e.b]) continue;
        const c = U.closestOnSeg(x, z, e.p[k], e.p[k + 1], e.p[k + 2], e.p[k + 3]), d = Math.hypot(c[0] - x, c[1] - z);
        if (d < bd && d <= r) { bd = d; best = { edge: ei, s: e.cum[k / 2] + (e.cum[k / 2 + 1] - e.cum[k / 2]) * c[2], x: c[0], z: c[1], d }; }
      }
      if (r >= max) break;
    }
    return best;
  }

  // Richtung einer Kante 12 m hinter (out) bzw. vor (in) dem Knoten; dir 1: a → b
  dirAt(ei, dir, atEnd) {
    const e = this.nav.edges[ei], L = Math.min(12, e.len), out = [];
    const s0 = atEnd ? e.len - L : 0, s1 = atEnd ? e.len : L;
    if (dir > 0) this.nav.appendEdge(e, s0, s1, out); else this.nav.appendEdge(e, e.len - s0, e.len - s1, out);
    const k = out.length;
    return Math.atan2(out[k - 2] - out[0], out[k - 1] - out[1]);
  }

  // Liegt die Einbahnkante auf einem kleinen Ring (Kreisverkehr)? Der Einbahnrichtung folgen, bis man wieder am Anfang ist
  isRing(ei) {
    const g = this.G.edges, E = this.nav.edges;
    if (!g[ei].o) return false;
    if (this.ring.has(ei)) return this.ring.get(ei);
    let ok = false;
    const walk = (cur, len, depth) => {
      if (ok || len > 190 || depth > 9) return;
      const node = E[cur].b;
      if (node === E[ei].a) { ok = true; return; }
      const inD = this.dirAt(cur, 1, true);
      for (const nx of this.nav.adj[node]) {
        if (nx === cur || !g[nx].o || E[nx].a !== node) continue;
        if (U.wrapAngle(this.dirAt(nx, 1, false) - inD) < -0.5) continue;   // im Kreis geht es nur links herum
        walk(nx, len + E[nx].len, depth + 1);
      }
    };
    walk(ei, E[ei].len, 0);
    this.ring.set(ei, ok);
    return ok;
  }

  // ---------- Fußwege der Innenstadt ----------
  // Das Straßennetz kennt keine Fußgängerzone. Zu Fuß gilt in der Innenstadt deshalb das Netz aller Wege (Straßen, Gassen,
  // Plätze, Treppen, Pfade); Punkte, die sich mehrere Wege teilen, sind die Kreuzungen. Nur das größte Stück zählt.
  // Hausdurchgänge sind im Spiel zugebaut: Wege durch Häuser oder zugestellte Stellen fallen weg.
  passable(ax, az, bx, bz) {
    const w = this.world, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5)), ux = (bx - ax) / L, uz = (bz - az) / L, c = this._pc || (this._pc = {});
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (w.insideBuilding(x, z, 0)) return false;
      if (![0, 0.8, -0.8, 1.5, -1.5].some(o => !w.collideCircle(x - uz * o, z + ux * o, 0.35, c).hit)) return false;
    }
    return true;
  }
  walkNet() {
    if (this._walk) return this._walk;
    const id = new Map(), X = [], Z = [], adj = [], seg = [];
    const node = (x, z) => {
      const k = Math.round(x * 4) + ',' + Math.round(z * 4);
      let i = id.get(k);
      if (i === undefined) { id.set(k, i = X.length); X.push(x); Z.push(z); adj.push([]); }
      return i;
    };
    for (const r of this.world.data.roads) {
      if (/motorway|trunk/.test(r.h || '')) continue;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const a = node(r.p[i], r.p[i + 1]), b = node(r.p[i + 2], r.p[i + 3]);
        if (a === b || !this.passable(X[a], Z[a], X[b], Z[b])) continue;
        const l = Math.hypot(X[a] - X[b], Z[a] - Z[b]);
        adj[a].push(b, l); adj[b].push(a, l); seg.push([a, b]);
      }
    }
    const comp = new Int32Array(X.length).fill(-1);
    let best = -1, bn = 0;
    for (let s = 0; s < X.length; s++) {
      if (comp[s] >= 0) continue;
      const st = [s]; let c = 0; comp[s] = s;
      while (st.length) { const v = st.pop(); c++; for (let k = 0; k < adj[v].length; k += 2) { const o = adj[v][k]; if (comp[o] < 0) { comp[o] = s; st.push(o); } } }
      if (c > bn) { bn = c; best = s; }
    }
    const segs = seg.filter(q => comp[q[0]] === best), grid = new U.Grid(40);
    segs.forEach(([a, b], i) => grid.insert(i, Math.min(X[a], X[b]), Math.min(Z[a], Z[b]), Math.max(X[a], X[b]), Math.max(Z[a], Z[b])));
    return this._walk = { X, Z, adj, segs, grid };
  }
  // nächste Stelle im Fußwegenetz; free: möglichst eine, die von hier ohne Wand dazwischen erreichbar ist
  walkLocate(x, z, free) {
    const W = this.walkNet();
    for (const r of [40, 150]) {
      const L = [];
      for (const i of new Set(W.grid.query(x, z, r, []))) {
        const [a, b] = W.segs[i], c = U.closestOnSeg(x, z, W.X[a], W.Z[a], W.X[b], W.Z[b]), d = Math.hypot(c[0] - x, c[1] - z);
        if (d < r) L.push({ i, a, b, x: c[0], z: c[1], d });
      }
      if (!L.length) continue;
      L.sort((p, q) => p.d - q.d);
      return (free && L.slice(0, 16).find(p => p.d < 0.6 || this.passable(x, z, p.x, p.z))) || L[0];
    }
    return null;
  }
  // Fußweg in der Innenstadt; null, wenn Start oder Ziel außerhalb liegt
  walkFind(T, x, z) {
    const w = this.world;
    if (!w.inCoreRect(x, z) || !w.inCoreRect(T.x, T.z)) return null;
    const W = this.walkNet(), to = (p, n) => Math.hypot(W.X[n] - p.x, W.Z[n] - p.z);
    if (T.tab.walk === undefined) {
      const loc = this.walkLocate(T.x, T.z);
      T.tab.walk = null;
      if (loc) {
        const dist = new Float64Array(W.X.length).fill(Infinity), via = new Int32Array(W.X.length).fill(-1), H = naviHeap();
        const push = (n, d, v) => { if (d < dist[n]) { dist[n] = d; via[n] = v; H.push(d, n); } };
        push(loc.a, to(loc, loc.a), -1); push(loc.b, to(loc, loc.b), -1);
        while (H.size()) { const [d, n] = H.pop(); if (d > dist[n]) continue; const A = W.adj[n]; for (let k = 0; k < A.length; k += 2) push(A[k], d + A[k + 1], n); }
        T.tab.walk = { loc, dist, via };
      }
    }
    const C = T.tab.walk, st = C && this.walkLocate(x, z, true);
    if (!st) return null;
    const path = [x, z, st.x, st.z];
    if (st.i !== C.loc.i) {
      let n = to(st, st.a) + C.dist[st.a] < to(st, st.b) + C.dist[st.b] ? st.a : st.b;
      for (let guard = 0; n >= 0 && guard < 20000; guard++) { path.push(W.X[n], W.Z[n]); n = C.via[n]; }
    }
    path.push(C.loc.x, C.loc.z);
    let len = 0;
    for (let i = 2; i < path.length; i += 2) len += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    return { path, len, time: len / 5, turns: [], end: [C.loc.x, C.loc.z], back: false };
  }

  // Weg von (x, z) zum Ziel; heading (im Auto): Wenden kostet 12 s, sonst zeigte die Route ständig nach hinten
  find(T, x, z, drive, heading) {
    if (drive === false) { const w = this.walkFind(T, x, z); if (w) return w; }
    const N = this.nav, E = N.edges, g = this.G.edges;
    const key = drive ? 'car' : 'foot';
    if (T.tab[key] === undefined) {
      const loc = this.locate(T.x, T.z, 1500, drive);
      T.tab[key] = loc ? this.table(loc, drive) : null;
    }
    const C = T.tab[key], st = C && this.locate(x, z, 800, drive);
    if (!st) return null;
    const e = E[st.edge], ow = drive && g[st.edge].o, goal = C.loc, q = [];
    let back = 0, fwd = 0;
    if (drive && heading !== undefined) {
      N.appendEdge(e, Math.max(0, st.s - 3), Math.min(e.len, st.s + 3), q);
      const k = q.length, dot = (q[k - 2] - q[0]) * Math.sin(heading) + (q[k - 1] - q[1]) * Math.cos(heading);
      if (dot < 0) fwd = 12; else back = 12;
    }
    const cand = [];
    if (st.edge === goal.edge) {
      const ds = goal.s - st.s;
      if (ds >= 0 || !ow) cand.push([Math.abs(ds) / e.s + (ds >= 0 ? fwd : back), 0]);
    }
    if (isFinite(C.dist[e.b])) cand.push([(e.len - st.s) / e.s + C.dist[e.b] + fwd, 1]);
    if (isFinite(C.dist[e.a]) && !ow) cand.push([st.s / e.s + C.dist[e.a] + back, -1]);
    if (!cand.length) {
      // aus einer Sackgasse gegen die Einbahnrichtung hinaus: dann eben wie zu Fuß
      return drive ? this.find(T, x, z, 0) : null;
    }
    cand.sort((a, b) => a[0] - b[0]);
    const path = [x, z], turns = [], legs = [], dir = cand[0][1];
    let time = cand[0][0] - (dir > 0 ? fwd : dir < 0 ? back : goal.s >= st.s ? fwd : back);
    if (!dir) N.appendEdge(e, st.s, goal.s, path);
    else {
      N.appendEdge(e, st.s, dir > 0 ? e.len : 0, path);
      let node = dir > 0 ? e.b : e.a, ein = st.edge, din = dir;
      for (let guard = 0; guard < 20000; guard++) {
        const ei = C.via[node], last = ei === -1, eo = last ? goal.edge : ei;
        if (ei === -2) break;
        const ed = E[eo], dout = ed.a === node ? 1 : -1;
        legs.push({ k: path.length, node, ein, din, eo, dout });
        if (last) { N.appendEdge(ed, dout > 0 ? 0 : ed.len, goal.s, path); break; }
        N.appendEdge(ed, dout > 0 ? 0 : ed.len, dout > 0 ? ed.len : 0, path);
        node = dout > 0 ? ed.b : ed.a; ein = eo; din = dout;
      }
    }
    // Wegstrecke bis zu jedem Punkt
    const cum = [0];
    for (let i = 2; i < path.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]));
    // Abbiegungen: nur an echten Kreuzungen; im Kreisverkehr zählen die Ausfahrten
    let ring = drive && this.isRing(st.edge) ? { d: 0, kind: 'ring', exit: 0 } : null;
    if (ring) turns.push(ring);
    for (const l of legs) {
      const d = cum[l.k / 2 - 1], name = g[l.eo].n || '';
      const inR = drive && this.isRing(l.ein), outR = drive && this.isRing(l.eo);
      if (inR || outR) {
        if (!inR) { ring = { d, kind: 'ring', exit: 0, name: '' }; turns.push(ring); }
        else {
          const exits = N.adj[l.node].filter(k => k !== l.ein && !this.isRing(k) && !(g[k].o && E[k].b === l.node)).length;
          if (ring && exits) ring.exit++;
          if (!outR && ring) { ring.name = name; ring = null; }
        }
        continue;
      }
      if (N.adj[l.node].length < 3) continue;
      const a = U.wrapAngle(this.dirAt(l.eo, l.dout, false) - this.dirAt(l.ein, l.din, true));
      if (l.eo === l.ein || Math.abs(a) > 2.95) turns.push({ d, kind: 'uturn', name });
      else if (Math.abs(a) > NAVI.turn) turns.push({ d, kind: a > 0 ? 'left' : 'right', name, sharp: Math.abs(a) > 2 });
    }
    const n = path.length;
    return { path, len: cum[cum.length - 1], time, turns, end: [path[n - 2], path[n - 1]], back: (dir > 0 && fwd > 0) || (dir < 0 && back > 0) };
  }

  refresh(x, z, drive, heading) {
    const T = this.target;
    this.route = T ? this.find(T, x, z, drive, heading) : null;
  }

  // ---------- Takt ----------
  // P: { x, z, drive, fly, heading, speed, hide } – hide: Rennen, Wohnung, Filmszene
  update(dt, P) {
    const T = this.target;
    if (!T || P.hide) { this.show(null); this.t = 0; return; }
    if ((this.t -= dt) > 0) return;
    this.t = NAVI.every;
    const air = Math.hypot(T.x - P.x, T.z - P.z);
    this.refresh(P.x, P.z, P.drive, P.heading);
    if (P.fly) this.route = null;
    const R = this.route;
    // angekommen: am Ziel, oder am Ende der Straße bzw. des Weges, wenn das Ziel gleich daneben liegt (Gebäude, Park)
    if (T === this.user && (air < T.r || (R && (P.drive ? R.len < 12 && air < 45 : R.len < 6 && air < 90)))) {
      this.ui.toast('Ziel erreicht: ' + T.name, 2.5);
      this.audio.beep(880, 0.12, 0, 'triangle', 0.16); this.audio.beep(1175, 0.22, 0.13, 'triangle', 0.16);
      this.clear(); this.show(null);
      return;
    }
    this.show(this.instruction(P, T, air));
  }

  dist(m) { return m >= 9950 ? Math.round(m / 1000) + ' km' : m >= 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m'; }

  instruction(P, T, air) {
    const R = this.route, off = R ? Math.hypot(T.x - R.end[0], T.z - R.end[1]) : 0;
    const dirIcon = (x, z) => ({ icon: 'dir', rot: P.heading - Math.atan2(x - P.x, z - P.z) });
    if (!R || R.path.length < 4 || (!P.drive && air < 25) || R.len < 15) {
      return { ...dirIcon(T.x, T.z), big: this.dist(air), text: P.fly ? 'Luftlinie zum Ziel' : off > 45 && P.drive ? 'Ziel liegt neben der Straße' : 'Zum Ziel', name: T.name, rest: '', color: T.color };
    }
    const rest = `${this.dist(R.len)}${P.drive ? ' · ' + Math.max(1, Math.round(R.time / 60)) + ' min' : ''}`;
    if (!P.drive) {
      // zu Fuß: Pfeil zum Weg 12 m voraus, keine Abbiegeansagen
      let i = 2, acc = 0;
      while (i < R.path.length - 2 && acc < 12) { acc += Math.hypot(R.path[i] - R.path[i - 2], R.path[i + 1] - R.path[i - 1]); i += 2; }
      return { ...dirIcon(R.path[i], R.path[i + 1]), big: this.dist(R.len), text: 'Zu Fuß zum Ziel', name: T.name, rest: '', color: T.color };
    }
    if (R.back) return { icon: 'uturn', big: '', text: 'Bitte wenden', name: T.name, rest, color: T.color };
    const t = R.turns.find(q => q.d > 4 || q.kind === 'ring');
    if (!t) return { icon: 'straight', big: this.dist(R.len), text: 'Geradeaus bis zum Ziel', name: T.name, rest, color: T.color };
    const near = t.d < 25, exit = Math.max(1, t.exit || 1);
    const what = { left: t.sharp ? 'scharf links' : 'links abbiegen', right: t.sharp ? 'scharf rechts' : 'rechts abbiegen', uturn: 'wenden', ring: `Kreisverkehr: ${exit}. Ausfahrt` }[t.kind];
    return { icon: t.kind, big: near ? 'Jetzt' : this.dist(t.d), text: what + (t.name ? ' · ' + t.name : ''), name: T.name, rest, color: T.color };
  }

  show(I) {
    const el = this.panel;
    if (!el) return;
    el.classList.toggle('hidden', !I);
    if (!I) return;
    const paths = {
      straight: 'M16 28V6M8 13l8-8 8 8', left: 'M22 28V15H7M13 8l-7 7 7 7', right: 'M10 28V15h15M19 8l7 7-7 7',
      uturn: 'M23 28V12a6.5 6.5 0 0 0-13 0v11M4 17l6 7 6-7', ring: 'M16 29v-5M16 24a8 8 0 1 0-8-8M4 11l4 5 5-4', dir: 'M16 28V6M8 13l8-8 8 8',
    };
    const e = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const rot = I.icon === 'dir' ? Math.round(U.wrapAngle(I.rot) * 18 / Math.PI) * 10 : 0;
    const html = `<svg viewBox="0 0 32 32" style="transform:rotate(${rot}deg)"><path d="${paths[I.icon]}"/></svg>
      <div><b>${e(I.big)}</b><span>${e(I.text)}</span><small><i style="background:${I.color}"></i>${e(I.name)}${I.rest ? ' · ' + e(I.rest) : ''}</small></div>`;
    if (html !== this._html) { el.innerHTML = html; this._html = html; }
  }

  // Minikarte und Stadtplan
  mapInfo() { const T = this.target; return T ? { x: T.x, z: T.z, color: T.color, name: T.name, path: this.route && this.route.path } : null; }
}
