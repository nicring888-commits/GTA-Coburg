# GTA Coburg – Story „Zurück in der Heimat“ (Story-Bibel)

> Grundlage für alle Story-Missionen. Was hier steht, gilt für Dialoge, Orte, Entscheidungen und die drei Enden.
> Umsetzungsstand und Technik: PROJEKT.md, Abschnitt 8. Die Missionen 1–5 sind spielbar (`js/story-k1.js`),
> Kapitel 2 (Missionen 6–10, `js/story-k2.js`) seit v3.23.0, Kapitel 3 (11–15, `js/story-k3.js`) seit v3.24.0, Kapitel 4 (16–20, `js/story-k4.js`) seit v3.25.0, Kapitel 5 (21–25, `js/story-k5.js`) seit v3.26.0, Kapitel 6 (26–30, `js/story-k6.js`) seit v3.28.0, Kapitel 7 (31–35, `js/story-k7.js`) mit den drei Enden seit v3.29.0.
> Die ganze Geschichte ist spielbar.

## 1. Prämisse

Coburg, Gegenwart. **Leon Berger** (26) kommt nach fünf Jahren zurück. In Nürnberg ist sein Gebrauchtwagenhandel
pleitegegangen, er hat Schulden und ein Ziel: auf eigenen Beinen stehen. Vor fünf Jahren brannte das **Autohaus
Berger** seines Vaters an der Itz ab; die Versicherung zahlte nicht, der Vater verkaufte das Grundstück für einen
Spottpreis und starb zwei Jahre später. Leon ging damals im Streit.

Heute plant **Richard Voss** (51) mit der *Voss Projektentwicklung* das Prestigeprojekt **„Quartier Itzaue – Neue
Mitte Coburg 2030“**: Wohntürme, Hotel und Einkaufszentrum auf den Itzwiesen. Dafür kauft er seit Jahren Häuser
und Grundstücke auf, notfalls mit Druck, gekauften Gutachten und Brandstiftung. Das Geld wäscht er über Luxusautos,
die die Spedition seines Partners **Jürgen Kessler** „exportiert“.

Was niemand weiß: Ein schmaler Streifen des alten Autohaus-Grundstücks (Wegerecht und Zufahrt zur Itz) gehört bis
heute **Leon**, als Erbe seines Vaters. Ohne seine Unterschrift ist das Quartier nicht genehmigungsfähig. Voss holt
Leon nicht zufällig nach Coburg zurück.

Ton: GTA-typisch – schlagfertige Dialoge, Situationskomik, fränkische Eigenheiten (Bratwurst über Kiefernzapfen,
„Gell?“, „Bassd scho“), dazu echte Dramatik um Freundschaft, Schuld und Heimat.

## 2. Figuren

| Figur | Alter | Erscheinung (im Spiel) | Kern | Stimme im Text |
|---|---|---|---|---|
| **Leon Berger** (Spieler) | 26 | dunkelblonde Haare, Bomberjacke Oliv, dunkle Jeans | selbstbewusst, schlagfertig, ehrgeizig, impulsiv, misstrauisch | trocken, ironisch, kurze Sätze; wird leise, wenn es um den Vater geht |
| **Maximilian „Max“ Fischer** | 28 | wilde braune Locken, rote Kappe, gelbes Hemd, Goldkettchen | Kindheitsfreund, Charmeur, ständig „die nächste große Sache“ | redet schnell, Superlative, Anglizismen, „Digga“, „Alter“ |
| **Richard Voss** | 51 | grau meliertes, nach hinten gekämmtes Haar, anthrazit Anzug, weißes Hemd, dunkelrote Krawatte | Bauunternehmer, Mäzen, Stadtrat-Freund; charmant, kalt, kontrolliert | höflich, gewählt, siezt immer, Fragen statt Befehle, leise Drohungen |
| **Sarah Neumann** | 29 | kurzer schwarzer Bob, runde Brille, petrolfarbener Mantel | Lokaljournalistin beim *Coburger Stadtboten* (fiktiv), hartnäckig, idealistisch | präzise, bissig, stellt unbequeme Fragen, Humor als Waffe |
| **Tobias „Tobi“ Weber** | 39 | Glatze, rotblonder Vollbart, blauer Arbeitsoverall | Kfz-Meister, betreibt „Kfz Weber“ (Lackiererei Nord), loyal, bodenständig, Ex-Lehrling von Leons Vater | ruhig, fränkisch, Werkstattsprüche, wenig Worte mit Gewicht |

