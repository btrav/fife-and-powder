// Fife & Powder: bot checks for Quick Play (Quick Battle fairness, Historic Battles medals, Skirmish places).
// usage:
//   node tools/quick-bot.js battle [n=500] [size=all|small|medium|large] [diff=even|outnumbered|favoured]
//   node tools/quick-bot.js historic [n=400] [id]
//   node tools/quick-bot.js skirmish [n=300] [camp:place,...]       e.g. boston:3,saratoga:5 (place 1-6); default a sample
// The same two players as tools/bot.js: "person" (lines by the seals, Suggest half the time, reserve at 3 s to the lane
// that needs it) and "smart" (tries every line in short simulations and keeps the best).
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const SRC = process.env.SRC || require('path').join(__dirname, '..', 'game', 'src');
const L = require(SRC + '/logic.js');
const D = require(SRC + '/data.js');
// tuning: SCALE='{"trenton":1.3}' multiplies that scenario's enemy counts (each piece rounded, at least 1)
if (process.env.SCALE) { const SC=JSON.parse(process.env.SCALE); D.historic.forEach(h=>{ const f=SC[h.id]; if(!f) return; const sc=p=>({type:p.type,n:Math.max(1,Math.round(p.n*f))});
  h.enemy=h.enemy.map(c=>!c?null:c.parts?{parts:c.parts.map(sc)}:sc(c)); if(h.enemyReserve) h.enemyReserve=sc(h.enemyReserve); }); }
