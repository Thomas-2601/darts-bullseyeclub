# BullseyeClub

Darts-Tracker für Windows (Programm), Android (APK) und als Web-App (PWA): X01-Matches, Training, Statistik mit Streuung auf dem Dartboard, WM-Challenge, Turniere, Anbindung an Autodarts und optionale eigene Kameraerkennung.

- **Web-App:** siehe Release-Hinweis unten, läuft im Browser und lässt sich am Handy installieren („Zum Home-Bildschirm“).
- **Windows-Programm und Android-APK:** unter *Releases* herunterladen.
- Die Daten bleiben auf deinem Gerät. Es gibt keinen Server, der Daten sammelt.

Mehr dazu: `LIESMICH.md`, `desktop/INSTALLATION.md`, das Handbuch in der App (`app/web/handbuch.html`) und `CHANGELOG.md`.

## Selbst bauen
```
cd app && npm test                 # Tests
cd desktop && npm i && node build/make-payload.mjs && npx electron-builder --win nsis dir
node pwa/build.mjs                 # Web-App-Ordner pwa/dist
```
Android: Projekt in `android/` (Gradle, ohne Fremdbibliotheken), Assets mit `node android/build/copy-assets.mjs`.

## Wo liegt was?
- `app/` – die eigentliche App (Web-Oberfläche, Module, Tests, Hilfswerkzeuge für Autodarts und Update).
- `camera/` – das 3-Kamera-Labor.
- `desktop/` – Windows-Programm (Electron) und Installer-Bau. `android/` – Android-App. `pwa/` – Web-App zum Installieren.
- `CHANGELOG.md` – was sich in welcher Version geändert hat. `CHECKLISTE-KAMERA-TEST.md` – erster Test mit echten Kameras.
- `GERAETE-CHECKLISTE.md` und `npm run test:geraet` – Vorprüfung vor einem Test auf echten Geräten.
- `docs/` und die R-Dateien im Hauptordner (`R8-SHA256.json`, `CHANGE-MANIFEST.json`, `CHECKPOINT-R5.md`, `HANDOVER-*`, `TEST-REPORT-R*.md`) sind das Archiv der früheren Entwicklungsstände. Sie hängen über Prüfsummen zusammen und werden bewusst nicht verschoben oder gelöscht.
- `SHA256SUMS.txt` – Prüfsummen aller Dateien, damit Veränderungen auffallen.
