// Mini-games, career, rewards and leaderboards. Extends chess-home.js.
const today=()=>new Date().toISOString().slice(0,10),week=()=>'w'+Math.floor((Date.now()/864e5+3)/7),R=n=>Math.random()*n|0;
const LISTS=['claimed','owned','history'];
function fill(){me={xp:0,earned:0,spent:0,streak:0,bestStreak:0,aiW:0,onW:0,onG:0,onRating:1200,rush:0,rushStreak:0,hidden:0,week:'',weekXp:0,pieces:'classic',stamp:0,...me};for(const k of LISTS)me[k]=me[k]||[]}
fill();
const level=()=>1+Math.floor(Math.sqrt(me.xp/100)),coins=()=>me.earned-me.spent,solved=n=>me.claimed.filter(c=>c.startsWith('p'+(n||''))).length;
function reward(xp,c){if(me.week!==week()){me.week=week();me.weekXp=0}me.xp+=xp;me.weekXp+=xp;me.earned+=c}
// every one-off reward has an id, so it can only ever be paid once
function once(id,xp,c){if(me.claimed.includes(id))return false;me.claimed.push(id);reward(xp,c);return true}
const BADGES=[['first','🥉 First Win',()=>me.w>0],['ten','🥈 10 Wins',()=>me.w>=10],['fifty','🏆 50 Wins',()=>me.w>=50],['fire','🔥 3-Win Streak',()=>me.bestStreak>=3],['web','🌐 Online Victor',()=>me.onW>0],['solver','🧩 10 Puzzles',()=>solved()>=10],['rush','⚡ Rush 10',()=>me.rush>=10],['m3','♛ Mate in 3',()=>solved(3)>0]];
const DAILY=[['Win a game',d=>d.win],['Solve 3 puzzles',d=>d.puzzles>=3],['Score 5 in Puzzle Rush',d=>d.rush>=5]];
const daily=()=>DAILY[Math.floor(Date.now()/864e5)%3];
function progress(k,v){if(me.day?.date!==today())me.day={date:today(),win:0,puzzles:0,rush:0};me.day[k]=k==='rush'?Math.max(me.day.rush,v):me.day[k]+v}
function save(){for(const[id,,ok]of BADGES)if(ok())once('a-'+id,50,25);progress('win',0);if(daily()[1](me.day))once('d-'+today(),80,40);me.stamp=Date.now();keep()}
/* cloud: one document per UID; lists are united and records keep the higher value */
keep=function(){try{localStorage[STORE]=JSON.stringify(me);localStorage.crazyChessCfgV1=JSON.stringify(cfg)}catch(e){}if(uid&&synced){api('chessStats/'+uid,'PUT',me).catch(()=>{});publish()}};
pull=async function(){if(!uid)return;try{const c=await api('chessStats/'+uid);if(c){const n=(c.stamp||0)>me.stamp?c:me,o=n===c?me:c,m={...o,...n};
 m.claimed=[...new Set([...(c.claimed||[]),...me.claimed])];m.owned=[...new Set([...(c.owned||[]),...me.owned])];
 for(const k of['xp','earned','spent','bestStreak','rush','rushStreak','hidden'])m[k]=Math.max(c[k]||0,me[k]||0);me=m;fill()}synced=true;keep();skin()}catch(e){}};
function publish(){const row={name:myName(),code:acc.friendCode||'',rating:me.rating,online:me.onRating,games:me.onG,xp:me.xp,rush:me.rush};
 api('chessBoard/'+uid,'PUT',row).catch(()=>{});if(me.week===week())api(`chessWeekly/${week()}/${uid}`,'PUT',{name:row.name,code:row.code,xp:me.weekXp}).catch(()=>{})}
const skin=()=>{theme();document.body.dataset.pieces=me.pieces};
const baseRecord=record;
record=function(s){const before=me.history[0];baseRecord(s);const h=me.history[0];if(h===before||localGame)return;
 const win=h.result==='Win';me.streak=win?me.streak+1:0;me.bestStreak=Math.max(me.bestStreak,me.streak);
 if(net){me.onG++;const other=(net.me==='w'?net.room.br:net.room.wr)||1200;me.onRating=Math.max(100,Math.round(me.onRating+32*((win?1:h.result==='Draw'?.5:0)-1/(1+10**((other-me.onRating)/400)))))}
 if(win){me[net?'onW':'aiW']++}
 // very short games pay nothing, so quick resignations cannot be farmed
 if(past.length>=10){reward(win?60:h.result==='Draw'?30:15,win?20:5);if(win)progress('win',1)}save()};
