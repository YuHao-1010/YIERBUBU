import { drawBearScene, type PawMotion, type Workstation } from './bearScene';
import { smoothStep } from './drawUtils';

export const miniYierDurationMs = 8200;
const tableY = 347;

export function miniYierPlayPose(elapsed: number) {
  const arrival = smoothStep(elapsed / 600);
  const departure = smoothStep((elapsed - 7200) / 1000);
  const running = (elapsed > 600 && elapsed < 3000) || (elapsed > 5600 && elapsed < 7200);
  const stride = running ? Math.sin(elapsed / 53) : 0;
  const tap = smoothStep((elapsed - 3000) / 570) * (1 - smoothStep((elapsed - 3690) / 480));
  const hop = Math.sin(Math.PI * Math.max(0, Math.min(1, (elapsed - 3580) / 560)));
  const highFive = smoothStep((elapsed - 4320) / 540) * (1 - smoothStep((elapsed - 5040) / 500));
  const x = 372 + 122 * smoothStep((elapsed - 600) / 1200)
    - 57 * smoothStep((elapsed - 1800) / 1200)
    - 13 * highFive
    - 70 * smoothStep((elapsed - 5600) / 1600);
  return {
    x, stride, tap, hop, highFive,
    y: tableY - 14 * (1 - arrival) - 14 * departure - 4 * Math.abs(stride) - 17 * hop,
    opacity: arrival * (1 - departure),
    facing: elapsed < 1800 ? 'right' : 'left',
  } as const;
}

type PlayPose = ReturnType<typeof miniYierPlayPose>;

export function miniYierPaw(pose: PlayPose): PawMotion {
  return {
    aim: new DOMPoint(pose.x - 13 - 10 * pose.highFive, tableY - 33 + 8 * pose.highFive),
    swing: 0.91 * Math.max(pose.tap, pose.highFive),
    pressDepth: 0,
  };
}

export function drawMiniYier(ctx: CanvasRenderingContext2D, workstation: Workstation, pose: PlayPose): void {
  ctx.save();
  ctx.globalAlpha *= pose.opacity;
  ctx.fillStyle = 'rgba(72, 36, 28, 0.16)';
  ctx.beginPath();
  ctx.ellipse(pose.x, tableY, 20 - 5 * pose.hop, 4, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.stride * 0.11 + pose.hop * 0.16);
  ctx.fillStyle = '#48241c';
  ctx.beginPath();
  ctx.ellipse(-8 + 5 * pose.stride, -2, 5, 3, 0, 0, 2 * Math.PI);
  ctx.ellipse(8 - 5 * pose.stride, -2, 5, 3, 0, 0, 2 * Math.PI);
  ctx.fill();
  if (pose.highFive > 0) {
    ctx.save();
    ctx.globalAlpha *= pose.highFive;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#48241c';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.quadraticCurveTo(-17, -10, -21, -20);
    ctx.stroke();
    ctx.strokeStyle = '#69504a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.scale(0.19, 0.19);
  ctx.translate(-295, -408);
  drawBearScene(ctx, null, null, workstation, '一二', pose.facing,
    { x: 0, y: 0, amount: 0 }, null, undefined, 0, null, true);
  ctx.restore();
}
