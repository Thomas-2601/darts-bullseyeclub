import {adaptEngineMatch} from './engine-adapter.mjs';
// League and Cup are separate from X01 scoring. Host injects Claude's engine.
export const DIVISIONS=Object.freeze(['Rookie League','Hobby League','Club League','Elite League','Masters League']);
export const CAREER_DIVISIONS=Object.freeze(['Rookie League','Hobby League','Club League','Regional League','National League','Elite Division','Professional Division','Masters Division','Championship Division']);
export const divisionNames=season=>season?.ladderVersion===2?CAREER_DIVISIONS:DIVISIONS;
const STILE=['balanced','scorer','doubles','consistent','streaky'];
const names=['Mika Falk','Jan Sturm','Robin West','Alex Nord','Chris Stein','Sam Berger','Luca Brandt'];
const hash=(seed,text)=>{let x=(2166136261^seed)>>>0;for(const c of text)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;return x;};
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=200;
const validSeed=x=>Number.isInteger(x)&&x>=0&&x<=4294967295;
const requireDate=x=>{if(!Number.isFinite(Date.parse(x)))throw new RangeError('Timestamp required');};
function roster(human,division,seed,seasonNo,careerId,ladderVersion){
  const min=ladderVersion===2?division:division*2-1;
  return [{id:human.id,name:human.name,bot:null},...names.map((name,i)=>({id:'career-bot-'+careerId+':'+(i+1),name,bot:min+(hash(seed,seasonNo+':'+i)%2)}))];
}
function fixture(id,round,home,away,seed){return {id,round,home,away,seed:hash(seed,id),result:null};}
function roundRobin(id,players,seed,doubleRound){
  const order=players.map(p=>p.id),rounds=[],n=order.length;
  for(let r=0;r<n-1;r++){
    const games=[];
    for(let i=0;i<n/2;i++){
      const a=order[i],b=order[n-1-i],swap=(r+i)%2===1;
      games.push(fixture(id+':r'+(r+1)+':m'+(i+1),r+1,swap?b:a,swap?a:b,seed));
    }
    rounds.push(...games);order.splice(1,0,order.pop());
  }
  if(doubleRound)rounds.push(...rounds.slice().map((f,i)=>fixture(id+':return:'+i,f.round+n-1,f.away,f.home,seed)));
  return rounds;
}
export function createSeason({careerId,playerId,playerName,division=1,seasonNo=1,seed=1,doubleRound=false,legsToWin=3,ladderVersion=1,mode=501,setsToWin=1,botVersion}={}){
  if(botVersion!==undefined&&botVersion!==4)throw new RangeError('Invalid career bot version');
  if(![101,170,201,301,501,701,901].includes(mode)||!Number.isInteger(setsToWin)||setsToWin<1||setsToWin>7)throw new RangeError('Invalid career options');
  if(!validId(careerId)||!validId(playerId)||playerId.startsWith('career-bot-')||typeof playerName!=='string'||!playerName.trim()||playerName.length>80||!validSeed(seed)||!Number.isInteger(division)||division<1||![1,2].includes(ladderVersion)||division>(ladderVersion===2?9:5)||!Number.isInteger(seasonNo)||seasonNo<1||!Number.isInteger(legsToWin)||legsToWin<1||legsToWin>5||typeof doubleRound!=='boolean')throw new RangeError('Invalid career options');
  const id=careerId+':season:'+seasonNo,players=roster({id:playerId,name:playerName},division,seed,seasonNo,careerId,ladderVersion);
  return {schemaVersion:1,type:'league',id,careerId,playerId,division,seasonNo,seed,doubleRound,legsToWin,players,fixtures:roundRobin(id,players,seed,doubleRound),...(ladderVersion===2?{ladderVersion}: {}),...(mode!==501?{mode}:{}),...(setsToWin!==1?{setsToWin}:{}),...(botVersion?{botVersion}:{})};
}
export function standings(season){
  if(season.type!=='league')throw new TypeError('Expected league');
  const table=new Map(season.players.map(p=>[p.id,{...p,played:0,wins:0,losses:0,points:0,legsFor:0,legsAgainst:0}]));
  for(const f of season.fixtures){if(!f.result)continue;const a=table.get(f.home),b=table.get(f.away),r=f.result;for(const [x,y,z] of [[a,r.homeLegs,r.awayLegs],[b,r.awayLegs,r.homeLegs]]){x.played++;x.legsFor+=y;x.legsAgainst+=z;if(y>z){x.wins++;x.points+=2;}else x.losses++;}}
  return [...table.values()].map(x=>({...x,legDiff:x.legsFor-x.legsAgainst})).sort((a,b)=>b.points-a.points||b.legDiff-a.legDiff||b.legsFor-a.legsFor||a.id.localeCompare(b.id)).map((r,i)=>({...r,rank:i+1}));
}
export function currentRound(competition){
  return competition.fixtures.find(f=>!f.result)?.round??null;
}
export function nextHumanFixture(competition){
  const round=currentRound(competition);
  return competition.fixtures.find(f=>!f.result&&f.round===round&&(f.home===competition.playerId||f.away===competition.playerId))??null;
}
function findFixture(c,id){
  const f=c.fixtures.find(x=>x.id===id);
  if(!f)throw new RangeError('Unknown fixture');return f;
}
export function fixtureOptions(c,id){
  const f=findFixture(c,id);
  if(f.result)throw new Error('Fixture already completed');
  if(f.round!==currentRound(c))throw new Error('Finish current round first');
  const ps=[f.home,f.away].map(id=>c.players.find(p=>p.id===id));
  if(ps.some(p=>!p))throw new Error('Missing fixture player');
  // Ab Version 4 hat jeder Ligagegner einen festen Spielstil. Ältere Wettbewerbe bleiben bei ihrem Computergegner.
  const neu=c.botVersion===4,stil=p=>neu&&p.bot!=null?{type:STILE[hash(0,p.id)%STILE.length]}:{};
  return {...(neu&&ps.some(p=>p.bot!=null)?{botVersion:4}:{}),mode:c.mode??501,start:'straight',end:'double',players:ps.map(p=>({name:p.name,bot:p.bot,...stil(p)})),legs:{type:'firstTo',n:c.legsToWin},sets:{type:'firstTo',n:c.setsToWin??1},starter:{policy:'alternate',first:0},seed:f.seed};
}
export function createFixtureMatch(c,id,engine){
  return engine.createMatch(fixtureOptions(c,id));
}
function validatedRecord(c,f,r,endedAt){
  requireDate(endedAt);
  const opts=fixtureOptions(c,f.id);
  if(!r?.finished||r.winner!==0&&r.winner!==1||r.config?.mode!==(c.mode??501)||r.config.start!=='straight'||r.config.end!=='double'||r.config.legs?.type!=='firstTo'||r.config.legs.n!==c.legsToWin||r.config.sets?.type!=='firstTo'||r.config.sets.n!==(c.setsToWin??1)||r.config.starter?.policy!=='alternate'||r.config.starter.first!==0||r.players?.length!==2||r.players.some((p,i)=>p.name!==opts.players[i].name||p.bot!==opts.players[i].bot||opts.players[i].type!==undefined&&p.type!==opts.players[i].type)||r.config.botVersion!==opts.botVersion)throw new Error('Wrong or unfinished match');
  const stats=adaptEngineMatch(r,{matchId:f.id,date:endedAt,playerIds:[f.home,f.away]});
  const legScores=[0,0];for(const leg of r.legResults)legScores[leg.winner]++;
  const multiSet=(c.setsToWin??1)>1,scores=multiSet?r.players.map(p=>p.setsWon):legScores,need=multiSet?c.setsToWin:c.legsToWin;
  if(scores[r.winner]!==need||scores[1-r.winner]>=need||(!multiSet&&r.players.some((p,i)=>p.legsWon!==scores[i]))||stats.legs.length!==legScores[0]+legScores[1])throw new Error('Invalid match result');
  return {homeLegs:scores[0],awayLegs:scores[1],winnerId:r.winner===0?f.home:f.away,endedAt,record:structuredClone(r),matchId:f.id};
}
export function commitFixtureResult(c,id,record,endedAt){
  const old=findFixture(c,id);
  if(old.result){if(old.result.endedAt===endedAt&&JSON.stringify(old.result.record)===JSON.stringify(record))return c;throw new Error('Fixture already has a different result');}
  const result=validatedRecord(c,old,record,endedAt);
  const next={...c,fixtures:c.fixtures.map(f=>f.id===id?{...f,result}:f)};
  return c.type==='cup'?advanceCup(next):next;
}
export function simulateBotFixture(c,id,engine,{endedAt,maxDarts=10000}={}){
  const f=findFixture(c,id);
  const opts=fixtureOptions(c,id);
  if(opts.players.some(p=>p.bot==null))throw new Error('Human fixture cannot be simulated');
  requireDate(endedAt);
  const m=engine.createMatch({...opts,keepHistory:false});
  if(!engine.playBotMatch(m,maxDarts))return {competition:c,finished:false,reason:'dart-limit'};
  return {competition:commitFixtureResult(c,f.id,engine.toRecord(m),endedAt),finished:true};
}
export function simulateRoundBots(c,engine,options){
  const round=currentRound(c);let next=c;const completed=[],unfinished=[];
  if(round===null)return {competition:c,completed,unfinished};
  for(const f of c.fixtures.filter(f=>f.round===round&&!f.result&&f.home!==c.playerId&&f.away!==c.playerId)){
    const r=simulateBotFixture(next,f.id,engine,options);next=r.competition;(r.finished?completed:unfinished).push(f.id);
  }
  return {competition:next,completed,unfinished};
}
export function seasonSummary(season){
  const table=standings(season),human=table.find(x=>x.id===season.playerId),complete=season.fixtures.every(f=>f.result);
  const movement=!complete?'pending':human.rank<=2&&season.division<divisionNames(season).length?'promoted':human.rank>=7&&season.division>1?'relegated':'stay';
  return {seasonNo:season.seasonNo,division:season.division,complete,rank:human.rank,movement,nextDivision:season.division+(movement==='promoted'?1:movement==='relegated'?-1:0),table};
}
export function nextSeason(season,{botVersion=season.botVersion}={}){
  const summary=seasonSummary(season);if(!summary.complete)throw new Error('Season not finished');
  const p=season.players.find(x=>x.id===season.playerId);
  return createSeason({careerId:season.careerId,playerId:p.id,playerName:p.name,division:summary.nextDivision,seasonNo:season.seasonNo+1,seed:hash(season.seed,'next'),doubleRound:season.doubleRound,legsToWin:season.legsToWin,ladderVersion:season.ladderVersion??1,mode:season.mode??501,setsToWin:season.setsToWin??1,botVersion});
}
export function createCup({season,cupId='cup',legsToWin=3}={}){
  if(!validId(cupId)||!Number.isInteger(legsToWin)||legsToWin<1||legsToWin>5||season?.players?.length!==8)throw new RangeError('Invalid cup');
  const id=season.id+':'+cupId,seed=hash(season.seed,id),players=structuredClone(season.players).sort((a,b)=>hash(seed,a.id)-hash(seed,b.id)||a.id.localeCompare(b.id));
  const fixtures=Array.from({length:4},(_,i)=>fixture(id+':r1:m'+(i+1),1,players[i*2].id,players[i*2+1].id,seed));
  return {schemaVersion:1,type:'cup',id,seed,playerId:season.playerId,legsToWin,players,fixtures,champion:null,...(season.mode&&season.mode!==501?{mode:season.mode}:{}),...(season.setsToWin>1?{setsToWin:season.setsToWin}:{}),...(season.botVersion?{botVersion:season.botVersion}:{})};
}
function advanceCup(c){
  const r=Math.max(...c.fixtures.map(f=>f.round)),round=c.fixtures.filter(f=>f.round===r);
  if(round.some(f=>!f.result))return c;
  const winners=round.map(f=>f.result.winnerId);
  if(winners.length===1)return {...c,champion:winners[0]};
  return {...c,fixtures:[...c.fixtures,...Array.from({length:winners.length/2},(_,i)=>fixture(c.id+':r'+(r+1)+':m'+(i+1),r+1,winners[2*i],winners[2*i+1],c.seed))]};
}
export function careerRecords(competitions){
  const seen=new Set(),records=[];
  for(const c of competitions)for(const f of c.fixtures){if(!f.result)continue;if(seen.has(f.id))throw new Error('Duplicate career fixture');seen.add(f.id);records.push(adaptEngineMatch(f.result.record,{matchId:f.id,date:f.result.endedAt,playerIds:[f.home,f.away]}));}
  return records;
}
