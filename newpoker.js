/* 태율랜드 · 텍사스 홀덤 (AI 4명) */
(()=>{
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let A=null;const api=()=>A||(A=window.TL_API);
const K=()=>window.CARDKIT;
const fmt=n=>Math.round(n).toLocaleString('en-US');
const short=n=>K().short(n);
const RN=v=>v===14?'A':v===13?'K':v===12?'Q':v===11?'J':String(v);
const RS=v=>v===14?'A':v>10?['J','Q','K'][v-11]:String(v);
const cR=c=>c%13+2,cS=c=>(c/13)|0;
const cImg=c=>c===52?JOKER:K().cardSVG(RS(cR(c)),'scdh'[cS(c)]);

/* ================= 족보 판정 ================= */
const NAMES=['하이카드','원페어','투페어','트리플','스트레이트','플러시','풀하우스','포카드','스트레이트 플러시','로열 플러시'];
function sHigh(m){if(m&(1<<14))m|=2;for(let h=14;h>=5;h--){const n=31<<(h-4);if((m&n)===n)return h}return 0}
function ev7(cs){
 const rc=new Array(15).fill(0),sc=[0,0,0,0],sm=[0,0,0,0];let rm=0;
 for(const c of cs){const r=cR(c),s=cS(c);rc[r]++;sc[s]++;sm[s]|=1<<r;rm|=1<<r}
 let fs=-1;for(let s=0;s<4;s++)if(sc[s]>=5)fs=s;
 let k;
 if(fs>=0){const h=sHigh(sm[fs]);if(h)k=[h===14?9:8,h]}
 if(!k){const q=[],t=[],p=[],one=[];for(let r=14;r>=2;r--){if(rc[r]===4)q.push(r);else if(rc[r]===3)t.push(r);else if(rc[r]===2)p.push(r);if(rc[r])one.push(r)}
  const ks=(ex,n)=>one.filter(r=>!ex.includes(r)).slice(0,n);
  if(q.length)k=[7,q[0],...ks([q[0]],1)];
  else if(t.length&&(t.length>1||p.length))k=[6,t[0],Math.max(t[1]||0,p[0]||0)];
  else if(fs>=0){const f=[];for(let r=14;r>=2&&f.length<5;r--)if(sm[fs]&(1<<r))f.push(r);k=[5,...f]}
  else{const h=sHigh(rm);if(h)k=[4,h];
   else if(t.length)k=[3,t[0],...ks([t[0]],2)];
   else if(p.length>1)k=[2,p[0],p[1],...ks([p[0],p[1]],1)];
   else if(p.length)k=[1,p[0],...ks([p[0]],3)];
   else k=[0,...one.slice(0,5)]}}
 let sc2=k[0]===9?8:k[0];for(let i=1;i<6;i++)sc2=sc2*15+(k[i]||0);
 return {sc:sc2,cat:k[0],k,fs};
}
/* 조커: 가장 높은 족보로 자동 변신 · 포카드+조커 = 파이브 카드 (스트레이트 플러시보다 위) */
function evJ(cs){if(!cs.includes(52))return ev7(cs);const rest=cs.filter(c=>c!==52);const rc={};rest.forEach(c=>{const r=cR(c);rc[r]=(rc[r]||0)+1});
 let five=0;for(const r in rc)if(rc[r]>=4&&+r>five)five=+r;if(five)return {sc:9*Math.pow(15,6)+five,cat:10,k:[10,five],jc:-1};
 let best=null;for(let c=0;c<52;c++){if(rest.includes(c))continue;const e=ev7(rest.concat(c));if(!best||e.sc>best.sc){best=e;best.jc=c}}return best}
function usedJ(cs,e){try{if(e.cat===10)return cs.filter(c=>c===52||cR(c)===e.k[1]);if(!cs.includes(52))return used(cs,e);const rest=cs.filter(c=>c!==52).concat(e.jc);return used(rest,e).map(c=>c===e.jc?52:c)}catch(x){return []}}
function used(cs,e){const k=e.k,cat=e.cat,out=[];const take=(r,n,suit=-1)=>{for(const c of cs){if(out.length>=5||!n)break;if(out.includes(c))continue;if(cR(c)===r&&(suit<0||cS(c)===suit)){out.push(c);n--}}};
 const seq=h=>{const a=[];for(let i=0;i<5;i++){const r=h-i;a.push(r===1?14:r)}return a};
 if(cat>=8)seq(k[1]).forEach(r=>take(r,1,e.fs));
 else if(cat===7){take(k[1],4);take(k[2],1)}
 else if(cat===6){take(k[1],3);take(k[2],2)}
 else if(cat===5)k.slice(1).forEach(r=>take(r,1,e.fs));
 else if(cat===4)seq(k[1]).forEach(r=>take(r,1));
 else if(cat===3){take(k[1],3);take(k[2],1);take(k[3],1)}
 else if(cat===2){take(k[1],2);take(k[2],2);take(k[3],1)}
 else if(cat===1){take(k[1],2);k.slice(2).forEach(r=>take(r,1))}
 else k.slice(1).forEach(r=>take(r,1));
 return out}
function hname(e){if(e.cat===10)return `${RN(e.k[1])} 파이브 카드`;const k=e.k;switch(e.cat){
 case 0:return `${RN(k[1])} 하이카드`;case 1:return `${RN(k[1])} 원페어`;case 2:return `${RN(k[1])}·${RN(k[2])} 투페어`;
 case 3:return `${RN(k[1])} 트리플`;case 4:return `${RN(k[1])} 하이 스트레이트`;case 5:return `${RN(k[1])} 하이 플러시`;
 case 6:return `풀하우스 (${RN(k[1])}·${RN(k[2])})`;case 7:return `${RN(k[1])} 포카드`;case 8:return `${RN(k[1])} 스트레이트 플러시`;default:return '로열 플러시'}}
function preName(h){const [a,b]=h.map(cR).sort((x,y)=>y-x);const s=cS(h[0])===cS(h[1]);
 if(a===b)return `포켓 페어 (${RN(a)}${RN(a)})`;return `${RN(a)}${RN(b)} ${s?'수딧':'오프수트'}`}
function chen(h){const [a,b]=h.map(cR).sort((x,y)=>y-x);const base=v=>v===14?10:v===13?8:v===12?7:v===11?6:v/2;let p=base(a);
 if(a===b)p=Math.max(5,p*2);if(cS(h[0])===cS(h[1]))p+=2;const g=a-b-1;if(a!==b){p-=g<=0?0:g===1?1:g===2?2:g===3?4:5;if(g<=1&&a<12)p+=1}return Math.ceil(p)}
const tier=h=>{const c=chen(h);return c>=11?['프리미엄','t4']:c>=8?['좋은 패','t3']:c>=6?['플레이 가능','t2']:['약한 패','t1']};
function draws(hole,board){if(board.length<3||board.length>=5)return '';const all=[...hole,...board];const e=ev7(all);const out=[];
 if(e.cat<5){const sc=[0,0,0,0];all.forEach(c=>sc[cS(c)]++);const s=sc.findIndex(n=>n===4);if(s>=0&&hole.some(c=>cS(c)===s))out.push('플러시 드로우')}
 if(e.cat<4){let rm=0;all.forEach(c=>rm|=1<<cR(c));let n=0;for(let r=2;r<=14;r++)if(!(rm&(1<<r))&&sHigh(rm|(1<<r)))n++;if(n>=2)out.push('양방 스트레이트 드로우');else if(n===1)out.push('거트샷 드로우')}
 return out.join(' · ')}
function equity(hole,board,nOpp,it=300){return equityNP(P[0],it)}
function equityNP(me,it=200){const opp=P.filter(q=>q!==me&&q.inh&&!q.folded);if(!opp.length)return 1;
 const known=new Set([...me.hole,...board]);opp.forEach(q=>q.hole.forEach(c=>{if(q.up&&q.up.has(c))known.add(c)}));const deck=[];for(let c=0;c<52;c++)if(!known.has(c))deck.push(c);
 const tgt=board.length?7:7;const myNeed=Math.max(0,tgt-me.hole.length);const bNeed=board.length?0:1;let win=0;const n=deck.length;
 const need=opp.map(q=>Math.max(0,tgt-[...q.up||[]].length));const tk=myNeed+bNeed+need.reduce((a,x)=>a+x,0);
 for(let i=0;i<it;i++){for(let j=0;j<Math.min(tk,n);j++){const x=j+Math.floor(Math.random()*(n-j));const t=deck[j];deck[j]=deck[x];deck[x]=t}
  let o=0;const bd=bNeed?[deck[o++]]:board;const mine=me.hole.concat(deck.slice(o,o+myNeed),bd);o+=myNeed;const ms=evJ(mine).sc;let tie=1,lose=false;
  for(let q=0;q<opp.length;q++){const cs=[...(opp[q].up||[])].concat(deck.slice(o,o+need[q]),bd);o+=need[q];const sc=evJ(cs).sc;if(sc>ms){lose=true;break}if(sc===ms)tie++}
  if(!lose)win+=1/tie}
 return win/it}
let HID=false;const hasHidden=()=>HID;

/* ================= 데이터 ================= */
const TABLES=[{id:'n',name:'일반 · 5장 시작',sb:2000,bb:2000,buy:100000,col:'#2a7ad0'},{id:'n6',name:'일반 · 6장 시작',sb:2000,bb:2000,buy:100000,col:'#2a9aa0',six:1},{id:'v',name:'VIP · 5장 시작',sb:10000,bb:10000,buy:1000000,col:'#c08a10'},{id:'v6',name:'VIP · 6장 시작',sb:10000,bb:10000,buy:1000000,col:'#a0601a',six:1}];
const AIP=()=>{const N=K().ANI;return [
 {name:'개굴이',tag:'개굴',av:N.frog,tight:.28,aggr:.85,bluff:.45,chat:{win:['역시 나야!','쉽네~']}},
 {name:'삐죽이',tag:'삐죽',av:N.dolphin,tight:.42,aggr:.65,bluff:.32,chat:{win:['헤헤 이겼다!','고마워~']}},
 {name:'펭돌이',tag:'펭돌',av:N.penguin,tight:.58,aggr:.55,bluff:.18,chat:{win:['계산대로야.','당연하지.']}},
 {name:'몽실이',tag:'몽실',av:N.sheep,tight:.2,aggr:.72,bluff:.55,chat:{win:['와~ 이겼어!','오예~']}},
 {name:'점마니',tag:'점마니',av:N.turtle,tight:.48,aggr:.5,bluff:.25,trap:1,chat:{win:['느려도 이긴다~','천천히 가도 1등!']}},
 {name:'꽉꽉이',tag:'꽉꽉',av:N.duck,tight:.22,aggr:.92,bluff:.62,chat:{win:['꽉꽉! 내 거야!','시끄럽게 이겼다!']}},
 {name:'멍뭉이',tag:'멍뭉',av:N.puppy,tight:.35,aggr:.75,bluff:.42,chat:{win:['멍멍! 신난다!','간식 사먹어야지~']}},
 {name:'토순이',tag:'토순',av:N.rabbit,tight:.4,aggr:.6,bluff:.38,chat:{win:['깡총! 이겼다~','당근 살래!']}}]};
function pickSeats(){const a=[0,1,2,3,4,5,6,7];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,4)}
function seatAI(p,ci){const a=AIP()[ci];p.ci=ci;p.ai=a;p.nm=a.name;p.ak='ai'+ci;p.remote=false;setSeatUI(p.i,p.nm,p.ak);Object.assign(p,{tight:a.tight,aggr:a.aggr,bluff:a.bluff})}
const SEAT=[[50,80],[24,50],[24,23],[76,23],[76,50]],CEN=[50,40];
const toward=(i,f)=>[SEAT[i][0]+(CEN[0]-SEAT[i][0])*f,SEAT[i][1]+(CEN[1]-SEAT[i][1])*f];

let TOUR=null,MP=null,turnI=-1,DL=null,ui=null,P=[],T=TABLES[0],board=[],pot=0,cur=0,minR=0,btn=0,gen=0,inHand=false,meWait=null,handNo=0,stage='';
const ABORT={};
const bal=()=>api().S.bal;
function setBal(v){api().S.bal=v;api().save();api().renderBal&&api().renderBal();$('npbal').textContent=fmt(v)}
function saveStk(){if(TOUR){api().S.npStack=0;api().save();return}api().S.npStack=P[0]?P[0].stack:0;api().S.npTable=T.id;api().save()}
const sfx=k=>{try{api().sfx(k)}catch(e){}};

/* ================= 화면 ================= */
function css(){if($('npcss'))return;const s=document.createElement('style');s.id='npcss';s.textContent=`
/* 상대 좌석: 이름표 옆으로 카드 가로 배치 + 카드 크게 (가운데 빈 공간 활용) */
#np .nps:not(.me){flex-direction:row;align-items:center;gap:.6cqw}
#np #nps3,#np #nps4{flex-direction:row-reverse}
#np .nps:not(.me) .nprow{margin:0;min-height:8.8cqw;min-width:18cqw;padding:.5cqw .8cqw}
#np .nps:not(.me) .nphole{min-height:8.4cqw}
#np .nps:not(.me) .nphole .npc{width:6cqw!important;height:8.4cqw!important;margin:0 -2.2cqw!important}
#np .nps:not(.me) .nphole .npc:first-child{margin-left:0!important}
#np .nps:not(.me) .npbmb .npc{width:6cqw;height:8.4cqw;margin-left:-1.6cqw}
#np .nps:not(.me) .npbox{flex-direction:column;border-radius:2cqw;padding:.5cqw .8cqw;gap:.2cqw;text-align:center}
#np .nps:not(.me) .npbox img{width:5.2cqw;height:5.2cqw}
#np .nprow{display:flex;align-items:flex-end;justify-content:center;padding:.5cqw .8cqw .3cqw;border-radius:1.2cqw;background:#0a2a4acc;border:2px solid #5ab0ff55;box-shadow:inset 0 0 1cqw #0008;min-width:15cqw;min-height:7.4cqw;margin-bottom:-.6cqw}
#np .nps.me .nprow{min-width:34cqw;min-height:13.6cqw;padding:.6cqw 1cqw .4cqw}
#np .nphole .npc{width:4.8cqw!important;height:6.7cqw!important;margin:0 -1.55cqw!important;transform:none!important}#np .nphole .npc:first-child{margin-left:0!important}
#np .nps.me .nphole .npc{width:9cqw!important;height:12.6cqw!important;margin:0 -2.6cqw!important}#np .nps.me .nphole .npc:first-child{margin-left:0!important}#np .nphole{height:auto!important;min-height:7.6cqw;margin:0!important}
#np.picking .nps.me{z-index:8}#np.picking .nps.me .nprow{transform:translateY(-34%) scale(1.45);transform-origin:50% 100%;background:#0a2a4af0;box-shadow:0 0 0 3px #ffd34d,0 1cqw 3cqw #000c;transition:transform .25s}#np .nps.me .nprow{transition:transform .25s}#np.picking .nps.me .nphole .npc{margin:0 .3cqw!important;filter:none!important}#np.picking .nps.me .nphole .npc::after{display:none}#np.picking #nppick{bottom:auto;top:15%}
#np .npbmb{display:flex}#np .npbmb .npc{width:4.8cqw;height:6.7cqw;margin-left:-1.3cqw;border-radius:.6cqw;box-shadow:0 0 0 .3cqw #ffd34d,0 0 1.4cqw #ffb000;background:#fff}#np .nps.me .npbmb .npc{width:9cqw;height:12.6cqw;margin-left:-2.2cqw}
#np .npbox{border-radius:1cqw;background:linear-gradient(#123a5a,#0a1e34);border-color:#5ab0ff}#np .npbox img{width:4.4cqw;height:4.4cqw}
#np .npc.pub{box-shadow:none;transform:none!important}#np .nps.me .npc:not(.pub):not(.bombc){filter:brightness(.88)}#np .nps.me .npc:not(.pub):not(.bombc)::after{content:'';position:absolute;inset:0;border-radius:.6cqw;background:#00000018}
#npinfo{background:linear-gradient(#123a5aee,#081a2cee)!important;border-color:#5ab0ff!important;width:27%!important;padding:.4cqw .8cqw!important}#npinfo .npeq{display:none}#npinfo b#nprank{font-size:clamp(12px,1.9cqw,20px)!important;display:inline-block!important;margin-right:.6cqw}#npinfo #npdraw{display:inline-block}#npinfo small,#npinfo #npdraw{font-size:clamp(8px,1.05cqw,11px)!important}#npinfo em{font-size:clamp(8px,1.1cqw,12px)!important}
.npprob{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:.2cqw .6cqw;margin:.4cqw 0}.npprob i{display:flex;flex-direction:column;align-items:center;font:400 clamp(8px,1.15cqw,12px) Jua,sans-serif;font-style:normal;color:#bfe0ff}.npprob i b{font:900 clamp(8px,1.15cqw,12px) Arial!important;color:#fff!important;text-shadow:none!important;display:inline!important}.npprob i.cur span,.npprob i.cur b{color:#ff5a6a!important}.npprob i.done b{color:#7affc0!important}
#npboard{left:50%!important;top:42%!important}#npboard .slot.bomb{width:7cqw!important;height:9.8cqw!important}
#np .npc.pub{box-shadow:0 0 0 .25cqw #ffd34d,0 -.6cqw 1cqw #ffd34d88;transform:translateY(-.8cqw)!important}#np .npc.jk img{filter:drop-shadow(0 0 1cqw #ff6ab8)}
#npboard .slot.bomb{width:8.4cqw!important;height:11.8cqw!important;border:3px dashed #ffd34d88!important}#npboard .slot.bomb i{position:absolute;top:-2.4cqw;left:50%;transform:translateX(-50%);white-space:nowrap;font:400 clamp(10px,1.5cqw,16px) 'Black Han Sans',sans-serif;color:#ffd34d;font-style:normal}#npboard .slot.bomb.jk{box-shadow:0 0 2cqw #ff6ab8;animation:npjk .8s ease-in-out infinite alternate}@keyframes npjk{to{box-shadow:0 0 3.5cqw #ffd34d}}
.c-np{background:radial-gradient(circle at 50% 30%,#ff6a7a,#a01434 55%,#3a0614)}
#npctl.kb{gap:.5cqw!important;width:50cqw}#npctl.kb button{min-width:0!important;flex:1;padding:0 .1em!important;height:6.2cqw!important;white-space:nowrap;font-size:clamp(11px,1.75cqw,21px)!important;line-height:1.05}#npctl.kb button small{display:block;font-size:.62em;opacity:.85}#npctl.kb .k{background:linear-gradient(#6a8aff,#3a4ad0)!important}#npctl.kb .b{background:linear-gradient(#5ad0c0,#2a8a7a)!important}#npctl.kb .d{background:linear-gradient(#ff8a3a,#d0501a)!important}#npctl.kb .q{background:linear-gradient(#c07aff,#7a3ad0)!important}#npctl.kb .h{background:linear-gradient(#ff5a8a,#c0205a)!important}#npctl.kb button:disabled{filter:grayscale(1) brightness(.55)}
#nppick{position:absolute;left:50%;bottom:47%;transform:translateX(-50%);z-index:9;display:none;font:400 clamp(14px,2.2cqw,26px) 'Black Han Sans',sans-serif;color:#fff;background:#e0357ecc;border:2px solid #fff;border-radius:2em;padding:.2em 1em;animation:nhpb .8s ease-in-out infinite alternate}#nppick.on{display:block}@keyframes nppb{to{transform:translateX(-50%) translateY(-4px)}}
#np .npc.pk{cursor:pointer;outline:3px solid #ffd34d;outline-offset:2px;animation:nhpk .6s ease-in-out infinite alternate}@keyframes nppk{to{transform:translateY(-8%)}}#np .npc.hid{box-shadow:0 0 0 3px #ff6ab8,0 0 12px #ff6ab8}
.c-nh{background:radial-gradient(circle at 50% 30%,#b07aff,#5a24b0 55%,#22104a)}
#np{position:fixed;inset:0;z-index:70;display:none;overflow:hidden;container-type:size;font-family:Jua,sans-serif;color:#fff;user-select:none;background:radial-gradient(ellipse at 50% 30%,#2a1450,#0a0418 75%)}
#np.on{display:block}body.npon{overflow:hidden}
.npfelt{position:absolute;left:4%;top:9%;width:92%;height:78%}
.nptop{position:absolute;left:1.2%;top:2%;right:1.2%;display:flex;align-items:center;gap:1.2cqw;z-index:6}
.nptop button{background:#0007;border:0;color:#fff;font:900 clamp(11px,1.7cqw,17px) Jua,sans-serif;padding:.4em .9em;border-radius:12px}
.npbal{display:flex;align-items:center;gap:.4em;background:#0008;padding:.25em .9em .25em .3em;border-radius:20px;border:2px solid #ffd76a;font:900 clamp(12px,1.9cqw,20px) Arial,sans-serif}
.npbal i{width:1.4em;height:1.4em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6b0,#e0a010 60%,#8a5a00);color:#6a3a00;font-style:normal;display:grid;place-items:center;font-size:.8em}
.npblind{margin-left:auto;background:#0008;padding:.3em .9em;border-radius:12px;font-size:clamp(10px,1.5cqw,15px);color:#ffe9a0}
.nps{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;z-index:3}
.nps .npbox{display:flex;align-items:center;gap:.5cqw;background:linear-gradient(#2a1a4a,#120826);border:2px solid #8a6ad0;border-radius:3cqw;padding:.3cqw 1.2cqw .3cqw .3cqw;box-shadow:0 .5cqw 1cqw #0009;position:relative;white-space:nowrap}
.nps .npbox img{width:5cqw;height:5cqw;border-radius:50%;border:2px solid #fff6}
.nps .npbox b{display:block;font-size:clamp(9px,1.5cqw,16px)}.nps .npbox span{display:block;font:900 clamp(9px,1.45cqw,15px) Arial,sans-serif;color:#ffd76a}
.nps.turn .npbox{border-color:#ffe04a;box-shadow:0 0 0 .3cqw #ffe04a88,0 0 2cqw #ffd000aa;animation:heturn 1s infinite}
@keyframes npturn{50%{box-shadow:0 0 0 .5cqw #ffe04a55,0 0 3cqw #ffd000}}
.nps.fold{opacity:.45}.nps.win .npbox{border-color:#5aff8a;box-shadow:0 0 3cqw #3aff7a}
.nps.out{opacity:.25}
.nphole{display:flex;height:6cqw;margin-bottom:-1cqw;position:relative;z-index:1}
.nphole .npc{width:4.2cqw;height:5.9cqw;margin:0 -.6cqw}
.nphole .npc:first-child{transform:rotate(-8deg)}.nphole .npc:last-child{transform:rotate(8deg)}
.nps.me .nphole{height:10cqw;margin-bottom:-1.4cqw}.nps.me .nphole .npc{width:7cqw;height:9.8cqw;margin:0 -.3cqw}
.npc{position:relative;border-radius:.6cqw;transition:transform .2s,filter .2s}.npc img{width:100%;height:100%;display:block;filter:drop-shadow(0 .3cqw .4cqw #0008)}
.npc.use{transform:translateY(-.8cqw)!important;filter:drop-shadow(0 0 .8cqw #ffe04a) drop-shadow(0 0 .3cqw #ffe04a)}
.npc.dim{filter:brightness(.55)}
.npact{position:absolute;top:-1cqw;left:50%;transform:translate(-50%,-100%);background:#fff;color:#2a1050;font-size:clamp(9px,1.5cqw,15px);padding:.2em .8em;border-radius:1em;opacity:0;transition:opacity .2s;white-space:nowrap;z-index:5;font-weight:900}
.npact.on{opacity:1}.npact.f{background:#777;color:#fff}.npact.r{background:#ff3a5a;color:#fff}.npact.a{background:linear-gradient(#ffe04a,#ff8a00);color:#4a1a00}.npact.c{background:#3ab0ff;color:#fff}
.nps.me .npact{top:-1cqw}
.npsd{position:absolute;bottom:-1.2cqw;left:50%;transform:translate(-50%,100%);background:#000c;border:1px solid #ffd76a;color:#ffe9a0;font-size:clamp(9px,1.4cqw,14px);padding:.1em .7em;border-radius:.8em;white-space:nowrap;display:none}
.npsd.on{display:block}.nps.win .npsd{background:linear-gradient(#ffe04a,#e08a00);color:#3a1a00;font-weight:900}
.npbet{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:.4cqw;z-index:2;font:900 clamp(9px,1.4cqw,14px) Arial,sans-serif;text-shadow:0 1px 2px #000}
.npbet img{width:3.2cqw;height:3.2cqw}
.npdb{position:absolute;width:2.8cqw;height:2.8cqw;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ddd 60%,#999);color:#222;font:900 clamp(8px,1.3cqw,13px) Arial;display:grid;place-items:center;transform:translate(-50%,-50%);transition:left .5s,top .5s;box-shadow:0 .3cqw .5cqw #0008;z-index:2}
#npboard{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;gap:.8cqw;z-index:2}
#npboard .slot{width:7.4cqw;height:10.4cqw;border:2px dashed #ffffff30;border-radius:.8cqw;position:relative}
#npboard .npc{position:absolute;inset:0}
#npty{top:.5%;width:8.6cqw;height:9.4cqw}#npty .tysay{left:100%;top:10%}
#nppot{position:absolute;left:50%;top:25.8%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:.6cqw;background:#0009;border:2px solid #ffd76a88;padding:.2cqw 1.4cqw .2cqw .3cqw;border-radius:2cqw;font:900 clamp(11px,1.9cqw,20px) Arial,sans-serif;color:#ffe9a0;z-index:2}
#nppot img{width:3.2cqw;height:3.2cqw}
#npinfo{position:absolute;left:1.2%;bottom:2%;width:27%;background:linear-gradient(#2a1a50ee,#120828ee);border:2px solid #9a7aff;border-radius:1.6cqw;padding:.8cqw 1.2cqw;z-index:5;box-shadow:0 .6cqw 1.4cqw #000a}
#npinfo small{display:block;color:#c8b0ff;font-size:clamp(8px,1.2cqw,12px)}
#npinfo b{display:block;font-size:clamp(13px,2.5cqw,26px);line-height:1.15;color:#ffe04a;text-shadow:0 2px 0 #6a3a00}
#npinfo b.big{animation:hebig 1s infinite;color:#fff;text-shadow:0 0 1cqw #ff3aa0,0 2px 0 #a0005a}
@keyframes npbig{50%{transform:scale(1.06)}}
#npdraw{display:block;color:#7aeaff;font-size:clamp(8px,1.25cqw,13px);min-height:1.2em}
.npeq{height:1cqw;background:#0008;border-radius:1cqw;overflow:hidden;margin-top:.4cqw}.npeq i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff4a6a,#ffd04a,#4aff8a);transition:width .5s}
#npeqt{display:flex;justify-content:space-between;font-style:normal;font-size:clamp(8px,1.25cqw,13px);margin-top:.2cqw;color:#ddd}
.tier{padding:0 .5em;border-radius:.6em;font-size:.95em}.tier.t4{background:#ff3a7a}.tier.t3{background:#e08a10}.tier.t2{background:#3a8ae0}.tier.t1{background:#555}
#npctl{position:absolute;right:1.2%;bottom:2%;display:flex;gap:1cqw;z-index:6}
#npctl button,.nprp button{border:0;border-radius:1.4cqw;color:#fff;font:900 clamp(12px,2.1cqw,22px) Jua,sans-serif;min-width:12cqw;height:6.4cqw;box-shadow:0 .5cqw 0 #0008,inset 0 .3cqw 0 #fff5;text-shadow:0 2px 0 #0006}
#npctl button small{display:block;font:900 clamp(9px,1.35cqw,14px) Arial,sans-serif;opacity:.95}
#npctl .f{background:linear-gradient(#8a8a9a,#4a4a5a)}#npctl .c{background:linear-gradient(#3ad06a,#1a8a3a)}#npctl .r{background:linear-gradient(#ff5a7a,#c01a3a)}
#npctl button:disabled{filter:grayscale(1) brightness(.6)}
#npctl.off{display:none}
.nprp{position:absolute;right:1.2%;bottom:12%;width:37%;background:linear-gradient(#2a1a50f4,#120828f4);border:2px solid #ff7a9a;border-radius:1.6cqw;padding:1cqw;z-index:7;display:none}
.nprp.on{display:block}
.nprp .pre{display:flex;gap:.6cqw}.nprp .pre button{min-width:0;flex:1;height:4.6cqw;font-size:clamp(10px,1.6cqw,16px);background:linear-gradient(#6a4ad0,#3a1a90)}
.nprp .row{display:flex;align-items:center;gap:1cqw;margin-top:1cqw}
.nprp input{flex:1;accent-color:#ff5a7a;height:3cqw}
.nprp .v{font:900 clamp(12px,2.2cqw,22px) Arial,sans-serif;color:#ffe04a;min-width:10cqw;text-align:right}
.nprp .ok{min-width:11cqw!important;height:5cqw!important;background:linear-gradient(#ff5a7a,#c01a3a)}
#npmsg{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.8);text-align:center;z-index:8;opacity:0;transition:.25s;pointer-events:none;background:#1a0430dd;padding:.4em 1.6em;border-radius:2cqw;border:2px solid #ffd76a}
#npmsg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#npmsg b{display:block;font:900 clamp(16px,3.4cqw,38px) Jua,sans-serif;color:#ffe04a;text-shadow:0 3px 0 #7a3a00}#npmsg small{display:block;font-size:clamp(10px,1.7cqw,18px)}
.npmodal{position:absolute;inset:0;background:#000a;z-index:20;display:none;align-items:center;justify-content:center}
.npmodal.on{display:flex}
.npmodal .in{background:linear-gradient(#2a1a50,#120828);border:3px solid #ffd76a;border-radius:2cqw;padding:2cqw 3cqw;max-height:90%;overflow:auto;min-width:50%;text-align:center}
.npmodal h3{margin:0 0 1.4cqw;font-size:clamp(16px,3cqw,30px);color:#ffe04a}
.nptb{display:flex;gap:1.6cqw;justify-content:center}
.nptb button{border:3px solid #fff4;border-radius:1.6cqw;color:#fff;padding:1.4cqw 2cqw;font:900 clamp(12px,2cqw,20px) Jua,sans-serif;min-width:20cqw;box-shadow:0 .6cqw 0 #0008}
.nptb button small{display:block;font:700 clamp(9px,1.4cqw,14px) Arial,sans-serif;opacity:.9;margin-top:.3em}
.nptb button:disabled{filter:grayscale(1) brightness(.5)}
.nprank{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:.8cqw 1.4cqw;text-align:left;align-items:center;font-size:clamp(11px,1.8cqw,18px)}
.nprank .cs{display:flex;gap:.2cqw}.nprank .cs img{width:2.8cqw}
.nprank .me{color:#ffe04a}.nprank em{font-style:normal;color:#9a8ac0;font-size:.8em}
.npx{margin-top:1.4cqw;background:#ff5a7a;border:0;color:#fff;font:900 clamp(12px,1.9cqw,19px) Jua,sans-serif;padding:.4em 2em;border-radius:1em}
.npfly{position:fixed;left:0;top:0;width:3cqw;z-index:90;pointer-events:none}
.npdeal{position:fixed;left:0;top:0;z-index:90;pointer-events:none}
.c-mp{background:radial-gradient(circle at 50% 30%,#ff9ccb,#c0357e 55%,#4a0a2a)}.mphero{width:80%}.mphero svg{width:100%;display:block}
.c-he{background:radial-gradient(circle at 50% 30%,#4ad09a,#0a6a4a 50%,#022a1a)}
.nphero{display:flex;justify-content:center;align-items:center}.nphero span{width:34%;display:block;filter:drop-shadow(0 4px 6px #0008)}.nphero span:first-child{transform:rotate(-12deg) translateX(14%)}.nphero span:nth-child(2){transform:rotate(10deg) translateX(-14%)}
`;document.head.appendChild(s)}

function build(){css();const L=window.LOVE||{};const her=L.her||'소현';const AV=K().AV;
 const el=document.createElement('div');el.id='np';el.innerHTML=`
 <svg class="npfelt" viewBox="0 0 1000 500" preserveAspectRatio="none"><defs><radialGradient id="npg" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#3a9ad0"/><stop offset=".6" stop-color="#1a6aa0"/><stop offset="1" stop-color="#0a3a60"/></radialGradient><linearGradient id="nprim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a20"/><stop offset=".5" stop-color="#3a1a08"/><stop offset="1" stop-color="#1a0a02"/></linearGradient></defs>
 <rect x="10" y="10" width="980" height="480" rx="240" fill="url(#nprim)"/><rect x="18" y="18" width="964" height="464" rx="232" fill="none" stroke="#ffd76a" stroke-width="3" opacity=".7"/>
 <rect x="40" y="40" width="920" height="420" rx="210" fill="url(#npg)"/><rect x="70" y="70" width="860" height="360" rx="180" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>
 <text x="500" y="330" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="34" fill="#fff" opacity=".13" letter-spacing="6">WINJOY STYLE · NEW POKER</text>
 <text x="500" y="362" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#fff" opacity=".12" letter-spacing="4">BOMB · JOKER · 7 + 1</text></svg>
 <div class="nptop"><button id="npback">‹ 나가기</button><div class="npbal"><i>G</i><b id="npbal">0</b></div><button id="npsnd">소리</button><button id="nprk">족보표</button><button id="npheart" style="display:none;background:linear-gradient(#ff8ac0,#e0357e);font-size:clamp(14px,2.4cqw,24px);padding:.15em .7em">♥</button><span class="npblind" id="npblind"></span></div>
 <div id="nppot"><img alt="" src="${api().U(K().chipSVG(10000))}"><b id="nppv">POT 0</b></div>
 <div id="npboard"><div class="slot bomb"><i>폭탄 카드</i></div></div>
 ${[0,1,2,3,4].map(i=>`<div class="nps ${i?'':'me'}" id="nps${i}" style="left:${SEAT[i][0]}%;top:${SEAT[i][1]}%"><div class="nprow"><div class="nphole"></div><div class="npbmb"></div></div><div class="npbox"><img alt="" src="${api().U(i?AIP()[i-1].av:AV('#ffe4d0','#4a2a1a','#ff6ab0','girl'))}"><div><b>${i?AIP()[i-1].name:her}</b><span class="npstk">0</span></div></div><div class="npact"></div><div class="npsd"></div></div>
 <div class="npbet" id="npb${i}" style="left:${[63,22,30,70,78][i]}%;top:${[64,65,37,37,65][i]}%"></div>`).join('')}
 <div class="npdb" id="npdb">D</div>
 <div id="npinfo"><small>내 족보</small><b id="nprank">-</b><span id="npdraw"></span><div class="npprob" id="npprob"></div><div class="npeq"><i id="npeqb"></i></div><em id="npeqt"><span>승률</span><span>-</span></em></div>
 <div id="npctl" class="off kb"><button class="f" id="npf">다이</button><button class="k" data-k="check">체크</button><button class="b" data-k="bbing">삥</button><button class="h" data-k="half">하프</button><button class="q" data-k="full">풀</button><button class="c" id="npc" data-k="call">콜</button></div><div id="nppick">버릴 카드 1장을 골라요!</div>
 <div class="nprp" id="nprp"><div class="pre"><button data-p="min">최소</button><button data-p=".5">½팟</button><button data-p=".75">¾팟</button><button data-p="1">팟</button><button data-p="all">올인</button></div>
  <div class="row"><input type="range" id="nprng" min="0" max="100" step="1"><span class="v" id="nprv">0</span><button class="ok" id="nprok">레이즈!</button></div></div>
 <div id="npmsg"></div>
 <div class="npmodal" id="npmodal"><div class="in" id="npmin"></div></div>`;
 document.body.appendChild(el);ui=el;
 DL=K().dealerEl();DL.id='npty';el.insertBefore(DL,$('nppot'));{const o=DL.say;DL.say=(t,v=true)=>{o(t,v);evt({t:'dl',txt:t})}}
 $('npback').onclick=tryClose;
 $('npsnd').onclick=()=>{const Au=api().AUDIO;Au.set&&Au.set('sfx',!Au.st.sfx);$('npsnd').textContent=Au.st.sfx?'소리':'무음'};
 $('nprk').onclick=()=>rankModal();
 $('npheart').onclick=sendHeart;
 $('npf').onclick=()=>meAct({t:'fold'});
 $('npctl').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const a=kAct(P[0],b.dataset.k);if(a)meAct(a)});
 $('nprng').oninput=()=>$('nprv').textContent=short(rngVal());
 $('nprp').querySelector('.pre').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=P[0],mx=p.stack+p.bet,mn=Math.min(mx,cur+minR);let v;
  if(b.dataset.p==='min')v=mn;else if(b.dataset.p==='all')v=mx;else v=Math.max(mn,Math.min(mx,cur+Math.round((pot+(cur-p.bet))*+b.dataset.p/T.sb)*T.sb));setRng(v)};
 $('nprok').onclick=()=>{const v=rngVal();$('nprp').classList.remove('on');meAct({t:'raise',to:v})};
}
let rMin=0,rMax=0;
function pickCard(label,auto){return new Promise(res=>{$('np').classList.add('picking');const h=sEl(0).querySelector('.nphole');const ds=[...h.querySelectorAll('.npc')];$('nppick').textContent=label;$('nppick').classList.add('on');ds.forEach(d=>d.classList.add('pk'));
 const done=i=>{ds.forEach(d=>{d.classList.remove('pk');d.onclick=null});$('nppick').classList.remove('on');$('np').classList.remove('picking');clearTimeout(to);sfx('tick');res(i)};
 ds.forEach((d,i)=>d.onclick=()=>done(i));const to=setTimeout(()=>done(auto()),20000)})}
