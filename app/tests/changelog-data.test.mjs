import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CHANGELOG} from '../web/changelog-data.mjs';
// Die eingebaute Update-Liste muss der CHANGELOG.md entsprechen (wird bei jedem Release neu erzeugt).
test('Update-Verlauf in der App entspricht CHANGELOG.md', () => {
 const file = new URL('../../CHANGELOG.md', import.meta.url);
 if (!fs.existsSync(file)) return; // im Paket ohne Changelog nicht prüfbar
 assert.equal(CHANGELOG, fs.readFileSync(file, 'utf8'), 'changelog-data.mjs neu erzeugen');
});