/* ── puzzle board ── */
function mate(s,n){return Chess.legal(s).find(m=>forces(s,m,n))}
function forces(s,m,n){const a=Chess.make(s,m),r=Chess.legal(a);if(!r.length)return Chess.inCheck(a);return n>1&&r.every(x=>mate(Chess.make(a,x),n-1))}
function line(s,n){const out=[];while(n>0){const m=mate(s,n);if(!m)break;out.push(Chess.san(s,m));s=Chess.make(s,m);const r=Chess.legal(s)[0];if(!r)break;out.push(Chess.san(s,r));s=Chess.make(s,r);n--}return out.join(' ')}
function mini(s,onTap,sel){const g=box('mini');for(let i=0;i<64;i++){const p=s.b[i],b=btn('',()=>onTap(i),'sq'+(((i>>3)+i%8)%2?' d':'')+(i===sel?' sel':'')+(p?' '+Chess.colour(p):''));b.textContent=p?G[p.toLowerCase()]+'\uFE0E':'';b.dataset.sq=Chess.name(i);g.append(b)}return g}
let run=0,clock=null;
function puzzle(n,index,head,done){let s=Chess.load(PUZZLES[n][index]),left=n,sel=null,dead=false;const first=s,id=run;
 const show=()=>screen(head(),el('p','',`White to move · mate in ${left}`),mini(s,tap,sel),btn('← Leave',home));
 function tap(i){if(dead||id!==run)return;const moves=Chess.legal(s).filter(m=>m.from===sel&&m.to===i);
  if(!moves.length){sel=Chess.colour(s.b[i])==='w'?i:null;return show()}
  const m=moves.find(m=>forces(s,m,left));sel=null;if(!m){dead=true;return done(false,'Solution: '+line(first,n))}
  s=Chess.make(s,m);const r=Chess.legal(s);if(!r.length){dead=true;return done(true)}
  s=Chess.make(s,r[R(r.length)]);left--;show()}
 show()}
function solvedOne(n,i){if(once(`p${n}-${i}`,n*15,n*5)){progress('puzzles',1);save()}}
function challenge(n){run++;const todo=PUZZLES[n].map((_,i)=>i).filter(i=>!me.claimed.includes(`p${n}-${i}`)),i=todo.length?todo[0]:R(PUZZLES[n].length);
 puzzle(n,i,()=>el('h2','',`Checkmate in ${n} · #${i+1}`),(ok,why)=>{if(ok)solvedOne(n,i);screen(el('h2','',ok?'✅ Checkmate!':'❌ Not mate in time'),el('p','',ok?'Every defence was covered.':why),btn(ok?'Next':'Try again',()=>challenge(n),'c gold'),btn('← Mini-Games',games))})}
function rush(){const id=++run;let score=0,miss=0,end=Date.now()+180000,used=new Set();clearInterval(clock);
 const head=()=>{const h=el('h2','');h.id='rh';tickText(h);return h},tickText=h=>h.textContent=`⚡ ${Math.max(0,Math.ceil((end-Date.now())/1000))}s · Score ${score} · ${'❌'.repeat(miss)}`;
 const over_=()=>{if(id!==run)return;run++;clearInterval(clock);me.rushStreak=Math.max(me.rushStreak,score);const best=score>me.rush;if(best){reward((score-me.rush)*10,(score-me.rush)*3);me.rush=score}progress('rush',score);save();
  screen(el('h2','','Puzzle Rush over'),el('p','',`Score ${score}${best?' · New best!':` · Best ${me.rush}`}`),btn('Again',rush,'c gold'),btn('← Mini-Games',games))};
 const next=()=>{if(miss>=3)return over_();const n=score<5?1:score<10?2:3;let pool=PUZZLES[n].map((_,i)=>i).filter(i=>!used.has(n+'-'+i));if(!pool.length){used=new Set();pool=PUZZLES[n].map((_,i)=>i)}const i=pool[R(pool.length)];used.add(n+'-'+i);
  puzzle(n,i,head,ok=>{if(ok){score++;solvedOne(n,i)}else miss++;next()})};
 clock=setInterval(()=>{const h=$('rh');if(!h){clearInterval(clock);return}tickText(h);if(Date.now()>=end)over_()},500);next()}
