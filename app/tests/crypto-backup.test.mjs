import test from 'node:test';
import assert from 'node:assert/strict';
import {encryptBackup,decryptBackup,isEncryptedBackup} from '../web/crypto-backup.mjs';
test('Verschlüsselte Sicherung: Hin und zurück, falsches Passwort, Manipulation',async()=>{
  const text=JSON.stringify({profile:{name:'Tom'},darts:[1,2,3],umlaut:'äöü€'});
  const env=await encryptBackup(text,'geheim-1234');
  assert.ok(isEncryptedBackup(env));assert.ok(isEncryptedBackup(JSON.stringify(env)));
  assert.ok(!JSON.stringify(env).includes('Tom'));
  assert.equal(await decryptBackup(env,'geheim-1234'),text);
  await assert.rejects(decryptBackup(env,'falsch-0000'),/Passwort falsch/);
  const bad={...env,data:env.data.slice(0,-6)+'AAAAAA'};
  await assert.rejects(decryptBackup(bad,'geheim-1234'),/Passwort falsch|beschädigt/);
  await assert.rejects(encryptBackup(text,'kurz'),/mindestens 8/);
  assert.ok(!isEncryptedBackup('{"a":1}'));assert.ok(!isEncryptedBackup('kein json'));
  const e2=await encryptBackup(text,'geheim-1234');assert.notEqual(e2.data,env.data);
});
