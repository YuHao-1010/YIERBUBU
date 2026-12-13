/// <reference types="vite/client" />

import { smoothStep } from './drawUtils';

const clips = Object.values(import.meta.glob<string>('./assets/daydream/*.mp4', {
  eager: true, query: '?url', import: 'default',
}));

export const daydreamDurationMs = 7000;
export const daydreamPlaybackMs = 5800;
export const daydreamCloseMs = 220;
export function daydreamPetLayout(openness: number) {
  return { x: 90 * openness, y: 152 * openness, scale: 1 - 0.3 * openness };
}
let remaining: string[] = [];
let lastClip: string | undefined;

export function nextDaydreamClip(): string | undefined {
  if (!remaining.length) {
    remaining = [...clips];
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    if (remaining.length > 1 && remaining.at(-1) === lastClip) {
      const last = remaining.length - 1;
      [remaining[0], remaining[last]] = [remaining[last], remaining[0]];
    }
  }
  lastClip = remaining.pop();
  return lastClip;
}

export function drawDaydream(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, openness: number): void {
  if (openness <= 0) return;
  ctx.save();
  ctx.globalAlpha *= smoothStep(openness * 2);
  ctx.fillStyle = '#fff4e7';
  for (const [x, y, r] of [[327, 195, 4], [318, 182, 6]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r, -0.25, 0, 2 * Math.PI);
    ctx.fill();
  }
  const scale = 0.18 + 0.82 * openness;
  ctx.translate(306, 170);
  ctx.scale(scale, scale);
  ctx.translate(-306, -170);
  ctx.beginPath();
  ctx.moveTo(179, 110);
  ctx.bezierCurveTo(153, 100, 156, 59, 182, 53);
  ctx.bezierCurveTo(179, 31, 207, 14, 229, 27);
  ctx.bezierCurveTo(243, 1, 285, 0, 305, 21);
  ctx.bezierCurveTo(323, 0, 367, 5, 379, 31);
  ctx.bezierCurveTo(405, 18, 433, 36, 433, 59);
  ctx.bezierCurveTo(457, 67, 457, 101, 437, 110);
  ctx.bezierCurveTo(441, 136, 411, 157, 388, 146);
  ctx.bezierCurveTo(374, 168, 335, 173, 311, 156);
  ctx.bezierCurveTo(290, 175, 249, 171, 231, 151);
  ctx.bezierCurveTo(203, 163, 174, 143, 179, 110);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (video.readyState >= 2) ctx.drawImage(video, 162, 8, 288, 162);
  ctx.restore();
  ctx.strokeStyle = '#fff4e7';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}