Nebenfiguren: **Erwin** (Bratwurststand am Markt, kennt alle), **Frau Gundermann** (Vermieterin Judengasse,
streng), **Herr Kraus** (Vermieter Lossaustraße, Rentner mit Umzugskisten), **Dr. Katharina Lenz** (Voss' Assistentin,
später Verbündete), **Jürgen Kessler** (Spediteur, Leons alter Geschäftspartner aus Nürnberg), **Dragan** (Geldeintreiber
mit Schulden-Liste, für Voss tätig), **Kommissarin Hanna Roth** (Kripo Coburg).

Beziehungen am Start (−100 … 100): Max 40, Tobi 30, Sarah 0, Voss 0. Werte steigen und fallen durch Entscheidungen
und Missionsleistung; im Tagebuch (`J`) sichtbar.

## 3. Entscheidungen, die zählen

| Mission | Entscheidung | Wirkung |
|---|---|---|
| 2 Alte Zeiten | Max € 200 leihen oder nicht | Max ±, Flag `maxLoan` (Max erinnert sich in M15 und M25) |
| 4 Der erste Auftrag | Umschlag im Paket lesen oder nicht | Flag `readEnvelope` (Leon kennt das Itzaue-Gutachten früh; Sarah vertraut ihm in M12 schneller) |
| 4 Der erste Auftrag | Ware heil abliefern | Voss + (Lieferzustand) |
| 5 Ein interessanter Kontakt | Haltung zu Voss: respektvoll / frech / neugierig | Voss ±, Flag `vossAttitude` |
| 5 | Fahrstil mit Voss im Auto | Voss + bei sauberer Fahrt |
| 10 Eine offene Rechnung | Schuldner verschonen oder einschüchtern | Moral ±, Sarah erfährt es in M12 |
| 14 Verdächtige Geschäfte | Beweise an Sarah oder an Voss | Sarah ±/Voss ±, Flag `evidenceTo` |
| 19 Eine Entscheidung | Max helfen (Schulden) oder Sarah schützen (Quelle) | einer der beiden −40, Flag `chose19` |
| 22 Verlorenes Vertrauen | Tobi verzeihen oder nicht | Tobi ± |
| 25 Der Verrat | Max verschonen / verstoßen | Flag `maxFate` |
| 27 Kein einfacher Ausweg | Voss' Abfindung (€ 250.000) annehmen / ablehnen | Flag `buyout` |
| 34 Letzte Entscheidungen | Veröffentlichen / Übernehmen / Rache | bestimmt das Ende (mit den Werten oben) |

## 4. Die drei Enden

- **Ende A – Neuanfang:** Leon gibt die Beweise an Sarah und Kommissarin Roth, Voss wird verhaftet, das Quartier
  Itzaue gestoppt. Leon überschreibt sein Grundstück einer Bürgerstiftung und eröffnet mit Tobi die Werkstatt
  „Berger & Weber“ neu. Bedingung: Wahl „Veröffentlichen“, Sarah ≥ 20 und Beweise vollständig (`evidenceTo` nicht
  `voss` oder in M29 zurückgeholt). Max ist dabei, wenn `maxFate = verschont`.
- **Ende B – Der Aufstieg:** Leon erpresst Voss mit den Akten und übernimmt die Voss Projektentwicklung. Reich,
  mächtig, mit Blick über die Stadt aus dem Penthouse am Glockenberg – aber Sarah veröffentlicht trotzdem einen
  Artikel über *ihn*, Tobi verlässt ihn. Bedingung: Wahl „Übernehmen“ und Voss-Vertrauen ≥ 0 oder `buyout`.
