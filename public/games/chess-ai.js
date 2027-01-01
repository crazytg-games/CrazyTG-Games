// Negamax + alpha-beta + quiescence on top of chess-engine.js. Runs as a Web Worker.
if(typeof importScripts==='function')importScripts('chess-engine.js');
(function(root){
const C=root.Chess;
const V={p:100,n:320,b:330,r:500,q:900,k:0},MATE=100000;
const LEVELS={beginner:{depth:1,ms:500,noise:220,quiet:false},easy:{depth:2,ms:800,noise:80,quiet:false},medium:{depth:3,ms:1500,noise:15,quiet:true},hard:{depth:4,ms:3000,noise:0,quiet:true},expert:{depth:10,ms:8000,noise:0,quiet:true,lmr:true}};
function evaluate(st){const b=st.b;let score=0,major=0;const pawns={w:Array(8).fill(0),b:Array(8).fill(0)},bishops={w:0,b:0};
 for(let s=0;s<64;s++){const p=b[s];if(!p)continue;const k=p.toLowerCase(),c=p===k?'b':'w';if(k==='p')pawns[c][s%8]++;else if(k!=='k')major+=V[k]}
 const endgame=major<2600;
 for(let s=0;s<64;s++){const p=b[s];if(!p)continue;const k=p.toLowerCase(),c=p===k?'b':'w',x=s%8,y=c==='w'?7-(s>>3):s>>3,mid=7-Math.abs(2*x-7)/1-Math.abs(2*y-7)/1;
  let v=V[k];
  if(k==='p'){v+=y*y*(endgame?4:1)+(x===3||x===4?y*6:0);const f=pawns[c],foe=pawns[c==='w'?'b':'w'];
   if(f[x]>1)v-=12;if(!f[x-1]&&!f[x+1])v-=14;if(!foe[x]&&!foe[x-1]&&!foe[x+1])v+=y*y*3}
  else if(k==='n')v+=mid*5-(y===0?18:0);
  else if(k==='b'){v+=mid*3-(y===0?18:0);if(++bishops[c]===2)v+=30}
  else if(k==='r'){if(!pawns[c][x])v+=18;if(y===6)v+=20}
  else if(k==='q')v+=mid*2;
  else if(endgame)v+=mid*9;
  else{v-=y*25;if(x<3||x>5)v+=30;const d=c==='w'?-8:8,own=c==='w'?'P':'p';for(const o of[-1,0,1]){const q=s+d+o;if(x+o>=0&&x+o<8&&b[q]===own)v+=14}}
  if('nbrq'.includes(k)){const dirs=k==='n'?[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]:k==='b'?[[1,1],[1,-1],[-1,1],[-1,-1]]:k==='r'?[[1,0],[-1,0],[0,1],[0,-1]]:[];
   for(const[dx,dy]of dirs){let X=x+dx,Y=(s>>3)+dy;while(X>=0&&X<8&&Y>=0&&Y<8){v+=3;if(k==='n'||b[Y*8+X])break;X+=dx;Y+=dy}}}
  score+=c==='w'?v:-v}
 return st.t==='w'?score:-score}
const order=m=>(m.cap?10*V[m.cap.toLowerCase()]-V[m.piece.toLowerCase()]/10+1000:0)+(m.promo?V[m.promo]:0)+(m.castle?50:0);
let nodes=0,deadline=0;const STOP={},table=new Map(),same=(a,b)=>a&&a.from===b.from&&a.to===b.to&&a.promo===b.promo;
function search(st,depth,alpha,beta,ply,level,path){
 if((++nodes&511)===0&&Date.now()>deadline)throw STOP;
 if(st.half>=100&&!C.inCheck(st))return 0;
 const check=C.inCheck(st),quiet=depth<=0&&!check;
 if(quiet){const stand=evaluate(st);if(!level.quiet||ply>12)return stand;if(stand>=beta)return stand;if(stand>alpha)alpha=stand}
 let k,id,hit,first;const a0=alpha;
 if(!quiet&&ply<4){k=C.key(st);if(path.has(k))return 0}
 if(!quiet){id=st.b.map(p=>p||'.').join('')+st.t+st.c+st.ep;hit=table.get(id);
  if(hit){first=hit.move;if(hit.depth>=depth&&Math.abs(hit.v)<MATE-100&&(hit.flag===0||(hit.flag>0&&hit.v>=beta)||(hit.flag<0&&hit.v<=alpha)))return hit.v}
  // null move: if passing still beats beta, this line can be cut
  if(level.quiet&&!check&&depth>=3&&beta<MATE-100&&st.b.some(p=>p&&C.colour(p)===st.t&&'nbrq'.includes(p.toLowerCase()))){
   const v=-search({...st,t:st.t==='w'?'b':'w',ep:-1},depth-3,-beta,-beta+1,ply+1,level,path);if(v>=beta)return beta}}
 if(k)path.add(k);
 let moves=C.pseudo(st),legal=0;if(quiet)moves=moves.filter(m=>m.cap||m.promo);moves.sort((a,b)=>(same(first,b)?1e6:order(b))-(same(first,a)?1e6:order(a)));
 let best=quiet?alpha:-Infinity,bestMove;
 for(const m of moves){const n=C.make(st,m);if(C.inCheck(n,st.t))continue;legal++;
  const d=check&&ply<6?depth:depth-1;let v;
  // Expert looks at late quiet moves more shallowly first, which buys extra depth
  if(level.lmr&&legal>4&&depth>=3&&!check&&!m.cap&&!m.promo){v=-search(n,d-(legal>12?2:1),-alpha-1,-alpha,ply+1,level,path);if(v>alpha)v=-search(n,d,-beta,-alpha,ply+1,level,path)}
  else v=-search(n,d,-beta,-alpha,ply+1,level,path);
  if(v>best){best=v;bestMove=m}if(v>alpha)alpha=v;if(alpha>=beta)break}
 if(k)path.delete(k);
 if(!quiet&&!legal)return check?-MATE+ply:0;
 if(!quiet&&table.size<200000)table.set(id,{depth,v:best,move:bestMove,flag:best<=a0?-1:best>=beta?1:0});
 return best}
// Style bonuses are small (centipawns) so a personality never throws away material for them.
function style(st,m,who){const n=C.make(st,m),k=m.piece.toLowerCase(),to=m.to,x=to%8,y=to>>3,foeKing=n.b.indexOf(st.t==='w'?'k':'K'),centre=x>1&&x<6&&y>1&&y<6;
 if(who==='aggressor')return(C.inCheck(n)?35:0)+(m.cap?20:0)+(k!=='k'?Math.max(0,6-Math.max(Math.abs(x-foeKing%8),Math.abs(y-(foeKing>>3))))*5:0);
 if(who==='defender')return(m.castle?60:0)-(k==='k'&&!m.castle?25:0)+((st.t==='w'?y>=5:y<=2)?20:0)-(k==='p'&&(x<3||x>4)?10:0);
 if(who==='trickster'){const next=C.pseudo({...n,t:st.t}).filter(a=>a.from===to&&a.cap&&'nbrqNBRQ'.includes(a.cap));return(next.length>1?45:next.length*12)+(k==='n'?10:0)+(C.inCheck(n)?15:0)}
 if(who==='strategist')return(centre?22:0)+('nb'.includes(k)&&(m.from>>3)===(st.t==='w'?7:0)?30:0)+(m.castle?35:0)-(k==='q'&&st.full<10?25:0);
 return 0}
function choose(st,opts={}){const who=opts.persona,level={...LEVELS[who==='grandmaster'?'expert':opts.level||'medium']};if(opts.ms)level.ms=opts.ms;
 const path=new Set((opts.keys||[]).slice(0,-1)),rand=opts.random||Math.random;
 let roots=C.legal(st).sort((a,b)=>order(b)-order(a)),result=roots.map(m=>({m,v:0}));if(!roots.length)return null;
 deadline=Date.now()+level.ms;nodes=0;table.clear();let reached=0;
 try{for(let d=1;d<=level.depth;d++){const scored=[];let top=-Infinity;
   for(const m of roots){const floor=level.noise||top===-Infinity?-Infinity:top-90;
    // depth 1 always completes, so there is always a sensible move
    if(d===1)deadline=Infinity;
    const v=-search(C.make(st,m),d-1,-Infinity,-floor,1,level,new Set(path));scored.push({m,v});if(v>top)top=v}
   if(d===1)deadline=Date.now()+level.ms;
   scored.sort((a,b)=>b.v-a.v);result=scored;roots=scored.map(x=>x.m);reached=d;if(Math.abs(top)>MATE-100)break}
 }catch(e){if(e!==STOP)throw e}
 const best=result[0].v;
 if(best>MATE-100)return{move:result[0].m,score:best,depth:reached};
 let pick,high=-Infinity;for(const{m,v}of result){const s=v+(v>best-90?style(st,m,who)+(m.promo==='q'?60:0):0)+rand()*(level.noise||8);if(s>high){high=s;pick={move:m,score:v,depth:reached}}}
 return pick}
const api={choose,evaluate,LEVELS};
if(typeof module!=='undefined')module.exports=api;else{root.ChessAI=api;if(typeof importScripts==='function')root.onmessage=e=>root.postMessage(choose(e.data.state,e.data))}
})(this);
