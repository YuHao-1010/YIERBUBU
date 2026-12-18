export const themes = ['蜂蜜山坡','莓果洞穴','薄荷岩谷','蓝莓地心','落日晶洞'];
export const count = themes.length * 6;
export const goods = [
  ['星星双份', 60, '两人共用，丢弃矿物 ×2'],
  ['蜂蜜牛奶', 110, '下一关收绳快 50%'],
  ['草莓怀表', 90, '下一关多 10 秒'],
  ['水晶镜', 130, '下一关钻石价值翻倍'],
  ['幸运糖', 80, '下一关福袋必得 350'],
] as const;
export function target(n:number) {
  return 650 * (n+1) + 15*n*(n+1);
}
export function mine(n:number) {
  let seed = 1729 + n * 137;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const types = ['small','gold','big','small','gold','big','gem','bag','rock','rock','rock',
    ...(n >= 3 ? ['rock','gem'] : []), ...(n >= 6 ? ['rock','big'] : []),
    ...(n >= 12 ? ['rock'] : []), ...(n >= 18 ? ['gold'] : []), ...(n >= 24 ? ['rock'] : [])];
  const cells = Array.from({length:18},(_,i)=>i);
  return types.map(kind=>{
    const [cell] = cells.splice(Math.floor(random()*cells.length),1);
    const row = Math.floor(cell/6);
    const x = 30 + cell%6*60 + (random()-.5)*16;
    const y = 103 + row*44 + (random()-.5)*6;
    const [radius,points,speed] = kind==='rock' ? [13,12,.022] :
      kind==='gem' ? [8,400,.14] : kind==='bag' ? [11,50+50*Math.floor(random()*7),.085] :
      kind==='big' ? [17,300,.028] : kind==='gold' ? [13,150,.055] : [9,65,.105];
    return {x,y,kind,radius,points,speed};
  });
}
export type Mineral = ReturnType<typeof mine>[number];