const cardScore=c=>cR(c);
function aiDiscard(h){/* 페어·같은 무늬를 남기고 제일 약한 카드 버리기 */let bi=0,bs=1e9;h.forEach((c,i)=>{const r=cR(c),pr=h.filter(x=>cR(x)===r).length>1?20:0,su=h.filter(x=>cS(x)===cS(c)).length>2?4:0;const sc=r+pr+su+Math.random()*2;if(sc<bs){bs=sc;bi=i}});return bi}
function aiOpen(h){/* 페어가 아니면서 낮은 카드를 오픈 */let bi=0,bs=1e9;h.forEach((c,i)=>{const pr=h.filter(x=>cR(x)===cR(c)).length>1?30:0;const sc=cR(c)+pr+Math.random()*3;if(sc<bs){bs=sc;bi=i}});return bi}
function pickDiscard(){return pickCard('버릴 카드 1장을 골라요!',()=>aiDiscard(P[0].hole))}
function pickOpen(){return pickCard('상대에게 보여줄 카드 1장을 골라요!',()=>aiOpen(P[0].hole))}
function openRaise(){const p=P[0];rMax=p.stack+p.bet;rMin=Math.min(rMax,cur+minR);$('nprp').classList.add('on');setRng(Math.min(rMax,cur+minR*(cur?1:2)||rMin))}
function setRng(v){$('nprng').value=rMax===rMin?100:Math.round((v-rMin)/(rMax-rMin)*100);$('nprv').textContent=v>=rMax?'올인 '+short(rMax):short(v)}
function rngVal(){const f=+$('nprng').value/100;if(f>=1)return rMax;let v=rMin+(rMax-rMin)*f;v=Math.round(v/T.sb)*T.sb;return Math.max(rMin,Math.min(rMax,v))}

