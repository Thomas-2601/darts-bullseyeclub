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
