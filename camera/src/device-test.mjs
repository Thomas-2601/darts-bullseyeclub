export const DEVICE_CHECKS=Object.freeze([
 ['mount','Kameras fest, Board vollständig sichtbar'],
 ['lighting','Beleuchtung stabil, keine starken Reflexionen'],
 ['calibration','Mindestens zwei Kameras: unabhängige Prüfpunkte bestanden'],
 ['static','Leeres Board: 20 Prüfungen ohne falschen Vorschlag'],
 ['throws','Mindestens 60 Darts mit tatsächlichem Feld bestätigt'],
 ['removal','20 Entnahmen ohne falschen neuen Dart'],
 ['restart','Nach Neustart neu verbunden und kalibriert']
].map(Object.freeze));
export function deviceReport(checks,session=null){
 if(!checks||typeof checks!=='object')throw Error('Prüfliste fehlt');
 const list=DEVICE_CHECKS.map(([id,label])=>{
  const status=checks[id]??'open';
  if(!['open','pass','fail'].includes(status))throw Error('Ungültiger Prüfstatus');
  return {id,label,status};
 });
 const entries=session?.entries??[];
 const proposals=entries.filter(d=>d.observation.status==='proposal'&&d.observation.proposed!==null);
 const correct=proposals.filter(d=>d.observation.proposed===d.hit).length;
 return {schema:'darts-tracker.device-test.v1',checks:list,allManuallyPassed:list.every(c=>c.status==='pass'),
  fieldAccuracy:{confirmedDarts:entries.length,proposals:proposals.length,correct,wrong:proposals.length-correct,withoutProposal:entries.length-proposals.length,
   measured:entries.filter(d=>d.position!==null).length,agreement:proposals.length?correct/proposals.length:null,coverage:entries.length?proposals.length/entries.length:null},
  note:'Manuelle Prüfstatus und Stichprobe; keine automatische Gerätefreigabe. Verworfene Vorschläge sind nicht in diesem Nenner.'};
}
