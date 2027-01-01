// Marktplatz (seit v3.36.0): Naturstein-Pflaster mit Fototextur, Nässe, Pfützen und ebener Spiegelung, Prinz-Albert-Denkmal
// als Figur, Marktstände mit Körben und Ware, Blumenkübel, Tauben. Nur Stufe „voll“ mit WebGL und three.js als ES-Modul;
// sonst bleiben die gebauten Formen aus js/props.js und das gemalte Pflaster aus js/world.js.
// ?markt=0 schaltet alles ab, ?spiegel=0 nur die Spiegelung. Dateien und Herkunft: assets/markt/LIZENZEN.md.
'use strict';

const MARKET = {
  cx: 4, cz: 18, r: 105,          // Umkreis, in dem Plätze und Fußgängerzone das neue Pflaster bekommen (m)
  stone: 1.35,                    // Kantenlänge der Pflastertextur (m): Steine etwa 13 cm
  px: 420, far: 190,              // Höhe des Spiegelbilds in Pixeln, Sichtweite darin
  fruit: ['apfel', 'birne', 'zitrone', 'zwiebel', 'kartoffel'],
  goods: ['apfel', 'birne', 'zitrone', 'zwiebel', 'kartoffel', 'apfel', 'zitrone', 'kartoffel'],
};

