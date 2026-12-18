import type {Character} from './bearScene';

export function drawSnack(c:CanvasRenderingContext2D,kind:'cake'|'yam',t:number,who:Character){
  const ink='#522e27',fur=who==='布布'?'#e4ae91':'#fffdf9';
  c.save();
  c.lineWidth=2.3;c.lineJoin='round';c.lineCap='round';c.strokeStyle=ink;
  function path(d:string,color:string){
    const p=new Path2D(d);c.fillStyle=color;c.fill(p);c.stroke(p);
  }
  function oval(x:number,y:number,w:number,h:number,fill:string){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();c.stroke();
  }
  const bite=Math.min(2,Math.floor(t/1.1));
  const lift=Math.sin(Math.PI*Math.min(1,t/3.3)*3)**2;
  const y=165-28*lift;
  if(t<3.3){
    c.translate(116,y);
    c.save();
    const size=1-bite*.21;
    c.scale(size,size);
    if(kind==='cake'){
      path('M-20 -7 L19 -7 L19 10 Q18 13 14 13 H-17 Q-20 12 -20 8Z','#ffcf80');
      c.fillStyle='#ff8f99';c.fillRect(-19,2,37,4);
      path('M-20 -8 Q-14 -14 14 -13 Q22 -13 20 -5 Q18 0 11 -4 Q5 3 0 -3 Q-6 2 -10 -3 Q-21 1 -20 -8Z','#fffaf1');
      oval(3,-16,6,6,'#f86572');
      path('M2 -20 Q-6 -26 -6 -19 L2 -18 L10 -22 Q7 -26 2 -20','#86b87b');
    }else{
      c.rotate(-.35);
      path('M-25 1 Q-16 -18 12 -11 Q23 -10 25 -3 Q12 17 -10 12 Q-23 11 -25 1Z','#b85868');
      oval(11,-3,11,9,'#ffca64');
      c.fillStyle='#fff1ab';c.fillRect(7,-8,6,3);
    }
    c.restore();
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.translate(23,7+lift*2);c.rotate(.38);
      oval(0,0,14,8,fur);
      c.restore();
    }
  }else{
    const u=(t-3.3)/1.9;
    oval(125+Math.sin(u*13)*9,168,12,8,fur);
    c.globalAlpha=Math.max(0,Math.sin(Math.PI*u));
    c.translate(183+Math.sin(u*5)*4,110-u*36);
    path('M0 9 C-26 -9 -7 -18 0 -8 C8 -18 24 -7 0 9Z','#ff8799');
  }
  c.restore();
}
export function drawRibbon(c:CanvasRenderingContext2D){
  c.save();c.translate(170,54);c.rotate(.29);c.strokeStyle='#673637';c.lineWidth=2.4;
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const p=new Path2D('M0 0 Q19 -20 20 -8 Q25 1 20 11 Q14 16 0 3Z');
    c.fillStyle='#ff95a8';c.fill(p);c.stroke(p);
    c.stroke(new Path2D('M4 1 L11 0'));c.restore();
  }
  c.beginPath();c.arc(0,1,6,0,Math.PI*2);c.fillStyle='#ffc3c6';c.fill();c.stroke();c.restore();
}
