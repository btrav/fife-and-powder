// Fife & Powder bot checks, "same rules for both sides" build.
// usage: node bot.js [runs=200] [config,...]   configs: smart (splits, stacks, reserve) plain (never splits, never a rear slot) careless
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const SRC = process.env.SRC || require('path').join(__dirname, '..', 'game', 'src');
const L = require(SRC + '/logic.js');
const D = require(SRC + '/data.js');
// campaign and upgrades: node bot.js 200 person boston powder,bayonet   (or CAMP=boston UPG=powder,bayonet; KINDS=trade,risk)
const CAMP = process.argv[4] || process.env.CAMP || 'williamsburg';
const UPG = (process.argv[5] || process.env.UPG || '').split(',').filter(Boolean);
// upgrades "rand4" (or randN): every run draws its own N of the eight (a typical player's set), seeded by the run
const RANDN = UPG.length === 1 && /^rand\d+$/.test(UPG[0]) ? +UPG[0].slice(4) : -1;
// gate kinds open: KINDS=..., else what a player has by then (tier 2: the early three's; Yorktown: all six)
const C0 = L.findCampaign(D, CAMP), ALLK = Object.keys(D.gateKinds);
const KINDS = process.env.KINDS !== undefined ? process.env.KINDS.split(',').filter(Boolean)
  : C0 && C0.tier === 2 ? ['trade', 'risk', 'mult'] : C0 && C0.tier === 3 ? ALLK : [];
L.applyCampaign(D, CAMP, { upgrades: RANDN >= 0 ? [] : UPG, kinds: KINDS });
let MODS = D.mods, EMODS = D.emods;
function upgradesFor(seed){ if (RANDN < 0) return; const r=mul(seed*7+12345), ids=D.upgrades.map(u=>u.id); for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1)); [ids[i],ids[j]]=[ids[j],ids[i]];}
  L.applyCampaign(D, CAMP, { upgrades: ids.slice(0, RANDN), kinds: KINDS }); MODS = D.mods; EMODS = D.emods; }
