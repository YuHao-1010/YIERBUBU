import { change } from './wallet';
import './milkTeaGame.css';
import { drawBearScene } from './bearScene';
import { mouseHome } from './mouse';

const roundMs = 15_000;
const dropMs = 1550;
const caughtMs = 280;

export function createMilkTeaGame(onClose: () => void): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = 'milk-tea-game';
  dialog.setAttribute('aria-labelledby', 'milk-tea-title');
  dialog.innerHTML = `
    <header><strong id="milk-tea-title">接一二</strong><button type="button" data-close aria-label="退出小游戏">×</button></header>
    <div class="milk-tea-score"><span data-score>得分 0</span><span data-time>15 秒</span></div>
    <div class="milk-tea-field" tabindex="0" aria-label="用鼠标或方向键移动布布，接住一二">
      <canvas class="milk-tea-cup" width="84" height="88" aria-hidden="true"></canvas>
      <div class="milk-tea-tray" aria-hidden="true">
        <canvas width="84" height="88"></canvas>
        <span class="milk-tea-plate"></span>
      </div>
    </div>
    <footer><span data-hint>鼠标 / ← → 移动</span><button type="button" data-replay hidden>再玩一次</button></footer>`;
  document.body.append(dialog);
  const field = dialog.querySelector<HTMLElement>('.milk-tea-field')!;
  const cup = dialog.querySelector<HTMLCanvasElement>('.milk-tea-cup')!;
  const sprite = cup.getContext('2d');
  if (sprite) {
    sprite.translate(42, 84);
    sprite.scale(0.23, 0.23);
    sprite.translate(-295, -390);
    drawBearScene(sprite, null, null, { mouse: mouseHome, pressDepths: new Map(), devicesFacePet: true },
      '一二', 'center', { x: 0, y: 0, amount: 0 }, null, undefined, 0, null, true);
  }
  const tray = dialog.querySelector<HTMLElement>('.milk-tea-tray')!;
  const plate = tray.querySelector<HTMLElement>('.milk-tea-plate')!;
  const catcher = tray.querySelector('canvas')!.getContext('2d');
  if (catcher) {
    catcher.translate(42, 84);
    catcher.scale(0.23, 0.23);
    catcher.translate(-295, -390);
    const leftPaw = { aim: new DOMPoint(212, 334), swing: 0.8, pressDepth: 0 };
    const rightPaw = { aim: new DOMPoint(383, 334), swing: 0.8, pressDepth: 0 };
    drawBearScene(catcher, leftPaw, rightPaw, { mouse: mouseHome, pressDepths: new Map(), devicesFacePet: true },
      '布布', 'center', { x: 0, y: 0, amount: 0 }, null, undefined, 0, null, true, { x: 0, y: -6 });
  }
  const scoreText = dialog.querySelector<HTMLElement>('[data-score]')!;
  const timeText = dialog.querySelector<HTMLElement>('[data-time]')!;
  const hint = dialog.querySelector<HTMLElement>('[data-hint]')!;
  const replay = dialog.querySelector<HTMLButtonElement>('[data-replay]')!;
  let frame = 0;
  let score = 0;
  let seconds = 15;
  let trayX = 50;
  let cupX = 50;
  let roundStart = 0;
  let dropStart = 0;
  let caughtUntil = 0;

  function move(x: number): void {
    const margin = field.clientWidth ? 50 * tray.offsetWidth / field.clientWidth : 17;
    trayX = Math.min(100 - margin, Math.max(margin, x));
    tray.style.left = `${trayX}%`;
  }

  function drop(now: number): void {
    cupX = 16 + Math.random() * 68;
    cup.style.left = `${cupX}%`;
    dropStart = now;
  }

  function draw(now: number): void {
    const remaining = Math.max(0, Math.ceil((roundMs - (now - roundStart)) / 1000));
    if (remaining !== seconds) {
      seconds = remaining;
      timeText.textContent = `${seconds} 秒`;
    }
    if (!remaining) {
      frame = 0;
      cup.hidden = true;
      if(score) void change(score*2);
      hint.textContent = `钱包 +${score*2} 金币`;
      replay.hidden = false;
      replay.focus();
      return;
    }
    const plateY = tray.offsetTop + plate.offsetTop + plate.offsetHeight * 0.35;
    if (caughtUntil && now >= caughtUntil) {
      caughtUntil = 0;
      drop(now);
    }
    if (!caughtUntil && now - dropStart >= dropMs) {
      const distance = Math.abs(trayX - cupX) * field.clientWidth / 100;
      if (distance <= (plate.offsetWidth - cup.offsetWidth * 0.45) / 2) {
        scoreText.textContent = `得分 ${++score}`;
        caughtUntil = now + caughtMs;
      } else drop(now);
    }
    if (caughtUntil) {
      cup.style.left = `${trayX}%`;
      cup.style.top = `${plateY}px`;
    } else {
      const progress = Math.min(1, (now - dropStart) / dropMs);
      cup.style.top = `${8 + (plateY - 8) * progress}px`;
    }
    frame = requestAnimationFrame(draw);
  }

  function start(): void {
    cancelAnimationFrame(frame);
    score = 0;
    caughtUntil = 0;
    seconds = 15;
    scoreText.textContent = '得分 0';
    timeText.textContent = '15 秒';
    hint.textContent = '鼠标 / ← → 移动';
    replay.hidden = true;
    cup.hidden = false;
    move(50);
    roundStart = performance.now();
    drop(roundStart);
    field.focus();
    frame = requestAnimationFrame(draw);
  }

  field.addEventListener('pointermove', event => {
    const box = field.getBoundingClientRect();
    if (box.width > 0) move((event.clientX - box.left) / box.width * 100);
  });
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(trayX + (event.key === 'ArrowLeft' ? -7 : 7));
    }
  });
  dialog.addEventListener('keyup', event => event.stopPropagation());
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close();
  replay.onclick = start;
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    onClose();
  });
  // The dialog is opened only by the native menu, after it has gained focus.
  dialog.addEventListener('pet-game-start', start);
  return dialog;
}