- **Ende C – Alles verloren:** Rache an Voss eskaliert, die Polizei sucht Leon, alle Brücken sind abgebrochen. Am
  Bahnhof – wo alles begann – steigt er in den Zug. Bedingung: Wahl „Rache“ oder bei A/B nicht erfüllte Bedingung
  und weniger als zwei Verbündete (Max, Sarah, Tobi ≥ 20).
- **Umsetzung (`storyEnding` in `js/story-k7.js`):** Veröffentlichen → A, wenn (Sarah ≥ 20 und Beweise) oder ≥ 2
  Verbündete, sonst C. Übernehmen → B, wenn Voss ≥ 0 oder `buyout`; sonst A mit ≥ 2 Verbündeten (Sarah hält Leon
  zurück), sonst C. Rache → immer C. Die Auswahl zeigt als Hinweis, wohin die Wahl gerade führt.

Nach jedem Ende: **freies Spielen** in Coburg mit allen Freischaltungen; Nebenmissionen bleiben, Story-Marker weg,
Abspann und „Epilog“-Anrufe passend zum Ende.

## 5. Die 35 Hauptmissionen

Format: **Ort** · Ablauf · Erfolg · Belohnung · Übergang. Orte sind reale Orte der Spielkarte.

### Kapitel 1 – Zurück in Coburg (spielbar)

1. **Wieder daheim** · Bahnhof → Spitalgasse → Marktplatz · Filmischer Start am Bahnhofsvorplatz (Leon steigt mit
   Sporttasche aus, innerer Monolog). Zu Fuß zum Markt, unterwegs Kommentare zur Stadt. Am Bratwurststand Erwin:
   Wiedererkennen, Bratwurst bestellen (Dialogwahl: zahlen / „anschreiben wie früher“). Kamera schwenkt auf das große
   Voss-Plakat „Quartier Itzaue – Neue Mitte Coburg 2030“; Erwin erzählt, dass Voss halb Coburg aufkauft. SMS von Max:
   „ALTER?! Erwin sagt du bist zurück?! Komm zu Tobi in die Werkstatt!!!“ · Erfolg: Gespräch mit Erwin beendet ·
   € 50 (Erwins „Willkommensgeld“), Kontakt Erwin · Marker M bei Kfz Weber.
2. **Alte Zeiten** · Kfz Weber (Lackiererei Nord) → Veste Coburg · Wiedersehen mit Max und Tobi (Umarmung, Sticheleien,
   Tobi erinnert an Leons Vater). Max: „Wie früher – wer zuerst an der Veste ist!“ Leon fährt Max' alten Kombi mit
   Max auf dem Beifahrersitz die Serpentinen zum Festungsberg hinauf (Zeitlimit 3:30, Auto muss heil bleiben; Max
   kommentiert Fahrstil, Untertitel während der Fahrt). Oben Blick über Coburg: Gespräch über den Brand, den Vater,
   warum Leon ging. Max bittet um € 200 („nur bis Freitag“) – Entscheidung. · Erfolg: an der Veste ankommen ·
   € 150, Max-Kontakt · Max: „Du brauchst 'ne Bude. Ich kenn da wen.“
3. **Eine Unterkunft** · Judengasse → Hofgarten → Lossaustraße · Besichtigung Altbauwohnung Judengasse bei Frau
   Gundermann (scheitert komisch: keine Haustiere, keine Musik, keine Gäste, kein Leon). Max' Tipp: Herr Kraus,
   Lossaustraße. Kraus ist im Hofgarten Enten füttern – hinlaufen, ihn überreden. Bedingung: beim Einzug der neuen
   Mieterin oben helfen – 3 Umzugskisten aus dem Transporter zur Haustür tragen (E aufnehmen, langsamer gehen,
   nicht rennen sonst fällt sie). Kraus übergibt den Schlüssel (Apartment Lossaustraße gehört Leon zur Miete).
   Wohnung betreten, schlafen. · Erfolg: geschlafen · Wohnung, € 0, Speicherpunkt · Morgens ruft Tobi an.
