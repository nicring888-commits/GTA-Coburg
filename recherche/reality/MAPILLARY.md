# PROJECT COBURG REALITY – Mapillary als Recherchequelle

Stand 01.12.2026. Mapillary dient **ausschließlich als Recherche- und Referenzquelle**. Bildinhalte oder daraus
abgeleitete Inhalte (Texturen, Farben aus Pixeln, nachgezeichnete Fassaden-Bilder) gehen **nicht** ins Spiel.

## 1. Technische Prüfung (API v4)

Doku: https://www.mapillary.com/developer/api-documentation

| Punkt | Ergebnis |
|---|---|
| Anmeldung | Client-Token aus dem Entwickler-Dashboard. Gesendet als Header `Authorization: OAuth <token>`. `?access_token=` in der URL rät Mapillary für Nutzer-Token ausdrücklich ab; wir nutzen es nie (der Client bricht ab, falls es doch in einer URL steht). |
| Suche | `GET https://graph.mapillary.com/images?bbox=W,S,O,N&fields=…&limit=2000`. bbox muss kleiner als 0,01 Grad² sein, höchstens 2000 Treffer je Anfrage. Seit 04/2026 auch Umkreissuche (`lat`, `lng`, `radius` ≤ 50 m, `limit` ≤ 100). |
| Felder | `id, captured_at, compass_angle, computed_compass_angle, geometry, computed_geometry, is_pano, camera_type, camera_parameters, width, height, quality_score, creator, sequence` (dazu `thumb_256/512/1024/2048/original_url`, `detections`, `mesh`, `sfm_cluster` …). Wir nutzen die „computed“-Werte (nach Bildabgleich korrigiert), sonst die Rohwerte. |
| Vorschaubilder | signierte CDN-URLs je Abruf; ob und wann sie ablaufen, ist nicht dokumentiert → nie speichern, nur bei Bedarf frisch holen. |
| Weitere Endpunkte | `map_features` (erkannte Objekte, z. B. Schilder, Laternen), `/:image_id/detections`, Vektorkacheln `mly1_public` (brauchen `access_token` in der URL → bewusst **nicht** genutzt). |
| Grenzen | laut Doku Suche ≈ 10.000/min, Einzelabruf ≈ 60.000/min, Kacheln 50.000/Tag (Zahlen aus der Doku-Zusammenfassung, nicht verbindlich geprüft). |
| Test 01.12.2026 | Token gültig; Abschnitt Steinweg Süd: **1 Suchanfrage**, 30 Aufnahmen. |

## 2. Nutzungsbedingungen (https://www.mapillary.com/terms, gültig ab 15.02.2024)

- Betreiber Meta Platforms Ireland Ltd.; Zugriff über eine einfache, widerrufliche Lizenz (Abschnitt 3a).
- Nutzerinhalte (Bilder) stehen unter **CC BY-SA 4.0**, sofern Mapillary nichts anderes angibt (3b).
- Entwickler (11): App registrieren; die App muss Mapillary „materially supplement“ und darf Inhalte nicht nur
  weiterverbreiten. **Namensnennung:** Mapillary-Logo und Link auf mapillary.com bzw. die Bildseite, wenn Bilder oder
  API-Daten in einer App gezeigt werden.
- Verboten (5): Dienste kopieren, verbreiten, öffentlich zeigen außer wie erlaubt; „derivative works based upon the
  Mapillary Services“; Navigation in Echtzeit; Gesichter/Kennzeichen entschleiern; robots.txt umgehen.
- Gewerbliche Nutzung (12) nur eingeschränkt.
- **Unklar:** CC BY-SA erlaubt Bearbeitungen, die Nutzungsbedingungen verbieten „derivative works“ der Dienste.
  Für Texturen aus Mapillary-Pixeln wäre eine Rechtsprüfung nötig, dazu Namensnennung und Share-Alike für das Spiel.
  → **Entscheidung für das Projekt: keine Pixel ins Spiel.**

## 3. Regeln im Projekt

| Erlaubt | Nicht erlaubt |
|---|---|
| Bilder bei Mapillary ansehen (Link je Haus) | Bilder oder Ausschnitte ins Repository, ins Spiel oder auf Vercel |
| Bild-IDs, Aufnahmedatum, Ersteller, Abstand/Winkel als Referenz speichern (`recherche/reality/…`) | Bild-URLs speichern, Bilder öffentlich zeigen |
| Vorschaubilder **lokal** in `data/raw/mapillary/thumbs/` (per `.gitignore` ausgeschlossen) zum Ansehen | Texturen, Farbpaletten oder Muster aus Pixeln erzeugen |
| Aus dem Ansehen gewonnene Fakten in eigenen Worten festhalten (z. B. „5 Achsen, Mansarddach, Laden im EG“) und selbst modellieren | Fassaden-Bilder nachzeichnen oder entzerren |

