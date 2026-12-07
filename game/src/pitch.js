// pitch.js — drawing the ground the match is played on: striped grass,
// every line a real pitch has (halfway, centre circle, boxes, spots, corner
// arcs), and the two goals with their nets.

import { CENTER, GOAL_DEPTH, GOAL_H, PITCH, PITCH_H, PITCH_W } from './config.js';

const LINE = 'rgba(255,255,255,0.92)';

export function drawPitch(ctx) {
  drawGrass(ctx);
  drawMarkings(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
}

function drawGrass(ctx) {
  // Mowing stripes along the length of the pitch.
  const stripes = 12;
  const w = PITCH_W / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3e9e4f' : '#359547';
    ctx.fillRect(PITCH.left + i * w, PITCH.top, w + 1, PITCH_H);
  }
  // The surround: a darker apron between the lines and the stands.
  ctx.strokeStyle = '#2b7a3a';
  ctx.lineWidth = 10;
  ctx.strokeRect(PITCH.left - 5, PITCH.top - 5, PITCH_W + 10, PITCH_H + 10);
}

function line(x0, y0, x1, y1, ctx) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawMarkings(ctx) {
  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = 3;

  // Boundary and halfway line.
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH_W, PITCH_H);
  line(CENTER.x, PITCH.top, CENTER.x, PITCH.bottom, ctx);

  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4.5, 0, Math.PI * 2);
  ctx.fill();

  drawEndMarkings(ctx, PITCH.left, 1);
  drawEndMarkings(ctx, PITCH.right, -1);

  // Corner arcs.
  const corners = [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ];
  for (const [x, y, start] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 16, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawEndMarkings(ctx, goalLineX, dir) {
  const boxW = 150;
  const boxH = 340;
  const smallW = 58;
  const smallH = 178;
  // Penalty box and six-yard box.
  ctx.strokeRect(
    Math.min(goalLineX, goalLineX + dir * boxW),
    CENTER.y - boxH / 2,
    boxW,
    boxH,
  );
  ctx.strokeRect(
    Math.min(goalLineX, goalLineX + dir * smallW),
    CENTER.y - smallH / 2,
    smallW,
    smallH,
  );
  // Penalty spot and the arc outside the box.
  const spotX = goalLineX + dir * 104;
  ctx.beginPath();
  ctx.arc(spotX, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  const arcStart = dir === 1 ? -0.93 : Math.PI - 0.93;
  const arcEnd = dir === 1 ? 0.93 : Math.PI + 0.93;
  ctx.arc(spotX, CENTER.y, 78, arcStart, arcEnd);
  ctx.stroke();
}

/** A goal: posts, crossbar and a net that bulges behind the line. */
function drawGoal(ctx, side) {
  const top = CENTER.y - GOAL_H / 2;
  const x = side === 'left' ? PITCH.left : PITCH.right;
  const out = side === 'left' ? -GOAL_DEPTH : GOAL_DEPTH;

  // Net.
  ctx.fillStyle = 'rgba(240,244,248,0.30)';
  ctx.fillRect(Math.min(x, x + out), top, GOAL_DEPTH, GOAL_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const gx = x + (out / 5) * i;
    line(gx, top, gx, top + GOAL_H, ctx);
  }
  for (let i = 1; i < 7; i++) {
    const gy = top + (GOAL_H / 7) * i;
    line(x, gy, x + out, gy, ctx);
  }
  // Frame.
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + out, top);
  ctx.lineTo(x, top);
  ctx.lineTo(x, top + GOAL_H);
  ctx.lineTo(x + out, top + GOAL_H);
  ctx.stroke();
}