4. **Der erste Auftrag** · Kfz Weber → Kongresshaus Rosengarten · Tobi hat einen Kurierauftrag: Kisten mit
   Kristallgläsern für einen Empfang der Voss Projektentwicklung. Kleinbus „Weber“ abholen, Ladung heil zum
   Lieferhof des Rosengartens bringen (Ladungsanzeige: jeder Aufprall kostet Glas; Zeitlimit 4:00). Unterwegs ruft Max
   an („Voss? DER Voss? Digga, das ist unser Ticket!“). Am Ziel: Dr. Katharina Lenz nimmt ab. In einer Kiste liegt ein
   versiegelter Umschlag „Gutachten Hochwasser Itzaue – VERTRAULICH“. Entscheidung: lesen oder unberührt abgeben.
   Lenz: „Herr Voss möchte den Fahrer kennenlernen.“ · Erfolg: Abgabe mit ≥ 30 % Ladung · € 300 + Bonus je
   Ladungsprozent · Einladung zu Voss.
5. **Ein interessanter Kontakt** · H&M Spitalgasse → Schloss Ehrenburg → Villa Leopoldstraße · Lenz: „Dresscode,
   Herr Berger.“ Ein Hemd kaufen (echter Modeladen, beliebiges Oberteil außer Hoodie/Shirt reicht nicht → Hemd,
   Pullover oder Jacke). Treffen mit Voss auf dem Schlossplatz vor der Ehrenburg: langes Gespräch mit drei Haltungen.
   Voss lässt Leon seinen Sportwagen zur Villa fahren – „ohne Kratzer, ich möchte sehen, wie Sie mit Verantwortung
   umgehen“. Voss kommentiert Tempo, Unfälle und rote Ampeln. In der Villa: das Angebot – „Fahrer und Mann für
   besondere Aufgaben, € 5.000 im Monat“. Kapitel-Abschluss mit Rückblick. · Erfolg: Ankunft mit Autozustand ≥ 50 % ·
   € 1.000 Handgeld · **KAPITEL 1 ABGESCHLOSSEN** – „Ein Angebot, das sein Leben verändern könnte.“

### Kapitel 2 – Neue Möglichkeiten (spielbar seit v3.23.0)

6. **Neue Wege** · Lossaustraße → Albertsplatz → Ketschengasse → Bahnhof · Max fährt in seinem gelben Kleinwagen voraus
   (KI-Fahrer, wartet bei Abstand), Leon folgt in Tobis Leihwagen. Albertsplatz: Taxifahrerin **Gül** (kannte den Vater, hat
   eine Dashcam – Zeugin in M18). Ketschengasse: Hehler **Rocco** erwähnt **Dragan** und Max’ Schulden. Bahnhof: Max holt
   einen dicken Umschlag aus einem Schließfach („Investoren“), zahlt ggf. die € 200 zurück. Entscheidung: nachhaken oder
   gut sein lassen (`askedEnvelope`). Fehlschlag: Max > 220 m und 12 s aus den Augen.
7. **Gute Geschäfte** · Villa Leopoldstraße → Glockenberg / Autohaus Coburg Süd / Albertsplatz → Speditionshof Kessler
   (Gewerbegebiet Nord) · Lenz vergibt den Auftrag (Leon erkennt den Namen Kessler), drei Wagen (Sportwagen, Cabrio,
   Geländewagen) je 3:20 zum Hof; **Dragan** nimmt sie ab und fährt Leon zum nächsten Wagen. Lohn € 500 je Wagen
   abzüglich Schäden. Leon sieht Licht im Büro „J. Kessler – Geschäftsführer“.