if (process.env.PATCH) { (new Function('D', process.env.PATCH))(D); }
if (process.env.PACE) L.setDefaultPace(+process.env.PACE);
const STOP = +(process.env.STOP || 6);
function mul(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const card = id => D.cards.find(c=>c.id===id);
// what a gate is worth to the bots: plain gates exactly as before; other kinds by expected gain, less what they cost
function gval(c, army, passed){ if(!c.kind) return c.value; const e=L.gateEV(army,c,passed); return e.gain - (e.cost ? e.cost*W[e.costType]/W[c.unit] : 0); }
function takeGate(army, c, rng, passed, M){ if(!c.kind) return L.addUnits(army, c.unit, c.value); const g=L.gateResult(army, c, c.kind==='risk'?rng():0, passed); if(M) M.n+=g.militia; return g.army; }
const gu = (c, army) => L.gateUnit(c, army);
const unit = id => card(id).unit;
const W = {inf:1,cav:1.5,art:2.2}, TYPES=['inf','cav','art'];
// the game's field geometry per street (game.js setGeom): streets with an enemy reserve move down 28, two-rank streets 186 apart
function geomFor(s){ const st=D.stages[s]; const top=st.enemyReserve?28:0, deep=L.stageDeep(st,s); const yE=74+96+top+(deep?14:0), yP=yE+(deep?186:240), resTop=yP+(deep?110:70);
  return { laneX:[71,180,289], laneW:92, yE, yP, resX:180, resY:resTop+22, resW:136 }; }
function enemyOf(st){ return { cols: st.enemy, reserve: st.enemyReserve || null }; }
const PERM3=[['inf','cav','art'],['inf','art','cav'],['cav','inf','art'],['cav','art','inf'],['art','inf','cav'],['art','cav','inf']];
function lineups4(){ const out=[]; for (const r of TYPES){ const two=TYPES.filter(t=>t!==r); const slots=[[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]]; for(const [a,b] of slots){ const L4=[null,null,null,r]; L4[a]=two[0]; L4[b]=two[1]; out.push(L4);} } return out; }
const LINE4 = lineups4().concat(PERM3.map(p=>p.concat([null])));
function parts(c){ return c ? L.colParts(c) : []; }
function need(st, fog, resHidden){ const n={inf:0,cav:0,art:0}; let hidden=0; st.enemy.forEach((c,i)=>{ if(!c) return; if(fog && !fog[i]){ parts(c).forEach(p=>hidden+=p.n); return; } parts(c).forEach(p=>{ n[L.counterOf(p.type,D.types)] += p.n*W[p.type]; }); });
  const r=st.enemyReserve; if (r) { if (resHidden) hidden+=r.n; else n[L.counterOf(r.type,D.types)] += r.n*W[r.type]*0.7; }
  TYPES.forEach(t=>n[t]+=hidden*1.4/3); return n; }
function fogFor(s){ const st=D.stages[s]; const f=[true,true,true]; if(!st||!st.fog||D.noFog) return f; for(let i=0;i<3;i++) f[i]= i===st.shown || !st.enemy[i]; return f; }
let REARLANE=-1;   // set per street: the lane where the enemy stands two deep (most rear worth)
function pol(name){ return name==='open0'?{lane:'open',at:0}: name==='need4'?{lane:'need',at:4}: name==='rear05'?{lane:REARLANE,at:0.5}: name==='need3'?{lane:'need',at:3}:{lane:'auto'}; }
function rearLane(st){ let b=-1,bw=0; st.enemy.forEach((c,i)=>{ const p=parts(c); if(p[1]){ const w=p[1].n*W[p[1].type]; if(w>bw){bw=w;b=i;} } }); return b; }
// a line = slots[7]: 0-2 front, 3 reserve, 4-6 rear; each {type,n} or null
function slotsOf(P, army, res){ const s=[null,null,null,null,null,null,null]; for(let i=0;i<3;i++) if(P[i]&&army[P[i]]>0) s[i]={type:P[i],n:army[P[i]]}; if(res&&P[3]&&army[P[3]]>0) s[3]={type:P[3],n:army[P[3]]}; return s; }
function sideOf(s){ const S={cols:[null,null,null],reserve:s[3]?{type:s[3].type,n:s[3].n}:null}; for(let l=0;l<3;l++){ const f=s[l]||s[4+l], r=s[l]?s[4+l]:null; if(f&&r) S.cols[l]={parts:[f,r]}; else if(f) S.cols[l]=f; } return S; }
function key(s){ return s.map(p=>p?p.type[0]+p.n:'-').join(' '); }
// one move away: a whole piece moved to a rear slot behind another lane's front; or a piece split, its second half to any empty slot
function variants(s, res){
  const out=[];
  for(let i=0;i<7;i++){ const P=s[i]; if(!P) continue;
    for(let l=0;l<3;l++){ const r=4+l; if(s[r]||!s[l]||l===i) continue; const t=s.slice(); t[r]=P; t[i]=null; if(i<3&&t[4+i]){ t[i]=t[4+i]; t[4+i]=null; } out.push(t); }
    if(P.n>=2 && s.filter(q=>q&&q.type===P.type).length===1){ const hi=Math.ceil(P.n/2), lo=P.n-hi;
      for(let j=0;j<7;j++){ if(j===i||s[j]) continue; if(j===3&&!res) continue; if(j>=4&&!s[j-4]&&j-4!==i) continue; const t=s.slice(); t[i]={type:P.type,n:hi}; t[j]={type:P.type,n:lo}; out.push(t); } }
  }
  return out;
}
function score(r){ return (r.winner===0?1:0)+L.armyTotal(r.army)/200; }
function evalLine(s, st, sidx, seed, res, pn, k){ let sc=0; for(let i=0;i<k;i++){ const r=L.simulateSides(sideOf(s), enemyOf(st), mul(seed+i*7919), geomFor(sidx), Object.assign({reserve:res,mods:MODS,emods:EMODS},pol(pn))); sc+=score(r);} return sc/k; }
function bestLine(army, st, sidx, seed, res, smart){
  REARLANE = rearLane(st);
  const pols = res ? (REARLANE>=0 ? ['open0','need4','rear05'] : ['open0','need4']) : ['none'];
  let cands=[], n=0;
  for (const P of (res ? LINE4 : PERM3)) for (const pn of pols) { const s=slotsOf(P,army,res); cands.push({s,pn,sc:evalLine(s,st,sidx,seed+(n++)*31,res,pn,1)}); }
  cands.sort((a,b)=>b.sc-a.sc);
  if (smart && L.stageDeep(st,sidx)) {
    const seen=new Set(cands.map(c=>key(c.s)+c.pn)), more=[];
    for (const c of cands.slice(0,3)) for (const v of variants(c.s,res)) { const kk=key(v)+c.pn; if(seen.has(kk)) continue; seen.add(kk); more.push({s:v,pn:c.pn,sc:evalLine(v,st,sidx,seed+(n++)*31,res,c.pn,1)}); }
    cands=cands.concat(more); cands.sort((a,b)=>b.sc-a.sc);
  }
  const top=cands.slice(0,5);
  for (const c of top) c.sc=(c.sc+2*evalLine(c.s,st,sidx,seed*13+top.indexOf(c)*101,res,c.pn,2))/3;
  top.sort((a,b)=>b.sc-a.sc);
  return top[0];
}
function play(cfg, seed){
  upgradesFor(seed);
  const rng=mul(seed); let army=Object.assign({inf:0,cav:0,art:0},D.startArmy); const deck=D.starterDeck.slice();
  let just=null, fog=[true,true,true], resHidden=false; const out={stage:7, log:[], reason:'', used:[]};
  const smart = cfg==='smart', careless = cfg==='careless', person = cfg==='person';
  out.sizes=[]; out.chk=[];
  for(let s=0;s<STOP;s++){
    const st=D.stages[s], res=!!st.reserve; if(!st.fog){ fog=[true,true,true]; resHidden=false; }
    (out.arrive=out.arrive||[]).push(L.armyTotal(army));
    if (process.env.DUMP) { (out.arr=out.arr||[]).push(Object.assign({},army)); (out.decks=out.decks||[]).push(deck.slice()); }   // Skirmish data (tools/skirmish-data.sh)
    const nd=need(st, fog, resHidden);
    const pairs=L.dealTypedPairs(deck, st.gatePairs, unit, st.gateTypes, rng, id=>card(id).draft?D.draftWeight:1);
    if (just) L.ensureCard(pairs, just, D.draftGuarantee, unit, rng);
    L.noTwoRisks(pairs, deck, card, rng);
    const MIL={n:0};
    for(let pi=0;pi<pairs.length;pi++){ const p=pairs[pi];
      let pick;
      if(person){ if(rng()<0.2) pick=p[rng()<0.5?0:1]; else { const nv=need(st, fog, true), hid=st.enemy.some((c,i)=>c&&!fog[i]); const pv=id=>{const c=card(id); const v=nv[gu(c,army)]-(hid?0:0); return v + gval(c,army,pi);}; pick=pv(p[0])>=pv(p[1])?p[0]:p[1]; } }
      else if(!careless){ const sc=id=>{const c=card(id), u=gu(c,army); const have=army[u]*W[u]; return gval(c,army,pi)*W[u]*(nd[u]>have?2:1)+(nd[u]>0?0.5:0);}; pick=sc(p[0])>=sc(p[1])?p[0]:p[1]; }
      else pick=p[rng()<0.5?0:1];
      army=takeGate(army, card(pick), rng, pi, MIL);
    }
    // militia: in the Infantry block for this battle only
    const fight = MIL.n ? L.addUnits(army, 'inf', MIL.n) : army;
    let slots, pn='auto';
    out.sizes.push(L.armyTotal(fight));
    if(person){ const deep=L.stageDeep(st,s); slots=L.markerLine(fight, st.enemy, {res, deep:false, maxSplits:0});
      if(deep && rng()<0.5){ const sg=L.suggestLine(slots, st.enemy, res, null, st.enemyReserve); if(sg.ops.length) out.changed=(out.changed||0)+1; slots=sg.slots; out.lastSug=sg.ops.length>0; } else out.lastSug=false;
      slots=slots.map(p=>p?{type:p.type,n:p.n}:null); pn = res ? 'need3' : 'auto'; }
    else if(!careless){ const b=bestLine(fight, st, s, seed*31+s*1009, res, smart); slots=b.s; pn=b.pn; }
    else slots = slotsOf(s===0 ? ['cav','art','inf'] : res ? ['inf','cav',null,'art'] : ['inf','cav','art'], fight, res);
    if (L.stageDeep(st,s)) out.used.push({ split: TYPES.some(t=>slots.filter(q=>q&&q.type===t).length>1), stack: slots.slice(4).some(q=>q) });
    const before=Object.assign({},army);
    REARLANE = rearLane(st);
    const r=L.simulateSides(sideOf(slots), enemyOf(st), rng, geomFor(s), Object.assign({reserve:res, keep:true, mods:MODS, emods:EMODS, militia:MIL.n}, pol(pn)));
    const rep=L.battleReport(r.b, D.stragglers);
    // check: the report's losses equal the simulation's counted deaths (per type), and its start the army placed
    out.chk.push(rep.rows.every(x=>x.lost+(x.type==='inf'?rep.mil.lost:0)===rep.deaths[x.type] || r.t>40) && rep.rows.every(x=>x.start===(before[x.type]||0)) && rep.mil.start===MIL.n ? 0 : 1);
    out.milS=(out.milS||0)+rep.mil.start;
    r.b=null;
    if (L.stageDeep(st,s)) { out.used[out.used.length-1].pol=pn; out.used[out.used.length-1].sug=!!(person&&out.lastSug); out.used[out.used.length-1].won=r.winner===0; out.used[out.used.length-1].s=s; }
    out.log.push(`S${s+1} ${before.inf}/${before.cav}/${before.art} [${key(slots)}]${res?':'+pn:''} ->${r.winner===0?'W':'L'} ${r.army.inf}/${r.army.cav}/${r.army.art} ${r.t.toFixed(1)}s "${r.reason}"`);
    if(r.winner!==0){ out.stage=s+1; out.reason=r.reason; return out; }
    army=L.armyAfter(rep);   // stragglers return (half the men lost, per type)
    if(rng()<0.5) army=L.addUnits(army,'inf',D.quizBonus);
    if(s<D.stages.length-1){
      fog=fogFor(s+1); resHidden=!!(D.stages[s+1].fog && D.stages[s+1].enemyReserve && !D.noFog);
      const few=L.fewestType(army);
      const offer=TYPES.map(t=>{const pool=D.draftPool.map(card).filter(c=>c.unit===t || (c.unit==='any' && t===few)); return pool[Math.floor(rng()*pool.length)].id;});
      let pick=offer[Math.floor(rng()*3)];
      // a draft card's worth: a muster gate is valued as if taken mid-street (3 gates passed)
      const dv=id=>{const c=card(id), u=gu(c,army); return n2[u]*gval(c,army,3)*W[u]/(1+army[u]*W[u]/20);};
      var n2; if(!careless){ n2=need(D.stages[s+1], fog, resHidden); pick=offer.slice().sort((a,b)=>dv(b)-dv(a))[0]; }
      deck.push(pick); just=pick;
    }
  }
  return out;
}
if (isMainThread) {
  const N=+(process.argv[2]||200); const cfgs=(process.argv[3]||'smart,plain,careless').split(',');
  (async()=>{
    for (const cfg of cfgs) {
      const t0=Date.now(); const K=2; const ps=[];
      for(let w=0;w<K;w++) ps.push(new Promise(res=>{ const wk=new Worker(__filename,{argv:process.argv.slice(2),workerData:{cfg,from:1+w,step:K,N}}); wk.on('message',res); }));
      const all=[].concat(...await Promise.all(ps));
      const died=[0,0,0,0,0,0,0,0]; all.forEach(r=>died[r.stage]++);
      let reach=N; const clear=[];
      for(let s=1;s<=STOP;s++){ clear.push(reach? ((reach-died[s])/reach*100).toFixed(0)+'%':'-'); reach-=died[s]; }
      const losses=all.filter(r=>r.stage<7), resL=losses.filter(r=>/^Their reserve/.test(r.reason)).length;
      const med=a=>{a=a.slice().sort((x,y)=>x-y); return a.length? a[Math.floor(a.length/2)]:'-';};
      const sizes=[1,2,3,4,5,6].map(k=>med(all.filter(r=>r.sizes.length>=k).map(r=>r.sizes[k-1])));
      const arr=[1,2,3,4,5,6].map(k=>med(all.filter(r=>r.arrive.length>=k).map(r=>r.arrive[k-1])));
      console.log('   median army arriving (before the gates) S1-6', arr.join(' '));
      const bad=all.reduce((n,r)=>n+r.chk.reduce((a,b)=>a+b,0),0);
      const u=[].concat(...all.map(r=>r.used)), sp=u.filter(x=>x.split).length, sk=u.filter(x=>x.stack).length, rr=u.filter(x=>x.pol==='rear05').length;
      console.log(`${cfg.padEnd(9)} died@1-6: ${died.slice(1,7).join(' ')} won ${died[7]} (${(died[7]/N*100).toFixed(0)}%) | clear ${clear.join(' ')} | reach S4 ${((N-died[1]-died[2]-died[3])/N*100).toFixed(0)}% | losses naming their reserve ${losses.length?(resL/losses.length*100).toFixed(0):0}% | S5-6 lines: split ${u.length?(sp/u.length*100).toFixed(0):0}% rear ${u.length?(sk/u.length*100).toFixed(0):0}% reserve-to-stack ${u.length?(rr/u.length*100).toFixed(0):0}% | median army at S1-6 ${sizes.join(' ')} | report mismatches ${bad} | ${((Date.now()-t0)/1000).toFixed(0)}s`);
      if (cfg==='person') for (const ss of [4,5]) { const a=u.filter(x=>x.s===ss&&x.sug), b=u.filter(x=>x.s===ss&&!x.sug); console.log(`   S${ss+1} with Suggest ${a.length?(a.filter(x=>x.won).length/a.length*100).toFixed(0):'-'}% (${a.length}) without ${b.length?(b.filter(x=>x.won).length/b.length*100).toFixed(0):'-'}% (${b.length})`); }
      if (process.env.REASONS) { const by={}; losses.forEach(r=>{const k='S'+r.stage+' '+r.reason; by[k]=(by[k]||0)+1;}); Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,+process.env.REASONS).forEach(e=>console.log('   ',e[1],e[0])); }
      if (process.env.DUMP && cfg==='person') {
        // per place: the median army arriving (per type) and the deck (starter gates plus the most common drafted gate at each draft)
        const places=[];
        for (let k=0;k<6;k++){ const R=all.filter(r=>r.arr&&r.arr.length>k); if(!R.length) break; const a={}; ['inf','cav','art'].forEach(t=>a[t]=med(R.map(r=>r.arr[k][t])));
          const deck=R[0].decks[0].slice(); for (let d=1; d<=k; d++){ const cnt={}; R.forEach(r=>{ const id=r.decks[d][r.decks[d].length-1]; cnt[id]=(cnt[id]||0)+1; }); deck.push(Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0]); }
          places.push({army:a, deck, n:R.length}); }
        require('fs').writeFileSync(process.env.DUMP, JSON.stringify(places));
      }
      if (process.env.EX) all.slice(0,+process.env.EX).forEach(r=>console.log('   ', r.log.join(' | ')));
    }
  })();
} else {
  const {cfg,from,step,N}=workerData; const res=[];
  for(let i=from;i<=N;i+=step) res.push(play(cfg,i));
  parentPort.postMessage(res);
}