/* ---------- 그리기 ---------- */
const sEl=i=>$('nps'+i);
function avOf(k){const AV=K().AV;if(k==='her')return AV('#ffe4d0','#4a2a1a','#ff6ab0','girl');if(k==='ty')return AV('#ffe0cc','#1a1016','#2a2238','boy');const n=+String(k).slice(2);return AIP()[n].av}
function setSeatUI(i,name,ak){const e=sEl(i);e.querySelector('.npbox b').textContent=name;const im=e.querySelector('.npbox img');if(im.dataset.ak!==ak){im.dataset.ak=ak;im.src=api().U(avOf(ak))}}
const JOKER=`<svg viewBox="0 0 100 140"><rect x="2" y="2" width="96" height="136" rx="9" fill="#fff" stroke="#999" stroke-width="2"/><rect x="8" y="8" width="84" height="124" rx="6" fill="url(#jkg)"/><defs><linearGradient id="jkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe36a"/><stop offset=".5" stop-color="#ff6ab8"/><stop offset="1" stop-color="#7a6aff"/></linearGradient></defs>
 <path d="M28 58L22 30L40 44L50 22L60 44L78 30L72 58Z" fill="#ffd34d" stroke="#7a3a00" stroke-width="2.5"/><circle cx="22" cy="30" r="4" fill="#ff3a5a"/><circle cx="50" cy="22" r="4" fill="#3a8aff"/><circle cx="78" cy="30" r="4" fill="#3ad06a"/>
 <circle cx="50" cy="78" r="18" fill="#ffe4d0" stroke="#7a3a00" stroke-width="2.5"/><circle cx="43" cy="75" r="2.6" fill="#333"/><circle cx="57" cy="75" r="2.6" fill="#333"/><path d="M40 84q10 10 20 0" stroke="#c0102a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="36" cy="83" r="3" fill="#ff8ab0" opacity=".6"/><circle cx="64" cy="83" r="3" fill="#ff8ab0" opacity=".6"/>
 <text x="50" y="122" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="17" fill="#fff" stroke="#7a1a4a" stroke-width="1">JOKER</text></svg>`;
function showBomb(){P.forEach(p=>{const b=sEl(p.i).querySelector('.npbmb');if(!b)return;b.innerHTML='';if(board.length&&p.inh&&!p.folded){const d=cardDiv(board[0],false);d.classList.add('bombc');b.appendChild(d)}})}
function cardDiv(c,down){if(c===52&&!down){const d=document.createElement('div');d.className='npc jk';d.dataset.c=c;d.innerHTML=`<img alt="" src="${api().U(JOKER)}">`;return d}const d=document.createElement('div');d.className='npc';d.dataset.c=c;d.innerHTML=`<img alt="" src="${api().U(down?K().BACK:cImg(c))}">`;return d}
function paint(p){const e=sEl(p.i);e.querySelector('.npstk').textContent=p.out?(TOUR?'탈락':'자리 비움'):p.allin&&inHand?'올인!':short(p.stack);
 e.classList.toggle('fold',!!p.folded);e.classList.toggle('out',!!p.out);snap();
 const b=$('npb'+p.i);b.innerHTML=p.bet?`<img alt="" src="${api().U(K().chipSVG(chipFor(p.bet)))}">${short(p.bet)}`:''}
const chipFor=a=>{let v=100;for(const [x] of K().CHIPS)if(a>=x)v=x;return v};
function paintPot(){const el=$('nppv');const from=+el.dataset.v||0,to=pot;el.dataset.v=to;cancelAnimationFrame(el._r);if(from===to||!to||!from){el.textContent='POT '+fmt(to)}else{const t0=performance.now();const f=t=>{const q=Math.min(1,(t-t0)/320);el.textContent='POT '+fmt(from+(to-from)*(1-Math.pow(1-q,3)));if(q<1)el._r=requestAnimationFrame(f)};el._r=requestAnimationFrame(f)}snap()}
function act(p,txt,cls){evt({t:'act',s:p.i,txt,cls:cls||''});const a=sEl(p.i).querySelector('.npact');a.textContent=txt;a.className='npact on '+(cls||'');clearTimeout(a._t);a._t=setTimeout(()=>a.classList.remove('on'),1600)}
function msg(t,sub=''){if(MP&&MP.role==='host'){MP.msg=t?{t,s:sub}:null;snap()}const m=$('npmsg');m.innerHTML=t?`<b>${t}</b>${sub?`<small>${sub}</small>`:''}`:'';m.classList.toggle('on',!!t)}
function turn(i){turnI=i;snap();P.forEach(p=>sEl(p.i).classList.toggle('turn',p.i===i))}
function rectOf(el){return el.getBoundingClientRect()}
async function flyCard(toEl,c,down,W){const from=rectOf($('nppot')),to=rectOf(toEl);const im=document.createElement('img');im.className='npdeal';im.src=api().U(K().BACK);im.style.width=to.width+'px';im.style.height=to.height+'px';document.body.appendChild(im);
 sfx('flip');await im.animate([{transform:`translate(${from.left+from.width/2-to.width/2}px,${from.top}px) rotate(-30deg) scale(.5)`},{transform:`translate(${to.left}px,${to.top}px) rotate(0) scale(1)`}],{duration:TT(260,160),easing:'ease-out'}).finished.catch(()=>{});im.remove();await W(0)}
