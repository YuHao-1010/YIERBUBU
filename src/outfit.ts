export const equipment = ['🎀 蝴蝶结','🌿 绿植工位','⌨ 薄荷键盘','🪑 蓝莓电竞椅','🧣 小围巾'];
export const equipped = new Set<number>(JSON.parse(localStorage.getItem('bear-wearing')||'[]'));
export function toggleItem(i:number){
  if(equipped.has(i))equipped.delete(i);else equipped.add(i);
  localStorage.setItem('bear-wearing',JSON.stringify([...equipped]));
}
