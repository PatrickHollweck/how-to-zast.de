<h1>
	<picture>
		<source media="(prefers-color-scheme: dark)" srcset="docs/logo/logo-dunkel.svg" />
		<img src="docs/logo/logo.svg" alt="How-to-ZAST" height="64" />
	</picture>
</h1>

**Deployed unter: [how-to-zast.de](https://how-to-zast.de)**

How-to-ZAST hilft Rettungsdienstmitarbeitern in Bayern bei der Abrechnung über die ZAST. Das Programm stellt Fragen zum Einsatz und ermittelt daraus:

- **Transportart**
- **Einsatzart**, mit der offiziellen ZAST-Nummer
- **Tarif und Kostenträger**

> [!NOTE]
> Das Projekt ist in der Beta-Phase und steht in keiner Verbindung zur ZAST GmbH. Alle Angaben sind ohne Gewähr.

## Fehler melden

Stimmt ein Ergebnis nicht oder ist eine Frage unklar? Dann erstelle ein [Issue](https://github.com/PatrickHollweck/how-to-zast.de/issues) oder schreib an [info@patrickhollweck.de](mailto:info@patrickhollweck.de). Hilfreich sind die gegebenen Antworten und das erwartete Ergebnis. Bitte keine Patientendaten mitschicken.

Bekannte Lücken stehen in [docs/offene-punkte.md](docs/offene-punkte.md).

## Entwicklung

Benötigt wird Node.js 26. Alternativ bringt der Dev-Container in `.devcontainer` die passende Version mit.

```bash
npm ci
npm run start:web
```

Die Web-Version läuft dann unter <http://localhost:1234>.

| Befehl                  | Zweck                                                       |
| ----------------------- | ----------------------------------------------------------- |
| `npm run start:web`     | Dev-Server für die Web-Version                              |
| `npm run start:console` | Version für die Konsole                                     |
| `npm run start:test`    | Tests                                                       |
| `npm run codecheck`     | Formatierung, Lint, Typprüfung und Tests (vor jedem Commit) |
| `npm run format`        | Formatierung korrigieren                                    |
| `npm run build:prod`    | Produktions-Build nach `dist/`                              |

### Aufbau

- `source/core/`: Fragen und Entscheidungslogik, unabhängig von der Oberfläche
- `source/targets/`: Web- und Konsolenversion
- `tests/`: Tests, darunter einer, der alle möglichen Antwortpfade durchgeht
- `docs/`: [fachliche Entscheidungen](docs/entscheidungen.md) und [offene Punkte](docs/offene-punkte.md)

Vor Änderungen an der Abrechnungslogik lohnt ein Blick in die Entscheidungen: Dort steht, wie Zweifelsfälle behandelt werden und warum.

### Mit Docker ausliefern

```bash
docker build -t how-to-zast .
docker run --rm -p 8080:80 how-to-zast
```

Das Image führt beim Bauen alle Prüfungen aus und liefert die Web-Version über nginx unter <http://localhost:8080> aus.

## Lizenz

[MIT](LICENSE)
