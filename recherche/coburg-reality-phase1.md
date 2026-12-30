# PROJECT COBURG REALITY – Phase 1: Bestandsanalyse und Umsetzungsplan

Stand 01.12.2026 · nur Analyse, **kein Code geändert** · wartet auf Freigabe

Grundlage: Code-Analyse von `js/world.js`, `js/region.js`, `js/houses.js`, `js/archetypes.js`, `js/landmarks.js`,
`js/materials.js`, `js/bench.js`, `tools/convert-lod2.js`, `tools/convert-facades.js`, `tools/classify-buildings.js`;
Screenshots `bench/shots/cr-ist/` (13 Uhr, klar); Recherche OSM-Rohdaten, Wikipedia-Denkmallisten Coburg
(CC BY-SA), Wikimedia Commons. Google Street View wurde nicht verwendet.

---

## 1. Ist-Zustand

### Innenstadt (11.467 LoD2-Häuser)
- **Daten:** `data/lod2.js` je Haus Ursprung `o`, Bodenhöhe `g`, Wand-/Dach-/Grundflächen, ALKIS-Code `k`, selten
  OSM-Typ/Name/Farbe. **Keine stabile ID** (`gml:id` wird beim Umwandeln verworfen); Schlüssel ist der Array-Index,
  `o` ist eindeutig (Prüfabdruck). `data/facades.js` (1 Byte je Haus): Denkmal 477, Geschosse nur 702, Baustoff nur 17.
- **Geometrie:** LoD2-Wände als flache Polygone in 250-m-Töpfen (≈ 170), Dächer je Luftbildkachel (25). Kein Dachüberstand,
  keine Wandstärke, keine Distanz-LOD (nur Frustum-Culling).
- **Fassade:** ein großer Fragment-Shader (`facadeShader`, `world.js:1860–2425`, WebGPU-Zwilling `tsl-facade.js`).
  Fenster stammen aus **einer** gemalten 4 × 4-Fensterkachel (1,2 × 1,7 m, alle gleich), Tiefe nur über Normal-Map und
  einen Parallax-Schritt (22 cm). Achsraster 3,2 m, Geschoss 3,1 m; Unregelmäßigkeit nur in der Altstadt (v3.33.0).
- **Variation:** Zufallswert je Haus = Hash der Vertexfarbe; die Farbe selbst kommt aus `rnd(42)` in Ladereihenfolge
  aus Paletten mit 12–15 Tönen. `cityKit` (6 Fenstertypen) greift nur in Altstadt/Gründerzeit/Denkmal, sonst Typ 0.
  Schaufenster zufällig (82 %) und nur in der Altstadt; **keine Haustüren** an Stadthäusern.
- **Dach:** Luftbild von oben projiziert + prozedurale Ziegelreihen; steile Flächen nur unscharfe Farbe. Gauben nur
  Altstadt/Gründerzeit/Denkmal, Kamine/Rinnen nur Altstadt (`OldTownKit`).
- **Wahrzeichen:** Rathaus, St. Moriz, Ehrenburg, Landestheater (über `LANDMARK_LOD2` nach Name), Veste (`LANDMARK_AREAS`),
  dazu Tore und Stadthaus. Sie laufen über eigene Töpfe und bleiben unberührt.

### Landkreis (78.786 OSM-Häuser)
- **Daten:** `data/region.js` je Haus Typ, Höhe, Flags (Dach, Bautyp 4 Bit, Fachwerk, `roof:shape`, Epoche), Umriss.
  **Keine OSM-ID**, keine Farbe, keine Geschosse, kein Baustoff (nur in Bautyp/Höhe eingeflossen).
- **Geometrie:** Extrusion + `HouseKit` (Dachformen, Gauben, Balkone) + `SiteKit` (Hallen, Märkte, Tankstellen),
  G5b-Rinnen/Schüsseln nur auf „voll“. HLOD 1,4–4,6 km: fensterlose Lambert-Kästen.
