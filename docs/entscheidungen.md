# Entscheidungen

Hier steht, wie das Programm fachliche Zweifelsfälle behandelt und warum. Offene Fragen stehen in [offene-punkte.md](offene-punkte.md).

**So wird die Datei geführt**

- Neue Entscheidungen bekommen die nächste E-Nummer. Nummern werden nie neu vergeben.
- Jeder Eintrag nennt Datum, Regel, Grundlage und Umsetzung. Steht die Regel nicht in den Unterlagen, wird das ausdrücklich gesagt.
- Wird eine Entscheidung geändert, bleibt der alte Eintrag stehen und verweist auf den neuen.
- Vorschläge (V-Nummern) sind **nicht** entschieden. Nach der Zusage werden sie zu einem E-Eintrag und fallen unten weg.
- Das Repo ist öffentlich: Regeln in eigenen Worten wiedergeben und nur Datei und Seite nennen, nicht aus den ZAST-Unterlagen kopieren. Ausnahme (29.12.2026): Die Erklärungen der Fachbegriffe und Transportarten in der Weboberfläche zeigen den Originaltext mit Quelle. Kreisverbände, KV-Nummern und Wachnummern sind ebenfalls freigegeben, ebenso die Tabellen zu Transportarten, Krankentransport-, Notfall- und Notarzteinsätzen (beim Ergebnis unter Transportart, Einsatzart und Tarif).

„Schulung“ meint `docs/zast/schulungen/notsan-schulung-2025-26.pdf`, „Tabelle“ die Einsatzarten-PDFs in `docs/zast/einsatzarten/`. Beides ist privat und liegt nicht im Repo.

## Entschieden

### E1: Am Hubschrauberlandeplatz ist ohne Transport nichts abrechenbar

- **Datum:** 2026-12-22
- **Regel:** Einsatz am Landeplatz einer Klinik ohne eigenen Transport ergibt TA 9. Mit Transport gilt immer EA 19, Kostenträger ist die Krankenkasse oder der Patient selbst.
- **Grundlage:** Mit Transport: Schulung S. 70. Ohne Transport: eigene Entscheidung, die Unterlagen regeln den Fall nicht ausdrücklich.
- **Umsetzung:** `a97f41c`, `kein-transport.ts` und `transport-einsatz.ts`

### E2: Die ZAST-Tabellen legen Tarif und Kostenträger fest

- **Datum:** 2026-12-22
- **Regel:** Je Einsatzart sind nur Kombinationen erlaubt, die in der Tabelle stehen. Ausnahmen werden im Test einzeln benannt.
- **Grundlage:** Tabellen Krankentransport, Notfall und Notarzt
- **Umsetzung:** `8fba2d2`, `ERLAUBTE_ABRECHNUNG` und `OFFENE_ABRECHNUNG` in `tests/alle-pfade.test.ts`

### E3: Unbekannte Berufsgenossenschaft führt zum Selbstzahler

- **Datum:** 2026-12-22
- **Regel:** Ist bei einem Arbeits-, Schul- oder Wegeunfall die BG unbekannt, geht die Rechnung an den Patienten, auch wenn seine Krankenkasse bekannt ist.
- **Grundlage:** Die Tabelle kennt für EA 22, 23, 62, 63 und 94 nur BG und Selbstzahler.
- **Umsetzung:** `8fba2d2`, `handle_BG_SZ_forced` in `billing/util.ts`

### E4: ITW-Einsätze sind keine Notarzteinsätze

- **Datum:** 2026-12-22
- **Regel:** Ein als ITW disponierter Transport mit ITW ergibt EA 99. Ein anders disponierter ITW wird wie ein NAW behandelt.
- **Grundlage:** Tabelle Notfall (EA 99), Schulung S. 56 (ITW als NAW)
- **Umsetzung:** `8fba2d2`, `transport-einsatz.ts`

### E5: Erstdialyse im Krankenhaus zahlt das Krankenhaus

- **Datum:** 2026-12-22
- **Regel:** Wird die Dialyse erst während des stationären Aufenthalts nötig, zahlt das Krankenhaus (EA 16, Tarif 80), sonst Kasse, BG oder Patient.
- **Grundlage:** Schulung S. 34
- **Umsetzung:** `8fba2d2`, `krankentransport.ts`

## Vorgeschlagen, noch nicht entschieden

Ergebnis der Prüfung vom 2026-12-29. Der Code verhält sich noch anders.

### V1: Ambulanzfahrten nach der aktuellen Schulung abrechnen

- Mit Genehmigung: EA 19. EA 15 bleibt für ambulante OP und vor-, nach- oder teilstationäre Behandlung.
- Ohne Genehmigung und ohne Kulanz: EA 13, Selbstzahler.
- Merkzeichen oder Pflegegrad, nicht DAK: EA 19, Krankenkasse, für Hin- und Rückfahrt.
- Feiertag, Wochenende, Abend, Nacht oder selber Tag: EA 19, Krankenkasse, aber nur für die Hinfahrt ins Krankenhaus.
- **Grundlage:** Schulung S. 29–37, `docs/zast/abrechnung/rettungsfahrten-und-ambulanzfahrten.pdf`

### V2: Dialyse und Serienfahrt behalten bei DAK ihre Einsatzart

- Ohne Genehmigung EA 16 bzw. 98 als Selbstzahler statt EA 13.
- **Grundlage:** Tabelle Krankentransport, Schulung S. 34

### V3: RTH-Einsätze nach dem Entscheidungsbaum der ZAST

- Hubschrauber transportiert, bodengebundener Notarzt war beteiligt: EA 67/68 statt 6X.
- Eigenes Fahrzeug transportiert, bodengebundener Notarzt war beteiligt: 6X statt 67/68. Der Transport wird nicht erneut abgefragt, wenn er schon feststeht.
- **Grundlage:** `docs/zast/abrechnung/doppelabrechnung-rth.pdf`

### V4: VEF-Verlegung nach dem begleitenden Arzt

- Verlegungsarzt: EA 97. Diensthabender oder von der ILS in Dienst gesetzter Notarzt: EA 61. Klinikarzt: EA 21, als Krankentransport EA 11.
- **Grundlage:** Tabelle Notfall (EA 97)

### V5: Heimatnahe Verlegung ohne Genehmigung zahlt der Patient

- Selbstzahler mit Kostenübernahmeerklärung statt Fehlermeldung. Die Einsatzart ist noch offen.
- **Grundlage:** Schulung S. 74

### V6: Transport nach Versorgung durch einen NAW ist ein Krankentransport

- Der RTW rechnet EA 10 ab, der NAW EA 67/68. Der Zweig existiert im Code, die Antwort wird aber nie angeboten.
- **Grundlage:** Schulung S. 56
