// Autodarts-Status für die Kopfzeile und den Hinweis bei Stille. Reine Funktionen ohne DOM, damit sie einzeln geprüft werden können.
// Jeder Zustand kommt nur aus belegbaren Angaben: Ein Timeout allein sagt nichts über einen beendeten Prozess.

export const STILLE_SCHWELLE_MS=45000;

// on: BullseyeClub bezieht gerade Würfe aus Autodarts.
// reachable: true/false/null (null = noch nicht geprüft). state: Autodarts-Zustand, z. B. 'stopped' oder 'throw'.
// offen: Anzahl ungeklärter Aufnahmen aus der Quelle.
export function adStatusView({on=false,reachable=null,state='',installed=null,offen=0}={}){
  if(offen>0)return {key:'aufnahme-pruefen',label:'Aufnahme prüfen',tone:'warn',action:'ad-klaerung',title:'Ein Teil der Würfe konnte nicht sicher zugeordnet werden. Bitte am Board prüfen.'};
  if(installed===false)return {key:'nicht-installiert',label:'Autodarts nicht installiert',tone:'bad',action:null,title:'Autodarts Desktop ist auf diesem PC nicht installiert.'};
  if(reachable===null)return {key:'unbekannt',label:'Status unbekannt',tone:'quiet',action:null,title:'Der Status wird gerade geprüft.'};
  if(!reachable){
    if(on)return {key:'desktop-nicht-erreichbar',label:'Verbindung wird wiederhergestellt',tone:'warn',action:null,title:'Autodarts Desktop antwortet gerade nicht. BullseyeClub versucht es von selbst weiter.'};
    return {key:'autodarts-oeffnen',label:'Autodarts öffnen',tone:'bad',action:'ad-app-start',title:'Autodarts Desktop starten. BullseyeClub kann das für dich tun.'};
  }
  if(state==='stopped')return {key:'auf-start',label:'In Autodarts auf Start klicken',tone:'warn',action:'ad-connect',title:'Autodarts läuft, aber das Spiel ist noch nicht gestartet. Den Start-Knopf drückst du in Autodarts selbst.'};
  if(on)return {key:'verbunden',label:'Verbunden',tone:'ok',action:null,title:'Würfe kommen live aus Autodarts.'};
  return {key:'verbinden',label:'Verbinden',tone:'ready',action:'ad-connect',title:'Autodarts läuft. Jetzt verbinden.'};
}

// Hinweis bei Stille im menschlichen Zug. Nur wenn der Zug wirklich wartet.
// aktiv: menschlicher Zug läuft (kein Bot, keine Pause, keine Entnahme, kein Menü, kein Spielende, keine offene Klärung).
export function stilleHinweis({aktiv=false,letzterWurfMs=null,jetztMs=Date.now(),schwelleMs=STILLE_SCHWELLE_MS}={}){
  if(!aktiv||letzterWurfMs==null||!Number.isFinite(letzterWurfMs))return false;
  return jetztMs-letzterWurfMs>=schwelleMs;
}
