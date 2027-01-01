// Home screen, online play and match history. Extends the globals in crazy-chess.html.
const DB='https://crazytg-games-default-rtdb.asia-southeast1.firebasedatabase.app';
let acc={};try{acc=JSON.parse(localStorage.crazytgAccountV1)||{}}catch(e){}
const uid=acc.googleUid||'',FACES=['♔','♕','🦁','🦊','🐉','🦉'],STORE='crazyChessStatsV1:'+(uid||'guest');
let me={rating:1200,w:0,l:0,d:0,face:'♔',history:[]},cfg={theme:'royal',autoflip:true,names:['Player 1','Player 2']},net=null,timer=null,gid=0,localGame=false,recorded=new Set(),synced=false;
try{Object.assign(me,JSON.parse(localStorage[STORE]))}catch(e){}try{Object.assign(cfg,JSON.parse(localStorage.crazyChessCfgV1))}catch(e){}
const myName=()=>acc.username||'Guest';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const box=(cls,...kids)=>{const d=el('div',cls);d.append(...kids);return d};
const token=async(forceRefresh=false)=>{
 try{
  const bridge=parent.crazytg;
  if(!bridge||typeof bridge.idToken!=='function')throw new Error('The CrazyTG sign-in bridge is unavailable.');
  const activeUid=typeof bridge.currentUid==='function'?bridge.currentUid():'';
  if(uid&&activeUid&&uid!==activeUid)throw new Error('Your signed-in account changed. Close and reopen Crazy Chess, then try again.');
  const value=await bridge.idToken(forceRefresh);
  if(typeof value!=='string'||!value.trim())throw new Error('Firebase returned an empty sign-in token. Please sign in again.');
  return value;
 }catch(e){return Promise.reject(e instanceof Error?e:new Error('Open Crazy Chess from CrazyTG Games and sign in.'))}
};
async function api(path,method='GET',body){
 const request=async(forceRefresh)=>fetch(`${DB}/${path}.json?auth=${encodeURIComponent(await token(forceRefresh))}`,{
  method,cache:'no-store',headers:body===undefined?undefined:{'Content-Type':'application/json'},
  body:body===undefined?undefined:JSON.stringify(body)
 });
 let r=await request(false);
 // A Firebase ID token may have been revoked or become stale while the game stayed open.
 if(r.status===401)r=await request(true);
 const raw=await r.text();let data=null;try{data=raw?JSON.parse(raw):null}catch(e){}
 if(!r.ok){
  const detail=typeof data?.error==='string'?data.error:typeof data?.message==='string'?data.message:'';
  const label=`Firebase ${method} ${path} failed (${r.status})`;
  throw Object.assign(new Error(detail?`${label}: ${detail}`:label),{status:r.status,code:detail||'HTTP_'+r.status});
 }
 return data;
}
function keep(){try{localStorage[STORE]=JSON.stringify(me);localStorage.crazyChessCfgV1=JSON.stringify(cfg)}catch(e){}if(uid&&synced)api('chessStats/'+uid,'PUT',me).catch(()=>{})}
async function pull(){if(!uid)return;try{const c=await api('chessStats/'+uid);if(c&&c.w+c.l+c.d>=me.w+me.l+me.d)me={...me,history:[],...c};synced=true;keep()}catch(e){}}
const theme=()=>document.body.dataset.theme=cfg.theme;
function screen(...kids){$('ov').replaceChildren(box('panel',...kids));$('ov').style.display='flex'}
const back=()=>btn('← Home',home);
function card(icon,title,sub,go){const b=btn('',go||(()=>{}),'card');b.append(el('i','',icon),el('b','',title),el('small','',sub));b.disabled=!go;return b}
// `visit` changes on every leave, so online requests that finish late can be ignored.
let visit=0;
function leave(){visit++;clearTimeout(timer);if(net?.queued)api('chess/queue','DELETE').catch(()=>{});net=null;localGame=false}
function home(){leave();stopAI();
 screen(el('div','logo','♛ CRAZY CHESS'),box('profile',el('i','',me.face),box('',el('b','',myName()),el('small','',uid?`Rating ${me.rating}`:`Rating ${me.rating} · sign in to save and play online`))),
  box('cards',card('🤖','Play vs AI','5 levels · 5 personalities',()=>{leave();setup.mode='ai';menu()}),card('🌐','Online','Quick match or private room',online),
   card('👥','Local','Two players, one device',local),card('🧩','Chess Puzzles','Coming in Task 4'),card('📊','Statistics','Rating and results',stats),card('📜','Match History','Your recent games',history_),card('⚙️','Settings','Avatar, board, sound',settings)))}