// Hidden Queen: one pawn on a real board secretly moves like a queen.
const CASES=[{name:'Easy',probes:8,guesses:3,cost:10,mult:1,onlyWhite:true},{name:'Medium',probes:6,guesses:2,cost:25,mult:2},{name:'Hard',probes:5,guesses:1,cost:50,mult:3}];
function queenReach(b,from){const out=new Set();for(const dx of[-1,0,1])for(const dy of[-1,0,1]){if(!dx&&!dy)continue;let x=from%8+dx,y=(from>>3)+dy;while(x>=0&&x<8&&y>=0&&y<8){out.add(y*8+x);if(b[y*8+x])break;x+=dx;y+=dy}}return out}
function mystery(rules){for(;;){let s=Chess.load();for(let i=16+R(14);i>0;i--){const all=Chess.legal(s),quiet=all.filter(m=>m.piece.toLowerCase()!=='k'),moves=quiet.length?quiet:all;if(!moves.length)break;s=Chess.make(s,moves[R(moves.length)])}
  const count=p=>s.b.filter(x=>x===p).length;if(count('P')<5||count('p')<5)continue;
  const pawns=s.b.map((p,i)=>i).filter(i=>s.b[i]==='P'||(!rules.onlyWhite&&s.b[i]==='p')),secret=pawns[R(pawns.length)],mine=[...queenReach(s.b,secret)].join();
  // the queen needs room to leave clues, and no other suspect may leave exactly the same ones
  if(queenReach(s.b,secret).size<7||pawns.some(i=>i!==secret&&[...queenReach(s.b,i)].join()===mine))continue;
  return{s,pawns,secret}}}
let mys;
function hidden(level){run++;clearInterval(clock);const rules=CASES[level],{s,pawns,secret}=mys=mystery(rules),reach=queenReach(s.b,secret),probed=new Map(),cleared=new Set();
 let probes=rules.probes,guesses=rules.guesses,hints=0,accuse=false,done=false,msg='Tap a square to ask: can the secret queen reach it?';
 function tap(i){if(done)return;
  if(accuse){if(!pawns.includes(i)){msg=rules.onlyWhite?'Accuse a white pawn.':'Only a pawn can be the suspect.';return show()}if(cleared.has(i))return;
   if(i===secret){done=true;const score=Math.max(10,(probes*10+guesses*20+30)*rules.mult-hints*rules.cost);me.hidden=Math.max(me.hidden,score);reward(Math.min(40,10*rules.mult),5*rules.mult);save();msg=`🎉 Solved! Score ${score}. The dots show where this "pawn" can really go.`}
   else{cleared.add(i);guesses--;msg='That is an ordinary pawn.';if(!guesses){done=true;msg='Case closed. The ringed pawn was the queen.'}}}
  else{if(probed.has(i)||!probes)return;probes--;probed.set(i,reach.has(i));msg=reach.has(i)?`Yes, the secret queen can reach ${Chess.name(i)}.`:`No, it cannot reach ${Chess.name(i)}.`;if(!probes){accuse=true;msg+=' No questions left: name the pawn.'}}
  show()}
 function hint(){if(done||hints>=2)return;hints++;
  if(hints===1)msg=`Hint: the secret queen is on the ${secret%8<4?'queenside (files a–d)':'kingside (files e–h)'}.`;
  else{const others=pawns.filter(i=>i!==secret&&!cleared.has(i)).sort(()=>Math.random()-.5).slice(0,3);others.forEach(i=>cleared.add(i));msg=`Hint: ${others.map(Chess.name).join(', ')} are ordinary pawns.`}show()}
 function show(){const g=box('mini');for(let i=0;i<64;i++){const p=s.b[i],mark=probed.has(i)?(probed.get(i)?' yes':' no'):'';
   const b=btn('',()=>tap(i),'sq'+(((i>>3)+i%8)%2?' d':'')+mark+(cleared.has(i)?' out':'')+(done&&i===secret?' sel':'')+(done&&reach.has(i)?' move':'')+(p?' '+Chess.colour(p):''));
   // the secret pawn is drawn exactly like every other pawn
   b.textContent=p?G[p.toLowerCase()]+'\uFE0E':'';b.dataset.sq=Chess.name(i);g.append(b)}
  screen(el('h2','',`Hidden Queen · ${rules.name}`),el('p','',msg),el('p','',`Questions ${probes} · Accusations ${guesses}`),g,
   btn(accuse?'🎯 Accusing: tap a pawn':'🔍 Asking: tap a square',()=>{if(probes)accuse=!accuse;show()},'c gold'),btn(`💡 Hint (−${rules.cost})`,hint),btn('New case',()=>hidden(level)),btn('← Mini-Games',games))}
 show()}
