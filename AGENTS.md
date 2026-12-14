# Hinweise für Agenten

<!-- dx-rule:start -->
## Dev-Container (`dx`)

Hat das Projekt einen Ordner `.devcontainer`, gilt:

- Build, Test, Lint, Paketinstallation und Dev-Server laufen im Container: `dx <befehl>`, z. B. `dx npm test`.
- Git und Dateibearbeitung laufen direkt auf dem Host, nicht über `dx`.
- Pfade sind im Container dieselben wie auf dem Host, wenn das Projekt mit `dx init` eingerichtet wurde. Bringt es eine eigene `devcontainer.json` mit, liegt es dort meist unter `/workspaces/<name>`; `dx` wechselt trotzdem in den passenden Unterordner.
- Neue Werkzeuge gehören in `.devcontainer/devcontainer.json` (danach `dx rebuild`), nicht auf den Host.
- Dev-Server binden im Container auf `0.0.0.0`; der Port steht in `appPort` als `"<port>:<port>"` (nicht als bloße Zahl) und ist dann nur über Tailscale unter `http://vmd39096:<port>` erreichbar. Belegt sind 80, 443, 6001, 6002, 8000, 8080.
- Zwei Worktrees mit demselben `appPort` können nicht gleichzeitig laufen.
- Heißt ein Programm wie ein `dx`-Befehl (`up`, `down`, `init`, `clone`, `shell`, `rebuild`): `dx -- <befehl>`. Umgebungsvariablen: `dx env NAME=wert <befehl>`.
- Meldet `dx`, dass kein `.devcontainer` existiert, nicht auf den Host ausweichen, sondern nachfragen.
<!-- dx-rule:end -->
