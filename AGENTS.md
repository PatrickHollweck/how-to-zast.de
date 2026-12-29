# AGENTS.md

Diese Datei ist die gemeinsame Anleitung für alle Coding-Agenten. Codex und Google Antigravity lesen sie direkt, Claude Code über den Import in `CLAUDE.md`. Projektregeln deshalb nur hier ändern, nicht in `CLAUDE.md` oder einer eigenen `GEMINI.md`.

## Projekt

how-to-zast hilft Rettungsdienstmitarbeitern in Bayern bei der Abrechnung über die ZAST. Das Programm stellt eine Folge von Fragen zum Einsatz und ermittelt daraus Transportart, Einsatzart und Abrechnung (Tarif und Kostenträger). Fachbegriffe, Bezeichner, UI-Texte und Kommentare sind deutsch; neue Namen sollen dazu passen (z. B. `wurdePatientTransportiert`, `Kostenträger`). Fachliche Entscheidungen samt Begründung stehen in `docs/entscheidungen.md`, offene Punkte in `docs/offene-punkte.md`. Vor einer Änderung an der Abrechnungslogik dort nachsehen und jede neue Entscheidung des Nutzers eintragen. `docs/zast` enthält private Unterlagen und ist per `.gitignore` ausgeschlossen. Suchwerkzeuge, die `.gitignore` beachten, finden dort nichts: Dateien direkt über ihren Pfad öffnen. In einem frischen Klon oder Worktree fehlt der Ordner; dann nachfragen statt raten. Bei fachlichen Fragen zuerst den Wegweiser `docs/zast/README.md` lesen: Er ordnet Fragen und Einsatzarten den passenden PDFs zu und nennt veraltete Stände.

## Befehle

Das Projekt hat einen `.devcontainer`: npm-Befehle laufen über `dx`, Git direkt auf dem Host. Das Projekt muss auch auf Rechnern ohne `dx` laufen: Skripte in `package.json` rufen `dx` nie auf, dort gelten dieselben Befehle ohne `dx` (Node-Version in `.nvmrc`).

```bash
dx npm run start:web:container # Vite-Dev-Server, von außen erreichbar (ohne dx: start:web)
dx npm run start:console      # interaktive Konsolenversion (tsx + inquirer)
dx npm run build:prod         # Produktions-Build nach dist/
dx npm run start:test         # alle Vitest-Tests
dx npm run start:test -- tests/transport.test.ts          # eine Testdatei
dx npm run start:test -- tests/transport.test.ts -t "EA 9" # ein Test nach Name
dx npm run lint               # oxlint mit Typinformationen (.oxlintrc.json)
dx npm run typecheck          # Typprüfung (tsc, schreibt keine Dateien)
dx npm run codecheck          # Formatprüfung + lint + tsc + Tests
dx npm run format             # Formatierung mit Prettier korrigieren
```

- Vite (Web) und Vitest (Tests) teilen sich `vite.config.ts`. `describe`, `test` und `expect` sind global verfügbar.
- Namen, unter denen der Dev-Server erreichbar sein soll, stehen dort in `server.allowedHosts`.
- TypeScript 7 bringt keine JavaScript-API mehr mit, auf der typescript-eslint aufbaut. Deshalb lintet oxlint mit `oxlint-tsgolint`; `.oxlintrc.json` bildet die Regelsätze `strictTypeChecked` und `stylisticTypeChecked` nach.
- Der Husky-Pre-Commit-Hook führt `npm run codecheck` aus: über `dx`, wenn es installiert ist, sonst direkt auf dem Host. Die Formatierung prüft er nur; Abweichungen behebt `npm run format`.
- `.github/workflows/ci.yml` führt dieselben Prüfungen und `build:prod` für jeden PR und jeden Push auf `main` aus. `renovate.json` bündelt kleine Updates monatlich, Renovate merged sie bei grüner CI selbst. Major-Versionen brauchen eine Freigabe.
- Der Web-Dev-Server läuft auf Port 1234 (`appPort` in `.devcontainer/devcontainer.json`). `start:web:container` bindet ihn auf `0.0.0.0`.
- Die `Dockerfile` führt `codecheck` aus, baut mit `build:prod` und liefert `dist/` über nginx aus (`nginx.conf`: Dateien in `assets/` bleiben dauerhaft im Cache, `index.html` wird immer geprüft).

## Architektur

Der gesamte Entscheidungsbaum liegt in `source/core/`. Die Frontends in `source/targets/` liefern nur die Ein- und Ausgabe:

- `targets/web/main-web.ts`: HTML-Oberfläche (`HtmlInputProivder`/`HtmlOutputProvider`). Fehler gehen im Produktions-Build an Umami: Das Skript in `index.html` meldet nicht abgefangene Fehler selbst, abgefangene meldet `main-web.ts` über `window.umami?.captureException`.
- `targets/web/build/texte.ts`: Vite-Plugin, das alle Markdown-Texte beim Build mit `marked` in HTML umwandelt (`virtual:texte-html`). Der Browser lädt keinen Parser. Es findet Texte in Methoden von `Prompts` und `Messages` sowie in den Konstanten von `Messages`; formatierte Texte an anderer Stelle erscheinen unformatiert, `alle-pfade.test.ts` meldet sie.
- `targets/web/styles.css`: eigene Styles, aus Bootstrap 5.3 übernommen und auf das Benutzte gekürzt. Neue Klassen müssen dort ergänzt werden, Bootstrap selbst ist nicht installiert.
- `targets/console/main.ts`: Konsolenversion mit inquirer.
- `core/io/impl/test-io.ts`: `TestInputProvider`/`TestOutputProvider` für die Tests.