function stats(){const n=me.w+me.l+me.d;screen(el('h2','','Statistics'),...[['Rating',me.rating],['Games',n],['Wins',me.w],['Losses',me.l],['Draws',me.d],['Win rate',n?Math.round(me.w*100/n)+'%':'–']].map(([a,b])=>el('p','',`${a}: ${b}`)),back())}
function history_(){screen(el('h2','','Match History'),...(me.history.length?me.history.map(h=>el('p','',`${h.result} · vs ${h.foe} · ${h.how} · ${new Date(h.at).toLocaleDateString()}`)):[el('p','','No finished games yet.')]),back())}
function settings(){const set=(k,v)=>{cfg[k]=v;keep();theme();settings()};
 screen(el('h2','','Settings'),box('',...FACES.map(f=>btn((me.face===f?'✓':'')+f,()=>{me.face=f;keep();settings()}))),
  box('',...['royal','wood','emerald'].map(t=>btn((cfg.theme===t?'✓ ':'')+t+' board',()=>set('theme',t)))),
  btn('Sound: '+(muted?'off':'on'),()=>{muted=!muted;settings()}),btn('Flip board in local play: '+(cfg.autoflip?'on':'off'),()=>set('autoflip',!cfg.autoflip)),back())}
function local(){leave();const inputs=cfg.names.map(n=>{const i=el('input');i.value=n;i.maxLength=16;return i});
 screen(el('h2','','Local Multiplayer'),el('p','','♔ White'),inputs[0],el('p','','♚ Black'),inputs[1],
  btn('▶ Start',()=>{cfg.names=inputs.map((i,n)=>i.value.trim()||'Player '+(n+1));keep();ai=null;localGame=true;flip=false;reset()},'c gold'),back())}
/* ── online ── */
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
const NOW={'.sv':'timestamp'},room=p=>`chess/rooms/${net.code}${p?'/'+p:''}`;
const fail=e=>screen(el('h2','','Online'),el('p','',e.message),back());
function online(){leave();if(!uid)return fail(new Error('Sign in with Google on CrazyTG Games to play online.'));
 const input=el('input');input.placeholder='Room code';input.maxLength=6;let saved='';try{saved=localStorage.crazyChessRoom||''}catch(e){}
 screen(el('h2','','Online Multiplayer'),btn('⚡ Quick Match',()=>quick().catch(fail),'c gold'),btn('🔒 Create Private Room',()=>create().catch(fail)),input,
  btn('Join with code',()=>join(input.value.trim().toUpperCase()).catch(fail)),...(saved?[btn(`↩ Reconnect to ${saved}`,()=>join(saved).catch(fail))]:[]),back())}
async function create(){const at=visit,code=newCode();await api('chess/rooms/'+code,'PUT',{w:uid,wn:myName(),wr:me.rating,log:'',turn:uid});if(at===visit)enter(code,'w');return code}
async function join(code){
 const at=visit,base='chess/rooms/'+code;
 if(!/^[A-Z2-9]{6}$/.test(code))throw new Error('Room codes have 6 characters.');
 let r=await api(base);
 if(!r||!r.w)throw new Error('No room with that code.');
 let colour;
 if(r.w===uid){colour='w'}
 else if(r.b===uid){colour='b'}
 else {
  if(r.b)throw new Error('That room is full.');
  // Claim the Black seat at its own path. The database rules intentionally
  // permit a one-time write to /b, not a PATCH to the whole room object.
  try{await api(base+'/b','PUT',uid)}
  catch(claimError){
   const latest=await api(base).catch(()=>null);
   if(latest?.b===uid)r=latest;
   else if(latest?.b)throw new Error('That room was just joined by another player. Please ask for a new room code.');
   else throw claimError;
  }
  // The Firebase rules allow these profile fields only after this account
  // successfully owns the /b seat, so write them separately as well.
  r=await api(base);
  if(r?.b!==uid)throw new Error('Could not claim the Black seat. Please try joining again.');
  if(!r.bn)await api(base+'/bn','PUT',myName());
  if(r.br===undefined||r.br===null)await api(base+'/br','PUT',me.rating);
  r=await api(base);
  if(r?.b!==uid)throw new Error('The room membership could not be verified. Please reconnect.');
  colour='b';
 }
 if(at===visit)enter(code,colour);
}
async function quick(tries=0){leave();const at=visit;screen(el('h2','','Finding an opponent…'),back());
 const q=await api('chess/queue');if(at!==visit)return;
 if(q&&q.uid!==uid&&Date.now()-q.t<30000){try{await join(q.code);api('chess/queue','DELETE').catch(()=>{});return}catch(e){}}
 if(at!==visit)return;const code=await create();if(net?.code!==code)return;// If someone else took the queue slot first, go and join their room instead.
 try{await api('chess/queue','PUT',{uid,code,t:NOW});if(net?.code===code)net.queued=true}catch(e){if(net?.code===code&&tries<3)await quick(tries+1)}}
