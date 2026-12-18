import {change} from './wallet';
import {drawBearScene} from './bearScene';
import {mouseHome} from './mouse';

export function bubbles(resume:()=>void){
  const d=document.createElement('dialog');
  d.className='milk-tea-game bubbles';
  d.innerHTML=`<header><strong>泡泡对战</strong><button aria-label="关闭">×</button></header>
    <canvas tabindex="-1" width="720" height="560"></canvas>
    <footer><span>一二 WASD + F　布布 方向键 + /</span><button>开始</button></footer>`;
  document.body.append(d);
  const [close,start]=d.querySelectorAll('button');
  const title=d.querySelector('strong')!;
  const c=d.querySelector('canvas')!.getContext('2d')!;
  c.scale(2,2);
  const walls=new Set<number>(),boxes=new Set<number>(),stars=new Set<number>();
  const bombs=new Map<number,{at:number,owner:number}>(),waves=new Map<number,number>();
  const pos=[0,62],power=[2,2];
  let timer=0,end=0;
  function inside(p:number,step:number){
    return p+step>=0 && p+step<63 && !(step===1 && p%9===8 || step===-1 && p%9===0);
  }
  function paint(){
    for(let p=0;p<63;p++){
      c.save();
      c.translate(p%9*40,Math.floor(p/9)*40);
      c.fillStyle=p%2?'#ffedcf':'#fff5df';c.fillRect(0,0,40,40);
      if(boxes.has(p)||walls.has(p)){
        c.fillStyle=walls.has(p)?'#7b938a':'#d99157';
        c.beginPath();c.roundRect(2,2,36,36,8);c.fill();
        c.strokeStyle=walls.has(p)?'#bbd3bc':'#ffca85';c.lineWidth=3;
        c.beginPath();c.moveTo(9,10);c.lineTo(31,10);
        if(boxes.has(p)){c.lineTo(9,30);c.lineTo(31,30)}
        c.stroke();
      }
      if(stars.has(p)){c.fillStyle='#da7a10';c.font='28px sans-serif';c.fillText('★',6,30)}
      if(bombs.has(p)||waves.has(p)){
        c.fillStyle=waves.has(p)?'#53d4ffd9':'#419ecd';
        c.beginPath();c.arc(20,20,waves.has(p)?20:15,0,Math.PI*2);c.fill();
        c.fillStyle='white';c.beginPath();c.arc(14,14,4,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    pos.forEach((p,i)=>{
      c.save();c.translate(p%9*40+20,Math.floor(p/9)*40+39);
      c.scale(.105,.105);c.translate(-295,-390);
      drawBearScene(c,null,null,{mouse:mouseHome,pressDepths:new Map(),devicesFacePet:true},
        i?'布布':'一二','center',{x:0,y:0,amount:0},null,undefined,0,null,true);
      c.restore();
      if(bombs.has(p)){
        c.fillStyle='#1082ae';c.beginPath();c.arc(p%9*40+32,Math.floor(p/9)*40+29,7,0,7);c.fill();
        c.fillStyle='white';c.font='bold 11px system-ui';c.fillText(String(Math.max(1,Math.ceil((bombs.get(p)!.at-performance.now())/1000))),p%9*40+29,Math.floor(p/9)*40+33);
      }
    });
  }
  function pop(p:number,now:number){
    const b=bombs.get(p);
    if(!b)return;
    bombs.delete(p);waves.set(p,now+400);
    for(const step of [-1,1,-9,9]){
      let q=p;
      for(let j=0;j<power[b.owner] && inside(q,step);j++){
        q+=step;
        if(walls.has(q))break;
        waves.set(q,now+400);
        if(boxes.delete(q)){if(Math.random()<.35)stars.add(q);break}
        if(bombs.has(q)){pop(q,now);break}
      }
    }
  }
  function stop(){clearInterval(timer);timer=0}
  function tick(){
    const now=performance.now();
    waves.forEach((until,p)=>{if(now>=until)waves.delete(p)});
    bombs.forEach((b,p)=>{if(now>=b.at)pop(p,now)});
    const [a,b]=pos.map(p=>waves.has(p));
    title.textContent='泡泡对战 · '+Math.ceil(Math.max(0,end-now)/1000)+' 秒';
    if(a||b||now>=end){
      stop();
      const prize=a===b?0:6;
      if(prize)void change(prize);
      title.textContent=prize?(a?'布布':'一二')+'获胜 · 钱包 +6':'平局';
      start.textContent='再来';start.hidden=false;
    }
    paint();
  }
  function reset(){
    stop();boxes.clear();bombs.clear();waves.clear();stars.clear();
    pos[0]=0;pos[1]=62;power.fill(2);
    for(let p=0;p<63;p++){
      if(p%9%2 && Math.floor(p/9)%2)walls.add(p);
      else if(![0,1,9,53,61,62].includes(p)&&Math.random()<.56)boxes.add(p);
    }
    title.textContent='放泡泡炸箱子 · ★ 加射程';
    start.hidden=false;start.textContent='开始';paint();
  }
  const keys=['KeyA','KeyD','KeyW','KeyS','KeyF','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Slash'];
  d.onkeydown=e=>{
    const idx=keys.indexOf(e.code);
    if(!timer||idx<0)return;
    e.preventDefault();e.stopPropagation();
    const i=idx<5?0:1,p=pos[i],step=[-1,1,-9,9,0][idx%5],q=p+step;
    if(!step){
      if(!e.repeat&&![...bombs.values()].some(b=>b.owner===i))bombs.set(p,{owner:i,at:performance.now()+2000});
    }else if(inside(p,step)&&!walls.has(q)&&!boxes.has(q)&&!bombs.has(q)&&!pos.includes(q)){
      pos[i]=q;
      if(stars.delete(q))power[i]++;
    }
    tick();
  };
  start.onclick=()=>{if(start.textContent==='再来')reset();start.hidden=true;end=performance.now()+60000;timer=window.setInterval(tick,75);c.canvas.focus()};
  close.onclick=()=>d.close();
  d.onclose=()=>{stop();resume()};
  d.addEventListener('pet-game-start',reset);
  return d;
}
