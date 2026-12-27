import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Mit Bremse brauchten zehn Zeitgeber zu 50 ms in einem verdeckten Fenster 9.258 ms, ohne 623 ms (Electron 45, 27.12.2026).
test('Verdecktes Fenster wird nicht gebremst, sonst kommen Würfe zu spät an',()=>{
 const s=fs.readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');assert.equal(s.split('new BrowserWindow(').length-1,s.split('backgroundThrottling:false').length-1);
});
