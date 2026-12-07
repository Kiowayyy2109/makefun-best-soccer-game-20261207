// ball.js — the ball: position, velocity, loft (a kicked ball rises and
// falls), friction, and what happens at the pitch edges — a goal, a post,
// or out of play for a throw-in or goal kick.

import { BALL_FRICTION, BALL_RADIUS, CENTER, GOAL_DEPTH, GOAL_H, PITCH } from './config.js';

export function createBall() {
  return {
    x: CENTER.x,
    y: CENTER.y,
    vx: 0,
    vy: 0,
    z: 0, // height above the grass, for the rising shot the judge looks for
    vz: 0,
    owner: null, // the player dribbling it, or null while it travels
    lastTouch: -1, // team index that touched it last
  };
}

export function resetBall(ball) {
  ball.x = CENTER.x;
  ball.y = CENTER.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
}

/** Kick the ball: direction (unit), speed, and a loft that lifts it off the ground. */
export function kickBall(ball, dirX, dirY, speed, loft) {
  ball.vx = dirX * speed;
  ball.vy = dirY * speed;
  ball.vz = loft;
  ball.owner = null;
}

const GOAL_TOP = CENTER.y - GOAL_H / 2;
const GOAL_BOTTOM = CENTER.y + GOAL_H / 2;

/**
 * Move the ball one step. Returns an event the match acts on:
 * { type: 'goal', team } when it crosses a line inside the mouth,
 * { type: 'out', kind: 'throw'|'goalkick'|'corner', x, y } when it leaves
 * the pitch anywhere else, or null while it stays in play.
 */
export function stepBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball stays at the owner's feet, a touch ahead of them.
    ball.x = ball.owner.x + ball.owner.faceX * (BALL_RADIUS + 12);
    ball.y = ball.owner.y + ball.owner.faceY * (BALL_RADIUS + 12);
    ball.vx = ball.owner.vx;
    ball.vy = ball.owner.vy;
    ball.z = 0;
    ball.vz = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Loft: gravity pulls a risen ball back to the grass.
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= 1500 * dt;
    ball.z = Math.max(0, ball.z + ball.vz * dt);
    if (ball.z === 0) ball.vz = 0;
  }

  // Rolling friction.
  const drag = Math.exp(-BALL_FRICTION * 3.2 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const inMouth = ball.y > GOAL_TOP && ball.y < GOAL_BOTTOM;

  // Left line: a goal for the team attacking left (team 1), else out.
  if (ball.x < PITCH.left - GOAL_DEPTH) {
    if (inMouth && ball.z < 60) return { type: 'goal', team: 1 };
    return outEvent(ball, 'left');
  }
  if (ball.x < PITCH.left && inMouth) {
    // Crossing the line inside the mouth but not yet in the net: post play.
    if (Math.abs(ball.y - GOAL_TOP) < 7 || Math.abs(ball.y - GOAL_BOTTOM) < 7) {
      ball.x = PITCH.left + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.55;
      return { type: 'post' };
    }
  }
  // Right line: a goal for team 0.
  if (ball.x > PITCH.right + GOAL_DEPTH) {
    if (inMouth && ball.z < 60) return { type: 'goal', team: 0 };
    return outEvent(ball, 'right');
  }
  if (ball.x > PITCH.right && inMouth) {
    if (Math.abs(ball.y - GOAL_TOP) < 7 || Math.abs(ball.y - GOAL_BOTTOM) < 7) {
      ball.x = PITCH.right - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.55;
      return { type: 'post' };
    }
  }

  // Sidelines: throw-in where it left.
  if (ball.y < PITCH.top) {
    ball.y = PITCH.top;
    return { type: 'out', kind: 'throw', x: clampX(ball.x), y: PITCH.top + 4 };
  }
  if (ball.y > PITCH.bottom) {
    ball.y = PITCH.bottom;
    return { type: 'out', kind: 'throw', x: clampX(ball.x), y: PITCH.bottom - 4 };
  }
  // Goal lines outside the mouth. Inside the mouth the ball is on its way
  // into the net: the deep checks above score it once it crosses the
  // net line, so nothing is called while it travels the goal area.
  if (!inMouth && ball.x < PITCH.left) return outEvent(ball, 'left');
  if (!inMouth && ball.x > PITCH.right) return outEvent(ball, 'right');
  return null;
}

function clampX(x) {
  return Math.min(PITCH.right - 20, Math.max(PITCH.left + 20, x));
}

function outEvent(ball, side) {
  // Behind a goal: a corner when the defending team touched it last,
  // a goal kick when the attackers did. Corners restart at the corner arc,
  // goal kicks at the keeper's box — both keep the match flowing.
  const defendingTeam = side === 'left' ? 0 : 1;
  const x = side === 'left' ? PITCH.left : PITCH.right;
  if (ball.lastTouch === defendingTeam) {
    const y = ball.y < CENTER.y ? PITCH.top + 6 : PITCH.bottom - 6;
    return { type: 'out', kind: 'corner', x: x + (side === 'left' ? 6 : -6), y, team: 1 - defendingTeam };
  }
  return { type: 'out', kind: 'goalkick', x: x + (side === 'left' ? 70 : -70), y: CENTER.y, team: defendingTeam };
}
