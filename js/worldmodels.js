// Weltobjekte als Modelle (seit 05.12.2026, PROJEKT.md 7.9 „Weltobjekte mit Modellen“): Poly-Haven-Modelle (CC0),
// aufbereitet mit bench/weltprep.html (assets/welt/*.glb, Herkunft assets/welt/LIZENZEN.md). js/props.js nimmt sie statt
// der gebauten Formen, wo eines geladen ist (Laternen der Fußgängerzone, Bänke, Café-Tische und -Stühle) und stellt
// zusätzlich Aufsteller vor Cafés und Kisten an die Marktstände. Nur Stufe „voll“, three.js als ES-Modul;
// ?worldmodels=0 schaltet ab (dann gebaute Formen wie bisher).
'use strict';

const WorldModels = {
  kinds: ['lantern', 'wallLantern', 'table', 'chair', 'bench', 'chalkboard', 'crate', 'utilityBox'],
  parts: {},          // Art → { main: [Geometrie, Material], head: Geometrie | null }
  ready: false,
  on() {
    return !!window.QUALITY && window.QUALITY.level === 'voll' && /build\/three\.module\.js$/.test(window.THREE_SRC || '') &&
      !/[?&]worldmodels=0\b/.test(location.search) && /^https?:$/.test(location.protocol);
  },
  async load() {
    if (!this.on()) return;
    const base = window.THREE_SRC.replace(/build\/three\.module\.js$/, '');
    const gl = await import(base + 'examples/jsm/loaders/GLTFLoader.js'), L = new gl.GLTFLoader();
    const res = await Promise.all(this.kinds.map(k => L.loadAsync('assets/welt/' + k + '.glb').catch(e => { console.warn('Weltobjekt fehlt:', k, e.message); return null; })));
    res.forEach((g, i) => {
      if (!g) return;
      const main = g.scene.getObjectByName('main'), head = g.scene.getObjectByName('head');
      if (!main) return;
      main.material.side = THREE.FrontSide;
      this.parts[this.kinds[i]] = { main: [main.geometry, main.material], head: head ? head.geometry : null };
    });
    this.ready = Object.keys(this.parts).length > 0;
    console.info('Weltobjekte:', Object.keys(this.parts).join(', '));
  },
  has(kind) { return this.ready && !!this.parts[kind]; },
  // Einträge für die Formtabelle in CityProps.makeMeshes: [[Geometrie, Material], [Kopf, Laternenmaterial, 'head']]
  defs(kind, lampMat) {
    const p = this.parts[kind]; if (!p) return null;
    const d = [p.main];
    if (p.head) d.push([p.head, lampMat, 'head']);
    return d;
  },
};
window.WorldModels = WorldModels;
