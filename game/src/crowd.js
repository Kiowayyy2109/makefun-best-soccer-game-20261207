// crowd.js — the stands: a few thousand dots in the two clubs' colours
// around the pitch. They sway while play runs and bounce when a goal goes
// in; a goal also sets off the confetti that render.js draws falling.

import { PITCH, VIEW } from './config.js';
import { mulberry32 } from './random.js';

const DOT = 7;
const GAP = 11;

/** Build the crowd once: fixed seats, each with a club colour and a phase. */
export function createCrowd(seed) {
  const rng = mulberry32(seed);
  const dots = [];
  const addBand = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += GAP) {
      for (let x = x0; x < x1; x += GAP) {
        const nearLeft = x < VIEW.width / 2;
        dots.push({
          x: x + rng() * 3,
          y: y + rng() * 3,
          color: pickCrowdColor(rng, nearLeft),
          phase: rng() * Math.PI * 2,
          size: DOT - rng() * 2,
        });
      }
    }
  };
  addBand(30, PITCH.top - 78, VIEW.width - 30, PITCH.top - 14); // north stand
  addBand(30, PITCH.bottom + 14, VIEW.width - 30, VIEW.height - 12); // south stand
  addBand(16, PITCH.top - 6, PITCH.left - 22, PITCH.bottom + 6); // west end
  addBand(PITCH.right + 22, PITCH.top - 6, VIEW.width - 16, PITCH.bottom + 6); // east end
  return { dots, excitement: 0 };
}

function pickCrowdColor(rng, nearLeft) {
  const r = rng();
  if (r < 0.42) return nearLeft ? '#e0492f' : '#2f6fe0';
  if (r < 0.62) return nearLeft ? '#2f6fe0' : '#e0492f';
  if (r < 0.82) return '#e8e4da';
  return '#3a4152';
}

/** Excitement decays back to a sway; a goal sets it to full. */
export function updateCrowd(crowd, dt) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.45);
}

export function drawCrowd(ctx, crowd, time) {
  const bounce = crowd.excitement;
  for (const d of crowd.dots) {
    const hop = Math.sin(time * (2 + bounce * 7) + d.phase) * (1.1 + bounce * 4.2);
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x, d.y + hop, d.size, d.size);
  }
}

/** Confetti for a goal: paper in both kits' colours, falling and spinning. */
export function createConfetti(seed) {
  const rng = mulberry32(seed + 77);
  const pieces = [];
  for (let i = 0; i < 130; i++) {
    pieces.push({
      x: rng() * VIEW.width,
      y: -20 - rng() * 260,
      vx: (rng() - 0.5) * 40,
      vy: 60 + rng() * 130,
      rot: rng() * Math.PI,
      vr: (rng() - 0.5) * 6,
      color: ['#d93636', '#2456d6', '#ffd23e', '#ffffff'][i % 4],
      w: 5 + rng() * 5,
      h: 3 + rng() * 4,
    });
  }
  return pieces;
}

export function stepConfetti(pieces, dt) {
  for (const p of pieces) {
    p.x += p.vx * dt + Math.sin(p.y * 0.02) * 0.4;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.y > VIEW.height + 24) p.y = -24;
  }
}

export function drawConfetti(ctx, pieces) {
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}
