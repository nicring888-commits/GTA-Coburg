// PROJECT COBURG REALITY – Building Database im Spiel (seit Phase 1, P0).
// Liest window.COBURG_REALITY (data/reality.js, erzeugt von tools/reality/build-db.js) und prüft jeden Eintrag gegen
// data/lod2.js (gleiche Häuserzahl, gleicher Ursprung o am Index). Passt etwas nicht, wird der Eintrag verworfen und
// das Haus sieht aus wie bisher. Ohne Datei ist Reality leer und ändert nichts.
// Debug: game.reality bzw. window.Reality (get(index), byId(id), stats).
const Reality = {
  byIndex: new Map(),
  ids: new Map(),
  stats: { geladen: 0, verworfen: 0, grund: null },

  init() {
    this.byIndex.clear(); this.ids.clear();
    const R = window.COBURG_REALITY, L = window.COBURG_LOD2;
    if (!R || !R.b) return this;
    if (!L || !L.buildings || R.n !== L.buildings.length) {
      this.stats = { geladen: 0, verworfen: R.b.length, grund: 'Häuserzahl passt nicht zu data/lod2.js' };
      console.warn('Reality: ' + this.stats.grund + ' – Datenbank nicht verwendet');
      return this;
    }
    let bad = 0;
    for (const r of R.b) {
      const b = L.buildings[r.i];
      if (!b || b.o[0] !== r.o[0] || b.o[1] !== r.o[1]) { bad++; continue; }
      this.byIndex.set(r.i, r);
      this.ids.set(r.id, r);
    }
    this.stats = { geladen: this.byIndex.size, verworfen: bad, grund: bad ? 'Ursprung o passt nicht' : null };
    if (bad) console.warn(`Reality: ${bad} Einträge passen nicht zu data/lod2.js und werden ignoriert`);
    return this;
  },
  get(index) { return this.byIndex.get(index) || null; },
  byId(id) { return this.ids.get(id) || null; },
};
window.Reality = Reality;