const MarketKit = {
  parts: {}, tex: {}, ready: false, U: null, mirror: null, grounds: [],
  on() {
    return !!window.QUALITY && window.QUALITY.level === 'voll' && /build\/three\.module\.js$/.test(window.THREE_SRC || '') &&
      !/[?&]markt=0\b/.test(location.search) && !/[?&]gfx=webgpu/.test(location.search) && /^https?:$/.test(location.protocol);
  },
  async load() {
    if (!this.on()) return;
    const base = window.THREE_SRC.replace(/build\/three\.module\.js$/, '') + 'examples/jsm/';
    const [gl, rf, rb] = await Promise.all(['loaders/GLTFLoader.js', 'objects/Reflector.js', 'geometries/RoundedBoxGeometry.js'].map(f => import(base + f)));
    this.Reflector = rf.Reflector; this.Rounded = rb.RoundedBoxGeometry;
    const L = new gl.GLTFLoader(), T = new THREE.TextureLoader();
    const names = ['albert', 'taube', 'taubenkopf', 'korb', 'kuebel', 'fass'].concat(MARKET.fruit);
    await Promise.all(names.map(async n => {
      const g = await L.loadAsync(`assets/markt/${n}.glb`); g.scene.updateMatrixWorld(true);
      const list = []; g.scene.traverse(m => { if (m.isMesh) { const q = m.geometry.clone(); q.applyMatrix4(m.matrixWorld); m.material.side = THREE.FrontSide; list.push([q, m.material]); } });
      this.parts[n] = list;
    }).concat(['farbe', 'normal', 'arm'].map(async n => {
      const t = await T.loadAsync(`assets/markt/pflaster-${n}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (n === 'farbe') t.colorSpace = THREE.SRGBColorSpace;
      this.tex[n] = t;
    })));
    this.ready = true;
  },
  // Umbauten an den Häusern (js/world.js, js/landmarks.js) nur hier und nur in „voll“: Die übrigen Stufen und die Stadt bleiben gleich
  walls(x, z) { return this.ready && Math.hypot(x - MARKET.cx, z - MARKET.cz) < 95; },
  // Putzfarben rund um den Platz: gedeckter und etwas dunkler als die Palette, wie echte Mineralfarben
  tone(c, x, z) { if (!this.walls(x, z)) return c; const h = {}; c.getHSL(h); return c.setHSL(h.h, h.s * 0.66, h.l * 0.93); },
  near(x, z, m = 0) { return this.ready && Math.hypot(x - MARKET.cx, z - MARKET.cz) < MARKET.r + m; },

  // ---------- Pflaster ----------
  // Platzflächen und Fußgängerzonen-Bänder im Umkreis sammelt world.js hier statt in der aufmultiplizierten Struktur.
  // Die legte sich an Überlappungen mehrfach übereinander und wurde dort fast schwarz.
  // W: Welt, chunks: Chunks mit den Dreiecken
  ground(W, chunks) {
    this.fitPlane(W);
    const mat = this.groundMaterial();
    for (const m of chunks.meshes(mat, { receive: true })) { m.position.y = 0.012; W.group.add(m); this.grounds.push(m); }
  },
  // Ausgleichsebene durch den Platz: Er fällt etwa 1 m auf 60 m, die Spiegelebene neigt sich mit
  fitPlane(W) {
    let n = 0, sx = 0, sz = 0, sy = 0, sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0;
    for (let x = -28; x <= 36; x += 4) for (let z = -12; z <= 48; z += 4) { const y = W.heightAt(x, z) + 0.082; n++; sx += x; sz += z; sy += y; sxx += x * x; szz += z * z; sxz += x * z; sxy += x * y; szy += z * y; }
    const mx = sx / n, mz = sz / n, my = sy / n, a = sxx - n * mx * mx, b = sxz - n * mx * mz, c = szz - n * mz * mz, d = sxy - n * mx * my, e = szy - n * mz * my, D = a * c - b * b;
    const gx = (d * c - e * b) / D, gz = (e * a - d * b) / D;
    this.plane = { gx, gz, y0: my - gx * mx - gz * mz };
  },
  groundMaterial() {
    const P = this.plane, mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.tex.farbe, normalMap: this.tex.normal, roughness: 1, metalness: 0, color: '#b9b6b0',
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    mat.normalScale.set(1, 1);
    const on = !/[?&]spiegel=0\b/.test(location.search);
    if (on) this.mirror = this.makeMirror();
    const U = this.U = { tArm: { value: this.tex.arm }, uWet: ATMO.uniforms.uWet, uMT: { value: 0 }, uRain: { value: 0 }, uPl: { value: new THREE.Vector3(P.gx, P.gz, P.y0) },
      tSp: { value: this.mirror ? this.mirror.tex : null }, uSpM: { value: this.mirror ? this.mirror.matrix : new THREE.Matrix4() }, uSpOn: { value: 0 } };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec4 vMS; uniform mat4 uSpM;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = position.xz / ${MARKET.stone.toFixed(2)}; vNormalMapUv = vMapUv;`)
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = modelMatrix * vec4(transformed, 1.0); vMP = w.xyz; vMS = uSpM * w; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMP; varying vec4 vMS; uniform sampler2D tArm, tSp; uniform float uWet, uMT, uRain, uSpOn; uniform vec3 uPl;
        float mPf = 0.0, mBand = 0.0; vec3 mArm; vec2 mRing = vec2(0.0);
        float mH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float mN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mH(i), mH(i + vec2(1, 0)), f.x), mix(mH(i + vec2(0, 1)), mH(i + vec2(1, 1)), f.x), f.y); }
        vec2 mRinge(vec2 p) { vec2 s = vec2(0.0);
          for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 2.3 : 3.7) + float(k) * 9.1, c = floor(q); float z = mH(c + 3.7), t = fract(uMT * (0.8 + z * 0.5) + z * 7.0);
            vec2 d = fract(q) - 0.5 - (vec2(mH(c), mH(c + 1.3)) - 0.5) * 0.5; float l = length(d), w = sin((l - t * 0.42) * 55.0) * smoothstep(0.07, 0.0, abs(l - t * 0.42)) * (1.0 - t); s += d / max(l, 0.01) * w; }
          return s; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          mArm = texture2D(tArm, vMapUv).rgb;                                          // Verdeckung, Rauheit, Höhe
          float nah = smoothstep(70.0, 12.0, length(vViewPosition));
          // helle Granitbänder: Ringe und Strahlen um das Denkmal (recherche/referenz-coburg.md), nur auf dem Platz
          { vec2 q = vMP.xz - vec2(5.0, 12.0); float r = length(q), a = atan(q.y, q.x), w = fwidth(r) + 0.02;
            float ring = min(abs(r - 6.5), min(abs(r - 13.0), abs(r - 19.5))), s = abs(fract(a * 12.0 / 6.2831853) - 0.5) * r * 0.5235988;
            mBand = (1.0 - smoothstep(0.2, 0.2 + w, ring)); mBand = max(mBand, (1.0 - smoothstep(0.17, 0.17 + w, s)) * step(6.5, r) * step(r, 19.5)); }
          float gross = mN(vMP.xz * 0.21) * 0.55 + mN(vMP.xz * 0.9 + 7.0) * 0.3 + mN(vMP.xz * 3.1) * 0.15;   // Laufspuren, Flecken, alte Ausbesserungen
          diffuseColor.rgb *= mix(1.0, mArm.r, 0.75) * (0.78 + 0.44 * gross);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(1.62, 1.58, 1.5), mBand * 0.7);
          float pf = mN(vMP.xz * 0.28 + 3.0) * 0.6 + mN(vMP.xz * 1.15 + 11.0) * 0.4;
          mPf = smoothstep(0.56, 0.68, pf + (0.5 - mArm.b) * 0.16) * smoothstep(0.35, 0.95, uWet);
          diffuseColor.rgb *= mix(1.0, 0.56, uWet * (0.72 + 0.28 * mPf));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.72 + 0.28 * mArm.g, 0.34 + 0.25 * (1.0 - mArm.b), uWet), 0.04, mPf);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { mRing = uRain > 0.02 ? mRinge(vMP.xz) * uRain * smoothstep(26.0, 6.0, length(vViewPosition)) : vec2(0.0);
            vec3 eb = normalize((viewMatrix * vec4(-uPl.x + mRing.x * 0.3, 1.0, -uPl.y + mRing.y * 0.3, 0.0)).xyz);
            normal = normalize(mix(eb, normal, (1.0 - mPf) * mix(0.25, 1.0, nah))); }`)
        // Spiegelung nach Blickwinkel; raue, nur feuchte Steine lesen gröbere Mipstufen. Abseits der Spiegelebene ausgeblendet
        .replace('#include <opaque_fragment>', `if (uSpOn > 0.01) {
            vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz), V = normalize(cameraPosition - vMP);
            float f = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0), ab = 1.0 - smoothstep(0.1, 0.32, abs(vMP.y - (uPl.z + uPl.x * vMP.x + uPl.y * vMP.z)));
            vec2 st = vMS.xy / vMS.w + (N.xz + uPl.xy) * 0.07; float rand = smoothstep(0.0, 0.04, min(min(st.x, 1.0 - st.x), min(st.y, 1.0 - st.y)));
            vec3 R = min(textureLod(tSp, clamp(st, 0.002, 0.998), roughnessFactor * 6.0).rgb, vec3(14.0));
            outgoingLight = mix(outgoingLight, R, clamp(uSpOn * ab * rand * f * mix(0.55, 1.0, mPf), 0.0, 1.0)); }
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'markt-boden';
    return mat;
  },

  // ---------- Ebene Spiegelung ----------
  makeMirror() {
    const r = new this.Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: Math.round(MARKET.px * 16 / 9), textureHeight: MARKET.px, clipBias: 0.01, multisample: 0 });
    const P = this.plane, x = MARKET.cx, z = MARKET.cz;
    r.position.set(x, P.y0 + P.gx * x + P.gz * z, z);
    r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-P.gx, 1, -P.gz).normalize()); r.updateMatrixWorld(true);
    const tex = r.getRenderTarget().texture; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    return { r, tex, matrix: new THREE.Matrix4(), inv: r.matrixWorld.clone().invert(), cam: new THREE.PerspectiveCamera(), ready: false };
  },
  // vor jedem Bild (js/game.js): nur bei Nässe und in der Nähe des Platzes, sonst kostenlos
  render(renderer, scene, camera, rain, drops, labels) {
    const U = this.U; if (!U) return;
    U.uRain.value = rain; U.uMT.value = (performance.now() / 1000) % 1000;
    const M = this.mirror, wet = ATMO.uniforms.uWet.value, c = camera.position, d = Math.hypot(c.x - MARKET.cx, c.z - MARKET.cz);
    const k = M ? U2.smooth(0.15, 0.6, wet) * (1 - U2.smooth(60, 80, d)) * (1 - U2.smooth(14, 30, c.y - this.plane.y0)) : 0;
    U.uSpOn.value = M && M.ready ? k : 0;
    if (k < 0.01) return;
    // ohne fertige Schattenkarte meldet WebGL einen Fehler (falscher Sampler-Typ): dann ein Bild warten
    if (!M.ready) { let ok = true; scene.traverseVisible(o => { if (o.isLight && o.castShadow && !o.shadow.map) ok = false; }); if (!ok) return; }
    const q = M.cam; q.copy(camera, false); q.far = MARKET.far; q.updateProjectionMatrix(); q.matrixWorld.copy(camera.matrixWorld); q.matrixWorldInverse.copy(camera.matrixWorldInverse);
    const list = this.grounds.concat(drops || [], labels || []),   // Boden, Regen und schwebende Schilder spiegeln sich nicht
       vis = list.map(o => o.visible), info = renderer.info.autoReset;
    for (const o of list) o.visible = false;
    M.r.forceUpdate = true; M.r.onBeforeRender(renderer, scene, q); renderer.info.autoReset = info;
    list.forEach((o, i) => { o.visible = vis[i]; });
    M.matrix.copy(M.r.material.uniforms.textureMatrix.value).multiply(M.inv); M.ready = true;
  },

  // ---------- Requisiten ----------
  has(n) { return this.ready && !!this.parts[n]; },
  // Formen für die Tabelle in CityProps.makeMeshes (gleicher Ursprung und gleiche Ausrichtung wie die gebauten)
  defs(D, items, striped) {
    if (!this.ready) return;
    const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
    const box = (w, h, d, x, y, z, rx = 0, rz = 0, r = 0.012) => { const g = new this.Rounded(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
    const join = gs => { const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); } return out; };
    const wuv = (g, m) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); y > x && y > z ? u.setXY(i, p.getX(i) / m, p.getZ(i) / m) : x > z ? u.setXY(i, p.getY(i) / m, p.getZ(i) / m) : u.setXY(i, p.getX(i) / m, p.getY(i) / m); } return g; };
    const wood = std({ map: this.woodTexture(), roughness: 0.8 }), granit = std({ map: this.graniteTexture(), roughness: 0.55 });
    // Denkmal: Figur und Sockel aus Granit mit Stufen, Gesimsen und Inschrift
    this.parts.albert[0][1].envMapIntensity = 1.3; D.statue = this.parts.albert;
    const ped = [box(3.2, 0.2, 3.2, 0, 0.06, 0, 0, 0, 0.03), box(2.7, 0.2, 2.7, 0, 0.24, 0, 0, 0, 0.03), box(2.15, 0.34, 2.15, 0, 0.5, 0, 0, 0, 0.04), box(1.95, 0.1, 1.95, 0, 0.71, 0, 0, 0, 0.045), box(1.62, 1.72, 1.62, 0, 1.6, 0, 0, 0, 0.02),
      box(1.78, 0.1, 1.78, 0, 2.47, 0, 0, 0, 0.045), box(2.0, 0.16, 2.0, 0, 2.6, 0, 0, 0, 0.03), box(1.84, 0.1, 1.84, 0, 2.72, 0, 0, 0, 0.045), box(1.62, 0.16, 1.62, 0, 2.84, 0, 0, 0, 0.02)];
    for (let k = 0; k < 4; k++) for (const e of [-1, 1]) for (const [w, h, x, y] of [[0.06, 1.34, e * 0.63, 1.6], [1.32, 0.06, 0, 1.6 + e * 0.64]]) { const g = box(w, h, 0.05, x, y, 0.81); g.rotateY(k * Math.PI / 2); ped.push(g); }
    const plate = new THREE.PlaneGeometry(0.95, 0.5).toNonIndexed(); plate.translate(0, 1.72, 0.822);
    D.pedestal = [[wuv(join(ped), 1.1), granit], [plate, std({ map: this.plateTexture(), roughness: 0.45, metalness: 0.4 })]];
    // Marktstand: Bock mit Brettern, Schürze aus Stoff, runde Pfosten, geschwungenes Dach mit Zackenkante
    const st = [], leg = (x, z) => { const g = new THREE.CylinderGeometry(0.032, 0.036, 2.42, 8).toNonIndexed(); g.translate(x, 1.21, z); return g; };
    for (const x of [-1.45, 1.45]) for (const z of [-0.65, 0.65]) st.push(leg(x, z));
    for (let k = 0; k < 7; k++) st.push(box(3.05, 0.035, 0.195, 0, 0.9, -0.62 + k * 0.207));
    st.push(box(3.05, 0.11, 0.03, 0, 0.9, 0.74), box(3.05, 0.11, 0.03, 0, 0.9, -0.74));
    for (const x of [-1.2, 0, 1.2]) { st.push(box(0.06, 0.92, 0.05, x, 0.44, 0.4, 0.22), box(0.06, 0.92, 0.05, x, 0.44, -0.4, -0.22), box(0.05, 0.05, 0.9, x, 0.34, 0)); }
    st.push(box(3.0, 0.05, 0.05, 0, 2.36, 0.65), box(3.0, 0.05, 0.05, 0, 2.36, -0.65));
    const cl = new THREE.PlaneGeometry(3.0, 0.72, 60, 3); { const p = cl.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 17) * 0.025 * (1 - p.getY(i) / 0.5) + Math.sin(p.getX(i) * 7.3) * 0.015); cl.computeVertexNormals(); }
    const c1 = cl.toNonIndexed(); c1.translate(0, 0.49, 0.77); const c2 = cl.toNonIndexed(); c2.rotateY(Math.PI); c2.translate(0, 0.49, -0.77);
    const roof = new THREE.PlaneGeometry(3.5, 2.2, 48, 16); { const p = roof.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = p.getY(i) / 1.1, a = Math.abs(s), eck = Math.max(0, a - 0.84) / 0.16, zack = eck > 0.9 ? Math.abs(Math.sin(x / 3.5 * Math.PI * 8)) * 0.07 : 0;
      const z = Math.sign(s) * Math.min(a, 0.84) / 0.84 * 0.93, y = 0.42 * (1 - Math.pow(Math.min(a, 0.84) / 0.84, 1.15)) - Math.sin(Math.min(a, 0.84) / 0.84 * Math.PI) * 0.045 - eck * 0.2 - zack + 0.05 + Math.cos(x / 3.5 * Math.PI) * 0.02; p.setXYZ(i, x, y, z); } roof.computeVertexNormals(); }
    const rf = striped.clone(); rf.side = THREE.DoubleSide; rf.shadowSide = THREE.DoubleSide;
    D.stall = [[wuv(join(st), 0.9), wood], [join([c1, c2]), std({ color: '#3d5a45', roughness: 0.95, side: THREE.DoubleSide })]];
    D.stallRoof = [[roof, rf, 'color']];
    delete items.goods;
    // Blumenkübel: Holzkasten, Laub und Blüten aus Karten; die bisherige Zufallsfarbe färbt die Blüten
    const kb = this.parts.kuebel.map(([g, m]) => { const q = g.clone(); q.scale(1.05, 1.25, 1.75); return [q, m]; }); D.planter = kb;
    const [lf, bl] = this.flowerCards(), cols = ['#d8385e', '#f0a5bd', '#f4f0ea', '#e8632a', '#b04a9a', '#f2c53d'];
    (items.bush || []).forEach((o, i) => { o.c = new THREE.Color(cols[(i * 7 + Math.round(Math.abs(o.x) * 3)) % cols.length]); });
    const tx = this.flowerTexture(), fm = std({ map: tx, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
    D.bush = [[lf, fm], [bl, fm.clone(), 'color']];
    this.fill(items);
  },
  // Körbe mit Ware auf jedem Stand, Fässer daneben (Instanzen)
  fill(items) {
    const R = U.rng(77), put = (k, o) => (items[k] || (items[k] = [])).push(o);
    (items.stall || []).forEach((s, si) => {
      const C = Math.cos(s.ry), Sn = Math.sin(s.ry), w = (x, z) => [s.x + C * x + Sn * z, s.z - Sn * x + C * z];
      for (let k = 0; k < 8; k++) {
        const lx = -1.13 + (k % 4) * 0.755 + (R() - 0.5) * 0.05, lz = k < 4 ? 0.36 : -0.3, [x, z] = w(lx, lz), kind = MARKET.goods[(k + si * 3) % 8], tilt = k < 4 ? 0.16 : 0;
        put('korb', { x, y: s.y + 0.925 + tilt * 0.2, z, ry: s.ry + (R() - 0.5) * 0.12, rx: tilt, s: [1.72, 1.35, 1.75] });
        const n = kind === 'birne' ? 7 : 24;
        for (let i = 0; i < n; i++) {
          const lay = i < n * 0.55 ? 0 : i < n * 0.86 ? 1 : 2, sp = 1 - lay * 0.3, a = lx + (R() - 0.5) * 0.48 * sp, b = lz + (R() - 0.5) * 0.34 * sp, [fx, fz] = w(a, b), q = 0.95 + R() * 0.25;
          put(kind, { x: fx, y: s.y + 0.965 + lay * 0.06 + tilt * (0.2 - (b - lz)), z: fz, ry: R() * 6.28, rx: kind === 'birne' ? 0 : (R() - 0.5) * 1.6, s: [q, q, q] });
        }
      }
      if (si % 2 === 0) { const [x, z] = w(-2.15, 0.1); put('fass', { x, y: s.y, z, ry: R() * 6, s: [0.95, 0.95, 0.95] }); }
    });
  },
  extra() { return this.ready ? ['korb', 'fass'].concat(MARKET.fruit) : []; },

  // ---------- gemalte Texturen ----------
  canvas(w, h, f, srgb = true) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; },
  woodTexture() {
    return this._wood || (this._wood = this.canvas(256, 256, (c, w, h) => { const r = U.rng(5); c.fillStyle = '#8c6a48'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const y = r() * h, v = r(); c.strokeStyle = v < 0.6 ? `rgba(58,38,22,${0.05 + r() * 0.16})` : `rgba(214,178,132,${0.05 + r() * 0.1})`; c.lineWidth = 0.5 + r() * 1.8; c.beginPath(); const a = 1 + r() * 3, p = r() * 6; for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / w * 6.283 + p) * a); c.stroke(); }
      for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h; for (let k = 5; k > 0; k--) { c.strokeStyle = `rgba(48,28,14,${0.34 - k * 0.04})`; c.beginPath(); c.ellipse(x, y, k * 2.1, k * 1.1, 0, 0, 7); c.stroke(); } } }));
  },
  graniteTexture() {
    return this.canvas(512, 512, (c, w, h) => { const r = U.rng(9), id = c.createImageData(w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const k = r(), v = k < 0.16 ? 92 : k < 0.3 ? 176 : 132 + r() * 24; d[i] = v + 4; d[i + 1] = v; d[i + 2] = v - 3; d[i + 3] = 255; } c.putImageData(id, 0, 0);
      c.globalAlpha = 0.5; c.filter = 'blur(1px)'; c.drawImage(c.canvas, 0, 0); c.filter = 'none'; c.globalAlpha = 1; for (let i = 0; i < 26; i++) { const x = r() * w, g = c.createLinearGradient(0, 0, 0, h), a = 0.03 + r() * 0.05; g.addColorStop(0, `rgba(30,32,28,${a})`); g.addColorStop(1, 'rgba(30,32,28,0)'); c.fillStyle = g; c.fillRect(x, 0, 6 + r() * 30, h); } });
  },
  plateTexture() {
    return this.canvas(512, 270, (c, w, h) => { c.fillStyle = '#4a4232'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a58a4e'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#c9ac68'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 104px Cinzel, Georgia, serif'; c.fillText('ALBERT', w / 2, h / 2 + 6, w - 70); });
  },
  // Atlas 2 × 1: links Laub, rechts Blüten (weiß, die Instanzfarbe färbt)
  flowerTexture() {
    const t = this.canvas(512, 256, c => { const r = U.rng(31);
      for (let i = 0; i < 46; i++) { const x = 128 + (r() - 0.5) * 190, y = 128 + (r() - 0.5) * 190, a = r() * 6.28, l = 20 + r() * 20, g = 70 + r() * 70; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgb(${g * 0.52},${g},${g * 0.34})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.62, l, 0); c.quadraticCurveTo(0, l * 0.62, -l, 0); c.fill(); c.strokeStyle = `rgba(190,215,140,0.4)`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore(); }
      for (let i = 0; i < 9; i++) { const x = 384 + (r() - 0.5) * 170, y = 128 + (r() - 0.5) * 170, s = 17 + r() * 11; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + r() * 0.3, v = 205 + r() * 50; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.56, s * 0.42, a, 0, 7); c.fill(); } c.fillStyle = '#d9c06a'; c.beginPath(); c.arc(x, y, s * 0.24, 0, 7); c.fill(); } });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  },
  flowerCards() {
    const R = U.rng(13), make = (n, u0, s, y0, y1) => { const pos = [], nor = [], uv = [], m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3();
      for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 1.12, z = (R() - 0.5) * 0.56, h = y0 + (y1 - y0) * R() * (1 - Math.abs(x) * 0.5), k = s * (0.75 + R() * 0.5); m.makeRotationFromEuler(e.set((R() - 0.5) * 1.5 - 0.5, R() * 6.28, (R() - 0.5) * 0.9));
        const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => v.set(a * k, b * k, 0).applyMatrix4(m).toArray()); for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(q[j][0] + x, q[j][1] + h, q[j][2] + z); const l = Math.hypot(x * 0.5, 0.5, z); nor.push(x * 0.5 / l, 0.5 / l, z / l); uv.push(u0 + ([0, 1, 1, 0][j]) * 0.5, [0, 0, 1, 1][j]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
    return [make(46, 0, 0.17, -0.36, -0.02), make(26, 0.5, 0.13, -0.18, 0.08)];
  },
  // Flügel für fliegende Tauben: gewölbte Fläche, vorn wie hinten gleich (der zweite Flügel ist um 180° gedreht)
  wing() {
    const s = new THREE.Shape(); s.moveTo(0, -0.07); s.quadraticCurveTo(0.14, -0.1, 0.33, -0.015); s.lineTo(0.33, 0.015); s.quadraticCurveTo(0.14, 0.1, 0, 0.07);
    const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) / 0.33 * 2.6) * 0.03); g.computeVertexNormals(); return g;
  },
};
const U2 = { smooth: (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); } };
window.MarketKit = MarketKit;
