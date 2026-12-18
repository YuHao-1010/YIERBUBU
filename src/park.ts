import {change} from './wallet';
import {drawBearScene} from './bearScene';
import {mouseHome} from './mouse';

const games=['池塘钓鱼','小熊叠叠乐','双人厨房','打工摸鱼','甜点合成'];
const fish=['🐟 青鱼','🐠 蝶鱼','🐡 河豚','🦑 鱿鱼','🦀 螃蟹','🐳 小鲸'];
const treats=['🧋','🍓','🍰','🍩','🎂','💕'];
export function park(resume:()=>void){
  const d=document.createElement('dialog');
  d.className='milk-tea-game park';
  d.innerHTML='<header><strong></strong><button>×</button></header><section></section><canvas tabindex="-1" width="560" height="260"></canvas><footer><small></small><button>返回</button></footer>';
  document.body.append(d);
  const [exit,back]=d.querySelectorAll('button'),menu=d.querySelector('section')!,title=d.querySelector('strong')!,hint=d.querySelector('small')!;
  const canvas=d.querySelector('canvas')!,c=canvas.getContext('2d')!;
  c.scale(2,2);
  const album=()=>new Set<number>(JSON.parse(localStorage.getItem('pond-v1')||'[]'));
  let lastTap=-Infinity;
  let mode=0,frame=0,start=0,score=0,phase=0,x=0,base=0,width=0,round=0,done=true;
  let tower:number[]=[],grid:number[]=[];
  function home(){
    cancelAnimationFrame(frame);done=true;
    menu.hidden=false;canvas.hidden=back.hidden=true;
    title.textContent='摸鱼乐园';hint.textContent='鱼类图鉴 · '+fish.map((f,i)=>album().has(i)?f:'？').join(' ');
  }
  function finish(message:string,coins:number){
    if(done)return;
    done=true;cancelAnimationFrame(frame);
    if(coins)void change(coins);
    title.textContent=message+' · +'+coins+' 金币';
    hint.textContent='点击画面再玩一次';
  }
  function label(s:string,x:number,y:number,size=16){
    c.fillStyle='#573836';c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillText(s,x,y);
  }
  function bear(x:number,y:number,i:number,size=.105){
    c.save();c.translate(x,y);c.scale(size,size);c.translate(-295,-390);
    drawBearScene(c,null,null,{mouse:mouseHome,pressDepths:new Map(),devicesFacePet:true},i%2?'布布':'一二','center',{x:0,y:0,amount:0},null,undefined,0,null,true);
    c.restore();
  }
  function draw(){
    const t=(performance.now()-start)/1000;
    c.fillStyle=['#d1efe9','#ffe3be','#ffdfda','#e6e0ff','#ffedcf'][mode];c.fillRect(0,0,280,130);
    if(mode===0){
      x=140+119*Math.sin(t*(2.1+score*.15));
      c.fillStyle='#fff2cf';c.beginPath();c.arc(235,26,18,0,7);c.fill();
      c.fillStyle='#73bdb8';c.fillRect(0,63,280,67);
      c.fillStyle='#c2efdd';
      for(let i=0;i<15;i++)c.fillRect((29*i+5*t)%280,66+i*17%35,10+i%4,1.5);
      c.fillStyle='#986143';c.fillRect(0,58,91,8);c.fillRect(10,65,6,11);c.fillRect(76,65,6,11);
      bear(41,59,1,.145);
      c.lineCap='round';c.strokeStyle='#633e30';c.lineWidth=3;
      c.stroke(new Path2D('M54 48 Q97 5 134 17'));
      c.strokeStyle='#4d7876';c.lineWidth=1;
      c.beginPath();c.moveTo(134,17);c.lineTo(base,78);c.stroke();
      c.fillStyle='#ff8f6e';c.beginPath();c.arc(base,75+Math.sin(t*5)*2,4,0,7);c.fill();
      label(fish[round].split(' ')[0],x,98,21);
      c.fillStyle='#386e6e';c.fillRect(15,108,250,7);c.fillStyle='#ffca64';c.fillRect(base-21,106,42,11);
      c.fillStyle='#533';c.fillRect(x-2,102,4,19);label('剩 '+(5-score)+' 竿',201,34,13);
    }else if(mode===1){
      x=140+112*Math.sin(t*1.65+tower.length*.38);
      c.fillStyle='#ae694e';c.fillRect(110,122,60,7);
      tower.forEach((u,i)=>bear(u,122-i*14,i,.058));bear(x,122-tower.length*14,tower.length,.058);
      label(tower.length+' 层',32,18,12);
    }else if(mode===2){
      c.fillStyle="#d49a77";c.fillRect(0,86,280,5);
      bear(55,85,0,.15);bear(225,85,1,.15);
      label(phase?'送餐 →':'← 制作',140,32);label(['🍳','🍜','🥞'][round%3],140,77,32);
      label('A / S / D',55,111,13);label('← / ↓ / →',225,111,13);
      label((phase?['←','↓','→']:['A','S','D'])[round],140,109,21);
    }else if(mode===3){
      phase=t%4<2.3?0:t%4<3?1:2;
      c.fillStyle=['#c8efce','#ffe5a6','#ffbcaa'][phase];c.fillRect(0,0,280,33);
      c.fillStyle='#a08081';c.fillRect(0,100,280,5);
      bear(73,101,1,.175);label(phase===2?'👀':'💼',212,78,38);
      label(['安全 · 点一下摸鱼','脚步声！快停手','老板巡查中'][phase],140,24);
      label('🐟 × '+score,144,124,14);
    }else{
      grid.forEach((v,i)=>{
        const u=i%6*46+25,y=115-Math.floor(i/6)*26;
        c.fillStyle='#ffdbad';c.beginPath();c.roundRect(u-21,y-12,42,24,5);c.fill();
        if(v===6){bear(u-7,y+10,0,.055);bear(u+7,y+10,1,.055);label('♥',u,y,9)}
        else if(v>=0)label(treats[v],u,y+7,18);
      });
      label('下一份 '+treats[round]+'  ·  '+score+' 次合成',140,18,13);
    }
    if(mode===2||mode===3){
      title.textContent=games[mode]+' · '+score+' 分 · '+Math.ceil(30-t)+'s';
      if(t>=30){finish('时间到',Math.min(25,score));return}
    }
    if(mode!==4)frame=requestAnimationFrame(draw);
  }
  function next(){round=Math.floor(Math.random()*3);phase=0}
  function play(i:number){
    mode=i;done=false;menu.hidden=true;canvas.hidden=back.hidden=false;
    canvas.focus();
    score=phase=0;base=140;width=28;tower=[];grid=Array(24).fill(-1);
    start=performance.now();next();title.textContent=games[i];
    hint.textContent=['鱼游到橙色区时点击 · 共 5 竿','点击落下，对齐上一层 · 8 层通关','一二按字母制作，布布按方向键送餐','安全时连点，老板看到就扣分','点列投放，横竖相同合并，合出拥抱'][i];
    draw();
  }
  function act(col:number,key=''){
    if(done){if(menu.hidden)play(mode);return}
    if(mode===0){
      if(performance.now()-lastTap<350)return;
      lastTap=performance.now();
      score++;
      if(Math.abs(x-base)<=21){
        const set=album();set.add(round);localStorage.setItem('pond-v1',JSON.stringify([...set]));
        void change(3);title.textContent=fish[round]+' +3 金币';
      }else title.textContent='溜走啦';
      if(score===5){done=true;cancelAnimationFrame(frame);hint.textContent='已收竿 · 点击再玩';return}
      base=50+Math.random()*180;round=Math.floor(Math.random()*6);
    }else if(mode===1){
      if(Math.abs(x-base)>width){finish('没接稳',tower.length);return}
      tower.push(x);base=x;width=14;
      if(tower.length===8){cancelAnimationFrame(frame);draw();finish('满满八层',16)}
    }else if(mode===2){
      if(!key)return;
      if(key===(phase?['ArrowLeft','ArrowDown','ArrowRight']:['KeyA','KeyS','KeyD'])[round]){
        if(phase){score+=2;next()}else phase=1;
      }else score=Math.max(0,score-1);
    }else if(mode===3){
      score=Math.max(0,score+(phase===2?-5:phase===1?-1:1));
    }else{
      let p=col;while(p<24&&grid[p]>=0)p+=6;
      if(p>=24)return;
      grid[p]=round;next();
      while(grid[p]<6){
        const q=[p-6,p+6,p-1,p+1].find(j=>j>=0&&j<24&&(Math.abs(j-p)===6||Math.floor(j/6)===Math.floor(p/6))&&grid[j]===grid[p]);
        if(q===undefined)break;
        grid[p]=-1;
        grid[q]++;
        p=q;
        score++;
        // A sideways merge can leave a fruit suspended in the neighbouring column.
        for(let k=6;k<24;k++){
          let u=k;
          while(u>=6 && grid[u]>=0 && grid[u-6]<0){
            grid[u-6]=grid[u];grid[u]=-1;
            if(p===u)p-=6;
            u-=6;
          }
        }
      }
      if(grid[p]===6||grid.every(v=>v>=0)){
        draw();finish(grid[p]===6?'抱抱成功':'盘子满啦',Math.min(35,score));
      }else draw();
    }
  }
  games.forEach((g,i)=>{const b=document.createElement('button');b.textContent=g;b.onclick=()=>play(i);menu.append(b)});
  canvas.onpointerdown=e=>act(Math.min(5,Math.floor(e.offsetX/canvas.clientWidth*6)));
  d.onkeydown=e=>{
    if(!menu.hidden||e.repeat||!['KeyA','KeyS','KeyD','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(e.code))return;
    e.preventDefault();e.stopPropagation();if(mode===2||e.code==='Space')act(2,e.code);
  };
  exit.onclick=()=>d.close();back.onclick=home;d.onclose=()=>{home();resume()};
  d.addEventListener('pet-game-start',home);return d;
}