Alle drei bauen `new PromptContext(new IOProvider(input, output))` und rufen `run(ctx)` aus `core/program.ts` auf.

**Fragen (`core/prompts/prompts.ts`):** Jede Frage ist eine Methode der Klasse `Prompts`, die `ctx.io.in.select(...)` mit Titel, Beschreibung und Auswahl aufruft. Die Antwortwerte sind Enums aus `core/prompts/types.ts`. Titel, Beschreibungen und Optionsnamen sind Markdown.

**Memoisierung (`core/context.ts`):** `ctx.prompts` ist ein Proxy um `Prompts`. Jede Frage wird nur einmal gestellt, danach kommt die Antwort aus dem Cache. Deshalb kann die Logik dieselbe Frage in verschiedenen Zweigen bedenkenlos erneut aufrufen. Mit `ctx.setCached(key, value)` lassen sich Antworten vorbelegen, die sich aus dem Kontext ergeben (z. B. `warNotarztBeteiligt` bei NAW/ITW); die Frage wird dann nicht mehr gestellt. `flushCached` erzwingt eine erneute Abfrage. Der Proxy meldet dem `TestInputProvider` außerdem den Namen der aktuellen Frage.

**Logik (`core/logic/`):**

- `program.ts`: Einstieg. Fragt KV-Typ, Vorhaltung, Dispositionsstichwort und Fahrzeug ab und verzweigt dann.
- `einsatz-typ/`: Transport, Arzt-Zubringer, kein Transport.
- `transport-typ/`: Krankentransport, Notfall, Notarzt, RTH, KTP-Herabstufung. Diese Module bestimmen die `Einsatzart`.
- `billing/`: `findBillingType(ctx, AbrechnungsContext)` bestimmt `Tarif` und `Kostenträger`.
- `einsatzarten.ts`: `Transportart` und `Einsatzart`. Die Enum-Werte sind die offiziellen ZAST-Nummern (z. B. Leerfahrt = 9, NF_Verkehrsunfall = 20) und dürfen nicht umnummeriert werden.

**Ergebnis (`core/logic/types.ts`):** `ProgramResult` ist entweder `{ error }` oder `{ transportType }`. Nur bei `Transportart.Verrechenbar` kommen `callType` und `billing` hinzu. Feste Hinweis- und Fehlertexte liegen in `core/io/messages.ts` (`ctx.messages`).

## Tests

Tests in `tests/*.test.ts` nutzen `runTest(answers, expectedResult)` aus `tests/util.ts`. `answers` ordnet Methodennamen von `Prompts` ihren Antworten zu. `runTest` prüft zweierlei:

1. Das Ergebnis entspricht `expectedResult`. Bei Fehlerergebnissen wird nur geprüft, dass ein Fehler entsteht, der Text wird nicht verglichen (`{ error: "" }` genügt).
2. Es wurden **genau** die Fragen gestellt, die in `answers` stehen. Fehlt eine Antwort, wirft `TestInputProvider` einen Fehler. Eine überflüssige Antwort lässt den Test ebenfalls fehlschlagen.

Wenn eine Änderung die Fragenfolge verändert, müssen deshalb die `answers` der betroffenen Tests angepasst werden.

Weitere Helfer in `tests/util.ts`:

- Antwort-Bausteine wie `transport(stichwort, fahrzeug)`, `keinTransport(...)`, `KEIN_BG_FALL`, `SELBSTZAHLER`; `verrechenbar(callType, tarif, kostenträger)` baut das erwartete Ergebnis.
- `runTestAbbruch` für Pfade, die mit einer Ausnahme enden; `runFunktion`/`runFunktionAbbruch` testen einzelne Funktionen wie `findBillingType`.
- `erwarteMeldung(lauf, "name")` prüft, ob ein Hinweis aus `Messages` ausgegeben wurde.
- Option `start` steigt direkt in eine Logikfunktion ein, `nichtAngeboteneAntwortenErlauben` lässt Antworten zu, die die Frage nicht anbietet (sonst schlägt der Test fehl). So lassen sich Zweige testen, die die Oberfläche nicht erreicht.
- `ablehnungsgrundNotarzt` ist eine zusammengesetzte Frage: Tests beantworten `ablehnungsgrundNotarzt_Auswahl` (und ohne Transport `ablehnungsgrundNotarzt_NurRdAusreichend`).

`tests/alle-pfade.test.ts` geht jeden Pfad durch, den die Oberfläche anbietet, und prüft allgemeine Eigenschaften (keine Ausnahmen, keine doppelte Frage, jede Einsatzart erreichbar). `ERLAUBTE_ABRECHNUNG` hält dort fest, welche Tarife und Kostenträger die ZAST je Einsatzart zulässt; jede davon muss erreichbar sein und keine andere darf vorkommen. Fachlich offene Abweichungen stehen in `OFFENE_ABRECHNUNG`.

## TypeScript

ESM mit `module: nodenext`: Relative Importe brauchen die Endung `.js`, auch für `.ts`-Dateien. Vite, Vitest und tsx lösen sie auf und entfernen die Typen ungeprüft; Typfehler findet nur `tsc`. Die Compiler-Optionen sind streng (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noPropertyAccessFromIndexSignature`, `verbatimModuleSyntax`). Reine Typimporte müssen deshalb `import type` verwenden, und `process.env` wird mit `["…"]` indiziert. Formatierung: Prettier mit Tabs.