function enter(code,colour){clearTimeout(timer);ai=null;localGame=false;net={code,me:colour,room:null,ok:true,beat:0};try{localStorage.crazyChessRoom=code}catch(e){}flip=colour==='b';reset();waiting();poll()}
function waiting(){const invite=`Play Crazy Chess with me on crazytg-games.vercel.app. Room code: ${net.code}`;
 screen(el('h2','','Waiting for opponent'),el('div','logo',net.code),btn('📨 Invite a Friend',()=>{(navigator.share?navigator.share({text:invite}):navigator.clipboard.writeText(invite)).catch(()=>{})},'c gold'),el('p','','Send the code to your friend.'),back())}
async function poll(){const mine=net;if(!mine)return;
 try{const r=await api(room());if(net!==mine)return;if(!r)throw new Error('Room not found');const first=!mine.room,joined=!mine.room?.b&&r.b;mine.room=r;mine.ok=true;
  // Time opponent heartbeats on this device's clock, so a wrong system clock cannot matter.
  const beat=r.seen?.[mine.me==='w'?r.b:r.w];if(beat!==mine.foeBeat){mine.foeBeat=beat;mine.foeAt=Date.now()}
  if(joined){hide();mine.queued=false}
  if(mine.queued)api('chess/queue','PUT',{uid,code:mine.code,t:NOW}).catch(()=>{});
  if(Date.now()-mine.beat>5000){mine.beat=Date.now();api(room('seen'),'PATCH',{[uid]:NOW}).catch(()=>{})}
  apply(r);if(first&&!r.b)waiting();draw()}
 catch(e){if(net!==mine)return;mine.ok=false;draw()}
 if(net===mine)timer=setTimeout(poll,1000)}
// Every received move is replayed through the rules engine; anything illegal stops the game.
function apply(r){const moves=r.log?r.log.split(' '):[];
 for(let i=past.length;i<moves.length;i++){const m=Chess.legal(st).find(m=>Chess.name(m.from)+Chess.name(m.to)+(m.promo||'')===moves[i]);
  if(!m){leave();return fail(new Error('Your opponent sent an illegal move, so this game was stopped.'))}basePlay(m)}
 if(r.end&&!over)end(r.end==='d'?{over:true,reason:'Agreement'}:{over:true,winner:r.end,reason:'Resignation'});
 const foe=net.me==='w'?r.b:r.w;
 if(over&&r.next&&net.asked!==r.next&&net.me==='w'){net.asked=r.next;if(net.wants)return join(r.next).catch(fail);ask('Your opponent wants a rematch',btn('Accept',()=>join(r.next).catch(fail)),btn('Home',home))}
 else if(over&&r.again===foe&&net.me==='b'&&!net.asked){net.asked=1;ask('Your opponent wants a rematch',btn('Accept',rematch),btn('Home',home))}
 else if(!over&&r.offer===foe&&net.asked!=='d'+past.length){net.asked='d'+past.length;ask('Your opponent offers a draw',btn('Accept',()=>send({end:'d'})),btn('Decline',()=>{hide();send({offer:null})}))}}
