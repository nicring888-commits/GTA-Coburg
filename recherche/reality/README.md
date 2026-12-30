# PROJECT COBURG REALITY – Arbeitsdaten

Plan: `../coburg-reality-phase1.md` · Stand: PROJEKT.md 7.8 · Fortschritt: `fortschritt.md`

## Ablauf je Straßenabschnitt

```
node tools/reality/section.js <abschnitt>          # 1. Häuser erfassen (LoD2, Adresse, Fassadenkanten)
node tools/reality/mly.js <abschnitt> all          # 2. Mapillary-Aufnahmen zuordnen (Token: MAPILLARY.md)
node tools/reality/commons.js <abschnitt> all      #    Commons-Fotos je Hausnummer
node tools/reality/mly.js <abschnitt> thumbs       #    Vorschaubilder nur lokal ansehen (auch commons.js thumbs)
#    → gebaeude/<abschnitt>.json: referenzen.*.gesichtet, klasse, merkmale, quellen pflegen (Schema: klassen.json)
node tools/reality/status.js set <abschnitt> <nr> recherchiert|geplant|umgesetzt
node tools/reality/build-db.js                     # 3. data/reality.js fürs Spiel
#    Spiel: http://127.0.0.1:8175/?bench&story=0 → game.bench.section('<abschnitt>', '<lauf>')
node tools/reality/qa.js <abschnitt> <nr|alle> --shots <lauf> --werte proportionen=…,dach=…,fassade=…,fenster=…,material=…,referenz=…,einbindung=…
node tools/reality/status.js check && node tools/reality/status.js report
```

## Ordner

| Pfad | Inhalt |
|---|---|
| `abschnitte/` | Abschnittsdefinitionen (Straße, Hausnummern, Bereich) |
| `gebaeude/` | Building Database je Abschnitt (Quelle der Wahrheit, von Hand gepflegt + erzeugt) |
| `klassen.json` | 8 Gebäudeklassen und Merkmalsschema (`sicherheit`: foto / nachbarfoto / unbelegt) |
| `mapillary/`, `commons/` | zugeordnete Referenzen mit Lizenz und Urheber (keine Bilder) |
| `qa/` | Prüfprotokolle (nur über `qa.js`) |
| `referenzen.md`, `fortschritt.md` | erzeugte Übersichten |
| `../../bench/sections/` | Kamerapunkte je Abschnitt und Leistungsbudget |

Merkmale wirken im Spiel über `js/facade-layout.js` (Geschosse, EG-Art, `achsen` der Hauptfassade = längste
Straßenfassade bzw. `merkmale.hauptkante`); Häuser mit `sicherheit: unbelegt` bleiben wie bisher. Achsen nur
eintragen, wenn klar ist, welche LoD2-Kante die fotografierte Fassade ist.

Regeln: keine Bilder aus Mapillary/Commons im Spiel; Wahrzeichen (Rathaus, St. Moriz, Ehrenburg, Landestheater, Veste,
Tore, Stadthaus) werden von allen Werkzeugen ausgeschlossen; `data/lod2.js` und die übrigen Kartendaten bleiben unverändert.
