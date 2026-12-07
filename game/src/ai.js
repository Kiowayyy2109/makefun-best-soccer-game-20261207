// ai.js — the brains of both teams: who presses, who holds the shape, when
// the carrier passes, shoots or clears, and how the keepers guard their line.
// The human drives one Harbor player; every other player on the pitch,
// Harbor's included, is steered from here.

import { kickBall } from './ball.js';
import {
  AI_SPEED,
  AI_SPRINT_SPEED,
  CENTER,
  CLEAR_SPEED,
  PASS_SPEED,
  PITCH,
  SHOT_SPEED,
  TACKLE_RANGE,
  TEAMS,
} from './config.js';
import { clamp, distance, formationSpot, movePlayer, topSpeed } from './players.js';

const GOALS = [
  { x: PITCH.left, y: CENTER.y },
  { x: PITCH.right, y: CENTER.y },
];

/** The goal a team attacks and the goal it defends. */
export function attackGoal(team) {
  return GOALS[TEAMS[team].attacksRight ? 1 : 0];
}
export function defendGoal(team) {
  return GOALS[TEAMS[team].attacksRight ? 0 : 1];
}

export function updateTeamAI(state, dt) {
  const { players, ball } = state;
  for (const p of players) {
    if (p.controlled) continue;
    if (ball.owner === p) {
      runCarrier(state, p, dt);
    } else if (p.role === 'GK') {
      runKeeper(state, p, dt);
    } else if (ball.owner && ball.owner.team === p.team) {
      runSupporter(state, p, dt);
    } else if (ball.owner) {
      runDefender(state, p, dt);
    } else {
      runLooseBall(state, p, dt);
    }
  }
}

/** The carrier: dribble at the goal, pass when pressed, shoot in range. */
function runCarrier(state, p, dt) {
  const { ball } = state;
  const goal = attackGoal(p.team);
  const distGoal = distance(p, goal);
  const presser = nearestOpponent(state, p);
  const pressure = presser ? distance(p, presser) : 999;

  if (p.kickCooldown <= 0 && distGoal < 285 && Math.abs(p.y - goal.y) < 240) {
    shootAtGoal(state, p);
    return;
  }
  if (p.kickCooldown <= 0 && pressure < 74) {
    const mate = bestPassTarget(state, p);
    if (mate && passTo(state, p, mate)) return;
    if (distGoal > 420) {
      clearUpfield(state, p);
      return;
    }
  }
  // Dribble: at the goal, veering away from the nearest presser.
  let tx = goal.x;
  let ty = goal.y + Math.sin(state.time * 1.3 + p.index * 2.1) * 60;
  if (presser && pressure < 120) {
    ty = p.y + (p.y - presser.y) * 1.6;
    tx = p.x + (goal.x - p.x) * 0.6;
  }
  const sprint = distGoal > 260 && p.stamina > 25;
  movePlayer(p, { x: tx, y: ty }, topSpeed(p, AI_SPEED + 26, sprint), dt);
}

/** A teammate of the carrier: hold the shape, shifted toward the attack. */
function runSupporter(state, p, dt) {
  const spot = shiftedSpot(state, p, 0.42);
  // The striker and midfielder make runs beyond their spot when we attack.
  if (p.role === 'FW' || p.role === 'MF') {
    const goal = attackGoal(p.team);
    spot.x += (goal.x - spot.x) * 0.22;
    spot.y += Math.sin(state.time * 0.9 + p.index * 1.7) * 26;
  }
  movePlayer(p, spot, topSpeed(p, AI_SPEED, false), dt, faceBall(state, p));
}

/** A player whose team is out of possession: press, contain, or hold. */
function runDefender(state, p, dt) {
  const { ball } = state;
  const carrier = ball.owner;
  const myTeam = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
  const byDistance = [...myTeam].sort((a, b) => distance(a, carrier) - distance(b, carrier));
  if (byDistance[0] === p) {
    // Press the carrier, and tackle when close enough and the moment is right.
    movePlayer(p, carrier, topSpeed(p, AI_SPRINT_SPEED, p.stamina > 18), dt);
    tryTackle(state, p, carrier);
  } else if (byDistance[1] === p) {
    // Second man: goalside of the carrier, close enough to matter.
    const goal = defendGoal(p.team);
    const mid = { x: (carrier.x + goal.x) / 2, y: (carrier.y + goal.y) / 2 };
    movePlayer(p, mid, topSpeed(p, AI_SPEED, false), dt, faceBall(state, p));
  } else {
    const spot = shiftedSpot(state, p, 0.30);
    movePlayer(p, spot, topSpeed(p, AI_SPEED, false), dt, faceBall(state, p));
  }
}