- **Fassade:** gleicher Shader, Zweige 1/2 (ländlich) analytisch, **ohne Normal-Map** (`fFlat = 1`): wenige kleine,
  flache Fenster, kaum Türen (siehe `neubau_13.jpg`, `sesslach_13.jpg`).

### Material, Licht, Leistung, Tests
- PBR (`MeshStandardMaterial`) nur Stufe „voll“; Rauheit fest je Maske (Putz 0,88 / Rahmen 0,5 / Glas ≈ 0,1).
  **Keine Materialtexturen** (Putz, Sandstein, Klinker, Schiefer, Biberschwanz): alles Farbe × Rauschen.
  KTX2 nur für Luftbilder. Regen = globales Abdunkeln + Rauheit runter, keine Laufspuren.
- Leistung (v3.19-final, Hoch, 1280 × 720): GPU-Median 4,4 ms, ≈ 900 Zeichenaufrufe, 5,5 Mio. Dreiecke.
  Budget je Phase (7.3): +1 ms GPU, +5 % Aufrufe, +10 % Dreiecke, Bauschritte < 4 ms, +60 MB.
  BatchedMesh scheidet aus (ANGLE/Firefox), InstancedMesh funktioniert.
- **Renderer:** Standard ist **WebGL2**; WebGPU ist vollständig zuschaltbar (`?gfx=webgpu`), aber ≈ 3 × CPU-Zeit.
  „Bestehende Architektur beibehalten“ heißt hier: WebGL2 bleibt Standard, alles Neue bekommt einen TSL-Zwilling.
- Tests: `js/bench.js` (12 Punkte × 4 Uhrzeiten × 3 Wetter, GPU-Messung, Bilder nach `bench/shots/`),
  `bench/index.html` (Schieberegler-Vergleich, **kein** Pixelvergleich), `tools/data-hash.js` (Karte unverändert).

---

## 2. Schwachstellen (nach Wirkung)

1. **Eine Fensterform für die ganze Stadt**, gemalte Tiefe statt Laibung. Bei tiefer Sonne und schrägem Blick wirkt jede
   Wand wie Tapete; keine Schatten in Laibungen, unter Gesimsen, unter der Traufe.
2. **Starres Raster** außerhalb der Altstadt (3,2 m Achse, gleiche Geschosse); Fensterreihen haben keinen Bezug zur
   echten Geschosszahl.
3. **Fast keine Daten je Haus** (94 % ohne Geschosse, 99,9 % ohne Baustoff, keine IDs). Deshalb landet fast alles
   im generischen Typ 0.
4. **Farben zufällig und zu gesättigt** (Ladereihenfolge, kleine Paletten): Nachbarn passen nicht zum echten Haus;
   die Nachbearbeitung verstärkt Sättigung zusätzlich (Lehre aus v3.31.0).
5. **Keine Materialoberflächen**: Putz, Sandstein, Ziegel, Schiefer sehen gleich aus; Sockel nur als grauer Streifen.
6. **Keine Eingänge**, Schaufenster zufällig statt an echten Läden, dunkle Glasflächen ohne Inneres.
7. **Dächer**: Luftbild auf steilen Flächen unscharf, kein Dachüberstand, keine First-/Ortgangziegel, Gauben/Kamine
   nur in Teilgebieten.
8. **Gleichförmige Alterung**: Schmutz nur aus Weltrauschen, unabhängig von Alter, Himmelsrichtung, Bautyp.
9. **Landkreis**: ländliche Fassaden ohne Normal-Map, wenige Fenster, ferne Häuser fensterlos.
10. **Technisch**: Fensterlage existiert nur im Shader (JS weiß nicht, wo Fenster sind) – das blockiert jede echte
    Fenstergeometrie; keine Detail-LOD; Zufallswert hängt an der Farbe.

---

## 3. Technisches Verbesserungskonzept

Grundsatz: **erweitern statt ersetzen.** Karte, Positionen, Grundrisse, Straßen, `data/*.js` (Prüfsummen) und
Wahrzeichen bleiben unverändert. Neue Daten nur als **zusätzliche** Dateien; fehlt eine Datei, sieht alles aus wie heute.
Stufen `mobil`/`leicht` bleiben pixelgleich, Neues zuerst für „voll“ + Ultra/Hoch.

