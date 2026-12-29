# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Alle im bayerischen Rettungsdienst, vom Neuling bis zum erfahrenen Notfallsanitäter. ZAST-Vorwissen darf keine Voraussetzung sein.

Bestätigte Nutzungssituationen, alle gleichermaßen zu unterstützen:

- Nach dem Einsatz am Handy
- Direkt im Browser des NIDApads, neben der Abrechnungsmaske
- Auf der Wache am PC, beim Nachbearbeiten von Einsätzen
- Zum Lernen, indem Fälle durchgespielt werden

Die Aufgabe ist immer dieselbe: für einen konkreten Einsatz die richtigen Abrechnungsangaben finden.

## Product Purpose

How-to-ZAST stellt eine Folge von Fragen zum Einsatz und ermittelt daraus Transportart, Einsatzart (offizielle ZAST-Nummer), Tarif und Kostenträger. Unterwegs weist es auf Einträge hin, die in der Abrechnung leicht vergessen werden, zum Beispiel im ZAST-Info-Feld.

Erfolg heißt: Das Ergebnis stimmt, und der Nutzer kommt ohne Nachschlagen in den ZAST-Unterlagen dorthin.

## Positioning

Der Nutzer beantwortet Fragen zum Einsatz, statt die passende Nummer in Tabellen zu suchen. Die Regeln sind auf die ZAST-Abrechnung in Bayern zugeschnitten; jede Frage hängt von den bisherigen Antworten ab.

## Operating Context

- Das Ergebnis wird von Hand in die Abrechnung übertragen, zum Beispiel am NIDApad. Eine Schnittstelle zur ZAST gibt es nicht.
- Veröffentlicht unter [how-to-zast.de](https://how-to-zast.de), ohne Anmeldung.
- Fehler melden Nutzer per E-Mail oder GitHub-Issue. Patientendaten gehören dort nicht hinein.
- Fachliche Regeln und ihre Begründung: [docs/entscheidungen.md](docs/entscheidungen.md). Bekannte Lücken: [docs/offene-punkte.md](docs/offene-punkte.md).

## Capabilities and Constraints

- Ablauf auf einer einzigen Seite: kurze Einleitung mit Einstiegsfrage, dann eine Frage nach der anderen, dazwischen Hinweise zum Bestätigen, am Ende die Einsatzabrechnung oder eine Fehlermeldung.
- **Der Verlauf bleibt sichtbar:** Alle bisherigen Antworten stehen mit einem kurzen Thema weiter auf der Seite, Antippen zeigt die ganze Frage. Das muss erhalten bleiben.
- Nicht jeder Weg endet mit einer Einsatzart. Nicht verrechenbare Einsätze zeigen nur die Transportart, manche Fälle enden mit einem Hinweis ohne Ergebnis.
- Jede Antwort lässt sich ändern, spätere Antworten bleiben erhalten, soweit sie noch passen. „Zurück“ (auch die Zurück-Geste des Handys) nimmt einen Schritt zurück. „Neuer Einsatz“ oder Neuladen beginnt von vorn.
- Unter der offenen Frage steht dezent, wie viele Fragen noch kommen und welche Transportarten, Einsatzarten, Tarife und Kostenträger noch möglich sind.
- Zusätzliche Erklärungen zu Antworten sind angeschnitten zu sehen, „mehr“ zeigt den ganzen Text.
- Die Entscheidungslogik ist von der Oberfläche getrennt und wird auch von einer Konsolenversion benutzt.
- Fragen, Beschreibungen und Hinweise sind Markdown und werden beim Build umgewandelt.
- Einsatzarten sind offizielle ZAST-Nummern und dürfen nicht umbenannt oder neu nummeriert werden.
- Fachbegriffe bleiben, wie die ZAST und der Rettungsdienst sie benutzen: Einsatzart, Transportart, Kostenträger, KTP, NAW, VEF, NAV.

## Brand Commitments

- Der Name ist **How-to-ZAST**.
- Die Oberfläche ist deutsch und spricht den Nutzer mit **Du** an. Das gilt auch für neue Texte.
- Das Projekt steht in keiner Verbindung zur ZAST GmbH und darf nicht so wirken. Der Hinweis darauf, auf die Beta-Phase und auf „Angaben ohne Gewähr“ bleibt.

## Evidence on Hand

- Echte Fragen und Antworten: `source/core/prompts/prompts.ts`, Hinweise: `source/core/io/messages.ts`
- `tests/alle-pfade.test.ts` geht jeden Pfad durch, den die Oberfläche anbietet.
- Es gibt kein Logo, keine Nutzerstimmen, keine Nutzungszahlen und keine Freigabe durch die ZAST. Nichts davon erfinden.
- `docs/zast` ist privat. Daraus nichts in die Oberfläche oder ins Repo kopieren. Ausnahme auf Wunsch des Nutzers: Definitionen der Fachbegriffe (`fachbegriffe.ts`) und Beschreibungen der Transportarten (`werte.ts`) stehen dort im Originaltext mit Quelle, dazu Kreisverbände, KV- und Wachnummern (`kreisverbände.ts`).

## Product Principles

1. **Richtigkeit zuerst.** Eine falsche Einsatzart ist schlimmer als eine Frage mehr.
2. **Ohne Vorwissen verständlich.** Wer die Begriffe nicht kennt, findet die Erklärung direkt an der Frage; wer sie kennt, muss sie nicht lesen.
3. **Nachvollziehbar.** Der Weg zum Ergebnis bleibt sichtbar und prüfbar.
4. **Überall gleich brauchbar.** Handy, NIDApad und PC sind gleichwertig.
5. **Grenzen offen nennen.** Nicht abgedeckte Fälle werden gesagt, nicht geraten.

## Accessibility & Inclusion

Verbindliches Ziel ist WCAG 2.2 AA: Kontrast, Bedienung per Tastatur, Screenreader und ausreichend große Touch-Ziele. Automatisch und per Tastatur geprüft am 2026-12-29, mit einem echten Screenreader und am NIDApad noch nicht.