/** Nobody owns the ball: the nearest two of each team go and win it. */
function runLooseBall(state, p, dt) {
  const { ball } = state;
  const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
  const nearest = mates.reduce((a, b) => (distance(a, ball) < distance(b, ball) ? a : b));
  if (p === nearest || distance(p, ball) < 120) {
    movePlayer(p, ball, topSpeed(p, AI_SPRINT_SPEED, p.stamina > 30), dt);
  } else {
    const spot = shiftedSpot(state, p, 0.36);
    movePlayer(p, spot, topSpeed(p, AI_SPEED, false), dt, faceBall(state, p));
  }
}

/** The keeper: guard the line on the ball's side, dive at shots, clear scraps. */
function runKeeper(state, p, dt) {
  const { ball } = state;
  const goal = defendGoal(p.team);
  // The keeper stands a step in front of the line it defends.
  const homeX = goal.x + (TEAMS[p.team].attacksRight ? 10 : -10);
  // The leash: wherever the keeper goes, it stays a keeper — a few steps in
  // front of its line and never wider than its box. Without it a parried
  // ball would drag the keeper halfway up the pitch chasing the rebound.
  const leashed = (target) => {
    const inward = TEAMS[p.team].attacksRight ? 1 : -1;
    const minX = Math.min(homeX, homeX + inward * 44);
    const maxX = Math.max(homeX, homeX + inward * 44);
    return {
      x: clamp(target.x, minX, maxX),
      y: clamp(target.y, goal.y - 168, goal.y + 168),
    };
  };
  const keeperMove = (target, speed) => movePlayer(p, leashed(target), speed, dt, faceBall(state, p));

  // A shot coming at this goal: meet it where it will cross the line.
  const shotComing =
    ball.owner === null &&
    Math.sign(ball.vx) === (TEAMS[p.team].attacksRight ? 1 : -1) * -1 &&
    Math.abs(ball.vx) > 260 &&
    Math.abs(ball.x - goal.x) < 225;
  if (shotComing) {
    const t = (goal.x - ball.x) / ball.vx;
    // The read is imperfect, and worse the harder the shot is struck:
    // a keeper who always knew the crossing point would never be beaten.
    const misread = Math.sin(state.time * 9.7 + p.index * 5.1) * Math.min(56, Math.abs(ball.vx) * 0.065);
    const crossY = clamp(ball.y + ball.vy * t + misread, goal.y - 92, goal.y + 92);
    keeperMove({ x: homeX, y: crossY }, 300);
    return;
  }
  // A loose ball on the doorstep is the keeper's to clear.
  if (!ball.owner && distance(p, ball) < 80) {
    keeperMove(ball, topSpeed(p, AI_SPRINT_SPEED, true));
    if (distance(p, ball) < 22 && p.kickCooldown <= 0) {
      ball.lastTouch = p.team;
      const up = { x: goal.x + (TEAMS[p.team].attacksRight ? 300 : -300), y: ball.y < CENTER.y ? PITCH.bottom - 60 : PITCH.top + 60 };
      const d = Math.hypot(up.x - ball.x, up.y - ball.y);
      kickBall(ball, (up.x - ball.x) / d, (up.y - ball.y) / d, CLEAR_SPEED, 190);
      p.kickCooldown = 0.8;
    }
    return;
  }
  // Default: arc across the mouth, shading toward the ball's height —
  // shaded, not glued: a keeper standing on the shot's line before it is
  // struck would never be beaten at all.
  const targetY = goal.y + clamp((ball.y - goal.y) * 0.38, -64, 64);
  keeperMove({ x: homeX, y: targetY }, topSpeed(p, AI_SPEED, false));
}