Rohantworten (inkl. Koordinaten aller Bilder) liegen nur im Cache `data/raw/mapillary/` (lokal). Ins Repository kommen
nur die zugeordneten Bild-IDs mit Lizenz und Namensnennung.

## 4. Token-Schutz

- Nur aus `MAPILLARY_ACCESS_TOKEN`. Er ist als Windows-**Benutzer**variable hinterlegt; neue Shells bekommen ihn
  automatisch, in einer schon offenen PowerShell einmalig:
  `$env:MAPILLARY_ACCESS_TOKEN = [Environment]::GetEnvironmentVariable('MAPILLARY_ACCESS_TOKEN','User')`
- Nur im Header, nie in URLs, Cache-Schlüsseln, Dateien oder Logs; Fehlermeldungen laufen durch `redact()`.
- Kein Zugriff aus dem Browser-Spiel (dort würde er ausgeliefert). Nur Node-Werkzeuge unter `tools/reality/`.

## 5. Werkzeuge

```
node tools/reality/section.js steinweg-sued          # Gebäude des Abschnitts erfassen (Building Database)
node tools/reality/mly.js steinweg-sued fetch        # Aufnahmen abrufen (Cache 30 Tage, --refresh erzwingt)
node tools/reality/mly.js steinweg-sued match        # Aufnahmen den Fassaden zuordnen (offline)
node tools/reality/mly.js steinweg-sued thumbs --max 1   # beste Vorschaubilder je Haus lokal ansehen
```

| Datei | Inhalt | Repository |
|---|---|---|
| `tools/reality/mapillary.js` | Client: Header-Anmeldung, Drossel (1 Anfrage gleichzeitig, ≥ 300 ms), Wiederholung bei 429/5xx, Cache, bbox-Teilung (Zellen ≤ 0,004°, volle Zellen werden geviertelt), `redact` | ja |
| `tools/reality/mly.js` | Abruf, Zuordnung, Referenzlisten | ja |
| `tools/reality/section.js`, `lod2.js`, `geo.js` | Abschnitt → Gebäude (LoD2-Index, stabile ID `L2_<x>_<z>`, Adresse, Fassadenkanten), Wahrzeichen-Ausschluss aus `js/world.js` | ja |
| `recherche/reality/abschnitte/<id>.json` | Abschnittsdefinition | ja |
| `recherche/reality/gebaeude/<id>.json` | Building Database je Abschnitt, Feld `referenzen.mapillary` | ja |
| `recherche/reality/mapillary/<id>.json` | zugeordnete Bild-IDs mit Lizenz, Ersteller, Datum | ja |
| `recherche/reality/referenzen.md` | Übersicht mit Links und Namensnennung | ja |
| `data/raw/mapillary/` | Cache, Rohliste, lokale Vorschaubilder | nein |

**Zuordnung Bild → Haus:** je Fassadenkante drei Punkte (20/50/80 %). Ein Punkt gilt als sichtbar, wenn die Kamera
2–55 m entfernt **vor** der Fassade steht, der Punkt im Bildwinkel liegt (aus `camera_parameters`, sonst 60°; 360° immer)
und die Sichtlinie keinen anderen LoD2-Grundriss kreuzt. Kameras, die wegen GPS-Fehlern in einem Haus liegen, werden an
die nächste Wand geschoben (`gpsVersetzt`). Wertung aus Abstand, Winkel, sichtbarem Anteil, Straßenfassade,
`quality_score` und Alter; je Haus die besten 8. Bestätigung von Hand im Feld `referenzen.mapillary.gesichtet`.

## 6. Ergebnis Steinweg Süd (01.12.2026)

- 30 Aufnahmen im Gebiet: eine Fahrt durch die Mohrenstraße (24.03.2017, 29 Bilder, Blick nach Westen) und **ein**
  360°-Bild im Steinweg auf Höhe Nr. 25–27 (11.10.2021).
- 17 Bilder zugeordnet, 15 von 39 Häusern haben mindestens eine Aufnahme. Stichprobe geprüft: Steinweg 4 (Eckhaus
  Georgengasse) und das 360°-Bild passen.
- **Die Abdeckung reicht nicht** für eine Hausfür-Haus-Referenz der Nordhälfte (Nr. 6–21) und vieler Westseiten.
  Ergänzung nötig: eigene Fotos (vor Ort) und Wikimedia Commons (Kategorie Steinweg, CC BY-SA, je Bild prüfen).