### 3.1 Building Database (`data/buildings-db.js`, neu, zusätzlich)
- **Stabile ID:** `tools/convert-lod2.js` bekommt einen Nebenausgang `data/lod2-ids.js` (gml:id je Index, aus den
  vorhandenen Rohdaten), ohne `lod2.js` zu ändern. Prüfung beim Laden über Anzahl + `o`-Abdruck (Muster wie `facades.js`).
- **Datensatz je Haus** (nur wo bearbeitet, sonst automatisch): `id`, `index`, `adresse`, `klasse`, `qualitaet` (1/2/3),
  `status`, Geschosse, EG-Höhe, Achsen (Anzahl/Rhythmus), EG-Art (Laden/Arkade/Wohnen/Tor), Fassadenfarbe(n),
  Baustoff (Putz/Sandstein/Ziegel+Sandstein/Fachwerk sichtbar/verputzt), Fenstertyp, Läden, Gesimse, Dachform/-deckung,
  Gauben/Zwerchhaus, Erker, Balkone, Eingänge, Quellen (URL/Lizenz), QA-Ergebnis.
- Quelltext als lesbare JSON-Dateien je Straßenabschnitt (`recherche/gebaeude/steinweg-sued.json`),
  `tools/build-db.js` erzeugt daraus `data/buildings-db.js`.

### 3.2 Klassifikation
Erweiterung von `cityKit`: Reihenfolge **DB-Eintrag → Denkmal/ALKIS-Code `k` → Gebiet** (Altstadt, Gründerzeit,
Nachkrieg, Siedlung, Neubau, Gewerbe, Industrie). Die acht Klassen aus dem Auftrag werden als Tabelle definiert
(Proportionen, Farbbereiche, Fensterfamilien, Dachfamilien), nicht als neue Shader-Zweige.

### 3.3 Architecture Engine / Facade Layout (Kern, JS)
- Neue Funktion `FacadeLayout.plan(wand, haus)` berechnet **in JavaScript** Geschosse, Achsen, Fensterbreiten/-höhen,
  Tür, Ladenzone, blinde Achsen (heute nur im Shader). Gleiche Rechnung für Shader **und** Geometrie → eine Wahrheit.
- Übergabe an den Shader über ein neues Vertex-Attribut `aBldg` (Haus-Index) + eine **Datentextur** (eine Zeile je Haus:
  Raster, Farben, Typen). Der Zufallswert hängt danach an der ID, nicht mehr an der Farbe. Keine neuen Zweige, nur
  Tabellenwerte → kleiner TSL-Zwilling.

### 3.4 Fenster- und Eingangssystem
- **Shader (alle Entfernungen):** analytische Kastennische statt Parallax-Schritt – Laibung mit Sonnenschatten und AO,
  Fensterbank, Sturz; Glas mit Interior-Mapping (Vorhänge, Raumtiefe) und Spiegelung; mehrere Fensterfamilien
  (Sprossen, Kreuzstock, Segmentbogen, Rundbogen, bodentief, Kunststoff modern) als Masken-Atlas statt einer Kachel.
- **Geometrie (nur Nahbereich < 250 m):** Rahmen, Fensterbänke, Gewände, Klappläden, Rollladenkästen als
  InstancedMesh-Module je Kachel (≈ 16–40 zusätzliche Aufrufe, ≈ 50 Dreiecke je Fenster); zeitgeschnitten gebaut.
- **Eingänge:** Haustür in Nische, Stufen, Vordach, Hausnummer; Lage aus OSM `entrance`/Adresspunkt bzw. Straßenseite.
  Schaufenster nur an echten Läden (`data/shops.js`), mit Innenansicht statt dunkler Fläche.