/** Formation spot leaned toward the ball: the team's shape follows play. */
function shiftedSpot(state, p, lean) {
  const spot = formationSpot(p.team, p.index);
  spot.x += (state.ball.x - spot.x) * lean * 0.55;
  spot.y += (state.ball.y - spot.y) * lean * 0.38;
  return spot;
}

function faceBall(state, p) {
  const d = Math.hypot(state.ball.x - p.x, state.ball.y - p.y) || 1;
  return { x: (state.ball.x - p.x) / d, y: (state.ball.y - p.y) / d };
}

function nearestOpponent(state, p) {
  let best = null;
  let bestDist = Infinity;
  for (const q of state.players) {
    if (q.team === p.team) continue;
    const d = distance(p, q);
    if (d < bestDist) {
      bestDist = d;
      best = q;
    }
  }
  return best;
}

/** The teammate a pass should find: forward, open, and reachable. */
export function bestPassTarget(state, p) {
  const goal = attackGoal(p.team);
  let best = null;
  let bestScore = -Infinity;
  for (const q of state.players) {
    if (q.team !== p.team || q === p || q.role === 'GK') continue;
    const progress = distance(p, goal) - distance(q, goal);
    const open = Math.min(...state.players.filter((r) => r.team !== p.team).map((r) => distance(q, r)));
    const score = progress * 1.4 + open * 0.9 - distance(p, q) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

/** Pass to a teammate, leading them a little so the ball arrives at their run. */
export function passTo(state, p, mate) {
  const ball = state.ball;
  const lead = 0.32;
  const tx = mate.x + mate.vx * lead;
  const ty = mate.y + mate.vy * lead;
  const d = Math.hypot(tx - ball.x, ty - ball.y);
  if (d < 12) return false;
  ball.lastTouch = p.team;
  kickBall(ball, (tx - ball.x) / d, (ty - ball.y) / d, PASS_SPEED, 60);
  p.kickCooldown = 0.55;
  state.audio.kick(0.5);
  return true;
}

/** Shoot: at the far corner of the goal, with the lift that makes it rise.
 *  Each player favours a slightly different height inside the post. */
export function shootAtGoal(state, p) {
  const ball = state.ball;
  const goal = attackGoal(p.team);
  const height = 48 + ((p.index * 29 + p.team * 17) % 30);
  const corner = ball.y < goal.y ? goal.y + height : goal.y - height;
  const tx = goal.x + (TEAMS[p.team].attacksRight ? 18 : -18);
  const d = Math.hypot(tx - ball.x, corner - ball.y) || 1;
  ball.lastTouch = p.team;
  kickBall(ball, (tx - ball.x) / d, (corner - ball.y) / d, SHOT_SPEED, 210);
  p.kickCooldown = 1.1;
  state.audio.kick(1);
}

/** A clearance upfield toward the corner, away from the pressing side. */
export function clearUpfield(state, p) {
  const ball = state.ball;
  const dirX = TEAMS[p.team].attacksRight ? 1 : -1;
  const dirY = ball.y < CENTER.y ? 0.55 : -0.55;
  const d = Math.hypot(dirX, dirY);
  ball.lastTouch = p.team;
  kickBall(ball, dirX / d, dirY / d, CLEAR_SPEED, 170);
  p.kickCooldown = 0.8;
  state.audio.kick(0.8);
}

/** Win the ball back: a timed lunge at the carrier's feet. */
export function tryTackle(state, p, carrier) {
  if (p.tackleCooldown > 0 || carrier === null) return;
  if (distance(p, carrier) > TACKLE_RANGE) return;
  p.tackleCooldown = 0.9;
  // A clean tackle pops the ball loose toward the tackler's side, and the
  // dispossessed carrier cannot snatch it straight back.
  const ball = state.ball;
  ball.owner = null;
  carrier.pickupCooldown = 0.8;
  ball.x = carrier.x + (p.x - carrier.x) * 0.4;
  ball.y = carrier.y + (p.y - carrier.y) * 0.4;
  ball.vx = (p.x - carrier.x) * 2.2;
  ball.vy = (p.y - carrier.y) * 2.2;
  ball.lastTouch = p.team;
}