8. **Auf vier Rädern** · Kfz Weber → Autohaus Coburg Süd → Autohändler → Kfz Weber · Voss’ Dienstwagen hat einen
   GPS-Sender (Tobi baut ihn aus). Mit dem Kleinbus Reifen und Auspuff holen, dann Probefahrt mit Tobi über 4 Prüfpunkte
   (Landestheater, Ehrenburg, Albertsplatz, Werkstatt) mit Medaille (Gold < 2:30, Silber < 3:20). Belohnung: Dienstwagen
   in der Garage, Geld und Tobi ▲ nach Medaille.
9. **Unter Geschäftsleuten** · Vorplatz Landestheater, abends · Leon belauscht Stadtrat **Brandt** und Bankdirektor
   **Hellmuth** (Abstimmung am Zwölften, Kredit nur mit allen Grundstücken) sowie **Voss und Lenz** („Das Wegerecht steht
   auf den Erben Berger … jeder Mensch unterschreibt“). Mithören in 2–6 m, nicht rennen; zu nah = Verdacht, aufgeflogen.
   Max’ Foto-Pleite. Danach Voss unter vier Augen: ehrlich / ausweichend / konfrontieren (nur wenn gehört).
10. **Eine offene Rechnung** · Ketschendorfer Straße → Speditionshof Kessler · Bäckermeister **Hofmann** kann nicht
    zahlen (Miete verdreifacht, Lagerbrand). Entscheidung: verschonen (€ 800 aus eigener Tasche) oder einschüchtern.
    Dragan taucht auf, Leon beschattet ihn unauffällig (Verdachtsbalken bei < 14 m, Verlust bei > 200 m). Am Hof
    durchsucht Leon Dragans Wagen: Liste „Projekt Itzaue – offene Objekte“ mit **Autohaus Berger – Brand 2021** und
    „Erbe L. Berger … über Fischer einbinden“. **Kapitelabschluss:** Voss ist nicht seriös – und Max steckt mit drin.

### Kapitel 3 – Hinter den Kulissen (spielbar seit v3.24.0)

11. **Die Journalistin** · Lossaustraße → Richtung Bahnhof · Eine Frau fotografiert Leons Haus und Dienstwagen und rennt
    weg; Verfolgung zu Fuß (sie wird nach 25 s langsamer, > 45 m für 7 s = entkommen). Es ist **Sarah Neumann**, die neue
    Mieterin von oben („Sie sind der Kistenträger!“). Entscheidung: offen (nur wenn Leon die Liste kennt) / vorsichtig /
    abweisend. Sie lädt ins Café Pfannküchle ein.
12. **Unangenehme Fragen** · Café Pfannküchle → Uferstraße (Itzufer) · Sarahs Recherche als Dokument (Brandserie,
    Gutachter Hessler, Itzgrund GmbH mit Geschäftsführer J. Kessler), Reaktion auf Hofmann (M10). Fahrt mit Sarah zur
    **Brandruine des Autohauses Berger** (verkohlte Mauern, altes Schild), Erinnerungs-Kamerafahrt; Sarah erklärt das
    Wegerecht. Entscheidung: verbünden / nachdenken. Danach SMS von Kessler.
13. **Alte Bekannte** · Bismarckturm, abends → Bahnhof · Kessler gesteht: Strohmann der Itzgrund GmbH, Geldwäsche über
    die Autos, Dragan legt die Brände. Dragans Leute kommen (zwei Verfolger-Autos, die ständig neu zum Spieler routen):
    abhängen (> 200 m für 8 s), Kessler zum Bahnhof bringen; Hinweis auf die Frachtbriefe (Schrank drei, Schlüssel
    unter dem Kaktus) und „Voss wusste, dass du zurückkommst“.
14. **Verdächtige Geschäfte** · Speditionshof, 23:30 · Schleichen an zwei Wachleuten mit sichtbaren Taschenlampen-Kegeln
    vorbei (13 m, ±34°, Hauswände verdecken, rennen fällt auf; Balken „Entdeckt“), Schlüssel, Schrank, Fotos, unbemerkt
    weg. Entscheidung: Beweise an Sarah / an Voss (Geld, Voss ▲, Kessler in Gefahr) / behalten.
