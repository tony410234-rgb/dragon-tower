{
const $=id=>document.getElementById(id);
const $$=s=>[...document.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=n=>Math.round(n).toLocaleString('en-US');
const short=GAMES.short,coinSVG=GAMES.coinSVG,sfx=AUDIO.sfx;
const BETS=[100,200,500,1000,2000,5000,10000,20000,50000,100000];
const HER=(window.LOVE&&LOVE.her)||'소현';
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const UC=new Map();
function U(svg){let u=UC.get(svg);if(!u){const s=svg.replace(/^<svg /,'<svg xmlns="http://www.w3.org/2000/svg" ').replace(/^(<svg[^>]*>)/,`$1<defs>${GAMES.DEFS}${typeof ICDEFS!=='undefined'?ICDEFS:''}</defs>`);u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));UC.set(svg,u)}return u}
const IMG=svg=>`<img src="${U(svg)}" alt="" draggable="false" decoding="async">`;
/* 이모지 → 일러스트 자동 교체 */
const EKEYS=typeof ICONS!=='undefined'?Object.keys(ICONS).sort((x,y)=>y.length-x.length):[];
const ERE=EKEYS.length?new RegExp(EKEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu'):null;
const IURL=k=>U(`<svg viewBox="0 0 100 100">${ICONS[k]}</svg>`);
function eify(root){if(!ERE||!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const list=[];
 while(w.nextNode()){const t=w.currentNode;ERE.lastIndex=0;if(ERE.test(t.nodeValue)){const p=t.parentNode;if(p&&!(p.closest&&p.closest('svg,script,style,textarea,option,button.ib')))list.push(t)}}
 for(const t of list){const s=t.nodeValue,f=document.createDocumentFragment();let last=0;ERE.lastIndex=0;let m;
  while((m=ERE.exec(s))){f.append(s.slice(last,m.index));const im=document.createElement('img');im.className='ei';im.alt='';im.src=IURL(m[0]);f.append(im);last=m.index+m[0].length}
  f.append(s.slice(last));t.replaceWith(f)}}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType===1){if(n.tagName==='IMG'||n.tagName==='CANVAS'||!n.textContent)continue;eify(n)}else if(n.nodeType===3&&n.parentNode)eify(n.parentNode)}}).observe(document.documentElement,{childList:true,subtree:true});
setTimeout(()=>eify(document.body),0);

/* ---------- state ---------- */
const fresh=()=>({unit:2,bal:300000,bi:3,lvl:1,xp:0,pools:{},chargeAt:0,bgm:true,sfx:true,turbo:false});
let S=fresh();
try{const s=JSON.parse(localStorage.getItem('lucky-palace'));if(s&&typeof s.bal==='number')S=Object.assign(fresh(),s)}catch(e){}
if(S.unit!==2){const pin=S.pin,lvl=S.lvl,bgm=S.bgm,sfxo=S.sfx;S=fresh();Object.assign(S,{pin,lvl:lvl||1,bgm:bgm!==false,sfx:sfxo!==false})}
if(!S.pools)S.pools={};
const save=()=>{try{localStorage.setItem('lucky-palace',JSON.stringify(S))}catch(e){}};
AUDIO.set('bgm',S.bgm);AUDIO.set('sfx',S.sfx);
const bet=()=>BETS[S.bi];
let G=null,fs=null,busy=false,auto=false,reelsMoving=false,cur=null;
const JPSEED={MINI:10,MINOR:30,MAJOR:100,GRAND:1000};
const pool=(id=G&&G.id)=>S.pools[id]||(S.pools[id]={GRAND:0,MAJOR:0,MINOR:0,MINI:0});
const jpVal=(t,b)=>JPSEED[t]*b+pool()[t];
const T=(a,b)=>S.turbo?b:a;
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- common UI ---------- */
let shownBal=S.bal,balAnim=0;
function renderBal(anim){
 cancelAnimationFrame(balAnim);
 const put=v=>$$('.balv').forEach(e=>e.textContent=fmt(v));
 if(!anim){shownBal=S.bal;put(S.bal);return}
 const from=shownBal,to=S.bal,t0=performance.now();
 const step=t=>{const k=Math.min(1,(t-t0)/700);shownBal=from+(to-from)*(1-(1-k)**3);put(shownBal);if(k<1)balAnim=requestAnimationFrame(step)};balAnim=requestAnimationFrame(step);
}
const need=()=>Math.round(2e4*S.lvl**1.35);
function renderLvl(){$$('.lvT').forEach(e=>e.textContent='LV '+S.lvl);$$('.xpI').forEach(e=>e.style.width=Math.min(100,S.xp/need()*100)+'%')}
function renderJP(){if(G&&G.onBet&&typeof API!=='undefined')G.onBet(API);const b=fs?fs.bet:bet();if(G&&G.jp)$$('.plq').forEach(p=>p.querySelector('.num').textContent=fmt(jpVal(p.dataset.t,b)));const mx=Math.max(0,...GAMES.list.filter(g=>g.jp).map(g=>pool(g.id).GRAND));$('tick').textContent=fmt(JPSEED.GRAND*1e4+mx);$$('.cjpv').forEach(e=>e.textContent=fmt(JPSEED.GRAND*1e4+pool(e.dataset.g).GRAND))}
function renderBtns(){$('auto').classList.toggle('on',auto);$('turbo').classList.toggle('on',S.turbo);$$('.bgmB').forEach(e=>e.classList.toggle('off',!S.bgm));$$('.sfxB').forEach(e=>{e.classList.toggle('off',!S.sfx);e.textContent=S.sfx?'🔊':'🔇'});$('spin').classList.toggle('auto',auto)}
function setWin(v,l='WIN'){$('win').textContent=fmt(v);$('winlbl').textContent=l}
function countWin(from,to,d){return new Promise(res=>{const t0=performance.now();let lc=0;const st=t=>{const k=Math.min(1,(t-t0)/d);if(t-lc>120){lc=t;sfx.clink(1,0,.03)}const e=1-(1-k)**3;$('win').textContent=fmt(from+(to-from)*e);if(k<1)requestAnimationFrame(st);else res()};requestAnimationFrame(st)})}
const CHARGE_MS=600000,CHARGE_AMT=50000,BROKE=10000;
function renderCharge(){const left=S.chargeAt-Date.now(),broke=S.bal<BROKE,ready=broke&&left<=0;$('charge').disabled=!ready;$('chargeT').textContent=!broke?'1만 미만일 때':ready?'+'+short(CHARGE_AMT):`${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,'0')}`}
setInterval(()=>{renderCharge();if(!busy){GAMES.list.filter(g=>g.jp).forEach(g=>{const p=pool(g.id);for(const t in p)p[t]+=1e3*({GRAND:.06,MAJOR:.03,MINOR:.01,MINI:.005})[t]});renderJP()}},1000);