async function flipIn(d,c){const img=d.querySelector('img');await d.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:110}).finished.catch(()=>{});img.src=api().U(cImg(c));sfx('flip');await d.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:110}).finished.catch(()=>{})}
function chipFly(fromEl,toEl,n=5){const a=rectOf(fromEl),b=rectOf(toEl);for(let i=0;i<n;i++){const im=document.createElement('img');im.className='npfly';im.src=api().U(K().chipSVG(K().CHIPS[2+i%4][0]));document.body.appendChild(im);
 im.animate([{transform:`translate(${a.left+a.width/2}px,${a.top+a.height/2}px)`},{transform:`translate(${b.left+b.width/2}px,${b.top+b.height/2}px)`}],{duration:TT(480,280),delay:i*55,easing:'ease-in-out'}).onfinish=()=>{im.remove();sfx2('chip',1)}}}
function placeDB(){const [x,y]=toward(btn,.2);const d=$('npdb');d.style.left=(x+(btn===0?7:btn<3?3:-3))+'%';d.style.top=y+'%'}

/* ---------- 내 족보 표시 ---------- */
let eqTok=0;
function myInfo(){const p=P[0];document.querySelectorAll('#np .npc').forEach(e=>e.classList.remove('use','dim'));
 if(!p||!p.hole.length||p.folded){$('nprank').textContent=p&&p.folded?'폴드':'-';$('nprank').className='';$('npdraw').textContent='';$('npeqb').style.width='0';$('npeqt').lastChild.textContent='-';return}
 if(NPCH){$('nprank').textContent=NPCH;$('nprank').className='';$('npdraw').textContent='';$('npeqb').style.width='0';$('npeqt').lastChild.textContent='-';return}
 {const all=[...p.hole,...board];const e=evJ(all);$('nprank').textContent=e.cat===9?'로열 플러시!!':hname(e);$('nprank').className=e.cat>=5?'big':'';$('npdraw').textContent=p.up&&p.up.size?`오픈 ${p.up.size}장 · 히든 ${p.hole.length-p.up.size}장`:'';
  const u=usedJ(all,e);const lim=e.cat===0?1:e.cat===1?2:e.cat===2?4:e.cat===3?3:5;const set=new Set(u.slice(0,lim));
  document.querySelectorAll('#nps0 .npc,#npboard .npc').forEach(el=>{const c=+el.dataset.c;if(set.has(c))el.classList.add('use')})}
 const live=P.filter(q=>q.inh&&!q.folded).length-1;const tok=++eqTok;setTimeout(()=>{if(tok===eqTok)probTable(p)},60);
 setTimeout(()=>{if(tok!==eqTok)return;const eq=equity(p.hole,board,live,MP&&MP.role==='guest'?220:500);$('npeqb').style.width=(eq*100).toFixed(0)+'%';$('npeqt').lastChild.textContent=(eq<.01?'1% 미만':(eq*100).toFixed(0)+'%')+(live>0?` (상대 ${live}명)`:'')},30)}

/* 족보별 완성 확률 (윈조이식) */
const PCAT=[[8,'스티플'],[7,'포카드'],[6,'풀하우스'],[5,'플러시'],[4,'스트레이트'],[3,'트리플'],[2,'투페어'],[1,'원페어']];
function probTable(p){const el=$('npprob');if(!el)return;if(!p||!p.hole.length||p.folded||NPCH){el.innerHTML='';return}
 const known=new Set([...p.hole,...board]);P.forEach(q=>{if(q!==p&&q.up)q.up.forEach(c=>known.add(c))});const dk=[];for(let c=0;c<52;c++)if(!known.has(c))dk.push(c);
 const needB=board.length?0:1,needM=Math.max(0,7-p.hole.length),N=MP&&MP.role==='guest'?260:500,cnt=new Array(11).fill(0);const cur=evJ([...p.hole,...board]).cat;
 for(let i=0;i<N;i++){for(let j=0;j<needB+needM;j++){const x=j+Math.floor(Math.random()*(dk.length-j));const t=dk[j];dk[j]=dk[x];dk[x]=t}
  const bd=needB?[Math.random()<.12?52:dk[0]]:board;const cs=p.hole.concat(dk.slice(needB,needB+needM),bd);cnt[Math.min(8,evJ(cs).cat)]++}
 el.innerHTML=PCAT.map(([c,n])=>{const v=cnt[c]+(c===8?cnt[9]+cnt[10]:0),isCur=c===Math.min(8,cur),low=c<Math.min(8,cur),pc=v/N*100;return `<i class="${isCur?'cur done':''}"><span>${n}</span><b>${isCur?'완성':low||pc<.1?'-':pc.toFixed(1)+'%'}</b></i>`}).join('')}
/* ---------- 족보표 ---------- */
function rankModal(){const X=t=>t.split(' ').map(x=>{const r=x.slice(0,-1),su='scdh'.indexOf(x.slice(-1));return su*13+({A:14,K:13,Q:12,J:11}[r]||+r)-2});
 const ex=['As Ks Qs Js 10s','9h 8h 7h 6h 5h','8s 8c 8d 8h Ks','Qs Qd Qh 7c 7s','Ad Jd 8d 5d 3d','10c 9d 8s 7h 6c','7s 7h 7d Kc 2s','Js Jh 4c 4d As','10h 10c Ks 6d 3c','Ac Qd 9s 6h 4c'].map(X);
 const me=P[0]&&P[0].hole.length&&board.length>=3?ev7([...P[0].hole,...board]).cat:-1;
 const desc=['같은 무늬 10·J·Q·K·A','같은 무늬 연속 5장','같은 숫자 4장','트리플 + 원페어','같은 무늬 5장','연속된 숫자 5장','같은 숫자 3장','페어 2개','같은 숫자 2장','아무것도 없을 때 높은 카드'];
 $('npmin').innerHTML=`<h3>홀덤 족보 (높은 순)</h3><div class="nprank">${NAMES.slice().reverse().map((n,i)=>{const cat=9-i;return `<span class="cs">${ex[i].map(c=>`<img alt="" src="${api().U(cImg(c))}">`).join('')}</span><span class="${cat===me?'me':''}">${n}${cat===me?' ← 지금 내 패':''}<br><em>${desc[i]}</em></span>`}).join('')}</div><button class="npx" id="npx">닫기</button>`;
 $('npmodal').classList.add('on');$('npx').onclick=()=>$('npmodal').classList.remove('on')}

/* ---------- 바이인 ---------- */
function buyModal(re,tour){return new Promise(res=>{const b=bal();const TL=tour?[...TABLES,TOUR_T]:TABLES;
 $('npmin').innerHTML=`<h3>${re?'칩이 다 떨어졌어요! 다시 바이인':'테이블 선택'}</h3><div class="nptb">${TL.map((t,i)=>`<button data-i="${i}" style="background:linear-gradient(${t.col},#1a0a30)" ${(t.id==='tour'?b<t.buy:b<t.bb*20)?'disabled':''}>${t.name}${t.id==='tour'?`<small>참가비 ${short(t.buy)} · 5인 생존전</small><small>1등 ${short(TPRIZE[1])} 🏆</small>`:`<small>앤티·삥 ${short(t.sb)}</small><small>바이인 ${short(Math.min(t.buy,b))}</small>`}</button>`).join('')}</div><button class="npx" id="npx">나가기</button>`;
 $('npmodal').classList.add('on');$('npmin').querySelector('.nptb').onclick=e=>{const x=e.target.closest('button');if(!x||x.disabled)return;$('npmodal').classList.remove('on');res(TL[+x.dataset.i])};
 $('npx').onclick=()=>{$('npmodal').classList.remove('on');res(null)}})}

/* ================= 게임 진행 ================= */
const live=()=>P.filter(p=>p.inh&&!p.folded);
const nextIdx=(i,f)=>{for(let k=1;k<=5;k++){const j=(i+k)%5;if(f(P[j]))return j}return i};
function put(p,a){a=Math.min(a,p.stack);p.stack-=a;p.bet+=a;p.total+=a;pot+=a;if(!p.stack)p.allin=true;paint(p);paintPot()}

const SPD=.85,TT=(a,b)=>api().T(a*SPD,b*SPD);
const talkLeft=()=>{try{return api().speechLeft()}catch(e){return 0}};
async function decideAI(p,W){await W(Math.max(TT(1000+Math.random()*700,400),talkLeft()+170));
 const tc=cur-p.bet,lv=live().length,nOpp=lv-1;const eq=equityNP(p,160);const rel=eq*lv+(Math.random()-.5)*.25;const r=Math.random();
 const po=tc/(pot+tc);const R_=k=>kAct(p,k);
 if(tc===0){if(p.ai&&p.ai.trap&&rel>2&&r<.4)return {t:'check'};if(rel>1.25-p.aggr*.4&&r<.5+p.aggr*.45)return R_(rel>2.3?'full':'half')||R_('bbing')||{t:'check'};if(r<.2+p.bluff*.35)return R_(r<p.bluff*.3?'half':'bbing')||{t:'check'};return {t:'check'}}
 if(rel>1.9&&r<.45+p.aggr*.5)return R_(r<.4?'full':'half')||{t:'call'};
 if(rel>1.4&&r<.3+p.aggr*.45)return R_('half')||{t:'call'};
 if(tc>=p.stack*.6&&rel<1.1&&eq<.4)return r<p.aggr*.15?{t:'call'}:{t:'fold'};
 const need=po-(1-p.tight)*.12;if(eq>=need)return {t:'call'};
 if(r<p.bluff*.14)return R_(r<p.bluff*.05?'full':'half')||{t:'fold'};
 return {t:'fold'}}

function meAct(a){if(!meWait)return;const f=meWait;meWait=null;$('npctl').classList.add('off');f(a)}
/* 한국식 베팅: 체크·삥은 선(첫 베팅)만 · 체크한 사람은 그 턴에 다시 못 올림 · 한 턴 레이즈 최대 4번 */
let RAISES=0,RCAP=2,NPCH='';
function kTo(p,k){const tc=cur-p.bet,base=pot+tc;return k==='bbing'?T.sb:k==='ddadang'?cur*2:k==='full'?cur+Math.max(T.sb,Math.round(base/T.sb)*T.sb):k==='half'?cur+Math.max(T.sb,Math.round(base*.5/T.sb)*T.sb):0}
const KN={bbing:'삥',ddadang:'따당',quarter:'쿼터',half:'하프',full:'풀'};
function kOK(p,k){const tc=cur-p.bet,canR=!p.chk&&RAISES<4&&(p.rz||0)<RCAP&&p.stack>tc&&live().filter(q=>!q.allin&&q!==p).length>0;
 if(k==='check')return cur===0;if(k==='bbing')return cur===0&&canR;if(k==='call')return tc>0;if(k==='ddadang')return cur>0&&canR;return canR}
function kAct(p,k){if(!kOK(p,k))return null;if(k==='check')return {t:'check'};if(k==='call')return {t:'call'};return {t:'raise',to:Math.min(kTo(p,k),p.stack+p.bet),k}}
function decideMe(){const p=P[0],tc=cur-p.bet;
 document.querySelectorAll('#npctl [data-k]').forEach(b=>{const k=b.dataset.k,ok=kOK(p,k);b.disabled=!ok;const nm=k==='check'?'체크':k==='call'?'콜':KN[k];
  const amt=k==='call'?Math.min(tc,p.stack):k==='check'?0:Math.min(kTo(p,k),p.stack+p.bet)-p.bet;b.innerHTML=ok&&amt?`${k==='call'&&tc>=p.stack?'올인 콜':nm}<small>${short(amt)}</small>`:nm});
 $('npctl').classList.remove('off');sfx('ding');
 return new Promise(r=>meWait=r)}

function apply(p,a){const tc=cur-p.bet;const ch=p.ai&&p.ai.chat;
 if(a.t==='fold'){p.folded=true;{const b=sEl(p.i).querySelector('.npbmb');if(b)b.innerHTML=''}act(p,'다이','f');voice(p,'fold');if(p.i){const hh=sEl(p.i).querySelector('.nphole');hh.animate([{opacity:1},{opacity:0,transform:'translateY(-2cqw)'}],{duration:300}).onfinish=()=>hh.innerHTML=''}sfx('fail');}
 else if(a.t==='check'){p.chk=true;act(p,'체크');voice(p,'check');sfx('tick')}
 else if(a.t==='call'){put(p,tc);act(p,p.allin?'올인!':'콜','c');chipS(tc);if(p.allin)allinFx(p);else voice(p,'call')}
 else{let to=Math.min(a.to,p.stack+p.bet);if(to<=cur){put(p,tc);act(p,p.allin?'올인!':'콜','c');chipS(tc);voice(p,p.allin?'allin':'call')}else{const was=cur;cur=to;RAISES++;p.rz=(p.rz||0)+1;put(p,to-p.bet);P.forEach(q=>{if(q!==p)q.acted=false});
   const k=a.k||'half';if(p.allin){act(p,'올인!','a');allinFx(p)}else{act(p,`${KN[k]} ${short(to)}`,'r');voice(p,k)}chipS(to-was+T.bb*4)}}
 p.acted=true;paint(p);if(p.i===0)myInfo()}
