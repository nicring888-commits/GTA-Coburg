# GTA Coburg (Coburg Open World) – Projektdokumentation

> Lebendes Projektdokument. Wird bei jeder Arbeitssitzung aktualisiert:
> Stand, Änderungen und **nächste Schritte** stehen immer hier.

**Version:** 3.36.0 „Marktplatz“ (01.01.2027, Branch `claude/police-pursuit-more-cars-9c677g`, auf `main` übernommen; Vercel veröffentlicht automatisch: https://gta-coburg.vercel.app) · **Letzte Aktualisierung:** 01.01.2027

---

## 1. Übersicht

Ein Open-World-Spiel im Browser, das aus **echten Kartendaten der Coburger Innenstadt** (OpenStreetMap) gebaut ist.
Man läuft zu Fuß durch die Stadt oder fährt mit dem Auto. Alle Straßen tragen ihre echten Namen. Dazu kommt ein
echtes Höhenmodell, deshalb liegt die Veste wirklich oben auf dem Festungsberg. Seit v0.2.0 liegen **echte
Luftbilder** der Bayerischen Vermessungsverwaltung auf dem Boden und auf allen Dächern. Seit v0.3.0 stehen die Häuser
als **amtliche 3D-Gebäudemodelle (LoD2)** in der Stadt: mit echten Höhen und echten Dachformen, von der Altstadt über
Schloss Ehrenburg bis zur Veste.

**Seit v1.0.0 ist es ein GTA-artiges Spiel**, seit v3.1.1 heißt es wieder **„GTA Coburg“** (v1.0.1–v3.1.0 „Grand Theft Coburg“): das Spielprinzip von Vice City io auf der Coburger Karte: **Autos** klauen
und verkaufen, **Straßenrennen** gegen KI-Fahrer um Preisgeld und die **Polizei**, die mit Sternen fahndet, verfolgt,
rammt, Straßensperren baut und festnimmt. Man startet am **Bahnhof** (Vorplatz an der Lossaustraße), ein Auto steht bereit.

Kartenausschnitt: **seit v2.0.0 der ganze Landkreis Coburg mit der Stadt Coburg** (≈ 39,6 × 37,9 km, Breite
50,074–50,411, Länge 10,690–11,225). Die Innenstadt (3,6 × 2,6 km vom Bahnhof bis zur Veste) bleibt das detaillierte
Kerngebiet mit LoD2-Häusern, Fußgängern und Läden. Drumherum liegt das Umland in Kacheln von ≈ 1 km, die rund um den
Spieler gebaut und wieder abgebaut werden: Gelände, Luftbild, Straßen, Häuser aus OSM und Bäume (siehe 5, „Umland“).
Der Nullpunkt der Welt ist der Marktplatz.

## 2. Starten

- **Doppelklick auf `start.bat`**: Das startet den Server und öffnet http://127.0.0.1:8175 im Browser.
- Oder im Terminal: `node server.js`.
- Notfalls geht auch ein direkter Doppelklick auf `index.html`. Dann fehlen aber die Luftbilder, weil der Browser
  Bilddateien von der Festplatte nicht als Textur erlaubt. Das Spiel nimmt dann die gemalte Bodentextur.

Für three.js (seit v3.9.0 r186 als ES-Modul über das CDN jsDelivr, ersatzweise unpkg; sonst die alte Fassung r160) wird
eine Internetverbindung gebraucht. Mit `?three=160` in der Adresse lädt das Spiel zum Vergleich die alte Fassung r160.

**Grafik-Proben (seit v3.10.0):** `?gfx=webgpu` zeichnet die Szene mit three.js' `WebGPURenderer` (Messanzeige oben
rechts), `?gfx=webgpu-gl` mit dessen WebGL2-Rückfall, `?gfx=stats` zeigt dieselbe Messanzeige für den normalen WebGL-Weg.
Ohne Angabe bleibt alles wie bisher (WebGL). `?ktx2=0` lädt die Luftbilder des Umlands zum Vergleich als JPG.

**Grafikstufen (seit v3.1.2):** `voll` (Desktop), `mobil` (Standard auf iPhone, iPad und Android-Handys) und `leicht`.
Wählen per `?grafik=voll|mobil|leicht` in der Adresse oder im Hauptmenü unter Einstellungen → Grafik; die Wahl bleibt gespeichert
(`localStorage` `gta-coburg-grafik`). Bricht ein Start beim Aufbau ab (Safari lädt die Seite nach zu viel Speicher neu),
startet das Spiel beim nächsten Mal automatisch eine Stufe leichter und sagt das auf dem Ladebildschirm.

**Online spielen (seit v3.0.0):** Der Server (`server.js`) betreibt neben dem Spiel den Mehrspieler-Server
(WebSocket unter `/mp`, ohne Fremdpakete). Im Hauptmenü „Online-Modus“ (seit v3.21.0; vorher „🌐 Online spielen“) → Name, Lobby wählen,
„Schnell beitreten“, eigene (auch private) Lobby erstellen oder mit Code beitreten. Einladungslink: `?lobby=CODE`.
- **Auf Vercel, GitHub Pages & Co. (seit v3.1.0, ohne eigenen Server):** Das Spiel merkt, dass die Seite keinen
  Mehrspieler-Server hat (`/api/health` fehlt), und spielt **Peer-to-Peer** über WebRTC: Wer eine leere Lobby betritt,
  wird Gastgeber; der Mehrspieler-Kern mit allen Prüfungen läuft dann in seinem Browser. Verbindungsaufbau über den
  kostenlosen PeerJS-Dienst (inkl. TURN-Relais für schwierige Router), Spieldaten direkt zwischen den Browsern.
  Verlässt der Gastgeber das Spiel, übernimmt ein anderer Spieler in ≈ 1 s (Autos werden neu angemeldet).
  Erzwingen mit `?server=p2p`.
- **Nur dieser Rechner:** `start.bat` bzw. `node server.js` (mehrere Browserfenster zum Ausprobieren).
- **Heimnetz (LAN):** `start-lan.bat` bzw. `node server.js --lan`; die Konsole zeigt die Adresse
  (`http://192.168.x.x:8175`), die Freunde im selben WLAN öffnen. Windows fragt einmal nach der Firewall-Freigabe.
- **Internet, kostenlos:** auf Render (render.com, Free-Plan) das GitHub-Repository als „Blueprint“ verbinden;
  `render.yaml` startet `node server.js --public` (Spiel und Server zusammen, WebSocket über `wss://`). Free-Dienste
  schlafen nach 15 min ohne Besucher ein, der erste Aufruf dauert dann ≈ 1 min. Liegt das Spiel woanders (Vercel,
  GitHub Pages), in `js/mp-config.js` `window.MP_SERVER = 'wss://….onrender.com'` eintragen (oder `?server=…`).
- Grenzen per Umgebungsvariable: `MP_MAX_PER_IP` (Standard 8), `MP_MAX_CONN` (256), `MP_ORIGINS` (erlaubte Seiten,
  kommagetrennt; leer = alle).

**Repository:** https://github.com/nicring888-commits/GTA-Coburg (Branch `main`, öffentlich). Die Rohdaten
`data/raw/` (≈ 430 MB) sind per `.gitignore` ausgeschlossen. Das Spiel ist eine statische Seite und lässt sich ohne
Build-Schritt veröffentlichen (Vercel: Repository importieren, kein Build-Befehl; oder GitHub Pages: `main`, Ordner `/`).

## 3. Steuerung

| | Zu Fuß | Im Auto |
|---|---|---|
| Bewegen | `W A S D` (relativ zur Kamera) | `W`/`S` Gas, Bremse, rückwärts · `A`/`D` lenken |
| Extra | `Shift` rennen · `Leertaste` springen | `Leertaste` Handbremse (Driften) · `H` Hupe · `R` aufrichten · `C` Kamera |
| Waffen | `Linke Maustaste` schießen, schlagen, Granate werfen · `Rechte Maustaste` zielen (Schulterkamera, Fadenkreuz, Zoom) · `V` beim Zielen: über das Visier (Kimme und Korn, Perlkorn, Leuchtpunkt) · `1`–`7` oder `Q` Waffe wechseln · `R` nachladen | `Linke Maustaste` Drive-by (Pistole, Maschinenpistole) |
| Online | `T`/`Enter` Chat · `Tab` Spielerliste mit Lobby-Code, Einladungslink, „Lobby verlassen“ · `E` am Auto eines Mitspielers: mitfahren (Fahrer da) bzw. übernehmen (leer) · `N`/`K` Zeitraffer und Wetter für die ganze Lobby | |
| Helikopter (seit v3.20.0) | `Leertaste` steigen · `Shift` sinken · `W`/`S` vor/zurück (Nase neigen) · `A`/`D` drehen · `E` aussteigen (nur gelandet, nicht auf Dächern) | |
| Menü (seit v3.21.0) | `P` oder `Esc` (bei freier Maus) Pausenmenü: Fortsetzen, Speichern, Laden, Online, Einstellungen, Hauptmenü, Beenden · im Menü `↑`/`↓` Auswahl, `Enter` bestätigen, `Esc` zurück · Tasten lassen sich unter Einstellungen → Steuerung ändern | |
| Story (seit v3.22.0) | `Leertaste`/`Enter`/Klick Dialog weiter · `1`–`3` bzw. `↑`/`↓` + `Enter` Antwort wählen · `Esc` Gespräch bzw. Kamerafahrt überspringen (hält an Entscheidungen an) · `E` mit Story-Figuren reden, Kisten tragen · `J` Tagebuch (Kapitel, Missionen, Beziehungen, Entscheidungen) · nach „Mission gescheitert“: `Enter` ab Checkpoint wiederholen, `Esc` abbrechen | |
| Allgemein | `E` einsteigen, Auto klauen, Helikopter fliegen, aussteigen (bei brennendem Auto bei jedem Tempo) · `F` Rennen starten/abbrechen, Auto verkaufen, an Haustür oder Autohaus: Menü · `G` Garage · `M` Stadtplan mit Schnellreise (gesperrt bei Fahndung und im Rennen) · `N` Zeitraffer bis 22 bzw. 9 Uhr · `K` Wetter wechseln · `O` Grafikqualität (Ultra, Hoch, Mittel, Niedrig; wird gespeichert) · `B` Bewegungsunschärfe an/aus (wird gespeichert, auch auf dem Startbildschirm) · `F1` Hilfe · Maus umsehen · Mausrad Zoom | |

## 3a. Spielprinzip (seit v1.0.0)

| Was | Wie es funktioniert |
|---|---|
| Start | Vorplatz des Bahnhofs (zwischen Bahnhofsgebäude und Lossaustraße), rotes Auto am Straßenrand, Startgeld € 500 |
| Autos | Kleinwagen (144 km/h), Pkw (158 km/h), Kombi (166 km/h), Kleinbus (144 km/h, sehr robust), Pick-up (162 km/h), Geländewagen (169 km/h, fast so robust wie ein Streifenwagen), Cabrio (194 km/h, offen), Sportwagen (216 km/h, schnell beschleunigend), Supersportwagen (250 km/h echt, 0–100 in 1,9 s, Heckflügel, seit v3.27.0), Taxi (elfenbein mit Dachschild), Streifenwagen (silber-blau, Blaulicht, „POLIZEI“). Jedes Auto im Verkehr lässt sich mit `E` klauen. Autos nehmen Schaden: erst Rauch, unter 25 % weniger Leistung, bei 0 % brennt das Auto und explodiert nach 4,5 s (Druckwelle beschädigt Autos und verletzt Fußgänger). Wracks qualmen und bleiben eine Weile liegen |
| Fahndung (★ 1–5) | Autodiebstahl, wenn ein Polizist oder ein Zeuge (30 %) es sieht · Unfall vor den Augen der Polizei · Polizeiauto rammen · Streifenwagen klauen (mind. 2 ★) · Polizist anfahren (mind. 2 ★) · Streifenwagen zerstören. Je länger die Polizei dich sieht, desto mehr Sterne |
| Polizei | 2/3/4/5/7 Streifenwagen je Sternzahl; zuerst werden Streifen aus dem Verkehr alarmiert, sonst kommen neue außer Sicht hinzu. Sie fahren mit der normalen Fahrphysik über das Straßennetz (kürzester Weg), rammen aus der Nähe, halten neben einem langsamen Spieler an. Tempo wächst mit den Sternen (1 ★ ≈ 135 km/h, 5 ★ ≈ 175 km/h). Ab 3 ★ Straßensperren vor dem Spieler. Martinshorn (Tatü-tata), Blaulicht, blinkende Punkte auf der Minikarte |
| Waffen (seit v3.3.0) | Faust, Baseballschläger, Pistole, Maschinenpistole, Schrotflinte (8 Schrotkugeln), Sturmgewehr (Zoom beim Zielen), Granaten (fliegen im Bogen, prallen ab, explodieren nach 2,1 s). Magazin und Vorrat, Nachladen, leer → Klicken und Wechsel auf die nächste Waffe mit Munition. Ohne Zielen rastet der Schuss auf das nächste Ziel im Kegel von ≈ 30° ein (grüner Pfeil über Passanten, roter über Polizisten; auf Touch-Geräten immer). Treffer: Passanten (Leben 100, fallen um, lassen € 5–40 fallen), Polizisten (fallen um, lassen eine Pistole mit 12 Schuss fallen), Autos (Schaden je Kugel bis zum Brand und zur Explosion), Wände und Boden (Funken, Staub). Mündungsfeuer mit Licht, Leuchtspuren, Blut, Knall je Waffe. Schüsse scheuchen Passanten im Umkreis von 35 m auf. Drive-by mit Pistole und MP aus dem eigenen Auto und als Mitfahrer. Waffen und Munition bleiben im Spielstand (`weapons`, `weapon`, `armor`) |
| Fadenkreuze und Visiere (seit v3.4.0) | Fadenkreuz je Waffe beim Zielen: Pistole und MP vier Striche mit Punkt, Schrotflinte Streukreis, Sturmgewehr roter Leuchtpunkt mit kurzen Strichen, Granate kleiner Kreis plus gelbe Wurfbahn mit Ring an der Landestelle. Die Spreizung zeigt die echte Streuung auf dem Bildschirm (Rückstoß blüht bei Dauerfeuer auf und klingt ab, Laufen und Rennen vergrößern sie). Über Passanten und Polizisten wird es rot, über Autos orange. Treffermarke (weißes X), Abschussmarke (rotes X) mit Klang. `V` schaltet beim Zielen auf die Visier-Ansicht: Blick aus den Augen der Figur über die Waffe mit engerem Sichtfeld (Pistole 48°, MP 46°, Schrotflinte 52°, Sturmgewehr 26°) und Visierbild: Kimme und Korn mit Leuchtpunkten (Pistole, MP), Perlkorn auf der Laufschiene (Schrotflinte), Leuchtpunktvisier mit Rotpunkt und Ring (Sturmgewehr); Streuung dort nur 35 % (Schulter 60 %). Die 3D-Modelle tragen die Visiere (Kimme und Korn, Perlkorn, Leuchtpunktvisier mit rotem Glas) |
| Waffenladen (rot, seit v3.3.0) | Hindenburgstraße, Ketschendorfer Straße, im Landkreis Neustadt. Zu Fuß `F`: Baseballschläger € 150, Pistole € 600 (36 Schuss), Maschinenpistole € 1.800 (90), Schrotflinte € 2.500 (18), Sturmgewehr € 4.500 (90), 3 Granaten € 450; Munition nachkaufen; Schutzweste € 500 (fängt Schaden ab, blauer Balken) |
| Straftaten mit Waffen | Schüsse vor der Polizei (1 ★), Passant niedergeschossen (vor der Polizei sicher, sonst 50 %), Polizist getroffen (mind. 2 ★), Polizist niedergeschossen (mind. 3 ★), auf Streifenwagen geschossen (mind. 2 ★), Granate mit Opfern (mind. 2 ★). **Verhaftet:** alle Waffen und die Weste werden beschlagnahmt; **Erledigt:** Waffen bleiben, Weste ist weg |
| Polizei schießt (seit v3.3.0) | Polizisten zu Fuß tragen Pistolen. Ab 3 ★, oder ab 2 ★ wenn der Spieler eine Schusswaffe zieht bzw. in den letzten 30 s auf die Polizei geschossen hat, bleiben sie unter 24 m mit freier Sicht stehen und schießen alle 0,75–1,45 s (Trefferchance sinkt mit Entfernung und Tempo, 6 Leben zu Fuß bzw. Schaden am Auto). Nah genug und der Spieler steht still: Festnahme wie bisher |
| Festnahme | Steht man still, steigt ein Polizist aus und rennt hinterher (etwas langsamer als der rennende Spieler). Erwischt er dich, füllt sich der Balken „Festnahme“ → **VERHAFTET**, Strafe € 100 + 100 je Stern, Neustart am Bahnhof |
| Entkommen | Außer Sicht der Polizei bleiben und sich von der Stelle entfernen, an der sie dich zuletzt gesehen hat (Sterne blinken). Nach 8 s + 3,5 s je Stern ist die Fahndung vorbei: **ENTKOMMEN**, Belohnung € 150 je Stern |
| Leben | Zu Fuß verletzen dich Autos (ab 18 km/h) und Explosionen; nach 8 s ohne Treffer heilt man langsam. Bei 0 oder im explodierenden Auto: **ERLEDIGT**, Krankenhaus € 100, Neustart am Bahnhof |
| Rennen (blaue Säulen) | Im Auto in die Säule fahren, `F`: Countdown 3-2-1, drei KI-Gegner in Sportwagen (Kevin, Jessy, Dennis) mit Gummiband und Ausweichen. Gelbe Checkpoint-Säulen, Zielsäule kariert, Strecke gelb auf der Minikarte. Preisgeld für Platz 1–3, Bestzeiten werden gespeichert. Nur ohne Fahndung startbar |
| Strecken (Stadt) | **Bahnhofs-Sprint** (2,1 km, Bahnhof → Theater → Ehrenburg → Rosengarten) · **Schnellweg-Rennen** (2,5 km, B 4 von Nord nach Süd) · **Veste-Bergrennen** (1,2 km bergauf zur Veste) · **Altstadt-Runde** (3,5 km Rundkurs) |
| Strecken (Landkreis, seit v2.0.0) | **Callenberg-Bergsprint** (Coburg → Schloss Callenberg) · **Rosenau-Rallye** (6,7 km, Dörfles-Esbach → Rödental → Schloss Rosenau) · **Neustadt-Express** (9,3 km, Rödental → Mönchröden → Neustadt Markt) · **Rodachtal-Rennen** (12,8 km, Wiesenfeld → Meeder → Bad Rodach) · **Seßlach-Classic** (10,3 km, Weitramsdorf → Tambach → Seßlach) · **Itzgrund-Sprint** (Untersiemau → Großheirath → Rossach → Kaltenbrunn) · **Sonnefelder Runde** (21,5 km, Ebersdorf → Sonnefeld → Weidhausen → Ebersdorf) · **Lautertal-Tour** (Coburg-Neuses → Tiefenlauter → Froschgrundsee) · **Hohenstein-Hügelrennen** (7,8 km, Ahorn → Schloss Hohenstein → Scherneck) · **Großer Preis des Landkreises** (50,3 km, Bahnhof → Rödental → Neustadt → Fürth am Berg → Sonnefeld → Ebersdorf → Grub am Forst → Niederfüllbach → Coburg; € 9.000 für den Sieg). Wegpunkte als Breite/Länge (`geo` in `RACES`); auf langen Strecken liegen die Checkpoints weiter auseinander (≈ 45 je Strecke) |
| Lackiererei (grün) | Langsam hineinfahren: Reparatur € 100, mit Fahndung € 250 (neue Farbe, Sterne weg). Geht nicht, solange die Polizei dich sieht. In der Stadt Nord, Süd, Ost; im Landkreis Rödental, Neustadt, Bad Rodach, Ebersdorf, Seßlach |
| Autohändler (orange) | `F`: Auto verkaufen; Preis je nach Typ und Zustand (Sportwagen bis € 1.400). Streifenwagen nimmt keiner. Zwei in der Stadt, dazu Neustadt, Ebersdorf, Untersiemau |
| Orte im Landkreis (seit v2.1.0) | In jeder Ortskachel (ab 12 Häusern) im Umkreis von 650 m: Straßenlaternen alle ≈ 30 m an Ortsstraßen (nachts mit Lichtkegel), Ladenschilder mit echten Namen an den Fassaden (800 Läden und Lokale aus OSM), bis zu 4 begehbare Lokale je Kachel nach Art (Döner, Gasthaus/Restaurant/Pizzeria, Café/Bäckerei, Mode, Drogerie, Bücher) mit den Innenräumen und Speisekarten der Innenstadt, und bis zu 45 Fußgänger auf den Gehsteigen |
| Wasser (seit v2.1.0) | Flüsse, Bäche, Seen und Teiche haben ein ausgehobenes Bett (1,7 m, Bäche 0,8 m) und eine bewegte Wasseroberfläche. Seit v3.30.0 kein Hindernis mehr: Figuren schwimmen ab 0,95 m Tiefe, Autos fahren mit Wasserwiderstand hindurch (bis v3.29.0 schoben Flüsse ab 5 m Breite und Gewässer ab 150 m² zurück). An Straßen und Brücken wird nicht gegraben. Bäume stehen nicht im Wasser. Gilt in der Innenstadt (Itz, Lauter) und im Landkreis |
| Brücken (seit v2.1.0) | Brücken, die mehr als 1,5 m über dem Gelände liegen (A 73 über das Itztal bis 16 m hoch, B 4), haben eine gerade Fahrbahn zwischen den Brückenenden mit Platte, Brüstung und Pfeilern alle ≈ 28 m. Autos und Figuren fahren bzw. laufen oben (`World.groundAt` mit der jetzigen Höhe), darunter bleibt das Tal frei befahrbar |
| Landkreis (seit v2.0.0) | Die Ortsanzeige zeigt Straße und Ort („Marktplatz · Neustadt bei Coburg“), beim Ankommen in einem Ort erscheint der Ortsname. Schnellreise zu 18 Orten (Rödental, Neustadt, Bad Rodach, Seßlach, Sonnefeld …) und Sehenswürdigkeiten (Schloss Rosenau, Callenberg, Hohenstein, Tambach, Muppberg …). Die Karte (`M`) zoomt von der Altstadt bis zum ganzen Landkreis mit Ortsnamen. Verkehr und Polizei fahren überall; am Rand (Landkreis + 600 m) ist Schluss |
| Fußgänger (seit v1.1.0) | Bis zu 150 Passanten im Umkreis von 170 m, gut die Hälfte gezielt in der Fußgängerzone (Markt, Spitalgasse, Steinweg, Ketschengasse, Herrngasse …). Sie laufen über Fußwege, Plätze und Gehsteige (rechts der Laufrichtung), bleiben stehen, gehen zu zweit, darunter Kinder. Sie springen vor schnellen Autos zur Seite, fliehen bei Explosionen und vor der Hupe (`H`). Anfahren: Person fällt um, Zeugen rufen die Polizei (bei Polizei in Sichtweite sicher, sonst 40 %). Dazu ≈ 130 feste Figuren: Café-Gäste, Leute auf Bänken, Händler, Kunden am Bratwurststand |
| Stadtdetails (seit v1.1.0) | ≈ 1.600 Straßenlaternen (bis 1,3 km um den Markt, nachts mit Lichtkegel am Boden), ≈ 120 Altstadtlaternen in der Fußgängerzone, gestreifte Markisen (≈ 280) und Ladenschilder (≈ 220, nachts leuchtend) an den Fassaden der Fußgängerzone, Café-Terrassen mit Sonnenschirmen vor echten Cafés und Restaurants aus OSM (≈ 90 Tische), Bänke, Mülleimer, Blumenkübel, abgestellte Fahrräder, 17 Brunnen mit Wasserstrahl (OSM `fountain`). Am Markt: Prinz-Albert-Denkmal, sechs Marktstände, Coburger-Bratwurststand mit Grillrauch und Kundschaft, 30 Tauben, die vor Spieler, Autos und Explosionen auffliegen. Stimmengewirr, je mehr Leute in der Nähe sind. Laternen, Bänke, Tische, Stände und Brunnen sind Hindernisse für Autos |
| Wohnungen (seit v1.2.0) | Sieben kaufbare Wohnungen mit eigener Haustür an echten Fassaden (violette Säule, Schild mit Typ, Größe, Preis): Apartment Lossaustraße € 2.500 und Altbauwohnung Judengasse € 4.500 (klein), Stadtwohnung Mohrenstraße € 9.500, Loft am Steinweg € 12.000, Wohnung Ketschengasse € 14.000 (modern), Penthouse am Glockenberg € 38.000, Villa Leopoldstraße € 55.000 (Luxus). `F` an der Tür öffnet das Menü mit Grundriss, Ausstattung und Preis: **Besichtigen** (kostenlos), **Kaufen** (nur mit genug Geld), **Betreten**, **Garage**. Gekaufte Wohnungen leuchten gold |
| Innenräume | Drei Typen, beim Betreten Überblendung in einen eigenen Raum, beim Verlassen (`E` an der Wohnungstür) steht man wieder vor derselben Haustür. **Klein** (9 × 7 m, Altbau mit Dielen und Tapete: Bett, Kochnische, Tisch, Sofa, Fernseher, Bücherregal, Küchenradio). **Modern** (13 × 10 m, Fensterfront, Kücheninsel mit Hockern, Essplatz, Sofalandschaft, Großbild-TV, Hi-Fi, Schlafbereich hinter Glaswand). **Luxus** (19 × 14 m, Marmor, Panoramafenster, Whirlpool mit Wellen und Blasen, Bar mit beleuchtetem Flaschenregal, Flügel, Kamin mit Flammen, Kino-TV, Kronleuchter, Schlafpodest). Blick aus dem Fenster auf Altstadtdächer und Veste, nachts mit Lichtern |
| Interaktionen drinnen | `E`: Schlafen (Leben voll, Tag/Nacht wechselt, Spiel gespeichert), Fernseher (Coburg TV mit Laufband, Fußball, Stadtansicht), Licht an/aus, Radio/Musik (kleine Akkordschleife), Snack/Espresso/Drink (+30 Leben), Whirlpool (Leben voll), Klavier spielen, Kamin. `F`: Kaufen bzw. Infos. Bei Besichtigung gehen Schlafen und Essen erst nach dem Kauf. Mit Fahndung kommt man nicht hinein |
| Autohaus (türkis, seit v1.2.0) | Zwei Autohäuser (am Bahnhof, Coburg Süd). `F` zu Fuß oder langsam im Auto: Neuwagen Kleinwagen € 1.100, Pkw € 1.800, Taxi € 2.400, Kombi € 2.900, Kleinbus € 3.400, Pick-up € 4.200, Geländewagen € 5.600, Cabrio € 6.900, Sportwagen € 9.500, Supersportwagen € 24.000 (gleiche Modelle und Fahrphysik wie im Verkehr), Farbe wählbar, Werte als Balken. Das neue Auto steht vor dem Autohaus |
| Garage (`G`) | Eigene Autos (bis 8): Zustand, Farbe und Ort werden gespeichert. **Rausfahren/Herholen** stellt das Auto an den nächsten Straßenrand (immer nur eins draußen, das andere fährt zurück), **Einparken**, zerstörte Autos **reparieren** (20 % des Kaufpreises). Lackiererei ändert die gespeicherte Farbe, Verkauf beim Händler entfernt das Auto aus der Garage. Eigenes Auto: gelber Punkt auf Minikarte und Stadtplan, Einsteigen ohne Fahndung |
| Online (seit v3.0.0) | Bis 16 Spieler je Lobby in derselben Welt. Man sieht die anderen als Figuren mit Namensschild (Farbe, Sterne), ihre Autos mit Lenkung, Neigung, Schaden, Feuer, Blaulicht und Hupe, auf Minikarte und Stadtplan als farbige Punkte (Stadtplan: „Spieler: Name“ = Schnellreise hin). Wer in ein Auto steigt, macht es für alle sichtbar; nach dem Aussteigen bleibt es stehen und andere können es nehmen (Garagenautos sind abgeschlossen, dort nur mitfahren). Bis zu 3 Mitfahrer. Autos anderer sind Hindernisse, fahren einen um und explodieren für alle. Uhrzeit und Wetter gelten für die Lobby. Geld, Wohnungen, Garage, Bestzeiten bleiben im eigenen Spielstand; Verkehr, Fußgänger, Polizei und Rennen rechnet jedes Spiel für sich |
| Bushaltestellen und Stadtbusse (seit v3.20.0) | Echte Haltestellen aus OpenStreetMap (1.651 Halte im Gebiet, 1.006 am Straßennetz). In Spielernähe: H-Schild mit Haltestellenname, Wartefläche mit Bordstein (wo kein Gehsteig ist), Wartehäuschen mit Bank und Glas (OSM `shelter=yes` oder Busbahnhof), 0–4 wartende Fahrgäste (am Busbahnhof mehr). 30 Linien aus den OSM-Linien-Relationen, zuerst die Coburger Stadtbuslinien 1402 (Oberlauter ⇄ Wüstenahorn) und 1403 (Sändleinweg → Dörfles), dazu Linien in Neustadt (A1) und im Umland; je Linie 1–3 weiße Stadtbusse. Ablauf am Halt: Bus fährt an, hält am Schild, Türen auf, Fahrgäste steigen an der Mitteltür aus und gehen als Fußgänger weiter, Wartende gehen zur vorderen Tür und steigen ein, Türen zu, Weiterfahrt (Mindesthalt 7 s). Busse beachten Ampeln, Vorfahrt, Zebrastreifen und halten vor Hindernissen (auch vor dem Spieler); Verkehr hält hinter ihnen. Busse sind feste Hindernisse; klauen kann man sie nicht |
| Helikopter (seit v3.20.0) | Drei Landeplätze (hellblau auf Minikarte und Stadtplan): **am Bahnhof** (freie Fläche nahe dem Start), **Klinikum Coburg**, **Verkehrslandeplatz Brandensteinsebene**. Dort steht ein Hubschrauber (D-HCOB, blau-weiß): `E` einsteigen, der Rotor läuft in ≈ 3 s hoch. Höchsttempo ≈ 180 km/h, Steigen 9 m/s. Landen auf dem Boden, Landeplätzen und Dächern (auf Dächern kein Aussteigen). Gebäude sind Hindernisse; harte Aufpralle kosten Leben (Balken wie beim Auto), bei 0 Absturz → ERLEDIGT. Mit Fahndung startet kein Hubschrauber. Abgestellte Hubschrauber bleiben stehen, am Landeplatz steht später ein neuer |
| Speicherstand | Geld, Bestzeiten, Wohnungen (`homes`) und Garage (`garage`: Typ, Farbe, Zustand, zerstört) im Browser (`localStorage`, Schlüssel `gta-coburg-v1`; ältere Spielstände werden ergänzt). Seit v3.22.0 zusätzlich `story` (Kapitel, erledigte Missionen, Entscheidungen, Beziehungen, Statistik), siehe 8 |
| Story-Modus (seit v3.22.0) | „Zurück in der Heimat“: **Neues Spiel** startet die Kampagne am Bahnhof, **Weiterspielen** und **Spiel laden** setzen sie fort (Story-Stand steckt im Spielstand und damit in allen Speicherplätzen). Gelbe Missionsmarker mit Schild, gelber Punkt auf Minikarte und Stadtplan; Ziele mit Säule, Punkt am Kartenrand und lila Route im Auto. Kapitel 1 (Missionen 1–5) spielbar, Kapitel 2–7 in Entwicklung. Online ruht die Story vollständig (siehe 8) |

## 4. Inhalt der Welt

| Was | Anzahl | Quelle |
|---|---|---|
| Gebäude mit echten Höhen und Dachformen (Wand- und Dachflächen) | 11.444 (ohne 15 flache Brücken) | 3D-Gebäudemodelle LoD2 der Bayerischen Vermessungsverwaltung (CC BY 4.0), 9 CityGML-Kacheln à 2 × 2 km |
| Gebäude, die in LoD2 fehlen (Neubauten, Container, Randgebäude) | ≈ 160 | OSM `building`, mit geschätzter Höhe und Walmdach |
| Straßen und Wege (eigene Breiten, Mittellinien, Gehwege) | 3.420 | OSM `highway` |
| Flächen (Parks, Wald, Wiesen, Wasser, Sportplätze …) | 337 | OSM `landuse`, `leisure`, `natural` |
| Bäume (gemessene Standorte und Höhen, siehe 7.12) | 30.000 in der Innenstadt, 2,36 Mio. im Landkreis | „Einzelbäume“ der Bayerischen Vermessungsverwaltung (CC BY 4.0), ergänzt aus OSM `natural=tree` |
| Straßennetz für den KI-Verkehr | 898 Knoten / 1.031 Kanten | befahrbare Straßen |
| Gelände (seit v3.32.0) | 73 × 52 Punkte im 50-m-Raster (Mittel ±25 m) plus Feinraster 289 × 205 (≈ 12,4 m, `data/terrain-fine.js`), 287–456 m ü. NN | DGM1 der Bayerischen Vermessungsverwaltung (1-m-Raster, CC BY 4.0), 20 Kacheln à 1 × 1 km; vorher EU-DEM 25 m |
| Luftbilder (Boden und Dächer) | 24 Kacheln à ≈ 600 × 640 m, ≈ 0,6 m pro Pixel, 5 MB | DOP 40 der Bayerischen Vermessungsverwaltung (CC BY 4.0), WMS `geoservices.bayern.de/od/wms/dop/v1/dop40` |
| Umland: Kacheln | 869 befahrbar + 188 Randkacheln (nur Gelände und Luftbild), je 20 × 20 Geländezellen ≈ 988 × 997 m | `tools/region-tiles.js` |
| Umland: Gebäude | 78.786 | OSM `building`, Höhe aus `height`/`building:levels` oder geschätzt, Sattel-/Walm-/Flachdach |
| Umland: Straßennetz | 11.660 Knoten / 13.613 Kanten, 1.899 km (Autobahn bis Wohnstraße, Tempo aus `maxspeed`) | OSM `highway`; ersetzt im Spiel das Netz der Innenstadt |
| Umland: Gelände | 801 × 761 Punkte im Raster der Innenstadt (≈ 49,5 m); im Spiel ×4 verfeinert | Seit v3.32.0 für Stadt und Landkreis Coburg (48 % der Punkte) DGM5 bzw. DGM1 der Bayerischen Vermessungsverwaltung (CC BY 4.0, 751 Kacheln), sonst Terrarium-Höhenkacheln (Mapzen/AWS Open Data, EU-DEM, Zoom 12), um den Versatz zum DGM verschoben und über 1,5 km ausgeblendet; im Kern genau die Innenstadt-Werte, 900 m Übergang |
| Umland: scharfe Luftbilder (seit v2.1.0) | 1024 × 1024 px (≈ 1 m pro Pixel) für die 396 Ortskacheln; das Spiel nimmt sie für Kacheln unter 450 m Abstand. Bisher 29 (Thüringer Grenzgebiet), die 367 bayerischen fehlen noch (siehe 7) | `tools/fetch-region-ortho-hd.js` → `data/region/ortho/hd…jpg`, `data/region/ortho-hd.js` |
| Umland: Läden und Lokale | 800 im befahrbaren Landkreis (2.077 im Ausschnitt) | OSM `shop`/`amenity` mit Namen, `tools/fetch-region-shops.js` |
| Umland: Luftbilder | 1.055 Kacheln à 512 × 512 px (≈ 1,9 m pro Pixel), 60 MB | Bayern: DOP 40 (CC BY 4.0); Thüringer Gebiet: GDI-Th `th_dop` (CC BY 4.0, „© GDI-Th“); Mischkacheln setzt der Browser zusammen |
| Schnellreiseziele | 12 in der Stadt + 18 Orte und Sehenswürdigkeiten im Landkreis | Marktplatz, Rathaus, St. Moriz, Schloss Ehrenburg, Landestheater, Hofgarten, Veste, Albertsplatz, Kongresshaus Rosengarten, Bahnhof, Bismarckturm, Hexenturm |

Kartendaten © OpenStreetMap-Mitwirkende (ODbL). Luftbilder, 3D-Gebäudemodelle LoD2 und Einzelbäume (bearbeitet): Bayerische
Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0). Luftbilder Thüringen: © GDI-Th (CC BY 4.0). Gelände
(seit v3.32.0): DGM1/DGM5 der Bayerischen Vermessungsverwaltung (CC BY 4.0, auf das Spielraster gemittelt); Höhen in
Thüringen: Terrarium (Mapzen, AWS Open Data). Die Quellenangaben werden im Spiel unten rechts angezeigt
und müssen dort bleiben.

## 5. Architektur

| Datei | Aufgabe |
|---|---|
| `index.html`, `css/style.css` | HUD, Stadtplan, Hilfe; Gerüst von Ladebildschirm und Hauptmenü; Symbole und `manifest.webmanifest` für den Home-Bildschirm (`assets/icons/`) |
| `css/menu.css` | Hauptmenü, Pausenmenü, Ladebildschirm, Einstellungen, Online-Fenster, Dialoge (seit v3.21.0). Logo und Schriften: Anton, Cinzel, Inter (Google Fonts, Ersatzschriften eingetragen) |
| `js/loadscreen.js` | Ladebildschirm (seit v3.21.0, läuft vor `boot.js`): wechselnde Standbilder aus der Spielwelt (`assets/menu/ls-*.jpg`, 1440 × 810, zusammen 0,9 MB) mit langsamer Kamerabewegung, Ortsname, wechselnde Tipps, Fortschritt. `LoadScreen.set(text, f)` mit echtem Anteil oder `null` = unbestimmte Animation; `show(titel)`, `hide(cb)` |
| `js/settings.js` | Einstellungen (seit v3.21.0, `localStorage` `gta-coburg-settings`): Audio (Gesamt, Effekte, Umgebung, Menü, stumm im Hintergrund), Steuerung (Mausempfindlichkeit, Y umkehren, Sichtfeld, Tastenbelegung als Übersetzung eigener Tasten in die Standardcodes: `Settings.mapKey`), Anzeige (Renderauflösung, dynamische Auflösung), Allgemein. Grafikstufe, Nachbearbeitung und Unschärfe behalten ihre alten Schlüssel |
| `js/mainmenu.js` | Hauptmenü (seit v3.21.0): `MenuDirector` (Kamera-Regie mit 7 Szenen an Landmarken aus `ui.landmarks`, je Szene Uhrzeit und Wetter, Abblende, Kacheln werden während der Abblende gebaut), `MenuAudio` (erzeugte Klicks, Wischen, Stadtrauschen, leise Klangfläche), `SaveSlots` (aktiver Stand `gta-coburg-v1`, 6 Plätze `gta-coburg-slot-N`, Sicherung `gta-coburg-slot-backup`, Import/Export als JSON), `MainMenu` (Liste, Fenster Online/Laden/Speichern/Einstellungen/Credits, Dialoge, Tastatur, Touch). Schnittstelle zum Spiel: `menuApi` in `game.js` |
| `js/boot.js` | Startlader (seit v3.1.2): Grafikstufe (`window.QUALITY`), lädt three.js (seit v3.9.0 `THREE_VERSION` 0.186.1 per `import()` als ES-Modul und stellt es als `window.THREE` bereit; Ersatz `three.min.js` r160, erzwingbar mit `?three=160`; jsDelivr, sonst unpkg), Kartendaten per `fetch` + `JSON.parse` mit Fortschritt in MB (bei `file://` oder Fehlern als `<script>`), dann die Spielskripte; Zeitlimits, Fehlermeldungen mit „Neu laden“/„Leichte Grafik“, Erkennung abgestürzter Starts (`localStorage` `gta-coburg-start`); `Boot.progress/fail/done` für `game.js` |
| `js/util.js` | Zufall, Raster für Nachbarschaftssuche, Polygon-Hilfen; Figurenteile seit v2.4.0 (`roundBox`: Quader mit runden Kanten und Verjüngung, `mergeParts`, `figParts`: Bein mit Schuh, Arm mit Hand, Rumpf, Kopf mit Hals, Nase, Augen und Mund, Haar) |
| `js/materials.js` | Materialbibliothek (seit v3.11.0, `Mat`): Voreinstellungen `MAT_PRESETS` (Lack, Chrom, Glas, Gummi, Kunststoff, Metall …), `Mat.make(voreinstellung, werte, schlüssel)` stuft je Grafikstufe ab (voll Physical/Standard, mobil Standard, leicht Lambert) und lässt unbekannte Werte weg; Budget `Mat.aniso`, `Mat.size` (gemalte Texturen); KTX2-Lader (`Mat.ktx2`, `Mat.loadKTX2`, three.js-Erweiterung `KTX2Loader` mit Basis-Transcoder vom CDN, Import-Map in `index.html`) |
| `js/post.js` | Nachbearbeitung (seit v2.4.0, ohne Zusatzbibliothek): Szene in HDR-Bild (HalfFloat) mit MSAA und Tiefentextur, SSAO in halber Auflösung mit tiefenbewusstem Weichzeichner, seit v3.15.0 Spiegelungen (SSR; Spiegelstärke im Alphakanal des Szenenbilds: 1…2 nasse Straße, 3…4 Glas), Wolkenschatten und Lichtstrahlen (Viertelauflösung, radial verwischt), Luftperspektive (Höhennebel nach Tiefe, Sonnenstreuung), Bloom (Dual-Kawase-Kette bis 1/32), Belichtung, ACES, Farbkorrektur (entsättigt, warme Lichter, kühle Schatten, S-Kurve), Vignette, Körnung. Qualitätsstufen `POST_QUALITY` (Ultra/Hoch/Mittel/Niedrig: MSAA, Pixelverhältnis, SSAO-Proben, Schattenkarte; Niedrig ohne Nachbearbeitung), dynamische Auflösung (`adapt`: bei > 22 ms pro Bild 10 % kleiner, bei Luft langsam wieder größer), `debugAO` zeigt nur die Verdeckung |
| `js/atmosphere.js` | Himmelskuppel (Sonne, Wolken, Sterne, Dunst), Uhr mit Sonnenstand (`clock`; Aufgang 6, Untergang 20 Uhr; 1 Spielstunde = 1 Minute; Zeitraffer über `setNight`), Abendrot (`SKY_DUSK`, `golden`), Wetter, Regen, Nässe, Umgebungsbild (PMREM); liefert Nebel, Sonne und Belichtung an `post.params` |
| `js/water.js` | Wasser (seit v2.1.0): `WaterSet` aus Wasserflächen (`water`, `river`) und Mittellinien mit Breite; `carveGrid` gräbt das Bett ins Höhengitter (Straßen ausgenommen), `buildSurface` die Wasseroberfläche (Gelände ohne Bett minus 0,35 m), `levelAt` Wasserspiegel für Schwimmen und Autos (seit v3.30.0; Uferkanten und Zurückschieben entfernt), `riverPieces` Flussstücke (hält Stadtmöbel fern); gemeinsames Material mit wandernden Wellen (`waterMaterial`, `waterTick`); seit v3.19.0 auf Stufe „voll“ `waterFlowShader`: Vertexfarbe der Oberfläche = Fließrichtung (r, g; OSM-Linienrichtung) und Ufernähe (b), gesetzt mit `waterTriColor`; Wellen strömen, Schaum am Ufer, deckend mit Spiegelstärke im Alphakanal (SSR); `?flow=0` = alte Fassung |
| `js/landscape.js` | Landschaft im Umland (seit v2.5.0): Bodenbedeckungskarte je Kachel aus den OSM-Flächen (`paintCover`: r Acker, g Wiese, b Wald, Feldraine an Feldgrenzen, weichgezeichnet; zweite Karte mit Reihenrichtung je Feld), Geländematerial (`terrainMaterial`: Gras-, Ackerboden- und Waldbodentextur aus der Leinwand, Farbe aus dem unscharfen Luftbild, Ackerart nach Fotofarbe mit Saatreihen, Furchen, Stoppeln, Fahrgassen; Relief über die Normale), 3D-Bewuchs um die Kamera (`update`/`makeCell`: Gras, Getreide, Blumen, Farn als Instanzen in 8-m-Zellen bis 88 m, sinkt am Rand ein), Kronendach-Hülle über fernen Wäldern (`buildCanopy`), Feld- und Waldwege (`splitRural`, `buildTracks`, `trackMaterial`: Fahrspuren, Grasnarbe, Schotter, Asphalt), Dörfer (`buildVillage`: Gärten mit Staketen- und Lattenzaun, Tor und Einfahrt zur Straße, Hecken, Obstbäume, Rundballen an Scheunen) |
| `js/region.js` | Umland (seit v2.0.0): Kacheln laden und abbauen (`update`, `ensure`), feines Gelände je Kachel (`makeHeights`, Catmull-Rom wie in der Innenstadt), Luftbild je Kachel (Thüringer Mischkacheln im Canvas zusammengesetzt), Straßen aus dem Netz, OSM-Häuser, Bäume nur in der Nähe; Abfragen `heightAt`, `insideBuilding`, `nearestRoad`, `collide`, `clamp` (Landkreisrand), `anchor` (Säulen und Schilder auf die echte Höhe setzen), Übersichtskarte `paintMap`, Minikarte `drawNear` |
| `js/signals.js` | Verkehrsregelung (seit v3.14.0, `TrafficControl` als `region.control`): Ampelkreuzungen (Knoten mit ≥ 3 Straßen und OSM-Ampel/Furt bis 32 m) und Fußgängerampeln auf der Strecke, Schaltung je Ort (`state`: Gruppe 0 = Arme parallel zum ersten, Gruppe 1 quer; 13 s grün, 2,5 s gelb, 1,5 s alles rot, 1 s rot-gelb; Fußgängerampel 40-s-Umlauf), Regeln je Arm (`rules`: Halt-/Wartelinie, Haifischzähne, Fahrbahnpfeile, Lage der Linie hinter einer Furt), Haltepunkte je Kante für den Verkehr (`stopsOn`), Masten mit Lichtern als Instanzen je Kachel bzw. Innenstadt (`build`, Lichter alle 0,15 s in der Nähe geschaltet) |
| `js/tile-worker.js` | Höhengitter einer Umland-Kachel (seit v3.12.0, `TileHeights`): Catmull-Rom aus dem groben Raster, Kleinrelief (an Straßen auslaufend), ausgehobene Gewässer, `roadNear`. Läuft als normales Skript (Region rechnet damit dringende Kacheln) und als Worker (Region bestellt die Höhen der nächsten Kacheln vorab, `prefetch`; Ergebnis bitgleich). Ohne Worker: `file://` oder `?worker=0` |
| `js/ground.js` | Realistische Bodenflächen (seit 30.12.2026, siehe 7.11): `GroundKit.paint` malt je Luftbildkachel eine Nutzungskarte (Bewuchs, Wildheit, Bodenart, zuständig), `GroundKit.textures` setzt 6 Materialien (Rasen, Wiese, Erde, Kies, Asphalt, Pflaster) aus den Fototexturen in `assets/boden/` als `DataArrayTexture` zusammen (Ersatz: selbst gemalt), `GroundKit.GLSL` mischt sie (`groundSurf`). Genutzt von `World.groundTile` (Innenstadt) und `Landscape.paintGround`/`terrainMaterial` (Umland); WebGPU: `NodeKit.groundSurf`. `?boden=0` = alter Boden |
| `js/treedata.js` | Amtliche Baumstandorte (seit 30.12.2026, siehe 7.12): `TreeData.request(i, j)` lädt `data/baeume/{i}_{j}.bin`, `core(R)` Bäume der Innenstadt, `covered` Abdeckung (Bayern), `scale` Maßstab aus der Baumhöhe, `conifer` Nadelbaum ja/nein. `?baeume=0` = OSM und Zufall wie früher |
| `js/treegen.js` | Baumgenerator (seit 05.12.2026, siehe 7.10): `TreeGen.broadleaf(art, seed, detail)` (Linde, Ahorn, Eiche: Stamm, Hauptäste im goldenen Winkel, Seitenäste, Blattbüschel-Karten nach außen; nah und fern), `TreeGen.conifer(seed, detail)` (Fichte mit Astquirlen aus gekreuzten Zweigkarten), Blatt-/Nadeltextur `leafCanvas()` und Rinde `barkCanvas()` aus der Leinwand, kein Download. `?treegen=0` schaltet ab (alte Formen) |
| `js/world.js` | Baut die Welt: Höhenmodell (Catmull-Rom auf 12,5 m verfeinert), Bodentextur (Leinwand, 1 px/m), Straßenbänder, Gebäude (LoD2-Flächen bzw. eigene Extrusion aus OSM, in 250-m-Kacheln für Sichtbarkeitsprüfung), Bäume (instanziert), Stadtplan. Dazu Kollision (`collideCircle`), `heightAt`, `insideBuilding`, `nearestRoad` |
| `js/vehicle.js` | Automodelle (Pkw, Sportwagen mit Spoiler, Supersportwagen mit Heckflügel (aus dem Sportwagen abgeleitet, `CarModels.deriveSuper`), Taxi mit Dachschild, Streifenwagen mit Blaulicht), Fahrwerte je Typ, Arcade-Fahrphysik (Längs- und Seitenhaftung, Handbremse, Steigung, Teilschritte gegen Durchtunneln), Schaden, Brand, Wrack, Auto-gegen-Auto-Kollision |
| `js/traffic.js` | KI-Verkehr auf dem Straßennetz: fährt rechts, beachtet Einbahnstraßen, bremst vor Kurven, Hindernissen und dem Spieler; seit v3.14.0 Verkehrsregeln (`ruleLimit`: rote Ampel, Stopp, Vorfahrt achten mit `clear`, Zebrastreifen mit `crossingBusy`); seit v3.35.0 Reaktionen (`react`, `crashStep`, `scare`, `honkedAt`, siehe 7.13) |
| `js/navi.js` | Navigation (seit v3.35.0, siehe 7.13): `Navi` mit eigenem Wegpunkt (`set`, `clear`, gespeichert in `save.wp`) und Auftragsziel (`setJob`, hat Vorrang), Routensuche `find`, Abbiegehinweise, Tafel `#nav-panel` |
| `js/jobs.js` | Nebenjobs (seit v3.35.0, siehe 7.13): `Jobs` mit Taxi, Erwins Lieferdienst, Kfz Weber (Panne, Bestellung) und Voss-Plakaten; Tafel `#job-panel`, Stand in `save.jobs`; `?jobs=0` schaltet sie ab |
| `js/player.js` | Spielfigur mit Lauf-Animation, Springen, Kollision mit Häusern, Bäumen und Autos; mit anderem Aussehen auch Polizisten |
| `js/ui.js` | Minikarte (dreht mit, Markierungen für Polizei, Checkpoints, Rennstarts, Läden, ferne am Rand), großer Stadtplan (Zoom, Verschieben, Klick = Reise), Ortsschilder, Geld, Sterne, Lebens- und Schadensbalken, große Meldungen |
| `js/game.js` | Szene, Licht und Schatten (folgt dem Spieler, Größe je Qualitätsstufe), Tag/Nacht folgt der Uhr (`syncNight`), Eingabe, Kamera (weicht Hauswänden aus), Ton (WebAudio: Motor, Hupe, Aufprall, Martinshorn, Explosion, Signaltöne), Spielstand (Geld, Leben), Spawn am Bahnhof, Straftaten, Verhaftet/Erledigt, Feuer und Explosionen, Lackiererei und Händler, Hauptschleife |
| `js/driver.js` | `RoadNav`: Straßennetz als Graph (beide Richtungen, ohne Durchfahrten durch Gebäude), Dijkstra nach Fahrzeit, Wegsuche, Zufallspunkte. `AutoDriver`: KI-Fahrer mit echter Fahrphysik (Vorausschau-Lenkung, Kurvenbremsung, Ausweichen, Freifahren) |
| `js/police.js` | Fahndung, Streifenwagen (Verfolgen, Rammen, Anhalten), Polizisten zu Fuß, Festnahme, Straßensperren, Entkommen |
| `js/race.js` | Rennstrecken (aus Wegpunkten über das Netz berechnet), Start-Säulen, Checkpoints, KI-Gegner mit Gummiband, Zeitnahme, Preisgeld, Bestzeiten |
| `js/pedestrians.js` | Fußgänger: Wegenetz aus Fußwegen, Plätzen und Gehsteigen, Laufen, Stehenbleiben, Paare, Flucht, Umfallen, feste Café-Gäste; alle Figuren als 5 InstancedMeshes. Seit v3.6.0: Zahl nach Gegend und Tageszeit (`capacity`: Weglänge × Wegart × Belebtheit im Umkreis, Grenze in `game.js` je Sekunde), Auswahl der Wege nach Belebtheit (`act`), Laufspur auf dem Gehsteig (`walk`), überzählige gehen außer Sicht |
| `js/houses.js` | Haustyp-Bibliothek (seit v3.6.0, `HouseKit`): `plan` (Dachform aus OSM `roof:shape` bzw. je Bautyp), `halfHip` (Krüppelwalm mit Giebelwänden), `hip` (Walm-/Zeltdach), `pult` (Pultdach mit Blende), `flat` (Attika, Bungalow-Blende, Rand), `dormers` (Schlepp-, Satteldach-, Flachdachgauben), `balcony` (Beton, Holz, Stahl, Glas). Alles als Dreiecke in den Kachel-Töpfen, keine zusätzlichen Zeichenaufrufe |
| `js/archetypes.js` | Gewerbe, Industrie, Höfe, Ortsränder (seit v3.7.0, `SiteKit`): `hallKind` (Halle je Art: Stahlhalle, Gewerbe, Markt, Agrar aus Bautyp, OSM-Typ, Fläche und Laden im Haus), `hallPlan` (flaches Satteldach bzw. Attika), `lowGable`, `gates`, `marketCanopy` (Vordach über der Glasfront, Einkaufswagen-Box), `gateCanopies`; `round`/`dome`/`cone` (Biogas-Kuppel, Silo, Tank, Güllebehälter); `bunkerSilo` (Fahrsilos mit Folie und Reifen, Wände als Hindernis); `fuelStation` (Tankstelle unter dem OSM-Tankdach: Blende in Markenfarbe `FUEL_BRANDS`, Zapfinseln als Hindernis, Leuchtfelder); `parkingLines` (Stellplatz-Linien); `townEntries`/`placeName`/`lifeSigns` (Ortstafeln am Ortseingang, Preismasten; eigener kleiner Schriftatlas je Kachel, nur in Spielernähe) |
| `js/venues.js` | Läden und Lokale zum Hineingehen (seit v1.4.0): `VENUES` (Ort, Typ), `VENUE_MENUS` (Speisekarten, Sortimente), sieben Innenraum-Bauer auf Basis der Raum-Klasse aus `interiors.js`, erweitert `Property` um `placeVenue`, `venueRoom`, `openVenueMenu` |
| `js/townlife.js` | Stadtleben (seit v1.4.1): Pfandsammler am Markt (`updateCollector`), Schulhöfe mit Kindern, Ball, Tischtennis und Aufsicht (`SCHOOLS`, `yardCells`, `updateYard`), nachts leer |
| `js/market.js` | Marktplatz (seit v3.36.0, siehe 7.14, nur „voll“ mit WebGL): `MarketKit` mit Pflaster-Shader (Nässe, Pfützen, Granitbänder), ebener Spiegelung, Denkmal, Ständen mit Ware, Blumenkübeln, Tauben; `?markt=0` schaltet ab, `?spiegel=0` nur die Spiegelung |
| `js/landmarks.js` | Wahrzeichen von Hand (seit v3.31.0): `LANDMARK_DECO` (je Bauart Fensterreihen, Achsen, Gesimse, Zinnen, Sockel, Lisenen, Strebepfeiler, Schauseite `front`), `LandmarkKit.material`/`stoneTexture` (Steintextur Quader, Bruchstein, Putz; auch für die LoD2-Wände der Wahrzeichen in `world.js`), `walls` (senkrechte Wände der LoD2-Hülle mit Umriss), `decorate` (Fenster, Gesimse, Zinnen, Risalit, Lisenen, Fachwerk, Wehrgang, Schießscharten), `frontParts` (Dreiecksgiebel, Freitreppe, Fahnen, Uhr, Eckerker), `belfry`, `gates`, `spire`, `lantern`; offene Tore der Veste `planAreaGates`, `facetCuts`, `sliceWall`, `tunnel` (seit v3.31.0); `OldTownKit` (seit v3.33.0): Dachrinnen, Fallrohre, Kamine, Satellitenschüsseln an den Altstadthäusern aus `world.oldTownLod2`; `LandmarkGeo` sammelt alles in je ein Mesh pro Steinart plus eins ohne Textur |
| `js/props.js` | Stadtdetails: Laternen, Möbel, Markisen, echte Ladenschilder (`shopSigns`, Texturatlas), Schilder, Café-Terrassen, Marktplatz (Denkmal, Stände, Bratwurststand), Brunnen, Tauben; `mergeGeos` fasst Formen zusammen |
| `js/places.js` | Lackierereien und Autohändler (Lage, Säulen, Schilder) |
| `js/property.js` | Besitz (seit v1.2.0): Wohnungsliste, Haustür an der nächsten Fassade (`placeHome`/`facade`), Autohäuser, Garage mit eigenen Autos (`deliver`/`stow`/`carSold`), gemeinsames Menü (`#menu`), Betreten/Verlassen, Interaktionen und Licht drinnen, Speicherstand |
| `js/interiors.js` | Innenräume (`Room`): Raumhülle, Fenster mit Ausblick, Möbel aus Quadern mit gemalten Texturen, Kollision als Rechtecke (`collide`, `walker` ersetzt die Welt-Abfragen für die Spielfigur), Kamera innerhalb der Wände (`clampCam`), Stellen zum Benutzen; drei Grundrisse `buildSmallRoom`/`buildModernRoom`/`buildLuxuryRoom` |
| `js/weapons.js` | Waffen (seit v3.3.0): `WEAPONS` (Werte je Waffe), `WEAPON_SHOPS`, Umrisse fürs HUD, 3D-Modelle (`weaponModel`, in der rechten Hand über `Player.setWeapon`), `Weapons`: Auswahl, Nachladen, Schießen (freies Zielen aus der Kamera oder Zielhilfe `pickTarget`), Strahltest `ray` gegen Passanten und Polizisten (Zylinder), Autos (Quader) und Häuser/Boden (`wallHit`, Schritte von 0,5 m), Wirkung `applyHit`, Nahkampf, Granaten, Pickups (Geld, Waffen), Leuchtspuren, Mündungsfeuer, Schüsse der Polizei (`npcShot`), Waffenladen-Menü, Waffenanzeige, Fadenkreuz und Zielmarkierung |
| `js/tsl-materials.js` | Node-Fassungen der eigenen Shader für den WebGPURenderer (seit v3.16.0, `NodeKit`): Rauschen (`hash`, `noise`, `fbm`), WebGL-Uniform → TSL-Uniform (`u`, folgt jedem Bild), Boden mit Luftbild (`detail`), Straßen (`road`), Laub (`leaf`), Dächer (`roof`), Himmel (`sky`) und Regen (`rain`) als Node-Zwillinge (`twin`). WebGL-Materialien tragen `userData.tsl` (Umwandlung) bzw. `userData.node` (ShaderMaterial-Zwilling) |
| `js/tsl-facade.js` | Fassaden für WebGPU (seit v3.17.0, `NodeKit.facade`): World.facadeShader Zweig für Zweig in TSL; gemeinsame Zwischenwerte als Variablen vor den Zweigen (siehe 6, v3.17.0); Testansicht `?fcdbg=G` |
| `js/tsl-post.js` | Nachbearbeitung für WebGPU (seit v3.17.0, `NodeKit.post`): RenderPipeline mit MRT (Farbe, Normale, Spiegelstärke `tslRefl`), GTAO, Bloom, FXAA (three.js-Zusätze über die Import-Map), Spiegelungen, Wolkenschatten, Höhennebel, Lichtstrahlen, Belichtung, ACES, Farbkorrektur; Testschalter `?pp=noao,nossr,norays,nobloom,nocomp` |
| `js/gfx-webgpu.js` | WebGPU-Probe (seit v3.10.0, `GfxProbe`; seit v3.16.0 mit Material-Weiche in `NodeLibrary.fromMaterial`, Zwillingstausch beim Zeichnen und eigenem PMREM für das Umgebungsbild): lädt `three.webgpu.js` vom selben CDN wie `three.module.js` (gemeinsames `three.core.js`), `WebGPURenderer` auf eigener Leinwand unter der durchsichtigen WebGL-Leinwand (Eingabe bleibt dort), blendet ShaderMaterials (Himmel, Wasser) aus, Nebelfarbe als Hintergrund, ohne Umgebungsbild; Messanzeige (Backend, Bildzeit, CPU-Zeit des Zeichnens, Zeichenaufrufe, Dreiecke), `game.gfx.stats`; `measureWebGL` für `?gfx=stats` |
| `js/bench.js` | Mess- und Vergleichsstand (seit v3.18.0, Grafik-Phase G0, nur mit `?bench` geladen): 12 feste Kamerapunkte in Stadt und Landkreis (`BENCH_POINTS`) × Uhrzeiten (8, 13, 19,5, 23) × Wetter (klar, Regen, Nebel); `game.bench.run(lauf, opt)` hält das Spiel an (`game.hold`), zeichnet in fester Größe 1280 × 720, wartet auf die Luftbilder, misst GPU-Zeit je Durchgang (Median), CPU-Zeit, Zeichenaufrufe, Dreiecke und speichert Bilder und `results.json` nach `bench/shots/<lauf>/` (über `/api/bench-save` in `server.js`, nur lokal); `view(id, uhr, wetter)`, `probe()` (Prüfsumme von Höhe, Kollision und Straßensuche an 500 Punkten der Innenstadt) |
| `bench/index.html` | Vorher/Nachher-Vergleich zweier Messläufe mit Schieberegler und Messwerten (http://127.0.0.1:8175/bench/, nur mit `node server.js`) |
| `js/parking.js` | Geparkte Autos (seit v3.18.0, `ParkKit`): Stellplätze aus den OSM-Parkflächen der Ortskacheln (gleiche Reihen wie die Stellplatz-Linien, Überschneidungen an Ecken aussortiert), 40 % belegt, höchstens 70 je Kachel, Art/Farbe/Richtung fest je Platz; Instanzen je Autoart (Lack, übrige Teile dunkel, ohne Schattenwurf); `collide` (in `Region.collide`), `nearest`, `hide`; mit `E` stellt `game.js` (`lotCar`) ein echtes `Vehicle` auf |
| `js/carlights.js` | Scheinwerferkegel nachts (seit v3.15.0, `CarLights`): Lichtteppich auf der Fahrbahn und zwei Lichtkegel je fahrendem Auto als Instanzen (bis 64, additiv, Alphakanal unberührt), Kegel bei Regen/Nebel stärker; das eigene Auto hat das echte SpotLight aus `game.js` |
| `js/lightcarpet.js` | Lichterteppich und Lichtglocke (seit v3.19.0, `LightCarpet`, nur Stufe „voll“, `?carpet=0`): beim Start aus dem Straßennetz ≈ 30.500 Laternen (Wohnstraßen immer, größere Straßen nur im Umkreis der Orte aus `places`) und ≈ 22.700 Fensterlichter neben der Straße, ein `THREE.Points`-Zeichenaufruf (additiv, Alphakanal unberührt, Höhe aus `coarseAt`), unter 620–950 m ausgeblendet, fern abgedunkelt; `update` setzt alle 0,25 s die vier stärksten Städte (`SKYGLOW`: Gewicht, Ausdehnung) als `uGlow` in den Himmelsshader. Debug: `window.CARPET_DEBUG` |
| `js/fx.js` | Partikel (Rauch, Feuer, Explosion mit Lichtblitz), leuchtende Säulen und Text-Schilder |
| `js/urbanground.js` | Stadtboden (seit v3.20.0, `UrbanKit`): Streifen an Gebäuden nach Gebiet und Typ (`district`: alt, urb, res, com, pub, school, church, gar, none; Tabelle `URBAN.style`), an Straßenkanten bis zur Fahrbahn (`rayToRoad`, Raster an der Straße ausgerichtet), sonst schmal (Traufkies, Platten, Hofpflaster) mit Randstein; Rasen hinter dem Traufstreifen nur wo das Luftbild grün ist (Farbe aus dem Foto, `lawn`); Eingang (`entrance`: Podest, Weg geradeaus zur Straße, nur wenn frei); Parkplätze (`lot`: Asphalt, `stallLines` wie die geparkten Autos, `access` Zufahrt); befestigte Flächen merken (`mark`, `paved` für den Bewuchs). Ein Material mit Textur-Atlas (4 × 2 Felder: Kies, Platten, Verbundpflaster, Kleinpflaster, Asphalt, Rasen, Markierung), Belag je Ecke im Attribut `aSurf`, Höhenstaffel der Beläge; Töpfe à 500 m, gezeichnet nur bis `URBAN.far` (380 m über den Topfrand, `cull` aus `hideFar`). Nur Stufe „voll“, nicht auf `?gfx=webgpu`; `?urban=0` / `?urban=1` |
| `js/bus.js` | Bushaltestellen und Stadtbusse (seit v3.20.0, `BusSystem`): Halte an Verkehrskanten heften (`snapStops`, Fahrtrichtung nach Straßenseite), Linien aus der OSM-Haltfolge (`buildLine`, Dijkstra `path` über `Traffic.out`, Einbahnstraßen beachtet, in Zeitscheiben von 3 ms), Busse fern rechnerisch, unter 650 m als `Vehicle('bus')` auf der Verkehrsschiene (`Traffic.placeCar`, `Traffic.ruleLimit`), Zustände drive → arrive → doors → close (→ end: Neubeginn außer Sicht); Haltestellen-Bauten und Wartende bis 320 m (`buildStop`, `addWaiting` als Figuren in `peds.sitters`), Ein-/Aussteigen (`passengers`, `Pedestrians.adopt`), Kollision (`push`), Hindernis-Punkte für den Verkehr (`obstacles`); `?bus=0` |
| `js/story-dialogue.js` | Story-Oberfläche (seit v3.22.0): `STORY_CAST` (Figuren mit Name, Farbe, 3D-Aussehen, Porträt), `Portrait` (gezeichnete Porträts mit Blinzeln, Mundbewegung beim Sprechen, 9 Stimmungen), `DialogueManager` (Szenen mit Schreibmaschine, Antworten, Bedingungen, Wirkungen; Untertitel im Spiel; automatisches Weiterblättern und Textgeschwindigkeit aus den Einstellungen), `StoryHUD` (Missionsziel, Zeit, Balken, Handy mit SMS/Anruf, Titelkarten, Erfolg/Gescheitert, Dokumente, Beziehungs-Hinweise) |
| `js/story-core.js` | Story-Kern (seit v3.22.0): `Story` (StoryManager + MissionManager: Start/Fortsetzen/Ruhen, verfügbare Missionen, Marker betreten, Erfolg, Fehlschlag mit Checkpoint, Kapitelabschluss, Tagebuch `J`), `StorySave` (`save.story`), `Relationships`, `CharacterManager` (Story-Figuren aus `Player` mit Zubehör: Brille, Bart, Krawatte, Kettchen, Locken, Bob; Laufen, Blick, Gesten), `CutsceneManager` (Einstellungen und Fahrten, Kamera wird aus Wänden gezogen, Schuss/Gegenschuss), `WorldEventManager` (Marker, Ziele, Route über `RoadNav`, Voss-Plakat am Markt, Schild „Kfz Weber“, Kisten), `MissionRun` (Bausteine für Missionsskripte), `STORY_LIST` (35 Missionen), `STORY_CHAPTERS` |
| `js/story-k1.js` | Kapitel 1 „Zurück in Coburg“, Missionen 1–5 (seit v3.22.0); Handlung aller Kapitel in `STORY.md` |
| `js/story-k2.js` | Kapitel 2 „Neue Möglichkeiten“, Missionen 6–10 (seit v3.23.0) |
| `js/tutorial.js` | Tutorial bei neuem Spiel (seit v3.34.0): Tafel oben links (`#tut` im `#hud`). Fuß-Schritte der Reihe nach (umschauen, laufen, rennen, springen, Ziel, Stadtplan, Tagebuch, Pause); Gelegenheits-Schritte (einsteigen am Auto, fahren, Handbremse, Kamera, aussteigen, Polizei bei der ersten Fahndung). Jeder Schritt gilt erst, wenn man ihn macht; ruht während Szenen, Gesprächen und Menüs. Stand in `save.tut` (`done`, `off`), „Weiterspielen“ setzt fort. Tasten aus der eigenen Belegung (`Settings.label(Settings.keyFor(code))`), eigene Texte auf Touch. `Entf` oder ✕ überspringt; Schalter `general.tutorial` |
| `js/story-k7.js` | Kapitel 7 „Das Ende einer Geschichte“, Missionen 31–35 (seit v3.29.0): Stadtratssitzung, Entführung, Livestream, finale Wahl (`storyEnding`), Epiloge A/B/C, Abspann (`#st-credits`) |
| `js/story-k6.js` | Kapitel 6 „Alles auf eine Karte“, Missionen 26–30 (seit v3.28.0): Grab und Rückblende, Fahndung als Folge, Jagdhütte im Landkreis (`navPt` statt `S.road`), Verbündete in beliebiger Reihenfolge, Kopieren unter Beobachtung |
| `js/story-k5.js` | Kapitel 5 „Die Wahrheit“, Missionen 21–25 (seit v3.26.0): Baustelle Itzaue, heimlich fotografieren, Begleitschutz zu Fuß mit Spur, Max stellen |
| `js/story-k4.js` | Kapitel 4 „Kein Zurück“, Missionen 16–20 (seit v3.25.0): Polizeiflucht als Ziel, Beschatter, zwei gleichzeitige Ziele, Rammen, Feuer |
| `js/story-k3.js` | Kapitel 3 „Hinter den Kulissen“, Missionen 11–15 (seit v3.24.0): Verfolgung zu Fuß (`runPath`), Wachleute mit Lichtkegel (`Guards`), Verfolger-Autos (`hunters`) |
| `css/story.css` | Kinobalken, Dialogfenster, Untertitel, Missions-HUD, Handy, Titelkarten, Ergebnis, Dokument, Tagebuch (seit v3.22.0) |
| `js/heli.js` | Helikopter (seit v3.20.0): `Helicopter` (prozedurales Modell, Flugmodell `update`, Boden/Dach `floorAt`, Gebäude `blocked`, Rotor mit unscharfer Scheibe in `sync`), `HeliPads` (Landeplätze `HELIPADS`, Platz suchen und bauen ab 900 m, bereitstehende Hubschrauber, `take`/`park`/`remove`, `mapPlaces`, `worldWithPads`); in `game.js` Modus `fly` (`enterHeli`, `exitHeli`, Kamera, Hinweise); `?heli=0` |
| `js/reality.js` | PROJECT COBURG REALITY (seit 01.12.2026): Gebäudedatenbank aus `data/reality.js` mit Prüfung gegen `data/lod2.js` (`Reality.get(index)`, `byId`, `stats`); Werkzeuge in `tools/reality/`, Daten in `recherche/reality/` (siehe 7.8) |
| `js/facade-layout.js` | PROJECT COBURG REALITY P1: Fassadenplan je DB-Haus (Geschosse, EG, Achsen je Wand, Laden, Zufall aus der ID) → Vertex-Attribut `aBldg` + Datentextur (5 Texel je Haus: Fenster, Material, Deckung, Gliederung) für `facadeShader`; Gauben-Plan, Wand-/Dachfarbe; ohne Eintrag unverändert. Prüfbilder je Haus: `bench/reality-houses.js` |
| `data/coburg.js` | **Erzeugt** von `tools/convert.js`: kompakte Spielwelt als `window.COBURG` (≈ 1,4 MB) |
| `data/lod2.js` | **Erzeugt** von `tools/convert-lod2.js`: Gebäudeflächen als `window.COBURG_LOD2` (≈ 5,9 MB) |
| `data/facades.js` | **Erzeugt** von `tools/convert-facades.js` (seit v3.8.0): je LoD2-Haus Denkmal, Baustoff und Geschosse aus OSM als `window.COBURG_FACADES` (23 KB; fehlt sie, gibt es keine Denkmal-Fassaden) |
| `data/busstops.js` | **Erzeugt** von `tools/convert-bus-stops.js` (seit v3.20.0): `window.COBURG_BUSSTOPS` = { names, stops: [x·10, z·10, Name, Merkmale (1 Häuschen, 2 Bank, 4 Busbahnhof)], lines: [{ r, n, s: Halt-Indizes }] }; 87 KB, optional |
| `data/roadnodes.js` | **Erzeugt** von `tools/convert-road-nodes.js` (seit v3.13.0): Straßenknoten aus OSM als `window.COBURG_ROADNODES` ([x·10, z·10, Art]: 0 Zebrastreifen, 1 Fußgängerfurt, 2 Ampel, 3 Stopp, 4 Vorfahrt achten, 5 Mini-Kreisel; 35 KB, optional) |
| `data/shops.js` | **Erzeugt** von `tools/convert-shops.js` aus `recherche/pois-coburg.json`: Läden und Lokale als `window.COBURG_SHOPS` ([Name, Art, x, z, geprüft]) |
| `data/raw/` | Rohdaten: `coburg.osm.json`, `relations.osm.json`, `elevation.json` |
| `data/raw/lod2/` | LoD2-Rohdaten: 9 CityGML-Kacheln `{ost}_{nord}.gml` (UTM 32N, ≈ 430 MB, werden vom Spiel nicht geladen) |
| `tools/config.js` | Kartenausschnitt und Nullpunkt |
| `tools/region-config.js`, `tools/region-tiles.js` | Umland: Landkreis-Relationen, Ausschnitt, Kachelgröße, Puffer; gemeinsame Kachel-Einteilung |
| `tools/fetch-region-osm.js` | OSM fürs Umland in 30 Teilstücken (zu große werden geviertelt; `REVERSE=1` lädt von hinten, für einen zweiten Lauf parallel) |
| `tools/fetch-region-elevation.js` | Terrarium-PNG-Kacheln (eigener PNG-Leser ohne Bibliothek) → `data/raw/region/elevation.json` |
| `tools/fetch-region-ortho.js` | Luftbilder je Kachel nach `data/region/ortho/by…/th….jpg` und `data/region/ortho.js` |
| `tools/convert-region.js` | → `data/region.js` (11 MB): Gelände (Int16, base64), Kachelzustände, Straßennetz, je Kachel Häuser, zugeschnittene Flächen, Bäume, Gewässer, Gleise; Orte. Seit v3.5.0 mit Bautyp je Haus (Flags Bit 2–5, Fachwerk Bit 6), schreibt `data/raw/region/arch-report.json` und `roof-jobs.json` |
| `tools/classify-buildings.js` | Bautyp-Erkennung (seit v3.5.0): historischer Kern (Dorf/Hof bzw. Kleinstadt), Siedlung 1950er–70er, Einfamilienhaus 1970er–90er, Neubau ab 2000, Mehrfamilienhaus, Gewerbe, Industrie, Landwirtschaft alt/modern, Nebengebäude, Sonderbau. Merkmale: Denkmal (`heritage`, `ref:BLfD`), Baujahr, Dachform, Geschosse, Baustoff, Flächennutzung, Abstand zu Kirche/Ortsmittelpunkt (relativ zur Ortsgröße), zusammenhängende Siedlung, Gleichförmigkeit der Nachbarhäuser (Größe, Ausrichtung zur Straße, Abstand zur Straße), Lage direkt an der Gasse, Hofstellen, Sackgassen und Spielstraßen, Grundriss (schmal = Siedlungshaus, Würfel = Neubau, Winkel = 70er–90er), Dachfarbe aus dem Luftbild; Glättung je Straßenzug. Fachwerk nur bei historischem Bautyp mit Beleg (Baustoff `timber_framing`, Denkmal) bzw. starken historischen Merkmalen |
| `tools/roof-colors.ps1` | Dachfarbe je Haus aus den Luftbildern (PowerShell/.NET, weil Node keinen JPEG-Leser hat) → `data/raw/region/roof-colors.json`; optional, ohne Datei arbeitet die Erkennung ohne Dachfarbe |
| `tools/convert-facades.js` | Fassaden-Merkmale der Innenstadt (seit v3.8.0): LoD2-Haus → OSM-Gebäude unter seinem Mittelpunkt (`heritage`/`historic`, `building:material`, `building:levels`) → `data/facades.js`; nach `convert-lod2.js` ausführen |
| `tools/arch-stats.js` | Verteilung der Bautypen je Gemeinde und Prüfungen (Denkmäler, Fachwerk nur historisch) aus `arch-report.json`; `--md datei` schreibt sie als Tabelle (`recherche/bautypen-statistik.md`) |
| `tools/ortho-ktx2.mjs` | Luftbilder des Umlands (Einzelbilder und HD-Kacheln) zusätzlich als KTX2 (Basis Universal ETC1S, Mipmaps, Y gespiegelt) neben die JPGs, Liste in `data/region/ortho-ktx2.js`; braucht ffmpeg und `npm i --no-save ktx2-encoder@0.6.0`; nur fehlende bzw. ältere Dateien (`--alle` für alle). Mischkacheln Bayern/Thüringen bleiben JPG |
| `tools/fetch-bus-stops.js`, `tools/convert-bus-stops.js` | Haltestellen (bus_stop, Bussteige, Haltepositionen, Busbahnhöfe) und Linien-Relationen `route=bus` per Overpass nach `data/raw/region/bus-stops.json`; Umwandlung fasst Punkte einer Haltestelle zusammen (gleicher Name, < 18 m) → `data/busstops.js` (seit v3.20.0) |
| `tools/fetch-road-nodes.js`, `tools/convert-road-nodes.js` | Straßenknoten fürs ganze Gebiet per Overpass nach `data/raw/region/road-nodes.json`, umgewandelt nach `data/roadnodes.js` (seit v3.13.0) |
| `tools/data-hash.js` | Schutz der Karte (seit v3.18.0): SHA-256 aller Dateien in `data/` (ohne `raw/`) gegen `bench/data-hash.json`; `--save` legt den Vergleich an. Neue Dateien erlaubt, geänderte oder fehlende melden Fehler |
| `tools/utm.js` | Umrechnung UTM 32N (EPSG:25832) ↔ Länge/Breite (Krüger-Reihen, millimetergenau) |
| `tools/fetch-osm.js` | Lädt die OSM-Daten über die Overpass-API (mit Ausweichservern) |
| `tools/fetch-elevation.js` | Lädt das Höhenraster aus dem EU-DEM (≈ 38 Anfragen, 1 pro Sekunde); seit v3.32.0 nur noch für das Raster selbst nötig, die Werte kommen aus `convert-dgm.js` |
| `tools/fetch-dgm.js` | Lädt das Geländemodell der Bayerischen Vermessungsverwaltung (seit v3.32.0): DGM1 (GeoTIFF, 1 m) für den Kartenausschnitt nach `data/raw/dgm1/`, DGM5 (XYZ im ZIP, 5 m) für Stadt und Landkreis Coburg nach `data/raw/dgm5/`; Metalinks je Kreis (09463, 09473), SHA-256-Prüfung |
| `tools/dgm.js` | Leser ohne Fremdpakete: GeoTIFF (Float32, Streifen, LZW/Deflate), ZIP mit XYZ; `open().mean(E, N, r)` mittelt die feinste vorhandene Quelle |
| `tools/convert-dgm.js` | `elevation` (50-m-Raster der Innenstadt, sichert das EU-DEM als `elevation-eudem.json`), `fine` (Feinraster `data/terrain-fine.js`, nach `convert.js`), `region` (Umland, sichert Terrarium als `elevation-terrarium.json`) |
| `tools/fetch-ortho.js` | Lädt die Luftbildkacheln nach `data/ortho/` (Kachelgrenzen liegen auf Linien des Geländegitters) und schreibt `data/ortho/tiles.js` |
| `data/ortho/` | Luftbildkacheln `r{zeile}_c{spalte}.jpg` und `tiles.js` (Lage der Kacheln) |
| `tools/fetch-lod2.js` | Lädt die LoD2-Kacheln für den Ausschnitt von `download1/2.bayernwolke.de` und prüft sie mit den SHA-256-Summen aus der Metalink-Datei `geodaten.bayern.de/odd/a/lod2/citygml/meta/metalink/09.meta4` |
| `tools/convert-trees.js` | `data/raw/baeume/125004_baeume.gpkg` und OSM-Rohdaten → `data/baeume.js` (Innenstadt, Abdeckung) und `data/baeume/*.bin` (4 Byte je Baum); ≈ 20 s, Node ab 22.5 |
| `tools/convert-lod2.js` | CityGML → `data/lod2.js`: Wand-, Dach- und Bodenflächen, UTM → Länge/Breite → Spielmeter (`projX`/`projZ` wie in `convert.js`), Höhen relativ zu `terrain.base`, Wände nach außen und Dächer nach oben gedreht, Namen und Typen aus OSM |
| `tools/convert.js` | Rohdaten → `data/coburg.js` (Projektion in Meter, Gebäudehöhen, Straßenbreiten, Multipolygone, Straßennetz, Gelände) |
| `server.js`, `start.bat`, `start-lan.bat` | Webserver ohne Abhängigkeiten auf Port 8175 (`--lan` Heimnetz, `--public` Hosting), hängt den Mehrspieler-Server an; `/api/rooms` (Lobby-Liste), `/api/health` |
| `mp/protocol.js` | Gemeinsame Werte für Server und Spiel (Node `require` und Browser `<script>`): Protokollversion, Takt (20 Hz), Interpolation 110 ms, Sichtbereich 1,6 km, Tempo-Grenzen je Autotyp, Sitze, Farben |
| `mp/ws.js` | WebSocket nach RFC 6455 ohne Fremdpaket: Handshake, maskierte Rahmen, Fragmente, Ping/Pong, Größenlimit 8 KB, `setNoDelay` |
| `mp/core.js` | **Kern** (seit v3.1.0 aus `game-server.js` herausgelöst, läuft in Node und im Browser): siehe nächste Zeile; `createCore(MP, { rooms, single })`, Transport von außen (`accept`, `message`, `closed`, `tick`) |
| `mp/game-server.js` | Node-Anbindung des Kerns (WebSocket, Verbindungen je IP, `/api/rooms`, `/api/health`). Kern: Lobbys (zwei feste: „Coburg Altstadt“ `COBURG`, „Landkreis-Tour“ `LANDKR`; eigene öffentlich/privat mit 5-stelligem Code, leer nach 2 min gelöscht), Spieler, Netz-Autos (`vid`, Besitzer, Fahrer, Mitfahrer, abgeschlossen), Uhr und Wetter je Lobby, Momentaufnahmen 20 Hz nur im Umkreis und nur Geändertes (jede Sekunde alles), grobe Orte aller für die Karte. **Schutz:** Bewegungsprüfung mit Weg-Guthaben (Lauf 12 m/s, Auto Höchsttempo × 1,3 + 6), Teleport nur über `tp` alle 2 s, Unplausibles wird verworfen und zurückgesetzt (`fix`), ab 8 Verstößen Rauswurf; Server entscheidet Einsteigen (Abstand, freier Sitz, Besitz), Explosion nur durch den Besitzer; Nachrichten-Rate (60/s), Größe, Namen/Chat bereinigt, Verbindungen je IP, Gegendruck bei langsamen Spielern |
| `js/net.js` | `NetClient`: Verbindung, Wiederverbinden (5 Versuche), Uhrabgleich per Ping, Zustand senden (20 Hz, in Ruhe 2 Hz), andere Spieler (`Player`-Figuren, Namensschild-Sprite) und Autos (`Vehicle` mit `remote`) zwischen zwei Aufnahmen gleitend darstellen (≤ 250 ms vorausrechnen), Einsteigen/Mitfahren/Besitzwechsel, Chat, Spielerliste; `NetLobby`: Lobby-Fenster |
| `js/net-p2p.js` | Peer-to-Peer (seit v3.1.0): `P2PSocket` verhält sich wie ein WebSocket; Lobby = feste Peer-Kennung `gtcoburg-v1-CODE`, erst verbinden, sonst Gastgeber werden (gleichzeitige Versuche klärt die Kennungs-Vergabe), Lobby-Liste durch Abfrage der festen Lobbys, Gegendruck über `bufferedAmount`, Kennung beim Schließen des Tabs freigeben |
| `js/mp-host-worker.js` | Gastgeber: Kern in einem Worker-Thread (taktet auch bei verdecktem Tab mit 20 Hz) |
| `js/mp-config.js` | Adresse eines entfernten Mehrspieler-Servers (leer = gleicher Server) |
| `tools/mp-test.js`, `tools/mp-bot.js`, `tools/mp-load.js` | Protokolltest (27 Prüfungen), Test-Mitspieler (läuft/fährt im Kreis, `--drive`), Lasttest mit N Bots |

**Koordinaten:** Meter, x = Osten, z = Süden, Höhe relativ zum Marktplatz.

**Daten neu laden / anderen Ausschnitt nehmen:** In `tools/config.js` den Ausschnitt (`BBOX`) und den Nullpunkt
(`ORIGIN`) ändern, dann:

```
node tools/fetch-osm.js
node tools/fetch-elevation.js
node tools/fetch-dgm.js            # Geländemodell (seit v3.32.0), lädt nur Fehlendes
node tools/convert-dgm.js elevation
node tools/convert.js
node tools/convert-dgm.js fine     # nach jedem convert.js
node tools/convert-dgm.js region   # nach fetch-region-elevation.js, vor convert-region.js
node tools/fetch-ortho.js     # bei geändertem Ausschnitt vorher den Ordner data/ortho leeren
node tools/fetch-lod2.js      # lädt nur fehlende oder geänderte Kacheln
node tools/convert-lod2.js    # nach jedem convert.js neu ausführen (Geländebezug und OSM-Namen)
node tools/convert-shops.js   # nach Änderungen an recherche/pois-coburg.json
node tools/convert-facades.js # nach convert-lod2.js (Denkmal, Baustoff, Geschosse je LoD2-Haus)
# Umland (Landkreis), nach convert.js:
node tools/fetch-region-osm.js        # Overpass, oft überlastet: dauert 1–2 Stunden
node tools/fetch-region-elevation.js
node tools/fetch-region-ortho.js      # ≈ 15 Minuten, 60 MB
node tools/fetch-region-ortho-hd.js   # scharfe Ortskacheln, nach convert-region.js
node tools/ortho-ktx2.mjs             # Luftbilder zusätzlich als KTX2 (≈ 10 min; ffmpeg + npm i --no-save ktx2-encoder@0.6.0)
node tools/fetch-region-shops.js      # Läden und Lokale, vor convert-region.js
node tools/fetch-road-nodes.js        # Zebrastreifen, Ampeln, Stopp-/Vorfahrtschilder (Overpass)
node tools/convert-road-nodes.js      # → data/roadnodes.js
node tools/fetch-bus-stops.js         # Bushaltestellen und Buslinien (Overpass, oft überlastet: wiederholt bis zu 20-mal)
node tools/convert-bus-stops.js       # → data/busstops.js
node tools/convert-region.js
powershell -ExecutionPolicy Bypass -File tools/roof-colors.ps1   # Dachfarben (3 s), danach convert-region.js noch einmal
node tools/convert-region.js
node tools/arch-stats.js --md recherche/bautypen-statistik.md    # Bautypen je Gemeinde
node tools/fetch-region-rural.js      # Feldwege, Hecken, Baumreihen (Overpass, oft überlastet; REVERSE=1 parallel)
node tools/convert-region-rural.js    # → data/region-rural.js (geht auch mit einem Teil der Stücke)
```

**Luftbilder in der Welt (`js/world.js`):** Jede Kachel ist ein eigenes Geländestück mit eigener Textur. Die Normalen
kommen aus dem ganzen Gitter, deshalb sieht man keine Kanten. Dächer werden von oben mit demselben Foto belegt
(Planarprojektion). Ein feines Rauschen im Shader (`addDetail`) bringt aus der Nähe Körnung ins Bild. `ORTHO_TINT`
gleicht die Helligkeit an die Szenenbeleuchtung an. Mit Luftbild werden nur Fahrbahnen als Geometrie gebaut, denn
Gehwege, Pfade und Plätze zeigt das Foto schon echt (`PHOTO_HIDE`).

**3D-Gebäude (LoD2) in der Welt (`js/world.js`, `buildLod2`):** Jedes Haus besteht aus seinen echten Wand- und
Dachflächen (Vielecke, konvexe als Fächer, sonst mit `THREE.ShapeUtils` zerlegt). Dächer bekommen das Luftbild
(`roofTri` mit `orthoUV`), Wände die Fenstertextur, kleine Nebengebäude graue Wände ohne Fenster. Das EU-DEM liegt im
Mittel 4 m (bis über 10 m) über der echten Bodenhöhe, weil es Dächer und Bäume enthält. Deshalb wird jedes Haus mit
seiner echten Höhe auf das tiefste Spielgelände unter dem Grundriss gestellt (an steilen Hängen so, dass mindestens 30 %
über den höchsten Geländepunkt ragen); die Wände reichen 2 m in den Boden. Die Grundrisse liefern die Kollisionskanten
(`edges`/`edgeGrid`) und `polyGrid`/`insideBuilding` mit der echten Firsthöhe als `top`. OSM-Häuser werden nur gebaut,
wenn weniger als 40 % ihres Grundrisses von LoD2 abgedeckt sind (`coveredByLod2`). Fehlt `data/lod2.js` oder passt
sie nicht zum Gelände (`meta.base`), baut das Spiel alle Häuser wie bisher aus OSM.

**Testen in der Konsole:** `game.travel(x, z, 'Name')`, `game.toggleNight()`, `game.enterCar(game.parked[0])`,
`game.debugCam = { pos: [x, y, z], look: [x, y, z] }` (freie Kamera, `null` schaltet sie wieder ab).
Seit v1.0.0 außerdem: `game.police.crime(0, 'Test', 3)` (3 Sterne), `game.races.list` / `game.races.start(r, game.car)`,
`game.addMoney(1000)`, `game.explode(auto)`, `game.busted()`, `game.wasted('Grund')` und
`game.property` (z. B. `game.property.enter(game.property.homes[0], true)`, `.exit()`, `.openGarage()`, `.openShop(game.property.shops[0])`) und
`game.atmo.clock = 19.5` (Uhrzeit), `game.atmo.setWeather('rain', true)`, `game.post.cycle()`, `game.post.debugAO = true`,
`game.world.region.debugArch = true` (Umland-Häuser nach Bautyp einfärben: rot historisch, dunkelrot Fachwerk, gelb 1950er–70er,
grün 1970er–90er, blau Neubau, violett Mehrfamilienhaus, türkis Gewerbe), `game.world.region.archAt(x, z)`,
`game.world.walkAt(x, z)` (Gehsteig-Höhe oder null), seit v3.7.0 die Hallen-Art `game.world.region.insideBuilding(x, z, 0).hk` (0 Stahl, 1 Gewerbe, 2 Markt, 3 Agrar), je Kachel `t.fuelSites` und `t.silos`, `SiteKit.townEntries(region, kachel)`, `game.world.region.liveliness(x, z)` (Belebtheit 0…1), `game.peds.cap` und
`game.simulate(sekunden, dt, zeichnen)`, das die Spielschleife ohne Bildschirm rechnet (zum Testen, wenn das
Browserfenster verdeckt ist; mit `zeichnen = false` sehr schnell). Tasten lassen sich über `game.keys.KeyW = true` usw. setzen.

**Umland (`js/region.js`):** Das Geländegitter der Innenstadt wird nach außen fortgesetzt; Kachel (i, j) sind die Zellen
20i…20i+20. Gelände, Straßen und Häuser einer Kachel werden gebaut, wenn der Spieler näher als 2 km ist (die Kachel
unter ihm sofort, sonst höchstens eine pro Bild), Bäume unter 1,1 km; ab 2,8 km wird abgebaut. Im Kern rechnet weiter
`world.js` (Innenstadt-Straßen werden am Kernrand abgeschnitten, außen zeichnet das Umland), sonst fragt `World` die
geladenen Kacheln ab. Das Straßennetz des ganzen Landkreises ersetzt das der Innenstadt; Verkehr, Polizei und
`randomPoint` suchen deshalb über Raster in Spielernähe, und Dijkstra hat eine Kostengrenze (`costsFrom(loc, maxCost)`).
Gemessen: in Neustadt 56 Kacheln geladen, ≈ 0,9 Mio. Dreiecke, ≈ 10 ms pro Bild (Spiellogik und Zeichnen).
Seit v2.1.0 hat jede Kachel zwei Höhenraster: `hg0` (Gelände) und `hg` (mit ausgehobenen Gewässern; dafür werden die
Gewässer der acht Nachbarkacheln mitgelesen, damit die Ränder passen). Häuser stehen auf `heightAt0`, Fahrzeuge und
Figuren auf `groundAt` (Brückenfahrbahn, wenn sie schon oben sind). Ortsleben (`buildLife`/`dropLife`) nutzt
`CityProps.signsFor` (Ladenschilder, aus `shopSigns` herausgelöst), `Property.placeVenue`/`removeVenue` und
`Pedestrians.setExtra` (Gehwege der belebten Ortskacheln zusätzlich zum Netz der Innenstadt).

## 6. Stand

- ✅ v3.36.0 (01.01.2027, Branch `claude/police-pursuit-more-cars-9c677g`): **Marktplatz in hoher Qualität** (7.14): Denkmal als Figur,
  Fotopflaster mit Pfützen und Spiegelung, Stadthaus-Fassade, Marktstände mit Ware, räumlicher Dunst. Nur Stufe „voll“.
- ✅ v3.35.0 (30.12.2026, Branch `reality/phase1`): **Navigation, reagierender Verkehr, Nebenjobs** (7.13). Mit dieser Version gehen
  auch die Arbeiten aus 7.7 bis 7.12 auf `main`: Straßen und Tutorial, realistische Gebäude, Menschen, Weltobjekte, Bäume, Böden.
- ✅ v3.34.0 (01.12.2026, Branch `fix/strassen-gelaende-tutorial`): **Straßen ohne durchstoßenden Boden, Tutorial.**
  - **Boden in der Straße behoben** (seit dem DGM1-Gelände in v3.32.0): Die Fahrbahnbänder tasten das Gelände nur alle
    4 m an ihren Kanten ab, das DGM1-Gelände hat dazwischen Kuppen. Gemessen stießen 1 % der Fahrbahnfläche der
    Innenstadt bis 0,83 m durch. Neu: `World.sinkTerrainUnderRoads()` (vor `buildTerrainMesh`) tastet jedes Band
    (dieselben Kanten wie `roadRibbon`, jetzt gemeinsam in `ribbonEdges`) im 1,2-m-Raster und an allen Gitterpunkten
    ab und senkt die Gitterpunkte darunter so weit, dass das Gelände mindestens 80 % der Fahrbahnhöhe (`style.y`) unter
    der Fahrbahn liegt. Gesenkt wird nur das gezeichnete Gelände `hgrid`; die Fahrbahn bleibt auf `hgrid0`.
    13.205 Gitterpunkte gesenkt (meist unter 10 cm, 57 über 60 cm, höchstens 1,06 m an der Adamistraße). Danach:
    19 von 3,4 Mio. Messpunkten über der Fahrbahn, alle unter 5 cm. Das Umland (`js/region.js`) war nicht betroffen.
  - **Tutorial** (`js/tutorial.js`): beginnt bei „Neues Spiel“ nach der Eröffnungsszene von Mission 1. Acht Schritte zu
    Fuß (umschauen, laufen, rennen, springen, Ziel und Route, Stadtplan, Tagebuch, Pause/F1), dann bei Gelegenheit
    Einsteigen, Fahren, Handbremse, Kamera, Aussteigen und Polizei. Fortschrittsbalken, grüner Haken, zum Schluss
    „Tutorial abgeschlossen“. Überspringen mit `Entf` oder ✕; Einstellungen → Allgemein → „Tutorial bei neuem Spiel“.
    Geprüft im Spiel: alle 14 Schritte, Fortsetzen nach Neuladen, Überspringen, keine Überlappung mit Ortsanzeige,
    Tastenhinweis und Minikarte (1280 × 760).
- ✅ v3.33.0 (29.11.2026, Branch `gelaende/dgm1-altstadtfassaden`): **Unregelmäßige Altstadtfassaden.** Die
  Häuser der Altstadt (`ALTSTADT_BOX`) sehen nicht mehr wie aus einem Raster aus.
  - **Fassadenshader** (`facadeShader`, Zweig „Stadt“, nur in der Altstadt und nur mit Wandprofil):
    - Das Erdgeschoss ist je Haus 10–32 % höher als die Obergeschosse (3,0–4,6 m).
    - Die Obergeschosse werden nach oben bis zu 8 % je Geschoss niedriger und bleiben bis zur Traufe eingepasst.
    - Die Fenster sind je Haus 14 % schmaler bis 16 % breiter und je Achse bis ±7,5 % der Achsbreite versetzt; im
      obersten Geschoss sind sie kleiner.
    - Über dem Erdgeschoss sind etwa 9 % der Achsen blind, dazu vereinzelt zugemauerte Fenster (4 %).
    - Gewände, Bögen, Fachwerk und Geschossgesimse folgen den neuen Geschosshöhen. Die Prüfung „Fenster passt ganz
      in die Wand“ rechnet mit Versatz und Größe.
  - **Neue Bauteile** an 1.493 Häusern der Altstadt und 150 m Rand (`OldTownKit` in `js/landmarks.js`, ≈ 153.000
    Dreiecke in einem Mesh):
    - Dachrinnen an jeder freien Traufe, ein Fallrohr mit Bogen und Schelle an einer Hausecke.
    - Kamine knapp unter dem First, an 72 % der Häuser, an langen Dächern teils zwei; aus Ziegel oder verputzt, mit
      Abdeckplatte.
    - Satellitenschüsseln an 13 % der Südseiten.
    - An Brandwänden zu Nachbarhäusern kommt nichts dazu.
  - **Offen:**
    - ~~Der WebGPU-Zwilling hat die Unregelmäßigkeit noch nicht~~ – seit 05.12.2026 nachgezogen (7.8).
    - Blumenkästen fehlen. Die Fensterlagen entstehen im Shader, dazu passende Bauteile müssten dieselbe Rechnung in
      JavaScript nachbilden.
    - Erker, Regenrinnen an Giebelseiten und Antennen sind ebenfalls noch nicht da.
- ✅ v3.32.0 (29.11.2026, Branch `gelaende/dgm1-altstadtfassaden`): **Echtes Geländemodell.** Das Gelände kommt jetzt
  aus dem amtlichen Digitalen Geländemodell der Bayerischen Vermessungsverwaltung (CC BY 4.0) statt aus dem EU-DEM.
  - **Daten:** DGM1 (1-m-Raster) für den Kartenausschnitt (20 Kacheln, 66 MB) und DGM5 (5-m-Raster) für Stadt und
    Landkreis Coburg (751 Kacheln, 130 MB). Geladen von `tools/fetch-dgm.js`, Prüfung per SHA-256, alles in
    `data/raw/`.
  - **Gitter unverändert:** Das 50-m-Raster der Innenstadt und das Umlandraster bleiben gleich. Es werden nur die
    Werte ersetzt (Mittel über ±25 m), deshalb gelten Luftbilder und Umland-Kacheln weiter.
  - **Feinraster:** `data/terrain-fine.js` liefert das DGM1 direkt im Feinraster des Spiels (289 × 205, ≈ 12,4 m,
    155 KB). Es ersetzt dort das Hochrechnen (Catmull-Rom ×4). Zum Rand der Innenstadt (60–320 m) blendet es weich
    auf die hochgerechneten Werte zurück, sodass die Naht zum Umland stimmt (größter Sprung quer zur Naht über 2 m:
    0,42 m).
  - **Fehler des EU-DEM:** im Mittel 5,0 m, höchstens 32,6 m. Der Marktplatz liegt 8,7 m tiefer als bisher
    angenommen (Bezug `base` 297,4 statt 306,1 m ü. NN).
  - **Umland:** 48 % der Punkte kommen jetzt aus dem DGM. In Thüringen und den Nachbarkreisen bleibt Terrarium,
    um den Versatz zum DGM verschoben, der über 1,5 km ausläuft (keine Kante an der Landkreisgrenze).
  - **Häuser auf echter Bodenhöhe:** Geländemodell und LoD2 haben jetzt denselben Höhenbezug (DHHN2016).
    11.434 der 11.467 LoD2-Häuser (99,7 %) stehen auf ihrer amtlichen Bodenhöhe `b.g` statt auf der Schätzformel.
    Abstand zum gemittelten Gelände: im Mittel −0,36 m, 90 % zwischen −1,9 und +0,4 m. Die übrigen behalten die
    alte Regel.
  - **Unverändert geblieben:** Die Umwandler `convert.js`, `convert-region.js` und `convert-lod2.js` erzeugen mit den
    alten Höhen bitgenau die alten Dateien. Es haben sich also nur die Höhen geändert.
    - Die Lücken im Wasser an Itz und Lauterbach sind auf main genauso vorhanden, im Vergleich mit einem zweiten
      Server geprüft.
    - Niedrige Brücken: 24 statt 23.
  - **Quellenangabe:** angepasst unten rechts im Spiel, im Menü unter „Mitwirkende“ und im Abspann.
    `bench/data-hash.json` ist neu gespeichert.
  - **Hinweis:** Der Prüfwert der Bench-Höhenprobe (`js/bench.js`) ändert sich gewollt. Bei der nächsten Grafikphase
    neu als Ausgangswert nehmen.

- ✅ v3.31.0 (29.11.2026, Branch `claude/police-pursuit-more-cars-9c677g`): **Wahrzeichen von Hand.** Ehrenburg,
  Morizkirche, Landestheater, Rathaus und Veste sehen nicht mehr wie Wohnhäuser aus. Form und Höhe kommen weiter aus
  LoD2, dazu kommen Bauteile aus `js/landmarks.js`. Die Aufrufe stehen in `props.landmarks()`, das Skript wird in
  `boot.js` vor `props` geladen.
  - **Stein statt Putz:** Die LoD2-Wände der Wahrzeichen (`LANDMARK_LOD2`, `LANDMARK_AREAS` mit `stone`) liegen in
    eigenen Töpfen mit Steintextur: Quader (Ehrenburg, Morizkirche), Bruchstein (Veste), Putz mit feinen Fugen
    (Theater, Rathaus). Die UV ist in Metern. Es gibt keine Wohnhaus-Fenstertextur und keine Schaufenster mehr.
    Dachfarben sind fest gesetzt statt Luftbild. Die Hex-Werte sind dunkler und weniger gesättigt als in
    `recherche/referenz-coburg.md`, weil Sonne und Farbnachbearbeitung glatte Flächen stark aufhellen.
  - **Überall:** Fenster in der Bauart des Hauses (Spitzbogen, Rundbogen, rechteckig, Maßwerk) mit Gewände und
    Sohlbank. Dazu Gesimsbänder, gequaderter Sockel und Zinnen auf waagrechten Traufen. An Wänden zu Nachbarhäusern
    gibt es keine Fenster, am Hang wird das Erdgeschoss angehoben.
  - **Ehrenburg:** Mittelrisalit zur Schlossplatzseite. Er ragt über die Traufe, hat Zinnen, zwei Fialen, ein großes
    Spitzbogenportal und Fenster mit Überstab. Jede vierte Fensterachse ist eine Lisene, damit das Raster nicht zu
    gleichmäßig wirkt. Aufgesetzte Turmwände bekommen eigene Fenster. Der höchste Turm trägt einen schiefergrauen
    Spitzhelm mit goldener Spitze.
  - **Landestheater:** Dreiecksgiebel mit Gebälk, Wappenkreis und Pilastern auf der Haupttraufe, dazu eine Freitreppe
    mit 3 Stufen und drei Masten mit blau-gelben Bannern. Die Rundbogen im gequaderten Erdgeschoss liegen jetzt vor
    den Sockelplatten.
  - **Morizkirche:** dunkler Sandstein, rotbraunes Dach und Maßwerk (Mittelpfosten, Kreis, zwei kleine Spitzbögen).
    Strebepfeiler gibt es nur am Kirchenschiff. Am Turm sitzen gepaarte Schallöffnungen und schmale Lichtschlitze.
    Auf dem Helm steht eine achteckige Laterne mit Haube, Spitze und Kugel.
  - **Veste:** Kreis auf 180 m erweitert, sodass die Ostbauten nicht mehr als Wohnhäuser gezeichnet werden; der
    nächste fremde Bau liegt bei 204 m. Ringmauern (schmal und niedrig) haben keine Fenster. Außen bekommen sie
    Schießscharten, innen einen hölzernen Wehrgang mit Pultdach. Hohes Haus, Fürstenbau, Gästehaus, Burgschänke und
    Herzogin-Bau haben ein Fachwerk-Obergeschoss. Insgesamt gibt es weniger Fenster.
  - **Offene Tore in der Veste:** Wo ein Weg (Straße, Fußweg, Pfad) quer über den Grundriss führt und der Durchgang
    höchstens 12 m lang ist, entsteht ein begehbarer Torweg. Die Tore werden vorab über alle Veste-Teile zusammen
    geplant (`LandmarkKit.planAreaGates`), denn ein Torweg kann durch zwei aneinandergebaute Teile führen.
    - Die Wandfacetten werden scheibenweise mit Rundbogen ausgeschnitten (`facetCuts`, `sliceWall`). Die
      LoD2-Mauern sind in viele kurze Facetten zerlegt.
    - Die Kollisionskanten im Torweg werden aufgeschnitten und bekommen Seitenwände (`world.openGate`).
    - `insideBuilding` zählt den Torweg nicht als „im Haus“ (`world.inGate`). Kamera, Waffen und das Platzieren der
      Figur verhalten sich dort also wie draußen.
    - Innen gibt es Seitenwände und ein Tonnengewölbe aus Stein (`tunnel`). Auf langen Facetten kommt ein Gewände
      dazu, auf kurzen nicht. Sockel, Fenster und Schießscharten bleiben aus der Öffnung heraus.
    - Gefunden wurden 4 Tore in den Ringmauern um den Carl-Eduard-Bau, alle an Fußwegen. Getestet mit einem
      Kollisionskreis quer durch jedes Tor: zu Fuß (Radius 0,4 m) frei, mit Radius 1,0 m bei 3 von 4 frei.
    - Die Straße zur Haupteinfahrt (x 1212, z −563) endet in OSM kurz hinter dem Torhaus vor einem 35 m hohen Bau.
      Dort entsteht absichtlich kein Tor, weil der Weg sonst in einem Gebäude enden würde.
  - **Rathaus:** cremeweiß mit hellblauen Wandfeldern zwischen den Fenstern und blassgelben Rahmen. Im Erdgeschoss
    gibt es Bogenportale, im Mittelgiebel eine Uhr, an der Westecke einen runden ockerfarbenen Eckerker mit
    Schieferhelm. Die grüne Turmhaube bleibt.
  - Geprüft mit Prüfbildern (`?bench&story=0`, `bench/shots/wahrzeichen-neu/`). Die Konsole meldet „Wahrzeichen: 40
    LoD2-Teile mit 2648 Bauteilen“, ohne Fehler.
  - **Offen:** Der Rathaus-Erker steht nah an der Nachbarfassade. Das Dach der Ehrenburg wirkt im Gegenlicht leicht
    bläulich. Zinnen auf den Ringmauerkronen fehlen, dort liegt das LoD2-Pultdach. An kurzen Mauerfacetten hat ein Tor
    kein Gewände. Die Haupteinfahrt der Veste ist nicht befahrbar (siehe oben).
- ✅ v3.30.0 (28.11.2026, Branch `claude/police-pursuit-more-cars-9c677g`): **Schwimmen, Autos fahren durchs Wasser,
  keine hohlen Waldhügel mehr in der Innenstadt.** Straßen, Karten und Höhenmodell sind unverändert.
  - **Wasser ist kein Hindernis mehr:** Uferkanten und das Zurückschieben an Flussläufen sind entfernt (Innenstadt und
    Landkreis; `WaterSet.edges` und `pushFromRivers` gestrichen). Brückengeländer bleiben Hindernis. Die Flussstücke
    (`riverPieces`) halten in der Innenstadt nur noch Stadtmöbel vom Wasser fern.
  - **Wasserspiegel-Abfrage** `world.waterLevelAt(x, z)` (Innenstadt) bzw. `region.waterLevelAt` (geladene Kachel),
    gerechnet wie die gezeichnete Oberfläche (`WaterSet.levelAt`: Gelände ohne Bett − 0,35 m, höchstens Uferhöhe).
  - **Schwimmen** (`js/player.js`, `SWIM`): ab 0,95 m Wassertiefe (`WATER.swimDepth`) trägt das Wasser die Figur.
    Im Stand Wasser treten (aufrecht, Kopf über Wasser), in Bewegung kraulen (Körper waagrecht, um die Hüfte geneigt,
    Arme kreisen, Beine schlagen). Tempo 2,1 m/s, mit Rennen 3,6 m/s, kein Springen. Spritzer an den Händen, großer
    Spritzer beim Sprung ins Wasser (`fx.splash`, Partikel jetzt mit Schwerkraft). Anzeige oben links: „schwimmt“.
    Gilt auch für Polizisten zu Fuß (gleiche Klasse).
  - **Autos im Wasser** (`js/vehicle.js`): fahren über das ausgehobene Bett hindurch, das Wasser bremst je nach Tiefe
    (bei ≈ 1,3 m noch ≈ 25 km/h, im flachen Bach kaum), Gischt an der Front (`waterSpray` in `game.js`).
  - **Hohle Hügel entfernt:** Die Kronendach-Hülle für ferne Wälder (`buildCanopy`, 19 m über den Waldflächen) wurde
    auch über die Wälder der Innenstadt gelegt (Hofgarten, Festungsberg). Dort baut das Umland nie Bäume, die Hülle blieb
    für immer sichtbar: von außen grüne Hügel, innen hohl und durchfahrbar. Jetzt keine Hülle über der Innenstadt (volle
    und ferne Kacheln); außerdem verschwindet die Hülle, sobald eine Kachel Bäume baut, auch wenn dort keine Bäume Platz finden.
- ✅ v3.29.0 (25.11.2026, auf `main`): **Story-Modus Kapitel 7 „Das Ende einer Geschichte“ (Missionen 31–35)** mit den drei Enden, Abspann und freiem Spiel, siehe 8.11. **Die Story ist damit komplett (35/35).**
- ✅ v3.28.0 (25.11.2026, auf `main`): **Story-Modus Kapitel 6 „Alles auf eine Karte“ (Missionen 26–30)**, siehe 8.10. Damit sind 30 von 35 Missionen spielbar.
- ✅ v3.27.0 (25.11.2026, auf `main`): **Supersportwagen** – neuer Fahrzeugtyp `super`, fährt wirklich 250 km/h (0–100 in 1,9 s, 200 in 4,5 s, 250 nach ≈ 10 s, Begrenzer bei 250, bergab schneller). Eigene Schubkennlinie (`engineMax`, `thrustExp`) und weniger Luftwiderstand (`drag`) nur für diesen Typ, alle anderen Autos fahren unverändert. Aussehen: aus dem Sportwagen-Modell abgeleitet (7 % breiter, 4 % länger, über der Gürtellinie flacher) mit Heckflügel in Wagenfarbe und Frontsplitter; ohne Automodelle eine eigene flache Keilform. Im Autohaus für € 24.000, selten im Verkehr (1 % der Autos, klaubar), Verkaufswert bis € 4.800. Getestet: Messfahrt in der Vorschau, Fahrt mit Kollision (kein Durchtunneln), Mehrspieler-Test 27/27.
- ✅ v3.26.0 (25.11.2026, auf `main`): **Story-Modus Kapitel 5 „Die Wahrheit“ (Missionen 21–25)**, siehe 8.9. Damit ist Phase 4 abgeschlossen (Missionen 6–25).
- ✅ v3.25.0 (25.11.2026, `main`, gepusht): **Story-Modus Kapitel 4 „Kein Zurück“ (Missionen 16–20)**, siehe 8.8.
- ✅ v3.24.0 (25.11.2026, `main`, gepusht): **Story-Modus Kapitel 3 „Hinter den Kulissen“ (Missionen 11–15)**, siehe 8.7.
- ✅ v3.23.1 (25.11.2026, `main`): **Fehler behoben: rechte Bildhälfte bzw. rechtes Viertel schwarz** (gemeldet: beim
  Laden eines Spielstands, beim Missionsstart oder aus dem Menü; Minikarte und Tasten blieben sichtbar).
  - **Ursache:** `renderer.setSize(innerWidth, innerHeight)` (in `post.apply` und im `resize`-Handler) schrieb die
    Fenstergröße als feste Pixelbreite in den Stil der Leinwand und überstimmte damit das CSS `width: 100%`. iOS/Safari
    (und manche Android-Browser) melden beim Drehen, beim Ein-/Ausblenden der Adressleiste oder nach dem Ladebildschirm
    oft noch die alte bzw. eine Zwischen-Größe. Dann blieb die Leinwand zu schmal, rechts sah man den schwarzen
    Seitenhintergrund; HUD und Touch-Tasten liegen in eigenen Ebenen mit 100 % Breite und blieben sichtbar.
    Hochformat/Querformat ≈ ½ (Handy) bzw. ≈ ¾ (Tablet) – daher „Hälfte“ oder „Viertel“.
  - **Lösung:** `setSize(…, false)` ohne Inline-Maße (CSS bestimmt die Größe), gemessen wird die Leinwand selbst
    (`clientWidth`/`clientHeight`), neue Funktion `fitCanvas` in `game.js`: bei `resize`, `orientationchange`
    (plus Nachprüfung nach 400 ms), `visualViewport.resize` und in jedem Bild als billiger Vergleich – eine verpasste
    oder zu frühe Größenmeldung korrigiert sich im nächsten Bild selbst. Kameraseitenverhältnis wird mitgeführt.
  - **Getestet:** künstlich hergestellter Fehlerzustand (Leinwand auf halbe Breite festgeschrieben) ist im nächsten Bild
    behoben; Handy hoch (375 × 812) und quer (812 × 375): Leinwand, Zeichenpuffer und Seitenverhältnis stimmen.
    ⚠️ Nicht auf einem echten iPhone/iPad geprüft.

- ✅ v3.23.0 (25.11.2026, `main`, gepusht): **Story-Modus Kapitel 2 „Neue Möglichkeiten“ (Missionen 6–10)**, siehe 8.6.
- ✅ v3.22.1 (25.11.2026): **App-Symbol für den Home-Bildschirm.** Wer die Seite zum Home-Bildschirm hinzufügt
  (iPhone: Teilen → „Zum Home-Bildschirm“, Android: „App installieren“), bekommt das GTA-Coburg-Bild (Veste, Hubschrauber,
  Logo) als Symbol und „GTA Coburg“ als Namen.
  - `assets/icons/`: `apple-touch-icon.png` (180 × 180), `icon-192.png`, `icon-512.png`, `favicon-32.png`, aus dem Bild des
    Nutzers (1254 × 1254, die schwarzen abgerundeten Ecken sind weggeschnitten, 80 px je Seite; iOS und Android runden das
    Symbol selbst, ohne Beschnitt würden schwarze Ecken sichtbar).
  - `manifest.webmanifest` (Name, Kurzname, Vollbild, Farbe `#0d1015`, Symbole 192/512), in `index.html` verlinkt zusammen
    mit `apple-touch-icon`, `apple-mobile-web-app-title`, Statusleiste und `theme-color`; `server.js` liefert
    `.webmanifest` als `application/manifest+json`.
  - Getestet: Manifest ist gültiges JSON, alle Dateien kommen mit richtigem Typ vom Server. ⚠️ Nicht auf einem echten
    iPhone/Android getestet. Bereits hinzugefügte Verknüpfungen behalten ihr altes Symbol: entfernen und neu hinzufügen.
  - Nicht gemacht: „maskable“-Symbol für Android (das Logo reicht bis an den Rand und würde im runden Ausschnitt abgeschnitten).

- ✅ v3.22.0 (24.11.2026, `main`, gepusht): **Story-Modus „Zurück in der Heimat“, Phasen 1–3** (Kapitel 1).
  Details, Technik, Tests und offene Aufgaben in Abschnitt 8, Handlung in `STORY.md`.

- ✅ v3.21.0 (24.11.2026, `main`): **Hauptmenü, Ladebildschirm, Online-Modus, Einstellungen.**
  - **Architektur:** Lader (`boot.js`) → Ladebildschirm (`loadscreen.js`) mit echtem Fortschritt → Weltaufbau →
    **Hauptmenü über der echten Spielwelt** (`mainmenu.js`) → beim Start ein zweiter Ladeschritt mit echtem Fortschritt
    (fertige Kacheln und Bäume um den Startpunkt, Grafik vorbereiten, Verkehr und Fußgänger 0,7 s anlaufen lassen) →
    Abblende und Kamerafahrt von oben hinter die Figur. Menü und Spiel sind getrennt: im Menü läuft keine Spiellogik
    (keine Polizei, keine Eingabe, Spielton stumm), nur Verkehr, Busse, Fußgänger, Tauben und Kacheln um die gezeigte
    Stelle (`menuStep` in `game.js`). Die Spielwelt selbst ist unverändert.
  - **Hauptmenü:** Weiterspielen (an der zuletzt gemerkten Stelle, sonst Bahnhof; ohne Spielstand gesperrt), Neues
    Spiel (bisheriger Stand wird vorher als Sicherung abgelegt, Seite lädt neu und startet direkt), Online-Modus, Spiel
    laden, Einstellungen, Credits, Beenden. Hinter dem Menü fährt die Kamera durch Coburg: Veste im Abendlicht,
    Marktplatz mit Prinz-Albert-Denkmal, Schloss Ehrenburg über dem Schlossplatz, Altstadt um St. Moriz am Morgen,
    Bahnhof bei Nacht, Landestheater im Regen, Marktplatz am Abend. Spielmarker (Säulen, Schilder) sind dabei
    ausgeblendet, die Spieluhr und das Spielwetter werden gemerkt und beim Start zurückgesetzt. Kinoformat-Balken,
    Filmkorn, Abblenden, eingeblendeter Ortsname; Knöpfe mit Goldleiste, Pfeil und gestaffeltem Einblenden.
  - **Pausenmenü** (`P`, `Esc` bei freier Maus, Touch-Knopf ❚❚): Fortsetzen, Spiel speichern (6 Plätze), Laden, Online,
    Einstellungen, Hauptmenü (verlässt die Lobby, speichert), Beenden. Online läuft der Netztakt in der Pause weiter.
  - **Online-Modus** auf der bestehenden Technik (eigener WebSocket-Server, sonst Peer-to-Peer): Verbindungsstatus mit
    Leuchte (nicht verbunden, verbindet, verbunden mit Server bzw. P2P, Fehler, online), Antwortzeit, Spieler online,
    Sitzungsliste mit Belegung, Schnell beitreten, Code, eigene/private Lobby, Server-Adresse. Fehler werden erklärt
    (Server antwortet nicht, Zeitüberschreitung/schlafender Free-Server, PeerJS nicht erreichbar, Gastgeber weg, andere
    Spielversion, abgelehnt) und das technische Original steht darunter. Keine vorgetäuschten Funktionen: alles läuft
    über `NetClient.listRooms/connect`.
  - **Einstellungen:** Grafik (Stufe voll/mobil/leicht mit Neuladen, Nachbearbeitung, Bewegungsunschärfe, dynamische
    Auflösung, Systeminfo), Anzeige (Fenster/Vollbild, Renderauflösung 50–100 %, Sichtfeld, Tastenhinweise), Audio (4
    Regler, stumm im Hintergrund), Steuerung (Mausempfindlichkeit, Y umkehren, 19 Tasten änderbar mit Tausch bei
    Doppelbelegung), Allgemein (Kamerafahrt an/aus, Tipps, Ort merken, alles zurücksetzen). Martinshorn und
    Stimmengewirr laufen jetzt über einen eigenen Umgebungs-Regler.
  - **Spielstände:** aktiver Stand bleibt `gta-coburg-v1` (alte Spielstände laufen weiter), dazu `pos` (Ort für
    „Weiterspielen“, alle 20 s draußen ohne Fahndung, nicht im Rennen, nicht im Helikopter). Laden setzt den Stand und
    lädt die Seite neu (`sessionStorage` `gta-coburg-autoplay`), damit Garage, Wohnungen und Waffen sauber aufgebaut
    werden; der Ladebildschirm bleibt dabei stehen und das Spiel startet direkt.
  - **Ladebildschirm:** 7 Standbilder aus dem Spiel (`bench/menu-shots.js` nimmt sie in 1600 × 900 auf), langsame
    Kamerabewegung (4 Varianten), Überblendung, Ortsname, 15 Tipps, Goldbalken mit Prozent nur bei echtem Wert, sonst
    Lauflicht. Fehleranzeige wie bisher mit „Neu laden“/„Leichte Grafik“.
  - **Responsiv:** Handy hochkant und quer (Fenster als Vollbild mit Zurück-Knopf, kompakte Liste), Touch tippt
    Vollbild an, `prefers-reduced-motion` schaltet Bewegungen ab.
  - ✅ **Getestet** (Browser, 1280 × 720, 844 × 390, 375 × 812): Ladebildschirm mit Bildern und echtem Fortschritt;
    Hauptmenü mit allen 7 Szenen (Bilder geprüft); Neues Spiel ohne Spielstand → Ladeschritt → Spiel mit HUD;
    Pausenmenü mit `P`; Einstellungen alle Reiter, Tastentausch (`E`→`X`, danach `F`→`X` tauscht `E` auf `F`),
    Nachbearbeitung setzen; Online gegen den lokalen Server: Verbindung, Sitzungsliste (2 Lobbys), Beitreten aus der
    Pause („Coburg Altstadt“, zurück ins Spiel), falsche Server-Adresse → verständliche Meldung, zurück auf automatisch;
    Pause → Hauptmenü verlässt die Lobby; Weiterspielen setzt die Figur an die gemerkte Stelle; Platz speichern und
    laden mit Neuladen (Geld übernommen, Sicherung angelegt); Beenden hält das Zeichnen an (0 Bilder), Zurück geht;
    Bildzeit im Menü 16,7 ms (Vsync, Stufe Hoch). Keine Skriptfehler in der Konsole.
  - ⚠️ **Grenzen:** „Beenden“ kann einen Browser-Tab nicht schließen (Browser verbieten das; nur als installierte App
    oder per Skript geöffnetes Fenster) – das Spiel speichert, hält die Grafik an und sagt das. Peer-to-Peer wurde nur
    über die vorhandene Technik angebunden, nicht live gegen den öffentlichen PeerJS-Dienst getestet. Laden und Neues
    Spiel laden die Seite neu (bei warmem Browser-Cache wenige Sekunden). Das Menü braucht die Welt: es erscheint erst
    nach dem Weltaufbau. Spielstände nur im Browser (Export/Import für andere Geräte). Schriften kommen von Google Fonts
    (ohne Internet: Ersatzschriften). Gamepad-Steuerung im Menü fehlt noch.

- ✅ v3.20.0 (14.11.2026, Branch `urban/lebendige-stadt`, Commits `c83fd4d`..): **Update „Lebendige Stadt“.** Ziel: der harte
  Übergang zwischen scharfen 3D-Häusern/Straßen und dem unscharfen Luftbild am Boden, ohne das Luftbild zu schärfen.
  - **U1 Stadtboden** (`js/urbanground.js`): jede Gebäudekante bekommt einen Streifen; zeigt sie zur Straße, reicht er
    bis an die Fahrbahn (Gehweg, Vorplatz), sonst ist er schmal. Gebiete nach Regeln: Altstadt (`ALTSTADT_BOX`):
    Platten zur Straße, Kleinpflaster in Höfen, Pflaster neben der Fußgängerzone; städtische Mehrfamilien- und
    Gründerzeithäuser (über 11 m): Platten; Wohnhäuser: Traufkies, Platten nur bei schmalem Vorgarten, Rasen hinter dem
    Kies; Gewerbe/Industrie (OSM-Typ, über 1.600 m²): Verbundpflaster bis 14 m zur Straße, Asphalt-Vorfeld ringsum;
    Schulen in Schulflächen: Pausenhof; Kirchen: Pflaster; Garagen: Zufahrt; Schuppen, Scheunen: nichts. Im Umland nur
    in Städten (OSM `town`/`city`, Coburg 3,6 km, Sonneberg 2,2 km, sonst 1,3 km, und geschlossene Bebauung); Dörfer und
    freie Landschaft bleiben unverändert (geprüft: Fischbach, Feldflur Meeder bitgleich in Aufrufen und Dreiecken). Gras
    wächst nicht auf befestigten Flächen. Innenstadt: 11.444 Häuser in ≈ 1 s beim Laden; Umland in Zeitscheiben (20 Häuser
    je Schritt, höchstens ≈ 2 ms).
  - **U2 Eingangswege**: je Gebäude Tür an der längsten Straßenkante (sonst an der zur nächsten Straße gewandten Kante),
    Podest vor der Tür immer; Weg geradeaus bis zur Fahrbahn nur, wenn er frei ist (kein Haus, keine Fahrbahn quer).
    Innenstadt: 6.815 Eingänge, 2.787 mit Weg. Umland-Wohnhäuser behalten Gartentor und Zufahrt aus `villageSteps`.
  - **U3 Besondere Orte**: Parkplätze (OSM) in Städten und in der Innenstadt mit Asphaltfläche, Stellplatz-Linien
    (gleiche Felder wie die geparkten Autos, an Ecken ohne Kreuzungen, Abschlusslinie zur Fahrgasse) und Zufahrt zur
    nächsten Straße (0,8–18 m, 5 m breit); geparkte Autos verteilen sich gleichmäßig auf alle Flächen einer Kachel
    (vorher füllten die ersten Flächen die Höchstzahl), Innenstadt bis 110 je Kachel. Tankstellen: Asphalt-Vorfeld 8 m.
    Supermärkte und Gewerbe über die Gewerbe-Regel (Vorplatz zur Straße). Plätze und Fußgängerzone: bisheriges Pflaster.
  - **U4 Bushaltestellen und Busse** (`js/bus.js`, siehe 3a): neue OSM-Daten `data/busstops.js` (Overpass am 14.11.2026,
    Freigabe durch den Auftrag), Stadtbus-Modell aus dem vorhandenen CC-BY-Paket (`bench/carprep.html`, Auftrag `bus`
    mit `flip`, 7.459 Dreiecke, 1,1 MB, im Spiel 11,4 m).
  - **U5 Helikopter** (`js/heli.js`, siehe 3a).
  - **Getestet** (Skripte `bench/urban-shots.js`, `bench/bus-test.js`, `bench/heli-test.js`, Prüfbilder in
    `bench/shots/urban/`): Altstadtgasse, Gründerzeit-Ecke, Wohnhaus mit Weg, Schule mit Parkplatz, Bahnhofsparkplätze,
    Neustadt (Supermarkt, Mehrfamilienhaus, Tankstelle), Dorf ohne Änderung; Bus: Linie 1402 an vier echten Halten
    hintereinander alle Wartenden eingestiegen (3, 2, 4, 4), Aussteigende werden Fußgänger, Bus wartet vor dem Spieler
    auf der Fahrbahn, Verkehr staut sich dahinter; Helikopter: Start am Bahnhof, Flug, Dachlandung auf 46 m, Rückflug,
    Landung auf dem Platz, ohne Schaden. Daten-Prüfsummen unverändert (nur `data/busstops.js` neu), Welt-Probe gleich.
  - **Gemessen** (Stufe voll, 1280 × 720, 8 Messpunkte, Vergleich `?urban=0&bus=0&heli=0`): Zeichenaufrufe −6,7 … +1,8 %,
    Dreiecke −1,0 … +0,7 % (Budget +5 % / +10 %); GPU-Zeit im Rauschen (Wiederholung: Neubaugebiet 5,2/7,2 ms, Feldflur
    2,7/2,5, Ketschengasse 5,2/5,4, Bahnhof 4,3/4,9 ms mit/ohne). `BusSystem.update` ≈ 0,03 ms je Bild.
- ⚠️ Grenzen v3.20.0:
  - Stadtboden nur auf Stufe „voll“ und nicht auf `?gfx=webgpu` (kein TSL-Zwilling). Im Umland kein Rasen (Luftbilder
    als KTX2, Pixel nicht lesbar). Streifen folgen Grundrisskanten, nicht echten Grundstücksgrenzen; an sehr verwinkelten
    Häusern überlappen Streifen (gleiche Beläge flimmern nicht, verschiedene haben eine feste Reihenfolge).
  - Eingänge sitzen in der Mitte der Straßenkante, nicht an der echten Haustür; Wege nur geradeaus.
  - Parkplätze: Linien nur entlang der Ränder (keine Reihen in der Mitte großer Flächen).
  - In Coburg sind in OSM nur die Stadtbuslinien 1402 und 1403 als Relation erfasst; andere Halte haben Wartende, aber
    keinen Bus. Busse sind nicht klaubar, werden von Schüssen nicht getroffen und schieben keine Fußgänger. An der
    Endhaltestelle beginnt der Bus außer Sicht neu (kein Wenden). Türen öffnen nicht sichtbar.
  - Helikopter: Arcade-Flugmodell (kein Drehmoment, keine Autorotation); auf Dächern kein Aussteigen; Bäume sind keine
    Hindernisse; online sehen andere Spieler nur die Figur in der Luft; keine Polizei-Hubschrauber.

- ✅ v3.19.2 (11.11.2026): **Automodelle auch in den Grafikstufen „mobil“ und „leicht“.** Bisher gab es die
  Modelle aus v3.19.0 nur in „voll“; auf Smartphones fuhren weiter die gebauten Kästen. Jetzt (`js/vehicle.js`,
  `CarModels`): alle Stufen mit three.js als ES-Modul laden die Modelle (`?carmodels=0` und `?three=160` weiter ohne).
  - Lackmaske als eigene Textur (`paintShader(m, mask)`, Uniform `cmMaskMap`, UV wie `map`) statt über die
    `roughnessMap`: funktioniert damit auch mit dem Lambert-Material der Stufe „leicht“ (gilt auch für die geparkten
    Autos in `js/parking.js`). `Mat.make` lässt bei Lambert auch `roughnessMap`/`metalnessMap` weg.
  - `CarModels.budgetTextures`: unter „voll“ alle Texturen der Modelle halb so groß (1024 → 512, 512 → 256;
    Grafikspeicher der Texturen ≈ 160 → 40 MB für alle zehn Modelle) und nach dem Hochladen aus dem Arbeitsspeicher
    (wie Luftbilder und Geometrie in diesen Stufen); „leicht“ zusätzlich ohne Normalenkarte.
  - Download beim Start weiter 8,7 MB (Ladetext „Lade Automodelle …“, höchstens 25 s, sonst gebaute Formen).
  - Getestet (Chromium, `?grafik=leicht`/`mobil`/`voll`): 10/10 Modelle, Verkehr und Startauto mit Modell (Lambert
    bzw. Standard bzw. Physical), Lackfarbe über die Maske richtig, keine Shader-Fehler. Die Konsolenwarnung
    „'roughness' is not a property of THREE.MeshLambertMaterial“ kommt auch mit `?carmodels=0`, also von woanders.
  - ⚠️ Nicht auf einem echten iPhone getestet. Wird es dort zu viel, schaltet der Absturzschutz wie bisher eine Stufe
    herunter; mit `?carmodels=0` geht es ganz ohne Modelle.

- ✅ v3.19.1 (10.11.2026, `main`): **Touch-Steuerung auch online.** Die Knöpfe (Joystick, E/F, Waffen, Karte …) wurden
  nur beim Tippen auf „Allein spielen“ eingeblendet; wer über „Online spielen“/Lobby oder einen Einladungslink ins Spiel
  kam, hatte keine. `js/touch.js` blendet sie jetzt nach dem Spielzustand ein (HUD sichtbar, Startbildschirm und Lobby
  zu), Vollbild auch beim Tippen auf „Online spielen“. Getestet im Handy-Modus: Startbildschirm ohne, allein mit, online
  mit Knöpfen samt Chat und Spielerliste, nach „Lobby verlassen“ weiter mit Knöpfen.

- ✅ v3.19.0 (10.11.2026): **Automodelle (G4)** (Commit `075a906`): 10 Fahrzeugtypen aus zwei Sketchfab-Paketen von
  Comrade1280 (CC BY 4.0, Nennung in `assets/cars/LIZENZEN.md` und in der Quellenzeile). Pkw = Sedan, Kleinwagen =
  Compact, Kombi = Wagon, Kleinbus = Minivan, Pick-up, Geländewagen = SUV, Cabrio = **Coupé** (Entscheidung: kein
  offenes Modell im Paket), Sportwagen = Sport aus dem „Generic passenger car pack“; Streifenwagen und Taxi aus dem
  „Generic civil service vehicles pack“ (US-Aufkleber entfernt, Lichtbalken blau, eigene „POLIZEI“-Schrift und
  TAXI-Schild, Lack silber bzw. elfenbein).
  - **Download** am 10.11.2026 im Browser-Bereich mit Anmeldung des Nutzers bei Sketchfab (glTF, 24,6 und 52,4 MB) nach
    `assets/cars/roh/` (per `.gitignore` nicht im Git).
  - **Aufbereitung** `bench/carprep.html` (im Browser, Blender ist auf diesem Rechner nicht lauffähig installiert):
    Ausrichtung (Hauptachse, vorne über die Farbe der Leuchten; Kleinwagen mit `flip`), Boden y = 0, Mitte zwischen den
    Achsen; Teile `paint`/`glass`/`head`/`tail`/`wheel`; bei den Dienstfahrzeugen sitzen die Räder in der Karosserie und
    werden über Bodenkontakt und Radkreis herausgelöst. **Lackmaske**: größte glänzende Fläche der Rauheits-Textur
    (auch Metallic-Lack) im Rotkanal; Lackflächen der Grundfarbe in Graustufen. Speichern über `/api/bench-save`
    (jetzt auch `.glb`) nach `bench/shots/cars/`, dann nach `assets/cars/` kopiert. Ansicht: `bench/carview.html?src=…&tint=#rrggbb`.
  - **Spiel** (`js/vehicle.js`): `CarModels` lädt die 10 GLB (8,7 MB) mit dem `GLTFLoader` vom CDN; `js/boot.js`
    wartet damit vor `game.js` (Ladetext „Lade Automodelle …“, höchstens 25 s). `Vehicle.buildModel` bietet dieselbe
    Schnittstelle wie die gebaute Form: Lackfarbe über die Maske (`CarModels.paintShader`, auch Instanzfarbe),
    Schaden/Lackiererei über `paint.color`, Brems- und Blinklicht, Scheinwerfer nachts (`CarModels.headMats`),
    Blaulicht, drehende und lenkende Räder (`wheelR` je Modell), Kennzeichen, Wrack. Länge je Typ auf
    `CarModels.LENGTH` angepasst (±15 %); Fahrphysik, Maße der Kollision und Wert beim Händler unverändert.
    `js/parking.js`: geparkte Autos mit Modell-Karosserie und einfachen Rädern; Innenstadt-Parkplätze bis 450 m.
    Nur Stufe „voll“ mit three.js als ES-Modul; `?carmodels=0` = gebaute Formen.
  - **Gemessen** gegen `?carmodels=0` (zweiter Besuch je Punkt): GPU +0,03 … 0,31 ms, Zeichenaufrufe weniger,
    Dreiecke +3–6 % in Orten, **+19–21 % an den großen Bahnhofsparkplätzen** (über dem Budget von 10 %, GPU bleibt im
    Budget). Geprüft: `?three=160` (gebaute Formen), `?gfx=webgpu` (Modelle ohne Lackmaske), `mp-test` 27/27,
    Daten-Prüfsummen unverändert, Fahren/Lenken/Blaulicht/Wrack per Skript.
  - Grenzen: Streifenwagen mit dunkler Motorhaube aus der US-Vorlage; Scheinwerferglas ohne eigenes Leuchtmuster
    nur über die Textur; WebGPU ohne Lackmaske (Nachzug G10). Ein 403 in der Konsole beim Laden war vorher schon da
    (auch mit `?carmodels=0`), Ursache noch nicht gefunden.
  - **Offen: Stadtbus** aus dem Dienstfahrzeug-Paket. Braucht Fahrzeugmaße je Typ statt der festen `CAR`-Werte
    (Kollisionskreise, Einsteigen, Fußgänger, Polizei, Treffer in `weapons.js`) und eine Rolle im Verkehr.

- ✅ v3.19.0 (10.11.2026, Branch `grafik/regionale-architektur`): **Grafik-Fahrplan 2 (7.3) Teil 2: G8b, G9b, G6b, G7b, G3b, G5b,
  geparkte Autos in der Innenstadt** – alle Phasen ohne Downloads. Alles Neue nur auf Stufe „voll“; „mobil“/„leicht“
  unverändert (geprüft: alle Schalter aus). **Abschlusslauf `v3.19-final`** (12 Punkte × 13/23 Uhr, klar) gegen
  `v3.18-final`: GPU-Median 4,10 → 4,41 ms, Zeichenaufrufe gleich (904 → 902), Dreiecke 5,3 → 5,5 Mio.
  - ✅ **G6b Geländeschatten bei tiefer Sonne** (Commits `0e66b4e`, `fc2ebaa`): `TileHeights.horizon` in
    `js/tile-worker.js` rechnet je Kachel im Worker eine Horizontkarte (48 × 48 Punkte × 8 Richtungen, höchster
    Erhebungswinkel bis 2,6 km aus dem groben Raster, Bytes 0…0,4 rad). `js/landscape.js` legt sie als zwei
    RGBA-Texturen an (`t.horTex`) und dämpft im Geländeshader das direkte Sonnenlicht (`horLit`, nach
    `lights_fragment_end`), wenn die echte Sonne (`ATMO.uniforms.uHorSun`) unter dem Horizont steht. Ohne Worker
    16 × 16 in eigenem Bauschritt (24 × 24 kostete 8 ms, 48 × 48 25 ms). `?horizon=0`. GPU nicht messbar. Wirkung nur
    morgens und in der letzten halben Spielstunde vor Sonnenuntergang (mittlerer Horizont ≈ 2°, Hänge bis 19°).
    **Grenze:** Gras, Büsche, Bäume und Häuser bekommen den Schatten nicht (mit erzwungener Sonne unter dem Horizont
    sieht man helles Gras auf dunklem Boden); dafür bräuchte es eine Auswertung in der Nachbearbeitung
  - ✅ **G7b Straßenbelag** (`d3992e1`): im Straßenshader (`World.roadShader`, `#if defined( STANDARD ) &&
    ROAD_WEAR`) Rissnetz aus Zellgrenzen (`rCellEdge`, F2 − F1, verzerrt) in fleckigen Feldern, vergossene Teerfugen
    (dunkel, glänzend), Ölflecken, dunklere Flickstellen; Wasser steht bei Regen in den Rissen. Kantengeglättet über
    `fwidth`, blendet zwischen 60 und 140 m aus, Zellnetz nur, wo Risse/Fugen vorkommen. `?wear=0`. A/B: +0 … 0,3 ms.
    Reifenspuren an Kreuzungen fehlen (bräuchten die Straßenrichtung im Shader)
  - ✅ **G3b Waldmantel und Hecken** (`af2bd3e`, `c9274d2`): Waldrand gestuft (außen Strauchsaum 0–3,5 m, dahinter
    junge Bäume bis 10 m, nach innen höher). OSM-Hecken bekommen einen durchgehenden Heckenkörper (`Region.hedgeBody`:
    1,4 m breit, 1,5–2,2 m hoch, wellige Krone, Kronendach-Material) und sind Hindernisse (Kreise im Baumraster, mit den
    Bäumen auf- und abgebaut). Nur „voll“ (`detailsOn`), sonst Waldrand wie bisher
  - ✅ **G5b Gebäudedetails** (`6919707`): an Satteldächern im Landkreis (`ruralRoof`) Dachrinnen an beiden Traufen
    und je ein Fallrohr mit Bogen zur Wand; `Region.wallExtras`: Satellitenschüsseln an der Südwand (MFH 45 %,
    Siedlung 25 %, EFH 15 %), Klima-Außengeräte vor Gewerbe- und Industriehallen. `?details=0`. Dreiecke +0,3–1,1 %,
    GPU unverändert. Fensterbänke als Geometrie bewusst nicht: die Fenster malt der Fassadenshader, ihre Lage kennt
    JS nicht. Walm-, Krüppelwalm- und Pultdächer noch ohne Rinnen; Innenstadt (LoD2) unverändert
  - ✅ **Geparkte Autos in der Innenstadt** (`d5bf2b1`): `ParkKit.buildCore` nimmt die 444 Parkflächen der
    Landkreisdaten im Kerngebiet (die Innenstadtdaten haben keine), 648 Autos in 11 Gruppen je Kachel, Aufbau ≈ 66 ms;
    sichtbar und Hindernis nur bis 600 m (`updateCore`), mit E zu klauen (getestet). `?corepark=0`. GPU +0 … 0,4 ms,
    Dreiecke +0,3–0,5 Mio. Ohne Stellplatz-Linien (die zeichnet nur `SiteKit.parkingLines` im Landkreis)
  - **Gesamtcheck:** `?three=160` und `?gfx=webgpu` ohne Fehler, `?worker=0` (größter Bauschritt 16 ms gegen 10,6 ohne
    die neuen Teile, Messung rauscht), `node tools/mp-test.js` 27/27, Daten-Prüfsummen unverändert.
    ⚠️ Shell-Heredocs machten wieder aus `\b` ein Steuerzeichen (in `world.js` gefunden und behoben): Patch-Skripte
    als Datei schreiben

  - ✅ **G8b Lichterteppich und Lichtglocke** (Commit `0f5b8fc`): neue Datei `js/lightcarpet.js` (siehe 5). Nachts leuchten
    alle Orte bis an den Sichtrand (Kamera bis 6,5 km): Laternen an Ortsstraßen (Natrium-Orange an Haupt- und
    Kreisstraßen, warmweiß in Wohnstraßen), Fensterlichter (8 % bläulich wie Fernseher), leichtes Flimmern. Ferne Punkte
    werden dunkler statt kleiner (sonst verschmolzen Orte am Horizont zu grellen Balken). Lichtglocke im Himmelsshader
    (`uGlow[4]`, `uGlowOn`): orange über den Städten, nach dem Dunst addiert, bei Wolken und Nebel stärker; in Coburg bei
    bedecktem Himmel leuchtet die Wolkendecke. Aufbau 27 ms beim Start, nachts +0,1–0,2 ms GPU (Veste 5,21 → 5,43,
    Neustadt 4,64 → 4,78, Seßlach 4,52 → 4,68), tagsüber unsichtbar (`visible = false`)
  - ✅ **G9b Wolken mit Licht und Wasser** (Commit `02edbf8`): Wolken mit dunkler Unterseite der dicken Mitten,
    Silberrand an dünnen Rändern zur Sonne, Abendrot von unten bei tiefer Sonne (orange, nach dem Untergang rosa).
    Wasser (nur „voll“): strömt entlang der OSM-Fließrichtung (Bäche schneller als Flüsse, Seen still), Schaum am Ufer
    und in schnellem Wasser, deckend statt 93 % durchsichtig und als waagrechte Spiegelfläche in der SSR: Häuser,
    Bäume und Brücken spiegeln sich (geprüft an der Itz in der Stadt und bei Untersiemau). Flussbänder haben dafür eine Mittellinie (4 statt 2 Dreiecke je
    Stück, gleiche Form). +0,1–0,2 ms GPU an Wasserpunkten; Bauzeit der Kacheln im Rauschen (Neustadt, 14 Kacheln,
    größter Schritt 9,5 ms)
  - **Geprüft:** `?three=160`, `?gfx=webgpu` (Teppich dort ausgeblendet, Probe ohne Fehler), `grafik=mobil` (Teppich
    und Glocke aus, Wasser wie vorher), keine Konsolenfehler, keine fehlerhaften Shader-Programme,
    `node tools/mp-test.js` 27/27, Daten-Prüfsummen unverändert (3.630 Dateien). Bilder: `bench/shots/g8b-*`,
    `g9b-*` und Vorher/Nachher-Paare `bench/shots/cmp-g9b-*.jpg` (nur lokal)
  - ⚠️ **Messfalle:** der erste Besuch eines Punkts im Lauf (wenige Messbilder, Shader und Texturen laden) zeigt
    Ausreißer (z. B. Feldflur 23 Uhr 14–19 ms statt ≈ 2,5); erst ab dem zweiten Bild am Punkt vergleichen
  - ⚠️ Gesehen, nicht behoben: dunkle Striche am Horizont im Blick von der Veste am Abend (in alten und neuen Bildern
    gleich, vermutlich Rand ferner Kacheln oder Kronendach)

- ✅ v3.18.0 (03.–04.11.2026, Branch `grafik/regionale-architektur`): **Grafik-Fahrplan 2 (7.3) Teil 1: G0, G1, G2, G3a, G4a, G6a, G7a, G8a, G9a.**
  - ✅ **G0 Messstand** (Commit `d90d4b6`): GPU-Zeit je Durchgang (`EXT_disjoint_timer_query_webgl2`, Klasse `GpuTimer` in
    `post.js`; Anzeige mit `?gfx=stats`: Szene, AO, Bloom, Strahlen, Bild), Zeichenaufrufe/Dreiecke des Szenen-Durchgangs
    (`post.sceneInfo`), `js/bench.js`, `bench/index.html`, `tools/data-hash.js`, Speicher-Schnittstelle in `server.js`
    (siehe 5). Getestet: Läufe speichern Bilder und Werte, Prüfsumme der Weltabfragen `4a079968`, Daten-Prüfsummen
    unverändert (3.630 Dateien). Basislauf `v3.17-basis` (144 Bilder, Stufe Hoch, 1280 × 720, 3,6 min) liegt lokal in
    `bench/shots/` (nicht im Git): GPU-Median aller Bilder 6,1 ms (2,0–36,5); je Punkt z. B. Markt 16,6, Bahnhof 19,1,
    Veste 23,7, Neustadt 9,2, Feldflur 2,2 ms
  - ⚠️ **Messfallen:** GPU-Zeiten einzelner Bilder springen zufällig (andere Programme auf der GPU), deshalb Median je
    Durchgang und Summe der Mediane; der erste Basislauf mit Mittelwerten hatte Ausreißer bis 500 ms. Der Basislauf
    wurde danach mit Median wiederholt (gültig). Luftbilder laden echt nach: `bench.go` wartet 2,5 s, sonst sind die Dächer im Landkreis
    grün. Shell-Heredocs in dieser Umgebung machen aus `\b` ein Steuerzeichen (zweimal passiert): Patch-Skripte als Datei
    schreiben und mit `grep -c $'\x08'` prüfen. In Patch-Skripten nie `String.replace` mit Ersatztexten, die `$'` oder
    `$&` enthalten (fügt Textteile ein; hat PROJEKT.md einmal verdoppelt, wurde repariert): `split/join` nehmen
  - ✅ **G1 Licht-Tabelle** (Commits `f91e80c`, `fbc9641`): `TIMECYCLE` in `atmosphere.js` (Einträge über den Tag:
    Himmel, Sonne, Himmelslicht, Dunst, Wolken, Belichtung, Bloom, Sättigung, S-Kurve, Tönung von Schatten/Lichtern,
    Schwarzwert, Zielhelligkeit `key`; Bewölkung mischt `SKY_GREY` hinein) ersetzt `SKY_DAY/DUSK/NIGHT`. Himmelslicht als
    `THREE.LightProbe` (SH aus einem Himmelsmodell, 192 Richtungen, nur bei Änderung neu; `?probe=0` = altes
    Halbkugel-Licht; drinnen blendet `setIndoor` die Probe aus). `PROBE_SCALE` = 1/π gemessen (Testszene: Halbkugel-Licht
    und Probe gleich hell, Verhältnis 1,000). Augenanpassung (`post.eye`: log. Luminanz 32 × 18 → 1 × 1, nachgeführt,
    Faktor 0,8–1,3, zu 60 % angewandt; `?adapt=0`): Zielwert je Uhrzeit aus der Tabelle (gemessen: Tag ≈ 0,2, Abend 0,08,
    Nacht 0,02), gleicht nur Abweichungen aus (dunkle Gasse gegen offenen Platz). Farblook und Bloom aus der Tabelle, auch
    im WebGPU-Weg. Tag: stärkere Sonne gegen weniger Himmelslicht (deutliche, kühle Schatten), tieferes Blau, mehr
    Sättigung und Kontrast; Abend warm statt lila. Farblook als Parameter statt 3D-LUT (gleiche Wirkung, keine Textur).
    Beim Testen behoben: Augenanpassung griff vor der Anlage auf Uniforms zu (Fehler in jedem Bild). Kosten ≈ +0,1–0,2 ms
  - ✅ **G2 PBR-Oberflächen** (`c3baeb0`): `World.surfaceMat` – auf Stufe „voll“ `MeshStandardMaterial`, sonst Lambert (`?pbr=0`
    zum Vergleich); gemeinsames Wandmaterial der ganzen Karte, Dächer, Straßen, Bordsteine. Rauheit in `#ifdef STANDARD`
    (Putz/Stein 0,88, Rahmen 0,5, Glas 0,07–0,15, Asphalt 0,84 → nass 0,3, Pfützen 0,05, Dächer 0,72/0,32), kein doppeltes
    Umgebungs-Diffuslicht (`iblIrradiance = 0`). +0,04 ms. **WebGPU-Probe vorerst ohne PBR** (dort bis 1 s je Bild; Nachzug G10)
  - ✅ **G3a Laub und Gras** (`b1c497f`): Durchscheinen bei Gegenlicht, Farbton/Helligkeit je Baum aus seiner Lage, weniger
    entsättigt; Bewuchs im Umland mit Gegenlicht. Kosten nicht messbar. Offen: Baumarten aus OSM, Waldränder, Impostors mit Normalen
  - ✅ **G4a Bremslichter und Blinker** (`76dbc55`): eigenes Rückleuchten-Material je Auto (hell beim Verzögern und im
    Stand mit Fahrer), Blinker an den Ecken beim Abbiegen (nur sichtbar, solange sie leuchten); rein optisch aus Tempo und
    Kurs. Offen: CC0-Automodelle (Downloads brauchen Freigabe, siehe 7.3)
  - ✅ **G6a Hänge** (`bbb244a`): ab ≈ 28° Erde, ab ≈ 40° Fels im Geländeshader des Umlands; Wirkung gering (Gelände sanft).
    Offen: Geländeschatten bei tiefer Sonne, Strommasten (braucht neuen OSM-Abruf)
  - ✅ **G7a Geparkte Autos** (`ee18686`): `js/parking.js` (siehe 5); erste Fassung mit 791 Autos in 5 Kacheln kostete 14 ms
    GPU (Schatten, Klarlack, Menge) → 40 % / höchstens 70 je Kachel, ohne Schattenwurf: +0,1–0,6 ms. Klauen mit E getestet
    (Fahndung durch Zeugen). Offen: Innenstadt (Parkflächen im Kerngebiet), Bushaltestellen/Schilder (neuer OSM-Abruf)
  - ✅ **G8a Laternenlicht** (`cea9266`): bis zu 32 nächste Laternen beleuchten nachts in der Nachbearbeitung Fassaden,
    Figuren, Autos (Kegel nach unten, 22 m, Normale aus der Tiefe, Flächenfarbe aus dem Bild); nur Ultra/Hoch, ≈ +0,5 ms nachts.
    Beim Testen behoben: `flat` ist in GLSL ES 3 reserviert (schwarzes Bild)
  - ✅ **G9a Bewegungsunschärfe** (`252a2b6`): ab ≈ 80 km/h Kameratempo, nur zum Bildrand, aus bei Sprüngen; Taste B,
    Knopf auf dem Startbildschirm, `?blur=0`; gespeichert (`gta-coburg-blur`)
  - **Rückfall geprüft:** `?gfx=webgpu` (16,7 ms, ohne PBR), `?three=160` (keine fehlerhaften Programme), `grafik=mobil`
    (Lambert, ohne Nachbearbeitung, unverändert), Wohnung betreten/verlassen (Probe aus/an), `node tools/mp-test.js`
    27/27, Daten-Prüfsummen unverändert, Weltprüfsumme `4a079968` in allen Läufen
  - ⚠️ Messläufe vergleichen Lauf gegen Lauf: der Basislauf `v3.17-basis` hatte an den Stadtpunkten noch gestörte Werte
    (bis 24 ms gegen 4 ms danach); seit `bench.idle` per `MessageChannel` (verdeckte Seite bremst `setTimeout`) sind die
    Werte stabil
  - **Abschlusslauf `v3.18-final`** (144 Bilder, Stufe Hoch): GPU-Median gegen G1 +0,13 ms (Szene +0,06, Bild +0,05),
    Zeichenaufrufe +29, Dreiecke +0,13 Mio.; je Punkt 2,2–5,2 ms. Vergleich: http://127.0.0.1:8175/bench/ (Vorher
    `v3.17-basis`, Nachher `v3.18-final`; Bilder nur lokal)

- ✅ v3.17.0 (03.11.2026, Branch `grafik/regionale-architektur`): **WebGPU voll – Phase 11b–11f des Grafik-Fahrplans.**
  Fünf Commits (11b–11f), dazu 11a (v3.16.0, unten). Mit `?gfx=webgpu` zeichnet jetzt alles in TSL: Gelände, Feldwege,
  Kronendach, Bewuchs (11b), Fassaden (11c, neue Datei `js/tsl-facade.js`), Lichtkegel, Wiegen von Laub und Gras (11d),
  die ganze Nachbearbeitung als Node-Kette (11e, `js/tsl-post.js`) und gestaffelte Schatten über `CSMShadowNode` (11f).
  - **Entscheidung (11f): WebGL bleibt Standard.** Gemessen (Stufe Hoch, 544 × 347, Median über 6 s): Stadt von oben am
    Abend WebGL 16,7 ms Bild / 6,0 ms CPU, WebGPU 18,9 / 16,8; Straße WebGL 16,7 / 4,6, WebGPU 16,7 / 14,0. WebGPU braucht
    fürs Zeichnen etwa dreimal so viel CPU-Zeit; neue Ansichten haken beim ersten Übersetzen 1–9 s; mit GTAO ohne MSAA
    (FXAA statt dessen). Wieder prüfen, wenn three.js Render-Bundles bzw. vorab übersetzte Pipelines bietet
  - **Gefundene Fallen (für spätere Arbeit wichtig):** (1) Der WebGPURenderer teilt einen gebauten Shader zwischen allen
    Materialien mit gleichem `customProgramCacheKey`, und nur das erste wird über `fromMaterial` umgewandelt: Texturen je
    Material deshalb über `materialReference` mit Gettern auf `THREE.Material.prototype` (`tslMap`, `tslCover`,
    `tslField`); beim Zeichnen liest three.js aus dem Original-Material. (2) TSL legt einen mehrfach benutzten Knoten dort
    als Variable an, wo er zuerst erzeugt wird; liegt das in einem nicht ausgeführten Zweig, ist er anderswo 0 –
    gemeinsame Werte vor den Zweigen mit `.toVar()` festlegen. (3) Int32-Attribute (Wandprofil) liest WebGPU ohne
    `gpuType = IntType` als Float-Bits. (4) Rückrufe an Texturknoten laufen nicht (eigene Aktualisierung). (5) Ein
    `mrtNode` am Material erzeugt im Schattendurchgang eine leere Ausgabe (ungültiges WGSL): Spiegelstärke über eine
    Shader-Eigenschaft. (6) Ein Licht mit `shadow.autoUpdate = false` (WebGL-CSM aus 10a) zerstört unter WebGPU die
    Schattentextur – auf dem WebGPU-Weg aus. (7) Neues PMREM-Rendertarget = alle spiegelnden Materialien neu gebunden
    (Hänger 0,5–3 s): Rendertarget weiterverwenden
  - **Getestet (Chromium, echtes WebGPU):** Stadtfassaden mit Fenstern, Gewänden, Gesimsen, nachts Leuchtfenster und
    Laternenschein; Wiese und Wald bei Dörfles-Esbach (gleiche Farben wie WebGL); nasse Lossaustraße nachts mit
    Spiegelungen, Nebel, Belichtung; Stadt am Abend mit gestaffelten Schatten; keine Konsolenfehler. WebGL-Weg nach jedem
    Schritt unverändert
  - ⚠️ Grenzen der WebGPU-Probe: Gras sinkt am Rand nicht ein (blendet aus), Laub-Phase je Instanz statt nach Ort;
    Dächer ohne unscharfe Mittelfarbe auf steilen Flächen; Lichtstrahlen mit 24 Proben in voller Auflösung; der Hash je
    Haus rechnet auf WebGPU etwas anders (andere zufällige Fensterraster); `?three=160` ohne WebGPU

- ✅ v3.16.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Phase 11a – WebGPU-Fundament.** Neue Datei
  `js/tsl-materials.js` (siehe 5). Die WebGPU-Probe (`?gfx=webgpu`) hängt sich in die Umwandlung der Materialien
  (`renderer.library.fromMaterial`, einmal je Material) und setzt dort die TSL-Fassung ein; der WebGL-Weg bleibt
  unverändert (nur `userData`-Einträge). In TSL übersetzt: Boden mit Luftbild, Straßen (Körnung, Pfützen,
  Himmelsspiegelung), Laub (geschärfte Transparenz), Ziegeldächer mit Relief, Himmel (Wolken, Sonne, Sterne, Dunst),
  Regen; Umgebungsbild jetzt auch auf WebGPU (eigener PMREM aus dem Himmels-Zwilling).
  - **Getestet (Chromium, echtes WebGPU):** Stadt von oben mit Wolken und Ziegeldächern, nasse Lossaustraße im Regen,
    Nachthimmel mit Sternen; 60 fps nach dem ersten Übersetzen (das erste Bild einer neuen Ansicht braucht 1–4 s, weil
    WebGPU die Shader erst dann baut). WebGL-Weg danach geprüft: unverändert, keine fehlerhaften Programme
  - Rest in v3.17.0 (oben)

- ✅ v3.15.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Licht und Wetter – Phase 10 des Grafik-Fahrplans
  (7.1).** Fünf Commits (10a–10e).
  - **10a Gestaffelte Schatten** (`game.js`, `CSM`): zweites Richtungslicht ohne Helligkeit mit grober Schattenkarte
    (2048², ± 720 m, Mitte 360 m vor der Kamera, auf 20 m gerastet, nur alle 0,8 s neu). Der Lichtbaustein von three.js
    (`ShaderChunk.lights_fragment_begin`, beim Start per Muster ersetzt; passt das Muster nicht, z. B. bei `?three=160`,
    bleibt alles wie bisher) nimmt innen die scharfe Karte, am Rand und außerhalb die grobe. Nur Ultra/Hoch. Ferne
    Häuser werfen jetzt Schatten aufeinander. Kosten: ≈ 2 ms im Bild der Neuberechnung
  - **10b Wolkenschatten** (`post.js` `cloudShadow`): Wolkendecke in 1.500 m entlang der Sonnenrichtung auf Boden und
    Häuser projiziert, zieht mit dem Wind; Stärke nach Sonnensicht (klar wenige, bedeckt kaum Kontrast, nachts keine)
  - **10c Spiegelungen** (`post.js` `ssr`, `world.js` Straßen- und Fassadenshader): Straßen schreiben die Nässe (mit
    Pfützen), Fenster die Glasstärke in den Alphakanal des HDR-Bildes (über 1, damit Laub mit Alpha-Kanten nicht stört);
    die Nachbearbeitung verfolgt den gespiegelten Strahl durch das Tiefenbild (Ultra 40, Hoch 28 Schritte, 5 Halbierungen).
    Nachts spiegeln sich Laternen, Fenster und Ampeln auf nasser Straße; ohne Treffer bleibt die Himmelsspiegelung der
    Materialien. Bei 1080p im Rauschen der Messung. Debug: `game.post.debugSSR`, Vergleich `game.post.noSSR`
  - **10d Lichtstrahlen** (`post.js` `raysMaskMat`, `raysBlurMat`): Himmel um die Sonne als Maske (Häuser und Wolken
    verdecken), zweimal radial verwischt, nur wenn die Sonne vor der Kamera steht; abends wärmer. Shader bleibt auf allen
    Bloom-Stufen gleich (kein Neuübersetzen beim Umschauen). Debug: `game.post.debugRays`, Vergleich `game.post.noRays`
  - **10e Scheinwerferkegel** (`js/carlights.js`, siehe 5)
  - **Getestet (Chromium, Stufe Hoch):** Abendblick über die Stadt mit und ohne grobe Schattenkarte, Übergang ohne Kante;
    Wolkenschatten von oben; nasse Lossaustraße nachts mit und ohne Spiegelungen, Glasmaske und Treffer in der
    Debug-Ansicht; Gegenlicht bei 19 Uhr mit und ohne Strahlen; Kleinwagen nachts im Regen. Mittel und Niedrig zeichnen
    richtig (dort ohne CSM und Spiegelungen); keine fehlerhaften Shader-Programme
  - Beim Testen behoben: Shader der Nachbearbeitung brach ohne Spiegelungen ab (`SSR_STEPS` fehlte → schwarzes Bild auf
    Mittel/Niedrig); Laub wurde als nasse Fläche gelesen (Markierung jetzt über 1); Lichtstrahlen viel zu stark;
    Lichtkegel erzeugten NaN (`pow` mit leicht negativer Basis), das sich über den Bloom als weißer Fleck ausbreitete
- ⚠️ Grenzen v3.15.0: Spiegelungen nur, was im Bild ist (Screen-Space: Ränder, Dinge hinter der Kamera fehlen) und scharf
  (keine Unschärfe nach Rauheit); nur Straßen, Markierungen und Fassadenglas spiegeln (nicht Autos, Plätze aus dem
  Luftbild, Wasser). Wolkenschatten passen nicht genau zu den Wolken am Himmel. Lichtteppiche liegen als Ebene in
  Fahrzeugneigung (an Kuppen leicht schwebend) und beleuchten nur additiv. Die grobe Schattenkarte springt alle 0,8 s
  (nur in der Ferne sichtbar). WebGPU-Probe ohne diese Effekte (nur WebGL-Kette)

- ✅ v3.14.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Ampeln und Verkehrsregeln: die
  offenen Punkte aus Phase 9.** Neue Datei `js/signals.js` (siehe 5).
  - **Ampelmasten:** 167 Ampelkreuzungen (64 in der Innenstadt) und 23 Fußgängerampeln aus den OSM-Ampeln und -Furten.
    Je ankommendem Arm ein Mast rechts an der Haltlinie (3,5 m, schwarzes Gehäuse, gelb-schwarze Kontrastblende, Schirme),
    Lichter rot/gelb/grün schalten wirklich (Leuchtfarben über 1, damit der Bloom sie aufgreift). Auch in der Innenstadt
  - **KI-Verkehr hält:** an Rot und Rot-Gelb (bei Gelb nur, wenn das Bremsen noch geht), an Stoppschildern (1,2 s stehen),
    an Wartelinien, bis kein bevorrechtigtes Auto (Verkehr, Spieler, Polizei, Mitspieler) mehr auf die Kreuzung zufährt
    (nach 9 s fährt es trotzdem, keine Blockaden), und an Zebrastreifen, solange ein Fußgänger oder die Spielfigur auf der
    Fahrbahn quert. Haltepunkt an Ampeln mit Furt vor deren Haltlinie
  - **Haifischzähne** hinter der Wartelinie an Mini-Kreiseln (dort jetzt an allen Armen Wartelinien) und wo ein OSM-Schild
    „Vorfahrt achten“ vor einer Haupt- oder Kreisstraße steht. **Fahrbahnpfeile** (geradeaus, links, rechts, kombiniert
    nach den abgehenden Armen) an Ampelkreuzungen und an Armen großer Straßen, 5 m hinter der letzten Linie
  - **Fehler aus v3.13.0 behoben:** Halt- und Wartelinien an Kreuzungen und die Haltlinien an Fußgängerfurten lagen auf der
    abfahrenden statt auf der ankommenden Spur (Seitenvorzeichen vertauscht: in Spielkoordinaten liegt rechts von (ux, uz)
    bei (−uz, ux)); die Leitpfosten zeigten den Rückstrahler der falschen Seite. Die Regeln für die Linien stehen jetzt an
    einer Stelle (`TrafficControl.rules`), Markierungen und Verkehr nutzen dieselben
  - **Getestet (Chromium):** Masten und Lichter Lossaustraße (Innenstadt) und Rodacher Straße/Querstraße (Umland), Pfeil
    geradeaus + links hinter der Furt, Haifischzähne Kürengrund (Dörfles-Esbach), Leitpfosten COs 29. Verkehr 2 × 40 s an
    der Rodacher Straße: an Rot gestanden, über die Linie nur bei Grün oder nach „durchfahren“ bei Gelb (2 Fälle, beide
    noch bei Gelb entschieden). Zebrastreifen: Auto hält 6,3 m vor der Mitte, solange die Spielfigur auf der Gegenspur
    steht, und fährt weiter, sobald sie weg ist. Keine Konsolenfehler
- ⚠️ Grenzen v3.14.0: Ampelphasen sind geschätzt (zwei Gruppen, keine eigenen Abbiegephasen, kein grüner Pfeil); keine
  Fußgängersignale an Kreuzungen, Fußgänger selbst queren noch nicht. Polizei, Rennfahrer und Spieler ignorieren die
  Regeln (auch keine Strafe fürs Rotfahren). Wer bei der Vorfahrt Vorrang hat, schätzt `clear` nur über Abstand und
  Fahrtrichtung. Pfeile an Einbahnstraßen und Mehrspurigkeit nur einfach (ein Pfeil je Richtung, keine Spurtrennung).
  Masten der Innenstadt ohne Kreuzungsflächen stehen nach geschätzter Rücknahme

- ✅ v3.13.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Straßen: Kreuzungsflächen, Markierungen, Details –
  Phase 9 des Grafik-Fahrplans (7.1).** Zwei Commits (9a Daten, 9b–d Straßen).
  - **9a Daten:** `tools/fetch-road-nodes.js` + `tools/convert-road-nodes.js` → `data/roadnodes.js` (siehe 5): 2.305 Knoten
    (192 Zebrastreifen, 271 Fußgängerfurten, 343 Ampeln, 107 Stopp, 1.385 Vorfahrt achten, 7 Mini-Kreisel). Karten-,
    Straßen- und Gebäudedaten unverändert
  - **9b Kreuzungsflächen** (`region.js` `junction`, `junctionRing`, `junctionFillet`): an Knoten mit drei und mehr Straßen
    werden die Fahrbahnen zurückgenommen (aus dem Winkel zu den Nachbarstraßen: so weit, wie sich die Streifen überlappen,
    plus 2,5 m Eckradius) und eine eigene Fläche mit abgerundeten Ecken eingesetzt; Mittellinien enden davor. Gehsteige
    beginnen genau an der Rücknahme und laufen als **Gehweg-Ecken** (Bordstein, Belag, Schürze) um die Kreuzung, wenn an
    beiden Seiten einer ankommt. Keine eigene Fläche an Autobahnen, Kraftfahrstraßen, Brücken und Abzweigen unter 25°
  - **9c Markierungen** (`World.crossingMarks`, `stopLine`, `markQuad`, `markDisc`; `Region.nodeMarks`, `World.cityNodeMarks`):
    Zebrastreifen (Streifen 0,5 m, 4 m breit) und Fußgängerfurten (Blockreihen, Haltlinien je Fahrtrichtung) an den
    OSM-Querungen in Stadt und Landkreis, aus Kreuzungsflächen herausgeschoben; Haltlinien an Kreuzungen mit Ampel und an
    Stoppschildern, Wartelinien an Vorfahrt-achten-Schildern bzw. an untergeordneten Einmündungen (nur wenn zwei Arme
    höheren Rangs durchgehen; gleichrangige Wohnstraßen: rechts vor links, keine Linie); Einbahnstraßen nur in
    Zufahrtsrichtung; Mini-Kreisel als weiße Scheibe
  - **9d Details** (`World.roadDetails`, `Region.postMesh`): innerorts Kanaldeckel (alle 35–60 m in der Spur) und Gullys
    am Rand (alle 18–28 m), überall Flickstellen und Leitungsgräben, Leitpfosten an Landstraßen außerorts (alle 50 m, in
    Kurven 25 m; Rechteck-Rückstrahler rechts, zwei runde links; nicht in Wohn-, Gewerbe-, Industriegebieten und Höfen);
    Kanaldeckel und Flickstellen auch in der Innenstadt
  - **Getestet (Chromium):** Kreuzungen in Unterlauter und Neustadt (Ecken, Wartelinien), Autobahn-Ausfahrt (bleibt wie
    bisher), Zebrastreifen Oberer Bürglaß (Innenstadt) und Hinterer Floßanger (Umland), Kanaldeckel/Gully aus der Nähe,
    Leitpfosten bei Meeder; keine Konsolenfehler. **Leistung gegen v3.12.0:** Zeichenaufrufe Neustadt 214/317/453/208
    (vorher 212/311/441/206), Unterlauter 567/1.223/1.063/378 (470/1.219/1.041/433), Markt 1.117/1.003/1.439/1.284
    (1.238/996/1.377/1.271) – im Rauschen von Verkehr und Figuren; Straßenschritte höchstens 2,3 ms; Fahrt 9 km:
    99,9-%-Wert der Bauzeit 9,8 ms (vorher 10,4)
  - Beim Testen behoben: Rücknahme bei stumpfen Winkeln viel zu groß (falsche Formel), Kreuzungsflächen an
    Autobahn-Ausfahrten, Leitpfosten im Gewerbegebiet, Rückstrahler zeigten zur Fahrbahnmitte statt zum Verkehr
- ⚠️ Grenzen v3.13.0: Innenstadt ohne Kreuzungsflächen und ohne Halt-/Wartelinien an Kreuzungen (kein Knotennetz; das
  Luftbild zeigt die Kreuzungen); Mittellinien laufen dort durch Zebrastreifen. Gehweg-Ecken nur, wenn der Gehsteig der
  Nachbarkachel schon gebaut ist; auf den Ecken steht die Figur auf dem Boden statt auf dem Belag (kein `walkAt`).
  Ampeln selbst (Masten) fehlen noch, ebenso Haifischzähne und Pfeile. Vorfahrt ohne OSM-Schild geschätzt. Leitpfosten
  sind keine Hindernisse und leuchten nachts nicht. KI-Verkehr hält nicht an Halt- und Wartelinien.

- ✅ v3.12.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Leistung: Zeitscheiben, Worker, ferne Kacheln (HLOD),
  größere Sichtweite, Impostors – Phase 8 des Grafik-Fahrplans (7.1).** Fünf Commits (8a–8e).
  - **8a Zeitscheiben** (`region.js` `update`/`startJob`/`runJob`): Kachel, Bäume und Ortsleben sind Schrittfolgen
    (Generatoren: `tileSteps`, `buildingSteps`, `waterSteps`, `roadSteps`, `sidewalkSteps`, `treeSteps`, `photoVegSteps`,
    `Landscape.villageSteps`, `WaterSet.surfaceSteps`); pro Bild wird bis `REGION.sliceMs` (4 ms) gebaut, eine Kachel kommt
    erst fertig in die Szene (`t.ready`). Dringendes (unter 350 m, Schnellreise, `ensure`) wird weiter sofort ganz gebaut.
    Messwerte in `game.world.region.stats` (`maxFrame`, `maxStep`)
  - **8b Bäume** (`TreeSet`): je Kachel und Art wenige InstancedMeshes statt eines je 250-m-Gruppe (Neustadt 2.089 → 264
    Baum-Meshes); Instanzen nach Zellen (4 × 4 je Kachel) sortiert, nah ein Mesh, fern und Impostor je Kachelviertel.
    **Kein `BatchedMesh`:** es braucht `WEBGL_multi_draw`, das ANGLE/D3D11 (Windows) nur nachbildet und Firefox nicht hat
    (three.js zeichnet dann jeden Baum einzeln)
  - **8c ferne Kacheln und Sichtweite:** volle Kacheln bis 1,4 km (vorher 2 km), dahinter bis 4,6 km (`REGION.far`) je
    Kachel eine einfache Fassung (`farSteps`): Gelände im 50-m-Raster mit kleinem Luftbild (`*.256.jpg`), Häuser als
    Körper mit Sattel-/Flachdach und Fotodach, Wald als Kronendach (bis 3,4 km); 2–4 Zeichenaufrufe je Kachel, im Mittel
    1 ms Bauzeit. Umland-Stücke (Straßen, Häuser, Wasser) je Kachelviertel statt 250 m (`Chunks(size, ox, oz)`). Kamera
    6,5 km, Nebel am klaren Tag 3,8 statt 2,9 km; Innenstadt, Autos und Requisiten werden hinter 4 km wie bisher nicht
    gezeichnet (`hideFar` in `game.js`, nur für das jeweilige Bild). Smartphone-Stufen ohne ferne Kacheln (`far: 0`)
  - **8d Worker** (`js/tile-worker.js`, siehe 5): alle Höhengitter beim Fahren aus dem Worker, bitgleich zum Hauptthread
  - **8e Impostors:** Laubbaum, Nadelbaum, Busch beim Start einmal in Texturen gerendert (`treeImpostors`); ab 600 m zwei
    gekreuzte Flächen statt der groben Hülle, Stämme entfallen (Wald-Test −28 % Dreiecke, 1,2 % Bildabweichung).
    Ferne Kacheln bis 2,5 km zeigen Impostor-Wald statt der Kronendach-Hülle
  - **Messung gegen v3.11.0** (gleiches Skript, Chromium, Kamera 25 m hoch, vier Blickrichtungen, Stufe voll):

    | Ort | Zeichenaufrufe v3.11.0 | v3.12.0 | Dreiecke (Mio.) v3.11.0 → v3.12.0 |
    |---|---|---|---|
    | Neustadt | 462 / 727 / 633 / 699 | 212 / 311 / 441 / 206 | 2,1–3,5 → 3,0–4,5 (Sichtweite 2 → 4,6 km) |
    | Unterlauter | 1.121 / 2.395 / 2.141 / 893 | 470 / 1.219 / 1.041 / 433 | 3,2–6,7 → 2,9–5,5 |
    | Markt | 1.182 / 1.472 / 1.621 / 1.792 | 1.238 / 996 / 1.377 / 1.271 | 3,4–3,7 → 3,2–4,1 |

    **Bauzeit pro Bild** bei 9 km Fahrt mit 30 m/s (8.800 Bilder): längstes Bild 112 → 16 ms, Bilder über 16 ms 57 → 0,
    99,9-%-Wert 51 → 10 ms. Ferne Kachel gegen volle Kachel aus 1,6–2,5 km: 0,33 % Bildabweichung
  - **Getestet (Chromium):** Stufe voll, `?grafik=leicht&worker=0` (ohne ferne Kacheln und Worker), `?three=160` mit
    Stufe voll; Schnellreisen, keine Konsolenfehler. Beim Testen behoben: dunkle Kronendach-Kanten am Ende des Rings vor
    dem Himmel (Kronendach nur bis 3,4 km), Innenstadt aus 6,5 km mitgezeichnet (`hideFar`), große Seen 83 ms in einem
    Schritt (`surfaceSteps`), liegengebliebene ferne Kacheln nach Schnellreisen
- ⚠️ Grenzen v3.12.0: Ferne Häuser ohne Fenster, Gauben und Garagentore (aus 1,4 km kaum zu sehen); Dachformen dort nur
  Sattel- oder Flachdach. Die Innenstadt hat keine vereinfachte Fassung (darum bleibt sie hinter 4 km unsichtbar).
  Zwischen 1,1 und 1,4 km zeigen volle Kacheln weiter die Kronendach-Hülle statt Bäumen. Einzelne Bauschritte bis ≈ 12 ms
  (Häuser-Geometrie, Speicherbereinigung). Bodenbedeckung (`paintCover`, ≈ 4 ms) noch im Hauptthread. Mehr Grafikspeicher
  durch ≈ 100 ferne Kacheln (je ≈ 0,3 MB). Nur im Vorschaufenster gemessen, nicht auf Smartphones.

- ✅ v3.11.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Materialbibliothek, Budget je Grafikstufe,
  KTX2-Luftbilder – Phase 7 des Grafik-Fahrplans (7.1).**
  - **`js/materials.js`** (siehe 5): eine Fabrik mit PBR-Voreinstellungen; Fahrzeuge (Lack mit Klarlack, Glas, Chrom,
    Gummi, Kunststoff) und Laternenmasten im Umland laufen darüber. Budget in `QUALITY.budget` (`js/boot.js`):
    voll Physical/Standard, Anisotropie 16, gemalte Texturen voll; mobil Standard ohne Klarlack, Anisotropie 4,
    Landschaftstexturen halb so groß; leicht Lambert, Anisotropie 2, Landschaftstexturen halb so groß. Alle
    Anisotropie-Werte (Welt, Umland, Landschaft) gehen über `Mat.aniso`
  - **KTX2:** 920 Luftbilder des Umlands (891 Kacheln + 29 HD-Kacheln, Mischkacheln Bayern/Thüringen bleiben JPG) als
    Basis-Universal-ETC1S mit Mipmaps (`tools/ortho-ktx2.mjs`, 13 min), 53,7 MB statt 54,1 MB JPG; dazu je Kachel ein
    Vorschaubild `*.256.jpg` (16 MB), weil Bewuchsfarbe und Gehölze aus dem Luftbild lesbare Pixel brauchen.
    Geladen mit `KTX2Loader` (Transcoder im Worker, Import-Map in `index.html`), Rückfall auf JPG bei Fehlern.
    **Grafikspeicher der Luftbilder** bei Netto Untersiemau (44 Kacheln): 61,4 MB → 15,4 MB (−75 %)
  - **Getestet (Chromium):** Stufen voll (Physical-Lack) und leicht (Lambert, ohne Warnungen); Luftbild-Ausrichtung
    KTX2 ↔ JPG (`?ktx2=0`) gleich; HD-Kachel als KTX2; Bewuchs aus dem Vorschaubild; keine Konsolenfehler
  - Beim Testen behoben: gleichzeitige Kacheln fanden den KTX2-Lader „noch nicht da“ und nahmen das JPG (jetzt ein
    gemeinsames Promise); komprimierte Texturen haben keine lesbaren Pixel (Vorschaubilder)
- ⚠️ Grenzen v3.11.0: Noch nicht alle Materialien laufen über die Fabrik (Innenräume, Läden, Waffen, Stadtleben,
  Requisiten der Innenstadt: rund 80 Stellen); Hausfassaden bleiben Lambert mit eigenem Shader (PBR für Fassaden mit
  TSL in Phase 11). Texturen als Arrays nicht umgesetzt (die gemalten Texturen liegen schon als Atlanten vor; die
  Luftbilder je Kachel bleiben Einzeltexturen, weil Kacheln einzeln kommen und gehen). Innenstadt-Luftbilder
  (`data/ortho/`, 5 MB) und Mischkacheln weiter JPG. Repository und Deployment +70 MB. Ladezeit mit KTX2 nicht gemessen.

- ✅ v3.10.0 (03.11.2026, Branch `grafik/regionale-architektur`): **WebGPU-Probe – Phase 6 des Grafik-Fahrplans (7.1).**
  `js/gfx-webgpu.js` (neu), Anbindung in `game.js` (statt `post.render`, wenn die Probe läuft) und `boot.js`
  (`window.THREE_SRC`). Standard bleibt WebGL; die Probe ändert nichts, solange `?gfx=` fehlt.
  - **Was die Probe zeigt:** Gelände mit Luftbild, Häuser (LoD2 und Umland) mit Luftbild-Dächern, Straßen, Bäume,
    Figuren, Autos, Schatten – mit den Grundmaterialien, die der WebGPURenderer selbst in Node-Materialien übersetzt.
    Es fehlen alle eigenen Shader-Zusätze (`onBeforeCompile`: Fenster, Fassaden, Hallen, Straßenmarkierungen im Shader,
    Landschaftsboden, Laub-Wind), Himmel und Wasser (ShaderMaterial, ausgeblendet) und die Nachbearbeitung (SSAO, Bloom,
    Farbkorrektur). Genau das ist die Arbeit für Phase 11 (TSL)
  - **Messung** (Chromium, Vorschaufenster, 60-Hz-Takt, gleiche Kamera, Stufe Hoch):

    | Ort | WebGL (Spiel, voll) | WebGPU-Probe (ohne Nachbearbeitung) |
    |---|---|---|
    | Markt | 16,7 ms, CPU 6,3 ms, 1.673 Aufrufe, 4,3 Mio. Dreiecke | 23,8 ms, CPU 22,1 ms, 1.884 Aufrufe, 4,9 Mio. |
    | Neustadt | 16,7 ms, CPU 7,3 ms, 1.227 Aufrufe, 6,6 Mio. | 21,1 ms, CPU 19,5 ms, 1.307 Aufrufe, 6,6 Mio. |
    | Unterlauter | 16,7 ms, CPU 5,2 ms, 1.009 Aufrufe, 5,4 Mio. | 16,8 ms, CPU 15,3 ms, 1.045 Aufrufe, 5,4 Mio. |

    WebGL2-Rückfall des neuen Renderers (`?gfx=webgpu-gl`, Markt von oben): 16,8 ms, CPU 15,0 ms.
    **Folgerung:** Die GPU-Seite reicht, aber der neue Renderer braucht je Zeichenaufruf etwa dreimal so viel CPU-Zeit
    (≈ 12–15 µs statt ≈ 4–6 µs). Bevor WebGPU Standard werden kann, müssen die Zeichenaufrufe deutlich sinken
    (Phase 8: `BatchedMesh`, vereinfachte ferne Kacheln) und die Shader in TSL übersetzt sein (Phase 11). Die ersten
    Sekunden nach dem Start sind langsam (Übersetzen der Pipelines, ≈ 3 s für das erste Bild)
  - Getestet: Start mit `?gfx=webgpu` (Backend WebGPU), `?gfx=webgpu-gl` (WebGL2), `?gfx=stats`, ohne Parameter wie
    bisher; Steuerung und Spiel laufen weiter, keine Konsolenfehler
- ⚠️ Grenzen v3.10.0: Nur eine Probe – ohne Fenster, Himmel, Wasser und Nachbearbeitung; Nacht, Laternenlicht und
  Leuchtschilder nicht angepasst. Die WebGL-Leinwand rechnet im Hintergrund nicht mehr, belegt aber weiter Speicher.
  Gemessen nur im Vorschaufenster (60-Hz-Takt begrenzt), nicht auf Smartphones.

- ✅ v3.9.0 (03.11.2026, Branch `grafik/regionale-architektur`): **three.js r186 als ES-Modul – Phase 5 des
  Grafik-Fahrplans (7.1).** `js/boot.js` lädt three.js 0.186.1 (vom 24.09.2026; 0.187.0 war erst vier Tage alt) per
  dynamischem `import()` aus `build/three.module.js` und setzt `window.THREE`; alle Spielskripte bleiben klassische
  Skripte und unverändert. Renderer weiter `WebGLRenderer` (WebGL2). Fällt das Modul aus, lädt das Spiel wie bisher
  `three.min.js` r160 (die Skriptfassung gibt es ab r161 nicht mehr). Einzige Anpassung: `PCFSoftShadowMap` gibt es ab
  r180 nicht mehr, dort `PCFShadowMap` mit `shadow.radius = 2` (`game.js`)
  - **Getestet (Chromium):** Start ohne Fehler, Konsole ohne Fehler und ohne three.js-Warnungen (nur Compiler-Hinweise
    des Windows-Treibers zu Rundung und Ableitungen, harmlos). Bildvergleich r160 ↔ r186 bei gleicher Uhrzeit und
    Kamera: Markt (Tag, Nacht), Netto Untersiemau – gleich bis auf Wolkenstand. Auto fahren, Polizei mit 3 Sternen,
    Wohnung betreten und verlassen, Regen. Alle eigenen `onBeforeCompile`-Shader (Fassade, Dach, Straße, Laub,
    Landschaft, Wasser, Himmel, Nachbearbeitung) übersetzen unter r186
  - **Leistung:** in der Vorschau nicht verlässlich messbar – die Bildzeit springt bei beiden Fassungen zwischen ≈ 9 und
    33 ms (Takt des Hintergrundfensters, dynamische Auflösung). Ein Vergleich im Vordergrund steht noch aus
- ⚠️ Grenzen v3.9.0: Weiche Schatten sehen mit PCF und Radius etwas anders aus als das frühere PCFSoft (in den
  Vergleichsbildern kaum sichtbar). Ohne Internet kein Spiel (wie bisher). Die Leistung ist nicht nachgemessen.

- ✅ v3.8.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Fassaden je Bautyp über Tabellen, historische Innenstadt
  – Phase 4 des Grafik-Fahrplans (7.1).**
  - **Wandprofil erweitert:** Stil + 8 × Bautyp + 128 × Fachwerk + 256 × Wandbaustoff + 2048 × Fensterart. Die Wahl
    trifft JavaScript über Tabellen, der Fassadenshader liest sie nur noch (der Zufall je Haus im Shader für Holzflächen,
    Läden, Rollläden, Rahmenfarben und bodentiefe Fenster entfällt bei Häusern mit Tabelle)
  - **Umland (`FACADE_KIT` in `region.js`):** je Bautyp Anteile für Baustoff (Putz, Klinker, Holz im Obergeschoss/Giebel,
    Faserzement-Schindeln im Giebel, Schiefer im Obergeschoss/Giebel, Klinkersockel, Holzhaus) und Fensterart (Holz weiß
    mit Klappläden, Holz weiß, Kunststoff weiß mit Rollladen, Holz braun mit Rollladen, anthrazit mit Raffstore, weiß
    bzw. anthrazit bodentief). Raffstores mit feineren Lamellen; Teilung je Fensterart (Pfosten, Kämpfer). Klinker- und
    Holzhäuser bekommen ihre Wandfarbe aus `KLINKER_WALLS`/`WOOD_WALLS`. Fachwerkhäuser bleiben verputzt. Eigener Zufall
    aus der Lage, die übrigen Farben und Dächer der Kachel bleiben gleich
  - **Innenstadt (`CITY_KIT` in `world.js`, Daten `data/facades.js`):** nach Lage (Altstadt, Gründerzeitstraße, sonst)
    und Denkmal-Kennung (477 LoD2-Häuser zugeordnet): Sandstein-Gewände (#cbb99a, getrennt vom weißen Flügelrahmen),
    Putzfaschen mit Klappläden (dunkelgrün, grau, braun), Barock/Denkmal mit Gewänden, Läden und Eckquadern, Gründerzeit
    mit Sandstein-Erdgeschoss (Lagerfugen) und Rundbogenfenstern, Segmentbögen darüber, kräftigen Sandstein-Gesimsen und
    Traufgesims; Klinker über dem Erdgeschoss (OSM `brick` oder Klinkerfarbe), Sandsteinquader (OSM `stone`). Stadthaus
    mit ochsenblutroten Gewänden. **Fachwerk nur belegt:** Hofapotheke (Markt 15, rotes Gebälk mit Streben), sonst keins
  - **Gauben in der Innenstadt** (`lodDormers`): auf LoD2-Dachflächen alter Häuser (Altstadt, Gründerzeit, Denkmäler)
    mit 35–65° Neigung, ≥ 6 m Länge und ≥ 3 m Höhe; Schlepp- oder Satteldachgauben (Gründerzeit Satteldach), bei hohen
    Dächern eine zweite kleinere Reihe; nur wo die Gaube ganz auf der Dachfläche liegt. 1.498 Gauben
  - **Getestet (Chromium):** Markt mit Hofapotheke (Fachwerk, zwei Gaubenreihen), Mohrenstraße (Klinker, Sandstein-
    Erdgeschoss, Rund- und Segmentbögen, Gesimse), Albertsplatz (Klappläden, Gauben), Neubaugebiet Unterlauter
    (Holzschalung, Raffstores), Siedlung (Faserzement-Giebel); Tag und Nacht, keine Shaderfehler. Verteilung um
    Unterlauter: Putz mit Rollladen am häufigsten, dann Holz braun, Holz weiß, Faserzement-Giebel, bodentief …
    **Leistung:** Bausatz der Innenstadt 35 ms beim Laden (einmalig); Kachelaufbau Seßlach 20,5 → 21,0 ms, Neustadt
    38,6 → 41,3 ms (bester von 3)
- ⚠️ Grenzen v3.8.0: Die Innenstadt sieht jetzt anders aus als bis v3.7.0 (gewollt). Gewände und Läden folgen dem
  Fensterraster der Textur, nicht den echten Fenstern; Rundbögen nur als Umriss (kein Schlussstein). Gauben-Fenster
  leuchten nachts nicht; Gauben sind geschätzt (LoD2 hat keine) und nicht an den Fensterachsen ausgerichtet. Weitere
  Fachwerkhäuser aus der Recherche (Steinweg-Nordende, Grafengasse, Steintor schiefergrau, Viktoriastraße) fehlen, bis
  ihre genaue Lage belegt ist. Mehrfamilienhäuser im Umland nutzen die Tabelle noch nicht. Baustoff im Umland nach
  Anteilen geschätzt (OSM hat dort kaum Angaben).

- ✅ v3.7.0 (03.11.2026, Branch `grafik/regionale-architektur`): **Gewerbe, Industrie, moderne Höfe und Ortsränder –
  Phase 3 des Grafik-Fahrplans (7.1).** Alles im Umland; Innenstadt unverändert (der neue Shader-Zweig greift nur ab
  Stil 6, die neuen Markenfarben treffen keinen Laden der Innenstadt). Keine neuen Daten: alles aus `data/region.js`
  (Bautyp, OSM-Typ, Läden mit `shop=*`/`amenity=fuel`, Flächen `industrial`/`parking`, Dachform).
  - **Hallen je Art** (`js/archetypes.js` `hallKind`): Stahlhalle (Industrie ab 150 m²), Gewerbehalle (Gewerbe ab 300 m²
    und ≤ 13 m, `retail`/`commercial`), Markt (Laden aus OSM im Grundriss: Discounter, Baumarkt, Autohaus), Agrarhalle
    (moderne Landwirtschaft ab 120 m²). Fassadenshader Stil 6/7 (`world.js`): Trapezblech mit Rippen bzw.
    Sandwichpaneele, Betonsockel (Agrar: Betonwand 1,8–2,8 m, darüber Holz- oder Blechschalung), Attika-/Traufband,
    Lichtband unter der Traufe (Stahlhalle), Fensterband im Büroteil (Gewerbe), an der Front zur Straße Rolltore
    (Stahl), Sektionaltore mit Fensterreihe (Gewerbe), Schiebetore (Agrar), Gehtür; Markt mit Glasfront, Kämpfer und
    Schiebetür. Farben je Art (`HALL_WALLS`)
  - **Dächer:** Stahl- und Agrarhallen mit vier Ecken bis 45 m Tiefe flaches Satteldach (5–11° bzw. 12–20°, Überstand,
    Ortgangblech, Giebel mit Wandprofil), sonst Flachdach mit Attika; OSM-Dachform hat Vorrang. Verwinkelte
    Agrarhallen behalten das Walmdach
  - **Markt:** Vordach auf zwei Stützen über der Glasfront, Einkaufswagen-Box; großes Markenschild unter der Attika
    (Netto, Lidl, Aldi, Edeka, Rewe, Penny, Kaufland, Norma, OBI, toom … in Markenfarben, `SIGN_BRANDS`)
  - **Firmenschilder:** Hallen mit OSM-Namen bekommen ihr Schild an der Wand zur Straße (größere Schrift an Hallen,
    `signsFor` mit `big`/`roadDist`, Hallen bis 80 m hinter der Straße); Vordächer über den Toren
  - **Tankstellen** (20 von 23 haben ein OSM-Tankdach): Blende in Markenfarbe mit Streifen (Aral, Shell, Esso, Total,
    Avia, JET, Eni/Agip, bft, HEM, BayWa, OIL!), Dach mit Luftbild, Zapfinseln mit Säulen und Stützen (Hindernisse für
    Autos und Figuren), Leuchtfelder; Preismast an der Straße mit Marke und Preisen für Super E10, Super, Diesel (quer
    zur Straße, nachts beleuchtet)
  - **Höfe:** Biogas-Speicher mit Kuppel, Silos mit Kegeldach, Tanks und Güllebehälter flach geneigt; Fahrsilos (2–3
    Kammern, Betonwände als Hindernis, Silage unter schwarzer Folie mit Reifenreihen, manche Kammer leer) neben großen
    Agrarhallen, nur auf der Hoffläche (nicht auf Acker, Wiese, Wald, Straße, Feldweg, in Häusern, an steilem Gelände)
  - **Parkplätze:** Stellplatz-Linien (2,5 × 5 m) an den Rändern jeder OSM-Parkfläche
  - **Gewerbeflächen:** Stabgitterzaun 2 m am Rand von `landuse=industrial` mit Hallen, offen an Straßen und Zufahrten,
    Gleisen, Feldwegen, Gehsteigen, Wasser; Kachel-Schnittkanten ohne Zaun
  - **Ortsränder:** Ortstafeln (gelb, Ortsname, „Landkreis Coburg“; Stadtteile ohne Zusatz) an Haupt-, Neben- und
    Gemeindeverbindungsstraßen, wo nach ≥ 100 m freier Strecke Bebauung beginnt (Höfe und Nebengebäude zählen nicht);
    rechts in Fahrtrichtung, Rückseite als Ortsende rot durchgestrichen
  - **Getestet (Chromium, 1280 × 720):** Netto Untersiemau (Glasfront, Vordach, Schild, Stellplätze), Aral Coburg-Nord
    (Blende, Inseln, Preismast, Tag und Nacht), Industriegebiet Neustadt/Haarbrücken (Stahl- und Gewerbehallen, Tore,
    Zaun, Firmenschild „Prysmian“), Biogasanlage bei Schorkendorf (Kuppeln, Agrarhalle), Fahrsilo am Hof, Ortstafel
    Schorkendorf (Vorder- und Rückseite). Kollision: Zapfinseln und Fahrsilo-Wände halten auf, 216 Laufproben im
    Gewerbegebiet (0 in Häuser geschoben), Auto fahren (118 m in 15 s). Wand-Shader neu übersetzt ohne Fehler.
    **Leistung gegen v3.6.0** (bester von 3, 3 × 3 Kacheln neu gebaut, Stufe Hoch): Kachelaufbau Seßlach 20,3 → 20,5 ms,
    Ebersdorf 27,3 → 27,3, Unterlauter 29,0 → 28,1, Rödental 43,6 → 42,7, Neustadt 36,9 → 38,6 (−3 bis +5 %, im
    Rauschen); Bäume/Gärten/Zäune +0–5 %; Zeichenaufrufe (Meshes) +1–2 %; geladene Dreiecke +5–10 %. Bildzeit nicht
    neu gemessen
  - Beim Testen behoben: Ortstafel zeigte dem Ankommenden die Rückseite; Fahrsilos standen mitten im Acker; Markt- und
    Firmenschilder fehlten, weil Hallen weiter als 45 m (Straßensuche) bzw. 25 m (Wand) von der Straße liegen;
    Zaunfelder zu schwer (Doppelstabmatte: 1 Mio. Dreiecke in einem Gewerbegebiet → eigenes leichtes Feld); ein
    GLSL-Kommentar hatte eine Zeile auskommentiert (alle Wände unsichtbar)
- ⚠️ Grenzen v3.7.0: Die Front einer Halle ist die Wand zur nächsten Straße, nicht immer die echte Torseite; Glasfront,
  Tore und Vordach sind geschätzt (Vordach und Glasfront liegen nicht immer genau übereinander). Fahrsilos sind
  erfunden (OSM kennt `bunker_silo` hier nicht) und durch die strengen Regeln selten. Tankstellen ohne OSM-Tankdach
  (3 von 23) bekommen nichts; Leuchtfelder unter dem Dach leuchten nachts nicht. Ortstafeln nur an Straßen, die in
  der Kachel verlaufen (an Kachelgrenzen kann eine fehlen); Ortsname nach dem nächsten Ortspunkt, Zusatz immer
  „Landkreis Coburg“ statt der Gemeinde. Zäune und Ortstafeln sind keine Hindernisse; Firmen ohne OSM-Namen haben kein
  Schild.

- ✅ v3.6.0 (02.11.2026, Branch `grafik/regionale-architektur`): **Haustypen, Grundstücke, Gehsteige und Fußgänger –
  Phase 2 des Grafik-Fahrplans (7.1).** Alles im Umland (ganzer Landkreis und Coburger Stadtteile); Innenstadt unverändert.
  - **Daten:** `convert-region.js` speichert zusätzlich die OSM-Dachform (Flags Bit 7–9) und die Bauzeit (Bit 10–11:
    alt, 1950er–70er, 1970er–90er, ab 2000; Mehrfamilienhäuser aus der Bewertung, Garagen vom Nachbarhaus). Ältere
    Spielstände lesen die Bits nicht; Geometrie, Straßen und Gelände unverändert
  - **Dachformen** (`js/houses.js` `plan`): OSM-Dachform hat Vorrang (3.452 Sattel-, 146 Walm-, 128 Krüppelwalm-, 290
    Flach-, 34 Zelt-, 10 Pult-, 10 Mansarddächer), sonst je Bautyp: alter Kern Satteldach (15 % Krüppelwalm), Siedlung
    Satteldach (10 % Krüppelwalm, 12 % Walm), 1970er–90er Sattel-/Krüppelwalm-/Walmdach, Bungalows auch flach mit
    dunkler Blende, Neubau Zeltdach (Stadtvilla), Flachdach mit Attika, Pultdach mit hochgezogener Wand, Satteldach.
    Überstände, Untersicht, Traufbrett, Blechblenden, Abdeckbleche
  - **Gauben** nur auf Sattel- und Krüppelwalmdächern mit ausgebautem Dachgeschoss (≥ 33°, ≥ 3 m Dachhöhe, ≥ 7 m
    lang), symmetrisch (1–3), auf der Straßenseite (manchmal beidseits), nie am Schornstein: Schleppgaube (alter
    Kern, Siedlung), Satteldachgaube (1970er–90er, Kleinstadtkern), Flachdachgaube mit großem Fenster (Neubau, selten)
  - **Balkone:** Mehrfamilienhäuser an der Rückseite je Geschoss (1950er–70er Betonbrüstung, 1970er–90er Holz oder
    Stahl, Neubau Glas oder Stahl), Häuser der 1970er–90er zu 40 % ein Holzbalkon am Giebel, Neubauten zu 30 % ein
    Stahl-/Glasbalkon an der Gartenseite, Siedlungshäuser selten ein kleiner Betonbalkon
  - **Garagen:** eigener Wandstil im Fassadenshader (Stil 4/5): Tore zur Straße, Zahl nach Breite (Garagenzeilen viele,
    Neubau-Doppelgarage ein breites Tor), Holztor (alt), Schwingtor mit Sicken (1950er–90er, weiß/grau/grün/braun),
    Sektionaltor (Neubau, anthrazit/weiß); 2,6–3 m hoch; Flachdach mit Attika (Neubau), Flachdach mit Rand bzw.
    Satteldach (alt, oft 1970er–90er). Carports mit Pfosten, Gartenschuppen in Holzfarben
  - **Grundstücke** (`landscape.js` `buildVillage`, Tabelle `FENCE`): alter Kern wie bisher (Staketen-, Lattenzaun,
    Hecke); Siedlung Mauer, Jägerzaun, Hecke, Doppelstabmatte; 1970er–90er Mauer, Jägerzaun, Hecke, hinten Sichtschutz;
    Neubau meist offen, sonst Doppelstabmatte, Mauer/Gabione, Hecke; eine Farbe je Grundstück; gepflasterte Einfahrten
    an Neubauten (oft auch Nachkriegszeit), Kies am alten Haus. Neue Instanz-Formen: Doppelstabmatte, Mauer, Sichtschutz
  - **Gehsteige** (`region.js` `buildSidewalks`): an Haupt-, Neben- und Wohnstraßen innerorts (Häuser an dieser
    Seite, Ort groß genug: Hauptstraßen ab 10, Wohnstraßen ab 25 Häusern im Umkreis von 160 m), nicht an Spielstraßen,
    Wirtschaftswegen, Zufahrten, Autobahnen, Brücken und Landstraßen außerorts; 1,5–2,2 m je Straßenart, Granitbord
    12 cm, abgesenkt an Einfahrten und vor Kreuzungen, frei im Kreuzungsbereich, Schürze zum tieferen Gelände; ein
    Netz je Kachel. Spielfigur und Fußgänger stehen darauf (`walkAt`), Fahrzeuge unverändert; Bäume, Bewuchs, Zäune
    und Hecken halten Abstand, Laternen stehen auf dem Gehsteig
  - **Fußgänger:** Belebtheit je Straße (`liveliness`: Läden, Nähe zur Stadt-/Dorfmitte, Wohndichte, Schulen und
    Kirchen) und Zahl nach Gegend und Tageszeit. Gemessen (Grenze 8/11/19/23 Uhr): Innenstadt 113/150/90/45, Neustadt
    Ortsmitte 23/31/19/8, Rödental Mitte 9/11/7/3, Meeder Mitte 5/6/4/2, Dorfkern Großwalbur 4/5/3/1, Wohn- und
    Neubaugebiet 2–3/3/2/1, Weiler, Landstraße, Feld 0. Auf Straßen mit Gehsteig laufen sie darauf (13 von 15
    gemessen, die übrigen an Kreuzungen), sonst am Straßenrand
  - **Getestet:** Neubaugebiete (Unterlauter, Ebersdorf), 1970er–90er (Großheirath), Siedlung und Mehrfamilienhäuser
    (Coburg Nord), Dorfkern Großwalbur, Seßlach, Kleindorf Eckersdorf, Kreisstraße CO 4, Neustadt und Rödental Mitte;
    Innenstadt pixelgenau gegen v3.5.0 (eingefroren, ohne Figuren/Autos): 0,10–0,22 %, nur Schattenkanten; Kollision
    216 Laufproben (0 im Haus, 21 auf dem Gehsteig in richtiger Höhe), Auto fahren; keine Konsolenfehler.
    **Leistung gegen v3.5.0** (bester von 3, 1280 × 720, Stufe Hoch): Kachelaufbau Seßlach 22,8 → 24,6 ms,
    Ebersdorf 26,5 → 29,3, Unterlauter 34,8 → 41,1, Rödental 36,4 → 42,8, Neustadt 39,4 → 48,0 (+8–22 %); Bildzeit
    +0,1–1,1 ms (4,5–6,9 ms); geladene Dreiecke +2–10 %; Zeichenaufrufe +3–7 % (Neustadt 1.266 → 1.305)
  - Beim Testen behoben: Namenskonflikt `WALK` mit `player.js` (Spiel startete nicht), Rasterabfrage zählte
    Wegstücke mehrfach (Fußgänger dreifach), Einfahrt-Suche quadratisch (16 → 5 ms je Kachel), Gehsteige zwei Netze je
    250 m (Zeichenaufrufe +30 % → +3 %), Gras und Sichtschutz-Rundumzäune
- ⚠️ Grenzen v3.6.0: Dachformen ohne OSM-Angabe sind geschätzt und folgen nicht dem Luftbild auf dem Dach. Gauben und
  Balkone sitzen nicht genau vor den Fenstern des Fassadenshaders; Balkone ohne Kollision. Garagentore sind gemalt.
  Zäune sind weiter keine Hindernisse. Gehsteige nur im Umland (die Innenstadt hat Bordsteine und Gehwege aus dem
  Luftbild); keine Zebrastreifen, Kreuzungsflächen ohne Gehweg-Ecken; Autos fahren unverändert über Bordsteine.
  Weiler unter 12 Häusern je Kachel haben keine Fußgänger. Kachelaufbau +8–22 % (Abhilfe: Kachelbau im Worker,
  Phase 8). Wintergärten und Solaranlagen als Geometrie folgen später (Solaranlagen sind im Luftbild sichtbar).

- ✅ v3.5.0 (02.11.2026, Branch `grafik/regionale-architektur`): **Regionale Architektur im Landkreis, Phase 1 des
  Grafik-Fahrplans (7.1).** Bisher wurde jedes kleine Wohnhaus im Umland ein „Landhaus“ (steiles Dach, Läden,
  Sandsteinsockel, Staketenzaun) und 38 % bekamen per Zufall Fachwerk – auch in Neubaugebieten.
  - **Bautyp-Erkennung** beim Umwandeln (`tools/classify-buildings.js`, siehe 5) für alle 78.786 Umland-Häuser;
    Verteilung je Gemeinde in `recherche/bautypen-statistik.md`. Landkreis + Coburger Stadtteile: 17 % historischer
    Kern, 37 % Siedlung 1950er–70er, 24 % Einfamilienhaus 1970er–90er, 16 % Neubau ab 2000, 5 % Mehrfamilienhaus
    (Anteile der Wohnhäuser); Fachwerk an 4 % der Wohnhäuser, ausschließlich an historischen.
  - **Gestaltung je Bautyp** (`js/region.js`: `ARCH`, `ARCH_WALLS`, `ARCH_ROOF`, `eaveHeight`, `hipHouseRoof`;
    `js/world.js` `facadeShader`: Bautyp im Stil-Feld des Wandprofils): Neubau mit zwei Vollgeschossen, Satteldach 24–38°
    oder flachem Walmdach („Stadtvilla“), hellem Putz, anthrazitfarbenem Sockel, großen und bodentiefen Fenstern mit
    Anthrazit- oder Weißrahmen, Raffstores, Haustür mit Glasstreifen, flachem Vordach, selten Schornstein,
    Holz-/Anthrazit-Akzentflächen; 1970er–90er mit breiten Fenstern, Holz- oder Kunststoffrahmen, Rollläden,
    großem Dachüberstand, teils Holzgiebel; Siedlungshäuser schlicht mit kleinen Fenstern, grauem Sockel, Rollläden;
    historische Häuser wie bisher (Faschen, Läden, Sandsteinsockel, Eckquader), Fachwerk nur mit Fachwerk-Bit.
    Nebengebäude ohne Fenster und mit Garagenhöhe statt 8-m-Haus, Gewerbe-/Industriehallen und moderne Agrarhallen
    mit eigenen Farben. Gärten (`js/landscape.js`): Staketenzaun nur am alten Haus, sonst Hecke, Jägerzaun oder
    offener Vorgarten
  - **Getestet:** `convert-region.js` erzeugt ohne Erkennung die alte Datei byte-gleich; neue `data/region.js` ändert
    nur die neuen Bits (Geometrie, Typ, Höhe, Name, alte Flags, Straßen, Gelände: 0 Abweichungen); altes Spiel lädt
    die neuen Daten fehlerfrei. Innenstadt pixelgenau gegen den alten Stand (eingefrorene Zeit, ohne Figuren und Autos):
    0,04–0,17 % Kantenpixel (wie zwischen zwei Aufnahmen desselben Stands), Unterschiede nur am Horizont im Landkreis.
    Im Browser: Unterlauter, Ebersdorf, Rödental (Neubaugebiete), Coburg Nord (Siedlung), Großheirath (1970er–90er),
    Seßlach-Altstadt, Bad Rodach, Meeder, Großwalbur (historische Kerne), Industriegebiet Ebersdorf; Tag und Nacht.
    Kollision (96 Laufproben gegen Hauswände, 0 im Haus), Auto fahren, keine Konsolenfehler. Kachelaufbau 23–35 ms
    (vorher 24–39 ms), Bildzeit unverändert (4,5–6,5 ms)
  - Beim Testen behoben: Siedlungshäuser der 1930er–60er in Stadtteilen wurden zunächst als Neubau erkannt
    (Hausform jetzt stärker gewichtet, Lage und Dachfarbe in großen Siedlungskörpern schwächer); Zufallswert verlor
    bei großen OSM-Kennungen Stellen (Fachwerk war zu häufig)
- ⚠️ Grenzen v3.5.0: Die Bauzeit ist geschätzt (OSM hat im Landkreis fast keine Baujahre), einzelne Häuser innerhalb
  einer Straße können falsch liegen; graue Faserzement-Dächer der Nachkriegszeit ähneln im Luftbild Neubau-Anthrazit.
  Dachformen folgen nicht dem Luftbild (Walmdach oder Satteldach geschätzt). Garagen, Gauben, Balkone, moderne Zäune
  (Doppelstabmatten), Solaranlagen als Geometrie und detaillierte Gewerbebauten folgen in Phase 2/3. Dachfarben-Messung
  nur unter Windows (`roof-colors.ps1`).

- ✅ v3.4.0 (26.10.2026): **Fadenkreuze und Visiere** (`js/weapons.js`: `SIGHT_SVG`, `spreadNow`, `updateAimHud`, `hitMark`,
  `grenadeLaunch`/`updateArc`; `game.js`: Visier-Kamera in `aimCamera`). Siehe 3a. Getestet (Chromium): Spreizung der MP
  beim Zielen in Ruhe, nach 0,8 s Dauerfeuer und 1 s danach, Farbe über einem Passanten, Visier-Ansicht für MP,
  Schrotflinte und Sturmgewehr (Figur ausgeblendet, Sichtfeld), Treffer über das Visier, Wurfbahn der Granate.

- ✅ v3.3.0 (26.10.2026): **Waffensystem wie in GTA** (`js/weapons.js`, siehe 3 und 3a).
  - Sieben Waffen mit Magazin, Vorrat und Nachladen; Waffenanzeige mit Umriss, Name und Munition unter dem Lebensbalken,
    Schutzweste als blauer Balken. Zielen mit der rechten Maustaste: Kamera über der rechten Schulter, Fadenkreuz
    (wird bei Treffern rot), beim Sturmgewehr Zoom; die Figur hebt die Waffe (ein- bzw. beidhändig) und schaut in
    Zielrichtung. Ohne Zielen: Zielhilfe auf das nächste Ziel vor dem Spieler. Touch: Knöpfe „Schuss“ und „Waffe“.
  - Die Polizei schießt zurück (`Police`: `shootRange`, `shotDamage`, `hostileT`, `shootOfficer`, `downOfficer`,
    `knockDown`). Polizisten und Passanten haben Leben (`Pedestrians.hurt`, `knockDown`). `Vehicle.hit` zieht Schaden
    direkt ab (Kugeln, Schläger); `damage` nutzt es weiter für Aufpralle.
  - `game.js`: Maustasten als `keys.Mouse0`/`keys.Mouse2` (erster Klick fängt nur die Maus ein, nachgemachte Klicks
    nach Fingertipps zählen nicht), `aimCamera`, gemeinsame Druckwelle `blast` für explodierende Autos und Granaten (wirft
    jetzt auch Passanten und Polizisten um), `hurtPlayer` mit Grund, ohne Stoß und mit Schutzweste.
  - Getestet (Chromium, Konsole): Laden kaufen (alle Waffen, Weste), Pistole fällt einen Passanten nach 3 Treffern
    (Geld fällt), Sturmgewehr bringt ein Auto in 17 Schuss zum Brennen und Explodieren, Granate fliegt und explodiert,
    bei 3 ★ steigen Polizisten aus und schießen (13 Schüsse, 8 Treffer), erschossener Polizist → 4 ★ und eine Pistole
    am Boden, Verhaftung nimmt die Waffen. Spiellogik beim Zielen ≈ 0,2 ms pro Bild zusätzlich.

- ✅ v3.2.0 (24.10.2026): **Fahrphysik im Arcade-Stil: kein Wegrutschen mehr.** Bisher brach das Heck schon bei
  Vollgas in der Kurve aus (Power-Slide) und die Reifen griffen danach nur langsam wieder. Jetzt (`Vehicle.update`):
  Die Reifen haften normal immer (Querhaftung 3,6 × `grip` statt 2,3 ×, Querbewegung wird doppelt so schnell abgebaut),
  kein Power-Slide mehr, Rutschen gibt es nur noch mit der Handbremse (`Leertaste`); danach greifen die Reifen zügig
  wieder. Lenkung direkter (schnellerer Einschlag), bei hohem Tempo etwas weniger Einschlag, damit das Auto auf
  schnellen Straßen ruhig bleibt. KI-Autos fahren unverändert. Gemessen (Pkw, ohne Hindernisse, vorher → nachher):
  Vollgas-Kurve bei 90 km/h mit voller Lenkung max. 41° → 5° quer, Rutschzeit 2,2 s → 0 s; Slalom 4,1 s → 0 s Rutschen;
  nach dem Driften wieder gerade 0,65 s → 0,13 s; Handbremsen-Drift weiter bis ≈ 80° (gerade nach 0,5 s statt 0,9 s);
  Drehrate bei 54 km/h 65 → 81 °/s, bei 144 km/h mit leichter Lenkung unverändert ≈ 33 °/s.
- ✅ v3.1.3 (24.10.2026): **Startmenü auf dem Handy scrollbar.** `js/touch.js` hat jedes Wischen auf der Seite
  verhindert (gegen Gummiband-Scrollen und Zoomen im Spiel), deshalb ließ sich das Startfenster nicht scrollen und
  „Allein spielen“ lag unerreichbar unterhalb des Bildschirms. Jetzt dürfen Fenster mit scrollbarem Inhalt (Startmenü,
  Hilfe, Lobby, Menüs, Schnellreise-Liste) gewischt werden, im Spielbild bleibt alles gesperrt; zwei Finger werden
  weiter abgefangen. Auf Touch-Geräten stehen die Knöpfe „Allein spielen“/„Online spielen“ fest am unteren Rand des
  Startfensters. Getestet (Chromium, iPhone SE und 13, Wischen per Touch-Ereignissen): vorher kein Scrollen und Knopf
  bei y = 1087 von 568 px, jetzt scrollt das Fenster und der Knopf ist sofort sichtbar und antippbar.
- ✅ v3.1.2 (24.10.2026): **Endloser Ladebildschirm auf dem iPhone behoben.**
  - Ursache: Das Spiel brauchte beim Start mehr Speicher, als Safari auf dem iPhone einem Tab erlaubt. Gemessen
    (Chromium, iPhone-13-Emulation): ≈ 480 MB JS-Spitze beim Aufbau, ≈ 260 MB JS bleibend (davon ≈ 42 MB nur
    behaltener Quelltext der 20 MB Datenskripte) und ≈ 360 MB Grafikspeicher (4096er-Schattenkarte, Antialiasing,
    24 Luftbilder, Umland bis 2 km). iOS beendet den Tab dann; Safari lädt die Seite neu, der Aufbau beginnt von vorn
    und stürzt wieder ab: Für den Spieler steht der Ladebildschirm endlos. Dazu kamen Fehler, die den Ladetext für immer
    stehen ließen statt eine Meldung zu zeigen: `new THREE.WebGLRenderer` ohne WebGL (z. B. Blockierungsmodus) warf
    ungefangen, ein fehlendes Spielskript ebenso, und `ctx.roundRect` fehlt in Safari vor iOS 16 (Abbruch bei „Straßen bauen“).
  - Neuer Startlader `js/boot.js` (siehe 5, lädt auch PeerJS optional, `mp/`, `data/region-rural.js`): Fortschritt schon beim Herunterladen, Daten per `JSON.parse` statt als
    Riesenskript (weniger Speicher, kein behaltener Quelltext), Zeitlimits (Hinweis nach 45 s ohne Fortschritt, Abbruch
    mit Meldung nach 90 s je Datei bzw. 150 s gesamt; Luftbilder der Innenstadt 40 s, sonst gemalter Boden), verständliche
    Meldungen bei fehlendem three.js, fehlenden oder beschädigten Daten, fehlendem WebGL und verlorenem Grafikkontext,
    jeweils mit „Neu laden“ und „Leichte Grafik laden“.
  - Grafikstufe `mobil`: Pixelverhältnis höchstens 1,25, kein Antialiasing, Schattenkarte 1024, Umland bis 1,2 km
    (Bäume 700 m), Nebel ab spätestens 1,5 km, keine scharfen HD-Luftbilder; feste Geometrie und Luftbilder werden nach dem
    Hochladen auf die Grafikkarte aus dem Arbeitsspeicher entfernt. `leicht`: zusätzlich ohne LoD2-Häuser (OSM-Häuser),
    Umland bis 800 m. Die Nachbearbeitung (`js/post.js`, Taste `O`) startet auf Smartphones mit `Niedrig`, in `leicht`
    bleibt sie dort; das Pixelverhältnis wird zusätzlich begrenzt. Luftbilder des Umlands bleiben im Speicher, weil
    `js/landscape.js` sie für Bewuchs und Gehölze ausliest. Gemessen (vor dem Zusammenführen mit v3.1.1): Grafikspeicher voll 357 MB, mobil 160 MB, leicht 146 MB; JS bleibend 269/226/166 MB.
  - Desktop (`voll`) unverändert, auch der Start per Doppelklick auf `index.html`.
  - Getestet (Chromium, iPhone-Emulation und Desktop): Laden, Fahren, Schnellreise ins Umland ohne Fehler; Fehlerfälle
    three.js gesperrt, `data/region.js` fehlt (Spiel läuft ohne Umland), `js/world.js` fehlt, `data/coburg.js` beschädigt,
    kein WebGL, hängende Datei (Hinweis nach 46 s, Meldung nach 90 s), abgestürzter Start (nächster Start `leicht`).
  - ⚠️ Nicht auf einem echten iPhone getestet; die Speichergrenze von Safari hängt vom Modell ab. Reicht `mobil` auf einem
    älteren Gerät nicht, schaltet der Absturzschutz beim nächsten Start auf `leicht`.
- ✅ v3.1.2: **Neue Fahrphysik zum Driften** (Branch-Stand vom 22.10.2026, mit v3.1.2 übernommen).
  - Das Auto hat jetzt eine eigene Gierrate mit Trägheit und eine Haftgrenze der Reifen (`Vehicle.update`):
    Normales Fahren haftet, zu schnell in die Kurve schiebt das Heck leicht. Vollgas in der Kurve hält einen Drift von
    ≈ 30°, die Handbremse (`Leertaste`) lässt das Heck kommen, Gegenlenken fängt das Auto ab, ohne Gas ziehen die
    Reifen es von selbst gerade. Rutschen kostet Tempo. KI-Autos (Polizei, Rennfahrer) fahren wie bisher
  - Bremsspuren auf der Fahrbahn (Ringpuffer mit 900 Stücken, `FX.skid`), Reifenqualm und Reifenquietschen beim
    Rutschen, Handbremsen und harten Bremsen; nach einem Drift über 1,4 s zeigt eine Meldung Strecke und Dauer

- ✅ v3.1.1 (24.10.2026): Spielname wieder **„GTA Coburg“** (Fenstertitel, Logo auf Lade-, Start- und Lobby-Bildschirm,
  Willkommensmeldung, README, Serverausgabe, `package.json`).

- ✅ v3.1.0 (24.10.2026): **Online auch auf Vercel.** Auf `gta-coburg.vercel.app` kam „Keine Verbindung zum Server“,
  weil Vercel keine dauerhaften WebSocket-Verbindungen kann. Jetzt automatisch Peer-to-Peer (siehe 2), lokal bzw.
  auf Render weiter der Node-Server. Kern nach `mp/core.js` verschoben; Verbindungs-Wächter (6 s still → neu
  verbinden); Namensschild „(du bist Gastgeber)“.
  - Getestet: Node-Server weiter 27/27; im Browser mit `?server=p2p` zwei Spieler: Lobby-Liste mit Belegung,
    Gastgeber in 0,7 s, Beitritt per WebRTC in 1,2 s, Ping ≈ 10 ms, Fahren und Mitfahren, Teleport-Schummeln vom
    Browser-Gastgeber zurückgesetzt, Gastgeber schließt den Tab → anderer Spieler übernimmt in 0,9 s, Neuankömmling
    tritt beim neuen Gastgeber bei; ohne Parameter lokal weiter der Node-Server
- ⚠️ Grenzen v3.1.0: Im Peer-to-Peer-Modus prüft der Browser des Gastgebers; ihm selbst muss man vertrauen. Eigene
  (nicht feste) Lobbys sind nur per Code/Einladungslink auffindbar. Beim Gastgeber-Wechsel verschwinden abgestellte
  Netz-Autos (gefahrene werden neu angemeldet). Abhängig vom kostenlosen PeerJS-Vermittlungsdienst.

- ✅ v3.0.0 (24.10.2026): **Online-Mehrspieler.** Eigener Server ohne Abhängigkeiten (WebSocket in `server.js`),
  Lobby auf dem Startbildschirm, bis 16 Spieler je Lobby (Details: 3a „Online“, 5 `mp/…`, `js/net.js`).
  - Eigene Figur und eigenes Auto rechnet weiter das eigene Spiel (keine Eingabeverzögerung), der Server prüft und
    verteilt; andere werden 110 ms verzögert gleitend dargestellt
  - Eingebaut in `game.js`: `net`-Schnittstelle, Mitfahrer-Modus (`ride`: Kamera, Tacho, Aussteigen mit E auf der
    Beifahrerseite), fremde Autos in `allCars`/`enterable`/Verkehrs- und Fußgänger-Hindernissen, `collideCars`
    schiebt fremde Autos nicht, Explosion fremder Autos (Druckwelle auf eigene Figur/Auto), Teleport-Meldung bei
    Schnellreise/Neustart/Zurücksetzen, `N`/`K` gehen an die Lobby, Schlafen ohne Zeitraffer, Eingaben in Textfeldern
    sind keine Spieltasten mehr; Touch: 💬 und 👥
  - Getestet: `node tools/mp-test.js` 27/27 (Beitritt, Code, Doppelname, Sichtbarkeit, Autos, Mitfahren, Besitzwechsel,
    Garagenauto abgeschlossen, Explosion, Chat ohne HTML, Wetter, Speedhack → 7 Korrekturen + Rauswurf, Flutbremse,
    Verlassen); im Browser zwei echte Spieler + zwei Bots: Lobby, Einladungslink, Schnell beitreten, gegenseitig
    sehen, Mitfahren in beide Richtungen, Auto des anderen übernehmen, Explosion, Chat, Wetter-Sync, Spielerliste,
    Teleport-Schummeln zurückgesetzt, Server-Neustart → automatisch wieder verbunden; Lasttest 15 Bots: ≈ 21 KB/s je
    Spieler, Momentaufnahmen alle 50 ms (95 % ≤ 66 ms), Darstellung der Mitspieler < 0,01 ms pro Bild, keine Fehler
  - Beim Testen behoben: doppelte Wiederverbindungs-Kette (doppelter Beitritt), Server lauschte unter der Vorschau auf
    allen Adressen (jetzt nur mit `--lan`/`--public`), zu kleine Namensschilder, Wracks fremder Autos ohne Kollision
- ⚠️ Grenzen v3.0.0: Verkehr, Fußgänger, Polizei und Rennen sind je Spiel eigen (andere sehen deine Sterne, aber
  nicht deine Streifenwagen; KI-Autos stehen bei jedem anders). Bewegung ist „Client rechnet, Server prüft“: Tempo
  und Teleports sind geschützt, Geld/Leben nicht (betrifft nur den eigenen Spielstand, es gibt keinen Handel und
  keinen PvP-Schaden außer Anfahren). Wer angefahren wird, entscheidet sein eigenes Spiel. Kein öffentlicher Server
  vorkonfiguriert: Der Render-Dienst muss einmal mit dem eigenen Konto angelegt werden.

- ✅ v2.6.1 (23.10.2026): **Brücken über Wasser, nichts mehr auf der Fahrbahn** (vor dem Multiplayer-Einbau).
  - Ursache Wasser auf der Straße (Viktoriastraße/Alexandrinenbrücke der Lossaustraße): Fahrbahnen lagen auf dem
    ausgehobenen Flussbett-Gelände (12,5-m-Raster) und sanken unter den Wasserspiegel. Jetzt liegen Fahrbahnen auf dem
    Gelände ohne Bett (`World.roadHeightAt`, im Umland `heightAt0`), mit Böschung (`bankSkirt`) wo das Ufer tiefer liegt
  - Brücken (OSM `bridge`) über Wasser werden echte niedrige Brücken (`initLowBridges` in world.js, `B.low` in
    region.js): leicht gewölbte Platte zwischen den Enden, darunter wird das Bett ausgehoben, Sandsteinbrüstung bzw.
    Stahlgeländer bei Fußgängerbrücken, Widerlager (`lowBridgeParts` in water.js); Autos, Figuren und Fußgänger laufen
    auf der Platte (`groundAt`), Brüstung ist Hindernis. Innenstadt 23, Umland 240 Brücken
  - Wasserspiegel von Flüssen und Wasserflächen höchstens auf Uferhöhe (kein schwebendes Wasserband mehr)
  - Ursache Objekte auf der Fahrbahn (B 289 u. a.): Mittelleitplanke auf allen Straßen mit Gegenverkehr ab 10 m
    (70 Abschnitte) → entfällt, doppelte durchgezogene Linie; unsichtbare Leitplanken-Kollision in Orten → nur noch wo
    sichtbar; Bäume prüften nur Straßen der eigenen Kachel → `Region.nearRoad` sucht im ganzen Netz; OSM-Einzelbäume,
    Laternen, Bänke, Kübel und Café-Tische (außer in Spielstraßen) werden von Fahrbahnen weggerückt bzw. weggelassen
  - Getestet: Alexandrinenbrücke, Mohrenstraße, Fußgängersteg, Rosenauer Straße (Itz), B 303, B 289; Fahrt mit
    90 km/h über die Brücke; Prüfskript über 10 Gebiete: 0 Leitplanken/Bäume auf Fahrbahnen, Innenstadt 0 Hindernisse;
    keine Fehler. Kachelaufbau ≈ 26 statt 24 ms (Wasserspiegel)
- ⚠️ Grenzen v2.6.1: Wenig Durchfahrtshöhe unter niedrigen Brücken (das EU-DEM legt Flüsse fast auf Straßenhöhe);
  Brücken ohne Pfeiler; Einfahrten zu Wegen außerhalb des Straßennetzes (Tankstellen) sind nicht in Leitplanken offen.

- ✅ v2.6.0 (23.10.2026): **Fenster passen in die Fassade, Landhäuser im Stil oberfränkischer Dörfer.**
  - Ursache der abgeschnittenen Fenster: Das Fensterraster lief starr ab dem tiefsten Geländepunkt des Hauses in
    12,8 × 12,4-m-Kacheln über jede Wand, ohne Dach- und Giebelkanten, Hang, Wandbreite oder Hausecken zu kennen.
    Jetzt trägt jede Wand ein **Wandprofil** als Vertex-Attribut (`aProfA/B/C`, Int16, gebaut in `Bucket.tri` mit
    `rectProfile` bzw. `polyProfile`): linke und rechte Kante, Oberkante als Linienzug links – First – rechts (aus dem
    LoD2-Umriss in 25 Stichproben, so abgesenkt, dass er nie über der echten Kante liegt), Unterkante, Boden an der Wand
    (höchstes Gelände entlang der Wand), Stil und Türfeld
  - Stadt (Stil 0): Achsen werden auf ganze Achsen über die Wandbreite verteilt (symmetrisch), Geschosse bis zur Traufe
    eingepasst (2,6–4,2 m), Geschossreihen beginnen am Boden der jeweiligen Wand. Ein Fenster erscheint nur, wenn
    Gewände und Sohlbank ganz in der Wand liegen: unter Trauf-/Giebelkante (30 cm Abstand), über dem Boden und der
    Unterkante, nicht über die Hausecke. Giebel bekommen so von selbst weniger Fenster nach oben hin; schmale
    Wandstücke bleiben ohne Fenster. Gesims nur unterhalb der Traufe, Schaufenster nur unter der Traufe
  - Landhaus (Stil 1/2, `RURAL_HOUSES` im Umland bis 300 m² und 14 m): Traufhöhe ein-, eineinhalb- oder zweigeschossig,
    steiles Satteldach (40–52°) mit Dachüberstand an Traufe und Ortgang, Untersicht und Stirnbrettern, Schornstein
    (verputzt oder Ziegel) auf dem First; Giebelwände mit Dreiecksprofil und Giebelfenstern; Walmdach bei anderen
    Grundrissen. Fenster in Feldern zu ≈ 3,1 m, leicht versetzt, einzelne Felder leer, Größe je Haus verschieden,
    Erdgeschoss größer als Obergeschoss, Giebelfenster kleiner; Faschen um die Fenster, Sohlbank aus Sandstein,
    Fensterkreuz, Glas mit Tiefe; Fensterläden (grün, braun, graublau) an knapp der Hälfte der Häuser;
    **Haustür** an der Wand zur Straße mit Füllungen, Oberlicht, Vordach und Stufe; Sandsteinsockel (gelb oder rot)
    mit Fugen, Eckquader an manchen Häusern; Fachwerk nur noch an Landhäusern, im Obergeschoss und Giebel, mit
    Ständern neben den Fenstern und Streben in fensterlosen Feldern; nachts einzelne erleuchtete Fenster
  - Getestet im Browser: Markt (Stadthaus-Giebel: Fenster folgen der Dreiecksform), Altstadt-Dächer von oben,
    Spitalgasse, Albertinum am Hang (10 m Höhenunterschied), Beiersdorf, Wohlbach, Neustadt; 60 Bilder/s, keine Fehler
- ⚠️ Grenzen v2.6.0: LoD2-Wände mit Stufen in der Oberkante bekommen ein vorsichtiges Profil (unter der niedrigsten
  Stelle), dort fehlen dann manche Fenster. Gauben und Dachfenster gibt es nicht. Landhaus-Erkennung nach OSM-Typ und
  Größe, nicht nach echtem Baustil. Die Innenstadt-Fassaden bleiben beim gemeinsamen Fenstermuster.

- ✅ v2.5.0 (23.10.2026): **Ländliche Gebiete wie echte Landschaft.** Neues Modul `js/landscape.js`.
  - **Boden**: Statt flachem Luftbild mischt der Geländeshader echte Materialien nach den OSM-Flächen (Acker, Wiese,
    Wald) mit unregelmäßigen Rändern: Gras mit Halmen und trockenen Flecken, Ackerboden mit Erdkrumen und Steinchen,
    Waldboden mit Laub, Nadeln und Zweigen. Das Luftbild bleibt als unscharfe Farbquelle (echte Felderteppiche bleiben
    sichtbar) und bestimmt die Ackerart: grün = Saat in Reihen, braun = gepflügt mit Furchen, gelb = Stoppeln.
    Reihenrichtung je Feld entlang der längsten Feldkante, Fahrgassen alle 20 m, Feldraine an den Feldgrenzen.
    Texturen werden doppelt (gedreht, anderer Maßstab) gelesen, damit keine Kachelung zu sehen ist
  - **3D-Bewuchs** um den Spieler (bis 88 m, Instanzen in Zellen): Grasbüschel, Getreide in den Saatreihen,
    Wiesenblumen, Farn im Wald; wiegt sich im Wind, sinkt am Rand weich in den Boden; Farbe aus dem Luftbild
  - **Gelände**: Kleinrelief (sanfte Wellen bis ≈ ±1,8 m) im offenen Land, läuft an Straßen und zur Innenstadt aus
  - **Wälder**: dichter (1 Baum je 115 m²), Nadelbaum-Anteil je Waldstück 15–85 %, Baumgrößen von jung bis alt,
    Waldränder mit dichten Büschen und Jungbäumen, Unterholz. Ferne Wälder (ohne gebaute Bäume) als Kronendach-Hülle mit
    Kronenbuckeln, dadurch bewaldete Hügel bis an den Sichtrand
  - **Hecken und Feldgehölze aus dem Luftbild**: dunkelgrüne Flecken außerhalb von Wald, Häusern, Straßen und Wasser
    werden zu Büschen (Hecken) und Bäumen (größere Flecken), genau dort, wo sie wirklich stehen
  - **Feldwege, Hecken, Baumreihen aus OSM** (neu geladen mit `tools/fetch-region-rural.js`): Wege als Bänder mit zwei
    Fahrspuren und Grasnarbe (Erdweg), Schotter mit grasiger Mitte oder schmalem Asphalt; Hecken als dichte Buschreihen,
    Baumreihen alle ≈ 8 m. Bewuchs und Bäume halten die Wege frei. Stand: Teil der Gebiete geladen (siehe Grenzen)
  - **Dörfer**: Gärten um Wohnhäuser (Zaun zur Straße mit Tor, Kieseinfahrt zum Haus, an den anderen Seiten Hecke oder
    Lattenzaun, Zäune nur bis zur Hälfte zum Nachbarhaus), Obstbäume und Büsche im Garten, Rundballen an Scheunen;
    **Fachwerk** (Schwelle, Rähm, Riegel, Ständer, Streben; dunkelbraun oder ochsenblutrot, weiße Gefache) an etwa einem
    Drittel der Häuser im Umland (Erdgeschoss und erstes Obergeschoss)
  - Detailstufen: Laubbäume, Büsche, Nadelbäume und Stämme nah detailliert, ab ≈ 230 m grob (Stämme ohne Äste, Nadelbäume
    aus zwei Kegeln, Busch als ein Ballen); dazu weniger Dunst bei klarem Wetter
  - Getestet im Browser: Meeder (Acker mit Furchen bis zum Horizont, Hecken am Feldrand), Wiesenfeld, Feldweg im
    Süden, Waldrand bei Tiefenlauter, Lautertal von oben, Beiersdorf (Gärten, Zäune, Fachwerk), Fahrten nach Neustadt,
    Rödental, Seßlach, Bad Rodach; keine Fehler. Kachelaufbau ≈ 14 ms, Bäume ≈ 4 ms je Kachel. Bei ≈ 1930 × 1310 Pixeln
    60 Bilder/s im Lautertal, ≈ 4,3 Mio. Dreiecke und ≈ 700 Zeichenaufrufe pro Bild (vor den Detailstufen 21,8 Mio.)
- ⚠️ Grenzen v2.5.0: Feldwege, Hecken und Baumreihen aus OSM sind seit 23.10. vollständig geladen (60 Stücke). Hecken, Zäune und Bewuchs sind keine Hindernisse. Die Gärten sind geschätzt
  (keine Flurstücke), Fachwerk sitzt auch an manchen größeren Häusern. Die Kronendach-Hülle springt beim Bau der Bäume
  (≈ 1,1 km) auf echte Bäume um. Die Innenstadt (Festungsberg, Hofgarten) nutzt noch den alten Boden.

- ✅ v2.4.0 (23.10.2026): **Grafik realistischer, Stil GTA IV.** Baut auf dem Zwischenstand v2.2.0 vom 21.10. auf.
  - **Nachbearbeitung** (`js/post.js`): HDR-Bild mit 4× MSAA, Umgebungsverdeckung (SSAO: Kontaktschatten unter Bänken,
    an Hauskanten, unter Autos), Luftperspektive mit Höhennebel und warmer Streuung zur Sonne (ersetzt den linearen
    Nebel), Bloom (Sonne, Laternen, Scheinwerfer, beleuchtete Fenster), ACES-Tonwertkurve, Farbkorrektur wie GTA IV
    (leicht entsättigt, warme Lichter, kühle Schatten, S-Kurve), Vignette, Körnung gegen Farbstufen
  - **Qualitätsstufen** mit Taste `O` (Ultra, Hoch = Standard, Mittel, Niedrig ohne Nachbearbeitung; im Browser
    gespeichert, Schlüssel `gta-coburg-quality`) und **dynamische Auflösung**, die bei Ruckeln bis auf 60 % heruntergeht
  - **Tageszeit**: Uhr mit wanderndem Sonnenstand (1 Spielstunde = 1 Minute), Morgen- und Abendrot mit warmem, flachem
    Licht und langen Schatten, Dämmerung; Nacht mit Mondlicht und orangem Stadtschein am Horizont. `N` ist jetzt ein
    Zeitraffer bis 22 bzw. 9 Uhr, Lichter und Stadtleben folgen der Uhr. Uhrzeit und Wetter oben rechts im HUD
  - Ausgangsbasis vom 21.10.: Himmelskuppel mit Wolken, Wetter (`K`), Regen, nasse Straßen mit Pfützen, Umgebungsbild
    für Spiegelungen, Fassaden mit Gewänden und Gesimsen, Straßen mit Asphaltstruktur und Bordsteinen, gerundete Autos
  - **Fassaden**: Normal Map aus einem Höhenfeld (Gewände 2 cm vor, Fensterbank 4 cm, Putzstruktur), **Fenstertiefe**
    per Parallaxe (Glas 22 cm hinter der Wand, je nach Blickwinkel sieht man die Laibung), je Haus andere Achsbreite
    (2,9/3,2/3,6 m) und Geschosshöhe (2,9/3,1/3,45 m), nachts Widerschein der Laternen unten an den Wänden
  - **Dächer**: Ziegelreihen im Shader über dem Luftbild (Pfannen mit Wellen, Schatten unter jeder Reihe,
    Farbschwankung je Ziegel, Relief über die Normale), kräftigere Ziegelfarbe, Moosflecken; steile Flächen nehmen die
    unscharfe Mittelfarbe statt des verschmierten Fotos; Flachdächer mit Kieskörnung. Gilt in Stadt und Landkreis
  - **Bäume**: Kronen aus 26–46 Blattbüschel-Karten (Laubtextur aus der Leinwand, mit Zweigen) um einen dichten Kern,
    runde Schattierung, weiche Kanten (Alpha-to-Coverage), wiegen sich im Wind; Stamm mit Ästen; Nadelbäume mit
    Nadeltextur und zerzausten Zweigspitzen. **Detailstufen**: Blattkarten nur bis ≈ 230 m (Gruppen von 250 m),
    weiter weg eine grobe Laubhülle
  - **Figuren**: Spieler, Polizisten und alle Passanten aus abgerundeten, sich verjüngenden Teilen statt Quadern, mit
    Schuhen, Händen, Hals, Nase, Augen und Mund
  - **Nacht**: Laternen als Natriumdampflicht (orange, Lichthof durch Bloom), hellere Nacht (Mondlicht, Belichtung),
    Schaufenster gedämpft
  - **Wetter**: Nebel dichter, der Himmel verschwindet im Dunst; Regen feiner und dichter
  - Boden: Das Detailrauschen erkennt Wiese (Grashalme, trockene Stellen) und Pflaster/Asphalt (Körnung) an der Fotofarbe
  - Getestet im Browser: Bahnhof, Markt (Tag, 19:20 Abendrot, 22:30 Nacht, Regen, Nebel), Spitalgasse, Fassade aus
    der Nähe (Laibung sichtbar), Dächer von oben, Bäume, Spieler aus der Nähe, Villa (Innenraum), Zeitraffer `N`,
    alle vier Qualitätsstufen mit `O`, Rödental; keine Fehler in der Konsole. Bildrate: bei ≈ 1930 × 1310 Pixeln
    (Stufe Hoch mit MSAA, SSAO und Bloom) weiter 60 Bilder/s, auch in Rödental; dort ≈ 3,2 Mio. Dreiecke und ≈ 800
    Zeichenaufrufe pro Bild (ohne Baum-LOD waren es ≈ 7 Mio.)
- ⚠️ Grenzen v2.4.0: Der Boden im Landkreis bleibt unscharf, weil dort nur Luftbilder mit 1,9 m pro Pixel vorliegen
  (bayerischer Dienst gesperrt). Fassaden haben weiter ein gemeinsames Fenstermuster (variiert in Maß, Farbe, Rahmen,
  Gesimsen, Vorhängen), keine Balkone, Gauben oder Dachüberstände. Gesichter sind einfach (Augen, Nase, Mund aus
  Formen). Die Uhr steht in Innenräumen still. Gemessen nur auf diesem Rechner; auf schwachen Grafikkarten Stufe
  Mittel oder Niedrig wählen (die dynamische Auflösung hilft automatisch).
- ✅ v2.3.0 (22.10.2026): **Robustere Autos, Leitplanken, Brücken über Straßen.**
  - Autos halten viel mehr aus: Rempler bis ≈ 25 km/h kosten nichts, ein Frontalaufprall mit 100 km/h etwa ein
    Fünftel (vorher fast zwei Drittel). Explosionen beschädigen Autos in der Nähe weiterhin stark
  - Große Straßen im Umland (Autobahn, B 4, B 303, B 89, B 289 …): durchgezogene Randlinien; Leitplanken mit Pfosten
    an beiden Seiten (Bundesstraßen der Klasse `primary` nur außerhalb der Orte), an Kreuzungen und Einmündungen offen;
    zweibahnige Abschnitte haben damit eine Leitplanke im Mittelstreifen, breite Straßen mit Gegenverkehr eine
    Mittelleitplanke, schmalere eine doppelte durchgezogene Mittellinie, Richtungsfahrbahnen eine Spurtrennung
  - Leitplanken und Brückenkanten halten nur Autos auf und nur auf ihrer Höhe (`Region.collide` mit Höhe `y`): Wer
    unter einer Brücke durchfährt, prallt nicht an deren Geländer ab
  - Brücken über Straßen (78 im Landkreis) liegen jetzt 6,2 m über der Straße darunter. Die anschließenden Straßen
    steigen als Rampen mit höchstens 7 % an (Stützmauern, ab 1,1 m Höhe mit Brüstung); Widerlager an den Brückenenden.
    Markierungen liegen auch auf Brücken und Rampen. Der Verkehr bremst nicht mehr für Autos auf einer anderen Ebene
  - Nur im Umland: die Innenstadt (`world.js`) hat weiter ihre flachen Brücken und keine Leitplanken
- ✅ v2.2.1 (22.10.2026): **Sechs neue Automodelle, kein Blitzen mehr.**
  - Neue Modelle mit eigener Karosserie und eigenen Fahrwerten: Kleinwagen (€ 1.100), Kombi (€ 2.900), Kleinbus
    (€ 3.400), Pick-up mit Ladefläche (€ 4.200), Geländewagen mit Dachreling (€ 5.600), offenes Cabrio (€ 6.900).
    Alle im Autohaus kaufbar und in der Garage, außerdem fahren sie im Verkehr mit (und lassen sich klauen)
  - Die Seitenansichten im Autohaus und in der Garage werden jetzt aus dem Seitenprofil der 3D-Modelle gezeichnet
  - Zu schnelles Fahren an einer Streife vorbei löst keine Fahndung mehr aus
- ✅ v2.2.0 (21.10.2026): Zwischenstand der Grafik (Himmel, Wetter, Fassaden-, Straßen- und Autodetails); fertig in v2.4.0, siehe dort

- ✅ v2.1.0 (21.10.2026): **Wasser, Talbrücken, Leben in den Orten, schärfere Luftbilder.**
  - Echtes Wasser in Stadt und Landkreis: ausgehobenes Bett, Wasseroberfläche mit Wellen, Ufer als Hindernis
  - Hochbrücken (A 73 Itztal, B 4) mit gerader Fahrbahn, Brüstung und Pfeilern; befahrbar oben und unten
  - Orte im Landkreis mit Laternen, Ladenschildern, begehbaren Lokalen und Fußgängern
  - Schärfere Luftbilder (1 m pro Pixel) in der Nähe des Spielers, wo vorhanden
  - Getestet im Browser: Neustadt (46 Fußgänger, Lokale wie Mega-Döner, Café-Bistro Marktbäckerei, Buchhandlung
    Stache), Rödental nachts, Fahrt über die 857 m lange A-73-Brücke (bis 13 m über dem Tal, ohne Hänger),
    Itz bei Niederfüllbach und in der Innenstadt: an 17 von 17 Prüfstellen kein Durchlaufen; 3,7 ms pro Bild in Rödental
- ⚠️ Grenzen v2.1.0: Der bayerische Luftbilddienst (geodaten.bayern.de) hat nach dem Massendownload für v2.0.0 den
  Zugriff gesperrt („aus sicherheitstechnischen Gründen nicht verfügbar“); die scharfen Bilder gibt es deshalb erst
  im Thüringer Grenzgebiet. Laternen im Umland sind kein Hindernis. Fußgänger im Umland nur auf Ortsstraßen.
  Schwimmen gibt es nicht (Wasser schiebt zurück). Nur Brücken, die in OSM als Brücke eingetragen sind und
  mindestens 1,5 m über dem Gelände liegen, bekommen ein Bauwerk.

- ✅ v2.0.0 (21.10.2026): **Der ganze Landkreis Coburg.**
  - Umland in Kacheln mit echtem Gelände, Luftbildern (Bayern und Thüringer Grenzgebiet), allen Straßen von der A 73
    bis zur Wohnstraße und 78.786 Häusern aus OSM; Bäume in Wäldern, Parks und Streuobstwiesen
  - Verkehr, Polizei und Navigation auf dem Netz des ganzen Landkreises (1.899 km), Tempo nach `maxspeed`
  - 10 neue Rennen durch den Landkreis (zusammen 14), darunter der „Große Preis des Landkreises“ über 50 km
  - Lackierereien in Rödental, Neustadt, Bad Rodach, Ebersdorf, Seßlach; Autohändler in Neustadt, Ebersdorf, Untersiemau
  - Ortsanzeige mit Ortsnamen, Schnellreise zu 18 Orten und Sehenswürdigkeiten, Karte bis zum ganzen Landkreis
  - Getestet im Browser: Laden ohne Fehler, Kaltenbrunn, Rödental und Neustadt (Marktplatz) aus der Luft und von der
    Straße, alle 14 Rennen werden gebaut, KI-Gegner fahren die Rosenau-Rallye, Karte, ≈ 10 ms pro Bild
- ⚠️ Grenzen v2.0.0: Häuser im Umland stammen aus OSM (keine LoD2-Dachformen), die Fassaden sind erfunden. Luftbilder
  haben 1,9 m pro Pixel (aus der Nähe unscharf, Dächer blass). Brücken und Autobahn folgen dem Gelände (keine Talbrücken).
  Fußgänger, Laternen und Läden gibt es nur in der Innenstadt; ferne Bäume fehlen (nur Luftbild). Der „Große Preis“
  dauert ≈ 20 Minuten. Ein Durchspielen mit Tastatur steht noch aus (getestet mit Skripten).

- ✅ v0.1.0 (20.10.2026): spielbare erste Version.
  - Echte Coburger Innenstadt mit Gelände, Gebäuden, Straßen, Flüssen (Itz), Gleisen, Parks, Wald und Bäumen
  - Laufen (rennen, springen) und Autofahren (Driften, Steigungen), Ein-/Aussteigen, KI-Autos übernehmen
  - KI-Verkehr mit 34 Autos rund um den Spieler
  - Minikarte, Stadtplan mit Schnellreise, Straßenname im HUD, Tacho, schwebende Ortsschilder
  - Tag/Nacht mit leuchtenden Fenstern, Sternenhimmel und Scheinwerfern; Motor- und Hupenton
- ✅ Getestet im Browser: Laden ohne Fehler, ≈ 60 Bilder/s, Fahren durch Herrngasse/Theatergasse/Goethestraße,
  Driften, Wandkollision und Entlangrutschen, Laufen durch die Spitalgasse, Schnellreise zur Veste, Nachtmodus.
- ⚠️ Bekannte Grenzen:
  - Brücken und Tunnel liegen flach auf dem Gelände.
  - ~~Komplexe Bauten (Veste, Kirchen) sind nur einfache Blöcke; Gebäude ohne Höhenangabe haben geschätzte Höhen.~~
    Gelöst in v0.3.0 durch LoD2.
  - Der KI-Verkehr hält nicht an Ampeln oder Vorfahrtsregeln und fährt auch durch enge Altstadtgassen.
  - Am Smartphone fehlt eine Touch-Steuerung.

- ✅ v0.2.0 (20.10.2026): realistischere Stadt durch Luftbilder.
  - Echte Luftbilder als Boden: Pflaster des Marktplatzes, Gehwege, Gärten, Wald am Festungsberg
  - Jedes Dach trägt sein echtes Luftbild (Ziegelfarbe, Gauben, Solaranlagen)
  - Walmdächer für Altstadt- und Wohnhäuser statt Flachdächern (Grundriss nach innen versetzt; fällt bei schwierigen
    Grundrissen auf ein Flachdach zurück); Flachdächer aus OSM (`roof:shape=flat`) bleiben flach
  - Türme bekommen Spitzhelme; Türme mit pauschal 40 m in OSM werden auf 26 m begrenzt (Veste)
  - Sonne aus Südsüdost wie in den Luftbildern, damit 3D-Schatten und Fotoschatten zusammenpassen
- ✅ Getestet im Browser: alle 24 Kacheln laden, keine Fehler, weiter ≈ 60 Bilder/s, Tag und Nacht.
- ⚠️ Grenzen der Luftbilder: Hohe Gebäude sind im Foto leicht gekippt, deshalb sieht man neben manchen Häusern Teile
  von Dächern auf dem Boden. Geparkte Autos und Fotoschatten sind ins Bild „eingebrannt“. Aus Fußgängersicht ist das
  Foto etwas unscharf (0,6 m pro Pixel). Die Fassaden sind weiterhin erfunden, weil Luftbilder sie nicht zeigen.

- ✅ v0.3.0 (20.10.2026): echte 3D-Gebäude.
  - 11.459 Gebäude aus den amtlichen LoD2-Modellen: echte Höhen, Sattel-, Walm-, Pult- und Flachdächer und
    Türme, wie sie vermessen sind. Schloss Ehrenburg mit Innenhof, St. Moriz mit Doppeltürmen,
    die Veste mit Fürstenbau, Hohem Haus, Rotem und Blauem Turm
  - Dächer weiter mit Luftbild, Wände mit Fenstern (nachts beleuchtet); Namen aus OSM (Ortsanzeige im HUD)
  - ≈ 160 Gebäude, die in LoD2 fehlen oder über den Kartenrand reichen, kommen weiter aus OSM
  - Quellenangabe für LoD2 im HUD
- ✅ Getestet im Browser: Laden ohne Fehler, Altstadt, Ehrenburg und Veste aus der Luft und auf Straßenhöhe,
  Kollision und Herausschieben aus Hauswänden, Nachtmodus, Rückfall auf OSM-Häuser ohne `data/lod2.js`.
  Renderzeit 3–6 ms pro Bild (bis 1,4 Mio. Dreiecke, 200–1.400 Zeichenaufrufe), also Luft für 60 Bilder/s.
  Aufbau der Gebäude beim Laden ≈ 0,5 s.
- ⚠️ Grenzen von LoD2: Fassaden, Fenster und Wandfarben sind weiter erfunden (LoD2 hat keine Fassadentexturen).
  Dachüberstände, Balkone und Gauben-Details fehlen. Weil das Gelände (EU-DEM) ungenau ist, stehen Häuser einzeln
  auf dem Spielgelände; Treppen und Stufen zwischen Nachbarhäusern am Hang sind daher nicht ganz echt.

- ✅ v1.5.0 (21.10.2026): **Restaurant BARCELONA** (Ernstplatz 1, Tapas) nach Fotos nachgebaut (`buildTapas`,
  `recherche/referenz-coburg.md`): Sandsteinquader mit Strahlern, Rundbogen zum Kaminzimmer mit Feuer, Holztische,
  Wandbank, Bar mit Weinregal und Serranoschinken, Tapas auf den Tischen (Gambas, Champiñones, Garnelenteller, Brot mit
  Alioli, Rotwein). Speisekarte mit 13 spanischen Gerichten und Getränken (Preise geschätzt). Draußen Biergarten mit
  acht Holzgarnituren, roten Kissen und bordeauxroten Schirmen, rotes Schild „BARCELONA“ über der Tür. Vor dem Eingang
  steht **Hugo** (blond, rotes Hemd) und winkt; sein Name schwebt über dem Kopf (Schild auch aus der Nähe sichtbar:
  neue Label-Optionen `near`, `minScale` in `ui.js`). Getestet im Browser: Biergarten, Hugo mit Namen, Innenraum,
  Bestellung (Gambas: Leben +35, Geld −9,90 €); keine Fehler.

- ✅ v1.4.2 (21.10.2026): Pfandsammler schneller (3,5 m/s, weiter langsamer als der Spieler) und mit Greifzange in der
  linken Hand (Alustange, gelber Griff, Zange; beim Laufen schräg nach vorn, am Eimer hochgehoben und stochernd).
  Drei weitere Schulhöfe: Gymnasium Casimirianum (Gymnasiumsgasse), Ernestinum (Untere Realschulstraße) und
  Alexandrinum (Seidmannsdorfer Straße), Lage nach Google Maps. Getestet im Browser: Zange beim Laufen und im Eimer,
  alle neun Höfe mit Kindern, Ball und Tischtennis; keine Fehler.

- ✅ v1.4.1 (21.10.2026): **Mehr Leben** (`js/townlife.js`).
  - **Pfandsammler** auf dem Marktplatz: grauhaariger Mann in olivgrüner Jacke mit blauer Tasche voller Flaschen.
    Er eilt mit 2,6 m/s (Spaziergänger 1,1–1,6, Spieler 4,2) von Mülleimer zu Mülleimer (14 Eimer rund um den Markt,
    vier davon neu), kramt jeweils ein paar Sekunden und läuft zum nächsten.
  - **Schulhöfe** an sechs Schulen (Gymnasium Albertinum, Rückert-, Heiligkreuz-Mittelschule, Lutherschule, Berufsschule,
    Regiomontanus-FOS): Hof aus OSM oder die größte freie Fläche neben der Schule (höchstens 30 m entfernt). Dort
    spielen Kinder Fußball (Ball rollt, wird geschossen, prallt am Rand ab), Fangen, stehen in Grüppchen, spielen
    Tischtennis an einer Platte; eine Lehrkraft hat Aufsicht. Schild „Pause auf dem Schulhof“. Nachts sind die Höfe leer.
  - Bewegt wird nur im Umkreis von 260 m um den Spieler; gezeichnet über die Fußgänger-Instanzen (`maxDrawn` 330).
  Getestet im Browser: Pfandsammler läuft und hält an den Eimern, Kinder auf Rückert-Mittelschule und Lutherschule,
  Ball bewegt sich, Tag/Nacht blendet die Kinder aus und ein; keine Fehler in der Konsole.
- ⚠️ Grenzen v1.4.1: Kinder und Pfandsammler weichen Autos und anderen Fußgängern nicht aus und können nicht
  angefahren werden; der Hof des Albertinum ist klein (OSM-Fläche fast ganz bebaut).

- ✅ v1.4.0 (21.10.2026): **Läden und Lokale zum Hineingehen** (`js/venues.js`). Neun echte Orte haben eine Tür an
  der Fassade unter ihrem Ladenschild (orange bzw. pinke Markierung auf Minikarte und Stadtplan, Schild „F betreten“):
  - Dönerläden Stadt Döner, Umut’s Döner Kebab, Coburger Kebaphaus: Döner, Dürüm, Döner-Teller, Lahmacun, Pommes, Ayran
  - Ratskeller (Gewölbekeller), Gasthaus Goldenes Kreuz (Holzbalken, Bleiglasfenster), Café Pfannküchle: fränkische
    Gerichte, Kuchen, Kaffee
  - H&M (Kleidung kaufen und sofort anziehen, wird gespeichert), Müller (Pflaster, Verbandskasten, Getränke),
    Thalia (Bücher mit kleinen Texten)
  Essen füllt das Leben auf. Bestellen an der Theke mit `E` oder überall drinnen mit `F`. Die Einrichtung folgt Fotos
  der echten Räume (`recherche/referenz-coburg.md`, Abschnitt 7). Geld ist jetzt auf den Cent genau.
  Getestet im Browser: alle neun Räume betreten und angesehen, Döner bestellt (Leben 40 → 85, Geld −7,50 €), Hemd bei
  H&M gekauft (Farbe der Figur wechselt, im Spielstand), Hinausgehen an die richtige Tür; keine Fehler in der Konsole.
- ⚠️ Grenzen v1.4.0: Gäste und Personal stehen still; Umut’s und Kebaphaus teilen sich den Grundriss von Stadt Döner;
  die Räume sind nicht so groß oder so geschnitten wie die echten; Essen hat keine Animation.

- ✅ v1.3.1 (21.10.2026): **Wahrzeichen genauer.** Die LoD2-Formen von Spitaltor, Judentor, Ketschentor und Rathaus
  bekommen echte Farben statt Fensterraster und Luftbild (`LANDMARK_LOD2` in `world.js`): Tortürme in grauem
  Sandstein mit Schieferhauben, Ketschentor oben ockergelb, Rathaus-Türmchen mit grüner Kupferhaube. Dazu
  (`CityProps.landmarks`): dunkle Torbögen und Uhren (zehn nach zehn) auf beiden Straßenseiten der Tore, die beiden
  ochsenblutroten Eckerker des Stadthauses zum Markt mit weißen Bändern, Fenstern und Schieferhelm.
  Getestet im Browser: Spitaltor aus der Spitalgasse, Ketschentor aus der Ketschengasse, Stadthaus und Rathaus vom Markt.
- ⚠️ Grenzen v1.3.1: Die Torbögen sind aufgemalt, durchfahren kann man die Tore weiterhin nicht; die Hauben haben die
  LoD2-Form (eckig statt Zwiebel); das Rathaus hat noch keine blauen Wandfelder und das Stadthaus keine roten
  Fensterrahmen.

- ✅ v1.3.0 (21.10.2026): **Echte Ladenschilder.** 332 von 345 Läden und Lokalen (OSM, 27 per Google Maps geprüft,
  geschlossene entfernt) tragen ihren Namen auf einem Schild über dem Erdgeschoss, an der Hauswand zur nächsten Straße.
  Farben nach Marke (H&M, Müller, Thalia, Sparkasse, Telekom …) oder nach Art (Döner rot/gelb, Restaurant grün/gold,
  Café braun, Bäckerei creme …). Gaststätten und Bäckereien haben zusätzlich ein zweiseitiges Nasenschild am Arm.
  Nachts leuchten die Schilder. Namenlose Zufallsschilder erscheinen nur noch, wo kein echtes Schild hängt.
  Getestet im Browser: Aufbau ohne Fehler, Spitalgasse (Thalia, Fexcom) und Herrngasse (Goldenes Kreuz, Petra Reuther).
- ⚠️ Grenzen v1.3.0: Das Schild sitzt auf der Wand des Hauses, in dem der OSM-/Google-Punkt liegt, nicht immer genau
  über der echten Ladentür; bei mehreren Läden in einem Haus werden manche weggelassen; die Schrift ist eine
  Standardschrift (keine Logos).

- ✅ v1.2.1 (21.10.2026): **Echtere Altstadt nach Straßenfotos** (Grundlage `recherche/referenz-coburg.md`).
  - Fassadenfarben je Lage statt reinem Zufall (`World.facadePalette`): bunte Altstadt-Palette (Cremeweiß, Ocker,
    Lachs, Altrosa, Ziegelrot, Mint) innerhalb der Altstadt samt Steinweg und Steintor; Gründerzeit-Palette
    (Sandstein, heller Klinker, gedeckte Töne) an Mohrenstraße, Löwenstraße, Bahnhofsviertel usw. (Liste
    `GRUENDERZEIT_STREETS`); sonst die bisherigen Farben. Feste Farben für Stadthaus, Rathaus, Landestheater und
    Bahnhof (`LANDMARK_FACADES`)
  - Granit-Kleinpflaster im Segmentbogen in der Fußgängerzone (Spitalgasse, Ketschengasse, Markt usw.): kachelbare
    Canvas-Textur, die multiplikativ über das Luftbild gelegt wird (`makePaveTexture`, `paveArea`); ohne Luftbild
    granitgrau statt beige
  - Getestet im Browser: Aufbau ohne Fehler, Spitalgasse aus Augenhöhe (Pflaster sichtbar, Luftbild bleibt erhalten),
    Markt (Stadthaus weiß), Mohrenstraße (Sandstein und Klinker)
- ⚠️ Grenzen v1.2.1: Die Fassaden sind weiter einfarbig mit einer Fenstertextur (keine roten Fensterrahmen am
  Stadthaus, keine blauen Wandfelder am Rathaus, keine Ladenschilder); die Pflasterstruktur liegt auch über
  Marktständen und Schatten im Luftbild.

- ✅ v1.2.0 (20.10.2026): **Wohnungen und eigene Autos** (siehe Tabelle in 3a).
  - Neue Module `js/property.js` und `js/interiors.js`; in `game.js` nur Einbindung: Zweig `indoorStep`/`indoorCamera`
    für drinnen, `setIndoor` blendet die Stadt aus (nur Raum, Figur, Sonne und Himmelslicht bleiben, deshalb kostet ein
    Innenraum ≈ 1 ms pro Bild), `applySky` statt Licht-Code in `toggleNight`, `walkInput` gemeinsam für draußen und
    drinnen, Tasten `F` (Tür, Autohaus) und `G` (Garage). `ui.js`: Farbtabelle `PLACE_COLOR` für die neuen Orte.
    Innenräume werden erst beim ersten Betreten gebaut, Licht drinnen nutzt die vorhandenen Lichtquellen (keine
    zusätzlichen Lampen, also kein Neuübersetzen der Shader)
  - Getestet im Browser (Skript und Screenshots): alle 7 Türen finden eine Fassade; Kaufen mit zu wenig Geld gesperrt,
    mit genug Geld abgebucht; Besichtigen, Betreten, alle Interaktionen, Verlassen vor der richtigen Tür; Sperre bei
    Fahndung; Autohaus mit Farbwahl, Auslieferung, Schaden wird gespeichert, Einparken/Herholen, Zerstörung und
    Reparatur, Verkauf eigener Autos; Neuladen behält Geld, Wohnung und Garage; Rennen (auch im eigenen Auto) und
    Polizei laufen weiter, keine Fehler in der Konsole
  - Behoben beim Testen: Fensterbilder teilten sich die Bildquelle (Tag/Nacht hätte alle Fenster umgestellt), Flaschen
    und Whirlpool-Wasser steckten in massiven Blöcken, Kamera klebte nach dem Betreten am Hinterkopf (jetzt steiler von
    oben, wenn eine Wand im Weg ist), Banner überlappte die Ortsanzeige
- ⚠️ Grenzen v1.2.0: Möbel sind achsparallel und aus einfachen Formen; Wohnungen lassen sich nicht wieder verkaufen;
  Neustart nach Festnahme/Krankenhaus bleibt am Bahnhof (nicht zu Hause); in der Fußgängerzone wird ein bestelltes
  Auto an der nächsten befahrbaren Straße abgestellt (Hinweis mit Entfernung und Straße); die Türen sitzen auf der
  Grundrisskante aus LoD2/ALKIS und nicht immer an der echten Haustür.

- ✅ v1.1.0 (20.10.2026): lebendigere Stadt – Fußgänger (besonders in der Fußgängerzone) und viele Details in der
  Innenstadt (siehe Tabelle in 3a). Getestet über `game.simulate`: Aufbau ohne Fehler, ≈ 150 Passanten, davon ≈ 45 im
  Umkreis von 40 m am Markt; Anfahren mit Sturz und Fahndung; Nachtlicht der Laternen. Spiellogik ≈ 0,1 ms, Zeichnen
  ≈ 2,6 ms pro Bild (im verdeckten Vorschaufenster gemessen).
- ⚠️ Grenzen v1.1.0: Fußgänger gehen nicht über Ampeln und weichen einander nicht aus (laufen durcheinander durch);
  der Verkehr auf Schienen hält nicht für sie an, sondern schiebt sie nur zur Seite. Markisen und Schilder sind ohne
  echte Ladennamen. Lage der Marktstände und des Bratwurststands ist geschätzt, nicht vermessen.
- ✅ v1.0.1 (20.10.2026): Spielname „Grand Theft Coburg“ statt „GTA Coburg“ (Titel, Logo, Willkommensmeldung, README).
  Repository-Name und Speicherschlüssel `gta-coburg-v1` bleiben, damit Links und Spielstände gültig bleiben.
- ✅ v1.0.0 (20.10.2026): **GTA Coburg**.
  - Spawn am Bahnhof, Geld, Leben, Fahndungssterne, Speicherstand
  - Vier Fahrzeugtypen mit eigenen Fahrwerten und Modellen; Schaden, Rauch, Brand, Explosion, Wracks
  - Polizei mit echter Verfolgung über das Straßennetz, Rammen, Straßensperren, Polizisten zu Fuß, Festnahme,
    Entkommen, Martinshorn und Blaulicht
  - Vier Straßenrennen gegen drei KI-Gegner mit Checkpoints, Preisgeld und Bestzeiten
  - Lackierereien (Fahndung weg, Reparatur) und Autohändler (geklaute Autos verkaufen)
  - HUD im GTA-Stil (Geld, Sterne, Balken, Rennanzeige, VERHAFTET/ERLEDIGT), Markierungen auf Minikarte und Stadtplan
  - Fehler behoben: 20 LoD2-Brücken (ALKIS `53001_1800`) waren unsichtbare Wände quer über Straßen (Itz-Brücken,
    B 4). Flache Brücken werden jetzt nicht mehr gebaut (das Luftbild zeigt sie), hohe werden gezeichnet, sind aber
    keine Kollision mehr. Straßenabschnitte, die durch Gebäude führen (8 Stück), meidet die KI
- ✅ Getestet im Browser (über `game.simulate`): alle vier Strecken werden gebaut, die KI-Gegner fahren alle vier
  Strecken zu Ende (Schnitt 70–100 km/h) und weichen einem abgestellten Auto aus; Rennstart, Countdown, Checkpoints,
  Platzierung, Preisgeld und Bestzeit; Verfolgung mit 1–5 Sternen, Rammen, Polizist steigt aus, Festnahme;
  Straßensperren; Auto brennt aus mit Spieler darin („ERLEDIGT“); Lackiererei und Autohändler; keine Fehler in der
  Konsole. Die Spiellogik braucht ≈ 0,2 ms pro Bild (60 s Verfolgungsjagd in 0,35 s gerechnet).
- ⚠️ Grenzen von v1.0.0:
  - Ein echtes Durchspielen mit Tastatur und Blick auf die Bildrate steht noch aus (getestet wurde mit Skripten).
  - KI-Gegner verschrammen sich in der engen Altstadt (deshalb robustere Autos); Rennbalance (Tempo der Gegner,
    Preisgeld) ist geschätzt.
  - Polizisten schießen nicht, es gibt keine Waffen und keine Fußgänger.

## 7. Nächste Schritte

### 7.14 Marktplatz in hoher Qualität (v3.36.0, 01.01.2027)

Eine Stelle zuerst ganz fertig, danach ausrollen. Nur Stufe „voll“; „mobil“ und „leicht“ behalten die bisherigen Formen.

- [x] **Geometrie:** Prinz-Albert-Denkmal als Bronzefigur (14.400 Dreiecke, `tools/markt-modelle.mjs`) auf Granitsockel, Marktstände mit Körben, Obst und
  Gemüse, Fässer, Blumenkübel, geformte Tauben. Stadthaus mit Fensterreihen, roten Gewänden und Gesimsen (`LANDMARK_DECO.stadthaus`),
  Fenster an Rathaus und Stadthaus mit Tiefe (`deep`).
- [x] **Texturen:** Pflaster aus Fotos (`assets/markt/`, CC0) in Weltkoordinaten statt der aufmultiplizierten Struktur, die an Überlappungen fast
  schwarz wurde. Helle Granitbänder um das Denkmal.
- [x] **Spiegelung:** geneigte Ausgleichsebene durch den Platz, `Reflector`, 420 Zeilen hoch. Läuft nur bei Nässe und bis 80 m um den Platz.
- [x] **Leuchten:** ein Teil der Fenster an Rathaus und Stadthaus nachts beleuchtet, in drei Farbtönen.
- [x] **Räumlicher Dunst** (`volMat` in `js/post.js`, Stufen „ultra“ und „hoch“, überall in der Stadt): Sonnenlicht durch die Schattenkarte, Schein um
  Laternen; `?dunst=0` schaltet ab.
- [x] **Regen:** Pfützen sammeln sich in den Fugen, Tropfenringe in der Nähe, Putzfarben am Platz gedeckter.
- [x] Steile „Dachflächen“ am Markt, die bis unten reichen, sind jetzt Wände (vorher graue Streifen vom Luftbild).
- [ ] **Bildrate auf echter Grafikkarte messen**, trocken und bei Regen (in der Cloud gibt es keine).
- [ ] Ladenzeilen im Erdgeschoss: noch glatte dunkle Flächen, größter verbliebener Bruch.
- [ ] Gesimse an den übrigen Wahrzeichen: Dort gehen lange Bänder durch Rundung verloren (`band` in `js/landmarks.js`), Behebung bisher nur am Markt.

### 7.13 Navigation, reagierender Verkehr, Nebenjobs (v3.35.0, 30.12.2026)

- [x] **Wegpunkt mit Navigation** (`js/navi.js`): Klick auf den Stadtplan oder einen Ort in der Liste setzt ihn, Klick auf den
  Wegpunkt löscht ihn. Route auf Karte und Minikarte, Tafel mit nächstem Abbiegen, Straße, Strecke und Zeit, Kreisverkehre mit
  Ausfahrt. Beachtet Einbahnstraßen im Auto. Zu Fuß gilt in der Innenstadt
  das Netz aller Wege (`walkNet`: Fußgängerzone, Gassen, Treppen, Plätze), außerhalb das Straßennetz ohne Einbahnregeln. Sucht nur im zusammenhängenden Hauptnetz (11.452 von 11.660 Knoten),
  höchstens 7 ms je Route quer durch den Landkreis. Schnellreise gibt es weiter als Knopf am Wegpunkt.
  Fußwege durch Häuser (Durchgänge sind im Spiel zugebaut) fallen weg. Fußrouten ab Markt: im Mittel 1,3 × Luftlinie.
  Nebenbei behoben: Die Schnellreise setzte die Figur bei „Bahnhof“ zwischen die Wände des Gebäudes.
- [x] **Verkehr, der reagiert** (`js/traffic.js`): hält Abstand zum Vordermann, fährt um stehende Autos und Personen herum (wartet auf
  Gegenverkehr), hupt, wendet nach 16 s ohne Durchkommen, macht bei Blaulicht und Hupe Platz, weicht bei Frontalfahrt aus,
  flieht vor Schüssen und Explosionen. Hart gerammte Autos rollen mit echter Physik aus, blinken und fädeln wieder ein.
- [x] **Alter Fehler behoben:** 27 Einbahnstücke ohne Ausfahrt (z. B. Ende der Judengasse) hielten Autos für immer fest;
  `findTraps` nimmt sie aus dem Netz des Verkehrs. Gemessen an drei Orten je 120 s gegen v3.34.0 (gleiche Zufallsfolge):
  stehende Autos 3–11 % statt 7–23 %, längstes Stehen 21 s statt 100 s, Rechenzeit gleich (0,12 ms je Bild).
- [x] **Nebenjobs** (`js/jobs.js`), nur offline und nicht während Missionen, Rennen oder in Innenräumen:
  Taxi (im Taxi `F`; Trinkgeld nach Tempo und Fahrstil), Erwins Lieferdienst am Markt (drei Lieferungen auf Zeit), Kfz Weber
  (abwechselnd Pannenauto heil herbringen und bestelltes Modell besorgen), 20 Voss-Plakate zum Abreißen (`E`).
- [ ] Bezahlung und Zeiten nach echtem Spielen nachstellen; bisher nur in Simulationen durchgespielt.
- [ ] Auf echten Smartphones prüfen (Tafeln bisher nur in der Handy-Ansicht des Browsers geprüft).
- [ ] Offen aus `STORY.md` 6: Sarahs Fotoaufträge, Zufallsbegegnungen, besondere Fahrzeuge.
- Messfalle: Ampeln laufen nach `performance.now()`; in geraffter Simulation bleiben sie sonst stehen. Für Verkehrstests
  `performance.now` mit der simulierten Zeit ersetzen.

### 7.12 Bäume an den richtigen Stellen (seit 30.12.2026)

- [x] **Amtliche Baumstandorte** („Einzelbäume“, Gebiet 125004 Coburg, Stand 2025, 3,03 Mio. Bäume, CC BY 4.0) ersetzen die
  Zufallsbäume in Innenstadt, Dörfern, Feldflur und Wald, nah und in den fernen Kacheln. Rohdatei (332 MB) nur lokal in
  `data/raw/baeume/`; Adresse und Format stehen in `tools/convert-trees.js`. Im Spiel 9,4 MB, je Kachel höchstens 32 KB.
- [x] Lage geprüft: 7.051 OSM-Bäume zugeordnet, mittlerer Abstand 1,3 m, kein Versatz; im Hofgarten deckungsgleich mit dem Luftbild.
- [x] **Höhe gemessen** (Wald meist 20–28 m, früher höchstens ≈ 13 m). Kronenbreite geschätzt, Form höchstens 2-fach gestreckt.
- [x] OSM liefert die Baumart, wo sie eingetragen ist, und fehlende Bäume. Sonst Nadelbäume im Wald in Beständen (geschätzt).
- [x] Bäume in Häusern und im Wasser fallen weg, frei stehende auf der Fahrbahn rücken bis 4 m an den Rand. Kein geparktes
  Auto auf einem Baum (`ParkKit.treeOn`). Orte, Rennstarts, Landeplätze und Story-Koordinaten sind frei.
- [x] Büsche, Hecken und Waldränder weiter geschätzt (die Messung beginnt bei 5 m Höhe). Außerhalb Bayerns wie bisher OSM und Zufall.
- [x] Ausgedünnt wird nur Wald: höchstens 8.000 Bäume je Kachel, Innenstadt 42 % der Waldbäume, mobil 50 %, leicht 40 % davon.
- [x] Leistung gegen `?baeume=0`: voll +0,8 bis +2,3 ms GPU in Stadt und Dorf, mobil ≈ +0,5 ms (bester Lauf); CPU gleich.
- [ ] Bekannt (schon vorher): in weiten Fernsichten manchmal ein dunkler Strich am Horizont (Gelände jenseits ≈ 5,3 km gilt
  der Nachbearbeitung wegen der Tiefenschwelle 0,99999 in `js/post.js` vermutlich als Himmel und bekommt keinen Dunst).
- [ ] Möglich: Laub- und Nadelbäume aus dem Infrarot-Luftbild (DOP20 CIR) unterscheiden.

### 7.11 Realistische Bodenflächen (seit 30.12.2026)

Auftrag: Das unscharfe Luftbild am Boden in Stadt, Dörfern und kleinen Orten durch passende Materialien ersetzen. Die
Ackertexturen, Straßen, Gehwege, Gebäude, Bäume, Gewässer und Grundstücksgrenzen bleiben unverändert.

- [x] **`js/ground.js`**: Kartendaten (Flächennutzung, Plätze, Höfe) ergeben je Kachel eine Nutzungskarte. Der Shader legt
  danach Rasen, Wiese, Erde, Kies, Asphalt oder Pflaster an. Das Luftbild ist nur noch ein weichgezeichneter Hinweis auf
  Grün oder befestigt und färbt leicht; erst ab 450–1100 m Abstand kommt es zurück (Vogelperspektive).
- [x] Keine sichtbare Wiederholung: zwei verschobene Ausschnitte je Material, große Farbflecken, trockene Stellen.
  Übergänge folgen der Höhe der Materialien (Halme über Fugen).
- [x] Hohes Gras und einzelne Blumen auf ungemähten Flächen (`Landscape.makeMeadow`, eigener Zufall, damit der Feldbewuchs
  gleich bleibt). Gemähter Rasen bekommt keine 3D-Büschel: Sie wirkten als dunkle Flecken.
- [x] Unscharfe Foto-Säume an Feldrändern werden ebenfalls ersetzt. Die Ackerflächen selbst rechnen wie vorher.
- [x] WebGPU-Zwilling. Stolperstein in three r186: Ein `select`-Knoten wird beim zweiten Gebrauch nicht nach `int`
  umgewandelt, daher `.toVar()` vor `.depth()`.
- [x] **Prüfung** (`bench/sections/boden.json`, 32 Ansichten in Innenstadt, Wohn- und Gewerbegebieten, Dörfern, Feldern):
  Ackerflächen gegenüber `?boden=0` gleich (Nahansicht 0,1 % abweichende Pixel, nur Halme im Wind); Höhen, Kollision und
  Straßensuche gleich (Prüfsumme 8eb0f135); Regen, Nacht, Stufen leicht und mobil, WebGPU ohne Fehler.
- [x] Leistung: rund +0,1 bis +0,6 ms GPU in den ruhigen Messungen (Fernansichten schwanken auch ohne Änderung zu stark),
  CPU ohne messbaren Unterschied. Einmalig beim Laden etwa 17 ms je Kachel.
- [x] **Fototexturen (30.12.2026):** Die sechs Materialien kommen jetzt aus CC0-Fotos (ambientCG Grass001/Grass004, Poly Haven
  dirt, gravel_floor_02, asphalt_01, concrete_pavers_02; `assets/boden/LIZENZEN.md`). `tools/boden-texturen.py` bereitet sie
  auf: Farbe relativ zum Mittelwert (die Grundfarben bleiben im Shader), Höhe, Steigung, Verdeckung. Größe 6,2 MB, für
  leicht/mobil 1,5 MB. `GroundKit.load` lädt im Hintergrund; fehlt eine Datei, bleibt für diese Ebene das selbst gemalte
  Material. Das Malen entfällt sonst (40 ms statt 1,2 s Vorbereitung). `?bodentex=0` zeigt nur die gemalten Materialien.
- [x] Pflaster wechselt den Ausschnitt an ganzen Steinen (Überblenden ergab doppelte Fugen).
- [x] Behoben: Braune Stellen im Foto machten aus Pflaster rechnerisch Asphalt; kahle Stellen großer Sportplätze waren
  Asphalt und sind jetzt Erde (Spielfelder unter 1500 m² bleiben Asphalt).

Offen:
- [ ] Die Bodenart ist aus Karte und Foto geschätzt: Einzelne Höfe oder Wege können falsch als Rasen oder Pflaster erscheinen.
  Parkwege, die in den Kartendaten fehlen, sind nicht als Wege erkennbar.
- [ ] Marktplatz und Dächer hatten schon eigene Materialien bzw. Fototexturen und wurden nicht angefasst.
- [ ] WebGPU: Kiesflächen in Dörfern erscheinen teils als Gras (Foto dort ohne Weichzeichnung); Laub weiter zu dunkel (7.10).

### 7.10 Bäume aus dem Generator (seit 05.12.2026)

- [x] **Baumgenerator `js/treegen.js`** (Idee wie EZ-Tree, aber eigener Code, nichts heruntergeladen). Die Bäume werden
  beim Start erzeugt: Stamm mit Hauptästen (goldener Winkel) und Seitenästen als Röhren, Blattbüschel-Karten an den
  äußeren Zweigen, schräg nach außen gedreht und nie flach liegend, runde Normalen und Eigenschatten aus der Krone.
  - **Arten:** Linde, Ahorn und Eiche in der Innenstadt, je Baum zufällig wie bisher die drei Kronenformen; im Umland
    die Ahorn-Form. Dazu die **Fichte** mit Stamm bis zur Spitze und Astquirlen alle ≈ 0,5 m (flache und steile
    Zweigkarte gekreuzt). Büsche und die Hüllen ganz weit weg bleiben aus `treeCrown` (mit der neuen Blatttextur).
  - **Texturen aus der Leinwand:** Blatttextur 1024² (Büschel mit gezeichneten Blättern an Zweigen, Nadelzweig, dichtes
    Laub für Hüllen) und Rinde 256×512 (Längsrisse, wiederholt).
  - **Holz je Art** statt eines Stamms für alle, mit eigener Detailstufe (Innenstadt über `addTreeLod` wie das Laub,
    jetzt auch für Holz und Fichten; Umland: Laubholz und Fichtenholz als eigene Gruppen im `TreeSet`, ferne Impostoren
    mit Rinde). **Das Holz wiegt sich im Wind wie das Laub** (`World.woodShader`, WebGPU `NodeKit.wood`, gleiche Phase).
  - **Dreiecke** (nah / fern): Linde 372 Laub + 532 Holz / 124 + 44, Ahorn 434 + 610 / 146 + 50, Eiche 304 + 424 /
    102 + 32, Fichte 324 + 36 / 100 + 8 (vorher Krone 172–298 + Stamm 92 / 20–40, Fichte 99 / 12).
  - **Werkzeug:** `bench/trees.html` (`TREES.view(datei, {fern, list, cam})`) zeigt die Bäume einzeln, nah und fern,
    und speichert nach `bench/shots/baeume/`.
  - **Geprüft** (1280×720, `game.bench`): Park in der Innenstadt, Wald bei Dörfles-Esbach (Tag und Nacht), Feldflur
    bei Meeder (ferne Bäume), Rosengarten, WebGPU, `?treegen=0`. Vergleich alt/neu: `bench/shots/baeume/vergleich.jpg`.
  - **Messung** (je 45 Bilder, neu gegen `?treegen=0`): Park GPU 5,2 gegen 8,4 ms, Park 2 5,4 gegen 5,2 ms, Wald 5,4
    gegen 5,7 ms, Rosengarten 4,8 gegen 6,8 ms; Zeichenaufrufe Park 1782 gegen 2218 (Fichten jetzt mit Detailstufe).
    Kein Mehraufwand messbar (Rauschen; Dreiecke im Wald +0,9 Mio.).
- [ ] **WebGPU:** Laub (alt wie neu) deutlich dunkler als unter WebGL, weil `NodeKit.leaf` die runde
  Kronenschattierung und das Gegenlicht von `World.leafShader` nicht hat. Nachziehen.
- [ ] Mögliche Feinarbeit: weitere Arten (Birke, Kastanie, Kiefer), Herbstfärbung, Fichten im Umland mit eigener
  ferner Hülle statt der Zweigkarten.

### 7.9 Realistische Menschen (seit 05.12.2026)

- **Entscheidung (05.12.2026, Freigabe der Nutzerin):** Figuren aus der **Microsoft Rocketbox Avatar Library** (MIT,
  github.com/microsoft/Microsoft-Rocketbox), Bewegungen aus der **Quaternius Universal Animation Library 1 + 2** (CC0).
  Nicht genommen: Mixamo (Weitergabe der Dateien verboten, Browserspiel liefert sie offen aus), Ready Player Me (seit
  31.01.2026 abgeschaltet), gezeichnete CC0-Figuren (nicht realistisch), Reallusion (kostenpflichtig, Web-Lizenz unklar).
- **Bestand Rocketbox:** 40 Erwachsene, 4 Kinder, 73 Berufe (u. a. 8 Polizei, Bau, Feuerwehr, Medizin, Büro, Lieferdienst);
  ganzes Archiv ≈ 4,1 GB, je Figur ≈ 100 MB Texturen (TGA 2048²).
- **Probe (05.12.2026):** `Female_Adult_01`, `Male_Adult_01`, `Male_Child_01` (268 MB) in `assets/people/roh/` (von git
  ausgenommen). Je Figur ein Skinned Mesh, 6.660–8.732 Dreiecke, 81 Knochen (3ds-Max-Biped `Bip01_*`, mit Gesichtsknochen),
  2–3 Materialien (Körper, Kopf, Haar/Wimpern mit Alpha), Einheit cm (Größe 174 / 182 / 143 cm); Fassung `_facial` mit
  175 Morph-Zielen (für Story-Gesichter). Im Archiv gibt es nur die hipoly-Fassung als FBX. Fallstricke beim Laden: die FBX
  verweisen auf `Export/*.tga` (liegen in `Textures/`), Grundfarbe steht auf Schwarz (auf Weiß setzen), Haar braucht
  alphaTest. Ansicht: `bench/shots/people/probe3.jpg`.
- [x] **Aufbereitung** (05.12.2026): `bench/peopleprep.html` (im Browser wie `carprep.html`; `PEOPLEPREP.run()`), Ergebnis
  in `assets/people/` (3 GLB, zusammen 5,2 MB, Nennung in `assets/people/LIZENZEN.md`). Je Figur:
  - Skelett 23 Knochen (`Bip01`, `Pelvis`, `Spine`–`Spine2`, `Neck`, `Head`, je Seite `Clavicle`/`UpperArm`/`Forearm`/`Hand`/
    `Thigh`/`Calf`/`Foot`/`Toe0`); Finger an die Hand, Gesicht an den Kopf umgewichtet; Kinder heißen im Original `Bip02_*`
    (vereinheitlicht). Ruhehaltung A-Pose wie im Original. Knochenachsen sind 3ds-Max-Biped-Achsen (für die Übertragung
    der Bewegungen beachten).
  - Maßstab m, Füße y = 0, Blick +z (aus der Richtung der Füße).
  - **ein Material, ein Zeichenaufruf**: Farbatlas 1024² RGBA (PNG; Körper, Kopf, Haar mit Alpha → alphaTest 0,4) und
    Normalen-Atlas 1024² (JPEG); Rauheit 0,8.
  - `lod0` Original (6.660–8.732 Dreiecke), `lod1` 2.500 Dreiecke mit meshoptimizer `simplifyWithAttributes` (Normalen und
    UV mitbewertet – ohne das zerfallen Lippen und Lider). Beide am selben Skelett.
  - Geprüft: Ansichten aus den fertigen GLB (`bench/shots/people/prep_*.jpg`), Biegen von Armen/Beinen/Kopf ohne Risse
    (`prep_pose.jpg`).
  - Offen: KTX2 statt PNG/JPEG (Atlas ist der größte Teil der 1,4–1,9 MB je Figur); Ohrring u. Ä. fallen im Atlas weg.
- [x] **Bewegungen** (05.12.2026, Freigabe der Nutzerin): Quaternius Universal Animation Library, Standard v3.0 (15 MB,
  CC0, itch.io für 0 €) in `assets/people/roh/anim/`; verwendet `UAL1_Standard.glb` (ohne Root Motion – das Spiel bewegt die
  Figuren selbst). Übertragung `PEOPLEPREP.anims()` in `bench/peopleprep.html`:
  - Zuordnung Mannequin → Rocketbox (pelvis/spine_01–03/neck_01/Head, clavicle/upperarm/lowerarm/hand, thigh/calf/foot/ball).
  - Quelle wird nach +z gedreht und Knochen für Knochen in die A-Pose des Ziels gerichtet (Bezug), dann je Bild
    Tw = Sw · Sref⁻¹ · Tref; Becken als Verschiebung gegen den Bezug, skaliert nach Beckenhöhe (0,92 → 0,90 m).
    Vorzeichen der Quaternionen stetig gehalten. 30 Bilder/s.
  - Ergebnis `assets/people/anim.glb` (1,2 MB, nur Skelett + 35 Clips; ausgelassen: A_TPose, Schwert, Zauber, Fackel):
    Idle, Idle_Talking, Walk, Walk_Formal, Jog_Fwd, Sprint, Sitting_Enter/Idle/Talking/Exit, Swim_Idle/Fwd, Death01,
    Hit_Chest/Head, Driving, Pistol_* (6), Jump_Start/Jump/Jump_Land, Crouch_Idle/Fwd, Push, Punch_Jab/Cross, Interact,
    PickUp_Table, Roll, Dance, Fixing_Kneeling.
  - Übertragen auf `Male_Adult_01`, passt unverändert auf alle drei Figuren (Kind schwebt nicht: Becken liegt lokal unter
    `Bip01`, das bei jeder Figur auf eigener Hüfthöhe sitzt). Füße höchstens 2 cm im Boden. Bildreihen
    `bench/shots/people/anim_{walk,idle,jog,sit,death}.jpg`.
- [x] **Einbau Stufe 1** (05.12.2026, Freigabe der Nutzerin): `js/people.js` (`PeopleModels` lädt `anim.glb` und die
  Figuren in `js/boot.js` gleichzeitig mit den Automodellen, Zeitlimit 25 s; `Crowd` = Pool je Figur mit
  `SkeletonUtils.clone` + `AnimationMixer`). `js/pedestrians.js` `draw()`: Kandidaten (Gehende und Sitzende bis 40 m)
  an `crowd.update()`, die nächsten **24 bis 25 m** (Freigabe erst ab 29 m, kein Flackern) werden echte Figuren, die
  Instanz-Figuren lassen genau diese aus. lod0 bis 12 m, dahinter lod1. Bewegung je Zustand: `down` → Death01 (einmal,
  liegen bleiben), `sit` → Sitting_Idle/Talking, `flee` oder > 3,5 m/s → Sprint, > 2,2 → Jog_Fwd, > 0,2 → Walk, sonst
  Idle/Idle_Talking; Abspieltempo = Gehtempo / Schrittgeschwindigkeit des Clips (gemessen aus dem Fußabstand: Walk
  0,93, Jog 2,47, Sprint 3,21 m/s). Kinder (`scale < 0.8`) bekommen die Kinderfigur in Originalgröße, Erwachsene
  Größe 0,94–1,05. Nur Stufe „voll“, ES-Modul-three.js, http(s); `?people=0` schaltet ab (dann werden keine Modelle
  geladen). Entfernte Fußgänger geben ihren Platz im nächsten Bild von selbst frei (nicht mehr unter den Kandidaten).
  - Geprüft: Marktplatz WebGL (`bench/shots/people/game_walk.jpg`, `game_sit.jpg`: Sitzende passt ohne Anpassung auf die
    Bank) und `?gfx=webgpu` (`game_webgpu.jpg`, Lambert, korrekt), `?people=0` (keine Modelle, 0 Figuren).
  - **Messung** (Marktplatz, dichteste Stelle, 1280×720, je 3×45 Bilder): mit 24 Figuren GPU 3,85–3,87 ms (ohne
    3,69–3,85), Zeichenaufrufe +54, CPU je Bild +1,0 ms (8,0–8,5 statt 7,1–7,3; Knochenmatrizen und
    Schattendurchgang); Auswahl + Mixer 0,1 ms. Bench-Ansicht Marktplatz mit 9 Figuren: GPU unverändert ≈ 3,9 ms, Dreiecke +67 000. Weit
    im GPU-Budget (6,13 ms).
  - Auffällig: nur 3 Figuren → viele gleich aussehende Menschen nebeneinander (Bild `game_walk.jpg`). Deshalb ist die
    größere Auswahl der nächste Schritt.
- [x] **Auswahl 2** (05.12.2026, Freigabe der Nutzerin, 1,19 GB Rohdaten in `assets/people/roh/`): 20 weitere Figuren nach
  Sichtung aller Vorschaubilder (`bench/shots/people/rb_auswahl.html`): Frauen `Female_Adult_02/04/05/06/09/13/17`, Männer
  `Male_Adult_02/03/06/08/14/16/18`, Kinder `Female_Child_01/02`, `Male_Child_02`, `Business_Female_01`, `Business_Male_04`
  (älter), `Sports_Female_02`. Nicht genommen: Vollverschleierung, Party, Golf-Kleidung, Berufskleidung; **Polizei** später
  (Helm/Waffen/Weste als eigene Materialien, braucht Erweiterung von peopleprep, gehört zum Polizeisystem).
  - `bench/peopleprep.html`: `PEOPLEPREP.run(PEOPLEPREP.JOBS2)`; Figuren ohne Opacity-Material (keine Haar-Transparenz)
    speichern die Farbe als JPEG statt PNG → 0,6 statt 1,8 MB. Alle 20: 23 Knochen, Skinning-Abweichung ≤ 0,001 cm,
    lod1 2.500 Dreiecke; Ansichten `neu_1…4.jpg`. Zusammen 24 GLB = 35 MB.
  - `js/people.js`: beim Start nur `PEOPLE.boot` (3 Figuren + Bewegungen, 6 MB), die übrigen lädt `PeopleModels.more()`
    6 s danach nacheinander im Hintergrund (lokal ≈ 2 s); `figOf` wählt aus den schon geladenen (Kinder aus
    `PeopleModels.children`). Gleiche Bewegungen für alle (Skelette gleich benannt, Ruhehaltung ähnlich) – geprüft.
  - Spiel: `game_vielfalt.jpg` (Marktplatz, Gehen), `game_vielfalt2.jpg` (Abend, Café-Gäste sitzen auf Stühlen,
    Sitting_Talking). Messung Bench-Ansicht: GPU 4,06–4,11 ms, CPU 5,6–6,1 ms – unverändert gegenüber Stufe 1 (die Zahl
    verschiedener Figuren kostet nur Speicher: 20 Atlanten à 1024²).
- [ ] Danach KTX2-Texturen, falls Speicher oder Ladezeit im Netz knapp werden (35 MB GLB, Vercel).
- [x] **Polizei** (05.12.2026, Freigabe der Nutzerin, 333 MB Rohdaten): `Police_Male_01` (blau), `Police_Male_03` (dunkle
  Uniform, Schirmmütze), `Police_Male_07` (Hemd + Schutzweste) als Streife, `Police_Male_02` als SEK ab 4 Sternen.
  - `bench/peopleprep.html`: Zusatzmaterialien (Ausrüstung, Helm, Pistole; Rocketbox schreibt einmal „equpiment“) teilen
    sich das Atlasfeld unten rechts in Streifen (`slots()`); `PATCH` übermalt die Aufnäher: afghanische Flagge und Wappen
    (Police_Male_01) mit Stoff aus der Nachbarschaft, „POLICE“/„S.W.A.T.“ (Brust, Rücken, Mützenband) → „POLIZEI“, in der
    Normalenkarte flach. `PEOPLEPREP.POLICE`. Ansichten `pol_vorn.jpg`, `pol_hinten.jpg`, `pol_arm*.jpg`, `pol_weste*.jpg`.
  - `js/people.js` `PoliceLook`: die Blockfigur (`Player`) bleibt für Lage, Kollision, Spiellogik; ihre Teile werden
    versteckt und die Rocketbox-Figur als Kind der Gruppe angehängt. Bewegung: Zielen → Pistol_Aim_Neutral, stehen →
    Pistol_Idle, rennen → Sprint (Tempo 0,8–1,8×), gehen → Walk, umgefallen → Death01 (Kippen der Blockfigur wird
    zurückgenommen). Pistole aus `weaponModel` an `R_Hand`, Lage einmal aus der Zielhaltung berechnet, nur beim Zielen
    sichtbar (sonst im Holster der Figur). Polizeifiguren werden als Erste nachgeladen, nicht als Passanten benutzt.
  - `js/police.js`: `dress` beim Aussteigen (nur wenn geladen, sonst Blockfigur), `pose` je Bild (auch liegend),
    `down` in `downOfficer`, `undress` vor `disposeFigure` (Geometrie/Material gehören allen Kopien).
  - Geprüft im Bench: Zielen (`pol_ziel.jpg`, `pol_sek_ziel.jpg`), Rennen (`pol_rennen.jpg`), Liegen (`pol_liegt.jpg`),
    echter Ablauf Streifenwagen → Aussteigen (`pol_aussteigen.jpg`), Aufräumen am Ende der Fahndung.
  - Nebenbefund (alt, nicht geändert): Streifenwagen kommen nicht in die Fußgängerzone am Marktplatz und bleiben ≈ 70 m
    entfernt stehen; dort steigt niemand aus.
- [ ] Polizisten in den Streifenwagen (Fahrer) und Polizei-Story-Figuren; eine Polizistin gibt es bei Rocketbox nur als SEK.
- [ ] Stufe 2 (nur falls nötig): vorberechnete Animation als Textur für 25–60 m (viele Figuren je Zeichenaufruf).
- [x] **Spielfigur, Story-Figuren, größerer Umkreis** (05.12.2026, Auftrag der Nutzerin):
  - `js/people.js` `RealLook`: zieht jede Blockfigur (`Player`) an – Spielfigur, Story-Figuren, Polizisten
    (`PoliceLook` nutzt es jetzt mit). Blockfigur bleibt für Lage, Kollision, Spiellogik, ihre Teile werden versteckt.
    `RealLook.want(fig, key)` merkt vor, `Player.sync()` zieht an, sobald das Modell geladen ist, und ruft je Bild
    `RealLook.pose()`. Bewegung in **zwei Schichten** (Clips je Bild in Oberkörper Spine…Hände und Unterkörper
    Becken/Beine geteilt, Gewichte von Hand überblendet): Unterkörper läuft (Idle/Walk/Jog_Fwd/Sprint nach
    `moveSpeed`, Jump in der Luft, Swim_Idle/Swim_Fwd im Wasser), Oberkörper läuft mit oder **zielt**
    (Pistol_Aim_Up/Neutral/Down nach `pose.pitch`, auch beim Gehen) bzw. **schlägt** (Punch_Cross, Zeit aus
    `pose.swing`). Waffe (`weaponModel`) in der rechten Hand, sichtbar beim Zielen/Schlagen und mit Schläger. Story:
    redet eine Figur, spielt sie Idle_Talking (`rbTalk`), Polizisten stehen in Pistol_Idle (`rbIdle`), umgefallen
    Death01 (`rbDown`). Schwimmen: Clips haben den Wasserspiegel eingebaut, `swimPlace` hebt die Figur gegen die
    Neigung der Blockfigur auf den Wasserspiegel (Treten: Kopf +0,3 m; Kraulen: Kopf +0,14, Becken 0).
  - Besetzung `PEOPLE.cast` (Schlüssel aus `STORY_CAST`): Leon `Male_Adult_06` (lädt beim Start mit), Max
    `Male_Adult_18`, Voss `Male_Adult_03`, Sarah `Sports_Female_02`, Tobi `Male_Adult_08`; diese fünf
    (`PEOPLE.reserved`) kommen nicht als Passanten vor. Nebenfiguren teilen Modelle mit Passanten und untereinander
    (Erwin/Kraus/Hessler, Voss/Brandt, Dragan/Hellmuth, Max/Wache) – es gibt zu wenige Männer-Modelle.
  - Umkreis: **40 echte Figuren bis 40 m** (vorher 24 bis 25 m), Freigabe ab 45 m; Kandidaten der Fußgänger bis 50 m.
  - Geprüft: alle 18 Story-Figuren mit Modell (`bench/shots/people/story_cast.jpg`), Reden, Gehen; Spielfigur Gehen,
    Rennen, Zielen beim Gehen, Zielen hoch, Schlag, Sprung (`sp_montage.jpg`), Schwimmen; Polizei nach dem Umbau
    (SEK ab 4 Sternen, Zielen mit Pistole); `?people=0` (Blockfiguren, nichts geladen); `?gfx=webgpu`.
  - **Messung** (Marktplatz im Spiel, 1280×720, je 3×45 Bilder): 40 statt 24 Figuren GPU 5,03–5,08 statt 4,89–4,92 ms
    (+0,14), CPU ≈ +0,5 ms, Zeichenaufrufe +35.
  - Offen: Kleidungswechsel der Spielfigur (`setOutfit`) wirkt nur auf die Blockfigur; eigene Modelle für alle
    Story-Figuren (weitere Rocketbox-Männer, Download mit Freigabe); Sitzen/Fahren der Spielfigur (Clips Sitting_*,
    Driving vorhanden).

- [x] **Weltobjekte mit Modellen** (05.12.2026, Freigabe der Nutzerin, 18,6 MB Rohdaten in `assets/welt/roh/`, nicht im
  Git): Poly Haven (CC0, 522 Modelle gesichtet über api.polyhaven.com, Übersicht `bench/shots/welt/ph_auswahl.html`,
  Herkunft `assets/welt/LIZENZEN.md`). Geladen: `street_lamp_01`, `street_lamp_02`, `modular_street_seating`,
  `outdoor_table_chair_set_01`, `standing_chalkboard_01`, `utility_box_02`, `plastic_crate_02`. Nicht passend: Mülltonne,
  Hydrant (amerikanisch), Kanaldeckel („WATER“), Bauernbank. Fehlt bei Poly Haven: moderne Mastleuchten, Fahrräder,
  Poller, Sonnenschirme, Marktstände, deutsche Mülleimer, Tauben (bleiben gebaut).
  - `bench/weltprep.html` (`WELTPREP.run()`): je Objektart nur die gebrauchten Teile (Bank aus dem Baukasten
    zusammengesetzt, Stuhl ohne die Schrägstellung im Satz), Boden y = 0, Mitte, Vorderseite +z; Netz `main` mit einem
    Material (mehrere Ausgangsmaterialien → Farb-/Normalenatlas 1024² im Raster), Netz `head` = Glas + Glühbirne der
    Laternen; meshoptimizer: Laterne 30.050 → 2.500, Wandlaterne 19.778 → 2.000, Bank 12.500 → 2.500, Stuhl 3.752 →
    1.856, Tisch 2.324 → 1.567, Aufsteller 800, Kiste 1.236 (Atlas 512², PNG wegen Alpha), Verteilerkasten 800 Dreiecke.
    Ergebnis `assets/welt/*.glb`, zusammen 2,7 MB. Ansichten `prep_vorn.jpg`, `prep_seite.jpg`.
  - `js/worldmodels.js` (`WorldModels`, lädt in `js/boot.js` gleichzeitig mit Autos und Menschen; nur Stufe „voll“,
    `?worldmodels=0` schaltet ab). `js/props.js` `makeMeshes`: Modell statt gebauter Form für `lantern` (114
    Altstadtlaternen; Glas/Birne bekommen das Laternenmaterial und leuchten nachts), `bench` (58; Enden zusätzlich als
    Hindernis, Modell 2,45 m lang), `table` (74), `chair` (148; Gäste sitzen ohne Anpassung richtig). Neu, nur mit Modell:
    Aufsteller am Ende jeder Café-Terrasse (34), je Marktstand drei Gemüsekisten (18).
  - Geprüft: `bench/shots/welt/spiel_montage.jpg` (Café, Aufsteller, Markt, Laterne, Bank), `spiel_laterne_nacht.jpg`,
    `spiel_cafe_webgpu.jpg` (`?gfx=webgpu`).
  - **Messung** (Altstadt beim Café, 1280×720, je 3×45 Bilder): GPU 14,2–15,5 ms mit Modellen gegen 14,2–15,9 ms ohne
    (Rauschen; dieser Blick ist teuer, auch ohne Modelle), CPU gleich, Zeichenaufrufe gleich, Dreiecke +2,5 Mio.
    (Instanzen inkl. Schattendurchgänge).
- [ ] Wandlaternen (`wallLantern`, an Fassaden der Fußgängerzone) und Verteilerkästen (`utilityBox`, an Gehwegen) sind
  aufbereitet und geladen, aber noch nicht aufgestellt. Danach deutsche Verkehrszeichen (amtliche Werke, gemeinfrei).
  (Bäume: erledigt, siehe 7.10.)

### 7.8 PROJECT COBURG REALITY – realistische normale Gebäude (seit 01.12.2026)

- [x] Phase 1 Bestandsanalyse und Umsetzungsplan: `recherche/coburg-reality-phase1.md` (Ist-Zustand, Schwachstellen,
  Konzept mit Building Database, Facade Layout in JS, Fensternische, Material Engine, Dach, LOD, QA mit
  Statusmaschine). Ist-Aufnahmen: `bench/shots/cr-ist/`. Noch kein Code geändert.
- [x] Freigabe 01.12.2026: Pilot **Steinweg Süd (Nr. 1–34)**, Branch **`reality/phase1`** (kein Push/Deployment ohne
  Freigabe), Materialtexturen: die qualitativ bessere Lösung (CC0-PBR-Sets; jeden Download vorher vorlegen).
- [x] **Mapillary als Recherchequelle** (`recherche/reality/MAPILLARY.md`): Token nur aus `MAPILLARY_ACCESS_TOKEN`
  (Windows-Benutzervariable), nur im Header; Werkzeuge `tools/reality/` (`mapillary.js` Client mit Cache/Drossel,
  `mly.js` Abruf + Zuordnung Bild → Fassade, `section.js` Gebäude eines Abschnitts, `lod2.js`, `geo.js`).
  Grundstock der Building Database: `recherche/reality/gebaeude/steinweg-sued.json` (39 LoD2-Häuser, stabile ID
  `L2_<x>_<z>`, Adresse, Fassadenkanten, Status). Referenzen mit Lizenz: `recherche/reality/referenzen.md`.
  Ergebnis Steinweg: nur 30 Aufnahmen (Mohrenstraße 2017 + ein 360°-Bild 2021), 15/39 Häuser abgedeckt.
  Keine Mapillary-Pixel ins Spiel (Nutzungsbedingungen verbieten abgeleitete Werke).
- [x] Adressen von Hand nachgetragen (`adresseManuell`, abgeleitet aus der Hausnummernfolge; „Markt 1“ war falsch):
  30 Häuser im Abschnitt, 9 Randhäuser als Umgebung (`imAbschnitt: false`).
- [x] **Wikimedia Commons** (`tools/reality/commons.js`, ohne Anmeldung, gedrosselt, Cache): Kategorien
  „Steinweg <Nr> (Coburg)“ → 61 Fotos für 18 Häuser, alle mit freier Lizenz (CC BY-SA 3.0/4.0 u. a.), Lizenz und Urheber
  je Bild in `recherche/reality/commons/steinweg-sued.json`. Ohne Commons-Foto: Nr. 6–14, 16, 25, 26, 28 (nicht gelistet).
- [x] **P0 Grundlagen:**
  - Statusmaschine `tools/reality/status.js` (offen → recherchiert → geplant → umgesetzt → qa-bestanden; vorwärts nur
    mit erfüllter Bedingung, zurück nur mit Grund, Verlauf je Haus), `check` und Bericht `recherche/reality/fortschritt.md`.
  - Qualitätskontrolle `tools/reality/qa.js`: 7 Kriterien (je ≥ 3, Mittel ≥ 4), vollständiger Bench-Lauf des Abschnitts
    und Leistungsbudget Pflicht; nur dieses Werkzeug setzt „qa-bestanden“.
  - Datenbank fürs Spiel: `tools/reality/build-db.js` → `data/reality.js` (zusätzliche Datei), `js/reality.js` prüft
    Häuserzahl und Ursprung `o` gegen `data/lod2.js` (`Reality.get(index)`); sichtbar seit P1 (siehe unten).
  - Kamerapunkte `bench/sections/steinweg-sued.json` (12 Punkte), `game.bench.section(name, lauf)` /
    `game.bench.sectionView(name, punkt)`; Ist-Lauf `bench/shots/cr-steinweg-ist/` (12 × 4 Uhrzeiten × 3 Wetter).
  - Erste gesichtete Referenzen: Nr. 19 und Nr. 5 (Commons) → Status „recherchiert“; Nr. 4 und das 360°-Bild (Mapillary).
- [x] **P4-Recherche Steinweg Süd** (01.12.2026): alle Commons-/Mapillary-Bilder gesichtet, je Haus `klasse` und
  `merkmale` in eigenen Worten (Stellung, Geschosse, EG-Art, Achsen/Rhythmus, Farbe als Fotoeindruck, Gliederung,
  Fenster, Faschen, Gesimse, Dach/Deckung, Gauben, Zwerchhaus, Erker, Besonderheiten) plus Trauf-/Firsthöhe aus LoD2.
  Klassentabelle `recherche/reality/klassen.json` (8 Klassen + Merkmalsschema). `sicherheit` je Haus: **foto**
  (15 Häuser, Status „geplant“), **nachbarfoto** (9 Häuser nur am Bildrand eines Nachbarfotos, als `quellen` mit Lizenz
  belegt, Status „recherchiert“), **unbelegt** (Nr. 8, 9, 10, 11, 12, 14 ohne jedes Bild, Status „offen“).
  Erkenntnisse u. a.: Nr. 31 Straßenfront Klinker mit Sandstein, dahinter Fachwerk mit Laubengang; Nr. 25, 26, 28
  Nachkriegsbauten; Nr. 1 grenzt ans Spitaltor (Wahrzeichen, unberührt). Achsen von Nr. 4 und 15-17 bewusst offen
  gelassen (Hauptfassade in LoD2 nicht eindeutig).
  Fehler behoben: Hausnummern ohne Straße trafen „Kleine Mauer 1“ (`status.js` sucht Nummern nur noch im Abschnitt).
- [x] **P1 Facade Layout in JS** (01.12.2026): `js/facade-layout.js` rechnet je DB-Haus Geschosse, EG-Höhe
  (EG = Hs · r / (n − 1 + r)), Achsen je Wand (Hauptfassade = `merkmale.achsen`, weitere Straßenfassaden im selben
  Achsmaß, Zuordnung LoD2-Wand → DB-Fassadenkante), Ladenzone ja/nein, Fensterart und den Zufall aus der ID.
  Übergabe: Vertex-Attribut `aBldg` (1000 + Zeile, Achsen; nur Wände von DB-Häusern) und Datentextur `realityTex`
  (2 Texel je Haus). Der Shader nimmt die Werte nur bei `aBldg.x ≥ 1000`; Werte außerhalb plausibler Grenzen →
  bisherige Rechnung. `build-db.js` schreibt jetzt die Straßenfassaden je Haus mit (`f`).
  Geprüft durch Shader-Tausch in derselben Szene (alter Shader aus `HEAD` gegen neuen, 7 Ansichten): Häuser ohne
  Eintrag 0–5 Pixel mit Abweichung 1/255 (Rundung des Shader-Compilers), neuer Shader mit abgeschalteten DB-Daten
  ebenso; Unterschiede nur an DB-Häusern. 24 Häuser mit Eintrag, 50 Wände mit Attribut.
  Offen: TSL-Zwilling (WebGPU, `?gfx=webgpu`) liest `aBldg` noch nicht – DB-Häuser sehen dort aus wie bisher
  (three.js warnt sonst bei jeder Geometrie ohne das Attribut); folgt mit P2.
- [x] **Bench repariert** (01.12.2026): Ursache der abweichenden Bildausschnitte war das Sichtfeld – die freie
  Bench-Kamera übernahm das FOV des vorigen Zustands (Hauptmenü 50°, zu Fuß/Auto Einstellung + Tempo). `bench.aim`
  setzt jetzt fest 50° (je Punkt `fov` möglich), `results.json` vermerkt `fov`, `qa.js` lehnt Läufe mit anderem
  FOV als die Basis ab. Punkt s12 auf die Westseite verlegt (stand hinter einem Sonnenschirm).
  Neuer Ist-Lauf mit dem Code vor P1: `bench/shots/cr-steinweg-ist2/` (144 Bilder; GPU-Median 5,13 ms, max 15,7;
  1.162 Aufrufe; 5,48 Mio. Dreiecke) = neue Budget-Basis.
- [x] **P2 Fensternische** (01.12.2026, nur DB-Häuser, WebGL): analytische Kastennische statt Parallax-Schritt im
  Rechteck des Atlasfensters – Glas in Nischentiefe (Klasse: Nachkrieg 9 cm … Geschäftshaus 22 cm), Laibung je Seite
  nach Sonnenrichtung (`uHorSun`) schattiert mit Eckverschattung, Schlagschatten von Sturz und Laibung auf Glas und
  Laibung, Sohlbank innen und Fensterbank außen mit Schattenkante. Fensterfamilien aus `merkmale.fenster`: Sprossen,
  Kreuzstock, modern, Segment- und Rundbogen. Nachtlicht der Fenster bleibt erhalten. DB-Häuser: Glasbreite ≈ halbe
  Achse (max. 1,15 m), keine zufälligen blinden Achsen, keine Klappläden (auf keinem Foto), Putzfaschen.
  TSL-Zwilling: liest `aBldg` (Achsen, Zufall aus der ID, Ladenzone); Nische und Geschossraster bisher nur WebGL
  (der Zwilling hat auch den Altstadt-Zweig von v3.33.0 noch nicht). Im WebGPU-Modus bekommt jede Wand das Attribut
  (Nullen), damit three.js nicht warnt. Beobachtet (nicht von P2): WebGPU meldet nach `bench.fix` „Destroyed texture
  ShadowDepthTexture“.
  Shader-Tausch-Test wiederholt: Häuser ohne Eintrag 0–3 Pixel mit 1/255. Messlauf `cr-steinweg-p2` (144 Bilder):
  GPU-Median 4,94 ms, 1.140 Aufrufe, 5,46 Mio. Dreiecke – im Budget gegenüber `cr-steinweg-ist2`.
  Bekannt, nicht von P2: Erdgeschossfenster einiger Häuser (z. B. Nr. 31) stecken halb im Gehweg – in P4 beheben.
- [x] **P3 Teil 1 – Fassadenfarben** (01.12.2026, ohne Download): DB-Häuser bekommen `merkmale.farbe`
  (Fotoeindruck, um 10 % entsättigt, `FacadeLayout.color`) statt der Zufallspalette. Der Zufall der Palette wird
  weiter gezogen, damit alle anderen Häuser ihre Farben und Dächer behalten (im Drohnenbild geprüft).
- [x] **P3 Teil 2a – Materialtexturen geladen** (Freigabe 01.12.2026, alle CC0): Putz (ambientCG Plaster002), Sandstein
  (Poly Haven large_sandstone_blocks), Klinker (Bricks085), Schiefer altdeutsch (RoofingTiles001), Falzziegel
  (RoofingTiles012A). Rohdateien 2K in `data/raw/textures/` (nicht im Git), Spielfassungen 1K in `assets/materials/`
  (3,5 MB), Quellen und Lizenz in `assets/materials/LIZENZEN.md`. Biberschwanz: kein passendes CC0-Set → Form im Shader.
- [x] **P3 Teil 2b – Wandtexturen im Shader** (02.12.2026, nur DB-Häuser, nur Stufe „voll“, WebGL):
  `FacadeLayout.materials` lädt Putz/Sandstein/Klinker in zwei Textur-Arrays (Farbe sRGB + Rauheit, Normale; 1024²,
  je 3 Ebenen, ca. 32 MB GPU mit Mipmaps) und schaltet sie erst nach dem Laden zu (`matReady`). Datentextur jetzt 3 Texel
  je Haus (Texel 2: Wand- und EG-Material aus `merkmale.material`/`egMaterial`). Putz: Struktur gedämpft auf der
  Hausfarbe; Sandstein: Quader voll (Ausschnitt aus zwei Lagen, Gesimsband der Vorlage abgeschnitten); Klinker: echte
  Ziegel- und Fugenfarbe, Gewände in Sandstein; Erdgeschoss in Sandstein (Nr. 1, 24, 32) bzw. Klinker (Nr. 23) laut Recherche.
  Relief über die Normal Map der Textur. mobil/leicht laden nichts. Messlauf `cr-steinweg-p3` (144 Bilder) im Budget:
  GPU-Median 3,06 ms, 1.031 Aufrufe, 5,48 Mio. Dreiecke (der niedrigere GPU-Wert gegenüber dem Ist-Lauf ist Messumgebung,
  nicht Verdienst der Änderung).
- [x] **P3 Teil 2c – Dachdeckung** (02.12.2026, nur DB-Häuser mit bekannter Deckung, geneigte Luftbild-Dachflächen,
  WebGL): Dachflächen bekommen `aBldg`, `roofShader` liest die Deckung (Texel 2.z). Biberschwanz als Form im Shader
  (Reihen 16 cm, Breite 18 cm, runde Unterkante, Schatten, Farbschwankung je Ziegel), Schiefer altdeutsch und
  Falzziegel aus den Dach-Arrays (512², Kachel 2 m, Relief über eigene Tangenten aus der Hangrichtung). Dachfarbe aus
  `merkmale.dach.farbe` statt Luftbild, gemalter Biber dunkler und gedeckter (Sonne hellt geneigte Flächen stark auf).
  GPU-Speicher aller Materialtexturen auf „voll“ ca. 37 MB (Budget 40 MB). Messlauf `cr-steinweg-p3c` im Budget:
  GPU-Median 4,52 ms, 1.124 Aufrufe, 5,62 Mio. Dreiecke (Ist 5,13 ms / 1.162 / 5,48 Mio.; GPU-Werte schwanken je Lauf).
- [ ] ~~TSL-Zwilling (WebGPU) für Nische, Wandmaterial und Dachdeckung~~ (erledigt 05.12.2026); Feinabstimmung der
  Putzfarben (Nr. 19 wirkt grauer als das Foto).
- [x] **P4 Umsetzung im Pilot, Teil 1** (02.12.2026):
  - „Fenster im Gehweg“: Ursache war die feste Ladenzone (3,1 m) bei höherem recherchiertem Erdgeschoss – die oberen
    Hälften der Erdgeschossfenster ragten darüber. DB-Läden reichen jetzt bis zur EG-Oberkante, ohne Wohnfenster darin.
  - Hauptfassade = parallel zur Straße (Hauptachse der Häuserreihe des Abschnitts), Front aus mehreren LoD2-Stücken
    zusammengezählt (`fl`). Vorher nahmen Nr. 23, 27, 32 die Seitenwand – auch für die Achsen aus P1.
  - Geschosszahl: Vorprüfung mit der niedrigsten Traufe aller Straßenfassaden entfernt (verwarf z. B. bei Nr. 32 die
    recherchierten 3 Geschosse); der Shader prüft je Wand.
  - Gauben und Zwerchhaus laut Recherche nur über der Hauptfassade, je Haus höchstens die recherchierte Zahl, auch auf
    steilen Mansardflächen; mehrere Dachhäuser (Nr. 32) als breite Satteldachgauben. Gebaut (game.world.realityDormers):
    Nr. 1 4/6, 5-7 7/8, 15-17 2/2, 19 2/4+ZW, 23 2/2+ZW, 24 ZW, 27 2+ZW, 29 3/5, 30 ZW, 32 3/3, 33 ZW, 34 4/4;
    Nr. 18 keine (Dach zu flach für die Regel).
  - 12 Häuser mit Fotobeleg und Qualität 1 auf „umgesetzt“ (`umsetzung.commit`); Premium Nr. 1, 5-7, 19 bleiben
    „geplant“ bis P5. Messlauf `cr-steinweg-p4` im Budget (GPU 4,48 ms, 1.056 Aufrufe, 5,51 Mio. Dreiecke).
- [x] **QA-Vorbefund** (eigene Sichtung, Frontalbilder `bench/shots/cr-p4-haeuser/`): noch kein Haus würde ehrlich mit
  Mittel ≥ 4 bestehen. Häufigste Lücken: Fassadenfarben teils zu dunkel/satt (Nr. 34 Altrosa wirkt rotbraun, Nr. 19
  grau statt apricot); Verdachungen und Konsol-/Zahnschnittgesimse fehlen (Nr. 32, 33, 20); Segmentbogen-Gauben werden
  als Satteldachgauben gebaut (Nr. 23, 29, 34); oberste Fensterreihe mit Segmentbogen fehlt (Nr. 30, 34); Ecklisenen
  fehlen (Nr. 29, 34). Für die QA fehlen außerdem freie Kamerapunkte je Haus (bei 9–17 m verdecken Markisen,
  Sonnenschirme und Passanten oft die Fassade).
- [x] **P4 Teil 2** (02.12.2026, nur DB-Häuser, WebGL):
  - **Gliederung aus `merkmale`** (Datentextur jetzt 5 Texel je Haus: Texel 3 Flags, Texel 4 Gliederungsfarbe linear):
    Gurtgesimse über den untersten Geschossen (Anzahl wie recherchiert, Nr. 30 zwei), Traufgesims mit Schattenkante,
    Konsolgesims (Nr. 19, 20, 32) und Zahnschnitt (Nr. 33) unter der Traufe, gerade Verdachungen in den recherchierten
    Obergeschossen (`verdachung` „1. OG“ Nr. 32/33, „1. und 2. OG“ Nr. 34) mit Schlagschatten, Ecklisenen glatt
    (Nr. 5-7, 13, 20, 29) bzw. gequadert (Nr. 34), Brüstungsfelder (Nr. 34), oberste Fensterreihe mit Segmentbogen
    (`obersteReihe`, Nr. 30, 34). Faschen der DB-Häuser in der Gliederungsfarbe statt Wandfarbe × 1,1. Das zufällige
    Geschossgesims entfällt bei DB-Häusern mit recherchierten Gesimsen. Neue Merkmale `lisenen`, `bruestung` in
    `steinweg-sued.json` (aus den schon gesichteten Fotos/Besonderheiten).
  - **Segmentbogen-Aufbauten** (`World.lodDormers`, `barrel`): Gauben vom Typ `segment` (Nr. 23, 29, 34) mit
    Bogenfront und Tonnendach bis ins Hauptdach; Zwerchhaus mit Segmentgiebel (Nr. 23 „geschweift-segment“).
  - **Farbkalibrierung** gemessen (`RH.measure`: Median der Wandpixel der Hauptfassade im Bild gegen `merkmale.farbe`,
    8/13/17 bzw. 10/13/16 Uhr): Vormittagssonne trifft die Helligkeit, aber satter (Nr. 19 #e9c8a4 → #ddb883) →
    DB-Wände jetzt 20 % statt 10 % entsättigt (`FacadeLayout.WALL_SAT`). Eine warme Gegen-Tönung wurde getestet und
    verworfen (sonnige Wände wurden gelb). **Befund (alle Häuser, nicht DB):** Wände im Schatten erscheinen nur mit
    ≈ 35 % Helligkeit und blaugrau (#e6dcc6 → #5a5f64), Nachmittagssonne orange – es fehlt warmes Streulicht vom
    sonnigen Gegenüber/Boden. Daher wirkten Nr. 19 grau und Nr. 34 rotbraun. → eigener Punkt unten.
  - **QA-Kamerapunkte je Haus**: `bench/reality-houses.js` (`RH.point`, `RH.shots`, `RH.measure`, `RH.writePoints`)
    rechnet je DB-Haus eine Frontalansicht (Mitte der Hauptfassade, Abstand bis zum Gegenüber, Sichtfeld passend zu Front
    und Dach) und blendet Spieler, Passanten, Autos und Stadtmöbel kurz vor dem Bild aus. Punkte in
    `bench/sections/steinweg-sued-haeuser.json` (24 Häuser), Bilder `bench/shots/cr-p4b-haeuser/`.
  - Messlauf `cr-steinweg-p4b2` (144 Bilder, frischer Tab) im Budget: GPU-Median 4,96 ms, 1.127 Aufrufe, 5,53 Mio.
    Dreiecke (Basis `cr-steinweg-ist2` 5,13 ms / 1.162 / 5,48 Mio.). Der erste Lauf `cr-steinweg-p4b` (10,5 ms) war gestört:
    207 s statt ≈ 100 s Laufzeit, im selben Tab liefen vorher Aufnahmen – GPU-Werte nur aus frisch geladenen Tabs nehmen.
- [x] **Beleuchtung im Schatten** (alle Fassaden der Stadt, nicht nur DB) – umgesetzt und **freigegeben**
  (02.12.2026): `facadeShader` bekommt nach `lights_fragment_maps` eine Rückstrahlung für
  senkrechte Flächen (nicht auf Glas): Anteil des Sonnenlichts 0,11 × Sonnenhöhe (Pflaster) + bis 0,09, wenn das
  Gegenüber zur Sonne zeigt. Sonnenlicht als `ATMO.uniforms.uBounce` (Farbe × Stärke, nachts 0); `?bounce=0` schaltet
  ab. Vorher/Nachher in derselben Szene: `bench/shots/cr-bounce-ab/index.html`. Gemessen (Wandmedian): Schattenwände
  heller und wärmer (Nr. 34 #5e4c57 → #8f5e5f, Nr. 32 #435661 → #6c7876, Nr. 25 #838484 → #b6ad9e), sonnige praktisch
  gleich (Nr. 19 10 Uhr #d9bd96 → #d7bb93). Messlauf `cr-steinweg-bounce` im Budget: GPU 4,6 ms, 1.068 Aufrufe,
  5,47 Mio. Dreiecke. Nicht enthalten: Häuser im Umland (`region.js`) und Wahrzeichen mit Steintextur (eigene Shader).
- [x] **P6 QA, Runde 1** (02.12.2026): Frontalbilder mit Streulicht `bench/shots/cr-p6-haeuser/` (10 und 16 Uhr, je
  Seite einmal Sonne) gegen die Commons-Fotos (`data/raw/commons/thumbs/`), Abschnittslauf `cr-steinweg-bounce`.
  Bewertet mit `tools/reality/qa.js` (Notizen je Haus in `recherche/reality/qa/steinweg-sued.json`): Nr. 23 Ø 3,0 ·
  29 Ø 3,29 · 33 Ø 3,14 · 34 Ø 3,43 · 32 Ø 3,29 · 24 Ø 3,29 · 27 Ø 3,29 · 18 Ø 3,0 – **keines bestanden**. Noch nicht
  bewertet: Nr. 4, 15-17, 20, 30 (gleiche Hauptlücken erwartet). Einbindung ins Straßenbild überall 4.
- [x] **P4 Teil 3 – Lücken aus der QA**, nach Wirkung sortiert:
  1. **Fensterformat je Haus** (betrifft fast alle): Glas ist überall ≈ halbe Achse und hoch-schmal; die Fotos zeigen
     oft breite, fast quadratische Fenster (Nr. 23, 27 ≈ 1,1–1,2 × 1,3 m). Neues Merkmal Fensterbreite/-höhe (aus den
     Fotos über die Achsbreite geschätzt), Shader und Nische lesen es statt der festen Regel.
  2. **Erdgeschoss je Haus**: Pfeilerhalle mit Steinplatten/Säulen (Nr. 24, 32), schwarzer Granit mit Goldschrift
     (Nr. 29), graue Putz-Ladenzone (Nr. 34) – bisher überall Wandfarbe mit dunklen Öffnungen.
  3. **Dach**: Gauben auf steilen Dächern zu klein (Nr. 29: 5 große Segmentgauben in 2 Reihen), fehlende Segmentgauben
     (Nr. 23), Zwerchhaus in der Fassadenflucht statt hinter der Traufe (Nr. 23), Nr. 33 Walmdach mit umlaufendem
     Gesims statt Straßengiebel (LoD2-Dachform prüfen).
  4. **Farbe satter Töne in der Sonne** (Nr. 34 Altrosa → korallenrot, Nr. 23 Ocker → gelb): Entsättigung abhängig
     von der Sättigung statt fest 20 %.
  5. **Achsrhythmus** aus `merkmale.rhythmus` (Nr. 18: 3+3 mit breitem Mittelabstand statt 7 gleichmäßig).
  6. Befund Engine: diagonale Streifen (Schattenakne) auf Wänden bei streifendem Sonnenlicht in den Weitwinkel-
     Frontalbildern (Nr. 18, 33 um 10/16 Uhr), in den Abschnittsbildern nicht sichtbar.
  **Umgesetzt (02.12.2026, Datentextur jetzt 7 Texel je Haus):**
  - [x] 1. Fensterformat: neue Merkmale `fensterAchse` (Glasbreite / Achsweite) und `fensterHB` (Höhe / Breite), aus den
    Fotos gemessen für Nr. 18, 23, 24, 27, 29, 32, 33, 34 (Texel 5). Der Shader setzt daraus `sxW`/`syW` (Grenzen 0,9–1,6
    bzw. 0,55–1,1, oberstes Geschoss × 0,92), Faschen dürfen dann bis 5 cm an die Hauskante. Ergebnis: breite, fast
    quadratische Fenster bei Nr. 23 und 27. Fehler unterwegs behoben: das Schaufensterraster lief über das gestauchte
    `gp.x` mit und verlor seine Pfeiler → DB-Läden rechnen mit der echten Lage `uLoc / bw`.
  - [x] 2. Erdgeschoss je Haus: Merkmale `egArt` (putz, quader, granit, fliesen) und `egFarbe` (Texel 6): Nr. 23 rotbraune
    Steinpfeiler, 24 helle Steinplatten-Pfeilerhalle, 27 braune Fliesen, 29 schwarzer polierter Granit (Rauheit 0,22),
    32 gequaderte graue Pfeilerhalle, 34 graue Putz-Ladenzone. Bei Quadern reichen die Öffnungen bis zum Boden.
  - [x] 3. teilweise: Segmentgauben 1,35 statt 1,1 m breit. Offen: Gaubenzahl/-farbe, Nr. 33 Walmdach, Nr. 23 Zwerchhaus
    in der Flucht, Nr. 29 steiles Dach mit Gauben 3+2.
  - [x] 4. Farbe: Entsättigung nach Sättigung (`WALL_SAT` [0,85, 0,35]: Pastell 0,82 … Nr. 23 0,62).
  - [x] 5. Achsrhythmus „a+b“ (`merkmale.rhythmus`, Pause 0,8 Achsweiten, Hauptfassade trägt dann genau die
    recherchierten Achsen): Nr. 18 jetzt 3+3 mit Mittelpfeiler.
  - Messlauf `cr-steinweg-p4c` im Budget: GPU 5,6 ms (Grenze 6,13), 1.157 Aufrufe, 5,55 Mio. Dreiecke.
- [x] **P6 QA, Runde 2** (Bilder `cr-p4c2-haeuser`, Nahansichten `eg32/eg24/eg34`): Nr. 34, 32, 27 Ø 3,86 · 24 und 29
  Ø 3,71 · 18 Ø 3,43 · 23 und 33 Ø 3,29 – noch keines bestanden. Nr. 29 und 33 scheitern am Dach (Kriterium 2).
- [x] **Dach je Haus, Teil 1** (02.12.2026): Ursache der fehlenden/falsch sitzenden Aufbauten war die Platzprüfung in
  `lodDormers`: Nr. 23 und 29 haben Mansarddächer, deren steile Unterfläche nur 1,5–2 m tief ist – Gauben und
  Zwerchhaus fielen dort durch und landeten auf der oberen Fläche. Recherchierte Aufbauten prüfen jetzt mit kleinem Rand
  (Gauben) bzw. nur die Frontlinie (Zwerchhaus). Neu: Gaubenfarbe Front/Wangen (`gauben.farbe`, `gauben.wangen`;
  Nr. 34 weiß mit Schieferwangen, 29 hell, 23 hell mit dunklen Wangen, 18 Schiefer), mehrere Fenster je Dachhaus
  (`plan.win` aus `zwerchhaus.fenster`, Nr. 32 je 2), Nr. 34 drei statt vier Gauben (Foto). Ergebnis
  (`game.world.realityDormers`): Nr. 29 jetzt 3 + 2 Segmentgauben wie auf dem Foto, Nr. 23 Zwerchhaus in der
  Fassadenflucht + 2 Gauben, Nr. 5-7 8 und Nr. 19 3 Aufbauten (vorher 7 bzw. 2). Prüfhilfe `game.world.dormerDebug`
  (Fläche, Neigung, Höhe je DB-Dachfläche). Bilder: `bench/shots/cr-p4d-dach/` (von oben), `cr-p4d-haeuser/`.
  Offen: Nr. 18 bekommt weiter keine Gauben (Fläche prüfen), Nr. 33 Dachform aus LoD2 (Zwerchhaus fassadenbündig).
  Messlauf `cr-steinweg-p4d` war ungültig (Vorschau ausgeblendet: 245 s statt ≈ 85 s, GPU 10,6 ms); wiederholt als
  `cr-steinweg-p4d2` bei sichtbarer Vorschau: 82,8 s, GPU 4,16 ms, 973 Aufrufe, 5,05 Mio. Dreiecke – im Budget.
- [x] **P6 QA, Runde 3** (02.12.2026): **Nr. 34, 32, 29 bestanden** (je Ø 4,0, Status „qa-bestanden“, erste Häuser des
  Pilots). Nicht bestanden: Nr. 27 Ø 3,86 (Holzverdachungen 1. OG), 23 Ø 3,71 (braune Faschen, Ocker), 24 Ø 3,71
  (Zwerchhaus mit Flachdach, Gesims über dem EG), 18 Ø 3,43 (Schiefergauben werden nicht gebaut, Farbe), 33 (Dachform
  aus LoD2). Noch nicht bewertet: Nr. 4, 15-17, 20, 30. Stand: `recherche/reality/fortschritt.md`.
- [x] **Runde 4** (02.12.2026): Nr. 27 Holzverdachungen 1. OG (`verdachung` „1. OG gerade, Holz dunkel“ in der dunklen
  Gliederungsfarbe), Nr. 24 kräftiges EG-Gesims (`gesimse` + `eg-stark`: Band 0,42 m mit tiefem Schatten) und
  schiefergraues Zwerchhaus (`zwerchhaus.farbe`), Nr. 23 graubraune Faschen, kräftige Töne etwas stärker entsättigt
  (`WALL_SAT` [0,85, 0,4]). Gauben: zweiter Versuch tiefer und enger, wenn die Fläche zum First schmal zuläuft
  (Walm/Zelt) – Nr. 18 jetzt 2 Schiefergauben, Nr. 1 jetzt 6 (vorher 4). Fehler behoben: Zahnschnitt-Bit wurde mit
  jedem höheren Bit fälschlich gesetzt. Messlauf `cr-steinweg-p4e`: 85 s, GPU 4,52 ms, 1.056 Aufrufe – im Budget.
  **QA Runde 4: Nr. 27, 24, 23 bestanden** → zusammen 6 Häuser „qa-bestanden“ (34, 32, 29, 27, 24, 23). Nr. 18 Ø 3,71
  (Greige in der Sonne zu gelb), Nr. 33 scheitert an der LoD2-Dachform.
- [x] **Runde 5/6** (02.12.2026): Nr. 4, 15-17, 20, 30 gesichtet. Konsolen größer (bis 0,78 m unter der Traufe, alle 0,62 m,
  unten verjüngt; Nr. 20), EG-Art Nr. 4 (dunkler Eckpfeiler), 20 und 30 (Putz), Schindel-Zwerchhaus Nr. 30, neue Merkmale
  `faschen: keine` (Faschen in Wandfarbe) und `gesimse: gurt-stark` (alle Gurtgesimse 0,4 m mit tiefem Schatten).
  Messläufe `cr-steinweg-p4f` (GPU 4,26 ms) und `cr-steinweg-p4g` (4,38 ms, 968 Aufrufe) im Budget.
  **Nr. 30 bestanden** → 7 Häuser „qa-bestanden“ (34, 32, 30, 29, 27, 24, 23). Nicht bestanden: Nr. 20 Ø 3,86 (Walmdach
  über Eck fehlt – LoD2), Nr. 4 Ø 3,43 (Schmalseite 2 Achsen, LoD2-Front mit 4), Nr. 18 Ø 3,71 (Farbe), Nr. 33 (LoD2-Dach).
  Nr. 15-17 nicht bewertbar: LoD2 fasst das niedrige Nr. 15 (Mansarde) und das hohe Kaufhaus Nr. 17 zu einem Baukörper
  zusammen – braucht eine Trennung der Geometrie.
- [x] **P5 Premium, Teil 1** (02.12.2026): neue EG-Arten `arkade` (Rundbögen bis zum Boden, hellere Bogenlaibung) und
  `segment` (Segmentbögen) – Nr. 1 Sandstein-Rundbogenarkade + Schiefergauben + schmale hohe Fenster, Nr. 19 graue
  Segmentbogen-Ladenzone + Verdachungen 1. OG + weiße Gauben mit Schieferwangen (Code `ed4d9a2`, Status über
  `umsetzung.commit` auf „umgesetzt“). Messlauf `cr-steinweg-p5`: 84 s, GPU 4,52 ms, 1.058 Aufrufe – im Budget.
  **Nr. 1 und 19 bestanden → 9 von 30 Häusern „qa-bestanden“** (1, 19, 23, 24, 27, 29, 30, 32, 34).
- [x] **P5 Premium, Teil 2** (03.12.2026): weitere Commons-Vorschaubilder lokal geladen (`commons.js thumbs --max 4`,
  53 Bilder, nicht im Repository). Nr. 31 hatte nur ein Nachbarfoto – mit dem eigenen Foto der Straßenfront
  (`Coburg-Steinweg31v`) Merkmale vervollständigt (3 Geschosse, 4 Achsen, Eckquader, Konsolgesims, Verdachungen 1. OG,
  Arkade, Klinker-Zwerchhaus) → „geplant“ → umgesetzt (`ef808cc`). Neu: `merkmale.egVerhaeltnis` (EG-/OG-Höhe aus dem
  Foto; bei Nr. 31 fiel die recherchierte Geschosszahl sonst durch die Grenzprüfung, EG > 5,6 m). Fehler behoben: die
  Materialtextur (P3) übermalte bei Klinker-/Sandsteinwänden die Gliederung – Gliederungspixel (`fOrn`) lässt sie jetzt
  aus (Putzhäuser: Gesimse/Lisenen jetzt ohne Putzstruktur, glatt in der Gliederungsfarbe). Messlauf `cr-steinweg-p5b`:
  85 s, GPU 4,52 ms, 1.050 Aufrufe – im Budget. **Nr. 31 bestanden → 10 von 30 „qa-bestanden“.**
  Hinweis Messumgebung: Nach einem Neustart der Vorschau galt der abgebrochene Seitenaufbau als Absturz, das Spiel startete
  auf „mobil“ – Bench-Seiten deshalb mit `?grafik=voll` laden und `game.post.level === "hoch"` prüfen; zweite Spiel-Tabs
  vor Messläufen schließen.
- [x] **P5 Premium, Teil 3** (03.12.2026): Nr. 5-7 Rundbogen-Erdgeschoss, dunkle Mansardgauben, schlankere Fenster,
  Sandstein heller; Sandsteinstruktur gedämpft (Faktor 0,45 statt 1,0 – die CC0-Vorlage wirkte fleckig, das Foto zeigt
  glatte Quader). Code `b522849`, Status „umgesetzt“. Messlauf `cr-steinweg-p5c`: 82,5 s, GPU 4,44 ms, 956 Aufrufe – im
  Budget. QA Ø 3,43 – **nicht bestanden**: der Eckerker über drei Geschosse mit welscher Haube fehlt (braucht eigene
  Geometrie), ebenso Bossenquader-Sockel und paarweise Achsen.
- [x] **Nr. 21 und 22 nach eigenen Fotos** (03.12.2026): restliche Commons-Vorschaubilder geladen (61 lokal); Nr. 21
  (`Coburg-Steinweg-21`: 7 Achsen, Verdachungen 1. OG, hell gequadertes EG) und Nr. 22 (`Coburg-Steinweg-22`: Giebel aus
  LoD2, gelbe Putz-Ladenzone) → „geplant“ → umgesetzt. Neu: `merkmale.rahmen` (weiß/braun/dunkel, Texel 2.w).
  Messlauf `cr-steinweg-p5d`: 86 s, GPU 4,4 ms, 1.166 Aufrufe – im Budget. **Nr. 21 bestanden**; Nr. 22 Ø 3,71: die
  zwei Giebelfenster fehlen. Versuch, Fensterreihen über der Traufe zuzulassen, wirkungslos und zurückgenommen – der Giebel
  ist in LoD2 eine eigene Wandfläche oberhalb der Traufe, das Geschossraster der Hauptwand reicht nicht hinein
  (eigene Lösung nötig: Fenster je Giebelfläche).
- [x] **Nr. 18** (03.12.2026): Farbe oliv-greige (#b3b19b statt #bfb59a) und hellere EG-Putzzone nach dem Foto; Messlauf
  `cr-steinweg-p5e` (83 s, im Budget) → **bestanden**.
- [x] **Nr. 4 versucht** (03.12.2026): neue Merkmal-Option `achsenJe` (Achsen je Straßenfassade) und weitere Fensterformat-
  Grenzen (Glas ab 20 % der Achse). Bei Nr. 4 ohne Wirkung: die in der QA-Ansicht sichtbare Wand wird keiner recherchierten
  Fassadenkante zugeordnet (`matchWall` > 1,5 m daneben) und läuft im Zufallsraster – Datenänderung zurückgenommen.
  Nötig: Fassadenkanten von Nr. 4 in `steinweg-sued.json` gegen die LoD2-Wände prüfen.
- [x] **Restliste abgearbeitet** (03.12.2026):
  - Nr. 4: Hauptfassade (Steinweg) mit recherchierter Achszahl darf bis 6 m Achsweite (`LIM.achseHaupt`, betrifft kein
    anderes Haus), neues Merkmal `achsMassSeite` (Achsmaß der übrigen Straßenseiten, Nr. 4: 3,2 m), Georgengasse-Front
    um die Kanten 13/17 ergänzt (von Hand, mit Hinweis). → **bestanden**.
  - Nr. 22: Achsen 3 (→ 4 auf der 7,5-m-Wand, vorher Zufallsraster wegen zu kurzer recherchierter Front), Fensterreihe im
    Giebel über der Traufe (`merkmale.giebelFenster`, Texel 2.w + 4). → **bestanden**.
  - Nr. 5-7: **Eckerker als Geometrie** (`World.dbErker`, für `merkmale.erker`): achteckig an der Ecke zwischen
    Hauptfassade und anschließender Straßenfassade (auch bei in Stücke geteilter Front), vom 1. OG bis ein Geschoss über
    die Traufe, Fenster je Seite/Geschoss, Gesimsbänder, Konsole, welsche Haube mit Spitze; Prüfhilfe
    `game.world.realityErker`. Dazu Lisenen-Variante `paarweise` (zwischen je zwei Achsen). → **bestanden**.
  - Prüfhilfe `game.world.realityWalls` (je DB-Haus: Wandmitte, Richtung, Breite, zugeordnete Kante, Achsen).
  - Messläufe `cr-steinweg-p6b`/`p6c`: ≈ 84 s, GPU 4,59/4,28 ms, ≈ 1.050 Aufrufe – im Budget.
- [x] **Dachersatz im Code** (03.12.2026, Freigabe der Nutzerin: „Dächer im Code ersetzen wie beim Erker“, `data/lod2.js`
  bleibt unverändert): `merkmale.dachErsatz { kante, tiefe, form: walm|sattel|mansard, giebel: [Ende0, Ende1], traufe, first,
  wandHoch }` beschreibt ein Rechteck hinter der Straßenfassade; `FacadeLayout.roofZone` liefert es, `World.dbRoof` baut dort
  das Dach (First entlang der längeren Seite, Walmflächen, Giebelwände zum Nachbarn, Mansarde mit Knick bei 70 %,
  Abschlusswand zum höheren Nachbarbau, Überstand 0,3 m, Deckung/Farbe wie die übrigen DB-Dächer, Gauben/Zwerchhaus über
  `lodDormers`). LoD2-Dachflächen, deren Mitte in der Zone liegt, entfallen; Wände in der Zone werden auf die Traufe gekappt.
  Prüfhilfe `game.world.realityRoofs`. Lehre: Flächen, die nur in die Zone hineinragen, nicht entfernen – das riss beim
  zusammengefassten Baukörper Nr. 15-17 ein Loch in das Dach des Nachbarbaus.
  - Nr. 20: Walmdach über Eck → **bestanden**. Nr. 33: Walmdach, Giebelwand zum Nachbarn, Zwerchhaus mit 3 Fenstern →
    **bestanden**. Nr. 15: eigenes Mansarddach mit 2 Gauben und Abschlusswand zum Kaufhaus Nr. 17 → Ø 3,86, nicht
    bestanden (Nr. 17 selbst ist nicht recherchiert; LoD2 behandelt beide als ein Haus).
  - Messläufe `cr-steinweg-p6d`/`p6e`: ≈ 85 s, GPU 4,58/4,43 ms – im Budget.
- [ ] **Stand Pilot Steinweg Süd (03.12.2026)**: **17 von 30 Häusern „qa-bestanden“** (1, 4, 5-7, 18, 19, 20, 21, 22, 23,
  24, 27, 29, 30, 31, 32, 33, 34), 1 umgesetzt ohne Bestehen (15-17, braucht eine Recherche zu Nr. 17 als eigenem Haus).
  Offen:
  - **ohne eigenes Foto**: Nr. 6, 13, 16, 25, 26, 28 (nur Nachbarfoto), Nr. 8–14 (kein Foto). Commons und Mapillary sind
    ausgeschöpft – neue Fotos nötig.
  - ~~TSL-Zwilling (WebGPU) für alle P2–P5-Merkmale~~ → erledigt 05.12.2026 (unten).
- [x] **TSL-Zwilling für PROJECT COBURG REALITY** (05.12.2026, nur `?gfx=webgpu`, WebGL unverändert):
  - `js/tsl-facade.js`: Stadtzweig auf den Stand des WebGL-Fassadenshaders gebracht – Datentextur mit 7 Texeln je Haus
    (vorher fälschlich /3 gerechnet), Achsen/Rhythmus/Lücken, Geschossraster für Altstadt und DB-Häuser (`altGrid`),
    Ladenzone mit EG-Art (Pfeilerhalle, Arkaden, Segmentbögen, EG-Material), P2-Fensternische mit Rahmenfamilien und
    Rahmenfarbe, Laibungsschatten, Fensterbank, Verdachung, Brüstungsfeld, P3-Wandmaterial aus den Material-Arrays (mit
    Normal Map), P4-Gliederung (Gurt-/Traufgesims, Konsolen, Zahnschnitt, Lisenen paarweise und an Ecken), Rückstrahlung
    vom Boden wie in WebGL. Die Normale wird jetzt in der Farbstufe mitgerechnet (vorher stand Raster und Schleife doppelt
    im WGSL).
  - `js/tsl-materials.js` (`roof`): Dachdeckung der DB-Häuser (Biberschwanz als Form, Schiefer/Falzziegel aus den
    Dach-Arrays mit Relief), Dachfarbe aus der DB.
  - `js/world.js`: im WebGPU-Modus bekommt jede Topf-Geometrie `aBldg` (Nullen, wo kein DB-Haus), sonst warnt three.js.
  - `js/bench.js`: `snap`/`fix`/`restore` nutzen im WebGPU-Modus die Leinwand der Probe (vorher kamen Aufnahmen aus
    der unsichtbaren WebGL-Leinwand).
  - Vergleich gegen WebGL (Ordner `bench/shots/cr-webgl-ref` ↔ `cr-webgpu-neu2`, Nr. 1, 5-7, 19, 20, 24, 30, 31, 33):
    Fassaden praktisch gleich. Restunterschiede sind keine Fehler der Portierung, sondern die bekannte Lücke „WebGPU ohne
    PBR“ (`surfaceMat` nimmt dort Lambert, Nachzug G10): Schieferdächer wirken dunkler (in WebGL hellt die
    Himmelsspiegelung sie auf), Erker und Gauben (Topf `plain`) dunkelgrau statt hellgrau, Nachbardächer etwas röter.
  - Beobachtet, schon vorher so: WebGPU-Start ca. 45 s mit ~1 Bild/s, bis alle Pipelines übersetzt sind (Stand vor der
    Änderung gleich langsam). Nach vielen Größenwechseln in derselben Sitzung (`bench.fix`) kann die Schattenkarte
    ungültig werden („Destroyed texture ShadowDepthTexture“), dann zeichnen beschattete Lambert-Flächen schwarz – nach
    Neuladen nicht mehr. Die CSM-Schatten der Probe werden nie aufgebaut (`csm.mainFrustum` bleibt leer, Zuweisung des
    `shadowNode` kommt zu spät) – eigener Punkt für G10.
- [ ] Danach P5 Premium Nr. 1, 5-7, 19, 31. Wahrzeichen, Karte, Straßen und `data/*.js` (außer der
  neuen `data/reality.js`) bleiben unverändert.

### 7.7 Nach v3.34.0 (Straßen und Tutorial)

- [x] v3.34.0 auf `main` übernommen und gepusht (01.12.2026).
- [ ] Tutorial auf dem Handy/Touch einmal echt durchspielen (Texte für Stick und Knöpfe).
- [ ] Optional: Tutorial-Schritte für Waffen (erste Waffe), Wohnung/Garage und Schnellreise auf dem Stadtplan.
- [ ] Flächen der Innenstadt (Parkplätze, Plätze, `plazaArea`) auf dieselbe Weise gegen durchstoßendes Gelände prüfen.

### 7.6 Nächste Schritte Story-Modus (nach v3.22.0)

- [x] v3.22.0 (Kapitel 1) auf `main` übernommen und gepusht (24.11.2026).
- [x] v3.23.0 (Kapitel 2) auf `main` übernommen und gepusht (25.11.2026).
- [x] Kapitel 2 (Missionen 6–10) umgesetzt (v3.23.0).
- [ ] Kapitel 1 im echten Spiel ohne Abkürzungen durchspielen (Fahrzeiten und Zeitlimits feinjustieren; Treffpunkte bei
  allen Grafikstufen ansehen; Handy/Touch: Dialog antippen).
- [x] Kapitel 3 (Missionen 11–15) umgesetzt (v3.24.0).
- [x] v3.24.0 auf `main` übernommen und gepusht (25.11.2026).
- [x] Kapitel 4 (Missionen 16–20) umgesetzt (v3.25.0).
- [x] v3.25.0 auf `main` übernommen und gepusht (25.11.2026).
- [x] Kapitel 5 (Missionen 21–25) umgesetzt (v3.26.0) – Phase 4 fertig.
- [x] v3.26.0 auf `main` übernommen und gepusht. Vorhanden seit v3.23.0: KI fährt Story-Autos (`autoDrive`),
  Beschatten, Prüfpunkte, Belauschen; noch nötig: Verfolgung zu Fuß (Sarah, M11), Schleichen mit Sichtkegeln (M14),
  Fotografieren, Polizeiflucht als Missionsziel (M16), Wahl zwischen zwei Markern (M19).
- [x] Kapitel 6 (Missionen 26–30) umgesetzt (v3.28.0), dazu der Supersportwagen (v3.27.0).
- [x] v3.27.0 und v3.28.0 auf `main` übernommen und gepusht.
- [x] Kapitel 7 (Missionen 31–35), drei Enden, Abspann, freies Spiel (v3.29.0) – Phase 5 fertig, Story komplett.
- [x] v3.29.0 auf `main` übernommen und gepusht.
- [ ] Ganze Story einmal mit echter Steuerung durchspielen (Schleichen, Fußverfolgungen, Polizeiflucht, Rammen, Tempo der Verfolgungen).
- [x] Nebenmissionen (`STORY.md` 6): Kfz-Weber-Aufträge, Taxi, Bratwurst-Lieferdienst, Voss-Plakate sammeln (v3.35.0, siehe 7.13).
- [ ] Polish: Lippen-/Kopfbewegung der 3D-Figuren, eigene Innenräume (Voss-Villa, Redaktion), Story-Musik.

### 7.1 Grafik-Fahrplan „GTA-V-Realismus, regionale Architektur, WebGPU“ (seit 02.11.2026)

Arbeitszweig: **`grafik/regionale-architektur`** (von `origin/main` v3.4.0). Nie direkt auf `main`, kein Deployment
ohne Freigabe (Vercel veröffentlicht `main` automatisch). Jede Phase wird einzeln vorgestellt, freigegeben und getestet.

**Regeln für alle Phasen**
- Gilt für die **ganze Karte**: Innenstadt (`world.js`, LoD2) und Landkreis (`region.js`, OSM-Häuser) samt
  Kleinstädten (Neustadt, Rödental, Bad Rodach, Seßlach …) und Dörfern.
- **Kein zufälliges Fachwerk, keine pauschalen Bauernhausfassaden.** Fachwerk, Fensterläden, Sandsteinsockel und
  Bauernhaus-Formen nur bei Häusern, deren Bautyp „historischer Kern“ belegt ist (Denkmal-Kennung `heritage`,
  Hofstelle im alten Ortskern). Ein Dorf ist nicht automatisch historisch: Neubaugebiete sehen aus wie deutsche
  Neubaugebiete (Putz, moderne Dächer, Garagen, Vorgärten), dazu Siedlungen der 1950er–70er, 1980er/90er, 2000er
  und Neubauten. Gewerbe, Industrie und moderne Ortsränder bekommen eigene Formen.
- OSM-Karte, Geometrie, Straßen, Kollision und alle Spielsysteme bleiben unverändert (Mehrspieler, Polizei, Rennen,
  Waffen, Wohnungen).
- **WebGL2 bleibt voll funktionsfähig und Standard.** WebGPU kommt schrittweise als zuschaltbarer Weg
  (`?gfx=webgpu`) und wird erst Standard, wenn er gleich gut aussieht und läuft.
- Neue Optik möglichst über Geometrie und Daten (Vertex-Attribute, Tabellen) statt über neue GLSL-Verzweigungen,
  damit die spätere TSL-Übersetzung klein bleibt.

**Ausgangslage (Analyse 02.11.2026)**
- three.js r160 als globales Skript (`js/boot.js` lädt `three.min.js`), `WebGLRenderer`, PCF-Schatten mit einer
  Schattenkarte; ≈ 1.000 Zeilen eigenes GLSL über `onBeforeCompile` (`world.js`: Fassade, Dach, Straße, Laub, Detail;
  `landscape.js`: 4 Shader; `post.js`: SSAO, Bloom, Nebel, ACES; `atmosphere.js`; `water.js`). WebGPU kennt
  `onBeforeCompile` nicht → TSL-Übersetzung nötig; neuere three.js-Versionen gibt es nur als ES-Module.
- Fast alle Materialien `MeshLambertMaterial`, Texturen zur Laufzeit gemalt (kein KTX2).
- Umland: Jedes kleine Wohnhaus wird „Landhaus“ (`region.js`, `RURAL_HOUSES`): steiles Satteldach, Läden,
  Sandsteinsockel, Staketenzaun; **38 % per Zufall Fachwerk** (`world.js`, `facadeShader`). `convert-region.js`
  speichert nur Typ, Höhe, Dachflag und verwirft `heritage` (1.306), `roof:shape` (5.642), `building:levels` (3.873),
  `roof:colour` (1.491), `start_date` (455).
- Kachelaufbau 14–26 ms im Hauptthread (Ruckler), ferne Häuser mit vollem Fassadenshader, 3–4 Mio. Dreiecke,
  700–800 Zeichenaufrufe.

**Phasen (Reihenfolge nach Freigabe 02.11.2026: Architektur zuerst)**

| Phase | Inhalt | Dateien | Aufwand |
|---|---|---|---|
| ✅ 1 | **Bautyp-Erkennung + Stilweiche (v3.5.0):** jedes Haus im Landkreis bekommt beim Umwandeln einen Bautyp (historischer Kern, Siedlung 50er–70er, EFH 80er/90er, Neubau ab 2000, Mehrfamilienhaus, Gewerbe, Industrie, Landwirtschaft, Nebengebäude, Sonderbau) aus Denkmal-Kennung, Ortskern-Abstand (Kirchen, Ortsmittelpunkte), Parzellen-Regelmäßigkeit, Sackgassen/Wendehämmer, Grundriss, OSM-Merkmalen. Das Spiel wählt danach Dachneigung, Farben, Sockel, Fenster, Läden, Fachwerk (nur belegt) und Gärten | `tools/classify-buildings.js` (neu), `tools/convert-region.js`, `data/region.js`, `js/region.js`, `js/world.js` (`facadeShader`), `js/landscape.js` (`buildVillage`), `tools/arch-stats.js` (neu) | M |
| ✅ 2 | Haustyp-Bibliothek und Umgebung (v3.6.0): Dachformen je Bautyp, Gauben, Balkone, Garagen/Carports, Zäune und Einfassungen, Gehsteige, Fußgängerverteilung nach Gegend und Tageszeit | `js/houses.js` (neu), `region.js`, `world.js`, `landscape.js`, `pedestrians.js`, `player.js`, `game.js`, `tools/convert-region.js`, `tools/classify-buildings.js` | L |
| ✅ 3 | Gewerbe, Industrie, moderne Höfe, Ortsränder (v3.7.0): Hallen je Art mit Fassaden, Toren und Dächern, Discounter mit Glasfront und Vordach, Tankstellen, Parkplätze, Zäune, Firmenschilder, Biogas/Silos, Fahrsilos, Ortstafeln | `js/archetypes.js` (neu), `region.js`, `world.js` (Stil 6/7), `props.js`, `landscape.js`, `boot.js` | M |
| ✅ 4 | (v3.8.0) Fassaden je Bautyp über eine Tabelle (Putz, Klinker, Holz, Blech; Kunststofffenster, Rollläden, Raffstores, bodentiefe Fenster); Innenstadt historisch genauer (zweites Fenstermuster, Gewände, Gauben, Gründerzeit-Gesimse; Fachwerk nur belegt nach `recherche/referenz-coburg.md`) | `world.js`, `props.js` | L |
| ✅ 5 | (v3.9.0, r186) three.js aktuell über ES-Modul in `js/boot.js` (als `window.THREE`), WebGL bleibt | `index.html`, `js/boot.js`, kleine Anpassungen | M |
| ✅ 6 | (v3.10.0) WebGPU-Probe `?gfx=webgpu`: Gelände + Häuser mit `WebGPURenderer` (WebGL2-Rückfall), Messung | `js/gfx-webgpu.js` (neu) | S |
| ✅ 7 | (v3.11.0) PBR-Materialbibliothek (eine Fabrik für alle Materialien, später auch Node-Materialien), Texturen als Atlanten/Arrays, KTX2, Budget je Qualitätsstufe | `js/materials.js` (neu), `world.js`, `region.js`, `landscape.js`, `props.js` | M–L |
| ✅ 8 | (v3.12.0) Leistung: Zeitscheiben, Höhen im Worker, vereinfachte ferne Kacheln (HLOD) bis 4,6 km, Bäume in wenigen InstancedMeshes (statt `BatchedMesh`, siehe 6), Impostors und Impostor-Wald | `region.js`, `world.js`, `js/tile-worker.js` (neu) | L |
| ✅ 9 | (v3.13.0, Rest v3.14.0) Straßen: Kreuzungsflächen mit Gehweg-Ecken, Zebrastreifen/Furten/Halt-/Wartelinien aus OSM, Kanaldeckel, Gullys, Flickstellen, Leitpfosten; Ampelmasten mit Schaltung, KI-Verkehr hält an Ampeln/Linien/Zebrastreifen, Haifischzähne, Fahrbahnpfeile | `world.js`, `region.js`, `js/signals.js` (neu), `traffic.js` | L |
| ✅ 10 | (v3.15.0) Licht und Wetter: gestaffelte Schatten (CSM), Spiegelungen auf nassen Straßen und Glas, Wolkenschatten, Lichtstrahlen, Scheinwerferkegel nachts | `game.js`, `post.js`, `atmosphere.js`, `world.js`, `js/carlights.js` (neu) | L |
| ✅ 11 | (v3.16.0–v3.17.0) WebGPU voll: alle Shader in TSL, Node-Nachbearbeitung, CSM; Entscheidung: WebGL bleibt Standard (WebGPU ≈ 3× CPU-Zeit) | `js/tsl-materials.js`, `js/tsl-facade.js`, `js/tsl-post.js` (neu), `gfx-webgpu.js` | XL |

**Stand:** Phasen 1–11 (v3.5.0–v3.17.0, bis 03.11.2026) umgesetzt und getestet (auf dem Branch, siehe 6). Der
Grafik-Fahrplan ist abgeschlossen (Fortsetzung als Plan in 7.3); WebGL bleibt Standard, WebGPU ist mit `?gfx=webgpu` vollständig zuschaltbar.
Nächste sinnvolle Schritte: WebGPU-CPU-Last senken (Render-Bundles, weniger Zeichenaufrufe), Pipelines vorab übersetzen
(`renderer.compileAsync`), damit neue Ansichten nicht haken; danach erneut messen. Ausbau Phase 10 später: unscharfe
Spiegelungen nach Rauheit, Autolack und Wasser in die Spiegelungen, Ampel- und Laternenlicht als Lichtteppiche.
Ausbau Phase 9 später: Fußgänger queren an Zebrastreifen und Ampeln, Strafe fürs Rotfahren, Abbiegephasen.
Offen aus Phase 8: Innenstadt als vereinfachte Fassung (dann auch aus über 4 km sichtbar),
Bodenbedeckung im Worker, WebGPU-Probe mit den weniger gewordenen Zeichenaufrufen neu messen. Offene Entscheidung: Branch nach Durchsicht auf `main` übernehmen (löst
Vercel-Deployment aus) – nur auf ausdrückliche Freigabe.

### 7.3 Grafik-Fahrplan 2 „GTA-V-Optik“ (Plan vom 03.11.2026, Entscheidungen siehe unten)

Ziel: Die ganze Welt (Innenstadt mit LoD2 und Landkreis mit OSM-Häusern, Orten, Feldern, Wäldern) soll so nah wie
möglich an die Bildwirkung von GTA V herankommen. Nur Plan, noch keine Umsetzung. Es gelten alle Regeln aus 7.1
(Branch, keine Pushes und Deployments ohne Freigabe, WebGL2 bleibt Standard, Fachwerk nur mit Beleg, jede Phase wird
einzeln vorgestellt, freigegeben und getestet).

**Feste Grenzen**
- `data/coburg.js`, `data/lod2.js`, `data/region.js`, `data/roadnodes.js`, Straßennetz, Kollision, Fahrphysik,
  Spielsysteme und Mehrspieler-Protokoll bleiben unverändert. Neue Daten kommen nur als **zusätzliche** Dateien dazu
  (z. B. `data/power.js`); fehlt so eine Datei, sieht das Spiel aus wie bisher.
- Neue Optik über Tabellen und Vertex-Attribute statt neuer Shader-Zweige (kleine TSL-Zwillinge, siehe 7.1).
- Stufen `mobil` und `leicht` bleiben, wie sie sind (gleiche Materialien, gleiche Kosten); Neues zuerst nur für
  Ultra/Hoch, Mittel bekommt eine billige Fassung.
- **Leistungsbudget je Phase** (Stufe Hoch, Messpunkte siehe G0): höchstens +1 ms GPU-Zeit je Bild, Zeichenaufrufe
  höchstens +5 %, Dreiecke höchstens +10 %, Bau-Schritte der Kacheln weiter unter `REGION.sliceMs` (4 ms), 99,9-%-Wert
  der Bauzeit auf der 9-km-Testfahrt nicht schlechter als 10 ms, kein zusätzlicher Speicher über 60 MB. Wer das Budget
  reißt, wird abgespeckt oder nur auf Ultra eingeschaltet.

**Ausgangslage (Analyse 03.11.2026)**
- Welt fast nur `MeshLambertMaterial` mit eigenen Shadern (Fassade, Dach, Straße, Laub, Gelände): kein Glanz, keine
  Rauheit, Spiegelungen nur über SSR und den Himmelsverlauf. PBR (`Mat.make`) nutzen bisher nur Autos und Masten.
- Licht: Halbkugel-Licht + Sonne mit festen Grundfarben, Umgebungsbild aus dem Himmel; Belichtung fest (1,12),
  Farbkorrektur fest. Nachts Leuchtfenster, Laternenkegel am Boden und Bloom, aber kein Laternenlicht an Fassaden.
- Autos aus wenigen ausgezogenen Profilen und Quadern (Scheinwerfer und Rückleuchten als Quader, keine Bremslichter,
  kein Innenraum).
- Bäume aus Kronen-Karten mit Impostors; Alpha-to-Coverage ist schon an. Gelände: Luftbild + gemalte Detailtexturen,
  keine eigenen Hangflächen (Fels, Erde) und kein Geländeschatten bei tiefer Sonne.
- Keine GPU-Zeitmessung (nur Bildzeit `game.post.ft`), daher erst messen, dann bauen.

**Phasen (Priorität nach Wirkung je Aufwand)**

| Phase | Inhalt | Technischer Ansatz | Dateien | Aufwand |
|---|---|---|---|---|
| G0 | **Mess- und Vergleichsstand** (Voraussetzung für alles) | GPU-Zeit per `EXT_disjoint_timer_query_webgl2` in `?gfx=stats` (je Durchgang: Schatten, Szene, SSAO, SSR, Post). Skript `tools/shots.js` für die Konsole: 12 feste Kamerapunkte (Markt, Bahnhof/Lossaustraße, Veste, Ketschengasse, Neustadt Markt, Neubaugebiet Rödental, Gewerbegebiet, Dörfles-Esbach Wiese/Wald, A 73-Talbrücke, Seßlach, Feldflur Meeder, Itzufer) × 4 Uhrzeiten (8, 13, 19,5, 23 Uhr) × 3 Wetter (klar, Regen, Nebel); eingefrorene `game.atmo.time` und `performance.now`, frischer Tab je Durchgang. Prüfsummen (SHA-256) aller `data/*.js` als Schutz der Karte | `js/gfx-webgpu.js` (`measureWebGL`), `tools/shots.js`, `tools/data-hash.js` (neu) | S |
| G1 | **Licht-Tabelle wie ein „Timecycle“** + Umgebungslicht + Belichtung + Farblook | Eine Tabelle Stunde × Wetter (Sonnenfarbe/-stärke, Himmel oben/unten, Nebelfarbe/-dichte, Belichtung, Bloom-Schwelle, Farbton Lichter/Schatten, Sättigung, Wolkenfarben), weich interpoliert, ersetzt verstreute Einzelwerte. Umgebungslicht aus dem Himmel als Kugelflächen-Licht (`LightProbe`, SH aus dem bestehenden PMREM-Bild, nur bei Wechsel neu) statt fester Halbkugel. Augenanpassung: mittlere Helligkeit aus der kleinsten Bloom-Stufe, träge nachgeführt (Tunnel, Nacht, Gegenlicht). Farblook über eine 3D-LUT (32³, aus der Tabelle gemischt) statt fester Kurve. Fast kostenlos (< 0,2 ms) | `js/atmosphere.js`, `js/game.js` (`syncNight`), `js/post.js`, später `js/tsl-post.js` | M |
| G2 | **PBR-Materialien für die Welt** (Fassaden, Dächer, Straßen, Gelände, Requisiten) | Fassaden-, Dach- und Straßenshader von Lambert auf `MeshStandardMaterial` (über `Mat.make`, je Stufe abgestuft): Rauheit/Metall aus der bestehenden Fassadentabelle je Baustoff (Putz 0,9, Klinker 0,8, Sandstein 0,85, Blech 0,45/0,6, Glas 0,05, Ziegel 0,7, Bitumen 0,6), Kanal in der vorhandenen Maske. Nässe senkt die Rauheit (statt nur Farbe). Glanz-Kantenglättung (Rauheit aus der Normalenstreuung) gegen Flimmern. Verwitterung: Schmutzkante am Sockel, Regenspuren unter Fensterbänken und Gesimsen, Moos/Algen an Nordseiten alter Häuser (Bautyp), alles aus Weltlage und Bautyp, keine neuen Texturen. Gelände bleibt diffus (Luftbild), bekommt nur Nässeglanz. Kosten: Standard statt Lambert auf großen Flächen ≈ 0,5–1 ms → genau messen; Mittel: Lambert mit Glanzpunkt | `js/world.js` (`facadeShader`, `roofShader`, `roadShader`), `js/region.js`, `js/materials.js`, `js/props.js`, `js/tsl-facade.js`/`js/tsl-materials.js` | L |
| G3 | **Vegetation** | Laub: Durchscheinen bei Gegenlicht (Rückseiten-Term), Kugelnormalen der Krone für weiches Licht, Farbschwankung je Instanz (Farbton, Helligkeit), Wind je Ort statt je Instanz. Baumarten nach Daten: OSM `leaf_type`/`genus`/`species` an Einzelbäumen und Wäldern, Nadelwald im Forst, Obstbäume nur an Gärten und Streuobst (`landuse=orchard`), Alleebäume an Straßen mit OSM-Baumreihen (`natural=tree_row`). Waldrand mit Sträuchern und Jungwuchs (Streifen 6–10 m), Hecken als Körper. Impostors mit Normalen (8 Blickwinkel, beleuchtet wie nahe Bäume), damit der Übergang bei 600 m nicht springt. Gras: Farbe am Rand an das Luftbild angeglichen, dichter an Wegrändern | `js/world.js` (`treeCrown`, `treeAssets`, `leafShader`), `js/region.js` (`TreeSet`), `js/landscape.js`, `tools/convert-region.js` nur, falls Baumarten noch fehlen (dann als **eigene** Datei `data/trees-kind.js`) | L |
| G4 | **Fahrzeuge** | **Freie CC0-Modelle (glTF)** statt der gebauten Kästen, darunter mehrere Supersportwagen; Quelle und Lizenz je Modell in `assets/cars/LIZENZEN.md`. Fiktive Marken wie in GTA V (keine echten Namen, Logos oder Embleme). Aufbereitung offline (`tools/cars.mjs`): auf Spielmaß skalieren, Teile nach Material trennen (Lack, Glas, Chrom, Gummi, Leuchten, Räder als eigene Knoten fürs Drehen und Lenken), zwei LOD-Stufen, meshopt + KTX2, je Modell ≤ 25k Dreiecke nah / 3k fern. Fahrwerte, Maße und Kollisionsquader je Typ bleiben exakt; neue Sportwagen bekommen eigene Werte im bestehenden Schema. Fehlt ein Modell, nimmt das Spiel die heutige Form. Dazu: Leuchten als eigene Formen mit gemalter Textur (Reflektor, Tagfahrlicht-Streifen, LED-Rückleuchten); **Bremslicht, Blinker (KI biegt ab), Rückfahrlicht** rein optisch aus vorhandenen Werten (`throttle`, Lenkung, Rückwärtsgang). Innenraum-Silhouette (Sitze, Lenkrad, Armaturenbrett) hinter getöntem Glas mit Fresnel. Schmutz und Kratzer im Lack nach `damage` (Shader-Maske), Reifen mit Flanke und Profil. Kennzeichen „CO-…“ variieren (ein Atlas). LOD: nahe Fassung bis 60 m, sonst die heutige; Zeichenaufrufe je Auto nicht mehr als heute (Teile je Material zusammengefasst) | `js/vehicle.js`, `js/materials.js`, `js/carlights.js`, `js/traffic.js` (nur Blinker-Signal lesen) | L |
| G5 | **Gebäude-Details aus der Nähe** (ganze Karte, nach Bautyp) | Nur in Kacheln unter ≈ 250 m, als Dreiecke in den bestehenden Kachel-Töpfen: Fensterrahmen und Fensterbänke als Geometrie (Einzug 8–15 cm), Fallrohre und Dachrinnen, Schornsteine nach Bautyp, Satellitenschüsseln/Klimageräte an Mehrfamilien- und Gewerbehäusern, Vordächer über Haustüren, Hausnummernschilder. **Solaranlagen nur mit Beleg:** OSM `generator:method=photovoltaic` bzw. Dachfläche mit dunkelblauem Anteil im Luftbild (Erweiterung von `tools/roof-colors.ps1`, eigene Ausgabedatei). Innenstadt: Gewände, Gesimse und Erker bekommen echte Tiefe statt nur Normalen | `js/houses.js`, `js/archetypes.js`, `js/region.js`, `js/world.js`, `tools/roof-colors.ps1`, neu `data/solar.js` | L |
| G6 | **Landschaft** | Geländeschatten bei tiefer Sonne: je Kachel im Worker eine kleine Horizontkarte (8 Himmelsrichtungen), im Geländeshader nach Sonnenstand ausgewertet (Täler im Abendlicht dunkel). Steile Hänge (> 30°) mit Erde/Fels über Weltprojektion statt verzogenem Luftbild. Großflächige Farbschwankung gegen die Unschärfe des Luftbilds aus der Nähe. **Strommasten und Freileitungen** aus OSM `power=line/tower/pole` (neue Datei `data/power.js`, eigenes Abrufskript), Weidezäune an Weiden, Hochsitze am Waldrand, Feldscheunen (die Punkte aus 7.2) | `js/tile-worker.js`, `js/landscape.js`, `js/region.js`, neu `tools/fetch-power.js`, `tools/convert-power.js` | M–L |
| G7 | **Straßenraum und Requisiten** | Aus OSM (zusätzliche Datei): Bushaltestellen mit Häuschen, Laternen nach `highway=street_lamp` (Ersatz der geschätzten, wo vorhanden), Verkehrsschilder (`traffic_sign`, Ortsschilder vorhanden), Briefkästen/Glascontainer an `recycling`. Straßenbelag: Ölflecken, Risse, Laub, Teerfugen, Reifenspuren an Kreuzungen als Abziehbilder in den bestehenden Markierungs-Töpfen. **Geparkte Autos** nur auf OSM-Parkplätzen (`amenity=parking`) und Einfahrten/Carports, nie auf der Fahrbahn; Anzeige als Instanzen. Sie sind Hindernisse (Quader) und werden per `E` zu einem echten `Vehicle`, das sich klauen lässt (Zeugen und Fahndung wie im Verkehr) | `js/props.js`, `js/region.js`, `js/world.js`, `js/archetypes.js`, neu `tools/fetch-street-furniture.js` | M–L |
| G8 | **Nacht wie in GTA V** | Laternen, Ladenschilder und Leuchtfenster beleuchten Fassaden und Autos: Lichtvolumen als Instanzen (Kugeln, additiv), die im Tiefenbild die Weltlage und die Normale rekonstruieren (wie die SSAO) und Licht nach Abstand und Winkel addieren; die Oberflächenfarbe wird aus dem Szenenbild geschätzt. Bis 128 Lichter um die Kamera, nur Ultra/Hoch. Ferne Orte als Lichterteppich (leuchtende Punkte in den HLOD-Kacheln), Lichtglocke über Coburg am Nachthimmel | `js/post.js`, `js/props.js`, `js/region.js` (`farSteps`), `js/atmosphere.js` | M |
| G9 | **Himmel, Wolken, Wasser, Kamera** | Wolkenschicht mit Licht (Silberrand, Unterseite dunkel, Abendrot von unten), passend zu den Wolkenschatten aus 10b. Wasser: Uferschaum, Fließrichtung entlang der Flussmittellinie, Wasser in die Spiegelungen (SSR-Stärke). Dezente Bewegungsunschärfe der Kamera bei hohem Tempo (Tiefenbild + Kamerabewegung, nur am Bildrand und ab ≈ 80 km/h), im Grafikmenü (`O`) und per `?blur=0` abschaltbar, Einstellung gespeichert | `js/atmosphere.js`, `js/water.js`, `js/post.js` | M |
| G10 | **WebGPU nachziehen** | TSL-Zwillinge für alles aus G1–G9; WebGL bleibt Standard | `js/tsl-*.js`, `js/gfx-webgpu.js` | L |

Empfohlene Reihenfolge: G0 → G1 → G2 → G3 → G4 → G5 → G6 → G7 → G8 → G9 → G10. G1 und G2 bringen den größten Sprung
in Richtung GTA V (Licht und Glanz wirken auf jedes Bild), G3/G4 die zweitgrößte (Bäume und Autos sieht man immer).

**Tests in jeder Phase**
1. **Karte unverändert:** `tools/data-hash.js` vergleicht die Prüfsummen aller vorhandenen `data/*.js` mit G0; Zahl der
   Kacheln, Häuser, Straßenknoten und -kanten in `game.world.region` gleich; `collideCircle`/`heightAt`/`nearestRoad`
   an 500 festen Punkten bitgleich.
2. **Spielbarkeit:** Start am Bahnhof, Auto klauen, Fahrt 9 km über Land, Fahndung mit 3 ★ und Entkommen, ein Rennen
   starten, Waffe schießen, Wohnung betreten, Schnellreise; `node tools/mp-test.js` (27 Prüfungen) und P2P-Probe
   `?server=p2p`; keine Konsolenfehler, keine fehlerhaften Shader-Programme (`renderer.info.programs`).
3. **Bildvergleich:** alle G0-Punkte vorher/nachher als Bildpaare (gleiche Uhrzeit, gleiches Wetter, frischer Tab).
   Stufen `mobil`/`leicht` müssen pixelgleich zum Stand vorher bleiben (außer wo ausdrücklich geändert).
4. **Leistung:** GPU-Zeit je Durchgang, Bildzeit, CPU-Zeit, Zeichenaufrufe, Dreiecke, `renderer.info.memory`,
   `region.stats.maxStep` an allen Messpunkten; Testfahrt 9 km (99,9-%-Wert). Messung mehrfach (Verkehr und Figuren
   rauschen), Median. Bei Überschreitung des Budgets: abspecken oder nur Ultra.
5. **Rückfall:** `?three=160`, `?gfx=webgpu` (bis G10 dürfen neue Effekte dort fehlen, aber nichts darf brechen),
   `?worker=0`, `file://`.
6. Ergebnis, Messwerte und Grenzen in Abschnitt 6 eintragen, dann Freigabe der nächsten Phase.

**Stand 10.11.2026:** G0, G1, G2, G3a, G3b, G4a, G5b, G6a, G6b, G7a, G7b, G8a, G8b, G9a, G9b und geparkte Autos in der
Innenstadt umgesetzt, getestet und committet (Details in 6). Alle Phasen ohne Downloads sind damit durch.
Kleinere Reste ohne Downloads: Geländeschatten auch für Gras/Bäume/Häuser (in der Nachbearbeitung), Reifenspuren an
Kreuzungen, Rinnen an Walm-/Pultdächern, Impostors mit Normalen, Solaranlagen nur mit Beleg (Auswertung der
Dachfarben im Luftbild, `tools/roof-colors.ps1`).
G4 Automodelle umgesetzt (Sketchfab, CC BY 4.0, siehe 6); offen dort der Stadtbus. Neue OSM-Daten (Strommasten,
Bushaltestellen, Schilder) braucht der Nutzer laut Entscheidung vom 10.11.2026 nicht; Baumarten stecken schon in den
Rohdaten. Zuletzt G10 WebGPU-Nachzug (PBR, Lichterteppich, Wasser-Strömung, Geländeschatten, Straßenbelag).

**Entscheidungen (03.11.2026)**
- Branch: weiter auf `grafik/regionale-architektur`.
- Geparkte Autos (G7): Hindernis und per `E` zu klauen.
- Fahrzeuge (G4): freie CC0-Modelle, darunter mehrere Supersportwagen; fiktive Marken statt echter (Markenrecht).
  Jeder Download wird vorher mit Datei, Quelle und Größe zur Freigabe vorgelegt.
- Bewegungsunschärfe (G9): dezent, in den Einstellungen abschaltbar.
- Ziel: am Ende ein deutlich sichtbarer Fortschritt; Vorher/Nachher-Bilder aus G0 belegen ihn.

### 7.5 Nächste Schritte nach dem Hauptmenü (v3.21.0)

- [ ] Vercel-Deployment von v3.21.0 im Browser und auf dem Handy prüfen (Ladebildschirm, Menü, P2P-Online).
- [ ] Gamepad im Menü und im Spiel (Gamepad-API), Belegung im Einstellungsmenü.
- [ ] Menümusik als echtes Stück (Lizenz klären) statt erzeugter Klangfläche; Lautstärke-Vorschau beim Schieben.
- [ ] Mehr Menü-Szenen (Hofgarten, Rosengarten, Schloss Rosenau, Fahrt mit einem Auto aus dem Verkehr), Szenen
  nach Tageszeit des Spielers wählen.
- [ ] Spielstände in der Cloud (optional, mit Konto) und Vorschaubild je Speicherplatz.
- [ ] Pausenmenü: Karte und Statistik (gefahrene km, Fahndungen, Rennen) als eigene Reiter.

### 7.4 Nächste Schritte nach „Lebendige Stadt“ (v3.20.0)

- [x] Branch `urban/lebendige-stadt` auf `main` übernommen und gepusht (24.11.2026); Vercel-Deployment prüfen.
  ausdrücklicher Freigabe.
- [ ] Stadtboden für WebGPU (TSL-Zwilling des Atlas-Materials) und eine billige Fassung für „mobil“.
- [ ] Eingänge an echte Haustüren (OSM `entrance=*`, Hausnummern `addr:*`), Wege mit Knick um Hindernisse.
- [ ] Parkplätze: Stellplatzreihen in der Mitte großer Flächen, Behindertenparkplätze, Ein-/Ausfahrtpfeile.
- [ ] Busse: sichtbare Türen, Wenden an der Endhaltestelle, Fahrgäste im Bus, Fahrplananzeige am Halt, Bus als
  Hindernis für Schüsse und Fußgänger; fehlende Coburger Linien als eigene Routen nach dem SÜC-Netzplan.
- [ ] Helikopter: Polizeihubschrauber ab 4 Sternen (siehe 7.2), Suchscheinwerfer nachts, Mehrspieler-Anzeige,
  Aussteigen auf Flachdächern (dann begehbare Dächer).

### 7.2 Weitere Vorhaben

- [ ] **Mehrspieler-Ausbau:** Render-Dienst anlegen und Adresse ggf. in `js/mp-config.js` eintragen; gemeinsame Rennen
  (alle an derselben Säule, Server misst Zeiten); gemeinsame Fahndung (Polizei jagt den Gesuchten auch bei den
  anderen); Emotes/Winken; Sprachchat (WebRTC); Spielstand auf dem Server (Konten) gegen Geld-Schummeln

- [ ] Wohnungen: Neustart nach „ERLEDIGT“/„VERHAFTET“ im eigenen Zuhause, Kleiderschrank (andere Kleidung), Wohnung wieder verkaufen, Einnahmen (Miete)
- [ ] Garagen-Stellplatz vor jeder eigenen Wohnung (Auto dort einparken statt per Menü)

- [x] ~~**Echtes Geländemodell DGM1**~~ Erledigt in v3.32.0 (Innenstadt DGM1, Landkreis DGM5). Ursprüngliche Notiz:
  Dann passen Straßen, Plätze und LoD2-Häuser ohne Einzelkorrektur zusammen (die LoD2-Bodenhöhen zeigen bis über
  10 m Abweichung des EU-DEM)
- [ ] Schärfere Luftbilder in der Nähe des Spielers (volle 40-cm-Auflösung kachelweise nachladen)
- [ ] Echte Fassadenfarben, Fenster, Gehwege und Wahrzeichen nach der **Referenzrecherche vom 21.10.2026**
  (`recherche/referenz-coburg.md`: Street View, Bildersuche, Farbpalette, Straßen- und Platzbeschreibungen,
  Umbauvorschläge; `recherche/pois-coburg.json`: 349 Läden/Lokale mit Spielkoordinaten, 27 per Google Maps geprüft;
  `recherche/streetview-panos.json`: 802 Street-View-Aufnahmepunkte). Umgesetzt in v1.2.1: Fassadenfarben je Straße,
  Pflaster der Fußgängerzone; v1.3.0: Ladenschilder. v1.3.1: Tortürme, Stadthaus-Erker, Rathaus-Türmchen. Offen: Fensterläden/Sandstein-Gewände,
  Rathaus-Wandfelder, Stadthaus-Fensterrahmen, Tore durchfahrbar, Gehwegplatten mit Granitrinne, historische Laternen

- [ ] Fußgänger als KI-Figuren auf Gehwegen und Plätzen
- [x] ~~Brücken über die Itz mit eigener Höhe~~ Talbrücken seit v2.1.0; flache Itz-Brücken liegen weiter auf dem Gelände (das Flussbett ist dort nicht ausgehoben)
- [x] (v3.35.0) Spielziele: Taxi- oder Lieferaufträge zwischen Sehenswürdigkeiten, Sammelobjekte, Zeitrennen
- [ ] Straßenlaternen aus OSM `highway=street_lamp` (Ampeln: erledigt in v3.14.0)
- [ ] Touch-Steuerung für Smartphone und Tablet
- [x] ~~Tag-Nacht-Wechsel fließend statt per Taste, dazu Wetter (Regen, Nebel)~~ Erledigt in v2.4.0 (Uhr, Abendrot, Wetter)
- [x] ~~Grafik weiter: Kanaldeckel, Scheinwerferkegel der KI-Autos, Wolkenschatten~~ Erledigt in v3.13.0/v3.15.0
  (zweites Fenstermuster, Balkone und Gauben seit v3.6.0/v3.8.0)
- [x] ~~Ferne Wälder als Baumkulisse (Hülle über den Waldflächen) bis an den Sichtrand~~ Erledigt in v2.5.0
- [x] ~~Feldwege/Hecken fertig laden~~ Erledigt am 23.10.2026 (100 %)
- [ ] Landschafts-Boden auch für die Innenstadt (Festungsberg, Hofgarten, Itzaue); Hecken und Zäune als Hindernisse;
  Feldwege befahrbar für den KI-Verkehr; Weidetiere, Hochsitze, Feldscheunen, Strommasten
- [x] ~~Kartenausschnitt erweitern~~ Erledigt in v2.0.0 (ganzer Landkreis, kachelweise)
- [ ] **Scharfe Luftbilder fertig laden:** `node tools/fetch-region-ortho-hd.js` erneut starten, sobald
  geodaten.bayern.de wieder antwortet (lädt nur die fehlenden 367 Ortskacheln, eine Anfrage alle 1,5 s)
- [ ] LoD2-Häuser für das ganze Umland (≈ 175 CityGML-Kacheln, mehrere GB; dann je Kachel als JSON nachladen)
- [x] ~~Umland: Fußgänger, Laternen und Läden in den Orten~~ Erledigt in v2.1.0 (Wohnungen dort fehlen noch)
- [x] ~~Schwimmen statt Zurückschieben am Wasser~~ Erledigt in v3.30.0 (auch Autos fahren durchs Wasser)
- [ ] Polizeihubschrauber ab 4 Sternen
- [ ] Waffen online: Schüsse, Treffer und Waffe in der Hand an die Mitspieler senden (heute sieht jeder nur seine eigenen),
  Spieler gegen Spieler wahlweise je Lobby
- [ ] Waffen weiter: Polizei schießt aus fahrenden Streifenwagen (ab 4 ★), Scharfschützengewehr, Raketenwerfer,
  Waffen-Pickups an versteckten Orten, Gangs, die zurückschießen
- [ ] Fußgänger: an Zebrastreifen/Ampeln über die Straße, einander ausweichen, Verkehr hält für sie an
- [ ] Weihnachtsmarkt im Winter; Ladenschilder genauer an die echte Ladentür setzen (Hausnummern-Positionen aus OSM `addr:*`)
- [x] Missionen (Taxi-Fahrten, Kurierfahrten, „Auto liefern“ auf Bestellung) (v3.35.0)
- [ ] Stunt-Sprünge
- [ ] Rennen auch mit Fahndung („illegales Straßenrennen“, Polizei taucht während des Rennens auf)
- [ ] Mehr Fahrzeugtypen (Lieferwagen, Motorrad; Stadtbus im Linienverkehr seit v3.20.0)
- [x] Verkehr, der auf Unfälle reagiert (v3.35.0): fährt weiter auf Schienen, gerammte Autos aber mit echter Physik

## 8. Story-Modus „Zurück in der Heimat“ (seit v3.22.0)

Auftrag vom 24.11.2026: vollständige Singleplayer-Kampagne (1 spielbare Figur, 4 Nebenfiguren, 7 Kapitel,
35 Hauptmissionen, 3 Enden, Nebenmissionen, freies Spiel danach), ohne Vertonung, in Phasen. **Handlung, Figuren,
alle 35 Missionen, Entscheidungen und Enden: `STORY.md`.**

### 8.1 Phase 1 – Bestandsaufnahme (Ergebnis)

| Bereich | Vorhanden | Nutzung für die Story |
|---|---|---|
| Start/Menü | `mainmenu.js`: Weiterspielen, Neues Spiel (setzt `gta-coburg-v1` zurück, lädt neu mit `gta-coburg-autoplay`), Spiel laden (6 Plätze kopieren den ganzen Spielstand), Online-Modus | **kein neuer Menüpunkt**: Neues Spiel = neue Kampagne, Weiterspielen/Laden = Story fortsetzen; Texte und Spielstand-Zusammenfassung um den Story-Fortschritt ergänzt |
| Spielstand | ein Objekt `save` (`localStorage` `gta-coburg-v1`), `persist()` | `save.story` – dadurch automatisch in allen Speicherplätzen, Sicherungen, Import/Export |
| Spielschleife | `game.js` `step`/`render`/`updateCamera`, Modi walk/drive/fly | `story.update(dt)` im Spielschritt (auch in Wohnungen), Eingabesperre während Szenen, Kamera-Übernahme |
| Karte/Orte | `ui.landmarks` (Bahnhof, Markt, Ehrenburg, Landestheater, Hofgarten, Veste, Rosengarten …), `HOMES`, `VENUES`, `PLACES` | Missionsorte = echte Orte: Bratwurststand (`props.grill`), Lackiererei Nord = „Kfz Weber“, Judengasse, Lossaustraße, H&M Spitalgasse, Villa Leopoldstraße |
| Figuren | `Player` (Gelenke, Aussehen), Fußgänger als Instanzen | Story-Figuren als `Player` mit Zubehör |
| Fahrzeuge | `Vehicle`, `parkCarNear`, `parked`, `enterCar/exitCar`, `lastImpact`, `health` | Missionsautos (Kombi, Kleinbus, Sportwagen), Ladungsanzeige aus Aufprallen |
| Navigation | `RoadNav` (`locate`, `costsFrom`, `route`) | Route zum Ziel auf der Minikarte |
| Interaktion | `E`/`F`, Wohnungen mit Innenraum und Bett (`sleep`), Modeladen (`save.outfit`) | Story-`E` hat Vorrang; Schlafen und Kleiderkauf sind Missionsschritte |
| Mehrspieler | `net.js`, `net-p2p.js`, `mp/*` – **unverändert** | Story ruht, sobald `net.online`; Story-Daten gehen nie ins Netz |

### 8.2 Technik (Phase 2)

- **Module wie gefordert, ohne Parallelsysteme:** StoryManager/MissionManager = `Story`, DialogueManager,
  CutsceneManager, CharacterManager, RelationshipManager = `Relationships`, StorySaveManager = `StorySave`
  (im vorhandenen Spielstand), WorldEventManager. Marker nutzen `makeBeacon`/`makeLabel` (fx.js), Punkte die
  vorhandene Minikarte (`PLACE_COLOR.story`, `storyTarget`), Autos `parkCarNear`/`Vehicle`, Figuren `Player`.
- **Missionsskripte** sind `async`-Funktionen je Etappe (= Checkpoint) mit Bausteinen von `MissionRun`:
  `goto`, `interact`, `talk` (Dialog mit Kamera), `cut` (Kamerafahrt + Untertitel), `say` (Untertitel), `sms`,
  `call`, `doc`, `timer`, `meter`, `watch` (Fehlschlag-Bedingung), `every`, `npc`, `vehicle`, `seat`,
  `placePlayer`, `black`, `waitEvent`. Abbruch (Fehlschlag, Online, Hauptmenü) beendet alle Wartestellen sauber.
- **Fehlschlag:** „MISSION GESCHEITERT“ mit Grund, `Enter` = ab Checkpoint wiederholen (Etappe baut Figuren/Autos
  neu und setzt Leon an den Start der Etappe), `Esc` = abbrechen (Marker erscheint wieder). Auch bei
  „Erledigt“/„Verhaftet“ (nach der Sequenz).
- **Dialoge ohne Vertonung:** Fenster mit animiertem Porträt, Name in Figurenfarbe, Schreibmaschine, Antworten mit
  Hinweis (z. B. „€ 200 · Max ▲“), Esc überspringt bis zur nächsten Entscheidung; Untertitel bei Fahrten und Anrufen;
  Einstellungen → Allgemein → „Story und Dialoge“: automatisch weiterblättern, Textgeschwindigkeit, Untertitel.
- **Kamera:** Schuss/Gegenschuss über die Schulter, Halbtotale, feste Einstellungen, Kamerafahrten mit Ease und
  leichtem Handkamera-Atmen; Positionen werden aus Wänden gezogen; Marker/Schilder während Szenen ausgeblendet;
  Kinobalken, HUD ausgeblendet. Story-Figuren gestikulieren beim Sprechen und schauen den Gesprächspartner an.
- **Online-Trennung:** `start('online')` und jede Sekunde mit `net.online` → Story ruht (Mission ohne Wertung beendet,
  Marker/Requisiten weg). Nach dem Verlassen der Lobby läuft sie im selben Spiel weiter. `?story=0` schaltet sie ab.

### 8.3 Phase 3 – Kapitel 1 (Missionen 1–5)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 1 | Wieder daheim | Bahnhof → Markt | Kamerafahrt am Bahnhof, Kapitel-Titel, zu Fuß zum Markt mit Gedanken, Erwin am Bratwurststand, Kamera aufs Voss-Plakat, SMS von Max | zahlen / anschreiben |
| 2 | Alte Zeiten | Kfz Weber → Veste | Max rennt heran, Wiedersehen mit Tobi, Max’ Kombi zur Veste (4:00, Max kommentiert Unfälle, Tempo, alte Geschichten), Drohnenflug über Coburg, Gespräch über den Brand | Max € 200 leihen |
| 3 | Eine Unterkunft | Judengasse → Hofgarten → Lossaustraße | Frau Gundermann (scheitert), Herr Kraus bei den Enten, 3 Umzugskisten tragen (nicht rennen, nicht einsteigen), Schlüssel, Wohnung betreten, schlafen; Tobi ruft an | – |
| 4 | Der erste Auftrag | Kfz Weber → Kongresshaus Rosengarten | Kleinbus mit Kristallgläsern, Ladungsanzeige (Aufpralle), 3:30, Anruf von Max, Übergabe an Dr. Lenz | Umschlag „Gutachten Itzaue“ lesen (Dokument mit Korrekturen) |
| 5 | Ein interessanter Kontakt | H&M → Schlossplatz → Villa Leopoldstraße | Dresscode (Hemd/Pullover/Jacke kaufen), Abendtreffen mit Voss, Voss’ Sportwagen ohne Kratzer und ohne Polizei fahren (Voss kommentiert), das Angebot, Kapitelabschluss | Haltung zu Voss; Angebot annehmen / Bedenkzeit |

Belohnungen: € 50 / € 150 / Wohnung Lossaustraße (gemietet) / € 300 + € 4 je Ladungsprozent / € 1.000; Beziehungen
ändern sich je nach Wahl und Fahrleistung.

### 8.4 Tests (24.11.2026, Browser-Vorschau)

- Kapitel 1 zweimal komplett durchlaufen (Fahrten und Wege per Teleport abgekürzt, alle Dialoge, Entscheidungen,
  Interaktionen und Ereignisse echt): beide Entscheidungswege je Mission, Geld/Flags/Beziehungen stimmen, Kapitel-
  abschluss mit „Kapitel 2 folgt“.
- Fehlschlag + „Ab Checkpoint wiederholen“ (Mission 5, Autozustand < 50 %): neues Auto, Leon sitzt drin, Mission läuft weiter.
- Ladungsanzeige (Mission 4), Route auf der Minikarte, Zeitlimit, Handy (SMS, Anrufe), Dokument, Tagebuch,
  Spielstand-Zusammenfassung („Kapitel 2 · 5/35 Missionen · …“), Weiterspielen nach Neuladen, Online-Ruhe und
  Wiederaufnahme.
- Gefundene und behobene Fehler: Kamera in Hauswänden (Kamera wird jetzt aus Wänden gezogen), Treffpunkt in der
  Lackiererei-Säule, Plakat ohne freien Platz, Esc öffnete zusätzlich das Pausenmenü, Schlafen vor dem Hinweis wurde
  ignoriert, feste Kamera der Plakat-Szene, Kamera in Leons Kopf (Voss-Auftritt), Missionsauto blieb nach Fehlschlag stehen.
- Unverändert: `node tools/mp-test.js` 27/27, `node tools/data-hash.js` 0 geändert; keine Konsolenfehler beim Start.

### 8.5 Offen

Siehe 7.6. Kapitel 2–7 sind in `STORY.md` ausgearbeitet, im Tagebuch als „in Entwicklung“ markiert und noch nicht spielbar.

### 8.6 Phase 4, Teil 1 – Kapitel 2 (v3.23.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 6 | Neue Wege | Lossaustraße → Albertsplatz → Ketschengasse → Bahnhof | Max fährt voraus (KI), Leon folgt; Gül (Taxi), Rocco (Hehler), Max’ Schließfach | nachhaken / gut sein lassen |
| 7 | Gute Geschäfte | Villa → Glockenberg, Autohaus Süd, Albertsplatz → Speditionshof Kessler | 3 Wagen je 3:20 abliefern, Dragan, Lohn nach Schäden | – |
| 8 | Auf vier Rädern | Kfz Weber → Autohaus Süd → Autohändler → Kfz Weber | Teile holen, Probefahrt mit Medaille | – (Dienstwagen in die Garage) |
| 9 | Unter Geschäftsleuten | Landestheater, abends | 2 Gespräche belauschen (Abstand, nicht rennen, Verdacht), Max’ Foto | ehrlich / ausweichend / konfrontieren |
| 10 | Eine offene Rechnung | Ketschendorfer Straße → Speditionshof | Bäcker Hofmann, Dragan beschatten (Verdachtsbalken), Wagen durchsuchen, Liste mit „Autohaus Berger – Brand 2021“ | verschonen (€ 800) / einschüchtern |

**Neu im Kern:** `MissionRun.driven` (Story-Auto außerhalb von `parked`, zählt in `allCars` und als Verkehrshindernis),
`autoDrive` (Route über `RoadNav`, `AutoDriver`, wartet mit `lead` auf den Spieler; Festfahr-Erkennung über die echte
Bewegung, nach 8 s ohne Fortschritt entlang der Route ein Stück weiter auf die Route gesetzt – nötig bei Stau mit dem
KI-Verkehr), `course` (Prüfpunkte mit Zeit), `giveCar` (Auto in die Garage). Neue Figuren: Gül, Rocco, Dragan, Brandt,
Hellmuth, Hofmann. Behaltene Missionsautos werden nach dem Missionsende zu normalen Autos.

**Tests (24.11.2026, Vorschau im Hintergrund, Spielzeit per `game.simulate`):** Missionen 6–10 komplett mit allen
Etappen, Dialogen, Entscheidungen (beide Wege bei M10), Belohnungen, Garage und Kapitelabschluss (Kapitel 3 frei);
Max’ Fahrt über drei Etappen ohne Hängenbleiben (nach dem Einbau der Festfahr-Erkennung), Dragans Fahrt zum Hof
selbstständig (ein Versetzen in 150 s); M10 „Ab Checkpoint wiederholen“ nach Fehlschlag. Gefunden und behoben: Max’
Auto blieb am Bordstein hängen; Dragans SUV verkeilte sich mit dem Verkehr. Keine Konsolenfehler.
Noch offen: Fahrzeiten im echten Spiel mit Tastatur prüfen (Zeitlimit M7, Medaillenzeiten M8), sichtbares Versetzen
des Story-Autos bei Stau eventuell nur außer Sicht.

### 8.7 Phase 4, Teil 2 – Kapitel 3 (v3.24.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 11 | Die Journalistin | Lossaustraße → Richtung Bahnhof | Verfolgung zu Fuß, Sarah ist die Nachbarin von oben | offen / vorsichtig / abweisend |
| 12 | Unangenehme Fragen | Café Pfannküchle → Uferstraße | Recherche-Dokument, Fahrt mit Sarah, Brandruine Autohaus Berger (Requisite, nur während der Mission) | verbünden / nachdenken |
| 13 | Alte Bekannte | Bismarckturm → Bahnhof | Kesslers Geständnis, zwei Verfolger abhängen, Kessler absetzen | – |
| 14 | Verdächtige Geschäfte | Speditionshof, nachts | Schleichen an Wachleuten mit Lichtkegeln, 3 Stellen im Büro | Beweise an Sarah / Voss / behalten |
| 15 | Falsche Freunde | Albertsplatz → Hofgarten | Max beschatten, Max und Dragan belauschen, Gül-Anruf, Zeitungsmeldung: Kessler vermisst, Leon unter Verdacht | – |

Neue Figuren: Jürgen Kessler, Wachleute. Kern: `MissionRun.onCleanup` (Requisiten aufräumen), Takt-Aufgaben, die
während eines Takts angelegt werden, gehen nicht mehr verloren (vorher blieben die Verfolger stehen), Warteschleife
bricht nach einem Fehlschlag sauber ab.

**Tests (25.11.2026, Vorschau, Spielzeit per `game.simulate`, Wege per Teleport abgekürzt):** Missionen 11–15
komplett mit Kapitelabschluss (Kapitel 4 frei); Sarah wird nach ≈ 22 s Sprint eingeholt; Verfolger kommen von 144 m
auf ≈ 10 m heran und lassen sich abhängen; Wachmann entdeckt Leon im Kegel in ≈ 2 s (Hauswand verdeckt), Fehlschlag und
„Wiederholen“ bauen die Wachen neu auf; Brandruine verschwindet nach der Mission. Keine Konsolenfehler.
Offen: echte Tastaturfahrt/-lauf (Sarahs Tempo, Abhängen), Wachen-Routen am Hof liegen teils dicht an Hallenwänden.

### 8.8 Phase 4, Teil 3 – Kapitel 4 (v3.25.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 16 | Ärger in Coburg | Kfz Weber → Ketschengasse | Razzia, Flucht mit 3 Sternen im Kleinbus, Bus bei Rocco loswerden | zahlen / Gefallen |
| 17 | Unter Beobachtung | Lossaustraße, Stadt | Beschatter mit Abstand, Umwege, abhängen, GPS-Sender | zertreten / Bus / behalten |
| 18 | Der falsche Verdacht | Albertsplatz → Abschlepphof → Polizeiinspektion | Dashcam aus dem Taxi, Dragan stößt weg, Kommissarin Roth | verbündet / allein |
| 19 | Eine Entscheidung | Güterbahnhof oder Hofgarten | zwei Marker, Wahl durch Hinfahren; Max: Bluff/Zahlen + Verfolger; Hessler: Geländewagen rammen | Max oder Hessler |
| 20 | Konsequenzen | Kfz Weber (Feuer) → Klinikum | Werkstatt brennt, Tobi retten, Mappe mit Voss’ Plan, Fahrt ins Klinikum | – |

Neue Figuren: Kommissarin Hanna Roth, Gutachter Frank Hessler. Die Story-Schnittstelle in `game.js` reicht jetzt auch
`police` (Fahndung als Missionsziel) und `fx` (Feuer, Rauch) durch.

**Tests (25.11.2026, Vorschau, Spielzeit per `game.simulate`, Wege per Teleport abgekürzt):** Missionen 16–20
komplett mit Kapitelabschluss (Kapitel 5 frei), Mission 19 auf beiden Wegen (Hessler: Rammen bis Stillstand und
Gespräch; Max: Bluff mit Frachtbriefen, Verfolger, Ankunft bei Tobi). Razzia setzt 3 Sterne, 6 Streifenwagen kamen;
Beschatter folgt auch nach einem Kilometer Sprung; Rauch kostet Leben; Dokument mit Bildlauf. Keine Konsolenfehler.
Offen: Polizeiflucht und Rammen mit echter Steuerung prüfen; Dragans „Wegstoßen“ in M18 ist einfach gehalten.

### 8.9 Phase 4, Teil 4 – Kapitel 5 (v3.26.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 21 | Das große Geschäft | Villa → Baustelle Itzaue | Voss fahren, Baustelle (Requisite), Bauplan fotografieren, während Voss wegschaut | mitspielen / konfrontieren |
| 22 | Verlorenes Vertrauen | Klinikum → Werkstatt | Tobis Geständnis, Werkzeugkoffer, Brief des Vaters | verzeihen / nicht |
| 23 | Die Wahrheit kommt ans Licht | Redaktion (Steinweg) → Polizei/Rocco | Flucht zu Fuß mit Sarah (Spur-Folgen), Autoverfolgung | – |
| 24 | Ein neuer Verbündeter | Rosengarten → Lossaustraße | Lenz abholen, zwei Verfolger, USB-Stick mit Max’ Nachrichten | – |
| 25 | Der Verrat | Veste → Hofgarten | Konfrontation, Max flieht, rammen bis Stillstand | Max verschonen / verstoßen |

**Tests (25.11.2026, Vorschau, Spielzeit per `game.simulate`, Wege per Teleport abgekürzt):** Missionen 21–25
komplett, Kapitelabschluss (Kapitel 6 frei). Gefunden und behoben: Verfolger in M23 erschienen direkt neben Sarah;
Sarah blieb an Ecken hängen (folgt jetzt Leons Spur und schließt bei > 12 m auf). Auf sehr kleinen Bildschirmen steht das
Missionsziel jetzt oben (überlappte mit Untertiteln). Keine Konsolenfehler.
Offen: Fotografieren-Takt in M21 und die Fußflucht in M23 mit echter Steuerung prüfen.

### 8.10 Phase 5, Teil 1 – Kapitel 6 (v3.28.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 26 | Alte Rechnungen | Friedhof am Glockenberg → Brandruine | Grab (Requisite), Erwin, Rückblende mit Feuer, Dragan zu Fuß einholen | Polizei / Video / Rache |
| 27 | Kein einfacher Ausweg | Villa → Kfz Weber | Voss’ Angebot, Haftbefehl (2 Sterne), Unterschlupf bei Tobi, Güls Hinweis | annehmen (€ 25.000) / mitschneiden / ablehnen |
| 28 | Alles verändert sich | Waldweg bei Schloss Callenberg → Polizei bzw. Redaktion | Jagdhütte (Requisite) mit zwei Wachen, Kessler befreien, Verfolger abhängen | – |
| 29 | Zusammenhalt | Lossaustraße → Kfz Weber, Albertsplatz, Markt, Polizei | Verbündete in beliebiger Reihenfolge (8 min), Plan als Dokument | Tobi umstimmen / ohne Tobi |
| 30 | Der letzte Auftrag | Villa → Kfz Weber → Rathaus | Server-Kopie (14 s am Fenster), Voss’ Supersportwagen als Fluchtwagen, Kamera am Rathaus | – |

Neue Merker: `dragan`, `draganTape`, `revenge`, `buyout`, `vossTape`, `refused27`, `kesslerSafe`, `allies`, `tobiOut`,
`serverCopy`, `cameraSet`. Im Landkreis findet `S.road`/`parkCarNear` keine Straße: Kapitel 6 nimmt dort den nächsten
Punkt im Navigationsnetz (`navPt`) und stellt Autos mit fester Ausrichtung ab.

**Tests (25.11.2026, Vorschau, Spielzeit per `game.simulate`, Wege per Teleport abgekürzt):** Missionen 26–30
komplett mit Kapitelabschluss (Kapitel 7 angekündigt, 30/35), dazu die Wege „Geld annehmen“ (+ € 25.000) und „Tobi sagt
Nein“. Gefunden und behoben: Jagdhütte und Verfolger lagen im Landkreis neben jeder Straße (`navPt`); in M27 kam die
Fahndung vor Sarahs Warnanruf (jetzt danach, Auto steht bereit); der zweite Wachmann an der Villa lief direkt am Fenster
vorbei (jetzt in 7 m Abstand). Hütte und Wachen stehen auf dem Gelände. Keine Konsolenfehler, Mehrspieler-Test 27/27.
Offen: Schleichen, Fußverfolgung und Polizeiflucht mit echter Steuerung prüfen.

### 8.11 Phase 5, Teil 2 – Kapitel 7, Enden, Abspann (v3.29.0)

| # | Mission | Orte | Spielablauf | Entscheidung |
|---|---|---|---|---|
| 31 | Der Wendepunkt | Rathaus → Güterbahnhof | Sitzung (Kamerafahrt, Dialog), Sarah entführt, Kleinbus verfolgen, Handy finden | – |
| 32 | Die Abrechnung | Baustelle Itzaue → Landkreis | Übergabe, Voss’ Geländewagen rammen (mit Verfolger), Original-Server | Attrappe / Bluff / unterschreiben |
| 33 | Nichts bleibt geheim | Lossaustraße → Marktplatz | Code knacken, Server in 3:20 zum Markt (zwei Verfolger), Livestream mit allen Verbündeten | – |
| 34 | Letzte Entscheidungen | Itzufer an der Brandruine | Voss’ letztes Angebot, Folgen je Ende (Festnahme / Übergabe / Fahndung) | Veröffentlichen / Übernehmen / Rache |
| 35 | Zurück in die Zukunft | A Kfz Weber · B Glockenberg · C Bahnhof | Epilog, Abspann, freies Spiel | – |

**Enden:** `storyEnding(S, wahl)` (Bedingungen in STORY.md 4) setzt `flags.ending`; nach dem Epilog steht es in
`save.story.ending`, `SaveSlots.summary` zeigt „Story abgeschlossen (Ende X)“. Danach gibt es keine Story-Marker mehr
(alle Missionen erledigt), das Spiel läuft frei weiter; nach dem Epilog kommen ein Hinweis und eine Epilog-SMS.
**Abspann:** eigenes Overlay `#st-credits` (css/story.css), rollt ≈ 34 s, Esc/Enter/Leertaste/Klick überspringt,
mit Quellenangaben und eigener Statistik. Kapitel 7 hat jetzt einen Abschlusssatz („Jede Geschichte endet. Coburg bleibt.“).

**Tests (25.11.2026, Vorschau, Spielzeit per `game.simulate`, Wege per Teleport abgekürzt):** Missionen 31–35 komplett
mit Ende A (Abspann, „Story abgeschlossen (Ende A)“, keine Marker), dazu Ende B (+ € 250.000, Epilog Glockenberg) und
Ende C (Fahndung, Epilog Bahnhof) aus einem gesicherten Stand nach M33. `storyEnding` für vier Konstellationen geprüft
(drei Verbündete / allein / allein mit Sarah ≥ 25 / allein mit Geld). Keine Konsolenfehler, Mehrspieler-Test 27/27.
Offen: die Verfolgungen (Kleinbus, Voss’ Geländewagen) und den Zeitdruck in M33 mit echter Steuerung prüfen.
