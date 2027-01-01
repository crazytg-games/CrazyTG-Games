// Crazy Chess rules engine. Square 0 = a8, 63 = h1. Uppercase pieces are white.
(function(root){
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const name=s=>'abcdefgh'[s%8]+(8-(s>>3)), index=n=>(8-n[1])*8+n.charCodeAt(0)-97;
const colour=p=>p?(p===p.toUpperCase()?'w':'b'):null, other=c=>c==='w'?'b':'w';
const N=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],D=[[1,1],[1,-1],[-1,1],[-1,-1]],O=[[1,0],[-1,0],[0,1],[0,-1]],A=[...D,...O];
const step=(s,dx,dy)=>{const x=s%8+dx,y=(s>>3)+dy;return x<0||x>7||y<0||y>7?-1:y*8+x};
function load(fen=START){const[p,t,c,e,h='0',f='1']=fen.split(' '),b=[];for(const ch of p.replace(/\//g,''))if(ch>'0'&&ch<'9')for(let i=0;i<+ch;i++)b.push('');else b.push(ch);
 return{b,t,c:c==='-'?'':c,ep:e==='-'?-1:index(e),half:+h,full:+f}}
function attacked(b,s,by){const is=(q,types)=>q>=0&&b[q]&&colour(b[q])===by&&types.includes(b[q].toLowerCase());
 const py=by==='w'?1:-1;if(is(step(s,-1,py),'p')||is(step(s,1,py),'p'))return true;
 if(N.some(([x,y])=>is(step(s,x,y),'n'))||A.some(([x,y])=>is(step(s,x,y),'k')))return true;
 for(const[dirs,types]of[[D,'bq'],[O,'rq']])for(const[x,y]of dirs){let q=step(s,x,y);while(q>=0&&!b[q])q=step(q,x,y);if(is(q,types))return true}
 return false}
const inCheck=(st,c=st.t)=>attacked(st.b,st.b.indexOf(c==='w'?'K':'k'),other(c));
function pseudo(st){const{b,t}=st,out=[],add=(from,to,extra)=>out.push({from,to,piece:b[from],cap:b[to],...extra});
 for(let s=0;s<64;s++){const p=b[s];if(colour(p)!==t)continue;const k=p.toLowerCase();
  if(k==='p'){const d=t==='w'?-1:1,start=t==='w'?6:1,last=t==='w'?0:7;
   const push=(to,extra)=>{if((to>>3)===last)for(const pr of'qrbn')add(s,to,{...extra,promo:pr});else add(s,to,extra)};
   const one=step(s,0,d);if(one>=0&&!b[one]){push(one);const two=step(s,0,2*d);if((s>>3)===start&&!b[two])add(s,two,{double:true})}
   for(const x of[-1,1]){const q=step(s,x,d);if(q<0)continue;if(b[q]&&colour(b[q])!==t)push(q);else if(q===st.ep)add(s,q,{ep:true,cap:t==='w'?'p':'P'})}
  }else{const dirs=k==='n'?N:k==='b'?D:k==='r'?O:A,slide='brq'.includes(k);
   for(const[x,y]of dirs){let q=step(s,x,y);while(q>=0&&colour(b[q])!==t){add(s,q);if(b[q]||!slide)break;q=step(q,x,y)}}
   if(k==='k'){const home=t==='w'?60:4,foe=other(t),rook=t==='w'?'R':'r';
    const can=(flag,empty,safe,r)=>s===home&&st.c.includes(t==='w'?flag.toUpperCase():flag)&&b[r]===rook&&empty.every(i=>!b[i])&&safe.every(i=>!attacked(b,i,foe));
    if(can('k',[home+1,home+2],[home,home+1,home+2],home+3))add(s,home+2,{castle:'k'});
    if(can('q',[home-1,home-2,home-3],[home,home-1,home-2],home-4))add(s,home-2,{castle:'q'})}}}
 return out}
function make(st,m){const b=st.b.slice(),t=st.t;b[m.to]=m.promo?(t==='w'?m.promo.toUpperCase():m.promo):m.piece;b[m.from]='';
 if(m.ep)b[m.to+(t==='w'?8:-8)]='';
 if(m.castle){const[r,to]=m.castle==='k'?[m.from+3,m.from+1]:[m.from-4,m.from-1];b[to]=b[r];b[r]=''}
 let c=st.c;const lose=(s,f)=>{if(m.from===s||m.to===s)c=c.replace(f,'')};lose(63,'K');lose(56,'Q');lose(7,'k');lose(0,'q');
 if(m.piece==='K')c=c.replace(/[KQ]/g,'');if(m.piece==='k')c=c.replace(/[kq]/g,'');
 return{b,t:other(t),c,ep:m.double?(m.from+m.to)/2:-1,half:m.piece.toLowerCase()==='p'||m.cap?0:st.half+1,full:st.full+(t==='b'?1:0)}}
const legal=st=>pseudo(st).filter(m=>!inCheck(make(st,m),st.t));
// En passant only counts for repetition when it can really be played.
const key=st=>st.b.map(p=>p||'.').join('')+st.t+st.c+(st.ep>=0&&legal(st).some(m=>m.ep)?st.ep:'');
function dead(b){const left=b.map((p,s)=>[p.toLowerCase(),s]).filter(([p])=>p&&p!=='k');
 if(!left.length)return true;if(left.length===1)return'bn'.includes(left[0][0]);
 return left.every(([p,s])=>p==='b')&&new Set(left.map(([,s])=>(s%8+(s>>3))%2)).size===1}
function status(st,keys=[]){const check=inCheck(st);if(!legal(st).length)return check?{over:true,winner:other(st.t),reason:'Checkmate'}:{over:true,reason:'Stalemate'};
 if(dead(st.b))return{over:true,reason:'Insufficient material'};
 if(st.half>=100)return{over:true,reason:'Fifty-move rule'};
 const now=key(st);if(keys.filter(k=>k===now).length>=3)return{over:true,reason:'Threefold repetition'};
 return{over:false,check}}
function san(st,m){let s;if(m.castle)s=m.castle==='k'?'O-O':'O-O-O';else{const k=m.piece.toUpperCase(),to=name(m.to),from=name(m.from);
  if(k==='P')s=(m.cap?from[0]+'x':'')+to+(m.promo?'='+m.promo.toUpperCase():'');
  else{const rivals=legal(st).filter(o=>o.piece===m.piece&&o.to===m.to&&o.from!==m.from);let d='';
   if(rivals.length)d=!rivals.some(o=>o.from%8===m.from%8)?from[0]:!rivals.some(o=>(o.from>>3)===(m.from>>3))?from[1]:from;
   s=k+d+(m.cap?'x':'')+to}}
 const next=make(st,m);if(inCheck(next))s+=legal(next).length?'+':'#';return s}
const api={load,legal,pseudo,make,inCheck,status,san,key,name,index,colour};
if(typeof module!=='undefined')module.exports=api;else root.Chess=api;
})(this);