/* ── screens ── */
const panel=(title,...k)=>{run++;clearInterval(clock);screen(el('h2','',title),...k,back())};
function games(){panel('Mini-Games',box('cards',...CASES.map((c,i)=>card('🕵️','Hidden Queen',`${c.name} · ${c.probes} questions`,()=>hidden(i))),card('⚡','Puzzle Rush',`180s · best ${me.rush}`,rush),...[1,2,3].map(n=>card('♚',`Mate in ${n}`,`${solved(n)}/${PUZZLES[n].length} solved`,()=>challenge(n)))))}
function career(){panel('Career',el('p','',`Level ${level()} · ${me.xp} XP · 🪙 ${coins()}`),...[`Rating ${me.rating} · Online rating ${me.onRating}`,`Wins ${me.w} · Losses ${me.l} · Draws ${me.d}`,`AI wins ${me.aiW} · Online wins ${me.onW} of ${me.onG}`,`Win streak ${me.streak} · Best ${me.bestStreak}`,`Puzzles solved ${solved()} · Rush best ${me.rush} · Hidden Queen best ${me.hidden}`].map(t=>el('p','',t)),btn('Match History',history_))}
function rewards(){const t=today(),d=daily();progress('win',0);
 const shop=(kind,id,label,price,active,apply)=>{const key=kind+id,has=!price||me.owned.includes(key);return btn(`${active?'✓ ':has?'':'🔒 '}${label}${has?'':' · '+price+'🪙'}`,()=>{if(!has){if(coins()<price)return;me.spent+=price;me.owned.push(key)}apply();save();skin();rewards()})};
 panel('Rewards',el('p','',`🪙 ${coins()} · Daily challenge: ${d[0]} (+80 XP, +40🪙) ${me.claimed.includes('d-'+t)?'✅':''}`),
  el('b','','Avatars'),box('',...FACES.map(f=>shop('face',f,f,0,me.face===f,()=>me.face=f)),...['🐺','🦅','👑','🤴'].map(f=>shop('face',f,f,100,me.face===f,()=>me.face=f))),
  el('b','','Boards'),box('',...[['royal',0],['wood',0],['emerald',0],['midnight',120],['rose',150]].map(([n,p])=>shop('board',n,n,p,cfg.theme===n,()=>cfg.theme=n))),
  el('b','','Pieces'),box('',...[['classic',0],['gold',200],['neon',250]].map(([n,p])=>shop('pieces',n,n,p,me.pieces===n,()=>me.pieces=n))))}
function badges(){panel('Achievements & Trophies',...BADGES.map(([id,n])=>el('p',me.claimed.includes('a-'+id)?'':'dim',n+(me.claimed.includes('a-'+id)?' ✅':' 🔒'))))}
const BOARDS=[['Global XP','xp'],['Weekly XP','week'],['Puzzle Rush','rush'],['Online rating','online'],['Friends','friends']];
async function boards(kind='xp'){const tabs=box('',...BOARDS.map(([n,k])=>btn((k===kind?'✓ ':'')+n,()=>boards(k))));
 if(!uid)return panel('Leaderboards',el('p','','Sign in on CrazyTG Games to see leaderboards.'));
 panel('Leaderboards',tabs,el('p','','Loading…'));const id=run;
 try{const data=await api(kind==='week'?'chessWeekly/'+week():'chessBoard')||{};if(id!==run)return;
  let friends=[];try{friends=JSON.parse(localStorage.crazytgFriendsV1||'[]').map(f=>f.friendCode)}catch(e){}
  const key=kind==='week'||kind==='friends'?'xp':kind,rows=Object.entries(data).filter(([k,v])=>(kind!=='friends'||k===uid||friends.includes(v.code))&&(kind!=='online'||v.games>0)&&(kind!=='rush'||v.rush>0)).sort((a,b)=>b[1][key]-a[1][key]).slice(0,50);
  panel('Leaderboards',tabs,...(rows.length?rows.map(([k,v],i)=>el('p',k===uid?'gold':'',`${i+1}. ${v.name} · ${v[key]}`)):[el('p','','No entries yet.')]))}
 catch(e){if(id===run)panel('Leaderboards',tabs,el('p','',e.message))}}
const baseHome=home;
home=function(){run++;clearInterval(clock);baseHome();const cards=$('ov').querySelector('.cards'),old=[...cards.children].find(c=>c.textContent.includes('Puzzles'));
 old.replaceWith(card('🧩','Mini-Games','Queen · Rush · Checkmate',games));cards.append(card('🎖️','Career',`Level ${level()}`,career),card('🎁','Rewards',`🪙 ${coins()} · daily`,rewards),card('🏆','Achievements',`${me.claimed.filter(c=>c[0]==='a').length}/${BADGES.length}`,badges),card('📈','Leaderboards','Real players',()=>boards()))};
skin();home();pull();