const W = { inf: 1, cav: 1.5, art: 2.2 }, TYPES = ['inf', 'cav', 'art'];
function mul(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function geomOf(st, idx){ const top=st.enemyReserve?28:0, deep=L.stageDeep(st,idx); const yE=74+96+top+(deep?14:0), yP=yE+(deep?186:240), resTop=yP+(deep?110:70);
  return { laneX:[71,180,289], laneW:92, yE, yP, resX:180, resY:resTop+22, resW:136 }; }
const PERM3=[['inf','cav','art'],['inf','art','cav'],['cav','inf','art'],['cav','art','inf'],['art','inf','cav'],['art','cav','inf']];
function lineups4(){ const out=[]; for (const r of TYPES){ const two=TYPES.filter(t=>t!==r); const slots=[[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]]; for(const [a,b] of slots){ const L4=[null,null,null,r]; L4[a]=two[0]; L4[b]=two[1]; out.push(L4);} } return out; }
const LINE4 = lineups4().concat(PERM3.map(p=>p.concat([null])));
function parts(c){ return c ? L.colParts(c) : []; }
let REARLANE=-1;
function pol(name){ return name==='open0'?{lane:'open',at:0}: name==='need4'?{lane:'need',at:4}: name==='rear05'?{lane:REARLANE,at:0.5}: name==='need3'?{lane:'need',at:3}:{lane:'auto'}; }
function rearLane(st){ let b=-1,bw=0; st.enemy.forEach((c,i)=>{ const p=parts(c); if(p[1]){ const w=p[1].n*W[p[1].type]; if(w>bw){bw=w;b=i;} } }); return b; }
function slotsOf(P, army, res){ const s=[null,null,null,null,null,null,null]; for(let i=0;i<3;i++) if(P[i]&&army[P[i]]>0) s[i]={type:P[i],n:army[P[i]]}; if(res&&P[3]&&army[P[3]]>0) s[3]={type:P[3],n:army[P[3]]}; return s; }
function sideOf(s){ const S={cols:[null,null,null],reserve:s[3]?{type:s[3].type,n:s[3].n}:null}; for(let l=0;l<3;l++){ const f=s[l]||s[4+l], r=s[l]?s[4+l]:null; if(f&&r) S.cols[l]={parts:[f,r]}; else if(f) S.cols[l]=f; } return S; }
function key(s){ return s.map(p=>p?p.type[0]+p.n:'-').join(' '); }
function variants(s, res){
  const out=[];
  for(let i=0;i<7;i++){ const P=s[i]; if(!P) continue;
    for(let l=0;l<3;l++){ const r=4+l; if(s[r]||!s[l]||l===i) continue; const t=s.slice(); t[r]=P; t[i]=null; if(i<3&&t[4+i]){ t[i]=t[4+i]; t[4+i]=null; } out.push(t); }
    if(P.n>=2 && s.filter(q=>q&&q.type===P.type).length===1){ const hi=Math.ceil(P.n/2), lo=P.n-hi;
      for(let j=0;j<7;j++){ if(j===i||s[j]) continue; if(j===3&&!res) continue; if(j>=4&&!s[j-4]&&j-4!==i) continue; const t=s.slice(); t[i]={type:P.type,n:hi}; t[j]={type:P.type,n:lo}; out.push(t); } }
  }
  return out;
}
function enemyOf(st){ return { cols: st.enemy, reserve: st.enemyReserve || null }; }
function score(r){ return (r.winner===0?1:0)+L.armyTotal(r.army)/200; }
function evalLine(s, st, idx, seed, res, pn, k, M){ let sc=0; for(let i=0;i<k;i++){ const r=L.simulateSides(sideOf(s), enemyOf(st), mul(seed+i*7919), geomOf(st,idx), Object.assign({reserve:res,mods:M.mods,emods:M.emods},pol(pn))); sc+=score(r);} return sc/k; }
function bestLine(army, st, idx, seed, res, M){
  REARLANE = rearLane(st);
  const pols = res ? (REARLANE>=0 ? ['open0','need4','rear05'] : ['open0','need4']) : ['none'];
  let cands=[], n=0;
  for (const P of (res ? LINE4 : PERM3)) for (const pn of pols) { const s=slotsOf(P,army,res); cands.push({s,pn,sc:evalLine(s,st,idx,seed+(n++)*31,res,pn,1,M)}); }
  cands.sort((a,b)=>b.sc-a.sc);
  if (L.stageDeep(st,idx)) {
    const seen=new Set(cands.map(c=>key(c.s)+c.pn)), more=[];
    for (const c of cands.slice(0,3)) for (const v of variants(c.s,res)) { const kk=key(v)+c.pn; if(seen.has(kk)) continue; seen.add(kk); more.push({s:v,pn:c.pn,sc:evalLine(v,st,idx,seed+(n++)*31,res,c.pn,1,M)}); }
    cands=cands.concat(more); cands.sort((a,b)=>b.sc-a.sc);
  }
  const top=cands.slice(0,5);
  for (const c of top) c.sc=(c.sc+2*evalLine(c.s,st,idx,seed*13+top.indexOf(c)*101,res,c.pn,2,M))/3;
  top.sort((a,b)=>b.sc-a.sc);
  return top[0];
}
// one battle at stage `st` (index idx for geometry/deep) with this army; returns { won, standing, enemyLeft }
function fight(cfg, army, st, idx, rng, seed, M, mil){
  const res=!!st.reserve, fa = mil ? L.addUnits(army,'inf',mil) : army;
  let slots, pn='auto';
  if (cfg==='person') { const deep=L.stageDeep(st,idx); slots=L.markerLine(fa, st.enemy, {res, deep:false, maxSplits:0});
    if (deep && rng()<0.5) slots=L.suggestLine(slots, st.enemy, res, null, st.enemyReserve).slots;
    slots=slots.map(p=>p?{type:p.type,n:p.n}:null); pn = res ? 'need3' : 'auto'; }
  else { const b=bestLine(fa, st, idx, seed, res, M); slots=b.s; pn=b.pn; }
  REARLANE = rearLane(st);
  const r=L.simulateSides(sideOf(slots), enemyOf(st), rng, geomOf(st,idx), Object.assign({reserve:res, keep:true, mods:M.mods, emods:M.emods, militia:mil||0}, pol(pn)));
  const rep=L.battleReport(r.b, D.stragglers);
  return { won: r.winner===0, standing: rep.now, start: rep.start, enemyStart: rep.enemyStart, enemyLeft: rep.enemyLeft };
}
const stageOfQB = q => ({ id:'quick', name:'Quick Battle', gatePairs:0, reserve:true, deep:true, enemy:q.enemy.cols, enemyReserve:q.enemy.reserve||undefined });

// ---- jobs (each worker gets a slice of the job list) ----
function jobsFor(mode){
  const N=+(process.argv[3]|| (mode==='battle'?500:mode==='historic'?400:300)), jobs=[];
  if (mode==='battle') {
    const sizes = (process.argv[4]&&process.argv[4]!=='all') ? [process.argv[4]] : ['small','medium','large'], diff=process.argv[5]||'even';
    for (const s of sizes) for (let i=1;i<=N;i++) jobs.push({mode, size:s, diff, i});
  } else if (mode==='historic') {
    const ids = process.argv[4] ? [process.argv[4]] : D.historic.map(h=>h.id);
    for (const id of ids) for (let i=1;i<=N;i++) jobs.push({mode, id, i});
  } else {
    const list = (process.argv[4] || 'williamsburg:4,boston:2,boston:5,trenton:3,saratoga:4,saratoga:6,stonypoint:3,marion:4,cowpens:5,yorktown:2,yorktown:6').split(',');
    for (const p of list) for (let i=1;i<=N;i++) jobs.push({mode, place:p, i});
  }
  return jobs;
}
function runJob(j){
  if (j.mode==='battle') {
    // one generated battle: its pair, then the person-like bot 8 times on it (its win chance) and the smart bot once
    const q=L.quickBattle(mul(j.i*977+(j.size==='small'?1:j.size==='large'?3:2)), {size:j.size, diff:j.diff});
    const st=stageOfQB(q), M={mods:null,emods:null}; let pw=0;
    for (let k=0;k<8;k++){ const rng=mul(j.i*31+k*7); if (fight('person', q.army, st, 0, rng, 0, M).won) pw++; }
    const sm= j.i%4===1 ? fight('smart', q.army, st, 0, mul(j.i*53+5), j.i*13, M) : null;
    return { size:j.size, p: pw/8, smart: sm ? (sm.won?1:0) : -1, tries: q.tries, mine:L.armyTotal(q.army), theirs:L.armyTotal({inf:0}) + q.enemy.cols.reduce((a,c)=>a+parts(c).reduce((x,p)=>x+p.n,0),0)+(q.enemy.reserve?q.enemy.reserve.n:0), shape:q.shape };
  }
  if (j.mode==='historic') {
    const h=D.historic.find(x=>x.id===j.id), st={ id:h.id, name:h.id, gatePairs:0, reserve:true, deep:true, enemy:h.enemy, enemyReserve:h.enemyReserve };
    const M={mods:null, emods:L.upgradeMods(D, h.enemyUpgrades||[])};
    const out={id:h.id};
    for (const cfg of ['person','smart']) { if (cfg==='smart' && j.i%(+process.env.SMART_EVERY||4)) continue; const r=fight(cfg, h.army, st, 0, mul(j.i*101+7), j.i*17, M); out[cfg]={won:r.won, medal:L.medalFor(r.won, r.standing, h.medals), standing:r.standing}; }
    return out;
  }
  // skirmish: the place's precomputed army and gates, plain + the campaign's own kind, march, line, fight (person-like)
  const [cid, pl]=j.place.split(':'), idx=(+pl)-1, C=L.findCampaign(D,cid), st=(C.stages||D.stages)[idx], S=D.skirmish[cid][idx];
  const rng=mul(j.i*733+idx), card=id=>D.cards.find(c=>c.id===id);
  let army=Object.assign({inf:0,cav:0,art:0},S.army); const deck=S.deck.slice(); const MIL={n:0};
  const pairs=L.dealTypedPairs(deck, st.gatePairs, id=>card(id).unit, st.gateTypes, rng, id=>card(id).draft?2:1);
  L.noTwoRisks(pairs, deck, card, rng);
  for (let pi=0;pi<pairs.length;pi++){ const p=pairs[pi]; const c0=card(p[0]), c1=card(p[1]); const g=c=>(c.kind?L.gateEV(army,c,pi).gain:c.value)*W[L.gateUnit(c,army)]; let c = rng()<0.2 ? (rng()<0.5?c0:c1) : (g(c0)>=g(c1)?c0:c1);
    if (!c.kind) army=L.addUnits(army,c.unit,c.value); else { const gr=L.gateResult(army,c,c.kind==='risk'?rng():0,pi); army=gr.army; MIL.n+=gr.militia; } }
  const r=fight('person', army, st, idx, rng, 0, {mods:null, emods:L.upgradeMods(D, C.enemyUpgrades||[])}, MIL.n);
  return { place:j.place, won:r.won };
}
if (isMainThread) {
  const mode=process.argv[2]||'battle', jobs=jobsFor(mode), K=2, t0=Date.now();
  // the history agent's forces / medals may be patched in for tuning: HPATCH='{"trenton":{"army":{...}}}'
  Promise.all([0,1].map(w=>new Promise(res=>{ const wk=new Worker(__filename,{argv:process.argv.slice(2),workerData:{jobs:jobs.filter((_,i)=>i%K===w)}}); wk.on('message',res); wk.on('error',e=>{console.error(e);res([]);}); })))
  .then(rs=>{ const all=[].concat(...rs); const pct=(a,b)=>(b?(a/b*100).toFixed(0):'-')+'%';
    if (mode==='battle') {
      for (const s of ['small','medium','large']) { const A=all.filter(r=>r.size===s); if(!A.length) continue; const ps=A.map(r=>r.p).sort((a,b)=>a-b), mean=ps.reduce((a,b)=>a+b,0)/ps.length;
        const q=f=>ps[Math.floor(f*(ps.length-1))]; const SM=A.filter(r=>r.smart>=0), sm=SM.reduce((a,r)=>a+r.smart,0)/Math.max(1,SM.length); const tr=A.reduce((a,r)=>a+r.tries,0)/A.length;
        const hist=[0,0,0,0,0]; ps.forEach(p=>hist[Math.min(4,Math.floor(p*5))]++);
        const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)];};
        const byShape=[0,1,2,3].map(k=>{const B=A.filter(r=>r.shape===k); return B.length? (B.reduce((a,r)=>a+r.p,0)/B.length*100).toFixed(0)+'%':'-';});
        console.log(`${s.padEnd(6)} ${process.argv[5]||'even'} n=${A.length}: person wins ${(mean*100).toFixed(1)}% (per-battle chance p10 ${(q(0.1)*100).toFixed(0)}% p25 ${(q(0.25)*100).toFixed(0)}% median ${(q(0.5)*100).toFixed(0)}% p75 ${(q(0.75)*100).toFixed(0)}% p90 ${(q(0.9)*100).toFixed(0)}%; battles by chance 0-20/20-40/40-60/60-80/80-100%: ${hist.join('/')}) | smart wins ${(sm*100).toFixed(0)}% (n=${SM.length}) | sims per roll ${tr.toFixed(1)} | by shape ${byShape.join(' ')} | median soldiers ours ${med(A.map(r=>r.mine))} theirs ${med(A.map(r=>r.theirs))}`); }
    } else if (mode==='historic') {
      for (const h of D.historic) { const A=all.filter(r=>r.id===h.id); if(!A.length) continue; const P=A.map(r=>r.person), S=A.filter(r=>r.smart).map(r=>r.smart);
        const f=(X,m)=>pct(X.filter(x=>x.medal>=m).length,X.length); const mx=X=>Math.max(...X.map(x=>x.standing));
        const sp=P.map(x=>x.standing).sort((a,b)=>a-b), qq=f2=>sp[Math.floor(f2*(sp.length-1))]; const ss=S.map(x=>x.standing).sort((a,b)=>a-b);
        console.log(`${h.id.padEnd(13)} person standing p60 ${qq(0.6)} p75 ${qq(0.75)} p80 ${qq(0.8)} p85 ${qq(0.85)} p93 ${qq(0.93)} max ${qq(1)} | smart median ${ss[Math.floor(ss.length/2)]} |`);
        console.log(`${h.id.padEnd(13)} person win ${f(P,1)} silver+ ${f(P,2)} gold ${f(P,3)} | smart win ${f(S,1)} silver+ ${f(S,2)} gold ${f(S,3)} (best standing ${mx(S)}; medals silver ${h.medals.silver} gold ${h.medals.gold}; ours ${L.armyTotal(h.army)})`); }
    } else {
      const by={}; all.forEach(r=>{ (by[r.place]=by[r.place]||[]).push(r.won); });
      for (const p in by) console.log(`${p.padEnd(14)} person wins ${pct(by[p].filter(Boolean).length, by[p].length)}`);
    }
    console.log(`(${((Date.now()-t0)/1000).toFixed(0)}s)`);
  });
} else {
  parentPort.postMessage(workerData.jobs.map(runJob));
}