const pick=a=>a[Math.floor(Math.random()*a.length)];
function say(p,t){act(p,t,'')}
function allinFx(p){try{api().sfx('drum')}catch(e){}voice(p,'allin')}
const VL0={bbing:['삥!'],ddadang:['따당!'],quarter:['쿼터!'],half:['하프!'],full:['풀!']};
const VL={her:{check:['체크!'],call:['콜!'],fold:['다이~'],raise:['레이즈!'],half:['하프!'],allin:['올인!']},
 ai0:{check:['체크!'],call:['콜!','받아줄게!'],fold:['에잇, 다이!','다이!'],raise:['레이즈 간다!','받아라!'],half:['하프!'],allin:['올인 간다!!']},
 ai1:{check:['체크할게~'],call:['콜!','받을게~'],fold:['다이할래~'],raise:['조금 올릴게~'],half:['하프~'],allin:['다 걸어볼게!']},
 ai2:{check:['체크.'],call:['콜.'],fold:['다이.'],raise:['레이즈.'],half:['하프.'],allin:['올인.']},
 ai3:{check:['체크~'],call:['콜이야~','받아볼게~'],fold:['다이할게~'],raise:['올려볼게~','레이즈~'],half:['하프 갈게~'],allin:['몽땅 올인!']},
 ai4:{check:['체크~ 천천히 가자'],call:['콜~','받아볼까~'],fold:['오늘은 쉬어갈게~'],raise:['슬금슬금 올린다~'],half:['하프~'],full:['풀~'],allin:['등껍질까지 올인!']},
 ai5:{check:['체크! 꽉!'],call:['콜! 꽉꽉!'],fold:['꽉… 다이'],raise:['꽉꽉! 올린다!','받아라 꽉!'],half:['하프! 꽉!'],full:['풀! 꽉꽉!'],allin:['올인이다 꽉꽉!!']},
 ai6:{check:['체크 멍!'],call:['콜 멍멍!'],fold:['낑… 다이'],raise:['왈! 올린다!'],half:['하프 멍!'],full:['풀 멍멍!'],allin:['몽땅 올인 왈!']},
 ai7:{check:['체크 깡총~'],call:['콜이야~'],fold:['다이할래~'],raise:['깡총 올린다~'],half:['하프~'],full:['풀 갈게~'],allin:['당근까지 올인!']}};
function voice(p,k){const vl=p.ai?'ai'+p.ci:'her';const vo=p.ai?vl:(p.vo||'her');let t=pick(VL[vl][k]||VL0[k]||['']);t=K().tagL(t,p.ai?p.ai.tag:(p.i===0?myName():p.nm));const sb=p.i&&k!=='check'&&k!=='call';if(!p.i&&VL0[k])t=K().tagL(pick(VL0[k]),myName());if(sb)say(p,t);evt({t:'vo',s:p.i,txt:t,vo,sb});try{api().speak(t,vo)}catch(e){}}
function chipS(a){sfx2('chip',Math.max(1,Math.min(6,Math.round(Math.log2(1+a/T.bb)))))}
const sfx2=(k,...x)=>{try{api().sfx(k,...x)}catch(e){}};

async function betRound(first,W){let i=first,g=0;
 while(g++<300){const lv=live();if(lv.length<=1)return;const able=lv.filter(p=>!p.allin);if(!able.length)return;
  if(able.every(p=>p.acted&&p.bet===cur))return;if(able.length===1&&able[0].bet>=cur&&lv.length>1&&(able[0].acted||lv.every(q=>q.allin||q===able[0])))return;
  const p=P[i];if(p.inh&&!p.folded&&!p.allin&&!(p.acted&&p.bet===cur)){turn(p.i);const a=p.i===0?await decideMe():p.remote?await decideRemote(p,W):await decideAI(p,W);await W(0);apply(p,a);turn(-1);await W(Math.max(TT(600,250),talkLeft()+150))}
  i=(i+1)%5}}

async function collect(W){const any=P.some(p=>p.bet);if(any){evt({t:'col',bs:P.filter(p=>p.bet).map(p=>p.i)});sfx2('chipSlide');P.forEach(p=>{if(p.bet)chipFly($('npb'+p.i),$('nppot'),2)});await W(TT(450,250))}P.forEach(p=>{p.bet=0;p.acted=false;paint(p)});cur=0;minR=T.bb}

async function dealBoard(n,W){const slots=$('npboard').children;for(let k=0;k<n;k++){const c=deck.pop();board.push(c);const sl=slots[board.length-1];await flyCard(sl,c,true,W);const d=cardDiv(c,true);sl.appendChild(d);await flipIn(d,c);await W(TT(90,40))}myInfo()}

let deck=[];
async function hand(){const g=gen;const W=async ms=>{if(ms)await sleep(ms);if(g!==gen)throw ABORT};
 if(TOUR){TOUR.hands++;const lv=Math.min(TLV.length-1,Math.floor((TOUR.hands-1)/5));if(lv!==TOUR.lvl){TOUR.lvl=lv;T.sb=TLV[lv][0];T.bb=TLV[lv][1];DL.say('블라인드가 올라갑니다!');msg(`레벨 ${lv+1}`,`블라인드 ${T.sb}/${T.bb}`);setTimeout(()=>msg(''),1500);await W(1200)}tourLabel()}
 inHand=true;handNo++;board=[];pot=0;cur=0;minR=T.bb;
 deck=[];for(let c=0;c<52;c++)deck.push(c);for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 if(MP&&MP.role==='host'){const g=P[MP.G];if(MP.rebuy>0){g.stack+=MP.rebuy;MP.rebuy=0;g.out=false;MP.wto=0}if(MP.gone){g.out=true;g.stack=0}}
 [...$('npboard').children].forEach(s=>s.innerHTML='');P.forEach(p=>{p.hole=[];p.shown=false;p.sdT='';p.win=false;p.folded=false;p.allin=false;p.bet=0;p.total=0;p.acted=false;p.inh=p.stack>0&&!p.out;const e=sEl(p.i);e.classList.remove('win','fold','turn');e.querySelector('.nphole').innerHTML='';e.querySelector('.npsd').className='npsd';paint(p)});
 paintPot();msg('');
 btn=nextIdx(btn,p=>p.inh);placeDB();HID=false;P.forEach(p=>{p.up=new Set();p.rz=0});$('npboard').firstElementChild.classList.remove('jk');document.querySelectorAll('#np .npbmb').forEach(b=>b.innerHTML='');
 P.forEach(p=>{if(p.inh){put(p,T.sb);act(p,'앤티 '+short(T.sb))}});sfx2('chip',4);if(handNo===1||Math.random()<.35)DL.say(pick(['카드 넉 장 나갑니다~','뉴포커 시작할게요~','폭탄 카드 기대하세요~']));saveStk();
 await W(TT(500,250));await collect(W);
 const dealTo=async(p,up,hid)=>{const c=deck.pop();p.hole.push(c);if(up)p.up.add(c);const h=sEl(p.i).querySelector('.nphole');const d=cardDiv(c,true);if(hid)d.classList.add('hid');d.style.visibility='hidden';h.appendChild(d);await flyCard(d,c,true,W);snap();d.style.visibility='';if(p.i===0||up){d.dataset.up=1;if(up&&p.i===0)d.classList.add('pub');await flipIn(d,c)}};
 for(let r=0;r<4;r++)for(let k=1;k<=5;k++){const p=P[(btn+k)%5];if(!p.inh)continue;await dealTo(p,false,false)}
 await W(250);
 /* 1) 4장 중 1장 버리기 */
 NPCH='카드 4장 · 1장 버리기';myInfo();DL.say('버릴 카드 한 장을 골라주세요~');await W(TT(400,200));
 {const myD=P[0].inh?pickDiscard():Promise.resolve(-1);const rD=P.filter(p=>p.inh&&p.remote).map(p=>discardRemote(p,W,'d').then(i=>{p.dx=i}));
  for(const p of P){if(p.inh&&p.i&&!p.remote)p.dx=aiDiscard(p.hole)}const md=await myD;if(P[0].inh)P[0].dx=md;await Promise.all(rD);
  for(const p of P){if(!p.inh)continue;const ds=[...sEl(p.i).querySelector('.nphole').querySelectorAll('.npc')],d=ds[p.dx];if(d)d.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-120%) rotate(25deg)',opacity:0}],{duration:350,fill:'forwards'}).onfinish=()=>d.remove();p.hole.splice(p.dx,1);if(p.i)act(p,'버리기')}
  sfx2('cardSlide');snap();await W(TT(500,250))}
 /* 2) 3장 중 1장 오픈 */
 NPCH='카드 3장 · 1장 오픈';myInfo();DL.say('보여줄 카드 한 장을 골라주세요~');await W(TT(400,200));
 {const myO=P[0].inh?pickOpen():Promise.resolve(-1);const rO=P.filter(p=>p.inh&&p.remote).map(p=>discardRemote(p,W,'o').then(i=>{p.ox=i}));
  for(const p of P){if(p.inh&&p.i&&!p.remote)p.ox=aiOpen(p.hole)}const mo=await myO;if(P[0].inh)P[0].ox=mo;await Promise.all(rO);
  for(const p of P){if(!p.inh)continue;const c=p.hole[p.ox];p.up.add(c);const d=[...sEl(p.i).querySelector('.nphole').querySelectorAll('.npc')][p.ox];if(d){d.dataset.up=1;if(p.i)flipIn(d,c);else d.classList.add('pub')}}
  sfx('flip');snap();await W(TT(500,250))}
 NPCH='';myInfo();
 /* 4·5·6구 오픈, 7구 폭탄(공유), 8구 히든 */
 const boss=()=>{let bi=-1,bs=-1;for(let k=1;k<=5;k++){const p=P[(btn+k)%5];if(!p.inh||p.folded)continue;const sc=evJ([...p.up,...board]).sc;if(sc>bs){bs=sc;bi=p.i}}return bi};
 const ST=T.six?['6구','폭탄','히든']:['5구','6구','폭탄','히든'];
 for(let si=0;si<ST.length;si++){const s=T.six?si+1:si;stage=ST[si];RAISES=0;RCAP=si===0?1:2;P.forEach(p=>{p.chk=false;p.rz=0});
  if(si)await collect(W);if(live().length<=1)break;
  if(s===0||(T.six&&s===1)){DL.say(T.six?'4구, 5구, 6구 나갑니다~':'4구, 5구 나갑니다~');await W(TT(500,200));for(let r=0;r<(T.six?3:2);r++)for(let k=1;k<=5;k++){const p=P[(btn+k)%5];if(p.inh&&!p.folded)await dealTo(p,true,false)}}
  else if(s===1){DL.say('6구 오픈!');await W(TT(500,200));for(let k=1;k<=5;k++){const p=P[(btn+k)%5];if(p.inh&&!p.folded)await dealTo(p,true,false)}}
  else if(s===2){const jk=!!window.__npjk||Math.random()<.12;const c=jk?52:deck.pop();DL.say(jk?'조커 카드 등장!! 모두에게 최고의 카드예요!':'폭탄 카드! 모두 같이 쓰는 카드예요~');await W(Math.max(TT(700,300),talkLeft()+100));
   board.push(c);const sl=$('npboard').firstElementChild;await flyCard(sl,c,true,W);const d=cardDiv(c,true);sl.appendChild(d);await flipIn(d,c);showBomb();if(jk){sl.classList.add('jk');try{api().sfx('jp')}catch(e){}try{api().heartRain&&api().heartRain(16)}catch(e){}}else sfx2('drum');snap()}
  else{HID=true;DL.say('마지막 히든 카드~');await W(TT(500,200));for(let k=1;k<=5;k++){const p=P[(btn+k)%5];if(p.inh&&!p.folded)await dealTo(p,false,true)}}
  myInfo();await W(TT(250,100));
  if(live().filter(p=>!p.allin).length>=2){const b=boss();if(b>=0){const bp=P[b];act(bp,'보스','');}await betRound(b>=0?b:nextIdx(btn,p=>p.inh&&!p.folded),W)}
  if(live().length<=1)break}
 await collect(W);
 const lv=live();
 if(lv.length===1){const w=lv[0];await award([{amt:pot,el:[w]}],W,false)}
 else{
  DL.say('쇼다운! 카드 오픈할게요~');lv.forEach(p=>{if(!p.i)p.shown=true});for(const p of lv)if(p.i)await reveal(p);
  lv.forEach(p=>{const e=evJ([...p.hole,...board]);p.ev=e;const sd=sEl(p.i).querySelector('.npsd');sd.textContent=p.sdT=e.cat===9?'로열 플러시':hname(e);sd.classList.add('on')});snap();
  await W(TT(700,300));
  await award(pots(),W,true)}
 inHand=false;if(TOUR){const r=tourCheck();if(r){P.forEach(paint);await W(1600);await tourEnd(r);throw ABORT}}
 if(!TOUR&&!(MP&&MP.role==='guest')&&P[0].total)STATS.bet('np',P[0].total);P.forEach(paint);saveStk();
 for(const p of P){if(p.i&&p.ai&&!TOUR&&p.stack<=0&&!p.remote){const old=p.ai,oci=p.ci;const used=new Set(P.filter(q=>q.ai).map(q=>q.ci));const free=AIP().map((_,x)=>x).filter(x=>!used.has(x));const ci=free.length?pick(free):oci;
  act(p,'털렸다… 퇴장','f');try{api().speak(K().tagL(pick(['다 잃었다… 다음에 봐','오늘은 여기까지','으앙 털렸어']),old.tag),'ai'+oci)}catch(e){}evt({t:'act',s:p.i,txt:'퇴장…'});
  await W(TT(1500,800));seatAI(p,ci);p.stack=Math.round(T.buy*(.7+Math.random()*1.1)/T.bb)*T.bb;paint(p);act(p,'새로 입장!','c');DL.say(`${p.nm} 님이 새로 앉았어요~`);
  try{api().speak(K().tagL(pick(['안녕! 나도 껴줘','잘 부탁해~','한 판 붙자!']),p.ai.tag),'ai'+ci)}catch(e){}snap();await W(TT(900,400))}}
 await W(TT(2600,1400))}

function pots(){const ins=P.filter(p=>p.inh&&p.total>0);const lv=[...new Set(ins.map(p=>p.total))].sort((a,b)=>a-b);let prev=0;const out=[];
 for(const L of lv){let amt=0;for(const p of ins)amt+=Math.min(p.total,L)-Math.min(p.total,prev);const el=live().filter(p=>p.total>=L);if(!el.length&&out.length)out[out.length-1].amt+=amt;else out.push({amt,el:el.length?el:live()});prev=L}
 return out}
async function reveal(p){p.shown=true;snap();const h=sEl(p.i).querySelector('.nphole');const ds=h.querySelectorAll('.npc');for(let k=0;k<ds.length;k++){if(ds[k].dataset.up)continue;ds[k].dataset.up=1;await flipIn(ds[k],p.hole[k])}}