const pop=$('pop');
function popOut(cb){const c=pop.firstElementChild;pop.classList.add('out');setTimeout(()=>{pop.classList.remove('out');if(pop.firstElementChild===c)pop.classList.remove('on');cb&&cb()},220)}
function popup(html,{autoMs=0,cls='',onShow=null}={}){
 return new Promise(res=>{
  pop.innerHTML=`<div class="card ${cls}">${html}</div>`;pop.classList.add('on');if(onShow)try{onShow()}catch(e){}
  let done=false;const close=()=>{if(done)return;done=true;pop.onclick=null;popOut(res)};
  pop.onclick=e=>{if(!e.target.closest('.card')||e.target.closest('.go'))close()};
  if(autoMs)setTimeout(close,autoMs);
 });
}
function toast(t,ms=1400){const el=$('toast');el.textContent=t;el.classList.remove('on');el.offsetHeight;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),ms)}
const TIERS=[[10,'BIG WIN'],[25,'MEGA WIN'],[50,'SUPER WIN'],[100,'EPIC WIN'],[300,'LEGENDARY']];
const T1=(t,c='')=>`<span class="t3 pop ${c}"><span class="ex">${t}</span><span class="fr">${t}</span></span>`;
const T3=t=>{const w=t.split(' ');return w.map(x=>`<span class="t3 pop"><span class="ex">${x}</span><span class="fr">${x}</span></span>`).join('')};
const TCLS={'BIG WIN':'tier-big','MEGA WIN':'tier-mega','SUPER WIN':'tier-super','EPIC WIN':'tier-epic','LEGENDARY':'tier-legend'};
function boom(n=1){if(RM)return;const cx0=innerWidth/2,cy0=innerHeight*.42;
 for(let k=0;k<n;k++){const rg=document.createElement('div');rg.className='ring';rg.style.left=cx0+'px';rg.style.top=cy0+'px';document.body.appendChild(rg);rg.animate([{transform:'scale(.2)',opacity:1},{transform:'scale(22)',opacity:0}],{duration:900,delay:k*150,easing:'ease-out'}).onfinish=()=>rg.remove()}
 for(let i=0;i<22;i++){const s=document.createElement('div');s.className='star';document.body.appendChild(s);const ang=Math.random()*6.28,R=120+Math.random()*Math.max(innerWidth,innerHeight)*.5;
  s.animate([{transform:`translate(${cx0}px,${cy0}px) scale(.2) rotate(0)`,opacity:1},{transform:`translate(${cx0+Math.cos(ang)*R}px,${cy0+Math.sin(ang)*R}px) scale(${1+Math.random()*1.5}) rotate(${Math.random()*360}deg)`,opacity:0}],{duration:800+Math.random()*600,easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish=()=>s.remove()}
 burst(90)}
/* ---------- 아나운서 (음성 + 큰 글자) ---------- */
/* 음성: 캐릭터별 목소리(성별·톤·속도) — 앱(v4.1 APK)에서는 고품질 한국어 음성 자동 선택 */
const VOX={ann:{g:'f',v:0,p:1.04,r:1.27},dealer:{g:'m',v:0,p:.97,r:1.27},her:{g:'f',v:1,p:1.12,r:1.3},ai0:{g:'m',v:1,p:.92,r:1.32},ai1:{g:'f',v:2,p:1.22,r:1.3},ai2:{g:'m',v:2,p:.8,r:1.2},ai3:{g:'f',v:2,p:1.08,r:1.25},ai4:{g:'m',v:0,p:.75,r:1.12},ai5:{g:'f',v:0,p:1.4,r:1.38},ai6:{g:'m',v:1,p:1.15,r:1.34},ai7:{g:'f',v:1,p:1.3,r:1.28},jk:{g:'f',v:1,p:1.32,r:1.5}};
let WV=null;function webVoices(){if(WV&&WV.length)return WV;try{WV=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang))}catch(e){WV=[]}return WV}
try{speechSynthesis.onvoiceschanged=()=>{WV=null}}catch(e){}
function cleanTTS(t){return String(t).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,' ').replace(/~+(?=\s*\S)/g,', ').replace(/~+/g,'').replace(/[.…]{2,}/g,', ').replace(/[♪♥❤★☆♡·•]/g,' ').replace(/[ㅋㅎ]{2,}/g,'').replace(/!{2,}/g,'!').replace(/,\s*([!?.])/g,'$1').replace(/\s+/g,' ').replace(/,$/,'').trim().replace(/[,\s]+$/,'')}
let lastSay=null,speakEnd=0;
function speak(t,who='ann'){try{if(!AUDIO.st.sfx||!t)return;lastSay={t,w:who,at:Date.now()};{const o=VOX[who]||VOX.ann;speakEnd=Date.now()+(cleanTTS(t).replace(/\s/g,'').length/6.2/o.r+.4)*1000}t=cleanTTS(t);if(!t)return;const o=VOX[who]||VOX.ann;
 if(window.TLApp){if(TLApp.say){TLApp.say(t,o.g,o.v,o.p,o.r);return}if(TLApp.speak){TLApp.speak(t);return}}
 if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';
 const vs=webVoices();if(vs.length){const male=v=>/male|남|injoon|jun|minho|hyunsu|bong/i.test(v.name)&&!/female|여/i.test(v.name);const pool=vs.filter(v=>o.g==='m'?male(v):!male(v));const list=(pool.length?pool:vs).slice().sort((x,y)=>(/natural|online|neural|google/i.test(y.name)?1:0)-(/natural|online|neural|google/i.test(x.name)?1:0));u.voice=list[o.v%list.length]||list[0];
  if(o.g==='m'&&!pool.length)u.pitch=Math.max(.5,o.p-.25)}
 u.rate=o.r;if(!u.pitch||u.pitch===1)u.pitch=o.p;u.volume=o.vol||1;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
function announce(t,sub='',cls=''){const e=document.createElement('div');e.className='ann '+cls;e.innerHTML=`<span class="t3 pop"><span class="ex">${t}</span><span class="fr">${t}</span></span>${sub?`<small>${sub}</small>`:''}`;document.body.appendChild(e);setTimeout(()=>e.remove(),cls.includes('small')?1300:2000)}
function bigWin(amount,b){
 return new Promise(res=>{
  const tiers=TIERS.filter(t=>amount/b>=t[0]);speak({0:'와~ 빅윈이에요!',1:'대박, 메가윈!',2:'우와~ 슈퍼 메가윈이에요!',3:'세상에, 에픽윈이에요!'}[tiers.length-1]||'와~ 빅윈이에요!');if(tiers.length>=2)praise(1800);
  const d=(1600+tiers.length*1500)*(S.turbo?.6:1);
  pop.innerHTML=`<div class="card bw ${TCLS[tiers[0][1]]}" id="bwC"><div id="bwT">${T3(tiers[0][1])}</div><div class="bwn"><span class="t3" id="bwNt"><span class="ex" id="bwN1">0</span><span class="fr" id="bwN">0</span></span></div><p style="font-size:18px;color:#ffd0ea;margin-top:10px">${['소현이 대박! 💕','역시 소현이 💖','소현 부자 됐다 🥰','오늘의 승자 소현 👑'][Math.floor(Math.random()*4)].replace(/소현/g,HER)}</p><p>화면을 누르면 건너뛰기</p></div>`;pop.classList.add('on');
  setTimeout(()=>$$('#bwT .t3').forEach(e=>e.classList.add('wob')),560);
  shower(true);sfx.fan();sfx.pile();flash();shake();boom(2);buzz([60,40,60,40,200]);AUDIO.duck(true);const ci=setInterval(()=>sfx.clink(1,.06,.03),150);
  let skip=false,ti=0,t0=performance.now(),last=0,fin=false,closed=false;
  const close=()=>{if(closed)return;closed=true;clearInterval(ci);pop.onclick=null;popOut(()=>{shower(false);AUDIO.duck(false);sfx.chaching();flyCoins(28,[innerWidth/2,innerHeight*.45]);res()})};
  pop.onclick=()=>{if(fin)close();else skip=true};
  const step=t=>{
   const k=skip?1:Math.min(1,(t-t0)/d);const v=k<1?amount*k*k*(3-2*k):amount;
   const tx=fmt(v);$('bwN').textContent=tx;$('bwN1').textContent=tx;
   while(ti+1<tiers.length&&v>=tiers[ti+1][0]*b){ti++;const nm=tiers[ti][1];$('bwC').className=`card bw ${TCLS[nm]}`;$('bwT').innerHTML=T3(nm);setTimeout(()=>$$('#bwT .t3').forEach(e=>e.classList.add('wob')),560);sfx.fan();sfx.pile();flash();shake();boom(1);buzz(120)}
   if(t-last>110){last=t;sfx.tick(k)}
   if(k<1)requestAnimationFrame(step);else{fin=true;boom(1);setTimeout(close,S.turbo?1200:2200)}
  };requestAnimationFrame(step);
 });
}
/* coin fx */
const cv=$('fx'),cx=cv.getContext('2d');let parts=[],raf=0,showerOn=false;
const fit=()=>{const r=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*r;cv.height=innerHeight*r;cx.setTransform(r,0,0,r,0,0)};fit();addEventListener('resize',fit);
const CSPR=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const rg=g.createRadialGradient(24,20,2,32,32,32);rg.addColorStop(0,'#fffbe0');rg.addColorStop(.4,'#ffd34d');rg.addColorStop(.85,'#b8700a');rg.addColorStop(1,'#6e3f03');g.fillStyle=rg;g.beginPath();g.arc(32,32,31,0,7);g.fill();g.strokeStyle='#fff3b0';g.lineWidth=3;g.beginPath();g.arc(32,32,22,0,7);g.stroke();g.font='900 30px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#a0560a';g.fillText('$',33,34);g.fillStyle='#fff3b0';g.fillText('$',32,32);return c})();
function addCoin(x,y,vx,vy){parts.push({x,y,vx,vy,s:7+Math.random()*9,a:Math.random()*6,va:.1+Math.random()*.25,life:0})}
function burst(n){if(RM)return;for(let i=0;i<n;i++)addCoin(innerWidth/2,innerHeight*.45,(Math.random()-.5)*18,-Math.random()*16-4);loop()}
function shower(on){showerOn=on&&!RM;loop()}
function flash(){if(!RM)$('flash').animate([{opacity:0},{opacity:.85,offset:.12},{opacity:0}],{duration:650})}
function shake(){if(RM)return;const g=document.querySelector('.screen.on');g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake')}
function winPoint(){const hits=box.querySelectorAll('.hit');if(hits.length){let x=0,y=0;hits.forEach(h=>{const r=h.getBoundingClientRect();x+=r.left+r.width/2;y+=r.top+r.height/2});return [x/hits.length,y/hits.length]}const r=box.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
function floatText(t,[x,y]){const d=document.createElement('div');d.className='flt';d.textContent=t;d.style.left=x+'px';d.style.top=y+'px';document.body.appendChild(d);const a=d.animate([{opacity:0,transform:'translate(-50%,-30%) scale(.5)'},{opacity:1,transform:'translate(-50%,-80%) scale(1.15)',offset:.25},{opacity:1,transform:'translate(-50%,-140%) scale(1)',offset:.75},{opacity:0,transform:'translate(-50%,-200%) scale(.9)'}],{duration:1500,easing:'ease-out'});a.onfinish=()=>d.remove()}
const COINM='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="url(#cG)" stroke="#6e3f03" stroke-width="5"/><circle cx="50" cy="50" r="30" fill="none" stroke="#fff3b0" stroke-width="4" opacity=".7"/><path d="M24 36a30 30 0 0 1 26-18" stroke="#fff" stroke-width="7" fill="none" opacity=".6" stroke-linecap="round"/></svg>';
const COINU=()=>COINU.u||(COINU.u=U(COINM));
function flyCoins(n,[x,y]){n=Math.min(n,28);
 const pill=document.querySelector('.screen.on .pill');if(!pill||RM){sfx.clink(n,.5);return}
 const r=pill.getBoundingClientRect(),tx=r.left+22,ty=r.top+r.height/2;
 for(let i=0;i<n;i++){const d=document.createElement('div');d.className='fc';d.innerHTML=`<img alt="" src="${COINU()}">`;const sx=x+(Math.random()-.5)*90,sy=y+(Math.random()-.5)*60;d.style.transform=`translate(${sx}px,${sy}px) scale(0)`;document.body.appendChild(d);
  const mx=(sx+tx)/2+(Math.random()-.5)*180,my=Math.min(sy,ty)-40-Math.random()*140;
  const a=d.animate([{transform:`translate(${sx}px,${sy}px) scale(.2)`},{transform:`translate(${sx+(Math.random()-.5)*70}px,${sy-36}px) scale(1.25)`,offset:.18},{transform:`translate(${mx}px,${my}px) scale(1)`,offset:.6},{transform:`translate(${tx}px,${ty}px) scale(.55)`}],{duration:900+Math.random()*260,delay:i*45,easing:'cubic-bezier(.45,.05,.55,.95)',fill:'forwards'});
  a.onfinish=()=>{d.remove();if(i%3===0)sfx.clink(1,0,.04);if(i%2===0){pill.classList.remove('bump');void pill.offsetWidth;pill.classList.add('bump')}}}
}
function comboFx(n){let el=$('combo');if(!el){el=document.createElement('div');el.id='combo';document.body.appendChild(el)}const r=box.getBoundingClientRect();el.style.left=(r.left+r.width/2)+'px';el.style.top=(r.top-6)+'px';el.innerHTML=`<b>${n}</b>연속 WIN!${n>=5?' 🔥':''}`;el.className='';void el.offsetWidth;el.className=n>=5?'on hot':'on';setTimeout(()=>sfx.combo(n),250)}
function hitPop(){box.querySelectorAll('.hit').forEach((h,i)=>{h.classList.remove('hpop');void h.offsetWidth;h.classList.add('hpop');if(RM||i>14)return;const r=h.getBoundingClientRect();for(let k=0;k<3;k++){const sp=document.createElement('i');sp.className='spk';sp.style.left=(r.left+r.width/2)+'px';sp.style.top=(r.top+r.height/2)+'px';document.body.appendChild(sp);const ang=Math.random()*6.28,dd=r.width*.6+Math.random()*20;sp.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(ang)*dd}px),calc(-50% + ${Math.sin(ang)*dd}px)) scale(1)`,opacity:0}],{duration:600+Math.random()*200,delay:i*30,easing:'cubic-bezier(.2,.8,.4,1)'}).onfinish=()=>sp.remove()}})}
function celebrate(win,b,pt=winPoint()){const x=win/b;floatText('+'+fmt(win),pt);if(x<2)sfx.winS();else if(x<5)sfx.winM();else sfx.jjr(x>=4);hitPop();flyCoins(Math.min(40,Math.round(5+x*2)),pt);const st=document.querySelector('.stage');st.classList.remove('win');void st.offsetWidth;st.classList.add('win');setTimeout(()=>st.classList.remove('win'),2000);if(x>=3){burst(20);flash()}buzz(x>=3?[30,30,60]:30)}
const wpick=ws=>{let t=0;for(const w of ws)t+=w[1];let r=Math.random()*t;for(const w of ws){if((r-=w[1])<0)return w[0]}return ws[0][0]};
function loop(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(){
 cx.clearRect(0,0,innerWidth,innerHeight);
 if(showerOn)for(let i=0;i<2;i++)addCoin(Math.random()*innerWidth,-20,(Math.random()-.5)*2,Math.random()*3+2);
 parts=parts.filter(p=>p.y<innerHeight+40&&p.life<400);if(parts.length>180)parts.splice(0,parts.length-180);
 for(const p of parts){p.life++;p.vy+=.32;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;const w=Math.abs(Math.cos(p.a))*p.s+1;
  cx.drawImage(CSPR,p.x-w,p.y-p.s,w*2,p.s*2)}
 raf=(parts.length||showerOn)?requestAnimationFrame(frame):0;
}

/* ---------- lobby ---------- */
const ART_SLOT=`<svg viewBox="0 0 120 120"><defs><linearGradient id="msg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a6a"/><stop offset="1" stop-color="#a0102a"/></linearGradient><linearGradient id="msg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset="1" stop-color="#e0a020"/></linearGradient></defs><rect x="18" y="22" width="74" height="86" rx="10" fill="url(#msg1)" stroke="#ffd76a" stroke-width="4"/><path d="M26 22Q55 0 84 22Z" fill="url(#msg2)" stroke="#a06a00" stroke-width="2"/><text x="55" y="19" text-anchor="middle" font-family="Bungee,sans-serif" font-size="9" fill="#a0102a">JACKPOT</text><rect x="26" y="40" width="58" height="32" rx="5" fill="#fff" stroke="#6a0010" stroke-width="3"/><g font-family="Bungee,Arial Black,sans-serif" font-size="20" text-anchor="middle" fill="#e0102a"><text x="36" y="64">7</text><text x="55" y="64">7</text><text x="74" y="64">7</text></g><path d="M45 42V70M65 42V70" stroke="#ccc" stroke-width="1.5"/><rect x="30" y="80" width="50" height="10" rx="4" fill="#4a0010"/><circle cx="42" cy="85" r="3" fill="#ffd76a"/><circle cx="55" cy="85" r="3" fill="#4aff8a"/><circle cx="68" cy="85" r="3" fill="#4ab0ff"/><path d="M92 50h8V30" stroke="#bbb" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="100" cy="26" r="7" fill="#ff2a44" stroke="#7a0012" stroke-width="2"/><circle cx="98" cy="24" r="2" fill="#fff9"/></svg>`;
const ART_CARD=`<svg viewBox="0 0 120 120"><g transform="rotate(-18 60 90)"><rect x="30" y="22" width="40" height="58" rx="5" fill="#fff" stroke="#999" stroke-width="2"/><text x="36" y="38" font-family="Georgia" font-weight="700" font-size="13" fill="#141420">A</text><text x="50" y="62" text-anchor="middle" font-size="22" fill="#141420">♠</text></g><g transform="rotate(14 60 90)"><rect x="48" y="20" width="40" height="58" rx="5" fill="#fff" stroke="#999" stroke-width="2"/><text x="54" y="36" font-family="Georgia" font-weight="700" font-size="13" fill="#d81a2a">K</text><text x="68" y="60" text-anchor="middle" font-size="22" fill="#d81a2a">♥</text></g><g><ellipse cx="34" cy="100" rx="18" ry="6" fill="#0006"/><g fill="#d0202a" stroke="#fff" stroke-width="2"><ellipse cx="34" cy="96" rx="16" ry="5.5"/><ellipse cx="34" cy="91" rx="16" ry="5.5"/></g><g fill="#2a5ae0" stroke="#fff" stroke-width="2"><ellipse cx="34" cy="86" rx="16" ry="5.5"/></g></g><g><g fill="#1a1a1a" stroke="#ffd76a" stroke-width="2"><ellipse cx="88" cy="100" rx="16" ry="5.5"/><ellipse cx="88" cy="95" rx="16" ry="5.5"/></g></g></svg>`;
let LV='menu';
function slotCards(){return GAMES.list.map(g=>`<button class="gcard c-${g.id}" data-id="${g.id}"><span class="rays"></span>${g.jp?`<span class="cjp">JACKPOT<b class="cjpv" data-g="${g.id}">0</b></span>`:''}<span class="bdg">${g.badge}</span><span class="hero">${IMG(CHARS[g.id])}</span><b class="en" style="font-family:${g.font}">${g.en}</b><span class="kn">${g.name}</span><small>${g.sub}</small></button>`).join('')}
function renderLobby(){const c=$('cards');c.className='cards v-'+LV;
 if(LV==='menu')c.innerHTML=`<button class="mcard m-slot" data-v="slot"><span class="rays"></span><span class="mart">${ART_SLOT}</span><b>슬롯게임</b><small>${GAMES.list.length}가지 슬롯 · 잭팟 · 프리게임</small></button><button class="mcard m-card" data-v="card"><span class="rays"></span><span class="mart">${ART_CARD}</span><b>카드게임</b><small>블랙잭 · 텍사스 홀덤</small><span class="mnew">NEW</span></button>${window.JK?`<button class="mcard m-arc" data-v="arc"><span class="rays"></span><span class="mart">${JK.art}</span><b>추억의 오락실</b><small>짱깸뽀 · 가위바위보 메달게임</small></button>`:''}`;
 else c.innerHTML=`<div class="lvbar"><button class="lvback" data-v="menu">‹ 메뉴</button><b>${LV==='slot'?'슬롯게임':LV==='arc'?'추억의 오락실':'카드게임'}</b></div>`+(LV==='slot'?slotCards():LV==='arc'?(window.JK?JK.card:''):(window.HE?HE.mpcard:'')+(window.BJ?BJ.card:'')+(window.NH?NH.card:'')+(window.NP?NP.card:'')+(window.HE?HE.card:''));
 try{$$('.cjpv').forEach(e=>e.textContent=fmt(JPSEED.GRAND*1e4+pool(e.dataset.g).GRAND))}catch(e){}}
renderLobby();
$('cards').onclick=e=>{const v=e.target.closest('[data-v]');if(v){sfx.click();LV=v.dataset.v;renderLobby();return}
 const c=e.target.closest('.gcard');if(c){sfx.click();if(c.dataset.ext==='bj'){window.BJ&&BJ.open();return}if(c.dataset.ext==='he'){window.HE&&HE.open();return}if(c.dataset.ext==='nh'){window.NH&&NH.open();return}if(c.dataset.ext==='np'){window.NP&&NP.open();return}if(c.dataset.ext==='jk'){window.JK&&JK.open();return}if(c.dataset.ext==='mp'){window.HE&&HE.openMP();return}openGame(c.dataset.id)}};
function showScreen(id){$$('.screen').forEach(s=>s.classList.toggle('on',s.id===id));document.body.classList.toggle('lob',id==='lobby');scrollTo(0,0)}
document.body.classList.add('lob');

/* ---------- game screen ---------- */
const box=$('box');let reels=[],strips=[],tcols=[],tEls=[],C=70;
function openGame(id){try{AUDIO.setGame(id)}catch(e){}try{const im=new Image();im.src=U(DECOR.pano(id));im.decode&&im.decode().catch(()=>{})}catch(e){}
 if(busy||fs)return;
 if(G&&G.unmount)G.unmount();document.querySelectorAll('.tx').forEach(e=>e.remove());
 {const stg=document.querySelector('#game .stage');stg.style.width='';stg.style.height='';box.style.gridTemplateColumns=''}
 G=GAMES.byId[id];document.body.dataset.g=id;document.body.classList.toggle('wj',!!G.custom);document.body.classList.toggle('pt',!!G.portrait);
 $('gtt').textContent=G.en;$('mtitle').innerHTML=G.en;$('ge1').textContent=$('ge2').textContent=G.hero;
 document.body.classList.toggle('jpon',!!G.jp);document.body.classList.toggle('nobuy',id==='lucky');
 $('spin').querySelector('.spi').textContent={love:'💖',olympus:'⚡',egypt:'🪲',buffalo:'🦬',lucky:'7 7 7',panda:'🐼',piggy:'🐷',dragon:'🐉',tiger:'🐾',ocean:'🫧'}[id]||'';
 const pk=['panda','piggy','lucky'].includes(id)?'pot':'pile';$('ped').src=U(PED(pk));document.querySelector('.mzone').dataset.ped=pk;$('jp').dataset.hero=G.hero;const LN=G.lines?G.lines.length:G.mode==='tumble'?'∞':243;$$('.pil b').forEach(e=>e.textContent=LN);$('clines').textContent=G.lines?`${G.lines.length} LINES · FEATURE`:G.mode==='tumble'?'SCATTER PAYS · TUMBLE':'243 WAYS · FEATURE';document.body.dataset.rows=G.rows;
 const dc=DECOR.get(id);$('scene').innerHTML=`<img class="scimg" src="${U(DECOR.svg(id))}" alt="">`+DECOR.fx(id);$('mascE').innerHTML=IMG(CHARS[id]);$('crest').src=U(CHARS[id]);$('propL').innerHTML=dc.pl.map(e=>`<span>${e}</span>`).join('');$('propR').innerHTML=dc.pr.map(e=>`<span>${e}</span>`).join('');$('ornL').textContent=dc.orn[0];$('ornR').textContent=dc.orn[1];
 document.documentElement.style.setProperty('--rows',G.rows);
 box.style.gridTemplateColumns=`repeat(${G.cols},minmax(0,1fr))`;
 if(G.mode==='tumble'){
  box.innerHTML=Array.from({length:G.cols},()=>'<div class="tcol"></div>').join('');
  tcols=[...box.children];reels=[];strips=[];
 }else{
  box.innerHTML=Array.from({length:G.cols},()=>'<div class="reel"><div class="strip"></div></div>').join('')+'<svg id="lines"></svg>'+(['egypt','dragon'].includes(id)?'<div id="hs"></div><div class="hsbar" id="hsbar"></div>':'');
  reels=[...box.querySelectorAll('.reel')];strips=reels.map(r=>r.firstElementChild);tcols=[];
 }
 cur=Array.from({length:G.cols},(_,c)=>Array.from({length:G.rows},()=>G.fill(c,false)));
 showScreen('game');if(G.mount)G.mount(API);size();drawStatic();renderBet();setWin(0);
 AUDIO.play(id);
}
$('back').onclick=()=>{if(busy||fs){toast('진행 중이에요',900);return}if(G&&G.unmount)G.unmount();document.querySelectorAll('.tx').forEach(e=>e.remove());document.body.classList.remove('pt');auto=false;renderBtns();sfx.click();document.body.dataset.g='lobby';document.body.classList.remove('jpon','wj');$('scene').innerHTML='';showScreen('lobby');AUDIO.play('lobby')};
const LAND=()=>matchMedia('(orientation:landscape) and (max-height:600px)').matches;
function size(){
 if(G&&G.size){const v=G.size(API);if(v){C=v;document.documentElement.style.setProperty('--c',C+'px')}return}
 if(!G)return;
 if(LAND()){
  const gm=document.querySelector('.gmain');const cols=getComputedStyle(gm).gridTemplateColumns.split(' ').map(parseFloat);const mid=cols[1]||gm.clientWidth*.6;
  const aw=mid-56-10-(G.cols-1)*4,ah=gm.clientHeight-32-10-8;
  C=Math.max(40,Math.floor(Math.min(aw/G.cols,ah/G.rows)));
  box.style.gridTemplateColumns=`repeat(${G.cols},${C}px)`;
 }else{
  box.style.gridTemplateColumns=`repeat(${G.cols},minmax(0,1fr))`;
  const w=(G.mode==='tumble'?tcols[0]:reels[0])?.clientWidth||60;
  const maxH=Math.max(200,innerHeight*.47);
  C=Math.round(Math.min(w*(G.classic?.95:1.02),maxH/G.rows));
 }
 document.documentElement.style.setProperty('--c',C+'px');
}
const cellHTML=(x,b=bet())=>`<div class="cell">${IMG(G.draw(x,b))}</div>`;
function drawStatic(){
 if(G.mode==='tumble'){tEls=tcols.map((col,c)=>{col.innerHTML='';return cur[c].map((x,r)=>mkTc(col,x,r*C))});return}
 strips.forEach((s,c)=>{s.style.transition='none';s.style.transform='translateY(0)';s.innerHTML=cur[c].map(x=>cellHTML(x,x.b)).join('')});
}
function mkTc(col,x,y){const d=document.createElement('div');d.className='tc';d.innerHTML=IMG(G.draw(x,x.b||bet()));d.style.transform=`translateY(${y}px)`;col.appendChild(d);return d}
const ro=new ResizeObserver(()=>{if(!G||document.body.dataset.g==='lobby')return;const old=C;size();if(!busy&&!reelsMoving)drawStatic();else if(old!==C&&G.mode==='tumble'){}});ro.observe(box);
function renderBet(){$('bet').textContent=short(fs?fs.bet:bet());renderJP();if(G&&G.onBet)G.onBet(API)}

/* reels */
let rs=[];
function runReel(c,final,dur,fsMode){
 return new Promise(res=>{
  const n=Math.max(10,Math.round(dur/42));
  const items=[...cur[c],...Array.from({length:n},()=>G.fill(c,fsMode)),...final];
  const s=strips[c];
  s.style.transition='none';s.style.transform='translateY(0)';s.innerHTML=items.map(x=>cellHTML(x,x.b)).join('');
  s.offsetHeight;reels[c].classList.add('spin');
  const target=-(items.length-G.rows)*C;
  s.style.transition=`transform ${dur}ms cubic-bezier(.32,.12,.22,1.04)`;s.style.transform=`translateY(${target}px)`;
  const st={c,final,done:false,res,target};
  st.blur=setTimeout(()=>reels[c].classList.remove('spin'),Math.max(0,dur-220));
  st.t=setTimeout(()=>endReel(st),dur+30);rs[c]=st;
 });
}
function endReel(st){
 if(st.done)return;st.done=true;clearTimeout(st.t);clearTimeout(st.blur);
 const c=st.c,s=strips[c];reels[c].classList.remove('spin','antic');
 s.style.transition='none';s.style.transform='translateY(0)';s.innerHTML=st.final.map(x=>cellHTML(x,x.b)).join('');
 sfx.stop(c);
 const sp=['S','C','W','P','bell'];
 st.final.forEach((x,r)=>{if(sp.includes(x.s))s.children[r].classList.add('land')});
 if(st.final.some(x=>x.s==='S'||x.s==='bell')){scN+=st.final.filter(x=>x.s==='S'||x.s==='bell').length;sfx.scatN(scN);st.final.forEach((x,r)=>{if(x.s==='S'||x.s==='bell')s.children[r].classList.add('scl')})}else if(st.final.some(x=>x.s==='C'))sfx.coin();else if(st.final.some(x=>x.s==='P'))sfx.oink();
 st.res();
}
function slam(){
 rs.forEach((st,i)=>{if(!st||st.done||!strips[st.c])return;clearTimeout(st.t);clearTimeout(st.blur);
  const s=strips[st.c];let y=0;try{const tf=getComputedStyle(s).transform;if(tf&&tf!=='none')y=new DOMMatrix(tf).m42}catch(e){}
  s.style.transition='none';s.style.transform=`translateY(${y}px)`;s.offsetHeight;reels[st.c].classList.remove('spin','antic');
  s.style.transition='transform 140ms ease-out';s.style.transform=`translateY(${st.target}px)`;st.t=setTimeout(()=>endReel(st),150+i*40);
 });
}
let scN=0;
async function spinReels(g,fsMode){
 const antic=G.antic(g);scN=0;let rk=0;const roll=setInterval(()=>sfx.roll(rk++),75);
 const base=T(780,380),stepT=T(G.classic?320:230,110);let extra=0;
 const durs=antic.map((a,c)=>{if(a)extra+=T(1250,700);return base+stepT*c+extra});
 rs=[];const ps=durs.map((d,c)=>runReel(c,g[c],d,fsMode));
 ps.forEach((p,c)=>p.then(()=>{const nx=c+1;if(nx<G.cols&&antic[nx]&&rs[nx]&&!rs[nx].done){reels[nx].classList.add('antic');box.classList.add('anticOn');sfx.antic();sfx.tension()}}));
 await Promise.all(ps);clearInterval(roll);box.classList.remove('anticOn');
}
/* tumble */
async function tumbleIn(g){
 tEls.flat().forEach(el=>{el.style.transition=`transform ${T(260,160)}ms ease-in`;el.style.transform=`translateY(${(G.rows+1)*C}px)`});
 await sleep(T(240,150));
 tEls=tcols.map(col=>{col.innerHTML='';return []});
 const prom=[];
 for(let c=0;c<G.cols;c++){
  g[c].forEach((x,r)=>{const el=mkTc(tcols[c],x,-(G.rows-r+1)*C-C*.5);tEls[c][r]=el});
  tcols[c].offsetHeight;
  g[c].forEach((x,r)=>{const el=tEls[c][r];el.style.transition=`transform ${T(380,240)}ms cubic-bezier(.3,1.25,.55,1) ${(G.rows-r)*25}ms`;el.style.transform=`translateY(${r*C}px)`});
  setTimeout(()=>sfx.drop(),T(300,180));
  if(g[c].some(x=>x.s==='S'))setTimeout(()=>sfx.scat(),T(350,200));
  await sleep(T(90,45));
 }
 await sleep(T(420,260));
}
async function tumbleCascade(prev,wins,next){
 const rm=new Set(wins.flatMap(w=>w.cells.map(([c,r])=>c*10+r)));
 rm.forEach(k=>{const el=tEls[Math.floor(k/10)][k%10];el.classList.add('hit')});
 await sleep(T(550,300));
 let i=0;rm.forEach(k=>{const el=tEls[Math.floor(k/10)][k%10];el.classList.add('pop');el.style.transform+=' scale(1.4)'});sfx.pop(i++);
 await sleep(T(300,180));
 for(let c=0;c<G.cols;c++){
  const keep=tEls[c].filter((el,r)=>!rm.has(c*10+r));
  tEls[c].forEach((el,r)=>{if(rm.has(c*10+r))el.remove()});
  const k=G.rows-keep.length;const nu=[];
  for(let r=0;r<k;r++)nu.push(mkTc(tcols[c],next[c][r],-(k-r)*C-C*.3));
  tcols[c].offsetHeight;
  tEls[c]=[...nu,...keep];
  tEls[c].forEach((el,r)=>{el.style.transition=`transform ${T(380,230)}ms cubic-bezier(.3,1.25,.55,1)`;el.style.transform=`translateY(${r*C}px)`});
 }
 sfx.drop();
 await sleep(T(450,260));
}

/* win display */
const LCOL=['#ffd34d','#ff4d6a','#4fd4ff','#7dff7a','#ff9a1f','#d07bff','#fff','#3ee8d8','#ff6ad5','#b8ff3a'];
function cellEl(c,r){return G.mode==='tumble'?tEls[c][r]:strips[c].children[r]}
function showWins(wins){
 clearWins();if(!wins.length)return;
 const svg=$('lines');
 if(svg&&G.lines){const W=svg.clientWidth,H=svg.clientHeight,cw=W/G.cols,ch=H/G.rows;
  svg.innerHTML=wins.filter(w=>w.li!=null).map(w=>{const L=G.lines[w.li];const pts=L.map((r,c)=>`${c*cw+cw/2},${r*ch+ch/2}`).join(' ');const col=LCOL[w.li%LCOL.length];return `<polyline points="${pts}" fill="none" stroke="#000" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`}).join('');
  setTimeout(()=>{if(svg)svg.innerHTML=''},2200)}
 box.classList.add('dim');
 wins.forEach(w=>w.cells.forEach(([c,r])=>cellEl(c,r)?.classList.add('hit')));
}
function clearWins(){const s=$('lines');if(s)s.innerHTML='';box.classList.remove('dim');box.querySelectorAll('.hit,.col').forEach(e=>e.classList.remove('hit','col'))}

/* ---------- features ---------- */
async function holdSpinUI(hs,b){
 const hsEl=$('hs'),bar=$('hsbar');speak('홀드 앤 스핀, 시작할게요~');praise();
 AUDIO.setIntense(true);
 await cinematic(0,{big:'HOLD',line:'&amp; SPIN BONUS',sub:`코인 ${hs.init.filter(Boolean).length}개 고정! 리스핀 3회 · 새 코인이 나오면 3회로 초기화<br>${hs.init.length}칸을 모두 채우면 <b style="color:#ff5252">GRAND JACKPOT</b>`});
 const board=hs.init.slice();
 const lab=x=>IMG(G.draw(x,b)),N=board.length;
 hsEl.innerHTML=board.map(x=>`<div class="hc">${x?lab(x):''}</div>`).join('');hsEl.classList.add('on');
 let sp=3;const upd=()=>{bar.innerHTML=`남은 스핀 ${'●'.repeat(sp)}${'○'.repeat(3-sp)} · ${board.filter(Boolean).length}/${N}`};upd();await sleep(600);
 for(const add of hs.steps){
  sp--;upd();const empt=board.filter(x=>!x).length;bar.classList.toggle('last',sp===0);hsEl.classList.toggle('near',empt<=3);
  if(sp===0||empt<=3){for(let k=0;k<3;k++){AUDIO.tone(55,.14,k*.42,'sine',.25);AUDIO.tone(55,.12,k*.42+.16,'sine',.18)}if(sp===0)announce('LAST SPIN!','','small');if(empt<=3)announce(`GRAND까지 ${empt}칸!`,'','small')}
  [...hsEl.children].forEach((el,i)=>{if(!board[i])el.classList.add('roll')});
  for(let i=0;i<8;i++)AUDIO.tone(300+Math.random()*400,.05,i*.08,'square',.02);
  await sleep(T(900,500));
  [...hsEl.children].forEach(el=>el.classList.remove('roll'));
  let cmb=0;for(const [i,x] of add){board[i]=x;const el=hsEl.children[i];el.innerHTML=lab(x)+'<i class="ring"></i>';el.classList.add('new');AUDIO.tone(784*Math.pow(1.0595,cmb*2),.16,0,'triangle',.07);AUDIO.tone(1568*Math.pow(1.0595,cmb*2),.1,.04,'sine',.04);sfx.coin();buzz(40);flash();cmb++;if(x.jp){announce(x.jp+'!','','small')}await sleep(T(320,150))}
  if(add.length){sp=3;announce(add.length>1?`+${add.length} COINS!`:'+1 COIN!','스핀 3회로 초기화','small')}
  upd();await sleep(T(650,350));
 }
 bar.textContent='수집 중…';let total=0;
 for(let i=0;i<N;i++){const x=board[i];if(!x)continue;hsEl.children[i].classList.add('col');
  let v;if(x.jp){v=jpVal(x.jp,b);pool()[x.jp]=0;await jackpot(x.jp,v)}else{v=x.v*b;sfx.tick(i/N)}
  total+=v;setWin(total,'HOLD & SPIN');await sleep(T(180,90))}
 if(hs.full){const v=jpVal('GRAND',b);pool().GRAND=0;await jackpot('GRAND',v);total+=v;setWin(total,'HOLD & SPIN')}
 await sleep(400);hsEl.classList.remove('on');hsEl.innerHTML='';
 if(!fs)AUDIO.setIntense(false);
 return total;
}
async function jackpot(t,v){
 STATS.ev('jp',t);speak('축하해요~ '+({GRAND:'그랜드',MAJOR:'메이저',MINOR:'마이너',MINI:'미니',MEGA:'메가'})[t]+' 잭팟이에요!');praise(1900);
 const p=document.querySelector(`.plq[data-t="${t}"]`);p&&p.classList.add('hitjp');sfx.jp();buzz([100,50,100,50,300]);boom(t==='GRAND'?3:2);flash();shake();if(t==='GRAND'||t==='MAJOR')shower(true);
 await popup(`<div class="bl"></div><div>${T3(t)}</div><div>${T3('JACKPOT').replace(/t3 pop/,'t3 t3s pop')}</div><div class="num big" style="margin-top:8px">${fmt(v)}</div><button class="go">받기</button>`,{autoMs:auto?2600:0,cls:'jpc t-'+t});
 shower(false);
 p&&p.classList.remove('hitjp');
}
async function collectUI(col,b){
 await sleep(300);
 col.pigs.forEach(([c,r])=>cellEl(c,r).classList.add('col'));sfx.oink();toast('🐷 COLLECT!',1000);
 await sleep(T(700,350));
 let sum=0;
 for(const [c,r,v] of col.coins){const el=cellEl(c,r);el.classList.add('col');sum+=v*b*col.pigs.length;setWin(sum,'COLLECT');sfx.coin();await sleep(T(220,100))}
 if(col.mult>1){toast('x'+col.mult+'!',1100);sfx.lvl();await sleep(600);await countWin(sum,col.amt*b,500)}
 await sleep(300);
 return col.amt*b;
}
async function spinWheel(title,segs,i,labf){
 pop.innerHTML=`<div class="card"><h3>${title}</h3><div class="wheelwrap"><div class="ptr"></div>${wheelSVG(segs,labf)}</div><p id="wres">행운을 빌어요…</p></div>`;pop.classList.add('on');pop.onclick=null;
 const wh=$('wh'),n=segs.length,R=360*6+(360-(i*360/n+180/n));
 await sleep(120);wh.style.transform=`rotate(${R}deg)`;sfx.drum(.5);
 let lastSeg=0;const t0=performance.now();
 await new Promise(res=>{const st=t=>{let a=0;try{const m=new DOMMatrix(getComputedStyle(wh).transform);a=Math.atan2(m.b,m.a)*180/Math.PI}catch(e){}
  const seg=Math.floor(((a%360)+360)%360/(360/n));if(seg!==lastSeg){lastSeg=seg;sfx.wtick()}
  if(t-t0<5300)requestAnimationFrame(st);else res()};requestAnimationFrame(st)});
}
function wheelSVG(segs,labf=v=>v>=500?'MEGA':v+'x'){
 const n=segs.length,R=48,cols=['#ff2a44','#ffd34d','#2f7dff','#22c24f','#b04bff','#ff9a1f'];
 return `<svg viewBox="-50 -50 100 100"><circle r="50" fill="url(#gG)"/><g id="wh">${segs.map((s,i)=>{const a0=(i*360/n-90)*Math.PI/180,a1=((i+1)*360/n-90)*Math.PI/180,am=((i+.5)*360/n-90);
  const p=`M0 0L${R*Math.cos(a0)} ${R*Math.sin(a0)}A${R} ${R} 0 0 1 ${R*Math.cos(a1)} ${R*Math.sin(a1)}z`;
  const lab=labf(s[0]),top=s[0]===Math.max(...segs.map(q=>q[0]));
  return `<path d="${p}" fill="${s[2]||(top?'#111':cols[i%cols.length])}" stroke="#fff" stroke-width=".6"/><text transform="rotate(${am+90}) translate(0 -33)" text-anchor="middle" font-family="Bungee,sans-serif" font-size="${lab.length>4?6.5:8}" fill="#fff" stroke="#000" stroke-width="1.2" paint-order="stroke">${lab}</text>`}).join('')}</g><circle r="9" fill="url(#cG)" stroke="#6e3f03" stroke-width="1.5"/></svg>`;
}
async function wheelUI(w,b){return await wheelUp(b,'벨 3개! 휠 업그레이드 보너스')}

async function jpWheelUI(w,b){
 AUDIO.setIntense(true);sfx.jp();flash();shake();
 await cinematic(0,{big:'WHEEL',line:'JACKPOT GUARANTEED',sub:'잭팟 확정! 어떤 잭팟일까?',btn:'SPIN'});
 const segs=G.SEG.map(t=>[t,1,GAMES.JCOL[t]]);
 await spinWheel('JACKPOT WHEEL',segs,w.i,t=>t);
 const v=jpVal(w.tier,b);pool()[w.tier]=0;$('wres').innerHTML=`<b style="font-size:28px;color:#ffd34d">${w.tier}!</b>`;
 await sleep(1200);pop.classList.remove('on');
 await jackpot(w.tier,v);
 if(!fs)AUDIO.setIntense(false);
 return v;
}
/* ---------- free game cinematic ---------- */
const TOPS={love:'bear',vault:'W',toad:'r88',olympus:'cro',buffalo:'buf',dragon:'drg',tiger:'tig',ocean:'wha',egypt:'msk',panda:'W',piggy:'P',lucky:'r7'};
const CMODE={vault:'run',toad:'rise',olympus:'fly',dragon:'fly',ocean:'rise'};
const CDUST={love:'💗',vault:'🪙',toad:'🪙',olympus:'✨',buffalo:'💨',tiger:'🐾',piggy:'🪙',panda:'🌸',egypt:'✨',dragon:'🔥',ocean:'🫧',lucky:'🍀'};
let buying=false,superNext=false;
async function cinematic(n,o={}){
 const id=G.id,stage=document.querySelector('.stage');
 {const isFS=!o.big||/FREE/.test(o.line||'');announce(isFS?'FREE GAMES!':'BONUS GAME!',isFS?'프리 게임':'보너스 게임');speak(isFS?'축하해요~ 프리게임이에요!':'와~ 보너스 게임이에요!');praise()}
 AUDIO.setIntense(true);AUDIO.duck(true);sfx.whoosh();
 if(RM){await fsSign(n,o);AUDIO.duck(false);return}
 const up=stage.animate([{transform:'translateY(0)'},{transform:'translateY(-150vh)'}],{duration:650,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'});
 await sleep(480);
 const cv=document.createElement('div');cv.className='cine';
 cv.innerHTML=`<img class="cbg" src="${U(DECOR.pano(id))}" alt=""><div class="cglow"></div>`;
 document.body.appendChild(cv);cv.animate([{opacity:0},{opacity:1}],{duration:350,fill:'forwards'});
 await sleep(350);
 const W=innerWidth,H=innerHeight,N=innerWidth*innerHeight>600000?9:7,img=o.heart?U(`<svg viewBox="0 0 100 100">${ICONS['💖']||ICONS['💌']}</svg>`):U(typeof FACES!=='undefined'&&FACES[id]?FACES[id]:CHARS[id]),mode=o.heart?'rise':CMODE[id]||'run',sz=Math.min(W,H)*.6,hy=H*.6;
 sfx.rumble(2.8);
 const shk=setInterval(()=>{shake();buzz(25)},380);
 for(let i=0;i<N;i++){
  const d=document.createElement('img');d.src=img;d.className='runner';d.style.width=sz+'px';d.style.marginLeft=(-sz/2)+'px';d.style.marginTop=(-sz)+'px';cv.appendChild(d);
  const lane=(i%5-2)*1.1+(Math.random()-.5)*.7,ph=Math.random()*6,fr=[];
  for(let k=0;k<=14;k++){const t=k/14;let x,y,sc,r=0,op=1;
   if(mode==='fly'){sc=.05+t*t*2.6;x=W/2+Math.sin(t*6+ph)*W*.18*(1+t*2)+lane*W*.04*t*4;y=H*.35+Math.cos(t*5+ph)*H*.06+t*t*H*.8;r=Math.sin(t*6+ph)*18}
   else if(mode==='rise'){sc=.4+t*1.5;x=W/2+lane*W*.13+Math.sin(t*8+ph)*30;y=H*1.25-t*H*1.5;r=Math.sin(t*7+ph)*10}
   else{sc=.06+t*t*3.2;x=W/2+lane*W*.05*(1+t*8);y=hy+t*t*H*.95-Math.abs(Math.sin(t*22+ph))*sz*.12*sc;r=Math.sin(t*22+ph)*5}
   if(t>.85)op=1-(t-.85)/.15;
   fr.push({transform:`translate(${x}px,${y}px) scale(${sc}) rotate(${r}deg)`,opacity:op})}
  d.animate(fr,{duration:2000,delay:i*210,easing:'linear',fill:'both'});
 }
 const dk=o.heart?'💕':CDUST[id],dsrc=ICONS[dk]?IURL(dk):null,dt=setInterval(()=>{for(let j=0;j<2;j++){const s=document.createElement(dsrc?'img':'span');s.className='sp';if(dsrc){s.src=dsrc;s.alt='';const z=30+Math.random()*40;s.style.width=s.style.height=z+'px'}else s.textContent=dk;s.style.fontSize=(30+Math.random()*40)+'px';cv.appendChild(s);const x=W*(.2+Math.random()*.6),y=H*(.6+Math.random()*.35);
  s.animate([{transform:`translate(${x}px,${y}px) scale(.3)`,opacity:.9},{transform:`translate(${x+(Math.random()-.5)*200}px,${y-80-Math.random()*120}px) scale(1.6)`,opacity:0}],{duration:900,easing:'ease-out'}).onfinish=()=>s.remove()}},140);
 await sleep(2000+N*210-300);
 clearInterval(shk);clearInterval(dt);flash();sfx.boom();
 clearWins();const saved=cur;cur=Array.from({length:G.cols},()=>Array.from({length:G.rows},()=>({s:TOPS[id]})));drawStatic();
 cv.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).onfinish=()=>cv.remove();
 up.cancel();stage.animate([{transform:'translateY(-150vh)'},{transform:'translateY(14px)',offset:.78},{transform:'translateY(0)'}],{duration:700,easing:'ease-out'});
 await sleep(720);shake();buzz(80);
 const cols=G.mode==='tumble'?tcols:reels;
 for(let c=0;c<cols.length;c++){cols[c].querySelectorAll('.cell,.tc').forEach(e=>e.classList.add('gold'));sfx.ding(c);await sleep(170)}
 burst(60);await sleep(450);
 await fsSign(n,o);
 cur=saved;drawStatic();AUDIO.duck(false);
}
async function fsSign(n,o={}){
 sfx.sign();boom(1);
 const big=o.big||String(n),ln=o.line||'FREE GAMES WON';
 await popup(`<div class="dia${big.length>3?' wide':''}"><div>${T3(big)}<span class="t3 t3s"><span class="ex">${ln}</span><span class="fr">${ln}</span></span></div></div>${o.sub?`<p class="csub">${o.sub}</p>`:''}<button class="go start">${o.btn||'START'}</button>`,{cls:'fsign',autoMs:0});
}
async function buffalonize(u){
 AUDIO.sfx.sign();flash();shake();
 const ic=k=>`<img src="${U(`<svg viewBox="0 0 100 100">${ICONS[k]}</svg>`)}" alt="">`;
 const from={eag:'🦅',wolf:'🐺',cou:'🐆',elk:'🦌'}[u];
 await popup(`<div>${T1('ANIMALS GOT','t3s')}</div><div>${T1('BUFFALONIZED','t3s')}</div><div class="upg"><img src="${U(G.ART[u])}" alt=""><span class="arr">MOVE LIKE</span><img src="${U(G.ART.buf)}" alt=""></div><p>이번 프리게임 동안 이 동물은 전부 버팔로로 나와요!</p><button class="go">좋아!</button>`,{cls:'bw tier-epic',autoMs:auto?2600:0});
}
async function buyFS(){
 if(busy||fs||!G||G.id==='lucky')return;
 const b=bet(),sup=!!G.superBuy,c1=b*(G.buyX||60),c2=b*(G.superX||150);
 const body=sup?`<h3>프리게임 구입</h3><div class="yn2"><button class="opt" data-v="1">프리게임<b>🪙 ${short(c1)}</b></button><button class="opt sup" data-v="2">슈퍼 프리게임<br><small>배수 오브 2배</small><b>🪙 ${short(c2)}</b></button></div><div class="yn"><button class="n" data-v="0">✕</button></div>`
  :`<h3>프리게임 구입</h3><div class="price">🪙 ${short(c1)}</div><p style="color:#ffe9c0">현재 베팅 ${short(b)}의 ${G.buyX||60}배 · 바로 프리게임 시작!</p><div class="yn"><button class="n" data-v="0">✕</button><button class="y" data-v="1">✓</button></div>`;
 const v=await new Promise(res=>{pop.innerHTML=`<div class="card wood">${body}</div>`;pop.classList.add('on');
  pop.onclick=e=>{const x=e.target.closest('[data-v]');if(x){pop.onclick=null;pop.classList.remove('on');res(+x.dataset.v)}else if(!e.target.closest('.card')){pop.onclick=null;pop.classList.remove('on');res(0)}}});
 if(!v)return;
 const cost=v===2?c2:c1;
 if(S.bal<cost){toast('코인 부족!');return}
 S.bal-=cost;STATS.bet(G.id,cost);renderBal(true);S.xp+=cost;buying=true;superNext=v===2;force='fs';sfx.chaching();save();spin();
}
/* ---------- main spin ---------- */
let lastAct=0;
/* 프리게임 멈춤 방지: 프리게임 중 아무 진행 없이 6초 지나면 자동으로 다음 스핀 */
setInterval(()=>{if(fs&&!busy&&!reelsMoving&&G&&!pop.classList.contains('on')&&!document.hidden&&document.body.dataset.g!=='lobby'&&Date.now()-lastAct>6000){lastAct=Date.now();spin()}},2000);
async function spin(){
 if(reelsMoving){if(G.mode!=='tumble')slam();return}
 if(busy||!G)return;
 lastAct=Date.now();
 AUDIO.init();hideDbl();
 const free=!!fs,b=free?fs.bet:bet();
 if(!free&&buying){buying=false}
 else if(!free){
  const cost=Math.round(b*(G.costMul?G.costMul():1));
  if(S.bal<cost){auto=false;renderBtns();toast('코인 부족!');buzz(80);$('charge').animate&&showScreenHint();return}
  S.bal-=cost;STATS.bet(G.id,cost);STATS.spin(G.id);renderBal(false);
  if(G.jp){const p=pool();for(const t in p)p[t]+=b*({GRAND:.004,MAJOR:.003,MINOR:.002,MINI:.001})[t]}
  S.xp+=b;
 }else{fs.left--;fs.n++;banner();announce(`FREE SPIN ${fs.n}`,`남은 ${fs.left}회`,'small')}
 busy=true;reelsMoving=true;clearWins();setWin(free?fs.total:0,free?'FREE SPIN WIN':'WIN');
 $('spin').classList.add('stop');$('spin').querySelector('.spt').textContent='STOP';if(G.id==='lucky'){const lv=$('lever');lv.classList.add('pull');setTimeout(()=>lv.classList.remove('pull'),450)}
 sfx.start();buzz(15);renderJP();
 const o=free?G.spin(true,fs.st):rollOutcome();
 o.grid.forEach(col=>col.forEach(x=>x.b=b));
 let win=0;
 if(G.mode==='tumble'){
  o.steps.forEach(s=>s.grid.forEach(col=>col.forEach(x=>x.b=b)));
  await tumbleIn(o.steps[0].grid);
  reelsMoving=false;spinBtnIdle();
  let acc=0;
  for(let i=0;i<o.steps.length;i++){
   const s=o.steps[i];if(!s.wins.length)break;
   const add=s.win*b;
   showWinsT(s.wins);if(add<b*10)celebrate(add,b);else{sfx.chaching();flash()}
   await countWin((free?fs.total:0)+acc,(free?fs.total:0)+acc+add,T(500,250));acc+=add;
   if(i>0)toast(`연쇄 x${i+1}!`,700);
   await tumbleCascade(s.grid,s.wins,o.steps[i+1].grid);
  }
  win=acc;
  if(o.bm>0){const off=free?fs.total:0;
   o.bombs.forEach(([c,r])=>tEls[c][r].classList.add('hit'));box.classList.add('dim');sfx.boom();if(G.id==='olympus'){AUDIO.voice('zap');flash()}buzz([80,40,160]);
   toast(`${G.multName||'폭죽'} x${o.bm}!`,1400);burst(40);await sleep(900);
   const nw=o.base*o.bm*b;await countWin(off+acc,off+nw,T(900,400));win=nw;
  }
  if(o.scWin){win+=o.scWin*b;showWinsT([{cells:o.scCells}])}
  cur=o.grid;
 }else{
  if(G.preReels)G.preReels(o,API);
  await spinReels(o.grid,free);
  cur=o.grid;reelsMoving=false;spinBtnIdle();
  win=o.total*b;
  showWins(o.wins);
  if(G.post){await G.post(o,b,API);if(free)banner()}
 }
 if(win>0){
  if(free)fs.total+=win;else{S.bal+=win;STATS.win(G.id,win)}
  if(win>=b*10){await sleep(400);await bigWin(win,b)}
  else if(G.mode!=='tumble'){celebrate(win,b);await countWin(free?fs.total-win:0,free?fs.total:win,T(700,350))}
  if(!free)renderBal(true);
  setWin(free?fs.total:win,free?'FREE SPIN WIN':'WIN');
 }
 // features
 if(win>=b*10)mascot('big');else if(win>0)mascot('win');else{loseN++;if(loseN%3===0)mascot('lose',true);else if(Math.random()<.06)mascot('lose')}
 let fx=0;
 if(o.hs){await sleep(500);fx=await holdSpinUI(o.hs,b)}
 if(o.collect){const add=await collectUI(o.collect,b);fx+=add;}
 if(o.wheel){await sleep(500);fx+=await wheelUI(o.wheel,b)}
 if(o.jpw){await sleep(500);mascot('big');fx+=await jpWheelUI(o.jpw,b)}
 if(o.pick){await sleep(500);mascot('big');fx+=await pickBonus(b,{tier:o.pick.tier,emoji:o.pick.emoji||'🦪',jp:true,title:o.pick.title||'PEARL JACKPOT!'})}
 if(o.cash){fx+=o.cash}
 if(!free&&o.bonus){await sleep(500);mascot('big');fx+=await runBonus(o.bonus,b)}
 if(!free&&o.heart){await sleep(400);fx+=await heartBonus(b)}
 if(!free&&(Math.random()<1/400||window.__mystery)){window.__mystery=0;await sleep(400);fx+=await pickBonus(b)}
 if(fx>0){
  if(fx>=b*10)await bigWin(fx,b);else celebrate(fx,b);
  if(free)fs.total+=fx;else{S.bal+=fx;STATS.win(G.id,fx);renderBal(true)}
  setWin(free?fs.total:fx,free?'FREE SPIN WIN':'BONUS WIN');
 }
 if(o.upgrade&&free){for(const u of o.upgrade){await buffalonize(u)}banner()}
 if(o.lvlUp&&free){sfx.lvl();burst(50);await popup(`<h3>LEVEL UP!</h3><p>돼지 ${fs.st.pigs}마리 수집!</p><div class="big num">x${o.lvlUp}</div><p>코인 배수 x${o.lvlUp} · 프리스핀 +10회</p><button class="go">계속</button>`,{autoMs:auto?2200:0})}
 if(o.fsAward){
  await sleep(500);mascot('big');
  if(free){fs.left+=o.fsAward;sfx.scat();announce(`+${o.fsAward} FREE GAMES!`,'추가 프리 게임');speak('프리게임이 더 생겼어요!');praise(1500);banner();await sleep(1500)}
  else{
   await cinematic(o.fsAward,superNext?{line:'SUPER FREE GAMES'}:{});
   STATS.ev('fs',G.id);const fc=G.custom?{n:o.fsAward,m:1}:await fsChoose(o.fsAward);fs={left:fc.n,total:0,bet:b,n:0,mult:fc.m,st:G.fsInit(o.fsAward,superNext)};superNext=false;document.body.classList.add('fs');AUDIO.setIntense(true);banner();
  }
 }
 // level
 while(S.xp>=need()){S.xp-=need();S.lvl++;const bonus=10000*S.lvl;S.bal+=bonus;sfx.lvl();renderBal(true);await popup(`<h3>LEVEL UP!</h3><p>${HER}님 레벨 ${S.lvl} 달성 💕</p><div class="num" style="font-size:32px;color:#fff">+${fmt(bonus)}</div><button class="go">받기</button>`,{autoMs:auto?1800:0})}
 renderLvl();
 if(fs&&fs.left<=0&&free){
  await sleep(600);const fm=fs.mult||1;if(fm>1)await fsMultFx(fm,fs.total);const t=fs.total*fm,fb=fs.bet,fn=fs.n;fs=null;document.body.classList.remove('fs');AUDIO.setIntense(false);
  speak('프리게임 끝! 수고했어요~');shower(true);sfx.pile();
  await popup(`<div class="fsend"><div>${T3('FREE\u00A0GAMES')}</div><div>${T3('COMPLETE').replace(/t3 pop/,'t3 t3s pop')}</div><p>${fn}번의 프리 스핀으로 모은 금액</p><div class="num big fsn" id="fsn">0</div><button class="go">받기</button></div>`,{autoMs:auto?3200:0,cls:'fsendc',onShow:()=>{const el=$('fsn'),t0=performance.now();const st=k=>{const p=Math.min(1,(k-t0)/1400);el.textContent=fmt(t*p*p*(3-2*p));if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)}});
  shower(false);
  if(t>=fb*10)await bigWin(t,fb);
  S.bal+=t;STATS.win(G.id,t);STATS.spinEnd(G.id,t,fb);renderBal(true);setWin(t,'FREE SPINS TOTAL');renderBet();
 }
 if(!free){STATS.spinEnd(G.id,win+fx,b);S.combo=win+fx>0?(S.combo||0)+1:0;if(S.combo>=2)comboFx(S.combo)}
 save();renderJP();renderCharge();
 busy=false;lastAct=Date.now();
 if(!free&&!fs&&!auto&&win+fx>0&&!o.fsAward&&win+fx<b*500)offerDbl(win+fx);
 if(fs||auto){await sleep(fs?T(700,350):(win>0?T(900,500):T(350,150)));if(!busy&&(fs||auto)&&document.body.dataset.g!=='lobby')spin()}
}
function showWinsT(wins){box.classList.add('dim');wins.forEach(w=>w.cells.forEach(([c,r])=>tEls[c][r]?.classList.add('hit')))}
function spinBtnIdle(){$('spin').classList.remove('stop');$('spin').querySelector('.spt').textContent='SPIN'}
function banner(){if(!fs)return;const ex=G.id==='egypt'?' · x3':G.id==='piggy'?` · 코인 x${fs.st.lvl} · 🐷${fs.st.pigs}`:G.id==='olympus'?` · 누적 x${fs.st.mult}${fs.st.sup?' · SUPER':''}`:G.id==='love'&&G.COURSE?` · 💕 ${G.COURSE[fs.st.step][0]} x${fs.st.mult}`:G.id==='buffalo'?` · 황금🦬 ${fs.st.golds}/4${fs.st.upg.length?` · 변신 ${fs.st.upg.length}`:''}`:'';$('banner').textContent=`FREE SPINS ${fs.n} / ${fs.n+fs.left}${ex}${fs.mult>1?` · 전체 ×${fs.mult}`:''}`}
function showScreenHint(){if(S.bal<BETS[0])toast('로비에서 무료충전!',1500)}

/* ---------- double up ---------- */
let dblAmt=0,dblT=0;
function offerDbl(a){dblAmt=a;$('dbl').textContent=`더블업 ${short(a*2)}?`;$('dbl').classList.add('on');clearTimeout(dblT);dblT=setTimeout(hideDbl,8000)}
function hideDbl(){$('dbl').classList.remove('on');dblAmt=0;clearTimeout(dblT)}
$('dbl').onclick=e=>{e.stopPropagation();if(busy||!dblAmt)return;const a=dblAmt;hideDbl();sfx.click();gamble(a)};
async function gamble(amount){
 busy=true;S.bal-=amount;STATS.bet(G.id,amount);renderBal(false);let cur=amount,round=0;const hist=[];
 AUDIO.setIntense(true);
 const SU=[['♥','#e0102a','1'],['♦','#e0102a','1'],['♣','#111','0'],['♠','#111','0']];
 for(;;){
  const ch=await new Promise(res=>{
   pop.innerHTML=`<div class="card"><h3>더블업${round?` ${round}연승`:''}</h3><p>카드 색을 맞히면 두 배! (최대 5연승)</p><div class="gtable">${hist.map(x=>`<span style="color:${x[1]}">${x[0]}</span>`).join('')}</div><div class="flipc" id="fcd"><div class="in"><div class="ba">?</div><div class="fa" id="ffd"></div></div></div><div class="num" style="font-size:clamp(20px,6vw,26px);color:#fff">${fmt(cur)} → <span style="color:#ffd34d">${fmt(cur*2)}</span></div><div class="gbtns"><button class="red" data-c="1">빨강 ♥♦</button><button class="blk" data-c="0">검정 ♣♠</button><button class="take" data-c="t">그만하고 ${fmt(cur)} 받기</button></div></div>`;
   pop.classList.add('on');pop.onclick=e=>{const x=e.target.closest('[data-c]');if(x)res(x.dataset.c)};
  });
  pop.onclick=null;if(ch==='t')break;
  pop.querySelectorAll('.gbtns button').forEach(x=>x.disabled=true);
  sfx.drum(.8);await sleep(800);
  const su=SU[Math.floor(Math.random()*4)];const ff=$('ffd');ff.textContent=su[0];ff.style.color=su[1];$('fcd').classList.add('f');sfx.flip();hist.push(su);
  await sleep(560);
  if(su[2]===ch){cur*=2;round++;sfx.chaching();burst(30);flash();toast('x2 성공!',800);await sleep(1000);if(round>=5){toast('5연승!',1000);await sleep(700);break}}
  else{cur=0;sfx.lose();buzz(200);shake();toast('꽝…',1100);await sleep(1400);break}
 }
 pop.classList.remove('on');AUDIO.setIntense(false);
 if(cur>0){S.bal+=cur;STATS.win(G.id,cur);setWin(cur,'더블업 성공');celebrate(cur,amount,[innerWidth/2,innerHeight*.4])}else setWin(0,'더블업 실패');
 renderBal(true);save();busy=false;
}
/* ---------- mystery pick ---------- */
const PICKE={love:'🎁',vault:'🏦',toad:'🪙',olympus:'🏺',egypt:'🏺',buffalo:'💰',lucky:'🎁',panda:'🥠',piggy:'🥚',dragon:'🧧',tiger:'🥥',ocean:'🐚'};
const PT=[['MINI',10,60],['MINOR',30,28],['MAJOR',100,10.5],['GRAND',1000,1.5]];
async function pickBonus(b,opt={}){const PE=opt.emoji||PICKE[G.id];
 AUDIO.setIntense(true);sfx.jp();flash();shake();burst(40);
 await cinematic(0,{big:'PICK',line:opt.jp?'JACKPOT PICK BONUS':'MYSTERY PICK BONUS',sub:`<b>${opt.title||'미스터리 보너스'}</b><br>12개 중 같은 잭팟 3개를 먼저 모으면 당첨!<br>${opt.jp?'잭팟 확정! MINI~GRAND':'MINI 10배 · MINOR 30배 · MAJOR 100배 · GRAND 1000배'}`});
 const tg=opt.tier?PT.findIndex(t=>t[0]===opt.tier):wpick(PT.map((t,i)=>[i,t[2]]));
 const seq=[tg,tg];PT.forEach((t,i)=>{if(i!==tg){const k=Math.floor(Math.random()*3);for(let j=0;j<k;j++)seq.push(i)}});
 for(let i=seq.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[seq[i],seq[j]]=[seq[j],seq[i]]}seq.push(tg);
 const cnt=[0,0,0,0];let k=0;
 const tiers=()=>PT.map((t,i)=>`<div style="color:${['#57e07a','#4fb3ff','#d07bff','#ff5252'][i]}">${t[0]}<b>${'●'.repeat(cnt[i])}${'○'.repeat(3-cnt[i])}</b></div>`).join('');
 pop.innerHTML=`<div class="card"><h3>상자를 골라요!</h3><div class="ptiers" id="ptier">${tiers()}</div><div class="pgrid" id="pgrid">${Array.from({length:12},(_,i)=>`<button data-i="${i}">${PE}</button>`).join('')}</div><p id="pmsg">남은 기회 무제한 · 3개 모이면 끝</p></div>`;
 pop.classList.add('on');pop.onclick=null;
 const grid=$('pgrid');
 await new Promise(res=>{
  let lock=false,at=0;
  const open=btn=>{if(lock||btn.classList.contains('op'))return;const t=seq[k++];cnt[t]++;btn.classList.add('op');btn.dataset.t=t;btn.innerHTML=IMG(coinSVG(PT[t][0],PT[t][0]));sfx.reveal(cnt[t]);buzz(25);$('ptier').innerHTML=tiers();
   if(cnt[t]===2&&t===tg){toast('하나만 더!',700)}
   if(k===seq.length){lock=true;clearInterval(at);res()}};
  grid.onclick=e=>{const x=e.target.closest('button');if(x)open(x)};

 });
 grid.onclick=null;
 const rest=[];PT.forEach((t,i)=>{for(let j=cnt[i];j<3;j++)rest.push(i)});
 [...grid.children].forEach(x=>{if(!x.classList.contains('op')){const t=rest.pop();x.innerHTML=IMG(coinSVG(PT[t][0],PT[t][0]));x.classList.add('dim')}else if(+x.dataset.t===tg)x.classList.add('win');else x.classList.add('dim')});
 const v=opt.jp?jpVal(PT[tg][0],b):PT[tg][1]*b;if(opt.jp)pool()[PT[tg][0]]=0;$('pmsg').innerHTML=`<b style="font-size:24px;color:#ffd34d">${PT[tg][0]} ${fmt(v)}</b>`;
 sfx.jp();burst(tg>=2?150:60);flash();
 await sleep(2200);pop.classList.remove('on');
 if(!fs)AUDIO.setIntense(false);
 return v;
}
/* ---------- daily wheel ---------- */
const DW=[[1e4,20],[3e4,15],[2e4,18],[1e5,8],[5e4,13],[1e6,.6],[2e4,18],[2e5,5],[3e4,15],[5e5,1.5],[5e4,13],[1e5,8]];
const WCOOL=4*3600e3;
function renderLW(){const left=(S.wheelAt||0)-Date.now();$('lwheel').disabled=left>0;$('lwT').textContent=left>0?`다음 무료까지 ${Math.floor(left/3600e3)}:${String(Math.floor(left/60e3)%60).padStart(2,'0')}:${String(Math.floor(left/1e3)%60).padStart(2,'0')}`:'지금 무료! · 최대 100만'}
setInterval(renderLW,1000);
$('lwheel').onclick=async()=>{if($('lwheel').disabled||busy)return;busy=true;AUDIO.init();S.wheelAt=Date.now()+WCOOL;save();renderLW();
 const i=wpick(DW.map((d,i)=>[i,d[1]]));await spinWheel('행운의 휠',DW,i,v=>short(v));
 const v=DW[i][0];$('wres').innerHTML=`<b style="font-size:28px;color:#ffd34d">+${fmt(v)}</b>`;sfx.chaching();burst(80);flash();
 await sleep(1500);pop.classList.remove('on');S.bal+=v;
 if(v>=2e5)await bigWin(v,v/30);else{floatText('+'+fmt(v),[innerWidth/2,innerHeight*.5]);flyCoins(30,[innerWidth/2,innerHeight*.5])}
 renderBal(true);save();busy=false};
/* ---------- mascot ---------- */
function PED(kind){
 const coins=Array.from({length:18},(_,i)=>{const x=60+((i*53)%180),y=kind==='pot'?60-((i*7)%26):96-Math.floor(i/6)*16+((i*11)%6);return `<ellipse cx="${x}" cy="${y+4}" rx="18" ry="7" fill="#7a4503"/><ellipse cx="${x}" cy="${y}" rx="18" ry="7" fill="url(#cG)" stroke="#6e3f03" stroke-width="1.5"/><ellipse cx="${x-4}" cy="${y-2}" rx="7" ry="2" fill="#fff" opacity=".6"/>`}).join('');
 if(kind==='pot')return `<svg viewBox="0 0 300 170"><ellipse cx="150" cy="160" rx="120" ry="10" fill="#000" opacity=".45"/><path d="M40 70h220c0 60-30 92-110 92S40 130 40 70z" fill="url(#tR)"/><path d="M40 70h220c0 60-30 92-110 92S40 130 40 70z" fill="url(#vig)"/><rect x="34" y="66" width="232" height="16" rx="8" fill="url(#gF)"/><path d="M60 110q90 20 180 0" stroke="url(#gF)" stroke-width="8" fill="none"/><circle cx="150" cy="126" r="16" fill="url(#cG)" stroke="#6e3f03" stroke-width="2"/>${coins}<ellipse cx="150" cy="40" rx="70" ry="14" fill="#fff6c0" opacity=".25"/></svg>`;
 return `<svg viewBox="0 0 300 130"><ellipse cx="150" cy="120" rx="130" ry="10" fill="#000" opacity=".45"/>${coins}</svg>`}
let mbT=0;
const PRAISE=[`역시 ${HER}이 대단해~`,`우와, ${HER}이 최고야!`,`${HER}이 손은 진짜 금손이다!`,`역시 내 여자친구!`,`오늘 ${HER}이 운 대박인데?`,`${HER}아 멋지다~`,`우리 ${HER}이 천재 아니야?`,`역시 ${HER}이! 사랑해~`];
function praise(){const p=PRAISE[Math.floor(Math.random()*PRAISE.length)];if(lastSay&&Date.now()-lastSay.at<1500)speak(lastSay.t+' '+p,lastSay.w);else speak(p,'dealer')}
const LOVETAP=[`${HER} 사랑해!`,`${HER}아 오늘도 사랑해~`,`세상에서 ${HER}이가 제일 예뻐`,`${HER}이 보고 싶다…`,`${HER}이 웃는 게 제일 좋아`,`${HER}아 오늘 하루도 수고했어`,`${HER}이는 내 잭팟이야`,`${HER}이 옆에 있으면 행복해`,`${HER}아 밥은 먹었어?`,`우리 ${HER}이 최고야!`,`${HER}이 손잡고 싶다`,`${HER}아 평생 같이 있자`,`${HER}이 생각만 해도 웃음 나`,`힘든 일 있으면 나한테 말해줘`,`${HER}이는 세상에서 제일 소중해`,`${HER}아 꼭 안아줄게`,`오늘도 ${HER}이 덕분에 행복해`,`${HER}이 귀여워 죽겠어`,`${HER}아 내 마음 다 가져가`,`${HER}이랑 데이트하고 싶다`,`${HER}아 많이 많이 사랑해`,`${HER}이 없으면 안 돼`,`오늘 ${HER}이 더 예쁘다`,`${HER}아 고마워, 늘 곁에 있어줘서`];
const LOVEL={win:[`${HER}이 최고!`,`역시 ${HER}!`],big:[`${HER} 부자 됐다!!`,`${HER}이 잭팟 여신!!`],lose:[`${HER}아 힘내!`],idle:[`${HER}이 안녕!`,`${HER} 사랑해 💕`,'주인장이 보고 싶대']};
let loseN=0;
function mascot(kind,shagF){const m=$('masc'),dc=DECOR.get(G.id),L=[...(dc[kind]||dc.idle),...(LOVEL[kind]||[])];m.classList.remove('jump','dance','sad','spin3d','big');void m.offsetWidth;m.classList.add(kind==='big'?'dance':kind==='lose'?'sad':'jump');
 if(kind==='big'||kind==='win'){m.classList.add('spin3d');if(kind==='big')m.classList.add('big');sigFX(kind==='big'?2:1)}
 const shag=kind==='lose'&&!!shagF;const Lx=L.filter(x=>x!=='샤갈!');const talk=shag||kind==='big'||kind==='idle'||(kind==='win'&&Math.random()<.2)||(kind==='lose'&&Math.random()<.5);const b=$('bub');if(talk){const txt=shag?'샤갈!':Lx[Math.floor(Math.random()*Lx.length)]||'';b.textContent=txt;b.classList.add('on');if(G.say)G.say(txt,kind);if(shag)speak('샤갈!')}clearTimeout(mbT);mbT=setTimeout(()=>b.classList.remove('on'),kind==='big'?2800:1700);
 setTimeout(()=>m.classList.remove('jump','dance','sad','spin3d','big'),kind==='big'?2800:1300)}
function loveTap(el){STATS.ev('tap');if(Math.random()<.75){const t=LOVETAP[Math.floor(Math.random()*LOVETAP.length)];if(G&&G.say)G.say(t+' ♥','win');speak(t,'dealer');heartRain(12)}else{mascot('idle');try{AUDIO.voice(SIG[G.id].v)}catch(e){}}
 if(el)el.animate([{scale:'1'},{scale:'1.08'},{scale:'.97'},{scale:'1'}],{duration:550,easing:'ease-out'})}
$('masc').onclick=()=>{STATS.ev('tap');if(Math.random()<.75){const m=$('masc'),b=$('bub'),t=LOVETAP[Math.floor(Math.random()*LOVETAP.length)];m.classList.remove('jump');void m.offsetWidth;m.classList.add('jump');b.textContent=t+' 💕';b.classList.add('on');clearTimeout(mbT);mbT=setTimeout(()=>b.classList.remove('on'),2400);setTimeout(()=>m.classList.remove('jump'),1300);speak(t,'dealer');heartRain(12)}else{mascot('idle');const m=$('masc');m.classList.add('spin3d');setTimeout(()=>m.classList.remove('spin3d'),1100);AUDIO.voice(SIG[G.id].v)}};
const SIG={vault:{e:['🪙','✨','🪙','✨'],m:'jump',v:'roar'},toad:{e:['🪙','✨','🪙','✨'],m:'jump',v:'croak'},olympus:{e:['⚡','✨','💎','✨'],m:'burst',v:'aria'},egypt:{e:['🪲','✨','🪙','✨'],m:'swirl',v:'growl'},buffalo:{e:['💨','🪶','🪙','💨'],m:'quake',v:'moo'},lucky:{e:['🍀','7️⃣','💎','🎲','🪙'],m:'burst',v:'squeak'},
 panda:{e:['🥟','🍡','🌸','🥟'],m:'throw',v:'boing'},piggy:{e:['🪙','🪙','💰','🪙'],m:'fountain',v:'oink'},dragon:{e:['🔥','🔥','🧧','✨'],m:'breath',v:'roar'},
 tiger:{e:['🐾','✨','🍌','🐾'],m:'roar',v:'growl'},love:{e:['💗','✨','💕','🌸'],m:'fountain',v:'boing'},ocean:{e:['🫧','💎','🐚','🫧'],m:'bubbles',v:'bloop'}};
function sigFX(level){
 if(RM||!G)return;const cfg=SIG[G.id];const r=$('mascE').getBoundingClientRect();const ox=r.left+r.width/2,oy=r.top+r.height/2;
 const br=box.getBoundingClientRect(),bx=br.left+br.width/2,by=br.top+br.height/2;
 const pill=document.querySelector('.screen.on .pill');const pr=pill?pill.getBoundingClientRect():{left:0,top:0,width:0,height:0};const px=pr.left+30,py=pr.top+pr.height/2;
 AUDIO.voice(cfg.v);
 if(cfg.m==='quake'||cfg.m==='roar'||level>1){shake();const rg=document.createElement('div');rg.className='ring';rg.style.left=ox+'px';rg.style.top=oy+'px';document.body.appendChild(rg);rg.animate([{transform:'scale(.3)',opacity:1},{transform:`scale(${level>1?14:8})`,opacity:0}],{duration:700,easing:'ease-out'}).onfinish=()=>rg.remove()}
 const n=level>1?30:12;
 for(let i=0;i<n;i++){
  const d=document.createElement('span');d.className='sp';d.textContent=cfg.e[i%cfg.e.length];d.style.fontSize=(level>1?26:20)+Math.random()*18+'px';document.body.appendChild(d);
  const a=Math.random()*Math.PI*2,R=120+Math.random()*(level>1?260:140);let k;
  const rot=`rotateY(${(Math.random()<.5?-1:1)*720}deg) rotateZ(${Math.random()*360}deg)`;
  if(cfg.m==='throw'||cfg.m==='fountain'){const tx=cfg.m==='throw'?px:ox+(Math.random()-.5)*260,ty=cfg.m==='throw'?py:oy+200;const mx=(ox+tx)/2+(Math.random()-.5)*120,my=Math.min(oy,ty)-120-Math.random()*160;
   k=[{transform:`translate3d(${ox}px,${oy}px,0) scale(.3)`},{transform:`translate3d(${mx}px,${my}px,0) scale(1.3) rotateY(360deg)`,offset:.45},{transform:`translate3d(${tx}px,${ty}px,0) scale(.6) rotateY(720deg)`,opacity:cfg.m==='throw'?1:0}]}
  else if(cfg.m==='breath'){const ang=Math.atan2(by-oy,bx-ox)+(Math.random()-.5)*.5,D=Math.hypot(bx-ox,by-oy)*(.6+Math.random()*.6);
   k=[{transform:`translate3d(${ox}px,${oy-20}px,0) scale(.4)`},{transform:`translate3d(${ox+Math.cos(ang)*D}px,${oy+Math.sin(ang)*D}px,0) scale(${1.6+Math.random()}) ${rot}`,opacity:0}]}
  else if(cfg.m==='bubbles'){const x=ox+(Math.random()-.5)*200;k=[{transform:`translate3d(${ox}px,${oy}px,0) scale(.3)`},{transform:`translate3d(${x+20}px,${oy-180}px,0) scale(1)`,offset:.5},{transform:`translate3d(${x-20}px,${oy-420-Math.random()*200}px,0) scale(1.3)`,opacity:0}]}
  else if(cfg.m==='swirl'){const a2=a+Math.PI;k=[{transform:`translate3d(${ox}px,${oy}px,0) scale(.3)`},{transform:`translate3d(${ox+Math.cos(a)*R*.6}px,${oy+Math.sin(a)*R*.4-80}px,0) scale(1.2) rotateY(360deg)`,offset:.5},{transform:`translate3d(${ox+Math.cos(a2)*R}px,${oy-200-Math.random()*200}px,0) scale(.8) rotateY(720deg)`,opacity:0}]}
  else{k=[{transform:`translate3d(${ox}px,${oy}px,0) scale(.3)`},{transform:`translate3d(${ox+Math.cos(a)*R}px,${oy+Math.sin(a)*R}px,0) scale(1.3) ${rot}`,opacity:0}]}
  const an=d.animate(k,{duration:900+Math.random()*700,delay:i*(level>1?35:50),easing:'cubic-bezier(.2,.7,.4,1)',fill:'both'});an.onfinish=()=>{d.remove();if(cfg.m==='throw')sfx.clink(1,0,.035)};
 }
 if(level>1)giant();
}
function giant(){if(RM||!G)return;const d=document.createElement('div');d.className='giant';d.innerHTML=IMG(CHARS[G.id]);document.body.appendChild(d);
 d.animate([{transform:'scale(0) rotateY(0)',opacity:0},{transform:'scale(1.15) rotateY(540deg)',opacity:1,offset:.35},{transform:'scale(1) rotateY(720deg)',opacity:1,offset:.7},{transform:'scale(.2) translateY(60vh) rotateY(900deg)',opacity:0}],{duration:1900,easing:'cubic-bezier(.3,1.2,.5,1)'}).onfinish=()=>d.remove()}
/* ---------- bonus games ---------- */
const LADT={egypt:{t:'피라미드 오르기',top:'👑',st:'🧱',tok:'🐫'},ocean:{t:'보물 지도',top:'💰',st:'🏝️',tok:'🐙'},tiger:{t:'정글 사다리',top:'🏆',st:'🌿',tok:'🐯'}};
async function ladderBonus(b){
 const T=LADT[G.id]||LADT.egypt,M=[2,4,6,10,15,25,40,70,120,250],P=[.9,.85,.8,.75,.7,.62,.55,.5,.45,.4];
 AUDIO.setIntense(true);sfx.jp();flash();
 await cinematic(0,{big:'CLIMB',line:'LADDER BONUS',sub:`<b>${T.t}</b><br>한 칸씩 올라갈수록 상금이 커져요. 실패하면 상금 절반!<br>꼭대기 ${M[9]}배 · 언제든 멈추고 받을 수 있어요`,btn:'GO'});
 let lv=-1,prize=0,state='go';
 const cell=i=>{const c=i<lv?'done':i===lv?(state==='fail'?'fail':'done cur'):'';return `<div class="${c}"><em>${i===lv?(state==='fail'?'💥':T.tok):i===9?T.top:T.st}</em>x${M[i]}<small>${short(M[i]*b)}</small></div>`};
 const order=[9,8,7,6,5,0,1,2,3,4];
 const render=msg=>{pop.innerHTML=`<div class="card bcard"><h3>${T.t}</h3><div class="lad">${order.map(cell).join('')}</div><div class="prize">${fmt(prize)}</div><p id="lmsg">${msg||''}</p>${state==='go'?`<div class="gbtns"><button class="red" data-c="up">⬆ 올라가기 (${Math.round(P[lv+1]*100)}%)</button><button class="take" data-c="take" style="grid-column:auto">받고 끝내기</button></div>`:''}</div>`;pop.classList.add('on')};
 render(`다음 칸: x${M[0]}`);
 for(;;){
  let ch;ch=await new Promise(res=>{pop.onclick=e=>{const x=e.target.closest('[data-c]');if(x)res(x.dataset.c)}});
  pop.onclick=null;if(ch==='take'&&lv>=0)break;
  pop.querySelectorAll('.gbtns button').forEach(x=>x.disabled=true);sfx.drum(.6);await sleep(650);
  if(Math.random()<P[lv+1]){lv++;prize=M[lv]*b;AUDIO.sfx.step(lv);buzz(30);if(lv>=9){state='top';render('꼭대기 도착!! 🎉');sfx.jp();burst(120);flash();await sleep(1800);break}render(`성공! 다음 칸 x${M[lv+1]}`);if(lv>=4)burst(20)}
  else{state='fail';prize=lv<0?b:Math.floor(prize/2);AUDIO.sfx.fail();shake();buzz(200);render(`앗! 미끄러졌어요… 상금 절반 ${fmt(prize)}`);await sleep(1800);break}
 }
 pop.classList.remove('on');if(!fs)AUDIO.setIntense(false);return prize;
}
const WTIERS=[{n:'브론즈 휠',c:['#cd7f32','#8a4a1a','#e0a060'],s:[5,8,10,'UP',15,20,5,10,'UP',25,8,15]},{n:'실버 휠',c:['#c0c8d8','#6a7a9a','#e8eef8'],s:[20,30,'UP',50,25,40,'UP',75,30,60,'UP',100]},{n:'골드 휠',c:['#ffd34d','#c8840f','#fff3b0'],s:[100,150,200,300,500,'GRAND',100,250,150,200,300,120]}];
async function wheelUp(b,sub){
 AUDIO.setIntense(true);sfx.jp();flash();
 await cinematic(0,{big:'WHEEL',line:'UPGRADE BONUS',sub:`${sub||'보너스 휠!'}<br>UP이 나오면 더 큰 휠로 업그레이드 — 골드 휠 최대 GRAND`,btn:'SPIN'});
 let v=0;
 for(let t=0;t<3;t++){
  const W=WTIERS[t],i=Math.floor(Math.random()*W.s.length),r=W.s[i];
  const segs=W.s.map((x,k)=>[x,1,x==='UP'?'#ff2a8a':x==='GRAND'?'#111':W.c[k%3]]);
  await spinWheel(`${W.n}${t?' ⬆':''}`,segs,i,x=>x==='UP'?'⬆UP':x==='GRAND'?'GRAND':x+'x');
  if(r==='UP'){$('wres').innerHTML='<b style="font-size:28px;color:#ff8ad0">⬆ 휠 업그레이드!</b>';sfx.fan();flash();burst(40);await sleep(1500);continue}
  if(r==='GRAND'){v=G.jp?jpVal('GRAND',b):1000*b;if(G.jp)pool().GRAND=0;$('wres').innerHTML='<b style="font-size:30px;color:#ff5252">GRAND!!!</b>';await sleep(1200);pop.classList.remove('on');await jackpot('GRAND',v)}
  else{v=r*b;$('wres').innerHTML=`<b style="font-size:28px;color:#ffd34d">${r}배 = ${fmt(v)}</b>`;sfx.jp();burst(60);await sleep(1600)}
  break;
 }
 pop.classList.remove('on');if(!fs)AUDIO.setIntense(false);return v;
}
const MS=['🍒','🔔','💎','7️⃣','👑'],MSW=[5,4,3,2,1],MP3=[10,20,40,80,200],MP2=[1,2,3,5,10];
async function miniSlot(b){
 const T=G.id==='piggy'?'꿀꿀 미니 슬롯':'딤섬 미니 슬롯';
 AUDIO.setIntense(true);sfx.jp();flash();
 await cinematic(7,{line:'MINI SLOT SPINS',sub:`<b>${T}</b><br>슬롯 속 슬롯! 무료 7회 · 같은 그림 3개면 최대 200배`});
 let total=0,left=7;
 const msp=()=>MS[wpick(MSW.map((w,i)=>[i,w]))];
 pop.innerHTML=`<div class="card bcard"><h3>${T}</h3><div class="mslot">${[0,1,2].map(i=>`<div class="mreel"><div class="ms" id="ms${i}"><span>${msp()}</span></div></div>`).join('')}</div><div class="prize" id="mtot">0</div><p id="mleft">남은 스핀 ${left}</p><div class="mpay">${MS.map((s,i)=>`<span>${s}${s}${s} ${MP3[i]}배</span>`).join('')}<span>아무거나 2개 1~10배</span></div></div>`;pop.classList.add('on');pop.onclick=null;
 const H=()=>$('ms0').parentElement.clientHeight;
 while(left>0){
  left--;$('mleft').textContent=`남은 스핀 ${left}`;await sleep(350);
  const res=[0,1,2].map(()=>wpick(MSW.map((w,i)=>[i,w])));
  sfx.start();
  await Promise.all(res.map((r,i)=>new Promise(ok=>{const el=$('ms'+i),h=H(),n=14+i*6;el.style.transition='none';el.style.transform='translateY(0)';el.innerHTML=`<span>${el.lastElementChild?el.lastElementChild.textContent:msp()}</span>`+Array.from({length:n},()=>`<span>${msp()}</span>`).join('')+`<span>${MS[r]}</span>`;el.offsetHeight;el.style.transition=`transform ${T_(700,350)+i*T_(350,150)}ms cubic-bezier(.3,.1,.2,1.06)`;el.style.transform=`translateY(${-(n+1)*h}px)`;setTimeout(()=>{sfx.stop(i);ok()},T_(700,350)+i*T_(350,150))})));
  let pay=0;if(res[0]===res[1]&&res[1]===res[2])pay=MP3[res[0]];else{const c={};res.forEach(r=>c[r]=(c[r]||0)+1);for(const k in c)if(c[k]===2)pay=MP2[k]}
  if(pay){const v=pay*b;total+=v;$('mtot').textContent=fmt(total);toast(`+${short(v)}`,800);if(pay>=10){sfx.fan();burst(50);flash()}else sfx.chaching();buzz(40)}
  await sleep(T_(700,350));
 }
 $('mleft').innerHTML=`<b style="font-size:22px;color:#ffd34d">총 ${fmt(total)}</b>`;await sleep(1500);
 pop.classList.remove('on');if(!fs)AUDIO.setIntense(false);return total;
}
const T_=(a,b)=>S.turbo?b:a;
async function heartBonus(b){
 const L=window.LOVE||{};const notes=L.notes&&L.notes.length?L.notes:['사랑해 💕'];
 await cinematic(0,{big:'LOVE',line:'HEART BONUS',sub:`${L.her||'소현'}만을 위한 하트 보너스 💕`,heart:1});
 AUDIO.sfx.heart();heartRain(50);
 for(let i=0;i<3;i++){const d=document.createElement('div');d.className='giant';d.textContent='💖';d.style.fontSize='min(30vw,30vh)';d.style.left=(30+i*20)+'%';document.body.appendChild(d);d.animate([{transform:'translateY(-80vh) scale(.5) rotateY(0)'},{transform:'translateY(0) scale(1.1) rotateY(360deg)',offset:.6},{transform:'translateY(0) scale(1) rotateY(720deg)',opacity:1,offset:.85},{transform:'scale(0)',opacity:0}],{duration:1800,delay:i*200,easing:'cubic-bezier(.3,1.3,.5,1)'}).onfinish=()=>d.remove()}
 await sleep(1700);
 const mult=[10,15,20,30,50,77][wpick([[0,30],[1,25],[2,20],[3,13],[4,8],[5,4]])],v=mult*b;
 await popup(`<div class="hb" style="font-size:56px;font-family:${GAMES.EF}">💖💖💖</div><h3>${L.her||'소현'} 하트 보너스!</h3><div class="note">"${notes[Math.floor(Math.random()*notes.length)]}"</div><div class="prize">+${fmt(v)}</div><div class="sig" style="color:#fff">- ${L.owner||'태율랜드 주인장'} -</div><button class="go">고마워 자기야 💕</button>`,{cls:'hcard',autoMs:auto?3000:0});
 return v;
}
/* ---------- 보너스 무대 꾸미기 (v5.6) ---------- */
const BTC={love:['#ff6aa8','#ffd0e6','#7a1a4a'],vault:['#3ad06a','#ffd34d','#0a3a1a'],toad:['#ffd34d','#7ae07a','#5a3a00'],olympus:['#7ad8ff','#ffd34d','#1a1a5a'],egypt:['#ffcf4a','#3a8aff','#4a2a00'],ocean:['#3ac8ff','#bfffff','#0a2a5a'],tiger:['#ff8a2a','#ffd34d','#4a1a00'],buffalo:['#e0943a','#ffd34d','#3a1a00'],dragon:['#ff3a3a','#ffd34d','#4a0010'],panda:['#7ae07a','#ff8ab0','#0a3a1a'],piggy:['#ff8ac0','#ffd34d','#6a1a4a'],lucky:['#ffd34d','#ff3a5a','#4a2a00']};
const tc=()=>BTC[G&&G.id]||BTC.lucky;
const SV=(w,h,b)=>U(`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${b}</svg>`);
const rnd=(a,b)=>a+Math.random()*(b-a);
const stars=(n,w,h,c='#fff')=>Array.from({length:n},()=>`<circle cx="${rnd(0,w)|0}" cy="${rnd(0,h)|0}" r="${rnd(.6,2.2).toFixed(1)}" fill="${c}" opacity="${rnd(.4,1).toFixed(2)}"/>`).join('');
const cloud=(x,y,s,o=.85,c='#fff')=>`<g opacity="${o}" fill="${c}"><ellipse cx="${x}" cy="${y}" rx="${40*s}" ry="${14*s}"/><ellipse cx="${x-22*s}" cy="${y-6*s}" rx="${20*s}" ry="${14*s}"/><ellipse cx="${x+14*s}" cy="${y-12*s}" rx="${24*s}" ry="${17*s}"/></g>`;
const SCN={
 sky:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a3a"/><stop offset=".6" stop-color="#4a2a9a"/><stop offset="1" stop-color="#c06ad0"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/>${stars(60,600,160)}${cloud(90,70,1.3,.25)}${cloud(480,50,1.6,.2)}${cloud(300,200,2.4,.18,'#ffd0ff')}
  <g fill="#2a1460" opacity=".85"><rect x="190" y="228" width="220" height="12"/><rect x="200" y="216" width="200" height="12"/><path d="M196 150L300 112L404 150Z"/>${[0,1,2,3,4,5].map(i=>`<rect x="${212+i*32}" y="152" width="14" height="64"/>`).join('')}<rect x="198" y="148" width="204" height="8"/></g>`),
 pond:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ad8ff"/><stop offset="1" stop-color="#dff6ff"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3aa8e0"/><stop offset="1" stop-color="#0a3a7a"/></linearGradient></defs><rect width="600" height="80" fill="url(#a)"/><circle cx="520" cy="34" r="22" fill="#ffe36a"/><circle cx="520" cy="34" r="34" fill="#ffe36a" opacity=".25"/>${cloud(120,40,1,.9)}${cloud(330,28,.8,.8)}
  <path d="M0 70Q150 60 300 72T600 68V80H0Z" fill="#5ab05a"/><rect y="78" width="600" height="182" fill="url(#w)"/>${Array.from({length:9},(_,i)=>`<ellipse cx="${rnd(30,570)|0}" cy="${rnd(100,240)|0}" rx="${rnd(20,40)|0}" ry="4" fill="none" stroke="#fff" stroke-width="1.5" opacity=".35"/>`).join('')}
  ${[[60,200],[540,180],[120,130]].map(([x,y])=>`<path d="M${x} ${y}m-26 0a26 11 0 1 0 52 0l-26 0z" fill="#3ab04a" stroke="#1a6a2a" stroke-width="2"/><circle cx="${x+8}" cy="${y-8}" r="5" fill="#ff8ac0"/>`).join('')}
  ${[10,24,575,588].map(x=>`<path d="M${x} 260Q${x+4} 160 ${x-6} 100" stroke="#3a7a2a" stroke-width="4" fill="none"/><ellipse cx="${x-6}" cy="110" rx="5" ry="16" fill="#7a4a1a"/>`).join('')}`),
 sea:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a8ad0"/><stop offset="1" stop-color="#04163a"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/>${[80,220,380,500].map(x=>`<path d="M${x} 0L${x+40} 0L${x+110} 260L${x+40} 260Z" fill="#fff" opacity=".06"/>`).join('')}
  <path d="M0 240Q150 220 300 238T600 230V260H0Z" fill="#c8a868"/>${[30,90,520,570].map((x,i)=>`<path d="M${x} 260Q${x-14} 210 ${x+6} 170T${x} 100" stroke="${i%2?'#3ad07a':'#1a9a5a'}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}
  ${[[160,248,'#ff6a9a'],[440,246,'#ffa04a']].map(([x,y,c])=>`<path d="M${x} ${y}l-6-30m6 30l10-36m-10 36l18-22m-18 22l-16-18" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`).join('')}${stars(30,600,240,'#bfefff')}`),
 crash:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0424"/><stop offset=".65" stop-color="#3a1460"/><stop offset="1" stop-color="#ff7a4a"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/>${stars(80,600,180)}<circle cx="480" cy="60" r="28" fill="#fff6d0"/><circle cx="492" cy="54" r="26" fill="#2a1050" opacity=".9"/>
  <path d="M0 260L0 200L60 170L120 205L190 150L260 200L330 160L400 210L470 165L540 205L600 175V260Z" fill="#1a0830"/><path d="M0 260L0 230L80 210L160 235L240 215L330 238L420 220L510 240L600 222V260Z" fill="#0a0418"/>${cloud(120,90,1.2,.12)}${cloud(330,130,1.6,.1)}`),
 belt:SV(600,180,`<rect width="600" height="180" fill="#8a1a1a"/><rect width="600" height="180" fill="url(#p)"/><defs><pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 20h40M20 0v40" stroke="#a02a2a" stroke-width="2"/></pattern></defs>
  ${[60,200,340,480].map(x=>`<g><line x1="${x+30}" y1="0" x2="${x+30}" y2="16" stroke="#3a1a00" stroke-width="2"/><ellipse cx="${x+30}" cy="34" rx="20" ry="18" fill="#ff3a3a"/><rect x="${x+18}" y="14" width="24" height="5" fill="#ffd34d"/><rect x="${x+18}" y="49" width="24" height="5" fill="#ffd34d"/><ellipse cx="${x+30}" cy="34" rx="20" ry="18" fill="#ffd34d" opacity=".25"/></g>`).join('')}
  <rect y="70" width="600" height="10" fill="#5a2a10"/>${[20,120,240,380,520].map(x=>`<g transform="translate(${x} 48)"><rect width="44" height="22" rx="5" fill="#d8b070" stroke="#7a4a10" stroke-width="2"/><rect y="-6" width="44" height="8" rx="4" fill="#e8c890" stroke="#7a4a10" stroke-width="2"/></g>`).join('')}`),
 catchz:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb04a"/><stop offset=".6" stop-color="#ffe08a"/><stop offset="1" stop-color="#fff6d8"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/><circle cx="300" cy="300" r="190" fill="#fff" opacity=".35"/>${Array.from({length:12},(_,i)=>`<path d="M300 300L${300+600*Math.cos(Math.PI+i*Math.PI/11)} ${300+600*Math.sin(Math.PI+i*Math.PI/11)}L${300+600*Math.cos(Math.PI+(i+.5)*Math.PI/11)} ${300+600*Math.sin(Math.PI+(i+.5)*Math.PI/11)}Z" fill="#fff" opacity=".12"/>`).join('')}
  ${[70,190,410,530].map((x,i)=>`<g><line x1="${x}" y1="0" x2="${x}" y2="${20+i%2*14}" stroke="#7a3a00" stroke-width="2"/><ellipse cx="${x}" cy="${40+i%2*14}" rx="17" ry="20" fill="#ff3a3a"/><rect x="${x-10}" y="${19+i%2*14}" width="20" height="5" fill="#ffd34d"/><path d="M${x} ${60+i%2*14}v12" stroke="#ffd34d" stroke-width="3"/></g>`).join('')}${cloud(150,120,1,.5)}${cloud(470,100,1.2,.5)}`),
 bamboo:SV(300,300,`<rect width="300" height="300" fill="#d8f4d0"/>${[20,70,130,200,260].map((x,i)=>`<g opacity="${.35+i%2*.25}"><rect x="${x}" y="0" width="${14+i%3*4}" height="300" fill="#5ab04a"/>${[40,110,180,250].map(y=>`<rect x="${x-2}" y="${y+i*9}" width="${18+i%3*4}" height="5" fill="#3a8a2a"/>`).join('')}<path d="M${x+14} ${70+i*20}q20-12 34-6q-16 10-34 6z" fill="#7ad06a"/></g>`).join('')}<rect y="260" width="300" height="40" fill="#8a6a3a"/>`),
 mine:SV(300,300,`<rect width="300" height="300" fill="#4a2e1a"/>${Array.from({length:26},()=>{const x=rnd(0,300),y=rnd(0,300),r=rnd(10,26);return `<path d="M${x} ${y-r}L${x+r} ${y-r/3}L${x+r*.7} ${y+r}L${x-r*.6} ${y+r*.8}L${x-r} ${y}Z" fill="${['#5a3a22','#3a2412','#6a4428'][Math.floor(rnd(0,3))]}" opacity=".9"/>`}).join('')}${Array.from({length:10},()=>`<circle cx="${rnd(0,300)|0}" cy="${rnd(0,300)|0}" r="${rnd(1.5,3.5).toFixed(1)}" fill="#ffd34d"/>`).join('')}`),
 desert:SV(520,160,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a4a"/><stop offset="1" stop-color="#ffe0a0"/></linearGradient></defs><rect width="520" height="160" fill="url(#a)"/><circle cx="420" cy="40" r="24" fill="#fff6c0"/><path d="M60 110L130 30L200 110Z" fill="#c8842a"/><path d="M130 30L200 110H150Z" fill="#a0601a"/><path d="M300 110L350 55L400 110Z" fill="#d0943a"/><path d="M350 55L400 110H365Z" fill="#a8681a"/><path d="M0 120Q130 100 260 118T520 112V160H0Z" fill="#e8b060"/>`),
 jungle:SV(600,200,`<rect width="600" height="200" fill="#2a6a2a"/>${Array.from({length:22},(_,i)=>{const x=i%2?rnd(0,60):rnd(540,600),y=rnd(-10,200),a=rnd(-40,40);return `<path transform="rotate(${a} ${x} ${y})" d="M${x} ${y}q30-20 60 0q-30 20-60 0z" fill="${['#3a9a3a','#5ac04a','#1a7a2a'][i%3]}"/>`}).join('')}`),
 vaultd:SV(300,300,`<defs><radialGradient id="a"><stop offset="0" stop-color="#5a5a66"/><stop offset="1" stop-color="#1a1a22"/></radialGradient></defs><rect width="300" height="300" fill="url(#a)"/>${[30,270].map(x=>[30,270].map(y=>`<circle cx="${x}" cy="${y}" r="9" fill="#8a8a96" stroke="#333" stroke-width="2"/>`).join('')).join('')}<circle cx="150" cy="150" r="140" fill="none" stroke="#7a7a86" stroke-width="10"/>${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<rect x="${150+128*Math.cos(a)-8}" y="${150+128*Math.sin(a)-8}" width="16" height="16" rx="3" fill="#c8c8d0" stroke="#555" stroke-width="2"/>`}).join('')}`),
 felt:SV(300,200,`<defs><radialGradient id="a"><stop offset="0" stop-color="#2a9a5a"/><stop offset="1" stop-color="#0a4a2a"/></radialGradient></defs><rect width="300" height="200" fill="url(#a)"/><ellipse cx="150" cy="100" rx="130" ry="80" fill="none" stroke="#ffd34d" stroke-width="2" opacity=".5"/>`),
 nest:SV(600,160,`<rect width="600" height="160" fill="#c8a060"/>${Array.from({length:70},()=>{const x=rnd(0,600),y=rnd(0,160),a=rnd(0,180);return `<path transform="rotate(${a} ${x} ${y})" d="M${x-18} ${y}q18-6 36 0" stroke="${['#8a5a20','#e0c080','#a07030'][Math.floor(rnd(0,3))]}" stroke-width="3" fill="none"/>`}).join('')}`),
 shelf:SV(600,200,`<rect width="600" height="200" fill="#ffe0ef"/><rect width="600" height="200" fill="url(#p)"/><defs><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="4" fill="#ffc0dc"/></pattern></defs><rect y="168" width="600" height="14" fill="#c07a4a"/><rect y="182" width="600" height="18" fill="#8a4a2a"/>`),
 pinkSky:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb0d8"/><stop offset="1" stop-color="#fff0f8"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/>${cloud(80,60,1.4,.9)}${cloud(300,40,1,.8)}${cloud(520,80,1.5,.9)}${cloud(200,200,2,.6)}${cloud(460,220,1.8,.6)}`),
 lace:SV(120,120,`<rect width="120" height="120" fill="#fff0f6"/><circle cx="60" cy="60" r="40" fill="none" stroke="#ffc8e0" stroke-width="3"/><path d="M60 40c-6-10-22-4-14 8l14 12 14-12c8-12-8-18-14-8z" fill="#ffd8ea"/>`),
 track:SV(600,200,`<rect width="600" height="200" fill="#c89a5a"/>${Array.from({length:40},()=>`<ellipse cx="${rnd(0,600)|0}" cy="${rnd(0,200)|0}" rx="${rnd(4,14)|0}" ry="2" fill="#a87a3a" opacity=".6"/>`).join('')}`),
 prairie:SV(600,260,`<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a5a"/><stop offset=".5" stop-color="#ffd08a"/><stop offset="1" stop-color="#e8b060"/></linearGradient></defs><rect width="600" height="260" fill="url(#a)"/><circle cx="300" cy="110" r="44" fill="#fff0b0"/><path d="M0 150L80 90L150 130L240 70L330 125L420 80L510 130L600 95V260H0Z" fill="#a0583a" opacity=".8"/><path d="M0 170Q150 150 300 168T600 160V260H0Z" fill="#c8843a"/>`)
};
(()=>{const s=document.createElement('style');s.textContent=`
#pop.bstage{background:#000;overflow:hidden}
#pop.bstage .bsbg{position:absolute;inset:-4%;background-size:cover;background-position:center;filter:blur(3px) brightness(.45) saturate(1.3);animation:bsz 18s ease-in-out infinite alternate}@keyframes bsz{to{transform:scale(1.08)}}
#pop.bstage .bsray{position:absolute;left:50%;top:45%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;background:repeating-conic-gradient(var(--bc1) 0 7deg,transparent 7deg 18deg);opacity:.16;animation:bsr 30s linear infinite;mix-blend-mode:screen}@keyframes bsr{to{transform:rotate(360deg)}}
#pop.bstage .bsvig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 40%,#000c 100%)}
#pop.bstage .bspt{position:absolute;width:22px;height:22px;opacity:.85;pointer-events:none;animation:bsfl linear forwards}@keyframes bsfl{from{transform:translateY(0) rotate(0)}to{transform:translateY(-115vh) rotate(360deg)}}
#pop.bstage .bsmasc{position:absolute;left:1%;bottom:0;width:min(17vw,150px);z-index:2;filter:drop-shadow(0 6px 10px #000a);animation:bsmb 2.2s ease-in-out infinite;pointer-events:none}@keyframes bsmb{50%{transform:translateY(-8px) rotate(-3deg)}}
@media (orientation:portrait){#pop.bstage .bsmasc{width:22vw;bottom:auto;top:1%}}
#pop.bstage>.card.bx{position:relative;z-index:3;background:linear-gradient(160deg,color-mix(in srgb,var(--bc3) 82%,transparent),rgba(10,4,24,.9));border:3px solid #ffd34d;box-shadow:0 0 0 3px var(--bc3),0 0 0 6px #ffd34d55,0 0 40px var(--bc1),inset 0 0 30px #0008;backdrop-filter:blur(4px);border-radius:22px;padding-top:10px}
#pop.bstage>.card.bx::before,#pop.bstage>.card.bx::after{content:'';position:absolute;top:-12px;width:30px;height:30px;background:url("${U(`<svg viewBox="0 0 30 30"><path d="M15 1L29 15L15 29L1 15Z" fill="#ffd34d" stroke="#7a4a00" stroke-width="2"/><path d="M15 6L24 15L15 24L6 15Z" fill="#ff3a7a"/><path d="M12 10l3-3 3 3" stroke="#fff" stroke-width="1.6" fill="none"/></svg>`)}") center/contain no-repeat;filter:drop-shadow(0 2px 4px #000a)}
#pop.bstage>.card.bx::before{left:-12px}#pop.bstage>.card.bx::after{right:-12px}
#pop.bstage .bx>h3{position:relative;display:inline-block;margin:-26px auto 6px;padding:6px 44px 9px;font:400 clamp(18px,4.4vmin,26px) 'Black Han Sans',Jua,sans-serif;color:#5a2400;text-shadow:0 1px 0 #fff8,0 0 6px #fff6;background:url("${U(`<svg viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 14L22 8L22 52L0 46L10 30Z" fill="#b07a10"/><path d="M300 14L278 8L278 52L300 46L290 30Z" fill="#b07a10"/><path d="M18 4H282V56H18Z" fill="#e0a020"/><path d="M18 4H282V30H18Z" fill="#ffd34d"/><path d="M18 4H282V56H18Z" fill="none" stroke="#7a4a00" stroke-width="3"/><path d="M26 10H274" stroke="#fff6c0" stroke-width="2"/></svg>`)}") center/100% 100% no-repeat;filter:drop-shadow(0 4px 6px #0008)}
#pop.bstage .bx .prize{display:inline-block;min-width:44%;padding:4px 22px;margin:8px auto 2px;border-radius:16px;background:linear-gradient(#1a0a08,#000);border:3px solid #ffd34d;box-shadow:0 0 0 2px #7a4a00,0 0 18px #ffb00088,inset 0 0 14px #ff8a0044;font:900 clamp(22px,6vmin,36px) Cinzel,serif;color:#ffe36a;text-shadow:0 0 10px #ff9a00,0 2px 0 #7a3a00;position:relative}
#pop.bstage .bx .prize::before{content:'BONUS WIN';position:absolute;left:50%;top:-11px;transform:translateX(-50%);font:900 10px Arial;letter-spacing:.2em;color:#3a1a00;background:#ffd34d;border-radius:8px;padding:1px 8px}
#pop.bstage .bx .prize.up{animation:bsup .45s cubic-bezier(.2,1.8,.4,1)}@keyframes bsup{40%{transform:scale(1.18);box-shadow:0 0 0 2px #7a4a00,0 0 40px #ffd34d}}
#pop.bstage .bx p#bxm{font:400 clamp(13px,3.6vmin,17px) Jua,sans-serif;color:#fff;text-shadow:0 2px 0 #000}
.bxring{position:fixed;width:20px;height:20px;border-radius:50%;border:3px solid #ffd34d;pointer-events:none;z-index:30;animation:bxring .6s ease-out forwards}@keyframes bxring{to{transform:scale(6);opacity:0}}
.bxstar{position:fixed;width:16px;height:16px;pointer-events:none;z-index:30;background:url("${U(`<svg viewBox="0 0 20 20"><path d="M10 0L12.5 7.5L20 10L12.5 12.5L10 20L7.5 12.5L0 10L7.5 7.5Z" fill="#fff6c0"/></svg>`)}") center/contain}
/* 장면 배경 */
.sky{background:url("${SCN.sky}") center/cover!important}.pond{background:url("${SCN.pond}") center/cover!important}.sea{background:url("${SCN.sea}") center/cover!important}
.crash{background:url("${SCN.crash}") center/cover!important}.belt{background:url("${SCN.belt}") center top/cover!important}.belt::before{top:62%!important}
.catchz{background:url("${SCN.catchz}") center/cover!important}.stk{background:url("${SCN.bamboo}") center/cover!important}
.mines{padding:10px;border-radius:14px;background:url("${SCN.mine}") center/cover;box-shadow:inset 0 0 20px #000}
.cups{background:url("${SCN.desert}") center/cover;border-radius:14px}.board{padding:8px;border-radius:14px;background:url("${SCN.jungle}") center/cover}
.safe{background:url("${SCN.vaultd}") center/cover;border-radius:50%;padding:6%;box-sizing:border-box}
.hilo{padding:12px;border-radius:18px;background:url("${SCN.felt}") center/cover;box-shadow:inset 0 0 20px #0008;border:4px solid #8a5a20}
.eggs{padding:8px;border-radius:14px;background:url("${SCN.nest}") center/cover}.pigs{padding:10px;border-radius:14px;background:url("${SCN.shelf}") center/cover}.pigs button{color:#a0306a;text-shadow:0 1px 0 #fff}
.bal{padding:8px;border-radius:14px;background:url("${SCN.pinkSky}") center/cover}.mem{padding:8px;border-radius:14px;background:url("${SCN.lace}") center/60px}
.track{background:url("${SCN.track}") center/cover!important;box-shadow:inset 0 0 14px #0008}.runners{background:url("${SCN.prairie}") center/cover;padding:6px;border-radius:12px}
.doors{padding:10px;border-radius:14px;background:repeating-linear-gradient(0deg,#c8944a 0 22px,#b07a30 22px 24px),#c8944a;box-shadow:inset 0 0 20px #0008}
.tapz{background:radial-gradient(#ffe36a88,#3a9a5a55 60%,transparent 72%)!important}
.plk{filter:drop-shadow(0 0 12px var(--bc1))}
.scard{background:linear-gradient(#fff6d8,#ffe08a)!important;border:4px double #b07a10!important;box-shadow:0 6px 16px #0008}
.push{border:6px solid #ffd34d;box-shadow:0 0 0 3px #a0306a,0 0 20px #ff8ac0}.push::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,#fff 2px,transparent 3px) 0 0/22px 22px;opacity:.25;animation:bsbl 1s steps(2) infinite}@keyframes bsbl{50%{opacity:.6}}
.orb{box-shadow:0 0 24px #7ad8ff,0 0 0 3px #fff8!important}
`;document.head.appendChild(s)})();
let BSP=null;
function stageOn(){if(pop.classList.contains('bstage'))return;const c=tc();pop.classList.add('bstage');pop.style.setProperty('--bc1',c[0]);pop.style.setProperty('--bc2',c[1]);pop.style.setProperty('--bc3',c[2]);
 const bg=document.createElement('div');bg.className='bsbg';bg.style.backgroundImage=`url("${U(DECOR.pano(G.id))}")`;const ray=document.createElement('div');ray.className='bsray';const vg=document.createElement('div');vg.className='bsvig';
 const m=document.createElement('img');m.className='bsmasc';m.src=U(typeof FACES!=='undefined'&&FACES[G.id]?FACES[G.id]:CHARS[G.id]);
 pop.prepend(bg,ray,vg,m);try{AUDIO.play('bonus',true)}catch(e){}
 const dk=CDUST[G.id],src=ICONS[dk]?IURL(dk):null;clearInterval(BSP);
 BSP=setInterval(()=>{if(!src||RM)return;const p=document.createElement('img');p.className='bspt';p.src=src;p.style.left=rnd(0,100)+'%';p.style.top='102%';const d=rnd(5,9);p.style.animationDuration=d+'s';p.style.width=p.style.height=rnd(14,30)+'px';pop.appendChild(p);setTimeout(()=>p.remove(),d*1000)},420)}
function stageOff(){clearInterval(BSP);BSP=null;pop.classList.remove('bstage');pop.querySelectorAll('.bsbg,.bsray,.bsvig,.bsmasc,.bspt').forEach(x=>x.remove());try{AUDIO.play(G.id,true);if(fs)AUDIO.setIntense(true)}catch(e){}}
function sparkAt(el,n=8){if(RM||!el)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;const ring=document.createElement('i');ring.className='bxring';ring.style.left=(cx-10)+'px';ring.style.top=(cy-10)+'px';document.body.appendChild(ring);setTimeout(()=>ring.remove(),650);
 for(let i=0;i<n;i++){const s=document.createElement('i');s.className='bxstar';s.style.left=(cx-8)+'px';s.style.top=(cy-8)+'px';document.body.appendChild(s);const a=Math.random()*6.28,d=rnd(40,110);s.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.2) rotate(180deg)`,opacity:0}],{duration:rnd(450,800),easing:'cubic-bezier(.2,.8,.4,1)'}).onfinish=()=>s.remove()}}

/* ---------- 게임별 전용 보너스 (v5.3) ---------- */
const B2CSS=`
.bx h3{margin:2px 0 6px}.bx .prize{margin:6px 0 2px}.bx p{margin:4px 0}
.bxrow{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap}
.bxbtn{border:0;border-radius:14px;padding:12px 18px;font:400 18px 'Black Han Sans',Jua,sans-serif;color:#fff;background:linear-gradient(#ff5a8a,#c0205a);box-shadow:0 5px 0 #6a0028;min-width:120px}
.bxbtn.g{background:linear-gradient(#3ad06a,#1a8a3a);box-shadow:0 5px 0 #0a4a1a}.bxbtn.y{background:linear-gradient(#ffe36a,#e0a010);color:#4a2a00;box-shadow:0 5px 0 #7a5000}
.bxbtn:active{transform:translateY(3px);box-shadow:0 2px 0 #0008}.bxbtn:disabled{filter:grayscale(1) brightness(.6)}
.bxlife{font:400 16px Jua,sans-serif;color:#fff}.bxlife b{color:#ff6a9a;font-size:20px;letter-spacing:2px}
.bxpop{animation:bxp .45s cubic-bezier(.2,1.8,.4,1)}@keyframes bxp{0%{transform:scale(.2)}}
.bxdim{opacity:.4;filter:grayscale(.6)}
.bres .btier{font:400 clamp(36px,11vmin,64px) 'Black Han Sans',Impact,sans-serif;background:linear-gradient(#fffbe0,#ffd34d 45%,#ff8a00 55%,#fff6c0);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:1.5px #5a1a00;filter:drop-shadow(0 4px 0 #5a1a00) drop-shadow(0 0 14px #ffb000);animation:jkpop .7s cubic-bezier(.2,1.8,.4,1) both,jkwob 1.2s ease-in-out .7s infinite}.bres .btier.t3{background:linear-gradient(#fff,#ff8ad8 40%,#7a3aff 60%,#7affd4);-webkit-background-clip:text;background-clip:text}
@keyframes jkpop{0%{transform:scale(0) rotate(-12deg)}100%{transform:scale(1)}}@keyframes jkwob{50%{transform:scale(1.06) rotate(-2deg)}}
.bxv{font:900 clamp(16px,4.6vmin,26px) Arial;color:#ffe36a;text-shadow:0 2px 0 #000,0 0 8px #ff8a00}
/* 풍선 */
.bal{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;width:min(520px,100%);margin:0 auto}
@media (orientation:landscape){.bal{grid-template-columns:repeat(8,minmax(0,1fr));width:100%}}
.bal button{background:none;border:0;padding:0;aspect-ratio:.8;position:relative;display:grid;place-items:center}
.bal button svg{width:100%;height:100%;animation:bxsw 2s ease-in-out infinite alternate}.bal button:nth-child(3n) svg{animation-delay:-.7s}.bal button:nth-child(4n) svg{animation-delay:-1.3s}
@keyframes bxsw{to{transform:translateY(-6%) rotate(4deg)}}
.bal button.op svg{display:none}.bal button.op{animation:bxp .4s cubic-bezier(.2,1.8,.4,1)}
/* 금고 */
.safe{position:relative;width:min(44vmin,260px);aspect-ratio:1;margin:0 auto}.safe svg{width:100%;height:100%}
.sladder{display:flex;gap:4px;justify-content:center;margin:4px 0}.sladder i{font:900 12px Arial;font-style:normal;padding:3px 7px;border-radius:8px;background:#0006;color:#aaa;border:1px solid #fff3}.sladder i.on{background:linear-gradient(#fff6c0,#ffb000);color:#3a1a00}.sladder i.nx{border-color:#ffd34d;color:#fff;animation:jkblink2 .5s steps(1) infinite}@keyframes jkblink2{50%{opacity:.35}}
/* 두꺼비 탭 */
.tapz{position:relative;width:min(46vmin,270px);aspect-ratio:1;margin:0 auto;border-radius:50%;background:radial-gradient(#ffe36a55,#0000 70%);touch-action:manipulation}
.tapz img{width:100%;height:100%;transition:transform .05s}.tapz.hit img{transform:scale(.9)}
.tbar{height:12px;border-radius:8px;background:#0006;overflow:hidden;width:min(420px,80vw);margin:4px auto}.tbar i{display:block;height:100%;background:linear-gradient(90deg,#3ad06a,#ffd34d,#ff3a5a);width:100%}
.tfly{position:fixed;width:30px;height:30px;pointer-events:none;z-index:40}
/* 번개 */
.sky{position:relative;height:min(30vmin,170px);width:min(600px,86vw);margin:0 auto;border-radius:16px;background:linear-gradient(#1a1440,#3a2a7a 60%,#6a4ab0);overflow:hidden;display:flex;align-items:flex-end;justify-content:center;gap:6px;padding:8px}
.orb{width:min(15vmin,80px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font:900 clamp(15px,4.4vmin,24px) Arial;color:#fff;text-shadow:0 2px 0 #000;background:radial-gradient(circle at 35% 30%,#fff,#7ad8ff 30%,#3a6aff 70%,#1a2a8a);box-shadow:0 0 18px #7ad8ff;animation:bxp .5s cubic-bezier(.2,1.8,.4,1)}
.orb.s{background:radial-gradient(circle at 35% 30%,#fff,#ffe36a 30%,#ff8a00 70%,#8a3a00);box-shadow:0 0 24px #ffd34d}
.bolt{position:absolute;top:0;width:8px;height:100%;background:linear-gradient(#fff,#bfe8ff);filter:drop-shadow(0 0 10px #7ad8ff);clip-path:polygon(40% 0,100% 0,60% 40%,100% 40%,20% 100%,45% 55%,0 55%);animation:bxbolt .35s ease-out forwards}@keyframes bxbolt{from{opacity:1}to{opacity:0}}
/* 문 */
.doors{display:flex;gap:10px;justify-content:center;margin:6px 0}.doors button{width:min(22vmin,120px);aspect-ratio:.7;border:4px solid #8a5a10;border-radius:40% 40% 6px 6px/22% 22% 6px 6px;background:linear-gradient(#e0b050,#a06a10);box-shadow:inset 0 0 0 6px #c88a20,0 6px 0 #4a2a00;font:400 16px 'Black Han Sans',sans-serif;color:#4a2a00;position:relative;overflow:hidden}
.doors button::after{content:'';position:absolute;right:16%;top:52%;width:12%;aspect-ratio:1;border-radius:50%;background:#ffe36a;box-shadow:0 0 6px #fff}
.doors button.open{background:radial-gradient(#ffe36a,#a06a10);animation:bxp .4s}.doors button.mum{background:radial-gradient(#6a5a4a,#2a1a10)}.doors button img{width:80%}
.pyr{display:flex;flex-direction:column-reverse;gap:3px;align-items:center;margin:4px 0}.pyr i{font:900 12px Arial;font-style:normal;padding:2px 10px;border-radius:6px;background:#0006;color:#c8a060}.pyr i.on{background:linear-gradient(#fff6c0,#ffb000);color:#3a1a00}.pyr i.nx{color:#fff;outline:2px solid #ffd34d}
/* 낚시 */
.pond{position:relative;height:min(34vmin,190px);width:min(600px,86vw);margin:0 auto;border-radius:16px;background:linear-gradient(#7ad0ff 0 30%,#2a8ad0 30%,#0a3a7a);overflow:hidden}
.bob{position:absolute;left:50%;top:34%;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:linear-gradient(#ff3a4a 50%,#fff 50%);border:3px solid #222;animation:bxbob 1s ease-in-out infinite}@keyframes bxbob{50%{transform:translateY(6px)}}
.bob.bite{animation:bxbite .12s linear infinite}@keyframes bxbite{50%{transform:translateY(16px)}}
.bang{position:absolute;left:50%;top:6%;transform:translateX(-50%);font:900 46px Arial;color:#ff2a3a;text-shadow:0 3px 0 #fff;display:none}.bang.on{display:block;animation:bxp .2s}
.catch{position:absolute;inset:0;display:grid;place-items:center}.catch img{width:30%;animation:bxjump .7s cubic-bezier(.2,1.6,.4,1)}@keyframes bxjump{0%{transform:translateY(120%) rotate(-40deg)}}
/* 보드 */
.board{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;width:100%;margin:0 auto}
.board div{aspect-ratio:1.15;border-radius:10px;background:linear-gradient(#ffe7b0,#e8b060);border:2px solid #8a5010;display:grid;place-items:center;font:900 clamp(11px,3vmin,16px) Arial;color:#6a3a00;position:relative}
.board div.sp{background:linear-gradient(#ffb0d8,#ff6aa8);color:#fff}.board div.tr{background:linear-gradient(#8a8a9a,#4a4a5a);color:#fff}.board div.tg{background:linear-gradient(#ffe36a,#ff8a00);color:#5a1a00}
.board div img.tk{position:absolute;width:70%;top:-30%;filter:drop-shadow(0 4px 3px #0008);animation:bxp .25s}
.board div.land{box-shadow:0 0 0 3px #fff,0 0 16px #ffd34d}
.dice{width:min(16vmin,80px);aspect-ratio:1;border-radius:16%;background:#fff;border:3px solid #333;display:inline-grid;place-items:center;font:900 clamp(26px,8vmin,44px) Arial;color:#c0102a;box-shadow:0 5px 0 #888}
.dice.roll{animation:bxroll .1s linear infinite}@keyframes bxroll{50%{transform:rotate(15deg) scale(.92)}}
/* 레이스 */
.track{width:100%;margin:0 auto;border-radius:12px;background:repeating-linear-gradient(90deg,#c8a060 0 40px,#b89050 40px 80px);padding:4px;position:relative}
.lane{position:relative;height:min(9vmin,48px);border-bottom:2px dashed #fff6}.lane:last-child{border:0}
.lane img{position:absolute;left:0;height:100%;transform:scaleX(-1)}.lane b{position:absolute;right:4px;top:50%;transform:translateY(-50%);font:900 12px Arial;color:#fff;text-shadow:0 1px 0 #000}
.lane.me{background:#ffffff22}.fin{position:absolute;right:8%;top:0;bottom:0;width:6px;background:repeating-linear-gradient(#000 0 6px,#fff 6px 12px)}
.runners{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;margin:6px auto}.runners button{border:2px solid #fff6;border-radius:12px;background:#0006;color:#fff;font:400 13px Jua,sans-serif;padding:4px}.runners button img{width:60%;display:block;margin:0 auto}.runners button b{display:block;font:900 15px Arial;color:#ffe36a}
/* 알 */
.eggs{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:6px;width:100%;margin:0 auto}
@media (orientation:portrait){.eggs{grid-template-columns:repeat(3,minmax(0,1fr));width:min(340px,80vw)}}
.eggs button{background:none;border:0;padding:0;aspect-ratio:.8;display:grid;place-items:center;position:relative}.eggs button svg{width:100%;height:100%}
.eggs button.sh svg{animation:bxshk .25s}@keyframes bxshk{25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
/* 쌓기 */
.stk{position:relative;width:min(300px,60vw);height:min(52vmin,300px);margin:0 auto;border-radius:12px;background:linear-gradient(#bfe8c0,#6ab06a);overflow:hidden;touch-action:manipulation}
.stk i{position:absolute;height:9%;border-radius:6px;background:linear-gradient(#9ae05a,#4a9a2a);border:2px solid #2a6a1a;box-shadow:inset 0 3px 0 #fff6}
.stk i.cur{background:linear-gradient(#ffe36a,#e0a010);border-color:#8a5a00}.stk i.fall{transition:transform .6s ease-in,opacity .6s;transform:translateY(300%) rotate(25deg);opacity:0}
.stk .pf{position:absolute;left:50%;transform:translateX(-50%);font:900 18px Arial;color:#fff;text-shadow:0 2px 0 #000;animation:bxp .4s}
/* 돼지 */
.pigs{display:flex;gap:10px;justify-content:center;align-items:flex-end}.pigs button{background:none;border:0;padding:0;display:flex;flex-direction:column;align-items:center;color:#fff;font:400 13px Jua,sans-serif}
.pigs button svg{display:block}.pigs button.sh svg{animation:bxshk .2s}.pigs button small{color:#ffe36a}
`;
(()=>{const s=document.createElement('style');s.textContent=B2CSS;document.head.appendChild(s)})();
const bIC=(k,cls='')=>ICONS[k]?`<img class="${cls}" src="${IURL(k)}" alt="" draggable="false">`:k;
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function bx(title,html){stageOn();pop.querySelectorAll(':scope>.card').forEach(x=>x.remove());pop.insertAdjacentHTML('beforeend',`<div class="card bcard bx"><h3>${title}</h3>${html}</div>`);pop.classList.add('on');pop.onclick=null}
function bTot(v,b){const e=$('bxt');if(!e)return;const to=Math.round(v*b),from=+(e.dataset.v||0);e.dataset.v=to;if(to>from){sparkAt(e,10);AUDIO.sfx.sparkle&&AUDIO.sfx.sparkle()}e.classList.remove('up');void e.offsetWidth;e.classList.add('up');const t0=performance.now(),D=420;const f=t=>{const p=Math.min(1,(t-t0)/D);e.textContent=fmt(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
async function bEnd(v,b,msg){const m=$('bxm');if(m)m.innerHTML=`<b style="font-size:22px;color:#ffd34d">${msg||'보너스 끝!'}</b>`;await sleep(900);
 const total=Math.round(v*b),T=v>=40?['LEGENDARY','전설의 대박이에요!',3]:v>=20?['AMAZING','완전 대단해요!',3]:v>=10?['GREAT','잘했어요!',2]:['NICE','좋아요~',1];
 pop.querySelectorAll(':scope>.card').forEach(c=>c.remove());
 pop.insertAdjacentHTML('beforeend',`<div class="card bcard bx bres"><h3>BONUS COMPLETE</h3><div class="btier t${T[2]}">${T[0]}</div><div class="prize" id="bxr">0</div><p id="bxm">${T[1]}${msg?' · '+msg:''}</p><button class="go" id="bxok">받기</button></div>`);
 AUDIO.sfx.bwin&&AUDIO.sfx.bwin(T[2]);flash();burst(Math.min(160,20+v*3));if(T[2]>=2)try{shower(true)}catch(e){}if(T[2]>=3){sfx.jp();shake()}speak(T[1],'ann');
 const e=$('bxr'),t0=performance.now(),D=1500;await new Promise(ok=>{const f=t=>{const p=Math.min(1,(t-t0)/D);e.textContent=fmt(total*(1-Math.pow(1-p,3)));if(Math.random()<.4&&p<1)AUDIO.sfx.tally&&AUDIO.sfx.tally();if(p<1)requestAnimationFrame(f);else ok()};requestAnimationFrame(f)});
 sparkAt(e,16);AUDIO.sfx.chaching();
 await Promise.race([new Promise(r=>{const bt=$('bxok');if(bt)bt.onclick=r}),sleep(auto?2600:4200)]);
 try{shower(false)}catch(e){}pop.classList.remove('on');stageOff();if(!fs)AUDIO.setIntense(false);return total}
const tapWait=el=>new Promise(r=>{const h=e=>{el.removeEventListener('click',h);r(e)};el.addEventListener('click',h)});
const bIntro=(big,line,sub,btn='GO')=>{AUDIO.setIntense(true);sfx.jp();flash();try{AUDIO.sfx.whooshUp()}catch(e){}return cinematic(0,{big,line,sub,btn})};

/* 1. 스위트 러브 · 하트 풍선 터뜨리기 */
const BALC=['#ff6aa8','#ff8ad0','#c58aff','#ff5a7a','#ffa0c8','#ff7ab8'];
const balSVG=c=>`<svg viewBox="0 0 60 80"><path d="M30 62C12 48 4 36 4 24 4 13 12 6 21 6c4 0 7 2 9 5 2-3 5-5 9-5 9 0 17 7 17 18 0 12-8 24-26 38z" fill="${c}" stroke="#fff" stroke-width="2"/><path d="M14 18q3-6 9-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M27 63l3 4 3-4z" fill="${c}"/><path d="M30 67q-4 6 0 12" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`;
async function bBalloon(b){
 await bIntro('POP','BALLOON BONUS','<b>하트 풍선 터뜨리기</b><br>풍선을 터뜨려 상금을 모아요 · <b>×2 풍선</b>은 모은 상금 두 배!<br>깨진 하트 💔 2개가 나오면 끝');
 const items=shuf([1,1,1,2,2,3,3,4,5,8,15].map(v=>({v})).concat([{x2:1},{bk:1},{bk:1},{bk:1},{v:1}]));
 let tot=0,life=2;
 bx('하트 풍선 터뜨리기',`<div class="bxlife">남은 하트 <b id="bxl">💖💖</b></div><div class="bal" id="bal">${items.map((_,i)=>`<button data-i="${i}">${balSVG(BALC[i%BALC.length])}</button>`).join('')}</div><div class="prize" id="bxt">0</div><p id="bxm">풍선을 눌러 터뜨려요!</p>`);
 const g=$('bal');
 await new Promise(res=>{g.onclick=e=>{const btn=e.target.closest('button');if(!btn||btn.classList.contains('op')||life<=0)return;const it=items[+btn.dataset.i];btn.classList.add('op');
  sfx.pop();buzz(20);
  if(it.bk){life--;btn.innerHTML=bIC('💔');AUDIO.sfx.fail();shake();$('bxl').textContent='💖'.repeat(life)+'🖤'.repeat(2-life);$('bxm').textContent=life?'앗 깨진 하트! 한 번 더 깨지면 끝':'하트가 다 깨졌어요!';if(!life){g.onclick=null;res()}}
  else if(it.x2){tot*=2;btn.innerHTML='<span class="bxv" style="font-size:30px">×2</span>';sfx.fan();flash();burst(30);$('bxm').textContent='두 배!!';speak('두 배!','ann')}
  else{tot+=it.v;btn.innerHTML=`<span class="bxv">${it.v}배</span>`;sfx.reveal(Math.min(5,it.v));if(it.v>=8){burst(25);sfx.jjr&&AUDIO.sfx.jjr()}}
  bTot(tot,b)}});
 [...g.children].forEach((x,i)=>{if(!x.classList.contains('op')){const it=items[i];x.classList.add('op','bxdim');x.innerHTML=it.bk?bIC('💔'):it.x2?'<span class="bxv">×2</span>':`<span class="bxv">${it.v}</span>`}});
 return bEnd(Math.max(1,tot),b);
}

/* 2. 머니 볼트 · 금고 다이얼 털기 (타이밍) */
async function bSafe(b){
 await bIntro('CRACK','SAFE CRACK BONUS','<b>금고 다이얼 털기</b><br>바늘이 <b>초록 칸</b>에 올 때 멈춰! 성공할수록 상금 두 배<br>실패하면 절반 · 언제든 받고 끝낼 수 있어요');
 const PZ=[10,20,40,80,160,300],SP=[200,250,300,350,410,470],ZW=[80,64,52,42,34,28];let st=0,prize=0,ang=0,raf=0,z0=0;
 const lad=()=>PZ.map((p,i)=>`<i class="${i<st?'on':i===st?'nx':''}">${p}배</i>`).join('');
 const dial=()=>{const r=44,a0=(z0-90)*Math.PI/180,a1=(z0+ZW[st]-90)*Math.PI/180,x0=50+r*Math.cos(a0),y0=50+r*Math.sin(a0),x1=50+r*Math.cos(a1),y1=50+r*Math.sin(a1);
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#3a3a44" stroke="#c8c8d0" stroke-width="3"/><circle cx="50" cy="50" r="44" fill="#1a1a22"/>${Array.from({length:36},(_,i)=>{const a=i*10*Math.PI/180;return `<line x1="${50+40*Math.sin(a)}" y1="${50-40*Math.cos(a)}" x2="${50+44*Math.sin(a)}" y2="${50-44*Math.cos(a)}" stroke="#888" stroke-width="${i%3?1:2}"/>`}).join('')}
  <path d="M50 50L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z" fill="#3ad06a" opacity=".85"/><circle cx="50" cy="50" r="18" fill="#c8c8d0" stroke="#666" stroke-width="2"/><text x="50" y="55" text-anchor="middle" font-size="12" font-weight="900" font-family="Arial" fill="#333">TL</text>
  <g id="ndl"><path d="M50 8L53 50L47 50Z" fill="#ff3a4a" stroke="#fff" stroke-width="1"/></g></svg>`};
 const newZone=()=>{z0=60+Math.random()*240;$('sdial').innerHTML=dial();$('slad').innerHTML=lad()};
 bx('금고 다이얼 털기',`<div class="sladder" id="slad"></div><div class="safe" id="sdial"></div><div class="prize" id="bxt">0</div><p id="bxm">바늘이 초록 칸에 오면 멈춰!</p><div class="bxrow"><button class="bxbtn" id="sstop">멈춰!</button><button class="bxbtn g" id="stake" disabled>받고 끝내기</button></div>`);
 newZone();let last=performance.now();
 const spin=t=>{ang=(ang+SP[st]*(t-last)/1000)%360;last=t;const n=$('ndl');if(n)n.setAttribute('transform',`rotate(${ang} 50 50)`);raf=requestAnimationFrame(spin)};raf=requestAnimationFrame(spin);
 const tick=setInterval(()=>sfx.tick&&AUDIO.sfx.tick(),140);
 for(;;){const c=await new Promise(r=>{$('sstop').onclick=()=>r('stop');$('stake').onclick=()=>r('take')});
  if(c==='take')break;
  const a=ang,hit=((a-z0+360)%360)<=ZW[st];cancelAnimationFrame(raf);sfx.drum(.5);await sleep(350);
  if(hit){prize=PZ[st];st++;sfx.ding&&AUDIO.sfx.ding();AUDIO.sfx.step(st);burst(15+st*8);bTot(prize,b);
   if(st>=PZ.length){$('bxm').textContent='금고 완전 털기 성공!!';sfx.jp();flash();break}
   $('bxm').textContent=`딸깍! 성공 · 다음은 ${PZ[st]}배 (더 빨라져요)`;$('stake').disabled=false;newZone()}
  else{prize=st?Math.floor(prize/2):2;AUDIO.sfx.fail();shake();buzz(150);$('bxm').textContent=`삐-익! 경보 울림… ${st?'상금 절반':'위로금'}`;bTot(prize,b);await sleep(900);break}
  last=performance.now();raf=requestAnimationFrame(spin)}
 cancelAnimationFrame(raf);clearInterval(tick);$('sstop').disabled=$('stake').disabled=true;
 return bEnd(prize,b);
}

/* 3. 황금 두꺼비 · 두꺼비 탭탭 (6초 연타) */
async function bTap(b){
 await bIntro('TAP!','TAP FRENZY BONUS','<b>두꺼비 탭탭</b><br>6초 동안 두꺼비를 최대한 많이 눌러요!<br>15번·30번 넘으면 코인이 더 커지고, 가끔 황금 탭 +5배');
 let taps=0,tot=0,on=false;const per=()=>taps>=30?.6:taps>=15?.45:.3;
 bx('두꺼비 탭탭!',`<div class="tbar"><i id="ttm"></i></div><div class="tapz" id="tapz"><img src="${U(CHARS.toad)}" alt=""></div><div class="prize" id="bxt">0</div><p id="bxm">시작하려면 두꺼비를 눌러요!</p>`);
 const z=$('tapz'),MU=IURL('🪙');
 await new Promise(res=>{z.onpointerdown=e=>{e.preventDefault();if(!on){on=true;const t0=performance.now();const tm=()=>{const p=Math.min(1,(performance.now()-t0)/6000);$('ttm').style.width=(100-p*100)+'%';if(p<1)requestAnimationFrame(tm);else{on=false;z.onpointerdown=null;res()}};requestAnimationFrame(tm)}
  if(!on)return;taps++;let add=per();if(Math.random()<.05){add+=5;sfx.fan();burst(20);$('bxm').innerHTML='<b style="color:#ffd34d">황금 탭! +5배</b>'}else $('bxm').textContent=`${taps}번! ${taps>=30?'🔥 최고 속도 x2':taps>=15?'빠르다! x1.5':''}`;
  tot+=add;bTot(tot,b);z.classList.add('hit');setTimeout(()=>z.classList.remove('hit'),60);AUDIO.tone(800+Math.min(taps,40)*25,.04,0,'square',.04);if(taps%3===0)AUDIO.sfx.clink(1,0,.04);buzz(8);
  const f=document.createElement('img');f.className='tfly';f.src=MU;const r=z.getBoundingClientRect();f.style.left=(r.left+r.width/2-15)+'px';f.style.top=(r.top+r.height*.4)+'px';document.body.appendChild(f);
  f.animate([{transform:'translate(0,0)'},{transform:`translate(${(Math.random()-.5)*220}px,${-80-Math.random()*120}px) rotate(${Math.random()*360}deg)`,opacity:0}],{duration:600,easing:'cubic-bezier(.2,.8,.4,1)'}).onfinish=()=>f.remove()}});
 return bEnd(Math.max(2,tot),b,`${taps}번 탭!`);
}

/* 4. 올림푸스 · 번개 오브 */
const ORBW=[[1,25],[2,25],[3,20],[4,12],[6,9],[10,6],[25,2.5],[60,.5]];
async function bOrb(b){
 await bIntro('ZEUS','LIGHTNING ORB BONUS','<b>제우스의 번개 오브</b><br>번개를 5번 내려쳐 배수 구슬을 모아요<br>가끔 <b>SUPER ZEUS</b>가 내려와 모은 상금 두 배!');
 let tot=0;
 bx('제우스의 번개 오브',`<div class="sky" id="sky"></div><div class="prize" id="bxt">0</div><p id="bxm">남은 번개 5번</p><div class="bxrow"><button class="bxbtn y" id="zap">⚡ 번개!</button></div>`);
 for(let i=0;i<5;i++){await tapWait($('zap'));$('zap').disabled=true;const sky=$('sky');
  const bo=document.createElement('i');bo.className='bolt';bo.style.left=(10+Math.random()*80)+'%';sky.appendChild(bo);setTimeout(()=>bo.remove(),400);flash();AUDIO.voice('zap');shake();buzz(40);await sleep(300);
  const sup=Math.random()<.08;const v=wpick(ORBW);const o=document.createElement('div');o.className='orb'+(sup?' s':'');o.textContent=sup?'×2':v+'배';sky.appendChild(o);
  if(sup){tot*=2;sfx.jp();burst(40);$('bxm').innerHTML='<b style="color:#ffd34d">SUPER ZEUS! 상금 두 배!</b>';speak('슈퍼 제우스!','ann')}else{tot+=v;sfx.reveal(Math.min(5,v>=10?5:v));if(v>=10){sfx.fan();burst(30)}$('bxm').textContent=`남은 번개 ${4-i}번`}
  bTot(tot,b);await sleep(450);$('zap').disabled=false}
 $('zap').disabled=true;return bEnd(tot,b);
}

/* 5. 이집트 · 피라미드 문 고르기 */
async function bDoor(b){
 await bIntro('DOORS','PYRAMID BONUS','<b>피라미드 탐험</b><br>층마다 문 3개 중 하나! 보물이면 위로, 미라면 상금 절반<br>꼭대기 200배 · 언제든 받고 끝내기');
 const PZ=[8,16,35,80,200],MUM=[1,1,1,1,2];let fl=0,prize=0;
 const pyr=()=>PZ.map((p,i)=>`<i class="${i<fl?'on':i===fl?'nx':''}">${i+1}층 · ${p}배</i>`).join('');
 const draw=m=>{bx('피라미드 탐험',`<div class="pyr">${pyr()}</div><div class="doors" id="drs">${[0,1,2].map(i=>`<button data-i="${i}"></button>`).join('')}</div><div class="prize" id="bxt">${fmt(prize*b)}</div><p id="bxm">${m}</p><div class="bxrow"><button class="bxbtn g" id="dtake" ${fl?'':'disabled'}>받고 끝내기</button></div>`)};
 draw('문을 하나 골라요! (미라 '+MUM[0]+'개)');
 for(;;){const c=await new Promise(r=>{$('drs').onclick=e=>{const x=e.target.closest('button');if(x)r(+x.dataset.i)};$('dtake').onclick=()=>r('t')});
  if(c==='t')break;const bad=shuf([0,1,2]).slice(0,MUM[fl]),btns=[...$('drs').children];$('drs').onclick=null;sfx.drum(.6);await sleep(550);
  btns.forEach((x,i)=>{x.classList.add(bad.includes(i)?'mum':'open');x.innerHTML=bIC(bad.includes(i)?'⚱️':'💎');if(i!==c)x.classList.add('bxdim')});
  if(bad.includes(c)){prize=Math.max(1,Math.floor(prize/2));AUDIO.sfx.fail();shake();buzz(150);bTot(prize,b);$('bxm').textContent='미라다!! 상금 절반…';await sleep(1200);break}
  prize=PZ[fl];fl++;AUDIO.sfx.step(fl);burst(10+fl*10);bTot(prize,b);
  if(fl>=PZ.length){sfx.jp();flash();$('bxm').textContent='피라미드 정복!!';await sleep(900);break}
  await sleep(900);draw(`${fl}층 통과! 다음 ${PZ[fl]}배 · 미라 ${MUM[fl]}개`)}
 return bEnd(prize,b);
}

/* 6. 딥씨 · 보물 낚시 (반응 속도) */
const FISH=[[1,'🐟',35],[3,'🐠',28],[5,'🐢',17],[10,'🦀',10],[20,'🐚',7],[50,'🦪',3]];
async function bFish(b){
 await bIntro('FISH','TREASURE FISHING','<b>보물 낚시</b><br>찌가 흔들리고 <b>!</b>가 뜨면 바로 눌러요!<br>5번 던져요 · 너무 빨리 누르면 놓쳐요');
 let tot=0;
 bx('보물 낚시',`<div class="pond" id="pond"><div class="bang" id="bang">!</div><div class="bob" id="bob"></div></div><div class="prize" id="bxt">0</div><p id="bxm">남은 낚시 5번</p><div class="bxrow"><button class="bxbtn" id="reel">낚아채기!</button></div>`);
 for(let i=0;i<5;i++){const bob=$('bob'),bang=$('bang'),pond=$('pond');pond.querySelectorAll('.catch').forEach(x=>x.remove());bob.style.display='';$('bxm').textContent=`기다려요… (남은 ${5-i}번)`;
  let state='wait',t0=0;const wait=1000+Math.random()*2400;
  const r=await new Promise(res=>{const to=setTimeout(()=>{state='bite';t0=performance.now();bob.classList.add('bite');bang.classList.add('on');AUDIO.sfx.drop&&AUDIO.sfx.drop();buzz(60);setTimeout(()=>{if(state==='bite'){state='gone';res('late')}},700)},wait);
   $('reel').onclick=()=>{if(state==='wait'){clearTimeout(to);res('early')}else if(state==='bite'){state='done';res('ok')}}});
  bob.classList.remove('bite');bang.classList.remove('on');$('reel').onclick=null;
  if(r==='ok'){const f=FISH[wpick(FISH.map((x,j)=>[j,x[2]]))];tot+=f[0];bob.style.display='none';const c=document.createElement('div');c.className='catch';c.innerHTML=bIC(f[1]);pond.appendChild(c);sfx.whoosh();sfx.reveal(Math.min(5,f[0]>=10?5:f[0]));if(f[0]>=10){sfx.fan();burst(25)}$('bxm').textContent=`낚았다! ${f[0]}배`;bTot(tot,b)}
  else{AUDIO.sfx.fail();$('bxm').textContent=r==='early'?'너무 빨랐어요! 놓쳤다…':'늦었어요! 도망갔다…'}
  await sleep(1200)}
 return bEnd(Math.max(1,tot),b);
}

/* 7. 골든 타이거 · 주사위 보드게임 */
const BTILE=['S',2,3,'x2',1,5,'+1',2,'🐯',3,1,'T',4,2,'+1',8];
async function bBoard(b){
 await bIntro('DICE','TIGER BOARD BONUS','<b>호랑이 주사위 보드</b><br>주사위 5번! 칸에 따라 상금 · <b>×2</b> · 주사위 +1<br>🐯 칸은 20배 · 회색 칸은 꽝');
 let pos=0,rolls=5,tot=0;
 const lab=t=>t==='S'?'출발 +2':t==='x2'?'×2':t==='+1'?'🎲+1':t==='🐯'?'20배':t==='T'?'꽝':t+'배';
 const order=[0,1,2,3,4,5,6,7,15,14,13,12,11,10,9,8];/* 2줄 순환 */
 bx('호랑이 주사위 보드',`<div class="board" id="brd">${order.map(i=>{const t=BTILE[i];return `<div data-i="${i}" class="${t==='x2'||t==='+1'?'sp':t==='T'?'tr':t==='🐯'?'tg':''}">${t==='🐯'?bIC('🐾',''):''}${lab(t)}</div>`}).join('')}</div><div class="bxrow" style="margin-top:8px"><div class="dice" id="dice">?</div><button class="bxbtn y" id="roll">주사위 굴리기 (5)</button></div><div class="prize" id="bxt">0</div><p id="bxm">주사위를 굴려요!</p>`);
 const cellEl=i=>$('brd').querySelector(`[data-i="${i}"]`),TK=IURL('🐾');
 const put=()=>{$('brd').querySelectorAll('.tk').forEach(x=>x.remove());const c=cellEl(pos);c.insertAdjacentHTML('beforeend',`<img class="tk" src="${TK}">`)};put();
 while(rolls>0){$('roll').textContent=`주사위 굴리기 (${rolls})`;await tapWait($('roll'));$('roll').disabled=true;rolls--;
  const d=$('dice');d.classList.add('roll');for(let k=0;k<10;k++){d.textContent=1+Math.floor(Math.random()*6);AUDIO.tone(600+k*40,.03,0,'square',.04);await sleep(60)}
  const n=1+Math.floor(Math.random()*6);d.textContent=n;d.classList.remove('roll');sfx.drum(.4);await sleep(250);
  for(let s=0;s<n;s++){pos=(pos+1)%16;put();AUDIO.tone(1046+s*90,.06,0,'triangle',.06);await sleep(170);if(pos===0){tot+=2;bTot(tot,b);sfx.chaching();$('bxm').textContent='한 바퀴! +2배'}}
  const t=BTILE[pos],c=cellEl(pos);c.classList.add('land');setTimeout(()=>c.classList.remove('land'),700);
  if(t==='x2'){tot*=2;sfx.fan();flash();burst(30);$('bxm').textContent='×2!! 상금 두 배'}
  else if(t==='+1'){rolls++;sfx.lvl();$('bxm').textContent='주사위 한 번 더!'}
  else if(t==='T'){AUDIO.sfx.fail();$('bxm').textContent='꽝…'}
  else if(t==='🐯'){tot+=20;sfx.jp();AUDIO.sfx.roar&&AUDIO.voice('roar');burst(60);flash();$('bxm').textContent='호랑이 칸!! 20배'}
  else if(t!=='S'){tot+=t;sfx.reveal(Math.min(5,t));$('bxm').textContent=`${t}배!`}
  bTot(tot,b);await sleep(600);$('roll').disabled=false}
 $('roll').disabled=true;return bEnd(Math.max(1,tot),b);
}

/* 8. 버팔로 · 스탬피드 레이스 */
const RUN=[{n:'우두머리',p:.45,x:15},{n:'날쌘돌이',p:.28,x:25},{n:'먹보',p:.17,x:40},{n:'아기',p:.10,x:75}];
async function bRace(b){
 await bIntro('RACE','STAMPEDE RACE','<b>버팔로 스탬피드 레이스</b><br>우승할 버팔로를 골라요! 3번 경주<br>약한 버팔로일수록 배당이 커요 (최대 75배)');
 let tot=0;const BU=U(G.ART&&G.ART.buf?G.ART.buf:CHARS.buffalo);
 for(let r=0;r<3;r++){
  bx(`스탬피드 레이스 ${r+1}/3`,`<div class="track" id="trk"><div class="fin"></div>${RUN.map((x,i)=>`<div class="lane" data-i="${i}"><img src="${BU}" alt=""><b>${i+1}</b></div>`).join('')}</div><div class="runners" id="rns">${RUN.map((x,i)=>`<button data-i="${i}"><img src="${BU}" alt="">${i+1}번 ${x.n}<b>${x.x}배</b></button>`).join('')}</div><div class="prize" id="bxt">${fmt(tot*b)}</div><p id="bxm">누가 1등 할까요?</p>`);
  const me=await new Promise(res=>{$('rns').onclick=e=>{const x=e.target.closest('button');if(x)res(+x.dataset.i)}});$('rns').onclick=null;
  [...$('rns').children].forEach((x,i)=>{if(i!==me)x.classList.add('bxdim')});$('trk').children[me+1].classList.add('me');
  const wn=wpick(RUN.map((x,i)=>[i,x.p]));const T=[0,1,2,3].map(i=>i===wn?3600:3700+Math.random()*900);const ph=[0,1,2,3].map(()=>Math.random()*6);
  sfx.rumble&&AUDIO.sfx.rumble(3.5);$('bxm').textContent='출발!!';const t0=performance.now();const lanes=[...$('trk').querySelectorAll('.lane img')];
  await new Promise(ok=>{const f=t=>{const e=t-t0;let done=false;lanes.forEach((im,i)=>{let p=Math.min(1,e/T[i]);p=p+Math.sin(e/300+ph[i])*.04*(1-p);p=Math.max(0,Math.min(1,p));im.style.left=`calc(${p*86}% )`;if(i===wn&&e>=T[i])done=true});if(Math.floor(e/180)!==Math.floor((e-16)/180))AUDIO.tone(120+Math.random()*60,.05,0,'triangle',.08);if(!done)requestAnimationFrame(f);else ok()};requestAnimationFrame(f)});
  if(wn===me){tot+=RUN[me].x;sfx.jp();burst(40+RUN[me].x);flash();$('bxm').innerHTML=`<b style="color:#ffd34d">${me+1}번 우승!! +${RUN[me].x}배</b>`;speak('우승이에요!','ann')}else{AUDIO.sfx.fail();$('bxm').textContent=`${wn+1}번이 1등… 아쉬워요`}
  bTot(tot,b);await sleep(1700)}
 return bEnd(Math.max(2,tot),b);
}

/* 9. 드래곤 · 용의 알 깨기 */
const eggSVG=(c,k)=>`<svg viewBox="0 0 60 76"><ellipse cx="30" cy="42" rx="24" ry="31" fill="${c}" stroke="#7a3a00" stroke-width="2"/><path d="M14 30q4-8 10-11" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>${[[18,52],[40,30],[34,58],[22,38]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5" fill="#fff6" />`).join('')}${k>=1?'<path d="M10 40l8-4 5 6 7-7 6 5 8-6 6 4" stroke="#3a1a00" stroke-width="2.5" fill="none"/>':''}${k>=2?'<path d="M14 52l7 3 6-6 5 7 7-5 8 4" stroke="#3a1a00" stroke-width="2.5" fill="none"/>':''}</svg>`;
async function bEgg(b){
 await bIntro('EGGS','DRAGON EGG BONUS','<b>용의 알 깨기</b><br>알 9개 중 4개를 골라 3번씩 두드려 깨요!<br>보석 상금 · <b>아기 용</b>이 나오면 마지막에 전체 두 배');
 const vals=shuf([1,2,2,3,4,5,8,15,'D']);let left=4,tot=0,dragon=false;const EC=['#ffd34d','#ff8a5a','#7ad0a0','#c58aff','#ff6a8a','#6ab0ff'];const hits=Array(9).fill(0);
 bx('용의 알 깨기',`<div class="eggs" id="eggs">${vals.map((_,i)=>`<button data-i="${i}">${eggSVG(EC[i%6],0)}</button>`).join('')}</div><div class="prize" id="bxt">0</div><p id="bxm">남은 알 4개 · 알을 골라 두드려요!</p>`);
 const g=$('eggs');
 await new Promise(res=>{g.onclick=e=>{const x=e.target.closest('button');if(!x||x.classList.contains('op')||left<=0)return;const i=+x.dataset.i;
  if(hits[i]===0&&g.querySelector('.cr')&&!x.classList.contains('cr'))return;/* 하나씩 */
  hits[i]++;x.classList.add('cr','sh');setTimeout(()=>x.classList.remove('sh'),250);AUDIO.tone(300+hits[i]*120,.08,0,'square',.06);buzz(20);
  if(hits[i]<3){x.innerHTML=eggSVG(EC[i%6],hits[i]);return}
  x.classList.remove('cr');x.classList.add('op');left--;const v=vals[i];
  if(v==='D'){dragon=true;x.innerHTML=`<img src="${U(CHARS.dragon)}" style="width:100%" class="bxpop">`;sfx.jp();flash();burst(40);AUDIO.voice('roar');$('bxm').innerHTML='<b style="color:#ffd34d">아기 용 탄생! 마지막에 두 배!</b>'}
  else{tot+=v;x.innerHTML=`<span class="bxpop" style="display:grid;place-items:center">${bIC('💎')}<b class="bxv">${v}배</b></span>`;sfx.reveal(Math.min(5,v));if(v>=8)burst(25);$('bxm').textContent=`남은 알 ${left}개`}
  bTot(tot*(dragon?2:1),b);if(!left){g.onclick=null;res()}}});
 [...g.children].forEach((x,i)=>{if(!x.classList.contains('op')){x.classList.add('bxdim');const v=vals[i];x.innerHTML=v==='D'?bIC('🔥'):`<b class="bxv">${v}</b>`}});
 return bEnd(Math.max(1,tot*(dragon?2:1)),b);
}

/* 10. 판다 · 대나무 탑 쌓기 (타이밍) */
async function bStack(b){
 await bIntro('STACK','BAMBOO TOWER','<b>대나무 탑 쌓기</b><br>움직이는 대나무를 아래 대나무 위에 딱 맞춰 눌러요!<br>삐져나온 부분은 잘려요 · 10층이면 보너스 30배');
 const PZ=[2,2,3,3,4,5,6,8,10,15];let fl=0,tot=0,w=60,x0=20,dir=1,x=0,raf=0;
 bx('대나무 탑 쌓기',`<div class="stk" id="stk"></div><div class="prize" id="bxt">0</div><p id="bxm">아무 데나 눌러서 떨어뜨려요!</p>`);
 const S_=$('stk'),H=9.5;const blk=(l,wd,f,c='')=>{const i=document.createElement('i');i.className=c;i.style.left=l+'%';i.style.width=wd+'%';i.style.bottom=(f*H)+'%';S_.appendChild(i);return i};
 blk(x0,w,0);let cur=blk(0,w,1,'cur');let spd=55,last=performance.now();
 const mv=t=>{x+=dir*spd*(t-last)/1000;last=t;if(x<0){x=0;dir=1}if(x>100-w){x=100-w;dir=-1}cur.style.left=x+'%';raf=requestAnimationFrame(mv)};raf=requestAnimationFrame(mv);
 await new Promise(res=>{S_.onpointerdown=e=>{e.preventDefault();const l=Math.max(x,x0),r=Math.min(x+w,x0+w),ov=r-l;
  if(ov<=0){cancelAnimationFrame(raf);cur.classList.add('fall');AUDIO.sfx.fail();shake();$('bxm').textContent='와르르… 탑이 끝났어요';S_.onpointerdown=null;res();return}
  const perfect=Math.abs(x-x0)<2.5;fl++;cur.classList.remove('cur');
  if(perfect){cur.style.left=x0+'%';tot+=1;sfx.ding&&AUDIO.sfx.ding();const p=document.createElement('b');p.className='pf';p.style.bottom=((fl+1)*H)+'%';p.textContent='PERFECT +1';S_.appendChild(p);setTimeout(()=>p.remove(),700)}
  else{cur.style.left=l+'%';cur.style.width=ov+'%';if(x<x0){const cut=blk(x,x0-x,fl,'');requestAnimationFrame(()=>cut.classList.add('fall'))}else{const cut=blk(x0+w,x+w-(x0+w),fl,'');requestAnimationFrame(()=>cut.classList.add('fall'))}w=ov;x0=l}
  tot+=PZ[fl-1];bTot(tot,b);AUDIO.sfx.step(Math.min(9,fl));AUDIO.tone(523*2**(fl/12),.12,0,'triangle',.07);buzz(25);
  if(fl>=10){tot+=30;cancelAnimationFrame(raf);sfx.jp();flash();burst(80);bTot(tot,b);$('bxm').textContent='10층 완성!! +30배';S_.onpointerdown=null;res();return}
  $('bxm').textContent=`${fl}층! 다음 +${PZ[fl]}배`;
  if(fl>=5){S_.querySelectorAll('i').forEach(i=>{i.style.bottom=(parseFloat(i.style.bottom)-H)+'%'})}
  const nb=fl>=5?5:fl+1;spd+=9;x=dir>0?0:100-w;cur=blk(x,w,nb,'cur')}});
 cancelAnimationFrame(raf);return bEnd(Math.max(1,tot),b,`${fl}층 쌓기!`);
}

/* 11. 피기 뱅크 · 돼지 저금통 깨기 */
const pigSVG=(s,k,c)=>`<svg viewBox="0 0 100 80" width="${s}" height="${s*.8}"><ellipse cx="50" cy="46" rx="38" ry="28" fill="${c}" stroke="#a0306a" stroke-width="3"/><circle cx="86" cy="44" r="10" fill="${c}" stroke="#a0306a" stroke-width="3"/><circle cx="83" cy="42" r="2" fill="#a0306a"/><circle cx="89" cy="42" r="2" fill="#a0306a"/><circle cx="70" cy="34" r="3" fill="#3a1a2a"/><path d="M58 20l6-10 6 12z" fill="${c}" stroke="#a0306a" stroke-width="3"/><rect x="40" y="18" width="18" height="4" rx="2" fill="#3a1a2a"/><rect x="24" y="68" width="10" height="10" rx="3" fill="${c}" stroke="#a0306a" stroke-width="3"/><rect x="62" y="68" width="10" height="10" rx="3" fill="${c}" stroke="#a0306a" stroke-width="3"/><path d="M14 40q-8-2-6 6" stroke="#a0306a" stroke-width="3" fill="none"/>${k>=1?'<path d="M30 30l8 10-6 8 8 10" stroke="#3a1a2a" stroke-width="2.5" fill="none"/>':''}${k>=2?'<path d="M56 36l-6 9 8 6-5 10" stroke="#3a1a2a" stroke-width="2.5" fill="none"/>':''}${k>=3?'<path d="M40 52l10-4 8 6 10-5" stroke="#3a1a2a" stroke-width="2.5" fill="none"/>':''}<path d="M24 34q6-10 18-12" stroke="#fff" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/></svg>`;
const PIGS=[{n:'아기 돼지',s:70,c:'#ffc8de',emp:0,lo:1,hi:5},{n:'중간 돼지',s:92,c:'#ffa8c8',emp:.3,lo:3,hi:10},{n:'왕 돼지',s:118,c:'#ffd34d',emp:.55,lo:10,hi:30}];
async function bSmash(b){
 await bIntro('SMASH','PIGGY SMASH BONUS','<b>돼지 저금통 깨기</b><br>3번! 돼지를 골라 망치로 4번 내려쳐요<br>아기 돼지는 안전 · 왕 돼지는 대박 아니면 텅~');
 let tot=0;
 for(let r=0;r<3;r++){
  bx(`돼지 저금통 깨기 ${r+1}/3`,`<div class="pigs" id="pigs">${PIGS.map((p,i)=>`<button data-i="${i}">${pigSVG(p.s,0,p.c)}${p.n}<small>${p.emp?`${p.lo}~${p.hi}배 · 꽝 ${Math.round(p.emp*100)}%`:`${p.lo}~${p.hi}배 확정`}</small></button>`).join('')}</div><div class="prize" id="bxt">${fmt(tot*b)}</div><p id="bxm">어떤 돼지를 깰까요?</p>`);
  const i=await new Promise(res=>{$('pigs').onclick=e=>{const x=e.target.closest('button');if(x)res(+x.dataset.i)}});$('pigs').onclick=null;
  const P=PIGS[i],bt=$('pigs').children[i];[...$('pigs').children].forEach((x,j)=>{if(j!==i)x.style.display='none'});$('bxm').textContent='망치로 두드려요! 쾅쾅!';
  for(let k=1;k<=4;k++){await tapWait(bt);bt.classList.add('sh');setTimeout(()=>bt.classList.remove('sh'),200);AUDIO.sfx.boom?AUDIO.tone(180-k*20,.15,0,'square',.09):0;AUDIO.sfx.clink(2,.05,.05);shake();buzz(40);if(k<4)bt.firstElementChild.outerHTML=pigSVG(P.s,k,P.c)}
  const empty=Math.random()<P.emp,v=empty?0:P.lo+Math.floor(Math.random()*(P.hi-P.lo+1));
  bt.innerHTML=empty?`<span class="bxpop" style="font:400 22px Jua,sans-serif">텅~ 비었다!</span>`:`<span class="bxpop">${bIC('🪙')}<b class="bxv">${v}배</b></span>`;
  if(empty){AUDIO.sfx.fail();$('bxm').textContent='아이고 텅 빈 돼지…'}else{tot+=v;sfx.pile();burst(10+v*3);if(v>=15){sfx.jp();flash()}$('bxm').textContent=`와르르! ${v}배`}
  bTot(tot,b);await sleep(1500)}
 return bEnd(Math.max(1,tot),b);
}
const BONUS2={balloon:bBalloon,safe:bSafe,tap:bTap,orb:bOrb,door:bDoor,fish:bFish,board:bBoard,race:bRace,egg:bEgg,stack:bStack,smash:bSmash};
const BNAME={balloon:'하트 풍선',safe:'금고 털기',tap:'두꺼비 탭탭',orb:'번개 오브',door:'피라미드 문',fish:'보물 낚시',board:'주사위 보드',race:'스탬피드 레이스',egg:'용의 알',stack:'대나무 탑',smash:'돼지 깨기',ladder:'사다리 보너스',wheelup:'업그레이드 휠',mini:'미니 슬롯'};
window.__rb=(k,b)=>runBonus(k,b);window.__fc=n=>fsChoose(n);async function runBonus(k,b){try{return await runBonus_(k,b)}finally{if(pop.classList.contains('bstage'))stageOff()}}
async function runBonus_(k,b){if(G&&BM2[G.id]&&k===BM[G.id]&&!window.__fixB){const pk=window.__bonusPick;window.__bonusPick=null;if(pk==='B'||(pk!=='A'&&Math.random()<.5))k=BM2[G.id]}try{if(BONUS2[k])return await BONUS2[k](b)}catch(e){console.error(e);pop.classList.remove('on');stageOff();if(!fs)AUDIO.setIntense(false);return 5*b}return k==='ladder'?ladderBonus(b):k==='mini'?miniSlot(b):wheelUp(b)}

/* ---------- 게임별 보너스 2탄 (v5.5) ---------- */
(()=>{const s=document.createElement('style');s.textContent=`
.mem{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;width:100%;max-width:560px;margin:0 auto}
@media (orientation:portrait){.mem{grid-template-columns:repeat(4,minmax(0,1fr));max-width:340px}}
.mem button{aspect-ratio:.78;border:0;border-radius:12px;padding:0;position:relative;perspective:600px;background:none}
.mem button i{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;transition:transform .35s;display:grid;place-items:center}
.mem button .bk{background:repeating-linear-gradient(45deg,#ff7ab8 0 8px,#ff9ccb 8px 16px);border:3px solid #fff}
.mem button .fr{background:#fff;border:3px solid #ffc0dc;transform:rotateY(180deg)}.mem button .fr img{width:70%}
.mem button.up .bk{transform:rotateY(180deg)}.mem button.up .fr{transform:rotateY(0)}.mem button.ok .fr{box-shadow:0 0 0 3px #ffd34d,0 0 14px #ffd34d}
.hilo{display:flex;gap:14px;align-items:center;justify-content:center}.hcard{width:min(20vmin,96px);aspect-ratio:.7;border-radius:12px;background:#fff;border:3px solid #ccc;display:grid;place-items:center;font:900 clamp(30px,10vmin,52px) Georgia;color:#c0102a;box-shadow:0 6px 0 #0006}
.hcard.bk{background:repeating-linear-gradient(45deg,#2a4ad0 0 8px,#1a2a8a 8px 16px);color:transparent}.hcard.flip{animation:bxflip .35s}@keyframes bxflip{50%{transform:rotateY(90deg)}}
.catchz{position:relative;width:min(600px,100%);height:min(50vmin,260px);margin:0 auto;border-radius:14px;background:linear-gradient(#9ad8ff,#e8f6ff);overflow:hidden;touch-action:none}
.catchz .bowl{position:absolute;bottom:4px;width:22%;height:16%;margin-left:-11%;border-radius:0 0 50% 50%/0 0 100% 100%;background:linear-gradient(#ffe36a,#c88a00);border:3px solid #6a4000}
.catchz img,.catchz .bomb{position:absolute;width:32px;height:32px;margin-left:-16px}
.scr{display:flex;gap:10px;justify-content:center}.scard{position:relative;width:min(40vmin,210px);aspect-ratio:1;border-radius:12px;background:#fff8e0;border:3px solid #d0a020;display:grid;grid-template-columns:repeat(3,1fr);padding:4px;gap:4px}
.scard div{display:grid;place-items:center;border-radius:8px;background:#fff}.scard div img{width:78%}.scard div.hit{background:#ffe36a;animation:bxp .4s}
.scard canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:10px;touch-action:none;cursor:crosshair}
.cups{position:relative;width:min(520px,100%);height:min(30vmin,150px);margin:0 auto}
.cup{position:absolute;bottom:0;width:26%;height:80%;transition:left .28s ease-in-out,transform .3s;background:none;border:0;padding:0}
.cup svg{width:100%;height:100%}.cup.up{transform:translateY(-38%)}.ball{position:absolute;bottom:2%;width:9%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#ffd34d 45%,#c88a00);transition:left .28s}
.sea{position:relative;width:min(600px,100%);height:min(50vmin,260px);margin:0 auto;border-radius:14px;background:linear-gradient(#2a8ad0,#0a3a7a);overflow:hidden;touch-action:manipulation}
.bub{position:absolute;width:56px;height:56px;margin-left:-28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fffc,#bfe8ff55 40%,#7ad0ff33 70%);border:2px solid #fff8;display:grid;place-items:center}.bub img{width:62%}.bub .bomb{width:62%;height:62%}
.plk{width:min(330px,100%);margin:0 auto;display:block}
.mines{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;width:min(300px,64vmin);margin:0 auto}
.mines button{aspect-ratio:1;border-radius:10px;border:2px solid #8a5a20;background:linear-gradient(#c89050,#8a5a20);box-shadow:0 3px 0 #4a2a00;padding:0;display:grid;place-items:center}
.mines button img,.mines button .bomb{width:76%;height:76%}.mines button.op{background:#3a2a1a;animation:bxp .3s}
.crash{position:relative;width:min(600px,100%);height:min(42vmin,220px);margin:0 auto;border-radius:14px;background:linear-gradient(#1a0a3a,#4a1a5a 70%,#ff8a4a);overflow:hidden}
.crash svg{position:absolute;inset:0;width:100%;height:100%}.crash .cx{position:absolute;left:0;right:0;top:30%;text-align:center;font:900 clamp(34px,12vmin,64px) Arial;color:#fff;text-shadow:0 0 18px #ff8a00}
.crash img{position:absolute;width:20%;transition:none}.crash.boom .cx{color:#ff3a3a}
.belt{position:relative;width:min(640px,100%);height:min(30vmin,150px);margin:0 auto;border-radius:14px;background:linear-gradient(#5a3a2a,#3a2418);overflow:hidden;touch-action:manipulation}
.belt::before{content:'';position:absolute;left:0;right:0;top:55%;height:30%;background:repeating-linear-gradient(90deg,#888 0 20px,#666 20px 40px);animation:bxbelt .6s linear infinite}@keyframes bxbelt{to{background-position:40px 0}}
.dish{position:absolute;top:22%;width:17%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#fff,#ddd 60%,#aaa);border:3px solid #fff;display:grid;place-items:center;padding:0}.dish img{width:70%}
.push{position:relative;width:min(420px,100%);height:min(44vmin,230px);margin:0 auto;border-radius:14px;background:linear-gradient(#ffb0d0,#c05a8a);overflow:hidden}
.push .shelf{position:absolute;left:6%;right:6%;bottom:22%;height:26%;border-radius:8px;background:linear-gradient(#e8c8ff,#a07ad0);border:3px solid #fff8}
.push .slide{position:absolute;left:10%;right:10%;top:18%;height:16%;border-radius:8px;background:linear-gradient(#fff6,#fff2);border:2px solid #fff8;animation:bxpush 1.4s ease-in-out infinite alternate}@keyframes bxpush{to{transform:translateY(40%)}}
.push img{position:absolute;width:26px;height:26px}.push .tray2{position:absolute;left:0;right:0;bottom:0;height:20%;background:#3a1a2a}
`;document.head.appendChild(s)})();
const BOMB=`<svg class="bomb" viewBox="0 0 40 40"><circle cx="18" cy="24" r="13" fill="#333" stroke="#000" stroke-width="2"/><path d="M26 13l5-5" stroke="#8a5a20" stroke-width="3"/><path d="M31 8l3-3M33 9l4 0M32 6l1-4" stroke="#ff8a00" stroke-width="2.5" stroke-linecap="round"/><circle cx="13" cy="19" r="3" fill="#fff6"/></svg>`;

/* 1. 스위트 러브 · 커플 카드 짝맞추기 */
async function bMemory(b){
 await bIntro('MATCH','COUPLE MATCH BONUS','<b>커플 카드 짝맞추기</b><br>카드 2장을 뒤집어 같은 그림을 찾아요! 기회 9번<br>6쌍을 다 찾으면 보너스 15배');
 const SY=[['💗',1],['💌',2],['🌹',3],['🍰',4],['🧸',6],['💍',10]],deck=shuf(SY.concat(SY).map(x=>x.slice()));let tries=9,tot=0,found=0,open=[];
 bx('커플 카드 짝맞추기',`<div class="mem" id="mem">${deck.map((d,i)=>`<button data-i="${i}"><i class="bk"></i><i class="fr">${bIC(d[0])}</i></button>`).join('')}</div><div class="prize" id="bxt">0</div><p id="bxm">남은 기회 9번</p>`);
 const g=$('mem');
 await new Promise(res=>{let lock=false;g.onclick=async e=>{const x=e.target.closest('button');if(!x||lock||x.classList.contains('up'))return;x.classList.add('up');AUDIO.sfx.flip&&AUDIO.sfx.flip();open.push(x);
  if(open.length<2)return;lock=true;const [a,c]=open;open=[];tries--;const A=deck[+a.dataset.i],C=deck[+c.dataset.i];await sleep(450);
  if(A[0]===C[0]){a.classList.add('ok');c.classList.add('ok');found++;tot+=A[1];sfx.reveal(Math.min(5,A[1]));burst(8+A[1]*3);if(A[1]>=6)sfx.fan();$('bxm').textContent=`짝 찾았다! +${A[1]}배 · 남은 기회 ${tries}번`;bTot(tot,b)}
  else{a.classList.remove('up');c.classList.remove('up');AUDIO.tone(300,.12,0,'square',.04);$('bxm').textContent=`땡! 남은 기회 ${tries}번`}
  if(found===6){tot+=15;sfx.jp();flash();burst(80);$('bxm').textContent='전부 찾았다!! 보너스 +15배';bTot(tot,b);g.onclick=null;return res()}
  if(tries<=0){g.onclick=null;return res()}lock=false}});
 await sleep(400);[...g.children].forEach(x=>{if(!x.classList.contains('ok')){x.classList.add('up','bxdim')}});
 return bEnd(Math.max(1,tot),b);
}

/* 2. 머니 볼트 · 하이로우 */
async function bHiLo(b){
 await bIntro('HI-LO','HIGH LOW BONUS','<b>금고 비밀번호 하이로우</b><br>다음 숫자가 <b>높을까 낮을까?</b> 맞힐수록 상금이 커져요<br>같은 숫자는 통과 · 틀리면 절반 · 언제든 받기');
 const LAD=[3,5,8,12,18,26,38,55,80,120],FACE=n=>n===1?'A':n===11?'J':n===12?'Q':n===13?'K':n;let cur=1+Math.floor(Math.random()*13),st=0,prize=0;
 bx('하이로우',`<div class="sladder" id="hl">${LAD.map((p,i)=>`<i class="${i===0?'nx':''}">${p}</i>`).join('')}</div><div class="hilo"><div class="hcard" id="hc">${FACE(cur)}</div><div class="hcard bk" id="hn">?</div></div><div class="prize" id="bxt">0</div><p id="bxm">다음 카드는?</p><div class="bxrow"><button class="bxbtn" id="hhi">▲ 높다</button><button class="bxbtn y" id="hlo">▼ 낮다</button><button class="bxbtn g" id="htk" disabled>받기</button></div>`);
 const lad=()=>{[...$('hl').children].forEach((x,i)=>{x.className=i<st?'on':i===st?'nx':''})};
 for(;;){const c=await new Promise(r=>{$('hhi').onclick=()=>r('h');$('hlo').onclick=()=>r('l');$('htk').onclick=()=>r('t')});if(c==='t')break;
  ['hhi','hlo','htk'].forEach(k=>$(k).disabled=true);sfx.drum(.5);await sleep(450);const nx=1+Math.floor(Math.random()*13),hn=$('hn');hn.classList.remove('bk');hn.classList.add('flip');hn.textContent=FACE(nx);AUDIO.sfx.flip&&AUDIO.sfx.flip();await sleep(400);
  const ok=nx===cur||(c==='h'?nx>cur:nx<cur);
  if(ok){prize=LAD[st];st++;lad();AUDIO.sfx.step(Math.min(9,st));burst(8+st*5);bTot(prize,b);$('bxm').textContent=nx===cur?'같은 숫자! 통과~':`정답! ${prize}배`;if(st>=LAD.length){sfx.jp();flash();break}}
  else{prize=Math.floor(prize/2)||2;AUDIO.sfx.fail();shake();bTot(prize,b);$('bxm').textContent='틀렸다… 상금 절반';await sleep(900);break}
  await sleep(700);cur=nx;$('hc').textContent=FACE(cur);hn.className='hcard bk';hn.textContent='?';['hhi','hlo'].forEach(k=>$(k).disabled=false);$('htk').disabled=false}
 ['hhi','hlo','htk'].forEach(k=>$(k).disabled=true);return bEnd(prize,b);
}

/* 3. 황금 두꺼비 · 동전 비 받기 */
async function bCatch(b){
 await bIntro('CATCH','COIN RAIN BONUS','<b>동전 비 받기</b><br>8초 동안 손가락으로 그릇을 움직여 떨어지는 동전을 받아요<br>금덩이 +3배 · 폭탄은 -2배!');
 let tot=0,on=true;
 bx('동전 비 받기',`<div class="tbar"><i id="ttm"></i></div><div class="catchz" id="cz"><div class="bowl" id="bw" style="left:50%"></div></div><div class="prize" id="bxt">0</div><p id="bxm">그릇을 좌우로 움직여요!</p>`);
 const z=$('cz'),bw=$('bw');let bx_=50;const mv=e=>{const r=z.getBoundingClientRect();bx_=Math.max(8,Math.min(92,(e.clientX-r.left)/r.width*100));bw.style.left=bx_+'%'};z.onpointermove=mv;z.onpointerdown=mv;
 const items=[];const CU=IURL('🪙'),GU=IURL('💰');const t0=performance.now();let last=t0,spawn=0;
 await new Promise(res=>{const f=t=>{const dt=(t-last)/1000;last=t;const e=(t-t0)/8000;$('ttm').style.width=Math.max(0,100-e*100)+'%';
  spawn-=dt;if(e<1&&spawn<=0){spawn=.22+Math.random()*.25;const r=Math.random(),k=r<.12?'g':r<.24?'x':'c';const el=document.createElement(k==='x'?'div':'img');if(k==='x')el.innerHTML=BOMB,el.className='';else el.src=k==='g'?GU:CU;el.style.cssText='position:absolute;width:32px;height:32px;margin-left:-16px';const it={el,k,x:5+Math.random()*90,y:-8,v:28+Math.random()*30+e*25};el.style.left=it.x+'%';z.appendChild(el);items.push(it)}
  for(const it of items){if(it.done)continue;it.y+=it.v*dt;it.el.style.top=it.y+'%';if(it.y>78&&it.y<92&&Math.abs(it.x-bx_)<12){it.done=1;it.el.remove();
    if(it.k==='x'){tot=Math.max(0,tot-2);AUDIO.sfx.fail();shake();buzz(80);$('bxm').textContent='펑! -2배'}else{const v=it.k==='g'?3:.6;tot+=v;if(it.k==='g'){sfx.fan();burst(10)}else AUDIO.sfx.clink(1,0,.05);AUDIO.tone(1200+Math.random()*600,.04,0,'triangle',.04)}bTot(tot,b)}
   else if(it.y>105){it.done=1;it.el.remove()}}
  if(e<1||items.some(i=>!i.done))requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
 z.onpointermove=z.onpointerdown=null;return bEnd(Math.max(1,Math.round(tot*10)/10),b);
}

/* 4. 올림푸스 · 신전 스크래치 */
const SCW=[['🪙',3,30],['🌕',5,25],['💎',8,18],['🏺',12,12],['👑',25,10],['⚡',60,5]];
function scratchCard(win){const syms=SCW.map(x=>x[0]);const cells=[win,win,win];const pool=syms.filter(s=>s!==win);const cnt={};while(cells.length<9){const s=pool[Math.floor(Math.random()*pool.length)];if((cnt[s]||0)<2){cnt[s]=(cnt[s]||0)+1;cells.push(s)}}return shuf(cells)}
async function bScratch(b){
 await bIntro('SCRATCH','TEMPLE SCRATCH','<b>신전 스크래치 복권</b><br>손가락으로 긁어서 같은 그림 3개를 찾아요! 복권 2장<br>⚡ 번개 3개면 60배');
 let tot=0;
 bx('신전 스크래치',`<div class="scr" id="scr"></div><div class="prize" id="bxt">0</div><p id="bxm">손가락으로 문질러요!</p>`);
 const wins=[0,1].map(()=>SCW[wpick(SCW.map((x,i)=>[i,x[2]]))]);
 await Promise.all(wins.map((w,ci)=>new Promise(res=>{const cells=scratchCard(w[0]);const card=document.createElement('div');card.className='scard';card.innerHTML=cells.map(s=>`<div data-s="${s}">${bIC(s)}</div>`).join('')+'<canvas width="240" height="240"></canvas>';$('scr').appendChild(card);
  const cv=card.querySelector('canvas'),cx=cv.getContext('2d');const gr=cx.createLinearGradient(0,0,240,240);gr.addColorStop(0,'#d8d8e0');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'#a8a8b8');cx.fillStyle=gr;cx.fillRect(0,0,240,240);cx.fillStyle='#8a8a9a';cx.font='900 26px Arial';cx.textAlign='center';cx.fillText('긁어 주세요',120,128);
  cx.globalCompositeOperation='destination-out';let down=false,n=0,done=false;
  const rub=e=>{if(!down||done)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*240,y=(e.clientY-r.top)/r.height*240;cx.beginPath();cx.arc(x,y,20,0,7);cx.fill();n++;if(n%4===0)AUDIO.tone(3000+Math.random()*2000,.02,0,'square',.012);
   if(n%10===0){const d=cx.getImageData(0,0,240,240).data;let c=0;for(let i=3;i<d.length;i+=64)if(d[i]===0)c++;if(c/(d.length/64)>.55)finish()}};
  const finish=()=>{if(done)return;done=true;cv.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});[...card.children].forEach(x=>{if(x.dataset&&x.dataset.s===w[0])x.classList.add('hit')});tot+=w[1];bTot(tot,b);sfx.reveal(Math.min(5,Math.ceil(w[1]/10)));if(w[1]>=25){sfx.jp();flash();burst(50)}else sfx.chaching();$('bxm').textContent=`${ci+1}번 복권: ${w[1]}배!`;setTimeout(res,600)};
  cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);rub(e)};cv.onpointermove=rub;cv.onpointerup=()=>down=false})));
 return bEnd(tot,b);
}

/* 5. 이집트 · 황금 공 야바위 */
const cupSVG=`<svg viewBox="0 0 100 100"><path d="M18 96L30 14q20-10 40 0l12 82z" fill="#c8941a" stroke="#6a4400" stroke-width="4"/><path d="M26 40h48M23 66h54" stroke="#ffe36a" stroke-width="5"/><ellipse cx="50" cy="14" rx="20" ry="5" fill="#ffe36a" stroke="#6a4400" stroke-width="3"/><path d="M40 52l10-8 10 8-10 8z" fill="#2a8ad0" stroke="#fff" stroke-width="2"/></svg>`;
async function bShell(b){
 await bIntro('SHELL','GOLDEN BALL BONUS','<b>황금 공 야바위</b><br>항아리가 섞이는 걸 잘 보고 황금 공이 있는 곳을 골라요!<br>3라운드 · 8배 → 16배 → 40배');
 const PZ=[8,16,40],SH=[6,9,13],SPD=[330,250,180];let tot=0;
 for(let r=0;r<3;r++){
  bx(`황금 공 야바위 ${r+1}/3`,`<div class="cups" id="cups">${[0,1,2].map(i=>`<button class="cup" data-i="${i}" style="left:${6+i*34}%">${cupSVG}</button>`).join('')}<i class="ball" id="ball"></i></div><div class="prize" id="bxt">${fmt(tot*b)}</div><p id="bxm">공 위치를 잘 봐요! (${PZ[r]}배)</p>`);
  const cups=[...$('cups').children].filter(x=>x.tagName==='BUTTON'),ball=$('ball');let pos=[0,1,2],bi=Math.floor(Math.random()*3);
  const place=()=>{cups.forEach((c,i)=>c.style.left=(6+pos[i]*34)+'%');ball.style.left=(6+pos[bi]*34+8.5)+'%'};
  cups.forEach(c=>c.style.transition=`left ${SPD[r]}ms ease-in-out,transform .3s`);ball.style.transition=`left ${SPD[r]}ms ease-in-out`;
  place();cups[bi].classList.add('up');await sleep(1100);cups[bi].classList.remove('up');await sleep(400);ball.style.opacity=0;
  for(let k=0;k<SH[r];k++){const a=Math.floor(Math.random()*3);let c=(a+1+Math.floor(Math.random()*2))%3;const ia=pos.indexOf(a),ic=pos.indexOf(c);pos[ia]=c;pos[ic]=a;place();AUDIO.tone(500+k*30,.05,0,'triangle',.05);await sleep(SPD[r]+40)}
  $('bxm').textContent='어디에 있을까?';const pick=await new Promise(res=>{$('cups').onclick=e=>{const x=e.target.closest('.cup');if(x)res(+x.dataset.i)}});$('cups').onclick=null;
  cups[pick].classList.add('up');ball.style.opacity=1;await sleep(250);
  if(pick===bi){tot+=PZ[r];sfx.jp();burst(20+PZ[r]*2);bTot(tot,b);$('bxm').textContent=`찾았다!! +${PZ[r]}배`;await sleep(1300)}
  else{cups[bi].classList.add('up');AUDIO.sfx.fail();shake();$('bxm').textContent='아쉽다… 여기 있었어요';tot=Math.max(tot,2);bTot(tot,b);await sleep(1400);break}}
 return bEnd(tot,b);
}

/* 6. 딥씨 · 진주 방울 터뜨리기 */
async function bBubble(b){
 await bIntro('BUBBLE','PEARL BUBBLE BONUS','<b>진주 방울 터뜨리기</b><br>10초 동안 올라오는 방울을 눌러 터뜨려요!<br>진주·조개·황금 진주 · 성게 방울은 -3배');
 let tot=0;bx('진주 방울 터뜨리기',`<div class="tbar"><i id="ttm"></i></div><div class="sea" id="sea"></div><div class="prize" id="bxt">0</div><p id="bxm">방울을 톡톡!</p>`);
 const sea=$('sea'),bs=[];const IT=[['🦪',1.2,55],['🐚',3,22],['💎',10,5],['x',-3,18]];const t0=performance.now();let last=t0,sp=0;
 sea.onpointerdown=e=>{const el=e.target.closest('.bub');if(!el||el._d)return;el._d=1;const v=+el.dataset.v;tot=Math.max(0,tot+v);bTot(tot,b);el.animate([{transform:'scale(1)'},{transform:'scale(1.6)',opacity:0}],{duration:250}).onfinish=()=>el.remove();
  if(v<0){AUDIO.sfx.fail();shake();$('bxm').textContent='따끔! 성게 -3배'}else{sfx.pop();if(v>=10){sfx.fan();burst(20);$('bxm').textContent='황금 진주! +10배'}}};
 await new Promise(res=>{const f=t=>{const dt=(t-last)/1000;last=t;const e=(t-t0)/10000;$('ttm').style.width=Math.max(0,100-e*100)+'%';sp-=dt;
  if(e<1&&sp<=0){sp=.28+Math.random()*.3;const it=IT[wpick(IT.map((x,i)=>[i,x[2]]))];const el=document.createElement('div');el.className='bub';el.dataset.v=it[1];el.innerHTML=it[0]==='x'?BOMB.replace('#333','#5a2a6a'):bIC(it[0]);const o={el,x:8+Math.random()*84,y:110,v:22+Math.random()*18,w:Math.random()*6};el.style.left=o.x+'%';sea.appendChild(el);bs.push(o)}
  bs.forEach(o=>{if(!o.el.isConnected)return;o.y-=o.v*dt;o.el.style.top=o.y+'%';o.el.style.transform=`translateX(${Math.sin(t/400+o.w)*10}px)`;if(o.y<-20)o.el.remove()});
  if(e<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
 sea.onpointerdown=null;sea.querySelectorAll('.bub').forEach(x=>x.remove());return bEnd(Math.max(1,Math.round(tot*10)/10),b);
}

/* 7. 골든 타이거 · 플링코 */
const PLK=[60,18,6,3,1.5,3,6,18,60];
async function bPlinko(b){
 await bIntro('PLINKO','TIGER PLINKO','<b>호랑이 플링코</b><br>공 5개를 떨어뜨려요! 핀에 튕기며 떨어진 칸의 배수만큼<br>양 끝 칸은 60배!');
 let tot=0,balls=5;const R=8,W=330,H=300,sx=W/(R+2),sy=(H-60)/(R+1);
 let pins='';for(let r=0;r<R;r++)for(let c=0;c<=r+1;c++){const x=W/2+(c-(r+1)/2)*sx,y=30+r*sy;pins+=`<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`}
 const slots=PLK.map((v,i)=>{const x=W/2+(i-4)*sx;return `<g id="pk${i}"><rect x="${x-sx/2+2}" y="${H-34}" width="${sx-4}" height="30" rx="6" fill="${v>=18?'#ff3a8a':v>=6?'#ffb02a':'#3a8ad0'}"/><text x="${x}" y="${H-14}" text-anchor="middle" font-size="12" font-weight="900" font-family="Arial" fill="#fff">${v}</text></g>`}).join('');
 bx('호랑이 플링코',`<svg class="plk" id="plk" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="14" fill="#2a1a3a"/>${pins}${slots}<circle id="pb" cx="${W/2}" cy="8" r="7" fill="#ffd34d" stroke="#fff" stroke-width="2"/></svg><div class="prize" id="bxt">0</div><p id="bxm">남은 공 5개</p><div class="bxrow"><button class="bxbtn y" id="pdrop">공 떨어뜨리기!</button></div>`);
 while(balls>0){await tapWait($('pdrop'));$('pdrop').disabled=true;balls--;const pb=$('pb');let k=0;pb.setAttribute('cx',W/2);pb.setAttribute('cy',8);
  for(let r=0;r<R;r++){const right=Math.random()<.5;k+=right?1:0;const x=W/2+(k-(r+1)/2)*sx,y=30+r*sy-8;
   await new Promise(ok=>{const x0=+pb.getAttribute('cx'),y0=+pb.getAttribute('cy'),t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/150);pb.setAttribute('cx',x0+(x-x0)*p);pb.setAttribute('cy',y0+(y-y0)*p-Math.sin(p*Math.PI)*8);if(p<1)requestAnimationFrame(f);else ok()};requestAnimationFrame(f)});
   AUDIO.tone(1600+r*110,.04,0,'triangle',.05)}
  const v=PLK[k],x=W/2+(k-4)*sx;pb.setAttribute('cx',x);pb.setAttribute('cy',H-40);const g=$('pk'+k);g.animate([{opacity:.3},{opacity:1}],{duration:150,iterations:4});
  tot+=v;bTot(tot,b);if(v>=18){sfx.jp();flash();burst(60)}else if(v>=6){sfx.fan();burst(20)}else sfx.chaching();$('bxm').textContent=`${v}배! 남은 공 ${balls}개`;await sleep(700);$('pdrop').disabled=false}
 $('pdrop').disabled=true;return bEnd(tot,b);
}

/* 8. 버팔로 · 황야 금광 캐기 (마인) */
async function bMines(b){
 await bIntro('MINES','GOLD MINE BONUS','<b>황야 금광 캐기</b><br>25칸 중 다이너마이트 4개! 금을 캘수록 배수가 쭉쭉 올라가요<br>언제든 받기 · 터지면 위로금 2배');
 const BASE=20,bombs=new Set(shuf([...Array(25).keys()]).slice(0,4));let k=0,mult=1;
 const nextM=()=>mult*(25-k)/(21-k)*.94;
 bx('황야 금광 캐기',`<div class="mines" id="mn">${Array.from({length:25},(_,i)=>`<button data-i="${i}"></button>`).join('')}</div><div class="prize" id="bxt">0</div><p id="bxm">아무 칸이나 캐봐요! 다음 ${fmt(BASE*nextM()*b)}</p><div class="bxrow"><button class="bxbtn g" id="mtk" disabled>받고 끝내기</button></div>`);
 let res=0;
 for(;;){const c=await new Promise(r=>{$('mn').onclick=e=>{const x=e.target.closest('button');if(x&&!x.classList.contains('op'))r(+x.dataset.i)};$('mtk').onclick=()=>r('t')});
  if(c==='t'){res=BASE*mult*(k?1:0);break}const el=$('mn').children[c];el.classList.add('op');
  if(bombs.has(c)){el.innerHTML=BOMB;AUDIO.sfx.boom?AUDIO.sfx.boom():0;flash();shake();buzz(200);[...bombs].forEach(i=>{$('mn').children[i].classList.add('op');$('mn').children[i].innerHTML=BOMB});$('bxm').textContent='쾅!! 다이너마이트… 위로금 2배';res=2;bTot(2,b);await sleep(1200);break}
  mult=nextM();k++;el.innerHTML=bIC('💰');AUDIO.tone(880*Math.pow(1.06,k),.1,0,'triangle',.07);AUDIO.sfx.clink(2,.05,.05);bTot(BASE*mult,b);$('mtk').disabled=false;$('bxm').textContent=`×${mult.toFixed(2)} · 다음 ${fmt(BASE*nextM()*b)}`;if(k>=8)burst(10+k*2);
  if(k>=21){res=BASE*mult;sfx.jp();break}}
 return bEnd(Math.round(res*10)/10,b);
}

/* 9. 드래곤 · 승천 크래시 */
async function bCrash(b){
 await bIntro('ASCEND','DRAGON CRASH','<b>용의 승천</b><br>용이 날아오를수록 배수가 올라가요! 떨어지기 전에 <b>멈춰!</b><br>3번 도전 · 한 번에 판돈 8배');
 const BASE=8;let tot=0;const DU=U(CHARS.dragon);
 for(let r=0;r<3;r++){
  bx(`용의 승천 ${r+1}/3`,`<div class="crash" id="crs"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path id="cpath" d="M0 100" stroke="#ffd34d" stroke-width="1.5" fill="none"/></svg><div class="cx" id="cxv">1.00×</div><img src="${DU}" id="cdr" style="left:0;bottom:0"></div><div class="prize" id="bxt">${fmt(tot*b)}</div><p id="bxm">판돈 ${fmt(BASE*b)} · 멈추면 배수만큼!</p><div class="bxrow"><button class="bxbtn" id="cst">멈춰!</button></div>`);
  const crashAt=Math.max(1,.95/(1-Math.random()*.999));let m=1,stopped=false,pts='M0 100';const t0=performance.now();
  $('cst').onclick=()=>{if(!stopped){stopped=true}};
  const outc=await new Promise(res=>{const f=t=>{const e=(t-t0)/1000;m=Math.pow(Math.E,.28*e);if(m>=crashAt){m=crashAt;return res('crash')}if(stopped)return res('stop');
   $('cxv').textContent=m.toFixed(2)+'×';const x=Math.min(92,e*9),y=Math.max(8,100-Math.log(m)*35);pts+=` L${x.toFixed(1)} ${y.toFixed(1)}`;$('cpath').setAttribute('d',pts);const d=$('cdr');d.style.left=`calc(${x}% - 10%)`;d.style.bottom=`calc(${100-y}% - 10%)`;
   if(Math.floor(e*6)!==Math.floor((e-.016)*6))AUDIO.tone(300+m*60,.05,0,'square',.035);requestAnimationFrame(f)};requestAnimationFrame(f)});
  $('cst').disabled=true;
  if(outc==='stop'){const v=BASE*m;tot+=v;bTot(tot,b);sfx.jp();burst(Math.min(80,10+m*10));$('bxm').innerHTML=`<b style="color:#ffd34d">${m.toFixed(2)}×에 멈춤! +${fmt(v*b)}</b>`;
   const w=performance.now();await new Promise(ok=>{const g=t=>{const mm=Math.pow(Math.E,.28*((t-t0)/1000));if(mm>=crashAt||t-w>2500){$('cxv').textContent=`${crashAt.toFixed(2)}× 에서 추락`;ok();return}$('cxv').textContent=mm.toFixed(2)+'×';requestAnimationFrame(g)};requestAnimationFrame(g)})}
  else{$('crs').classList.add('boom');$('cxv').textContent=`${crashAt.toFixed(2)}× 추락!`;AUDIO.sfx.fail();shake();buzz(200);$('bxm').textContent='용이 떨어졌어요…'}
  await sleep(1400)}
 return bEnd(Math.max(1,Math.round(tot*10)/10),b);
}

/* 10. 판다 · 딤섬 컨베이어 */
async function bBelt(b){
 await bIntro('DIMSUM','DIM SUM BELT','<b>딤섬 컨베이어</b><br>10초 동안 지나가는 접시를 눌러 낚아채요!<br>만두·주먹밥·경단 · 황금 만두 8배 · 불 접시는 -3배');
 let tot=0;bx('딤섬 컨베이어',`<div class="tbar"><i id="ttm"></i></div><div class="belt" id="belt"></div><div class="prize" id="bxt">0</div><p id="bxm">접시를 톡!</p>`);
 const belt=$('belt'),IT=[['🥟',1,40],['🍙',2,25],['🍡',3,15],['💰',8,5],['🔥',-3,15]],ds=[];const t0=performance.now();let last=t0,sp=0;
 belt.onpointerdown=e=>{const d=e.target.closest('.dish');if(!d||d._d)return;d._d=1;const v=+d.dataset.v;tot=Math.max(0,tot+v);bTot(tot,b);d.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-80%) scale(1.3)',opacity:0}],{duration:300}).onfinish=()=>d.remove();
  if(v<0){AUDIO.sfx.fail();shake();$('bxm').textContent='앗 뜨거! -3배'}else{AUDIO.sfx.coin?AUDIO.sfx.coin():sfx.pop();AUDIO.tone(900+v*150,.08,0,'triangle',.06);if(v>=8){sfx.fan();burst(20);$('bxm').textContent='황금 만두! +8배'}}};
 await new Promise(res=>{const f=t=>{const dt=(t-last)/1000;last=t;const e=(t-t0)/10000;$('ttm').style.width=Math.max(0,100-e*100)+'%';sp-=dt;
  if(e<1&&sp<=0){sp=.42+Math.random()*.35;const it=IT[wpick(IT.map((x,i)=>[i,x[2]]))];const d=document.createElement('button');d.className='dish';d.dataset.v=it[1];d.innerHTML=bIC(it[0]);const o={d,x:-20,v:26+e*22};d.style.left=o.x+'%';belt.appendChild(d);ds.push(o)}
  ds.forEach(o=>{if(!o.d.isConnected)return;o.x+=o.v*dt;o.d.style.left=o.x+'%';if(o.x>105)o.d.remove()});
  if(e<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
 belt.onpointerdown=null;belt.querySelectorAll('.dish').forEach(x=>x.remove());return bEnd(Math.max(1,tot),b);
}

/* 11. 피기 뱅크 · 코인 푸셔 */
async function bPusher(b){
 await bIntro('PUSHER','COIN PUSHER BONUS','<b>코인 푸셔</b><br>동전 12개를 떨어뜨려요! 밀려서 떨어진 만큼 내 거<br>가끔 황금 돼지 피규어가 떨어지면 10배!');
 let tot=0,coins=12;const CU=IURL('🪙');
 bx('코인 푸셔',`<div class="push" id="psh"><div class="slide"></div><div class="shelf" id="shf"></div><div class="tray2"></div></div><div class="prize" id="bxt">0</div><p id="bxm">남은 동전 12개</p><div class="bxrow"><button class="bxbtn y" id="pdr">동전 떨어뜨리기!</button></div>`);
 const P=$('psh');const pile=()=>{for(let i=0;i<14;i++){const c=document.createElement('img');c.src=CU;c.className='pl';c.style.left=(10+Math.random()*78)+'%';c.style.top=(55+Math.random()*18)+'%';P.appendChild(c)}};pile();
 const R=[[0,30],[1,30],[2,20],[3,12],[5,6],[10,2]];
 while(coins>0){await tapWait($('pdr'));$('pdr').disabled=true;coins--;
  const d=document.createElement('img');d.src=CU;d.style.left=(20+Math.random()*60)+'%';d.style.top='-10%';P.appendChild(d);
  await d.animate([{top:'-10%'},{top:'40%'}],{duration:450,easing:'cubic-bezier(.5,0,.8,1.3)',fill:'forwards'}).finished;AUDIO.sfx.clink(1,0,.06);d.classList.add('pl');await sleep(400);
  const n=wpick(R);if(n>0){const pl=[...P.querySelectorAll('img.pl')];for(let i=0;i<Math.min(n===10?4:n,pl.length);i++){const c=pl[i];c.classList.remove('pl');c.animate([{transform:'translateY(0)'},{transform:'translateY(140%)'}],{duration:400,delay:i*90,fill:'forwards'});setTimeout(()=>AUDIO.sfx.clink(2,.05,.06),i*90+300)}
   setTimeout(pile,700);tot+=n;bTot(tot,b);if(n===10){sfx.jp();flash();burst(60);AUDIO.voice('oink');$('bxm').textContent='황금 돼지 피규어!! +10배'}else{sfx.chaching();$('bxm').textContent=`와르르 +${n}배 · 남은 동전 ${coins}개`}}
  else $('bxm').textContent=`아직 안 떨어졌다… 남은 동전 ${coins}개`;await sleep(650);$('pdr').disabled=false}
 $('pdr').disabled=true;return bEnd(Math.max(1,tot),b);
}
Object.assign(BONUS2,{memory:bMemory,hilo:bHiLo,catch:bCatch,scratch:bScratch,shell:bShell,bubble:bBubble,plinko:bPlinko,mines:bMines,crash:bCrash,belt:bBelt,pusher:bPusher});
Object.assign(BNAME,{memory:'커플 짝맞추기',hilo:'하이로우',catch:'동전 비 받기',scratch:'신전 스크래치',shell:'황금 공 야바위',bubble:'진주 방울',plinko:'호랑이 플링코',mines:'황야 금광',crash:'용의 승천',belt:'딤섬 컨베이어',pusher:'코인 푸셔'});
const BM2={love:'memory',vault:'hilo',toad:'catch',olympus:'scratch',egypt:'shell',ocean:'bubble',tiger:'plinko',buffalo:'mines',dragon:'crash',panda:'belt',piggy:'pusher'};

/* ---------- 프리게임 시작 선택 (횟수 vs 배수) ---------- */
async function fsChoose(n){
 const ops=[{n,m:1,t:'많이 돌리기'},{n:Math.max(3,Math.round(n*.5)),m:2,t:'두 배'},{n:Math.max(2,Math.round(n*.33)),m:3,t:'세 배'},{q:1,t:'미스터리'}];
 pop.innerHTML=`<div class="card bcard bx"><h3>프리게임 방식을 골라요!</h3><p>끝날 때 모은 상금 전체에 배수가 곱해져요</p><div class="runners fsc" id="fsc">${ops.map((o,i)=>`<button data-i="${i}" style="padding:10px 4px">${o.q?'<b style="font-size:30px">?</b>':`<b style="font-size:24px">${o.n}회</b>`}<span style="display:block;font:900 18px Arial;color:${o.m>1?'#ff8ad0':'#fff'}">${o.q?'5배도 나와요':'× '+o.m}</span>${o.t}</button>`).join('')}</div></div>`;
 pop.classList.add('on');pop.onclick=null;
 const i=await new Promise(res=>{$('fsc').onclick=e=>{const x=e.target.closest('button');if(x)res(+x.dataset.i)}});
 let o=ops[i];
 if(o.q){const pool=[{n,m:1},{n:Math.max(3,Math.round(n*.5)),m:2},{n:Math.max(2,Math.round(n*.33)),m:3},{n:Math.max(2,Math.round(n*.2)),m:5}];o=pool[wpick([[0,30],[1,30],[2,28],[3,12]])];
  const bt=$('fsc').children[i];for(let k=0;k<14;k++){const r=pool[k%4];bt.innerHTML=`<b style="font-size:24px">${r.n}회</b><span style="display:block;font:900 18px Arial;color:#ff8ad0">× ${r.m}</span>`;AUDIO.tone(900+k*50,.04,0,'square',.05);await sleep(70+k*8)}
  bt.innerHTML=`<b style="font-size:24px">${o.n}회</b><span style="display:block;font:900 22px Arial;color:#ffd34d">× ${o.m}</span>`;if(o.m>=5){sfx.jp();flash();burst(40)}else sfx.fan()}
 else sfx.fan();
 await sleep(900);pop.classList.remove('on');return o;
}
async function fsMultFx(m,t){if(m<=1)return;sfx.jp();flash();shake();burst(60);
 await popup(`<div class="fsend"><div>${T3('×'+m)}</div><p>프리게임 상금 ${fmt(t)} × ${m}</p><div class="num big fsn">${fmt(t*m)}</div><button class="go">좋아!</button></div>`,{autoMs:auto?2200:0,cls:'fsendc'})}

/* ---------- admin ---------- */
const FORCE={fs:['프리스핀',o=>o.fsAward>0],big:['빅윈',o=>o.total>=15&&!o.fsAward],hs:['홀드앤스핀',o=>!!o.hs],grand:['GRAND 잭팟',o=>o.hs&&o.hs.full],wheel:['보너스 휠',o=>!!o.wheel],mega:['휠 MEGA 500배',o=>o.wheel&&o.wheel.v>=500],collect:['돼지 수집',o=>o.collect&&o.collect.amt>=5],jpw:['잭팟 휠',o=>!!o.jpw],jgrand:['휠 GRAND',o=>o.jpw&&o.jpw.tier==='GRAND'],pick:['진주 잭팟',o=>!!o.pick],pgrand:['진주 GRAND',o=>o.pick&&o.pick.tier==='GRAND'],mystery:['미스터리 보너스',null],bonus:['보너스 게임',null],heart:['소현 하트 💖',null]};
const GF={love:['fs','big'],vault:['fs','big'],toad:['fs','big'],olympus:['fs','big'],egypt:['fs','hs','grand','big'],buffalo:['fs','big'],lucky:['wheel','mega','big'],panda:['fs','big'],piggy:['fs','collect','big'],dragon:['fs','hs','grand','big'],tiger:['fs','jpw','jgrand','big'],ocean:['fs','pick','pgrand','big']};
let force=null;
const featured=o=>o.fsAward||o.hs||o.wheel||o.jpw||o.pick||(o.collect&&o.collect.amt>=3)||o.total>=10;
const BM={love:'balloon',vault:'safe',toad:'tap',olympus:'orb',egypt:'door',ocean:'fish',tiger:'board',buffalo:'race',dragon:'egg',panda:'stack',piggy:'smash'};
function rollOutcome(){const o=rollBase();const L=Math.min(5,Math.max(1,S.luck||1));
 if(BM[G.id]&&!o.bonus&&Math.random()<L/250)o.bonus=BM[G.id];
 if(!o.heart&&Math.random()<L/500)o.heart=true;
 return o}
/* 흐름 조절: 코인이 많이 불어나면 운이 식고, 가끔 찬바람 구간이 와요 (잃는 날도 있게) */
function tide(){const ref=300000,r=S.bal/ref;let f=r>5?.68:r>3?.74:r>2?.8:r>1.3?.88:.97;
 if(S.cold>0){S.cold--;f*=.62}else if(Math.random()<1/160)S.cold=40+Math.floor(Math.random()*70);
 return f}
function rollBase(){
 if(G.custom&&force==='fs'){force=null;if(G.forceFS){G.forceFS();return G.spin(false)}const o=G.spin(false);o.fsAward=G.fsN||10;return o}
 if(force==='bonus'||force==='heart'){const k=force;force=null;const o=G.spin(false);if(k==='bonus')o.bonus=BM[G.id]||'wheelup';else o.heart=true;return o}
 if(force&&FORCE[force][1]){const k=force,f=FORCE[k][1];force=null;if(k!=='grand')for(let i=0;i<60000;i++){const o=G.spin(false);if(f(o))return o}
  if(k==='grand'){for(let i=0;i<60000;i++){const o=G.spin(false);if(o.hs){const add=[];o.hs.board.forEach((x,j)=>{if(!x){o.hs.board[j]={s:'C',v:1};add.push([j,o.hs.board[j]])}});const st=o.hs.steps;if(st.length&&!st[st.length-1].length)st[st.length-1]=add;else st.push(add);o.hs.full=true;return o}}}}
 const L=(S.luck||1)*tide();let o=G.spin(false);
 if(L>1){const extra=Math.round((L-1)*1.0);for(let i=0;i<extra&&!featured(o);i++)if(Math.random()<Math.min(1,L-1-i))o=G.spin(false)}
 else if(L<1&&(featured(o)||o.total>0)&&Math.random()<1-L)o=G.spin(false);
 return o;
}
function admin(){
 const g=document.body.dataset.g,inGame=g!=='lobby'&&G,inJK=document.body.classList.contains('jkon');
 const JKF={win:'짱깸뽀 다음 판 승리',j7:'짱깸뽀 7배 당첨',j20:'짱깸뽀 20배 잭팟',fev:'짱깸뽀 피버 타임',lose:'짱깸뽀 다음 판 패배'};
 const fb=inJK?Object.entries(JKF).map(([k,t])=>`<button class="sm" data-j="${k}" style="min-height:40px">${t.replace('짱깸뽀 ','')}</button>`).join('')+`<div style="grid-column:1/-1;margin-top:6px">짱깸뽀 승률 <b id="adJv">${Math.round((S.jkWin||.51)*100)}%</b><input type="range" id="adJ" min="20" max="90" step="1" value="${Math.round((S.jkWin||.51)*100)}" style="width:100%"></div>`:inGame?[...GF[G.id],'mystery',...(BM[G.id]?['bonus']:[]),'heart'].map(k=>`<button class="sm" data-f="${k}" style="min-height:40px">${k==='bonus'?(BNAME[BM[G.id]]||'보너스')+' / '+(BNAME[BM2[G.id]]||''):FORCE[k][0]}</button>`).join(''):'<p>게임에 들어간 뒤 열면 다음 스핀 강제를 쓸 수 있어요</p>';
 pop.innerHTML=`<div class="card" style="text-align:left"><h3 style="text-align:center">관리자 모드</h3>
 <p><b>코인</b> 현재 ${fmt(S.bal)}</p><div style="display:flex;gap:6px"><input id="adC" inputmode="numeric" placeholder="금액" style="flex:1;font-size:16px;border-radius:10px;border:0;padding:10px"><button class="sm" data-a="set">설정</button></div>
 <div class="btns" style="margin-top:6px"><button class="sm" data-a="p1">+100만</button><button class="sm" data-a="p10">+1000만</button><button class="sm" data-a="zero">0으로</button></div>
 <p style="margin-top:12px"><b>행운 배율</b> <span id="adLv">x${S.luck||1}</span> — 보너스·빅윈 나오는 빈도</p><input id="adL" type="range" min="0.5" max="20" step="0.5" value="${S.luck||1}" style="width:100%">
 <p style="margin-top:12px"><b>다음 스핀 강제</b>${force?` (예약: ${FORCE[force][0]})`:''}</p><div class="btns" style="grid-template-columns:repeat(2,minmax(0,1fr))">${fb}</div>
 <p style="margin-top:12px"><b>기타</b></p><div class="btns" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button class="sm" data-a="owner" style="grid-column:1/-1">${S.owner?'✔ 주인장 폰 (기분 안 물어봄) · 끄기':'이 폰은 주인장 폰으로 설정'}</button><button class="sm" data-a="cool">충전·휠 쿨타임 초기화</button><button class="sm" data-a="lvl">레벨 +1</button><button class="sm" data-a="pin">PIN 변경</button><button class="sm" data-a="reset" style="background:#a3091f">전체 초기화</button></div>
 <button class="go" style="display:block;margin:14px auto 0">닫기</button></div>`;
 pop.classList.add('on');
 let resetArm=0;
 pop.onclick=e=>{
  if(e.target.closest('.go')||!e.target.closest('.card')){pop.classList.remove('on');pop.onclick=null;return}
  const f=e.target.closest('[data-f]'),a=e.target.closest('[data-a]'),jf=e.target.closest('[data-j]');
  if(jf){window.JK&&JK.force(jf.dataset.j);sfx.lvl();toast(jf.textContent+' 예약!',1000);pop.classList.remove('on');pop.onclick=null;return}
  if(f){const k=f.dataset.f;if(k==='mystery')window.__mystery=1;else force=k;sfx.lvl();toast(FORCE[k][0]+' 예약!',1000);pop.classList.remove('on');pop.onclick=null;return}
  if(!a)return;const t=a.dataset.a;
  if(t==='set'){const v=parseInt(($('adC').value||'').replace(/[^0-9]/g,''));if(v>=0){S.bal=v}}
  if(t==='p1')S.bal+=1e6;if(t==='p10')S.bal+=1e7;if(t==='zero')S.bal=0;
  if(t==='cool'){S.chargeAt=0;S.wheelAt=0;renderCharge();renderLW()}
  if(t==='owner'){S.owner=!S.owner;if(S.owner){const mine=S.mood;if(mine&&mine.sync&&window.NET&&NET.ok())NET.req('GET','mood/'+mine.day).then(r=>{if(r&&r.k===mine.k&&(r.t||'')===(mine.t||'')&&(r.time||'')===(mine.time||''))NET.req('DELETE','mood/'+mine.day).catch(()=>{})}).catch(()=>{});S.mood=null;S.moods=[]}save();renderMood();toast(S.owner?'주인장 폰으로 설정! 이제 소현이 기분을 보여줘요':'일반 폰으로 돌아왔어요',1800)}
  if(t==='lvl'){S.lvl++;renderLvl()}
  if(t==='pin'){const v=($('adC').value||'').trim();if(/^\d{4,8}$/.test(v)){S.pin=v;toast('PIN 변경: '+v,1400)}else toast('금액 칸에 숫자 4~8자리 입력 후 누르세요',1800);save();return}
  if(t==='reset'){if(!resetArm){resetArm=1;a.textContent='한 번 더 누르면 초기화';return}const pin=S.pin;S=fresh();S.pin=pin;save();location.reload();return}
  sfx.click();renderBal(true);save();admin();
 };
 pop.querySelector('#adL').oninput=e=>{S.luck=+e.target.value;$('adLv').textContent='x'+S.luck;save()};
 {const j=pop.querySelector('#adJ');if(j)j.oninput=e=>{S.jkWin=+e.target.value/100;$('adJv').textContent=e.target.value+'%';save()}}
}
function askPin(){
 pop.innerHTML=`<div class="card"><h3>관리자</h3><p>PIN 입력</p><input id="pinI" type="password" inputmode="numeric" style="font-size:22px;text-align:center;width:60%;border-radius:10px;border:0;padding:10px;letter-spacing:6px"><br><button class="go">확인</button></div>`;
 pop.classList.add('on');setTimeout(()=>$('pinI')?.focus(),50);
 const ok=()=>{if($('pinI').value===(S.pin||'7777')){sfx.lvl();admin()}else{sfx.lose();pop.classList.remove('on');pop.onclick=null}};
 pop.onclick=e=>{if(e.target.closest('.go'))ok();else if(!e.target.closest('.card')){pop.classList.remove('on');pop.onclick=null}};
 $('pinI').onkeydown=e=>{if(e.key==='Enter')ok()};
}
let tapN=0,tapT=0;
const secret=()=>{if(busy)return;tapN=(Date.now()-tapT<600)?tapN+1:1;tapT=Date.now();if(tapN>=5){tapN=0;askPin()}};
document.querySelector('.logo').addEventListener('click',secret);
$('gtitle').addEventListener('click',secret);$('mtitle').addEventListener('click',secret);
document.addEventListener('click',e=>{if(e.target.closest('#game .pgr:not(.r),#game .tjp,#game .vplq'))secret()});
/* ---------- controls ---------- */
const sp=$('spin');let holdT=0,held=false;
sp.addEventListener('pointerdown',()=>{held=false;holdT=setTimeout(()=>{held=true;if(!auto){auto=true;renderBtns();toast('AUTO SPIN',900);if(!busy)spin()}},650)});
['pointerup','pointerleave','pointercancel'].forEach(ev=>sp.addEventListener(ev,()=>clearTimeout(holdT)));
sp.addEventListener('click',()=>{if(held){held=false;return}if(auto&&!reelsMoving){auto=false;renderBtns();toast('AUTO 정지',800);return}spin()});
$('lever').onclick=()=>spin();
$('buy').onclick=()=>{sfx.click();buyFS()};
$('auto').onclick=()=>{auto=!auto;renderBtns();sfx.click();if(auto&&!busy)spin()};
$('turbo').onclick=()=>{S.turbo=!S.turbo;renderBtns();sfx.click();save()};
$$('.bgmB').forEach(b=>b.onclick=()=>{S.bgm=!S.bgm;AUDIO.init();AUDIO.set('bgm',S.bgm);renderBtns();save()});
$$('.sfxB').forEach(b=>b.onclick=()=>{S.sfx=!S.sfx;AUDIO.set('sfx',S.sfx);renderBtns();save();sfx.click()});
const chBet=d=>{if(busy||fs)return;S.bi=Math.max(0,Math.min(BETS.length-1,S.bi+d));sfx.click();renderBet();drawStatic();save()};
$('bm').onclick=()=>chBet(-1);$('bp').onclick=()=>chBet(1);
$('max').onclick=()=>{if(busy||fs)return;let i=BETS.length-1;while(i>0&&BETS[i]>S.bal)i--;S.bi=i;sfx.click();renderBet();drawStatic();save();toast('MAX BET '+short(bet()),900)};
$('lvlBtn').onclick=()=>{sfx.click();toast(`다음 레벨까지 ${short(need()-S.xp)}`,1200)};
$('charge').onclick=()=>{if($('charge').disabled)return;S.bal+=CHARGE_AMT;S.chargeAt=Date.now()+CHARGE_MS;sfx.lvl();burst(50);renderBal(true);renderCharge();save();toast('+'+short(CHARGE_AMT)+' 충전!')};
$('info').onclick=()=>{if(busy)return;const b=bet(),pt=G.paytable;let rows='';
 if(pt.pay){const u=pt.unit;rows=pt.order.map(k=>`<div>${IMG(G.ART[k])}<span>${[5,4,3].filter(n=>pt.pay[k][n]).map(n=>`${n} - ${short(pt.pay[k][n]*b/u)}`).join('<br>')}</span></div>`).join('')}
 if(pt.tumble){rows=pt.order.map(k=>`<div>${IMG(G.ART[k])}<span>12+ ${short(pt.tumble[k][2]*b)}<br>10-11 ${short(pt.tumble[k][1]*b)}<br>8-9 ${short(pt.tumble[k][0]*b)}</span></div>`).join('')}
 if(pt.classicPay){const cp=pt.classicPay,k=.34/5;rows=[['r7','r7'],['b7','b7'],['b3','b3'],['b2','b2'],['b1','b1'],['ch','ch']].map(([a,s])=>`<div>${IMG(G.ART[a])}<span>x3 - ${short(cp[s]*b*k)}</span></div>`).join('')+`<div>${IMG(G.ART.b1)}<span>아무 BAR x3<br>${short(cp.ab*b*k)}</span></div><div>${IMG(G.draw({s:'W',m:5}))}<span>WILD x3<br>${short(cp.W*b*k)} × 배수</span></div>`}
 popup(`<h3>${G.name}</h3><p>현재 베팅 ${short(b)} 기준${pt.ways?' · 243 WAYS (웨이당)':''}</p><div class="ptable">${rows}</div><ul class="rules">${pt.rules.map(r=>`<li>${r}</li>`).join('')}</ul><button class="go">닫기</button>`)};
addEventListener('keydown',e=>{if(e.code==='Space'&&document.body.dataset.g!=='lobby'){e.preventDefault();if(pop.classList.contains('on'))pop.querySelector('.go')?.click();else spin()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){auto=false;renderBtns()}});
addEventListener('resize',()=>{if(G&&!busy&&document.body.dataset.g!=='lobby'){size();drawStatic()}});

renderBal(false);renderLvl();renderBtns();renderCharge();renderJP();renderLW();

/* ---------- 커스텀 게임용 API ---------- */
const API={jkLuck:()=>(S.luck||1)*tide(),secret:()=>secret(),speechLeft:()=>Math.max(0,speakEnd-Date.now()),get gid(){return G&&G.id},save,renderBal,praise,loveTap,U,IMG,AUDIO,sleep,T,speak,announce,popup,cinematic,jpVal,pool,shake,heartRain,showerOn:on=>shower(on),get auto(){return auto},buySpin:cost=>{S.bal-=cost;STATS.bet(G.id,cost);renderBal(true);S.xp+=cost;buying=true;sfx.chaching();save();spin()},get S(){return S},save,toast,flash,burst,fmt,short,bet,buyFS,box,banner,renderBal,
 get C(){return C},get free(){return !!fs},get fs(){return fs},get busy(){return busy},get reels(){return reels},spin:()=>spin(),sfx:(k,...a)=>AUDIO.sfx[k]&&AUDIO.sfx[k](...a),LAND};
window.TL_API=API;
/* ---------- 주인장 리모컨 (원격 선물·설정) ---------- */
const RAPI='https://api.github.com/repos/tony410234-rgb/lucky-palace/contents/remote.json';
let rBusy=false;
async function remoteFetch(){
 try{const r=await fetch(RAPI+'?t='+Date.now(),{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json'}});if(r.ok)return await r.json()}catch(e){}
 try{const r=await fetch('remote.json?t='+Date.now(),{cache:'no-store'});if(r.ok)return await r.json()}catch(e){}
 return null}
async function remoteCheck(){
 if(rBusy||document.hidden)return;
 if(busy||fs||pop.classList.contains('on')){clearTimeout(remoteCheck.t);remoteCheck.t=setTimeout(remoteCheck,5000);return}
 rBusy=true;
 try{
  const d=await remoteFetch();if(!d||!Array.isArray(d.items))return;
  S.rseen=S.rseen||[];
  if(!S.rinit){S.rinit=1;/* 처음 설치 시: 예전 설정·예약은 건너뛰고 선물·메시지만 받기 */d.items.forEach(it=>{if(it.t!=='coins'&&it.t!=='msg')S.rseen.push(it.id)});save()}
  for(const it of d.items){
   if(!it||!it.id||S.rseen.includes(it.id))continue;
   if(busy||fs||pop.classList.contains('on')){remoteCheck.t=setTimeout(remoteCheck,5000);break}
   S.rseen.push(it.id);if(S.rseen.length>300)S.rseen=S.rseen.slice(-300);save();
   await remoteApply(it);
  }
 }finally{rBusy=false}
}
async function remoteApply(it){
 const L=window.LOVE||{},own=L.owner||'태율랜드 주인장';
 const esc=t=>String(t||'').replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'})[c]);
 if(it.t==='coins'){const a=Math.max(0,Math.min(1e9,+it.amt||0));if(!a)return;
  sfx.jp();flash();heartRain(30);
  await popup(`<div class="hb">🎁</div><h3>주인장의 선물이 도착했어요!</h3>${it.msg?`<div class="note">"${esc(it.msg)}"</div>`:''}<div class="prize">+${fmt(a)}</div><div class="sig" style="color:#fff">- ${own} -</div><button class="go">고마워 자기야 💕</button>`,{cls:'hcard'});
  S.bal+=a;save();renderBal(true);try{shower(true);sfx.pile();setTimeout(()=>shower(false),2600)}catch(e){}
 }else if(it.t==='msg'){AUDIO.sfx.heart();heartRain(36);
  await popup(`<div class="hb">💌</div><h3>주인장의 편지</h3><div class="note">"${esc(it.msg)}"</div><div class="sig" style="color:#fff">- ${own} -</div><button class="go">나도 사랑해 💕</button>`,{cls:'hcard'});
 }else if(it.t==='jkwin'){S.jkWin=Math.max(.1,Math.min(.95,+it.val||.51));save();
 }else if(it.t==='luck'){S.luck=Math.max(.5,Math.min(20,+it.val||1));save();
 }else if(it.t==='setbal'){S.bal=Math.max(0,Math.min(1e12,+it.val||0));save();renderBal(true);
  if(it.msg)await popup(`<div class="hb">💰</div><h3>잔액이 새로 설정됐어요</h3><div class="note">"${esc(it.msg)}"</div><div class="prize">${fmt(S.bal)}</div><button class="go">확인</button>`,{cls:'hcard'});
 }else if(it.t==='force'){if(it.val==='bonusA'||it.val==='bonusB'){window.__bonusPick=it.val.slice(-1);force='bonus'}else if(/^jk/.test(it.val)){window.JK&&JK.force(it.val.slice(2))}else if(it.val==='respin'){const P=GAMES.byId.panda;if(P)P.forceTrig=['L','U','P']}else if(it.val==='vault'){const V=GAMES.byId.vault;if(V)V.forceBurst=['g','p','r'][Math.floor(Math.random()*3)]}else if(FORCE[it.val])force=it.val;
 }
}
setTimeout(remoteCheck,4000);setInterval(remoteCheck,90000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(remoteCheck,1200)});
/* ---------- 태율랜드 ---------- */
function heartRain(n=40){n=Math.min(n,innerWidth*innerHeight>600000?40:26);const d=document.createElement('div');d.className='hrain';const HK=['❤️','💕','💖','🥰','💗'];d.innerHTML=Array.from({length:n},()=>{const k=HK[Math.floor(Math.random()*5)],z=16+Math.random()*26;return `<span style="left:${Math.random()*96}vw;font-size:${z}px;animation-duration:${3+Math.random()*4}s;animation-delay:${Math.random()*2.5}s">${ICONS[k]?`<img class="ei" alt="" src="${IURL(k)}">`:k}</span>`}).join('');document.body.appendChild(d);setTimeout(()=>d.remove(),9000)}
function loveCard(){const L=window.LOVE||{};const notes=L.notes&&L.notes.length?L.notes:['사랑해 💕'];const day=Math.floor((Date.now()+9*3600e3)/864e5);$('note').textContent=notes[day%notes.length];
 if(L.since){const d=Math.floor((Date.now()-new Date(L.since+'T00:00:00+09:00'))/864e5)+1;$('dday').textContent=d>0?`우리 D+${d}`:''}
 if(L.her)$('vip').textContent=`VIP ${L.her}님 전용 카지노`;try{STATS.setTitle()}catch(e){}}
loveCard();
(()=>{const v=document.createElement('div');v.id='ver';v.textContent='v5.9.2'+(location.protocol==='file:'?' · 오프라인':'');v.style.cssText='position:fixed;left:6px;bottom:4px;font:11px sans-serif;color:#fff8;z-index:5;pointer-events:none';document.body.appendChild(v);const f=()=>v.style.display=document.body.dataset.g==='lobby'?'':'none';new MutationObserver(f).observe(document.body,{attributes:true,attributeFilter:['data-g']});f()})();
/* ---------- 오늘의 기분 (하루 한 번, 수정 불가) ---------- */
const MOODS=[
 {k:'happy',n:'행복해',c:'#ffd34d',r:'소현이가 행복하면 나도 행복해!',f:'<path d="M30 44q20 22 40 0" stroke="#6a3a00" stroke-width="5" fill="#fff" stroke-linecap="round"/><path d="M30 36q5-8 10 0M60 36q5-8 10 0" stroke="#6a3a00" stroke-width="5" fill="none" stroke-linecap="round"/>'},
 {k:'love',n:'설레',c:'#ff8ac0',r:'설레는 하루라니 나까지 두근두근!',f:'<path d="M35 30c-4-6-12-2-8 5l8 7 8-7c4-7-4-11-8-5zM65 30c-4-6-12-2-8 5l8 7 8-7c4-7-4-11-8-5z" fill="#ff2a6a"/><path d="M38 56q12 12 24 0" stroke="#8a1a4a" stroke-width="5" fill="none" stroke-linecap="round"/>'},
 {k:'calm',n:'평온해',c:'#8ee0c0',r:'편안한 하루 보내고 있구나, 다행이야~',f:'<path d="M30 38q5 5 10 0M60 38q5 5 10 0" stroke="#1a5a4a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 56q12 8 24 0" stroke="#1a5a4a" stroke-width="5" fill="none" stroke-linecap="round"/>'},
 {k:'tired',n:'피곤해',c:'#c8b0ff',r:'오늘 많이 피곤했구나, 푹 쉬어 소현아.',f:'<path d="M28 38h14M58 38h14" stroke="#4a2a8a" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="60" rx="7" ry="5" fill="#4a2a8a"/><text x="74" y="22" font-size="16" font-weight="900" font-family="Arial" fill="#4a2a8a">z</text><text x="84" y="12" font-size="12" font-weight="900" font-family="Arial" fill="#4a2a8a">z</text>'},
 {k:'sad',n:'우울해',c:'#8ac8ff',r:'우울한 날엔 내가 꼭 안아줄게.',f:'<circle cx="36" cy="38" r="5" fill="#1a3a6a"/><circle cx="64" cy="38" r="5" fill="#1a3a6a"/><path d="M38 62q12-10 24 0" stroke="#1a3a6a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M32 46q-4 8 0 10q4-2 0-10z" fill="#3a8aff"/>'},
 {k:'angry',n:'화나',c:'#ff8a7a',r:'누가 우리 소현이 화나게 했어! 내가 혼내줄게.',f:'<path d="M28 30l14 6M72 30l-14 6" stroke="#6a1010" stroke-width="5" stroke-linecap="round"/><circle cx="37" cy="42" r="4.5" fill="#6a1010"/><circle cx="63" cy="42" r="4.5" fill="#6a1010"/><path d="M38 62q12-8 24 0" stroke="#6a1010" stroke-width="5" fill="none" stroke-linecap="round"/>'}];
const moodSVG=m=>`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${m.c}" stroke="#fff" stroke-width="4"/><ellipse cx="22" cy="54" rx="7" ry="4" fill="#ff6a9a" opacity=".45"/><ellipse cx="78" cy="54" rx="7" ry="4" fill="#ff6a9a" opacity=".45"/>${m.f}<path d="M22 26q8-10 20-12" stroke="#fff" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/></svg>`;
const dayKey=()=>{const d=new Date(Date.now()+9*3600e3);return d.toISOString().slice(0,10)};
const escH=t=>String(t||'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'})[c]);
(()=>{const s=document.createElement('style');s.textContent=`
.mood{margin-top:8px;cursor:pointer}.mood .mrow{display:flex;gap:10px;align-items:center;margin-top:4px}.mood .mrow img{width:44px;height:44px;flex:none;animation:bob 2.4s ease-in-out infinite}
.mood .mrow div{flex:1;min-width:0}.mood .mrow b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mood .mrow span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.35;word-break:break-all}.mood .more{display:block;text-align:right;font-size:11px;opacity:.75;margin-top:2px}
@media (orientation:landscape){#lobby .mood{padding:4px 10px;margin-top:0}#lobby .mood>b{display:none}#lobby .mood .mrow{margin:0;gap:8px}.mood .mrow img{width:30px;height:30px}.mood .mrow b{font-size:13px}.mood .mrow span{font-size:11.5px;-webkit-line-clamp:1}#lobby .mood .more{display:none}#lobby .mood .mask{padding:2px;font-size:13px}#lobby #love p{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}}
@media (orientation:landscape) and (max-height:440px){#lobby .logo span{display:none}#lobby .logo b{font-size:clamp(20px,4vw,28px)!important}#lobby .love{padding:3px 10px}#lobby #love b{font-size:12px}#lobby .ticker{padding:2px 10px}#lobby .lwheel{min-height:36px!important;padding:2px 12px!important}#lobby .lwheel small{display:none}#lobby.screen.on{row-gap:4px!important}}
.mood .mask{display:block;text-align:center;padding:6px;border-radius:12px;background:#fff3;font-size:15px}
.moodp .mgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:8px 0}
@media (orientation:portrait){.moodp .mgrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.moodp .mgrid button{background:#fff2;border:3px solid transparent;border-radius:16px;padding:4px 2px;color:#fff;font:400 14px Jua,sans-serif}
.moodp .mgrid button img{width:100%;max-width:64px;display:block;margin:0 auto}.moodp .mgrid button.on{border-color:#fff;background:#fff4;transform:scale(1.06)}
.moodp textarea{width:100%;box-sizing:border-box;border-radius:12px;border:0;padding:10px;font:400 16px Jua,sans-serif;resize:none;height:64px}
.moodp .mnote{font-size:12px;opacity:.85;margin:4px 0}
.mhist{max-height:52vh;overflow:auto;text-align:left}.mhist div{display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #fff3}.mhist img{width:34px;height:34px;flex:none}.mhist small{opacity:.8;display:block}`;document.head.appendChild(s)})();
function renderMood(){let el=$('mood');if(!el){el=document.createElement('div');el.className='love mood';el.id='mood';$('love').after(el);el.onclick=()=>{if(S.owner)return moodHistOwner();const m=S.mood;if(m&&m.day===dayKey())moodHist();else moodAsk(true)}}
 const m=S.mood,her=(window.LOVE||{}).her||'소현';
 if(S.owner){el.innerHTML=`<b>${her} 오늘의 기분</b><span class="mask">불러오는 중…</span>`;moodFetch();return}
 if(m&&m.day===dayKey()){const M=MOODS.find(x=>x.k===m.k)||MOODS[0];el.innerHTML=`<b>오늘의 기분 <em>${m.time||''}</em></b><div class="mrow"><img src="${U(moodSVG(M))}" alt=""><div><b>${her}${((her.charCodeAt(her.length-1)-0xAC00)%28)?'이는':'는'} 오늘 ${M.n}</b><span>${m.t?'“'+escH(m.t)+'”':''}</span></div></div>${(m.t||'').length>30?'<i class="more">눌러서 전체 보기 ›</i>':''}`}
 else el.innerHTML=`<b>오늘의 기분</b><span class="mask">눌러서 오늘 기분 알려주기 💕</span>`}
async function moodAsk(manual){
 if(S.owner){if(manual)toast('주인장 폰이에요 · 소현이 기분만 볼 수 있어요',1800);return}
 if(S.mood&&S.mood.day===dayKey())return;const her=(window.LOVE||{}).her||'소현';
 let pick=null;
 await new Promise(res=>{pop.innerHTML=`<div class="card moodp"><h3>${her}아 반가워!<br>오늘 너의 기분은 어때?</h3><div class="mgrid" id="mg">${MOODS.map((m,i)=>`<button data-i="${i}"><img src="${U(moodSVG(m))}" alt="">${m.n}</button>`).join('')}</div>
  <textarea id="mt" maxlength="80" placeholder="한 줄로 오늘 이야기를 남겨줘 (선택)"></textarea><p class="mnote">한 번 저장하면 내일까지 바꿀 수 없어요</p><div class="btns"><button class="go" id="msave" disabled style="white-space:nowrap;min-width:140px">저장하기</button>${manual?'<button class="sm" id="mlater">나중에</button>':''}</div></div>`;
  pop.classList.add('on');pop.onclick=null;
  $('mg').onclick=e=>{const b=e.target.closest('button');if(!b)return;pick=MOODS[+b.dataset.i];[...$('mg').children].forEach(x=>x.classList.toggle('on',x===b));$('msave').disabled=false;sfx.click();AUDIO.tone(880+(+b.dataset.i)*80,.12,0,'sine',.06)};
  if(manual)$('mlater').onclick=()=>{pop.classList.remove('on');res()};
  $('msave').onclick=()=>{if(!pick)return;const t=($('mt').value||'').trim().slice(0,80),d=new Date(Date.now()+9*3600e3);
   S.mood={day:dayKey(),k:pick.k,t,time:`${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2,'0')}`};S.moods=(S.moods||[]).concat([S.mood]).slice(-60);save();
   moodSync();
   pop.classList.remove('on');renderMood();heartRain(30);sfx.lvl();speak(pick.r,'dealer');toast('오늘의 기분 저장 완료!',1600);res()}});
}
/* 기분 기록을 Firebase로 올리기 (못 올린 것까지 다시) */
async function moodSync(){try{if(S.owner||!window.NET||!NET.ok()||NET.mock)return;let ch=false;
 /* 오늘 기록이 다른 폰 기록으로 덮였으면 다시 올리기 */
 const td=(S.moods||[]).find(m=>m.day===dayKey()&&m.sync);if(td){try{const r=await NET.req('GET','mood/'+td.day);if(!r||r.k!==td.k||(r.t||'')!==(td.t||'')||(r.time||'')!==(td.time||''))td.sync=0}catch(e){}}
for(const m of (S.moods||[])){if(m.sync)continue;try{await NET.req('PUT','mood/'+m.day,{day:m.day,k:m.k,t:m.t||'',time:m.time||'',at:Date.now()});m.sync=1;if(S.mood&&S.mood.day===m.day)S.mood.sync=1;ch=true}catch(e){break}}if(ch)save()}catch(e){}}
/* 주인장 폰: 소현이 기분을 Firebase에서 불러와 보여주기 */
async function moodFetch(){if(!S.owner||!window.NET||!NET.ok())return;try{const m=await NET.req('GET','mood/'+dayKey());const el=$('mood');if(!el)return;const her=(window.LOVE||{}).her||'소현';
 if(m&&m.k){const M=MOODS.find(x=>x.k===m.k)||MOODS[0];el.innerHTML=`<b>${her} 오늘의 기분 <em>${m.time||''}</em></b><div class="mrow"><img src="${U(moodSVG(M))}" alt=""><div><b>${her}${((her.charCodeAt(her.length-1)-0xAC00)%28)?'이는':'는'} 오늘 ${M.n}</b><span>${m.t?'“'+escH(m.t)+'”':''}</span></div></div>${(m.t||'').length>30?'<i class="more">눌러서 전체 보기 ›</i>':''}`}
 else el.innerHTML=`<b>${her} 오늘의 기분</b><span class="mask">아직 오늘 기분을 안 남겼어요</span>`}catch(e){const el=$('mood');if(el)el.innerHTML=`<b>오늘의 기분</b><span class="mask">불러오지 못했어요 (인터넷 확인)</span>`}}
async function moodHistOwner(){try{const d=await NET.req('GET','mood')||{};const L=Object.keys(d).sort().reverse().slice(0,60).map(k=>d[k]);S.moods=L.reverse().map(m=>({...m,sync:1}))}catch(e){}moodHist()}
function moodHist(){const L=(S.moods||[]).slice().reverse();
 popup(`<h3>지난 기분 기록</h3><div class="mhist">${L.map(m=>{const M=MOODS.find(x=>x.k===m.k)||MOODS[0];return `<div><img src="${U(moodSVG(M))}" alt=""><span><b>${m.day} · ${M.n}</b><small>${m.t?escH(m.t):''}</small></span></div>`}).join('')||'<p>아직 기록이 없어요</p>'}</div><button class="go">닫기</button>`)}
{let rf=0;for(const k of ['heStack','nhStack','npStack','mpStack']){if(S[k]>0){rf+=S[k];S[k]=0}}if(rf>0){S.bal+=rf;save();renderBal();setTimeout(()=>toast(`카드게임 남은 칩 ${fmt(rf)}G를 돌려받았어요`,2200),1500)}}
renderMood();setTimeout(moodSync,20000);setInterval(()=>{if(S.owner&&document.body.classList.contains('lob'))moodFetch()},120000);

(async()=>{const L=window.LOVE||{};heartRain(46);
 await popup(`<div class="hb">💝</div><h3>${(L.welcome||'웰컴 자기야 오늘도 사랑해🥰')}</h3><div class="sig">- ${L.owner||'태율랜드 주인장'} -</div><button class="go">나도 사랑해 💕</button>`,{cls:'wel'});
 AUDIO.init();[784,988,1175,1568].forEach((f,i)=>AUDIO.tone(f,.3,i*.12,'sine',.08));heartRain(24);await sleep(700);await moodAsk(false);})();
AUDIO.play('lobby');
}
