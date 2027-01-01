// Run with: node chess.test.cjs
const assert=require('assert'),box={exports:{}};new Function('module',require('fs').readFileSync(__dirname+'/public/games/chess-engine.js','utf8'))(box);const C=box.exports;
const perft=(s,d)=>d?C.legal(s).reduce((n,m)=>n+perft(C.make(s,m),d-1),0):1;
const check=(label,got,want)=>{assert.strictEqual(got,want,label);console.log('ok',label,got)};
check('start depth 4',perft(C.load(),4),197281);
check('castling/ep/promotion depth 3',perft(C.load('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'),3),97862);
check('pins and en passant depth 4',perft(C.load('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'),4),43238);
check('promotions depth 3',perft(C.load('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8'),3),62379);
const end=f=>C.status(C.load(f)).reason;
check('checkmate',end('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'),'Checkmate');
check('stalemate',end('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'),'Stalemate');
check('material',end('8/8/4k3/8/8/3NK3/8/8 w - - 0 1'),'Insufficient material');
check('fifty moves',end('8/8/4k3/8/8/3RK3/8/8 w - - 100 90'),'Fifty-move rule');
let s=C.load(),keys=[C.key(s)];for(const u of'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'.split(' ')){s=C.make(s,C.legal(s).find(m=>C.name(m.from)+C.name(m.to)===u));keys.push(C.key(s))}
check('repetition',C.status(s,keys).reason,'Threefold repetition');