15. **Falsche Freunde** · Albertsplatz → Hofgarten · Max lügt, Leon beschattet ihn (Verdachtsbalken) und belauscht das
    Treffen mit Dragan: Max hat 40.000 € Schulden, hat Leon für Voss zurückgeholt, bittet aber, Leon rauszulassen.
    **Kapitelabschluss:** Kessler ist verschwunden, sein Wagen ausgebrannt am Callenberg – und Zeugen haben den
    Weber-Kleinbus aus Mission 4 dort gesehen. Leon steht unter Verdacht.

### Kapitel 4 – Kein Zurück (spielbar seit v3.25.0)

16. **Ärger in Coburg** · Kfz Weber → Ketschengasse · Tobi gesteht, dass Dragan den Kleinbus hatte; im Laderaum liegen
    ein Benzinkanister und ein Feuerzeug „Autohaus Berger“. Razzia: Flucht im Kleinbus mit 3 Sternen (echte Fahndung),
    dann zu Rocco, der den Bus verschwinden lässt. Entscheidung: € 1.000 zahlen / Gefallen schulden. Leon behält das Feuerzeug.
17. **Unter Beobachtung** · Lossaustraße · Ein grauer Wagen folgt mit Abstand (fährt hinterher, hält bei < 30 m). Zwei
    Umwege, dann abhängen (> 220 m für 8 s). Unter dem Auto: GPS-Sender. Entscheidung: zertreten / auf einen Stadtbus
    kleben / behalten. Sarah: Mikrofon im Rauchmelder, Kommissarin Roth sucht Leon als Zeugen.
18. **Der falsche Verdacht** · Albertsplatz → Abschlepphof beim Autohändler → Polizeiinspektion (Hindenburgstraße) ·
    Güls Dashcam (21:42 Kessler lebend am Bahnhof) liegt im abgeschleppten Taxi; Dragan steht im Weg und stößt Leon weg.
    Kommissarin **Hanna Roth**: Der Callenberg-Zeuge arbeitet für Voss. Entscheidung: Roth als Verbündete / allein weiter.
19. **Eine Entscheidung** · Zwei Anrufe: Max am **Güterbahnhof**, Gutachter **Hessler** am Hofgarten (4:00). Wahl durch
    Hinfahren, der andere ist verloren (Beziehung −40). Max: Bluff mit den Frachtbriefen oder bis € 5.000 zahlen, dann
    mit Max vor einem Verfolger zu Tobi. Hessler: Dragans Geländewagen rammen, bis er steht; Hessler sagt aus.
20. **Konsequenzen** · Albertsplatz → Kfz Weber → Klinikum Coburg · Tobis Werkstatt brennt (2:50, Rauch kostet Leben),
    Tobi rausziehen, Dragans Mappe: Grundbuch Flurstück 1147/3 auf **Leon Berger**, Schulden über Kessler aufgekauft,
    Rückkehr über Fischer organisiert, „Plan B: L. B. als Täter im Fall Kessler“. Tobi ins Klinikum (3:20).
    **Kapitelabschluss:** Leon war von Anfang an Teil des Plans.

### Kapitel 5 – Die Wahrheit (spielbar seit v3.26.0)

21. **Das große Geschäft** · Villa Leopoldstraße → Baustelle Itzaue (Uferstraße) · Leon spielt mit und fährt Voss zur
    Baustelle (Bauzaun, Container, Kran, Bauschild). Voss telefoniert; Leon fotografiert den Bauplan, solange Voss
    wegschaut (er dreht sich alle 9 s um): „Zufahrt nur über Flurstück 1147/3“. Entscheidung: mitspielen / konfrontieren.
22. **Verlorenes Vertrauen** · Klinikum → ausgebrannte Werkstatt · Tobi gesteht: Voss hat die Werkstatt vor drei Monaten
    gekauft, Lenz ließ ihn Leon einstellen. Entscheidung: verzeihen / nicht. Im Tresor der Werkzeugkoffer des Vaters
    mit einem Brief: Er hat nicht angezündet, Dragan war es, er hat das Wegerecht für Leon behalten.