async function award(list,W,sd){let meWon=0,best=null;const gain=new Map(),winS=new Set();let mainWs=null;
 for(let k=0;k<list.length;k++){const pt=list[k];if(!pt.amt)continue;let ws=pt.el;
  const ret=k&&ws.length===1&&P.filter(p=>p.inh&&p.total>=ws[0].total).length===1;
  if(!ret&&sd&&ws.length>1){const top=Math.max(...ws.map(p=>p.ev.sc));ws=ws.filter(p=>p.ev.sc===top)}
  const share=Math.floor(pt.amt/ws.length)||0;let rem=pt.amt-share*ws.length;
  ws.forEach(w=>{gain.set(w,(gain.get(w)||0)+share+(rem>0?rem:0));rem=0;if(!ret)winS.add(w)});if(!mainWs&&!ret)mainWs=ws}
 const wl=[...winS];if(!wl.length)gain.forEach((v,w)=>wl.push(w));
 gain.forEach((v,w)=>{w.stack+=v;if(w.i===0)meWon+=v;chipFly($('nppot'),sEl(w.i).querySelector('.npbox'),winS.has(w)?8:3);paint(w)});
 wl.forEach(w=>{sEl(w.i).classList.add('win');w.win=true;best=w});evt({t:'win',ws:[...gain.keys()].map(w=>w.i)});snap();
 const ws=mainWs||wl;
 if(sd&&ws[0]&&ws[0].ev){const all=[...ws[0].hole,...board];const u=new Set(usedJ(all,ws[0].ev));document.querySelectorAll('#npboard .npc').forEach(el=>{el.classList.toggle('use',u.has(+el.dataset.c));el.classList.toggle('dim',!u.has(+el.dataset.c))});
  ws.forEach(w=>sEl(w.i).querySelectorAll('.nphole .npc').forEach(el=>el.classList.toggle('use',new Set(usedJ([...w.hole,...board],w.ev)).has(+el.dataset.c))))}
 const nm=wl.map(w=>sEl(w.i).querySelector('b').textContent).join(', ');const hn=sd&&ws[0]&&ws[0].ev?(ws[0].ev.cat===9?'로열 플러시':hname(ws[0].ev)):'';
 const tot=wl.reduce((a,w)=>a+(gain.get(w)||0),0);
 {const hu=wl.find(w=>!w.ai);const hn2=hu?(hu.i===0?myName():hu.nm):'';DL.say(hu?pick([`${hn2} 승리! 축하해~`,`와~ ${hn2}이가 가져갑니다!`,`역시 우리 ${hn2}이!`]):`${nm} 님 승리입니다`,true)}
 if(MP&&MP.role==='host'){const g=P[MP.G];if(gain.get(g)&&g.ev&&g.ev.cat>=6)evt({t:'big',cat:g.ev.cat,amt:gain.get(g)})}
 msg(`${nm} 승리!`,'+'+fmt(tot)+(hn?' · '+hn:''));pot=0;paintPot();
 sfx(wl.some(w=>!w.i)?'chaching':'coin');try{api().sfx('chipStack')}catch(x){}await W(TT(1900,1000));
 pot=0;paintPot();
 if(meWon&&!TOUR){STATS.win('np',meWon);STATS.ev('npwin',P[0].ev&&!P[0].folded?P[0].ev.cat:-1)}
 if(meWon){const e=P[0].ev;const L=window.LOVE||{};const her=L.her||'소현';
  if(e&&e.cat>=6){api().announce(e.cat===10?'FIVE OF A KIND':e.cat===9?'ROYAL FLUSH':e.cat===8?'STRAIGHT FLUSH':e.cat===7?'FOUR OF A KIND':'FULL HOUSE',`+${fmt(meWon)}`,'gold');setTimeout(()=>DL.say(e.cat===9?'세상에, 로열 플러시예요!!':e.cat===8?'와~ 스트레이트 플러시!':e.cat===7?'포카드! 대박이다~':'풀하우스! 멋지다 소현아~'),900);try{api().heartRain&&api().heartRain()}catch(x){}}
  sfx('jjr')}
 else if(best&&best.ai&&Math.random()<.5)setTimeout(()=>{const t=K().tagL(pick(best.ai.chat.win),best.ai.tag);say(best,t);try{api().speak(t,'ai'+best.ci)}catch(e){}},1200);
 if(!meWon&&P[0].inh&&!P[0].folded)try{api().sfx('lose')}catch(e){}}

/* 같이하기: 방장 바이인 — 테이블/AI/손님 칩은 그대로 두고 방장 칩만 채움 */
function hostRebuy(){return new Promise(res=>{const amt=Math.min(T.buy,bal());msg('방장 바이인 대기중…','잠깐만 기다려 주세요');
 modal(`<h3>칩이 다 떨어졌어요!</h3><div class="nptb"><button id="mprb" style="background:linear-gradient(#3ad06a,#1a8a3a)" ${amt<T.bb*20?'disabled':''}>다시 바이인<small>${short(amt)}</small></button></div><button class="npx" id="npx">나가기</button>`);
 $('npx').onclick=()=>{unmodal();close();res(false)};
 $('mprb').onclick=()=>{const b=$('mprb');if(b.disabled)return;b.disabled=true;setBal(bal()-amt);P[0].stack=amt;P[0].out=false;paint(P[0]);saveStk();unmodal();msg('방장 바이인 완료!','다음 판 시작해요');res(true)}})}
/* 같이하기: 손님 칩이 0이면 손님이 바이인할 때까지 기다림 */
async function waitGuest(g){const q=P[MP.G];if(!MP.live||MP.gone||q.stack>0||MP.rebuy>0||MP.wto)return;const t0=Date.now();
 msg(`${MP.other.name} 바이인 대기중…`,'다시 바이인하면 바로 시작해요');
 while(g===gen&&MP&&!MP.gone&&MP.rebuy<=0&&q.stack<=0&&Date.now()-t0<120000)await sleep(250);
 if(MP&&MP.rebuy>0){q.stack+=MP.rebuy;MP.rebuy=0;q.out=false;MP.wto=0;paint(q);msg(`${MP.other.name} 바이인 완료!`,'다음 판 시작해요');await sleep(900)}
 else if(MP&&!MP.gone&&q.stack<=0){q.out=true;MP.wto=1;msg('')}}
async function loop(){const g=gen;try{while(g===gen){
  if(TOUR&&P[0].stack<=0)return;
  if(P[0].stack<=0){if(MP&&MP.role==='host'){if(!await hostRebuy()||g!==gen)return}else{const t=await buyModal(true);if(g!==gen)return;if(!t){close();return}await seat(t)}}
  if(MP&&MP.role==='host'){await waitGuest(g);if(g!==gen)return}
  if(P[0].stack<T.bb)P[0].stack=0;
  await hand()}}catch(e){if(e!==ABORT)console.error(e)}}

async function seat(t,restore=0){T=t;if(restore)P[0].stack=restore;else{const amt=Math.min(t.buy,bal());setBal(bal()-amt);P[0].stack=amt}$('npblind').textContent=`${t.name} · 앤티 ${short(t.sb)}`;
 const ai=AIP(),SEL=pickSeats();for(let i=1;i<5;i++){const p=P[i];p.ci=SEL[i-1];p.stack=Math.round(t.buy*(.7+Math.random()*1.3)/t.bb)*t.bb;p.ai=ai[SEL[i-1]];p.remote=false;p.out=false;p.nm=ai[SEL[i-1]].name;p.ak='ai'+SEL[i-1];setSeatUI(i,p.nm,p.ak);Object.assign(p,{tight:ai[SEL[i-1]].tight,aggr:ai[SEL[i-1]].aggr,bluff:ai[SEL[i-1]].bluff})}
 P[0].nm=myName();P[0].ak=myAv();P[0].vo=myVo();setSeatUI(0,P[0].nm,P[0].ak);
 if(MP&&MP.role==='host'){const g=P[MP.G];g.ai=null;g.remote=true;g.nm=MP.other.name;g.ak=MP.other.av;g.vo=MP.other.vo;g.stack=MP.other.buy;setSeatUI(MP.G,g.nm,g.ak)}
 P.forEach(paint);saveStk()}

function tryClose(){const p=P[0];if(TOUR&&!tryClose.tq){tryClose.tq=1;api().toast('한 번 더 누르면 토너먼트를 포기해요 (참가비 환불 없음)');setTimeout(()=>tryClose.tq=0,2200);return}tryClose.tq=0;if(TOUR){close();return}if(MP&&MP.role==='guest'&&!(inHand&&p.inh&&!p.folded)){close();return}if(inHand&&p.inh&&!p.folded){
  if(meWait){if(!tryClose.ok){tryClose.ok=1;api().toast('한 번 더 누르면 폴드하고 나가요');setTimeout(()=>tryClose.ok=0,2000);return}tryClose.ok=0;meAct({t:'fold'})}
  else{if(!tryClose.ok2){tryClose.ok2=1;api().toast('한 번 더 누르면 다이하고 나가요 (남은 칩은 돌려받아요)');setTimeout(()=>tryClose.ok2=0,2200);return}tryClose.ok2=0;p.folded=true}}
 close()}

async function open(){A=window.TL_API;if(!A)return;if(!ui)build();MP=null;TOUR=null;mpUI();refundMP();ui.classList.add('on');document.body.classList.add('npon');try{A.AUDIO.play('bj')}catch(e){}
 try{window.TLApp&&TLApp.orient('landscape')}catch(e){}
 $('npbal').textContent=fmt(bal());$('npsnd').textContent=A.AUDIO.st.sfx?'소리':'무음';gen++;
 if(!P.length)P=[0,1,2,3,4].map(i=>({i,stack:0,hole:[],ai:null,tight:.5,aggr:.5,bluff:.2}));
 const S=A.S;if(S.npStack>0)await seat(TABLES.find(t=>t.id===S.npTable)||TABLES[0],S.npStack);
 else{P[0].stack=0;P.forEach(paint);const t=await buyModal(false,true);if(!t){close();return}if(t.id==='tour'){startTour();return}await seat(t)}
 msg('텍사스 홀덤','내 패와 족보가 왼쪽 아래에 실시간으로 떠요!');setTimeout(()=>msg(''),2200);setTimeout(()=>DL.say(`어서 와 ${(window.LOVE||{}).her||'소현'}아~ 오늘 딜러는 나야!`),500);
 [...$('npboard').children].forEach(s=>s.innerHTML='');myInfo();
 loop()}
function close(){if(!ui)return;gen++;mpEnd();if(meWait){const f=meWait;meWait=null;f({t:'fold'})}inHand=false;
 if(P[0]&&P[0].stack>0){if(!TOUR)setBal(bal()+P[0].stack);P[0].stack=0}TOUR=null;api().S.npStack=0;api().save();
 $('npctl').classList.add('off');$('nprp').classList.remove('on');$('npmodal').classList.remove('on');ui.classList.remove('on');document.body.classList.remove('npon');
 try{A.AUDIO.play('lobby')}catch(e){}A.renderBal&&A.renderBal()}

