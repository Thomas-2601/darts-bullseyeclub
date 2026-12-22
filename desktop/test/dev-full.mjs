// Handtest: komplettes Programm ohne Electron (App 18087, Kamera 18092, Sicherungen in %TEMP%).
import path from 'node:path';import os from 'node:os';import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {startAll} from '../src/launcher.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-full-'));
const pick=path.join(dataDir,'gewaehlt');fs.mkdirSync(pick);
const s=await startAll({root,dataDir,appPort:18087,cameraPort:18092,pickFolder:async()=>pick});
console.log(s.appUrl,dataDir);