23. **Die Wahrheit kommt ans Licht** · Redaktion Coburger Stadtbote (Steinweg) · Sarah hat das Original-Brandgutachten
    2021 (Brandstiftung, Fremdtäter). Dragan stürmt herein: Flucht zu Fuß mit Sarah (sie folgt Leons Weg, zwei Verfolger zu
    Fuß), dann Autoverfolgung; Sarah und das Gutachten zu Roth (wenn verbündet) bzw. zu Rocco.
24. **Ein neuer Verbündeter** · Rosengarten → Lossaustraße · Dr. Lenz steigt aus (Werkstattbrand mit Tobi darin), Abholung
    am Lieferhof (Callback zu M4), zwei Verfolger abhängen. USB-Stick mit Konten, Mails, Verträgen – und Max’ Nachrichten
    an Voss seit dem ersten Tag.
25. **Der Verrat** · Veste → Richtung Hofgarten · Konfrontation mit Max, wo Kapitel 1 die Freundschaft feierte. Max flieht
    im Auto, Leon rammt ihn bis zum Stillstand. Entscheidung (maxFate): verschonen (Max sagt aus) / verstoßen.

### Kapitel 6 – Alles auf eine Karte (spielbar seit v3.28.0)

26. **Alte Rechnungen** · Friedhof am Glockenberg → Brandruine (Uferstraße) · Grab von Günter Berger (1958–2021),
    Erwin erzählt vom schwarzen Geländewagen, der jeden Donnerstag an der Ruine steht. Rückblende auf die Brandnacht
    (Feuer an der Ruine), Dragan flieht zu Fuß, Leon holt ihn ein. Geständnis: Voss zahlte € 20.000, der Vater schwieg,
    um Leon zu schützen. Entscheidung (`dragan`): Polizei/Roth / Geständnis auf Video und laufen lassen / Rache (`revenge`).
27. **Kein einfacher Ausweg** · Villa Leopoldstraße → Kfz Weber · Voss bietet € 250.000 (€ 25.000 sofort).
    Entscheidung: annehmen (`buyout`, Geld) / hinhalten und mitschneiden (`vossTape`, nur mit Sarah) / ablehnen.
    Voss’ zweiter Plan: Haftbefehl im Fall Kessler (2 Sterne), Flucht zu Tobi; Gül hat Kessler lebend gesehen.
28. **Alles verändert sich** · Waldweg hinter Schloss Callenberg (Landkreis) · Nachts zur Jagdhütte, an zwei Wachen
    vorbeischleichen, Tür aufbrechen, Kessler befreien, zwei Verfolger abhängen, Kessler zu Roth bzw. zu Sarah.
    Kessler sagt aus, der Haftbefehl fällt (`kesslerSafe`).
29. **Zusammenhalt** · Lossaustraße → Verbündete in beliebiger Reihenfolge (8 min): Tobi (Kfz Weber), Gül
    (Albertsplatz), Max am Bratwurststand (nur wenn verschont), Roth (nur wenn verbündet). Tobi sagt Nein, wenn Leon
    Voss’ Geld genommen hat oder Tobi < 10 – Leon kann ihn umstimmen. Plan für die Stadtratssitzung (`allies`).
30. **Der letzte Auftrag** · Villa → Kfz Weber → Rathaus · Server-Kopie am Fenster des Arbeitszimmers (14 s, Wachen),
    Voss’ Supersportwagen als Fluchtwagen zu Kfz Weber (Autoalarm, wenig Schaden), Kamera am Rathaus (Nachtwächter).
    **Kapitelabschluss:** SMS von Voss: „Schöne Kamera, Herr Berger.“ – der Plan ist verraten.

### Kapitel 7 – Das Ende einer Geschichte (spielbar seit v3.29.0)