const send=patch=>api(room(),'PATCH',patch).catch(e=>ask(e.message,btn('OK',hide)));
async function rematch(){try{if(net.me==='w'){net.wants=true;await api(room(),'PATCH',{again:uid});ask('Rematch requested',btn('Home',home));return}
  // the previous Black player opens the new room and plays White
  const old=net.code,code=await create();await api('chess/rooms/'+old,'PATCH',{next:code})}catch(e){fail(e)}}
/* ── hooks into the existing game ── */
const basePlay=play,baseTap=tap,baseDraw=draw,baseEnd=end,baseReset=reset;
reset=function(){gid++;baseReset()};
tap=function(s){if(net&&(!net.room?.b||st.t!==net.me||net.sending))return;baseTap(s)};
play=function(m){if(!net){basePlay(m);if(localGame&&cfg.autoflip&&!over){flip=st.t==='b';draw()}return}
 hide();sel=null;net.sending=true;const mine=net,uci=Chess.name(m.from)+Chess.name(m.to)+(m.promo||''),log=[mine.room.log,uci].filter(Boolean).join(' ');
 api(room(),'PATCH',{log,turn:mine.me==='w'?mine.room.b:mine.room.w,offer:null}).then(()=>{if(net!==mine)return;mine.room.log=log;apply(mine.room)}).catch(()=>ask('Move not sent. Check your connection and try again.',btn('OK',hide))).finally(()=>{mine.sending=false;draw()})};
function record(s){const id=net?net.code:gid;if(recorded.has(id)||me.history.some(h=>h.id===net?.code))return;recorded.add(id);
 const colour=net?net.me:ai?(ai.colour==='w'?'b':'w'):'w',score=!s.winner?.5:s.winner===colour?1:0,foe=net?(colour==='w'?net.room.bn:net.room.wn):ai?PEOPLE[ai.persona][0]:cfg.names[1];
 if(!localGame){const other=net?(colour==='w'?net.room.br:net.room.wr)||1200:{beginner:400,easy:800,medium:1200,hard:1600,expert:1900}[ai.persona==='grandmaster'?'expert':ai.level];
  me.rating=Math.max(100,Math.round(me.rating+32*(score-1/(1+10**((other-me.rating)/400)))));me[score===1?'w':score?'d':'l']++}
 const result=localGame?(s.winner?cfg.names[s.winner==='w'?0:1]+' won':'Draw'):['Loss','Draw','Win'][score*2];
 me.history=[{id:net?net.code:'',result,foe:localGame?cfg.names.join(' vs '):foe,how:s.reason,at:Date.now()},...me.history].slice(0,50);keep()}
end=function(s){record(s);baseEnd(s);if(net){ask(s.winner?`${s.winner===net.me?'You win':'You lose'} · ${s.reason}`:`Draw · ${s.reason}`,btn('Rematch',rematch),btn('View board',hide),btn('Home',home))}
 else $('ov').lastChild.append(btn('Home',home))};
draw=function(){baseDraw();const r=net?.room,names=net?[r?.wn||'…',r?.bn||'…']:ai?(ai.colour==='b'?[myName(),PEOPLE[ai.persona][0]]:[PEOPLE[ai.persona][0],myName()]):cfg.names;
 $('who').textContent=`♔ ${names[0]}   vs   ♚ ${names[1]}`;
 $('acts').append(btn('🏠 Home',home));
 if(!net)return; $('status').textContent=(!net.ok?'⚠ Reconnecting… ':!r?.b?'Waiting for opponent · ':over?'Game over · ':st.t===net.me?'Your move · ':"Opponent's move · ")+`Room ${net.code}`+(r?.b&&net.ok?!net.foeBeat||Date.now()-net.foeAt>15000?' · opponent away':' · connected':'');
 $('acts').replaceChildren(btn('½ Offer draw',()=>{if(!over&&r?.b)send({offer:uid})}),btn('⚑ Resign',()=>{if(!over&&r?.b)ask('Resign this game?',btn('Yes',()=>{hide();send({end:net.me==='w'?'b':'w'})}),btn('No',hide))}),
  btn('⇅ Flip',()=>{flip=!flip;draw()}),btn(muted?'🔇':'🔊',()=>{muted=!muted;draw()}),btn('🏠 Home',home))};
theme();home();pull();