### 3.5 Roof Generation
Dachüberstand und Traufkante als Geometrie (Schatten auf der Wand), First- und Ortgangziegel, Deckung als echte
Materialtextur (Biberschwanz, Falzziegel, Schiefer, Blech) mit Luftbild nur als Farbton/Verschmutzung; Gauben,
Zwerchhäuser, Kamine, Rinnen und Fallrohre aus DB bzw. Klasse überall im Nahbereich (heute nur Altstadt).

### 3.6 Material Engine
- Kachelbare **PBR-Sets** (Farbe, Normal, Rauheit, AO): Putz glatt/rau, Sandstein (Quader, gebändert), Klinker,
  Schiefer, Biberschwanz, Beton, Holz, Blech. Als Texture-Array/Atlas, KTX2, Budget ≤ 40 MB auf „voll“.
- Quelle: **CC0-Sets** (z. B. ambientCG, Poly Haven) – jeder Download wird vorher mit Datei, Quelle, Lizenz, Größe zur
  Freigabe vorgelegt; Alternative ohne Download: zur Laufzeit gemalte Sets (schwächer).
- Alterung aus Daten: Schmutzkante Sockel, Laufspuren unter Fensterbänken/Gesimsen, Moos/Algen an Nordseiten alter
  Häuser; bei Regen: Benetzung nach Ausrichtung, dunkle Laufspuren, Glanz.
- Farben neu kalibriert: gedeckte Coburger Töne (Ocker, Sandstein, Altrosa, Hellgrau, gebrochenes Weiß), Werte
  nach der Lehre aus v3.31.0 dunkler/entsättigter als im Foto.

### 3.7 LOD und Leistung
Drei Stufen: **Nah** (< 250 m: Module, Eingänge, Rinnen), **Mittel** (Shader-Nische, Materialtexturen),
**Fern** (heute: Lambert-Kästen; neu: billige Fensterreihen im Fernmaterial). Detailmeshes werden mit den Kacheln
erzeugt/verworfen, Bauschritte < 4 ms. Budget wie 7.3; Messung mit `bench.run`.

### 3.8 Qualitätskontrolle und Fortschritt
- **Status je Haus:** `offen → recherchiert → geplant → umgesetzt → qa-bestanden`. `fertig` kann nur
  `tools/reality-qa.js` setzen, wenn ein QA-Protokoll mit Screenshots und Bewertung vorliegt.
- **Abschnitts-Kamerapunkte** (`bench/sections/<abschnitt>.json`): je Abschnitt 12 Positionen (Straßenhöhe beidseitig,
  Ecken, Drohne 35 m, Fahrersicht) × 4 Uhrzeiten × 3 Wetter über die vorhandene `bench.run`-Mechanik.
- **Bewertung** (0–5 je Kriterium, Mindestwert 3, Mittel ≥ 4): Proportionen, Dach, Fassade, Fenster/Türen, Material,
  Referenzähnlichkeit, Einbindung. Dazu automatisch: Pixelvergleich vorher/nachher in `bench/index.html`,
  Prüfung `data-hash`, `renderer.info.programs`, GPU/Aufrufe/Dreiecke gegen Budget.
- **Fortschritt:** `tools/reality-status.js` schreibt `recherche/reality-fortschritt.md` (je Abschnitt und Haus).

---

## 4. Empfohlener erster Testabschnitt: **Steinweg Süd (Nr. 1–34)**

≈ 180 m, ≈ 28–30 Häuser, ≈ 190 m vom Markt, direkt auf dem Weg Bahnhof → Mohrenstraße → Altstadt; kein
handmodelliertes Wahrzeichen (das Spitaltor am Südende bleibt unverändert).

**Warum:** alle Altstadttypen (verputztes Fachwerk 16.–18. Jh., Mansard-/Walmdach mit Zwerchhaus, Ladenzonen) plus
Neurenaissance (Nr. 31, Ziegel + Sandstein), Jugendstil-Bank mit Eckerker (Nr. 5, 1911), 1930er-Block mit Arkaden
(Nr. 1, 1937), Kaufhaus (Nr. 17) und nicht gelistete Lückenbauten. 15 Häuser sind in der Denkmalliste mit Baujahr,
Geschossen, Achsen und Dach beschrieben, fast alle mit Commons-Foto (CC BY-SA, meist 2008–2011).