/* ================= 홀덤 토너먼트 ================= */
const TOUR_T={id:'tour',name:'🏆 토너먼트',sb:10,bb:20,buy:50000,col:'#e0357e'};
const TPRIZE={1:150000,2:70000,3:30000};
const TLV=[[10,20],[15,30],[25,50],[50,100],[75,150],[100,200],[150,300],[200,400],[300,600],[500,1000],[800,1600],[1000,2000],[1500,3000]];
const TROPHY=(c1,c2,c3)=>`<svg viewBox="0 0 120 130" style="width:clamp(56px,11cqw,110px);display:block;margin:0 auto"><defs><linearGradient id="trg${c2.slice(1)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient></defs>
<path d="M28 18H10q-2 24 22 30M92 18h18q2 24-22 30" fill="none" stroke="${c2}" stroke-width="7"/><path d="M26 10h68v22q0 34-34 40Q26 66 26 32z" fill="url(#trg${c2.slice(1)})" stroke="#fff" stroke-width="3"/>
<path d="M60 22l5 10 11 1.6-8 7.8 2 11-10-5.2-10 5.2 2-11-8-7.8 11-1.6z" fill="#fff" opacity=".9"/><rect x="52" y="72" width="16" height="18" fill="${c2}"/><path d="M34 90h52l6 18H28z" fill="url(#trg${c2.slice(1)})" stroke="#fff" stroke-width="3"/>
<path d="M18 112h84v12H18z" fill="#ff5fa2" stroke="#fff" stroke-width="2.5"/><path d="M40 28q4-10 14-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
function tourLabel(){if(!TOUR)return;const al=P.filter(p=>!p.out&&p.stack>0).length;$('npblind').textContent=`토너먼트 Lv${TOUR.lvl+1} · 블라인드 ${T.sb}/${T.bb} · 남은 ${al}명`}
function startTour(){const e=TOUR_T.buy;if(bal()<e){api().toast('참가비가 부족해요');close();return}
 setBal(bal()-e);STATS.bet('tour',e);TOUR={lvl:0,hands:0,out:0};T=Object.assign({},TOUR_T,{sb:TLV[0][0],bb:TLV[0][1]});
 const ai=AIP(),SEL=pickSeats();P.forEach(p=>{p.stack=1500;p.out=false;p.hole=[];p.inh=false;p.folded=false;sEl(p.i).classList.remove('win','fold','out');sEl(p.i).querySelector('.nphole').innerHTML='';sEl(p.i).querySelector('.npsd').className='npsd'});
 for(let i=1;i<5;i++){const p=P[i];p.ci=SEL[i-1];p.ai=ai[SEL[i-1]];p.remote=false;p.nm=ai[SEL[i-1]].name;p.ak='ai'+SEL[i-1];setSeatUI(i,p.nm,p.ak);Object.assign(p,{tight:ai[SEL[i-1]].tight,aggr:ai[SEL[i-1]].aggr,bluff:ai[SEL[i-1]].bluff})}
 P[0].nm=myName();P[0].ak=myAv();P[0].vo=myVo();setSeatUI(0,P[0].nm,P[0].ak);P.forEach(paint);tourLabel();
 [...$('npboard').children].forEach(s=>s.innerHTML='');myInfo();pot=0;paintPot();
 msg('🏆 홀덤 토너먼트','칩 1,500으로 시작 · 5판마다 블라인드 상승 · 마지막까지 살아남기!');setTimeout(()=>msg(''),2600);
 setTimeout(()=>DL.say(`토너먼트 시작! ${myName()} 우승 가보자~`),600);gen++;setTimeout(loop,1800)}
function tourCheck(){const busted=P.filter(p=>!p.out&&p.stack<=0);const aliveAfter=P.filter(p=>!p.out&&p.stack>0).length;
 busted.forEach(p=>{p.out=true;p.place=aliveAfter+1;if(p.i){act(p,'탈락!','f');try{api().speak(K().tagL('탈락이야',p.ai.tag),'ai'+p.ci)}catch(e){}}});
 if(busted.length){tourLabel();if(!P[0].out&&aliveAfter>1)setTimeout(()=>DL.say(`${busted.map(p=>p.nm).join(', ')} 탈락! 남은 인원 ${aliveAfter}명`),900)}
 if(P[0].out)return P[0].place;if(aliveAfter===1)return 1;return 0}
function tourEnd(place){return new Promise(res=>{const prize=TPRIZE[place]||0;if(prize){setBal(bal()+prize);STATS.win('tour',prize)}if(place===1)STATS.ev('tourwin');
 const cols={1:['#fff6b0','#f0b020','#a06a00'],2:['#ffffff','#c0c8d8','#6a7488'],3:['#ffd8b0','#d08a4a','#7a4a1a']}[place];
 if(place===1){api().announce('CHAMPION!',`+${fmt(prize)}`,'gold');try{api().heartRain(30)}catch(e){}sfx('jjr');DL.say(`우승이야! 역시 ${myName()}이 최고!`)}
 else if(prize){sfx('chaching');DL.say(`${place}등! 상금 받아가~`)}else{sfx('lose');DL.say('아쉽다~ 다음엔 우승하자!')}
 TOUR=null;inHand=false;P[0].stack=0;saveStk();
 $('npmin').innerHTML=`<h3 style="margin:0">${place===1?'우승!!':place+'등'}</h3>${cols?TROPHY(...cols):''}<p style="font-size:clamp(13px,2cqw,20px);margin:.6cqw 0">${place===1?'모든 상대를 물리쳤어요!':place<=3?'입상 축하해요!':'아쉽게 탈락했어요'}</p><div style="font:900 clamp(18px,3.4cqw,34px) Arial;color:#ffe04a">${prize?'+'+fmt(prize):'상금 없음'}</div>
 <div class="nptb" style="margin-top:1.2cqw"><button id="tagain" style="background:linear-gradient(#ff7ab8,#c0357e)" ${bal()<TOUR_T.buy?'disabled':''}>다시 도전<small>참가비 ${short(TOUR_T.buy)}</small></button></div><button class="npx" id="npx">나가기</button>`;
 $('npmodal').classList.add('on');
 $('tagain').onclick=()=>{$('npmodal').classList.remove('on');res();startTour()};$('npx').onclick=()=>{$('npmodal').classList.remove('on');res();close()}})}

/* ================= 같이하기 (2인 온라인) ================= */
const MPART=`<svg viewBox="0 0 160 110"><defs><linearGradient id="mpH1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb0d4"/><stop offset="1" stop-color="#ff4f99"/></linearGradient><linearGradient id="mpH2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8d0ff"/><stop offset="1" stop-color="#5a7aff"/></linearGradient></defs>
<rect x="18" y="26" width="46" height="68" rx="6" fill="#fff" stroke="#ccc" stroke-width="2" transform="rotate(-14 41 60)"/><rect x="96" y="26" width="46" height="68" rx="6" fill="#fff" stroke="#ccc" stroke-width="2" transform="rotate(14 119 60)"/>
<path d="M41 52c0-8-12-8-12 0 0 7 12 13 12 17 0-4 12-10 12-17 0-8-12-8-12 0z" fill="url(#mpH2)" transform="rotate(-14 41 60)"/><path d="M119 52c0-8-12-8-12 0 0 7 12 13 12 17 0-4 12-10 12-17 0-8-12-8-12 0z" fill="url(#mpH1)" transform="rotate(14 119 60)"/>
<path d="M80 30c0-14-22-14-22 0 0 13 22 23 22 31 0-8 22-18 22-31 0-14-22-14-22 0z" fill="url(#mpH1)" stroke="#fff" stroke-width="3"/><path d="M66 26q4-6 10-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
<path d="M80 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M140 12l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#fff"/></svg>`;

const NM=()=>window.NET;
const myName=()=>MP?MP.me.name:((window.LOVE||{}).her||'소현');
const myAv=()=>MP?MP.me.av:'her';
const myVo=()=>MP?MP.me.vo:'her';
const who=n=>n==='태율'?{name:'태율',av:'ty',vo:'dealer'}:{name:n||'소현',av:'her',vo:'her'};
const RP=()=>'rooms/'+MP.code;
/* 네트워크 묶음 전송: 이벤트+상태를 40ms마다 한 번에, 순서대로 */
let NQ={},NQt=0,NQbusy=null;
function nq(k,v){NQ[k]=v;if(!NQt)NQt=setTimeout(nflush,25)}
async function nflush(){NQt=0;if(NQbusy){await NQbusy}if(!MP||MP.role!=='host'){NQ={};return}const b=NQ;NQ={};if(!Object.keys(b).length)return;
 NQbusy=NM().req('PATCH',RP(),b).catch(()=>{}).finally(()=>{NQbusy=null});await NQbusy;if(Object.keys(NQ).length&&!NQt)NQt=setTimeout(nflush,0)}
function evt(o){if(!MP||MP.role!=='host')return;const n=++MP.evN;nq('ev/'+n,o)}
function snap(){if(!MP||MP.role!=='host'||!MP.live)return;clearTimeout(snap.t);snap.t=setTimeout(()=>{
 const st={rz:RAISES,hd:HID?1:0,hid:handNo,pot,cur,minR,btn,turn:turnI,board:board.slice(),inHand,T:T.id,blind:$('npblind').textContent,msg:MP.msg||null,need:MP.need||null,
  ps:P.map(p=>({n:p.i===0?myName():p.nm,a:p.i===0?myAv():p.ak,s:p.stack,b:p.bet||0,f:!!p.folded,al:!!p.allin,o:!!p.out,h:!!p.inh,sd:p.sdT||'',w:!!p.win,k:!!p.chk,
   u:p.up?[...p.up]:[],c:(!p.hole||!p.hole.length||(p.folded&&p.i!==MP.G))?[]:(p.i===MP.G||p.shown)?p.hole.slice():p.hole.map(c=>p.up&&p.up.has(c)?c:-1)}))};
 nq('st',st)},30)}
async function discardRemote(p,W,kind='d'){const n=++MP.needN;MP.need={s:p.i,n,d:kind};snap();const t0=Date.now();
 while(true){await W(50);const ga=MP.m&&MP.m.ga;if(ga&&ga.n===n&&ga.a&&ga.a.dx!==undefined){MP.need=null;snap();return Math.max(0,Math.min(p.hole.length-1,+ga.a.dx||0))}
  if(MP.gone||Date.now()-t0>25000){MP.need=null;snap();return kind==='o'?aiOpen(p.hole):aiDiscard(p.hole)}}}
async function decideRemote(p,W){const n=++MP.needN;MP.need={s:p.i,n};snap();const t0=Date.now();
 while(true){await W(50);const ga=MP.m&&MP.m.ga;if(ga&&ga.n===n){MP.need=null;snap();return ga.a}
  if(MP.gone||Date.now()-t0>60000){MP.need=null;snap();return cur-p.bet>0?{t:'fold'}:{t:'check'}}}}
function mpUI(){const on=!!MP;$('npheart').style.display=on?'':'none';$('nprk').style.display=on&&innerWidth<700?'none':''}
function refundMP(){const S=api().S;if(S.mpStack>0){setBal(bal()+S.mpStack);S.mpStack=0;api().save()}}
function refund(){const S=api().S;if(S.npStack>0){setBal(bal()+S.npStack);S.npStack=0;api().save()}if(S.mpStack>0){setBal(bal()+S.mpStack);S.mpStack=0;api().save()}}
function mpEnd(){if(!MP)return;const m=MP;MP=null;NM().stop();
 if(m.role==='host')NM().req('DELETE','rooms/'+m.code).catch(()=>{});
 else{NM().req('PUT','rooms/'+m.code+'/guest/left',true).catch(()=>{});const S=api().S;const s=m.myStack||0;if(s>0){setBal(bal()+s)}S.mpStack=0;api().save();P[0].stack=0}
 mpUI()}
function sendHeart(){if(!MP)return;STATS.ev('heart');NM().req('PUT',RP()+'/heart',{n:Date.now(),from:MP.me.name}).catch(()=>{});try{api().heartRain(8)}catch(e){}api().toast('♥ 보냈어요!',900)}
let lastHeart=0;
function onHeart(hh){if(!hh||hh.n===lastHeart)return;const first=!lastHeart;lastHeart=hh.n;if(first&&Date.now()-hh.n>8000)return;if(hh.from===MP.me.name)return;
 try{api().heartRain(24)}catch(e){}msgFlash(`♥ ${hh.from}이가 사랑한대요 ♥`);try{api().speak(`${hh.from}이가 사랑한대요~`,'ann')}catch(e){}}
function msgFlash(t){const m=$('npmsg');const was=m.innerHTML,on=m.classList.contains('on');msg(t,'');setTimeout(()=>{if($('npmsg').textContent.startsWith('♥'))msg('')},2200)}
function modal(html){$('npmin').innerHTML=html;$('npmodal').classList.add('on')}
const unmodal=()=>$('npmodal').classList.remove('on');

function mpPrep(){A=window.TL_API;if(!A)return false;if(!ui)build();ui.classList.add('on');document.body.classList.add('npon');try{A.AUDIO.play('bj')}catch(e){}
 try{window.TLApp&&TLApp.orient('landscape')}catch(e){}refund();gen++;MP=null;mpUI();
 $('npbal').textContent=fmt(bal());if(!P.length)P=[0,1,2,3,4].map(i=>({i,stack:0,hole:[],ai:null,tight:.5,aggr:.5,bluff:.2}));
 [...$('npboard').children].forEach(s=>s.innerHTML='');P.forEach(p=>{p.hole=[];p.inh=false;p.folded=false;sEl(p.i).querySelector('.nphole').innerHTML=''});myInfo();return true}
async function hostMP(me){if(!mpPrep())return;hostFlow(me)}
async function joinMP(me,code,room){if(!mpPrep())return;
  const t=TABLES.find(x=>x.id===room.host.t)||TABLES[0];if(bal()<t.bb*20){api().toast('코인이 부족해요');close();return}
  const buy=Math.min(t.buy,bal());setBal(bal()-buy);T=t;
  MP={role:'guest',code,G:3,me:who(me),other:who(room.host.name),hid:-1,evN:0,ans:0,myStack:buy,boardN:0};api().S.mpStack=buy;api().save();mpUI();
  await NM().req('PUT',RP()+'/guest',{name:me,buy,at:Date.now()});
  STATS.ev('mp');$('npblind').textContent=`${t.name} · 앤티 ${short(t.sb)}`;msg('뉴포커 같이하기 입장!',`${MP.other.name}이가 시작하길 기다리는 중…`);
  NM().listen(RP(),guestOn)}
async function openMP(){A=window.TL_API;if(!A)return;if(!ui)build();ui.classList.add('on');document.body.classList.add('npon');try{A.AUDIO.play('bj')}catch(e){}
 try{window.TLApp&&TLApp.orient('landscape')}catch(e){}refund();gen++;MP=null;mpUI();
 $('npbal').textContent=fmt(bal());if(!P.length)P=[0,1,2,3,4].map(i=>({i,stack:0,hole:[],ai:null,tight:.5,aggr:.5,bluff:.2}));
 [...$('npboard').children].forEach(s=>s.innerHTML='');P.forEach(p=>{p.hole=[];p.inh=false;p.folded=false;sEl(p.i).querySelector('.nphole').innerHTML=''});myInfo();
 if(!NM()||!NM().ok()){modal(`<h3>같이하기 준비 중</h3><p style="font-size:clamp(12px,1.8cqw,18px)">서버(Firebase) 주소가 아직 설정되지 않았어요.</p><button class="npx" id="npx">닫기</button>`);$('npx').onclick=()=>{unmodal();close()};return}
 const S=A.S;const nm=S.mpName||'';
 modal(`<h3>♥ 같이하기 · 2인 홀덤</h3><p style="font-size:clamp(11px,1.7cqw,17px);margin:0 0 1cqw">나는 누구?</p><div class="nptb" id="mpwho"><button data-n="소현" style="background:linear-gradient(#ff8ac0,#c0357e)${nm==='소현'?';outline:3px solid #fff':''}">소현</button><button data-n="태율" style="background:linear-gradient(#5a8aff,#2a3aa0)${nm==='태율'?';outline:3px solid #fff':''}">태율</button></div>
 <div class="nptb" style="margin-top:1.6cqw"><button id="mpmk" style="background:linear-gradient(#3ad06a,#1a8a3a)">방 만들기<small>코드를 상대에게 알려줘요</small></button><button id="mpjn" style="background:linear-gradient(#ffb03a,#c06a00)">방 들어가기<small>받은 코드 입력</small></button></div><button class="npx" id="npx">나가기</button>`);
 let me=nm;$('mpwho').onclick=e=>{const b=e.target.closest('button');if(!b)return;me=b.dataset.n;[...$('mpwho').children].forEach(x=>x.style.outline=x===b?'3px solid #fff':'none')};
 $('npx').onclick=()=>{unmodal();close()};
 $('mpmk').onclick=()=>{if(!me){api().toast('먼저 누구인지 골라주세요');return}S.mpName=me;api().save();
  modal(`<h3>어떤 게임?</h3><div class="nptb"><button id="mpghe" style="background:linear-gradient(#2a8a5a,#0a4a2a)">텍사스 홀덤<small>AI 3명 + 둘이서</small></button><button id="mpgbj" style="background:linear-gradient(#8a4ae0,#3a1a8a)">블랙잭<small>AI 3명 + 둘이서</small></button></div><button class="npx" id="npx">뒤로</button>`);
  $('npx').onclick=()=>{unmodal();openMP()};$('mpghe').onclick=()=>{unmodal();hostFlow(me)};$('mpgbj').onclick=()=>{unmodal();close();window.BJ&&BJ.hostMP(me)}};
 $('mpjn').onclick=()=>{if(!me){api().toast('먼저 누구인지 골라주세요');return}S.mpName=me;api().save();joinFlow(me)}}

async function hostFlow(me){const t=await buyModal(false);if(!t){close();return}
 const code=String(1000+Math.floor(Math.random()*9000));MP={role:'host',code,G:3,me:who(me),other:null,evN:0,needN:0,live:false,m:{},rebuy:0,gone:false};mpUI();
 try{await NM().req('PUT',RP(),{host:{name:me,t:t.id,g:'np',at:Date.now()}})}catch(e){modal(`<h3>연결 실패</h3><p>인터넷 연결을 확인해 주세요.</p><button class="npx" id="npx">닫기</button>`);$('npx').onclick=()=>{unmodal();close()};return}
 modal(`<h3>방 코드</h3><div style="font:900 clamp(36px,8cqw,80px) Arial;letter-spacing:.2em;color:#ffe04a;text-shadow:0 4px 0 #7a3a00">${code}</div><p style="font-size:clamp(11px,1.7cqw,17px)">상대 폰에서 <b>같이하기 → 방 들어가기</b>로 이 코드를 넣으면 시작해요</p><button class="npx" id="npx">취소</button>`);
 $('npx').onclick=()=>{unmodal();close()};
 let gr0=null;
 NM().listen(RP(),(path,m,gone)=>{if(!MP)return;MP.m=m;if(gone&&path==='/'){return}
  if(m.heart)onHeart(m.heart);
  if(m.gr&&m.gr.n!==gr0){if(gr0!==null||true){if(gr0!==m.gr.n&&MP.live&&!MP.rebuy&&P[MP.G].stack<=0)MP.rebuy=m.gr.amt||0}gr0=m.gr.n}
  if(m.guest&&m.guest.left&&MP.live&&!MP.gone){MP.gone=true;msgFlash(`${MP.other.name}이가 나갔어요`);const g=P[MP.G];if(!inHand){g.out=true;g.stack=0;paint(g)}}
  if(m.guest&&!m.guest.left&&!MP.live){MP.other=Object.assign(who(m.guest.name),{buy:m.guest.buy||0});MP.live=true;gr0=m.gr?m.gr.n:null;unmodal();startHost(t)}});
}
async function startHost(t){STATS.ev('mp');await seat(t);setSeatUI(0,myName(),myAv());msg('같이하기 시작!',`${MP.other.name} 입장 · 방 ${MP.code}`);setTimeout(()=>msg(''),2000);
 setTimeout(()=>DL.say(`${MP.me.name}, ${MP.other.name} 어서 와~ 둘이 한판 붙어볼까?`),400);snap();
 [...$('npboard').children].forEach(s=>s.innerHTML='');myInfo();loop()}

/* ---------- 게스트 ---------- */
const GV=s=>(s-MP.G+5)%5;   // 호스트 좌석 → 내 화면 좌석
async function joinFlow(me){modal(`<h3>방 코드 입력</h3><input id="mpcode" inputmode="numeric" maxlength="4" style="font:900 clamp(28px,6cqw,60px) Arial;width:6em;text-align:center;border-radius:1.4cqw;border:3px solid #ffd76a;background:#0008;color:#ffe04a;letter-spacing:.2em"><div class="nptb" style="margin-top:1.4cqw"><button id="mpgo" style="background:linear-gradient(#3ad06a,#1a8a3a)">입장</button></div><button class="npx" id="npx">취소</button>`);
 setTimeout(()=>$('mpcode').focus(),100);$('npx').onclick=()=>{unmodal();close()};
 $('mpgo').onclick=async()=>{const code=$('mpcode').value.trim();if(!/^\d{4}$/.test(code)){api().toast('숫자 4자리를 넣어주세요');return}
  let room=null;try{room=await NM().req('GET','rooms/'+code)}catch(e){api().toast('인터넷 연결을 확인해 주세요');return}
  if(!room||!room.host){api().toast('그 코드의 방이 없어요');return}if(room.guest&&!room.guest.left){api().toast('이미 다른 사람이 들어가 있어요');return}
  if(room.host.name===me){api().toast(`방장도 ${me}예요! 다른 사람을 골라주세요`);return}
  if(room.host.g==='bj'){unmodal();close();window.BJ&&BJ.joinMP(me,code,room);return}
  const t=TABLES.find(x=>x.id===room.host.t)||TABLES[0];if(bal()<t.bb*20){api().toast('코인이 부족해요');return}
  const buy=Math.min(t.buy,bal());setBal(bal()-buy);T=t;
  MP={role:'guest',code,G:3,me:who(me),other:who(room.host.name),hid:-1,evN:0,ans:0,myStack:buy,boardN:0};api().S.mpStack=buy;api().save();mpUI();
  await NM().req('PUT',RP()+'/guest',{name:me,buy,at:Date.now()});
  STATS.ev('mp');unmodal();$('npblind').textContent=`${t.name} · 앤티 ${short(t.sb)}`;msg('입장 완료!',`${MP.other.name}이가 시작하길 기다리는 중…`);
  NM().listen(RP(),guestOn)}}
/* 손님 화면: 새 카드가 딜러 쪽에서 날아오게 (순서대로) */
let gNext=0;
function gDeal(d,c){d.style.visibility='hidden';const now=performance.now();gNext=Math.max(now,gNext)+65;const delay=gNext-65-now;setTimeout(async()=>{if(!d.isConnected)return;const pt=$('nppot');const a=pt.getBoundingClientRect(),b=d.getBoundingClientRect();const im=document.createElement('img');im.src=api().U(K().BACK);im.style.cssText=`position:fixed;left:0;top:0;width:${b.width}px;height:${b.height}px;z-index:60;pointer-events:none;border-radius:6px;will-change:transform`;document.body.appendChild(im);
 sfx('flip');await im.animate([{transform:`translate(${a.left+a.width/2-b.width/2}px,${a.top}px) rotate(-30deg) scale(.5)`},{transform:`translate(${b.left}px,${b.top}px) rotate(0) scale(1)`}],{duration:240,easing:'cubic-bezier(.2,.8,.3,1)'}).finished.catch(()=>{});im.remove();d.style.visibility='';if(c>=0)flipIn(d,c)},Math.max(0,delay))}
let gBusy=Promise.resolve();
function guestOn(path,m,gone){if(!MP||MP.role!=='guest')return;
 if(gone||(path==='/'&&!m.host)){msg('방이 닫혔어요','');setTimeout(()=>close(),1600);return}
 if(path==='#err')return;
 if(m.heart)onHeart(m.heart);
 const ev=m.ev||{};const mx=Math.max(0,...Object.keys(ev).map(Number).filter(n=>n>0));
 for(let g=0;g<500;g++){if(ev[MP.evN+1]){MP.gapT=0;const e=ev[++MP.evN];try{gEv(e)}catch(x){console.error(x)}continue}
  if(mx>MP.evN){if(!MP.gapT)MP.gapT=Date.now();if(Date.now()-MP.gapT>500){MP.evN++;MP.gapT=0;continue}}break}
 if(m.st&&(path==='/'||path.startsWith('/st'))){MP.pst=m.st;if(!MP.rq)MP.rq=requestAnimationFrame(()=>{if(!MP)return;MP.rq=0;gRender(MP.pst)})}}
function gEv(e){const v=GV(e.s||0);const p=P[v];
 if(e.t==='act'){if(!p)return;const a=sEl(v).querySelector('.npact');a.textContent=e.txt;a.className='npact on '+(e.cls||'');clearTimeout(a._t);a._t=setTimeout(()=>a.classList.remove('on'),1600);
  if(/콜|올인|레이즈|베팅|삥|따당|쿼터|하프|앤티/.test(e.txt))sfx2('chip',2);else if(e.txt==='체크')sfx('tick');else if(e.txt==='다이')sfx('fail')}
 else if(e.t==='vo'){if(e.sb){const a=sEl(v).querySelector('.npact');a.textContent=e.txt;a.className='npact on';clearTimeout(a._t);a._t=setTimeout(()=>a.classList.remove('on'),1600)}try{api().speak(e.txt,e.vo)}catch(x){}}
 else if(e.t==='dl'){DL.say(e.txt)}
 else if(e.t==='col'){sfx2('chipSlide');(e.bs||[]).forEach(s=>chipFly($('npb'+GV(s)),$('nppot'),2))}
 else if(e.t==='win'){const mine=(e.ws||[]).includes(MP.G);(e.ws||[]).forEach(s=>chipFly($('nppot'),sEl(GV(s)).querySelector('.npbox'),6));sfx(mine?'chaching':'coin');sfx2('chipStack');if(mine)sfx('jjr')}
 else if(e.t==='big'){api().announce(e.cat===9?'ROYAL FLUSH':e.cat===8?'STRAIGHT FLUSH':e.cat===7?'FOUR OF A KIND':'FULL HOUSE','+'+fmt(e.amt),'gold');try{api().heartRain()}catch(x){}}}
const arr=x=>Array.isArray(x)?x:x&&typeof x==='object'?Object.keys(x).sort((a,b)=>a-b).map(k=>x[k]):[];
function gRender(st){
 T=TABLES.find(t=>t.id===st.T)||T;RAISES=st.rz||0;HID=!!st.hd;pot=st.pot||0;cur=st.cur||0;minR=st.minR||T.bb;inHand=!!st.inHand;$('npblind').textContent=st.blind||'';
 const newHand=st.hid!==MP.hid;if(newHand){MP.hid=st.hid;MP.boardN=0;board=[];[...$('npboard').children].forEach(s=>s.innerHTML='');P.forEach(p=>{p.rc=[];sEl(p.i).querySelector('.nphole').innerHTML='';sEl(p.i).classList.remove('win');sEl(p.i).querySelector('.npsd').className='npsd'})}
 const ps=arr(st.ps);
 ps.forEach((q,s)=>{if(!q)return;const v=GV(s),p=P[v];p.nm=q.n;p.stack=q.s||0;p.bet=q.b||0;p.folded=!!q.f;p.allin=!!q.al;p.out=!!q.o;p.inh=!!q.h;p.chk=!!q.k;
  setSeatUI(v,q.n,q.a||'her');paint(p);
  const want=arr(q.c);const h=sEl(v).querySelector('.nphole');p.rc=p.rc||[];
  if(!want.length&&p.rc.length){p.rc=[];h.innerHTML=''}
  if(want.length&&want.length<p.rc.length){const kids=[...h.children];let ri=kids.length-1;if(v===0){const ws=new Set(want);const f=kids.findIndex(d=>!ws.has(+d.dataset.c));if(f>=0)ri=f}else{const f=kids.findIndex((d,i)=>+d.dataset.c>=0&&!want.includes(+d.dataset.c));if(f>=0)ri=f}const d=kids[ri];if(d)d.remove();p.rc=[...h.children].map(x=>+x.dataset.c);sfx2('cardSlide')}
  for(let k=0;k<want.length;k++){const c=want[k];if(p.rc[k]===undefined){p.rc[k]=c;const d=cardDiv(c,true);if(k===2&&HID)d.classList.add('hid');h.appendChild(d);gDeal(d,c)}
   else if(p.rc[k]<0&&c>=0){p.rc[k]=c;const d=h.children[k];if(d){d.dataset.c=c;d.dataset.up=1;flipIn(d,c)}}}
  p.hole=want.filter(c=>c>=0);p.up=new Set(arr(q.u));if(v===0)[...h.children].forEach(d=>d.classList.toggle('pub',p.up.has(+d.dataset.c)));
  const sd=sEl(v).querySelector('.npsd');if(q.sd){sd.textContent=q.sd;sd.classList.add('on')}else sd.classList.remove('on');
  sEl(v).classList.toggle('win',!!q.w)});
 const bd=arr(st.board);const slots=$('npboard').children;
 for(let k=MP.boardN;k<bd.length;k++){const c=bd[k];board.push(c);const d=cardDiv(c,true);slots[k].appendChild(d);setTimeout(()=>flipIn(d,c),120+(k-MP.boardN)*160)}
 MP.boardN=bd.length;{const bk=bd.length+'|'+P.map(p=>p.folded?1:0).join('');if(bk!==MP.bk){MP.bk=bk;if(!bd.length)document.querySelectorAll('#np .npbmb').forEach(b=>b.innerHTML='');else showBomb()}}
 paintPot();btn=GV(st.btn||0);placeDB();turnI=-1;P.forEach(p=>sEl(p.i).classList.toggle('turn',st.turn>=0&&p.i===GV(st.turn)));
 if(st.msg){if($('npmsg').querySelector('b')?.textContent!==st.msg.t)msg(st.msg.t,st.msg.s)}else if(!$('npmsg').textContent.startsWith('♥'))msg('');
 const me=ps[MP.G];if(me){MP.myStack=(me.s||0)>0?me.s:(MP.rb===2?MP.rbAmt:0);api().S.mpStack=MP.myStack;api().save()}
 {const p0=P[0],k=(p0.hole||[]).join()+'|'+board.join()+'|'+(p0.folded?1:0)+'|'+P.filter(q=>q.inh&&!q.folded).length;if(k!==MP.mik){MP.mik=k;clearTimeout(MP.mit);MP.mit=setTimeout(()=>{(window.requestIdleCallback||setTimeout)(myInfo)},650)}}
 const nd=st.need;
 if(nd&&nd.d&&nd.s===MP.G&&nd.n!==MP.ans){MP.ans=nd.n;setTimeout(()=>(nd.d==='o'?pickOpen():pickDiscard()).then(i=>{if(MP)NM().req('PUT',RP()+'/ga',{n:nd.n,a:{dx:i}}).catch(()=>{})}),400)}
 else if(nd&&!nd.d&&nd.s===MP.G&&nd.n!==MP.ans&&!meWait){MP.ans=nd.n;decideMe().then(a=>{if(MP)NM().req('PUT',RP()+'/ga',{n:nd.n,a}).catch(()=>{})})}
 else if((!nd||nd.s!==MP.G)&&meWait){meWait=null;$('npctl').classList.add('off')}
 if(me&&(me.s||0)>0&&MP.rb===2)MP.rb=0;
 if(me&&!st.inHand&&(me.s||0)<=0&&!MP.rb){MP.rb=1;gRebuy()}}
function gRebuy(){const t=T;const amt=Math.min(t.buy,bal());
 modal(`<h3>칩이 다 떨어졌어요!</h3><div class="nptb"><button id="mprb" style="background:linear-gradient(#3ad06a,#1a8a3a)" ${amt<t.bb*20?'disabled':''}>다시 바이인<small>${short(amt)}</small></button></div><button class="npx" id="npx">나가기</button>`);
 $('npx').onclick=()=>{unmodal();close()};
 $('mprb').onclick=()=>{if(!MP)return;const b=$('mprb');if(b.disabled||MP.rb===2)return;b.disabled=true;MP.rb=2;MP.rbAmt=amt;setBal(bal()-amt);MP.myStack=amt;api().S.mpStack=amt;api().save();NM().req('PUT',RP()+'/gr',{n:Date.now(),amt}).catch(()=>{});unmodal();msg('바이인 완료','곧 다음 판이 시작돼요')}}

css();
window.NP={_P:()=>P,open,close,hostMP,joinMP,get card(){const k=K();return `<button class="gcard c-np" data-ext="np"><span class="rays"></span><span class="bdg">NEW</span><span class="hero nphero"><span>${k.cardSVG('7','s')}</span><span>${k.cardSVG('7','h')}</span><span><img alt="" src="${api().U(JOKER)}" style="width:100%"></span></span><b class="en" style="font-family:Bungee,sans-serif">NEW POKER</b><span class="kn">뉴포커</span><small>4장 받고 1장 버리기 · 폭탄·조커 카드 · 7+1</small></button>`}};
})();
