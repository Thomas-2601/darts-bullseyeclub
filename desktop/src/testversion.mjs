// Testversion zum Doppelklicken: dasselbe geprüfte Programm unter eigenem Namen, mit eigenen Daten im eigenen Ordner und eigenen Ports.
// Sie erkennt sich nur am Paketnamen „BullseyeClub Testversion“, den allein „npm run release:testversion“ setzt.
// Autodarts liest sie wie die normale App. Updates sind abgeschaltet, weil ein Update die installierte App treffen würde.
import path from 'node:path';
export const TEST_NAME='BullseyeClub Testversion',TEST_DATEN='Testdaten';
export const NORMAL={app:8086,camera:8091,sync:8095},ENTWICKLUNG={app:18086,camera:18091,sync:18095},TEST={app:38086,camera:38091,sync:38095};
/** null: normale App oder Probefassung. Sonst Datenordner und Ports. */
export function testStand({verpackt,name,exe,root}){
  if(!verpackt)return {ordner:path.join(root,'desktop','testprofil'),ports:ENTWICKLUNG};
  return name===TEST_NAME?{ordner:path.join(path.dirname(exe),TEST_DATEN),ports:TEST}:null;
}