**Lücken:** OSM hat dort keine Geschosse/Dächer/Baustoffe; nicht gelistete Häuser (6–14, 9–13, 17, 25–28) sind in
Epoche und Fassade **unverifiziert** → Mapillary prüfen (API braucht ein Token) oder eigene Fotos.
Ostseite 24–34 nur Adresspunkte → LoD2-Hüllen verwenden.

**Ersatz/Erweiterung:** Obere Mohrenstraße 20–38 (Gründerzeit 1885–1910, sehr gut dokumentiert, schließt an).

**Hinweis:** Nachkrieg, Einfamilienhaus, Neubau, Gewerbe, Industrie kommen im Steinweg nicht vor. Sie laufen über das
Landkreis-System. Vorschlag: nach erfolgreichem Pilot ein zweiter Pilot in einem Neubau-/Siedlungsgebiet (z. B. der
Bench-Punkt „Neubaugebiet“) plus ein Gewerbestreifen.

Gebäudetabelle mit Quellen: siehe Abschnitt 6.

---

## 5. Priorisierte Implementierungen

| # | Paket | Inhalt | Wirkung | Aufwand |
|---|---|---|---|---|
| P0 | Grundlagen | Branch `reality/phase1`; stabile IDs (`data/lod2-ids.js`); `buildings-db.js` + Lader mit Abdruckprüfung; Status-/Fortschrittswerkzeug; Abschnitts-Kamerapunkte + Ist-Aufnahmen Steinweg | Voraussetzung | S–M |
| P1 | Facade Layout in JS | Raster/Tür/Laden in JS, `aBldg` + Datentextur, Zufall an ID; Shader liest Tabelle (Ausgabe für nicht bearbeitete Häuser bitgleich) | Voraussetzung für alles Geometrische | M |
| P2 | Fenster & Nische | analytische Kastennische mit Sonnenschatten, Fensterfamilien-Atlas, Interior-Mapping | sehr hoch, wirkt überall | M–L |
| P3 | Material Engine | PBR-Sets (Downloads nach Freigabe), Farbkalibrierung, datengesteuerte Alterung, Regen | sehr hoch | M |
| P4 | Pilot Steinweg | Datensätze für alle ≈ 30 Häuser; Erdgeschosse/Läden/Eingänge; Nahbereichs-Module (Rahmen, Bänke, Läden); Dachüberstand, Zwerchhäuser, Gauben, Kamine | sichtbarer Beweis | L |
| P5 | Premium im Pilot | Q2-Geometrie für Nr. 1, 5, 19, 31 (Arkaden, Eckerker, Zwerchhaus-Giebel, Sandsteingliederung) | hoch, lokal | M |
| P6 | QA & Leistung | 12 × 4 × 3 Aufnahmen, Pixelvergleich, Bewertung, Budgetmessung, WebGPU-Zwilling, Abschluss nur bei bestandener QA | Abnahme | M |
| P7 | Skalierung | Mohrenstraße, übrige Altstadt; Landkreis-Pilot (Normal-Map ländlich, Fenster/Türen, Fernfenster) | Phase 4 | XL |

---

## 6. Gebäudetabelle Steinweg Süd

Quelle W = Wikipedia „Liste der Baudenkmäler in Coburg/S“ (BLfD D-4-63-000-…), O = OSM (keine Geschoss-/Dach-/
Baustoffangaben vorhanden). „?“ = unverifiziert.

