// Run with: node ai.test.cjs
const fs=require('fs'),assert=require('assert'),root={};
const run=f=>new Function(fs.readFileSync(__dirname+'/public/games/'+f,'utf8').replace('})(this);','})(globalThis);'))();
run('chess-engine.js');run('chess-ai.js');const C=globalThis.Chess,AI=globalThis.ChessAI;
const uci=m=>C.name(m.from)+C.name(m.to)+(m.promo||''),best=(f,l,ms)=>uci(AI.choose(C.load(f),{level:l,ms,random:()=>0}).move);
for(const l of['easy','medium','hard','expert']){assert.strictEqual(best('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',l,1500),'d1d8');console.log('ok mate in one',l)}
assert.strictEqual(best('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1','medium'),'d2d5');console.log('ok takes free queen');
assert.strictEqual(best('8/P6k/8/8/8/8/8/6K1 w - - 0 1','hard',1500),'a7a8q');console.log('ok promotes');
let seed=7;const random=()=>(seed=(seed*48271)%2147483647)/2147483647;
function game(white,black,plies){let s=C.load(),keys=[C.key(s)];for(let i=0;i<plies;i++){if(C.status(s,keys).over)break;const side=s.t==='w'?white:black,r=AI.choose(s,{...side,keys,random});
 assert(C.legal(s).some(m=>uci(m)===uci(r.move)),'illegal move');s=C.make(s,r.move);keys.push(C.key(s))}
 const end=C.status(s,keys),mat=s.b.reduce((n,p)=>n+(p?({p:1,n:3,b:3,r:5,q:9,k:0})[p.toLowerCase()]*(p===p.toLowerCase()?-1:1):0),0);return{result:end.over?end.reason+' '+(end.winner||''):'unfinished',whiteMaterial:mat}}
for(const p of['aggressor','defender','trickster','strategist','grandmaster'])console.log(p,'legal',JSON.stringify(game({level:'easy',persona:p,ms:150},{level:'beginner'},16)));
console.log('medium v beginner',JSON.stringify(game({level:'medium',ms:400},{level:'beginner'},70)));
console.log('beginner v hard',JSON.stringify(game({level:'beginner'},{level:'hard',ms:600},70)));
for(const l of['hard','expert']){const r=AI.choose(C.load('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'),{level:l});console.log(l,'search depth reached',r.depth)}
for(const l of['hard','expert'])console.log(l,'opening depth',AI.choose(C.load('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'),{level:l}).depth)
