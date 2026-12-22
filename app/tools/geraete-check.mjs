// Automatische Vorprüfung vor den Gerätetests. Schreibt geraete-bericht.txt in den Paketordner.
// Start: npm run test:geraet (im Paketordner). Ändert keine Dateien außer dem Bericht.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {execSync} from 'node:child_process';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lines = [];
const log = (ok, text) => lines.push(`${ok ? 'OK    ' : 'FEHLER'} ${text}`);

// 1. Node-Version
const major = Number(process.versions.node.split('.')[0]);
log(major >= 20, `Node ${process.versions.node} (mindestens 20 nötig)`);

// 2. Prüfsummen des Pakets
const sumsPath = join(root, 'SHA256SUMS.txt');
if (existsSync(sumsPath)) {
  let bad = 0, missing = 0, count = 0;
  const badNames = [], missNames = [];
  for (const line of readFileSync(sumsPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([0-9a-f]{64})\s+(.+)$/);
    if (!m) continue;
    count++;
    const file = join(root, m[2]);
    if (!existsSync(file)) { missing++; missNames.push(m[2]); continue; }
    if (createHash('sha256').update(readFileSync(file)).digest('hex') !== m[1]) { bad++; badNames.push(m[2]); }
  }
  log(bad === 0 && missing === 0, `Prüfsummen: ${count} Dateien, ${bad} geändert, ${missing} fehlen`);
  for (const n of [...badNames, ...missNames].slice(0, 10)) log(false, `   betroffene Datei: ${n}`);
} else {
  log(false, 'SHA256SUMS.txt fehlt');
}

// 3. Automatische Test-Suiten
for (const [name, cmd] of [['App', ['run', 'test:app']], ['Kamera', ['run', 'test:camera']], ['Wurzel', ['test']]]) {
  try {
    // Über die Shell starten: unter Windows ist npm eine .cmd-Datei, die Node direkt nicht ausführen kann.
    const out = execSync('npm ' + cmd.join(' '), {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000});
    const pass = out.match(/(?:#|ℹ) pass (\d+)/), fail = out.match(/(?:#|ℹ) fail (\d+)/);
    log(fail && Number(fail[1]) === 0, `${name}-Tests: ${pass ? pass[1] : '?'} bestanden, ${fail ? fail[1] : '?'} fehlgeschlagen`);
  } catch (e) {
    const out = String(e.stdout ?? '');
    const pass = out.match(/(?:#|ℹ) pass (\d+)/), fail = out.match(/(?:#|ℹ) fail (\d+)/);
    log(false, `${name}-Tests: ${pass ? pass[1] : '?'} bestanden, ${fail ? fail[1] : '?'} fehlgeschlagen`);
    if (!pass) log(false, `${name}-Tests: Start fehlgeschlagen: ${String(e.message).split('\n')[0].slice(0, 200)}`);
  }
}

// 4. Oberfläche: Name, Symbole, Icons
const html = readFileSync(join(root, 'app', 'web', 'index.html'), 'utf8');
log(html.includes('BULLSEYE') && html.includes('<title>BullseyeClub</title>'), 'Name BullseyeClub in Seitenleiste und Titel');
const manifest = JSON.parse(readFileSync(join(root, 'app', 'web', 'manifest.webmanifest'), 'utf8'));
log(manifest.name === 'BullseyeClub', 'Manifest-Name BullseyeClub');
for (const icon of ['icon-180.png', 'icon-192.png', 'icon-512.png']) {
  const f = join(root, 'app', 'web', icon);
  const sig = existsSync(f) ? readFileSync(f).subarray(0, 8).toString('hex') : '';
  log(sig === '89504e470d0a1a0a', `Symbol ${icon} ist ein gültiges PNG`);
}
log(existsSync(join(root, 'app', 'web', 'favicon.svg')), 'Favicon vorhanden');

// 5. Farben: feste Hex-Werte nur in Themendefinitionen
const css = readFileSync(join(root, 'app', 'web', 'style.css'), 'utf8');
const outside = css.split('\n').filter(l => /#[0-9a-fA-F]{3,8}\b/.test(l) && !/data-theme="|data-palette="|^:root\{color-scheme:dark;--bg:/.test(l));
log(outside.length === 0, `Feste Farben außerhalb der Themen: ${outside.length}`);

const report = ['Geräte-Vorprüfung BullseyeClub 0.27.1', `Stand: ${new Date().toISOString()}`, '', ...lines, '',
  lines.every(l => l.startsWith('OK')) ? 'Ergebnis: Vorprüfung bestanden. Weiter mit GERAETE-CHECKLISTE.md.' : 'Ergebnis: Fehler gefunden. Bitte den Bericht schicken.'];
writeFileSync(join(root, 'geraete-bericht.txt'), report.join('\n') + '\n', 'utf8');
console.log(report.join('\n'));