31. **Der Wendepunkt** · Rathaus → Güterbahnhof · Stadtratssitzung: Die Kamera ist weg, die Server-Kopie verschlüsselt,
    Max (falls dabei) wird nicht angehört, die Abstimmung vertagt. Sarah wird vor dem Rathaus in einen Kleinbus gezerrt;
    Verfolgung bis zum Güterbahnhof, dort nur noch ihr Handy. Voss: „Baustelle Itzaue. Mitternacht.“
32. **Die Abrechnung** · Baustelle Itzaue → Landkreis Richtung Rödental · Übergabe mit Voss, Sarah und Dragan (bzw. Voss’
    Mann, wenn Dragan in Haft ist). Entscheidung: Tobis Attrappe (`fakeStick`, nur mit Tobi) / Bluff mit Roth
    (`rothBluff`) / unterschreiben (`signed`). Voss flieht im Geländewagen, Leon rammt ihn bis zum Stillstand und
    bekommt den Original-Server (`serverOriginal`); Voss entkommt zu Fuß.
33. **Nichts bleibt geheim** · Lossaustraße → Marktplatz · Lenz knackt den Code („Itzaue2030!“), Leon bringt den Server
    in 3:20 zum Marktplatz, zwei Verfolger. Livestream mit allen Verbündeten: Überweisung „Abriss“, gefälschtes
    Gutachten, Zahlungen an Stadtrat Brandt. Voss bittet um ein letztes Treffen am Itzufer.
34. **Letzte Entscheidungen** · Itzufer an der Brandruine, Morgengrauen · Voss bietet seine Firma gegen ein Dementi.
    Finale Wahl (`finalChoice`): Veröffentlichen / Übernehmen / Rache → `ending` (Bedingungen in Abschnitt 4).
    A: Roth bzw. die Polizei nimmt Voss fest. B: Voss überschreibt alles (€ 250.000). C: Voss landet in der Itz,
    Fahndung mit 2 Sternen.
35. **Zurück in die Zukunft** · Epilog je Ende: **A** drei Monate später, Neueröffnung „Berger & Weber“ an der
    Werkstatt mit allen Verbündeten, Voss neun Jahre, das Grundstück an der Itz gehört einer Bürgerstiftung. **B** ein
    Jahr später, Penthouse am Glockenberg, „Berger-Park“, Tobi verkauft die Werkstatt, Sarahs Artikel „Der neue Voss“.
    **C** zwei Tage später, Bahnhof Coburg, 5:47 Uhr, eine letzte Nachricht von Max bzw. Sarah, Abblende.
    Danach **Abspann** (Mitwirkende, Quellen, eigene Statistik; Esc überspringt) und **freies Spiel**: keine Story-Marker,
    Spielstand „Story abgeschlossen (Ende X)“, Epilog-SMS. „Neues Spiel“ startet die Geschichte für einen anderen Weg.

## 6. Nebenmissionen

Seit v3.35.0 im Spiel (`js/jobs.js`): Kfz Weber, Taxi, Erwins Lieferdienst, Voss-Plakate. Der Rest ist Plan.

- **Kfz Weber** (ab Kapitel 1): Reparatur- und Abschleppaufträge, Teile holen – Geld und Tobi +.
- **Taxi** (im Taxi `F`): Fahrgäste zwischen Sehenswürdigkeiten, Trinkgeld nach Tempo und Fahrstil.
- **Zeitrennen** an der Veste und im Landkreis (bestehende Rennen als „Story-Challenges“ mit Medaillen).
- **Erwins Bratwurst-Lieferdienst**: heiße Würste in 90 s quer durch die Altstadt.
- **Sarahs Fotoaufträge**: Orte im Landkreis finden und fotografieren (Sammelobjekte „Voss-Plakate“: 20 Stück).
- **Immobilien**: bestehende Wohnungen kaufen und einrichten, Miete aus Wohnungen.
- **Besondere Fahrzeuge**: Voss' Oldtimer, Tobis Abschleppwagen, Max' tiefergelegter Kleinwagen.
- **Zufällige Begegnungen**: Anhalterin bei Seßlach, liegengebliebener Bus, Hochzeit am Schloss Rosenau.
