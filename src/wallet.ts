import {equipment,equipped,toggleItem} from './outfit';
const key = 'bear-wallet-v1';
export function wallet() {
  const {coins=0,love=0,day='',owned=[]} = JSON.parse(localStorage.getItem(key) || '{}');
  return {coins:Number(coins),love:Number(love),day:String(day),owned:owned as number[]};
}
const today = () => new Date().toLocaleDateString('sv-SE');
export function change(delta:number, love=0, daily=false) {
  return navigator.locks.request(key,()=>{
    const w = wallet();
    if (w.coins+delta<0 || (daily && w.day===today())) return false;
    if (daily) w.day=today();
    w.coins+=delta;
    w.love+=love;
    localStorage.setItem(key,JSON.stringify(w));
    return true;
  });
}
export type EventKind='tea'|'boba'|'cake'|'yam'|'chat'|'call'|'party'|'leave'|'watch';
export function bearStore(resume:()=>void,feed:(kind:EventKind)=>void) {
  const d=document.createElement('dialog');
  d.className='milk-tea-game pantry';
  d.innerHTML=`<header><strong>熊熊商店</strong><button aria-label="关闭">×</button></header>
  <p></p><nav><button>投喂</button> <button>装扮</button> <button>互动</button></nav><section></section><small></small>`;
  document.body.append(d);
  const list=d.querySelector('section')!;
  let tab=0,busy=false,order:EventKind|undefined;
  const close=d.querySelector('header button') as HTMLButtonElement;
  close.onclick=()=>d.close();
  d.querySelectorAll('nav button').forEach((b,i)=>b.addEventListener('click',()=>{tab=i;refresh()}));
  function refresh(){
    const w=wallet();
    list.replaceChildren();
    d.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
    d.querySelector('p')!.textContent=`金币 ${w.coins}　♥ ${w.love} · Lv.${1+Math.floor(w.love/20)}`;
    d.querySelector('small')!.textContent=['购买即投喂 · 小游戏可赚金币','购买后自动装备，再点可卸下','亲密度达标后可随时播放'][tab];
    function add(label:string,disabled:boolean,run:()=>Promise<void>){
      const b=document.createElement('button');b.textContent=label;b.disabled=disabled;
      b.onclick=async()=>{
        if(busy)return;
        busy=close.disabled=true;
        try {await run();refresh();if(order)d.close()}
        catch{d.querySelector('small')!.textContent='保存失败，请重试'}
        finally{busy=close.disabled=false}
      };
      list.append(b);
    }
    if(tab===0){
      add(w.day===today()?'已签到':'签到 +20',w.day===today(),async()=>{await change(20,0,true)});
      for(const [name,kind,cost,love] of [['🍵 热茶','tea',8,2],['🧋 奶茶','boba',16,5],['🍰 蛋糕','cake',12,4],['🍠 烤薯','yam',6,2]] as const)
        add(name+' '+cost+' ♥+'+love,w.coins<cost,async()=>{if(await change(-cost,love))order=kind});
    }else if(tab===1){
      equipment.forEach((name,i)=>{
        const price=15+5*i,has=w.owned.includes(i);
        add(name+(has?(equipped.has(i)?' ✓':' 穿戴'):' '+price),!has&&w.coins<price,async()=>{
          await navigator.locks.request(key,()=>{
            const current=wallet();
            if(!current.owned.includes(i)){
              if(current.coins<price)return;
              current.coins-=price;current.owned.push(i);
              localStorage.setItem(key,JSON.stringify(current));
            }
            toggleItem(i);
          });
        });
      });
    }else{
      for(const [name,kind,min] of [['偷偷聊天','chat',0],['看手表','watch',0],['视频通话','call',5],['周五狂欢','party',10],['下班啦','leave',20]] as const)
        add(name+(w.love<min?' ♥'+min:''),w.love<min,async()=>{order=kind});
    }
  }
  d.oncancel=e=>{if(busy)e.preventDefault()};
  d.onclose=()=>{resume();if(order)feed(order);order=undefined};
  d.addEventListener('pet-game-start',()=>{tab=0;refresh()});
  window.addEventListener('storage',()=>{if(d.open&&!busy)refresh()});
  return d;
}
