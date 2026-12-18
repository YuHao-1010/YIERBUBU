import { drawBearScene } from './bearScene';
import { mouseHome } from './mouse';
import { tauri } from './desktopApi';
import { change } from './wallet';
import './miningGame.css';

import { mine, target, count, themes, goods, type Mineral } from './miningRules';
const hookY = 63;
const width = 360;
const height = 215;
interface Hook {
  x: number;
  angle: number;
  length: number;
  phase: 'aim' | 'out' | 'back';
  cargo?: Mineral;

  puffUntil: number;
}

function mountMiningGame(): void {
  const dialog = document.createElement('main');
  dialog.className = 'mining-game';
  dialog.innerHTML = `
    <div class="milk-tea-score"><strong data-level></strong><span data-score></span><span data-time></span></div>
    <canvas width="360" height="215" aria-label="两条钩索在矿井上方摆动"></canvas>
    <div class="mining-controls">
      <button type="button" data-hook="0">一二 S 放钩</button><button type="button" data-dust="0">W 星星 ×2</button>
      <button type="button" data-hook="1">布布 ↓ 放钩</button><button type="button" data-dust="1">↑ 星星 ×2</button>
    </div>
    <footer><button data-versus>双人对战</button><span data-result role="status">60 秒合力攒金币 · 余额带入下一关</span><button type="button" data-replay>开始</button></footer>`;
  document.body.append(dialog);
  const versus=dialog.querySelector<HTMLButtonElement>('[data-versus]')!;
  let duel=false;
  const totals=[0,0];
  let helper=-1,owner=-1,stunned=-1;
  let thief:Mineral|undefined;
  let freezeUntil=0;
  let flickAt=0;
  const blasts:{x:number;y:number;end:number}[]=[];
  const canvas = dialog.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const scoreLabel = dialog.querySelector<HTMLElement>('[data-score]')!;
  const levelLabel = dialog.querySelector<HTMLElement>('[data-level]')!;
  const timeLabel = dialog.querySelector<HTMLElement>('[data-time]')!;
  const result = dialog.querySelector<HTMLElement>('[data-result]')!;
  const replay = dialog.querySelector<HTMLButtonElement>('[data-replay]')!;
  const launchers = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-hook]'));
  const dustButtons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-dust]'));
  const dustKeys = ['W', '↑'];
  const surface = document.createElement('canvas');
  const background = surface.getContext('2d')!;
  function drawBackground(): void {
    surface.width = canvas.width;
    surface.height = canvas.height;
    background.setTransform(surface.width / width, 0, 0, surface.height / height, 0, 0);
    const earth = background.createLinearGradient(0, 62, 0, height);
    const zone = Math.floor(level/6);
    earth.addColorStop(0, ['#a96553','#a75a74','#427d77','#586393','#bc6753'][zone]);
    earth.addColorStop(1, ['#59363e','#502e52','#213f47','#302c55','#652d48'][zone]);
    background.fillStyle = '#f4d5ac';
    background.fillRect(0, 0, width, height);
    background.fillStyle = earth;
    background.fillRect(0, 62, width, height - 62);
    background.fillStyle = '#75473d';
    background.fillRect(0, 60, width, 5);
    background.fillStyle = '#ffcda2';
    for (let i = 0; i < 45; i++) {
      background.globalAlpha = 0.12 + (i % 3) * 0.04;
      background.fillRect((i * 53 + 7) % width, 70 + (i * 37) % 140, 2 + i % 5, 2);
    }
    background.globalAlpha = 1;
  }

  const receipts: { x:number; at:number; amount:number }[] = [];
  const workstation = { mouse: mouseHome, pressDepths: new Map(), devicesFacePet: true };
  function drawMiners(now:number) {
    while (receipts.length && now - receipts[0].at >= 1550) receipts.shift();
    hooks.forEach((hook,i)=>{
      const x = hook.x;
      const side = i ? -1 : 1;
      const recent = receipts.filter(r=>r.x===x).reverse();
      const age = recent.length ? now-recent[0].at : Infinity;
      // Keep the original silhouette rigid. Ease in and out at both ends of a haul.
      const cheer = age < 560 ? Math.sin(Math.PI*age/560)**2 : 0;
      const reach = Math.min(1,Math.max(0,(hook.length-13)/42));
      const effort = hook.cargo ? reach*(.5+.5*Math.sin(now/145+i)) : 0;
      const breath = Math.sin(now/720+i*2);
      const look = Math.sin(hook.angle);
      ctx.save();
      ctx.translate(x+look*reach*.8,60+.45*breath+reach*.7-effort*1.3-cheer*2.6);
      ctx.scale(.17,.17);
      ctx.translate(-295,-390);
      drawBearScene(ctx,null,null,workstation,i?'布布':'一二','center',
        {x:0,y:0,amount:0},null,undefined,0,null,true,
        {x:look*4,y:3-cheer*4});
      ctx.restore();
      if(stunned===i){
        const u=Math.min(1,(now-flickAt)/600);
        ctx.save();ctx.font='12px "Segoe UI Emoji"';ctx.fillText('👆',x-7,14-12*Math.abs(Math.cos(u*Math.PI)));ctx.restore();
        ctx.save();ctx.font='14px "Segoe UI Emoji"';ctx.fillText('💫',x+17,19);ctx.restore();
      }
      recent.forEach(({amount,at},j)=>{
        const t = (now-at)/1550;
        ctx.save();
        ctx.translate(x-side*57,43-23*t-j*9);
        ctx.globalAlpha = Math.min(1,(1-t)*4);
        ctx.fillStyle = '#fff7de';
        ctx.strokeStyle = '#804324';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-24,-9,48,18,9);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffbd36';
        ctx.beginPath(); ctx.arc(-15,0,5,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#743315';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('+'+amount,6,4);
        ctx.restore();
      });
    });
  }

  let frame = 0;
  let level = 0;
  let score = 0;
  let income = 0;
  let charges = 2;
  let roundMs = 60000;
  const bought = new Set<number>();
  const shop = document.createElement('dialog');
  shop.className = 'mine-shop';
  dialog.append(shop);
  shop.oncancel = e => e.preventDefault();
  function updateWallet() {
    scoreLabel.textContent = duel ? `一二 ${totals[0]} · 布布 ${totals[1]}` : `金币 ${score} / 目标 ${target(level)}`;
    dustButtons.forEach((b,i)=>{
      b.textContent = `${dustKeys[i]} 星星 ×${charges}`;
      b.disabled = !charges || !frame;
    });
  }
  function openShop() {
    bought.clear();
    const next = target(level+1);
    shop.innerHTML = '<h2>通关啦 · 熊熊补给站</h2><p></p><section></section><button>出发去下一关 →</button>';
    const list = shop.querySelector('section')!;
    const refresh = () => {
      updateWallet();
      shop.querySelector('p')!.textContent = `余额 ${score} · 下关目标 ${next} · 还差 ${Math.max(0,next-score)}`;
      list.querySelectorAll('button').forEach((b,i)=>{
        b.disabled = bought.has(i) || score < goods[i][1];
        b.querySelector('strong')!.textContent = bought.has(i) ? '已购买' : goods[i][1]+' 金币';
      });
    };
    goods.forEach(([name,price,info],i)=>{
      const b = document.createElement('button');
      b.innerHTML = `<span>${name}<small>${info}</small></span><strong></strong>`;
      b.onclick = ()=>{
        if (score < price || bought.has(i)) return;
        score -= price;
        bought.add(i);
        if (!i) charges += 2;
        refresh();
      };
      list.append(b);
    });
    shop.querySelector<HTMLButtonElement>(':scope > button')!.onclick = ()=>{
      shop.close();
      level++;
      start();
    };
    refresh();
    shop.showModal();
  }
  let startAt = 0;
  let previous = 0;
  let hooks: Hook[] = [];
  let minerals: Mineral[] = [];

  function point(hook: Hook) {
    return { x: hook.x + Math.sin(hook.angle) * hook.length, y: hookY + Math.cos(hook.angle) * hook.length };
  }

  function drawMineral(x: number, y: number, mineral: Mineral): void {
    const icon:Record<string,string>={chest:'🎁',tnt:'🧨',mole:'🐹',king:'👑'};
    if(icon[mineral.kind]){
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(mineral.radius*1.85)+'px "Segoe UI Emoji"';
      ctx.fillText(icon[mineral.kind],x,y);ctx.restore();return;
    }
    const r = mineral.radius;
    if (mineral.kind === 'gem' || mineral.kind === 'bag') {
      ctx.save();
      ctx.translate(x,y);
      const gem = mineral.kind === 'gem';
      ctx.fillStyle = gem ? '#65edf6' : '#fa93a7';
      ctx.strokeStyle = gem ? '#235475' : '#843852';
      ctx.lineWidth = 1.6;
      const shape = new Path2D(gem ? 'M-9 -2 L-5 -7 H5 L9 -2 L0 8 Z' :
        'M-4 -6 L-7 -12 L0 -10 L6 -12 L4 -6 C16 5 10 10 0 10 C-10 10 -16 5 -4 -6Z');
      ctx.fill(shape); ctx.stroke(shape);
      ctx.fillStyle = ctx.strokeStyle = '#fffde8';
      ctx.lineWidth = 1;
      if (gem) ctx.stroke(new Path2D('M-9 -2 H9 M-5 -7 L0 8 L5 -7'));
      else { ctx.font = 'bold 12px sans-serif'; ctx.fillText('?',-3.5,6); }
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.3);
    ctx.lineTo(x - r * 0.72, y - r * 0.58);
    ctx.lineTo(x + r * 0.13, y - r * 0.82);
    ctx.lineTo(x + r * 0.83, y - r * 0.39);
    ctx.lineTo(x + r, y + r * 0.48);
    ctx.lineTo(x - r * 0.35, y + r * 0.75);
    ctx.closePath();
    ctx.fillStyle = mineral.kind !== 'rock' ? '#f2b840' : '#938186';
    ctx.strokeStyle = mineral.kind !== 'rock' ? '#935528' : '#635463';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.52, y - r * 0.38);
    ctx.lineTo(x + r * 0.13, y - r * 0.55);
    ctx.strokeStyle = mineral.kind !== 'rock' ? '#ffe7a1' : '#b9a6ac';
    ctx.stroke();
  }

  function render(now = performance.now()): void {
    ctx.drawImage(surface, 0, 0, width, height);
    drawMiners(now);
    for (const mineral of minerals) drawMineral(mineral.x, mineral.y, mineral);
    for(const b of blasts){
      if(b.end>now){
        ctx.save();ctx.globalAlpha=(b.end-now)/450;ctx.fillStyle='#ffb33b';ctx.beginPath();
        ctx.arc(b.x,b.y,75*(1-ctx.globalAlpha),0,Math.PI*2);ctx.fill();ctx.restore();
      }
    }
    for (const hook of hooks) {
      const { x, y } = point(hook);
      ctx.beginPath();
      ctx.moveTo(hook.x, hookY);
      ctx.lineTo(x, y);
      ctx.strokeStyle = '#fff0c8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-hook.angle);
      if (hook.cargo) drawMineral(0, 8, hook.cargo);
      ctx.lineCap = 'round';
      const spread = hook.cargo ? hook.cargo.radius * 0.7 : hook.phase === 'out' ? 8 : 5.5;
      const claws = new Path2D();
      for (const side of [-1, 1]) {
        claws.moveTo(side * 2, 0);
        claws.bezierCurveTo(side * spread, 3, side * (spread + 3), 11, side * (spread - 2), 13);
        claws.quadraticCurveTo(side * (spread - 4), 14, side * (spread - 5), 11);
      }
      ctx.strokeStyle = '#543937';
      ctx.lineWidth = 5;
      ctx.stroke(claws);
      ctx.strokeStyle = hook.x < 180 ? '#ffb9c8' : '#ffcf83';
      ctx.lineWidth = 2;
      ctx.stroke(claws);
      ctx.fillStyle = '#d79d50';
      ctx.strokeStyle = '#543937';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0,0,4,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (now < hook.puffUntil) {
        const progress = 1 - (hook.puffUntil - now) / 340;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.fillStyle = '#fff0af';
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          const reach = 6 + progress * 19;
          ctx.beginPath();
          ctx.arc(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function tick(now: number): void {
    const goal = target(level);
    if(now<freezeUntil) startAt+=now-previous;
    const elapsed = now - startAt;
    const step = Math.min(35, now - previous);
    previous = now;
    const seconds = Math.max(0, Math.ceil((roundMs - elapsed) / 1000));
    timeLabel.textContent = `${seconds} 秒`;
    if(seconds && thief && minerals.includes(thief)){
      const gem=minerals.find(m=>m.kind==='gem');
      if(gem){
        const dist=Math.hypot(gem.x-thief.x,gem.y-thief.y);
        if(dist<9){
          thief.points+=gem.points;minerals.splice(minerals.indexOf(gem),1);
          result.textContent='地鼠偷走钻石，抓住它追回金币！';
        }else{
          thief.x+=(gem.x-thief.x)*step*.004/dist;
          thief.y+=(gem.y-thief.y)*step*.004/dist;
        }
      }else thief.x=180+145*Math.sin(elapsed/4100);
    }
    if (seconds) hooks.forEach((hook, i) => {
      if(i===helper)return;
      if (hook.phase === 'aim') {
        hook.angle = Math.sin(elapsed / (780-level*7) + i * 2.1) * 1.24;
      } else if (hook.phase === 'out') {
        hook.length += step * 0.22;
        const { x, y } = point(hook);
        const hit = minerals.findIndex(m => Math.hypot(x - m.x, y - m.y) < m.radius + 4);
        if (hit >= 0) {
          [hook.cargo] = minerals.splice(hit, 1);
          if(hook.cargo?.kind==='tnt'){
            const queue=[hook.cargo];
            while(queue.length){
              const bomb=queue.pop()!;
              blasts.push({x:bomb.x,y:bomb.y,end:now+450});
              minerals=minerals.filter(m=>{
                if(Math.hypot(m.x-bomb.x,m.y-bomb.y)>75)return true;
                if(m.kind==='tnt')queue.push(m);
                return !['rock','tnt'].includes(m.kind);
              });
            }
            hook.cargo=undefined;
            result.textContent='爆破清除了附近岩石';
          }else if(hook.cargo?.kind==='king'&&!duel)result.textContent='另一位按出钩键，帮忙拉皇冠！';
          hook.phase = 'back';
        } else if (y >= height - 8 || x <= 4 || x >= width - 4) hook.phase = 'back';
      } else {
        hook.length -= step * (owner===i?5:1) * (hook.cargo?.speed ?? .24) * (bought.has(1) ? 1.5 : 1);
        if (hook.length <= 13) {
          if(owner===i){hooks[helper].length=13;hooks[helper].phase='aim';owner=helper=-1}
          if (hook.cargo) {
            const {kind,points} = hook.cargo;
            let earned = kind === 'bag' && bought.has(4) ? 350 :
              kind === 'gem' && bought.has(3) ? points*2 : points;
            if(kind==='chest'){
              const prize=Math.floor(Math.random()*4);
              earned=prize===0?300:0;
              if(prize===1)charges+=2;
              if(prize===2)freezeUntil=now+5000;
              result.textContent=['宝箱 +300','星星 +2','时间暂停 5 秒','一只臭袜子 🧦'][prize];
            }
            totals[i]+=earned;
            score += earned;
            income += earned;
            receipts.push({x:hook.x,at:now,amount:earned});
            if(kind!=='chest' && duel)result.textContent=`${i?'布布':'一二'} +${earned}`;
            if(kind!=='chest' && !duel)result.textContent = `${i ? '布布':'一二'} +${earned} 金币 · ${score >= goal ? '已达标，继续攒钱！' : '还差 '+(goal-score)}`;
            updateWallet();
          }
          hook.cargo = undefined;
          hook.length = 13;
          hook.phase = 'aim';
        }
      }
    });
    if(helper>=0){
      const dest=point(hooks[owner]),h=hooks[helper];
      h.angle=Math.atan2(dest.x-h.x,dest.y-hookY);
      h.length=Math.hypot(dest.x-h.x,dest.y-hookY);
    }
    render(now);
    if (seconds && (minerals.length || hooks.some(h=>h.cargo))) {
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    launchers.forEach(button => { button.disabled = true; });
    dustButtons.forEach(button => { button.disabled = true; });
    const passed = !duel && score >= goal;
    const hasNext = level+1 < count;
    result.textContent = passed ? (hasNext ? '过关！余额可用于补给' : '全部矿区通关！') : `挑战结束 · 还差 ${goal-score} 金币`;
    if(duel){
      stunned=totals[0]===totals[1]?-1:totals[0]>totals[1]?1:0;
      result.textContent=stunned<0?'平局':stunned?'一二获胜！':'布布获胜！';
      flickAt=now;
      const flick=(time:number)=>{
        if(frame||stunned<0)return;
        render(time);
        if(time-flickAt<650)requestAnimationFrame(flick);
      };
      requestAnimationFrame(flick);
    }
    const reward = Math.floor(income/50);
    if (reward) void change(reward);
    result.textContent += ` · 钱包 +${reward}`;
    replay.textContent = passed && hasNext ? '补给站' : '从头再玩';
    if(!passed || !hasNext){
      versus.hidden=false;versus.textContent=duel?'合作闯关':'双人对战';
    }
    replay.onclick = passed && hasNext ? openShop : ()=>{
      level = score = 0;
      bought.clear();
      charges = 2;
      start();
    };
    // Let both players see the last haul before entering the shop.
    replay.hidden = false;
    replay.focus();
  }

  function fire(index: number): void {
    if(!duel && frame && helper<0 && hooks[index].phase==='aim' && hooks[1-index].cargo?.kind==='king'){
      helper=index;owner=1-index;result.textContent='合力回收 ×5';return;
    }
    if(index===helper)return;
    if (frame && hooks[index]?.phase === 'aim') hooks[index].phase = 'out';
  }

  function useDust(index: number): void {
    const hook = hooks[index];
    if (!frame || !hook?.cargo || charges === 0) return;
    if(index===owner){hooks[helper].length=13;owner=helper=-1}
    hook.cargo = undefined;
    hook.puffUntil = performance.now() + 340;
    charges--;
    updateWallet();
  }

  function resetMine(): void {
    income = 0;
    receipts.length = 0;
    drawBackground();
    levelLabel.textContent = `${themes[Math.floor(level/6)]} · ${level+1}/${count}`;
    roundMs = bought.has(2) ? 70000 : 60000;
    timeLabel.textContent = roundMs/1000 + ' 秒';
    helper=owner=stunned=-1;freezeUntil=0;totals.fill(0);blasts.length=0;
    minerals=mine(level);thief=undefined;
    if(!duel&&(level+1)%5===0){
      levelLabel.textContent='钻石洞 · '+(level+1);
      roundMs=25000+(bought.has(2)?10000:0);
      for(const m of minerals)if(m.kind!=='rock')Object.assign(m,{kind:'gem',points:400,radius:9,speed:.14});
    }else{
      if(duel)levelLabel.textContent='双人对战';
      const rocks=minerals.filter(m=>m.kind==='rock');
      Object.assign(rocks[0],{kind:'tnt'});
      Object.assign(rocks[1],{kind:'chest',speed:.08});
      if(level>=2||duel){
        thief=rocks[2];Object.assign(thief,{kind:'mole',points:80,speed:.09});
      }
      if(level>=4&&rocks[3])Object.assign(rocks[3],{kind:'tnt'});
      if(!duel)Object.assign(minerals.find(m=>m.kind==='big')!,{kind:'king',points:550,speed:.011});
    }
    timeLabel.textContent=roundMs/1000+' 秒';
    updateWallet();
    hooks = [93, 267].map(x => ({ x, angle: 0, length: 13, phase: 'aim', puffUntil: 0 }));

    render();
  }

  function start(): void {
    cancelAnimationFrame(frame);
    resetMine();
    versus.hidden=true;
    result.textContent=duel?'各自计分，时间到比高低':(level+1)%5===0?'限时钻石洞！':'皇冠 550 · 队友出钩可助拉 · 礼盒随机奖励';
    replay.hidden = true;
    launchers.forEach(button => { button.disabled = false; });
    dustButtons.forEach(button => { button.disabled = !charges; });
    startAt = previous = performance.now();
    render();
    launchers[0].focus();
    frame = requestAnimationFrame(tick);
  }

  launchers.forEach((button, i) => { button.onclick = () => fire(i); });
  dustButtons.forEach((button, i) => { button.onclick = () => useDust(i); });
  document.addEventListener('keydown', event => {
    if (shop.open) return;
    if (event.key === 'Escape') {
      if (tauri) void tauri.window.getCurrentWindow().close();
      else window.close();
      return;
    }
    const action = { KeyS: () => fire(0), KeyW: () => useDust(0),
      ArrowDown: () => fire(1), ArrowUp: () => useDust(1) }[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  });
  const observer = new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.max(1, Math.min(box.width / width, box.height / height) * window.devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    drawBackground();
    render();
  });
  observer.observe(canvas);
  resetMine();
  launchers.forEach(button => { button.disabled = true; });
  dustButtons.forEach(button => { button.disabled = true; });
  versus.onclick=()=>{
    duel=!duel;level=score=0;charges=2;bought.clear();start();
  };
  replay.onclick = start;
  replay.focus();
}

mountMiningGame();