| Adresse | Typ/Epoche | Gesch. | Fassade | Dach | Denkmal | Quelle |
|---|---|---|---|---|---|---|
| 1 „Gräfsblock“ | Wohn-/Geschäftshaus 1937, Arkaden-EG | 3 | Putz, Sandsteingliederung, 8 Achsen | Walm, Gauben ringsum | ja | W |
| 4 | ehem. Georgenspital, 1715/1868/1907, Eckpassage | 2 | Fachwerk verputzt, Portal 1715 | Walm + Zwerchhaus | gestrichen 2013 | W, O |
| 5 | Bank, später Jugendstil 1911 | 3 | Lisenen, fünfseitiger Eckerker, Balkone | ? | ja | W |
| 7 | Wohn-/Geschäftshaus 1884, EG modern 1996 | 3 + Dachgeschoss | 4 Achsen, Brüstungstondi | ? | ja | W |
| 6, 8, 10, 12, 14/16 | nicht gelistet | ? | ? | ? | nein | O |
| 9–13 | nicht gelistet (13 Café) | ? | ? | ? | nein | O |
| 15 | frühes 17. Jh., Dach 1774 | 3 | Fachwerk verputzt, vorkragend, 5 Fenster | Mansard, 2 Gauben | gestrichen 2013 | W |
| 17 | Kaufhaus, ≈ 1.200 m² | ? | ? | ? | nein | O |
| 18 | Kern 16. Jh., aufgestockt 1866, Ecke | 3 | Fachwerk verputzt, Dreiergruppen, Portal 1550 | Walm + Gauben | ja | W, O |
| 19 | Kern 16. Jh., klassizisierend, Ecke | 3 | 7 Achsen, Sturzgesimse, Segmentbögen EG | Mansard 1895, Zwerchhaus Dreiecksgiebel | ja | W, O |
| 20/22 | 1872 neuklassizistisch, Ecke | 3 | ? | ? | ja | W |
| 21 | 18. Jh., Umbau 1875/1909 | 3 | EG gequadert, korbbogige Schaufenster, 7 Achsen | Mansard | ja | W, O |
| 23 | Kern 17. Jh., ehem. Seilerei | 3 | Fachwerk verputzt, 5 Achsen | Mansard, Zwerchhaus Segmentgiebel | ja | W, O |
| 24 | 16. Jh., entkernt 1978 | 3 | EG gebändert, Ladenpassage, 5 Achsen | Walm + Zwerchhaus | gestrichen 2013 | W |
| 25, 26, 28 | nicht gelistet | ? | ? | ? | nein | O |
| 27 | 17. Jh. | 3 | Fachwerk verputzt, 6 Achsen | Zwerchhaus + 2 Gauben | ja | W, O |
| 29 | Kern 17. Jh., um 1800, Laden 1914 | 3 | EG dunkler Marmor, 6 Achsen | Mansard, 5 Segmentbogengauben | ja | W, O |
| 30 | Kern 16. Jh. | 3 | Fachwerk verputzt, 5 Achsen, Gesimsbänder | Sattel, dreiachsiges Zwerchhaus | ja | W |
| 31 | Neurenaissance 1887, Ecke Brunnengasse | 3 | Ziegel + Sandsteinbänder, 4 Bogenöffnungen EG | Zwerchhaus + Gauben | ja | W |
| 32 | Mitte 19. Jh., Umbau 1927 | 3 | EG Wandpfeiler, 6 Achsen | Sattel, 3 Gauben | ja | W |
| 33 | Kern 17. Jh., Gaststätte | 3 | 3 Achsen, Seitenflügel 1605 | Walm 1869, Zwerchhaus | ja | W |
| 34 | spätbarock, 2. H. 18. Jh., Glasfront 1956 | 3 | 6 Achsen, Eckbänderung | 3 Segmentbogengauben | ja | W |

Anmerkungen: In der Wikipedia-Liste stehen bei einigen Einträgen „Steingasse“ bzw. bei Nr. 31 „Ketschengasse“, gemeint
ist der Steinweg. Der „Coburger Erker“ ist auf fünf Gebäude beschränkt und kein allgemeines Merkmal normaler Häuser.

Quellen: https://de.wikipedia.org/wiki/Liste_der_Baudenkm%C3%A4ler_in_Coburg/S ·
https://de.wikipedia.org/wiki/Coburger_Erker · Wikimedia Commons (Kategorie Steinweg (Coburg), Lizenzen je Bild prüfen) ·
OpenStreetMap (ODbL) · Mapillary ungeprüft: https://www.mapillary.com/app/?lat=50.2610&lng=10.9652&z=17
