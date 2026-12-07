// players.js — the twenty-two... ten players: who they are, where their
// formation puts them, how they move, and how stamina fades a tired sprint.

import {
  FORMATION,
  PITCH,
  PITCH_H,
  PITCH_W,
  PLAYER_ACCEL,
  PLAYER_RADIUS,
  STAMINA_MAX,
  STAMINA_REGEN,
  STAMINA_SPRINT_DRAIN,
  STAMINA_TIRED_BELOW,
  TEAMS,
} from './config.js';

/** Build both teams at their formation spots, facing the way they attack. */
export function createPlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < FORMATION.length; i++) {
      const spot = formationSpot(team, i);
      players.push({
        team,
        index: i,
        role: FORMATION[i].role,
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        faceX: TEAMS[team].attacksRight ? 1 : -1,
        faceY: 0,
        stamina: STAMINA_MAX,
        tackleCooldown: 0,
        kickCooldown: 0,
        pickupCooldown: 0,
        controlled: false,
      });
    }
  }
  return players;
}

/**
 * A player's home spot in canvas pixels. Team 0 defends the left goal,
 * team 1 the right; each formation is written from its own goal outward.
 */
export function formationSpot(team, index) {
  const f = FORMATION[index];
  const x = team === 0 ? PITCH.left + f.x * PITCH_W : PITCH.right - f.x * PITCH_W;
  return { x, y: PITCH.top + f.y * PITCH_H };
}

/** Send everyone back to formation for a kickoff; the conceding team spreads wide. */
export function resetFormation(players) {
  for (const p of players) {
    const spot = formationSpot(p.team, p.index);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.faceX = TEAMS[p.team].attacksRight ? 1 : -1;
    p.faceY = 0;
    p.tackleCooldown = 0;
    p.kickCooldown = 0;
  }
}

/**
 * Move a player toward a target point at up to maxSpeed, accelerating and
 * braking like a body rather than sliding. Facing follows the movement,
 * or the explicit face vector when one is given (a keeper watching the ball).
 */
export function movePlayer(p, target, maxSpeed, dt, face) {
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const dist = Math.hypot(dx, dy);
  let wantX = 0;
  let wantY = 0;
  if (dist > 4) {
    const speed = Math.min(maxSpeed, (dist / 0.28) * 1.4);
    wantX = (dx / dist) * speed;
    wantY = (dy / dist) * speed;
  }
  const step = PLAYER_ACCEL * dt;
  p.vx += clamp(wantX - p.vx, -step, step);
  p.vy += clamp(wantY - p.vy, -step, step);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  keepOnPitch(p);
  if (face) {
    p.faceX = face.x;
    p.faceY = face.y;
  } else if (Math.hypot(p.vx, p.vy) > 12) {
    const len = Math.hypot(p.vx, p.vy);
    p.faceX = p.vx / len;
    p.faceY = p.vy / len;
  }
  return dist;
}

/** Keep a player inside the lines (keepers may step a little into the goal). */
export function keepOnPitch(p) {
  const margin = p.role === 'GK' ? -6 : PLAYER_RADIUS - 2;
  p.x = Math.min(PITCH.right - margin, Math.max(PITCH.left + margin, p.x));
  p.y = Math.min(PITCH.bottom - PLAYER_RADIUS + 2, Math.max(PITCH.top + PLAYER_RADIUS - 2, p.y));
}

/** Sprinting drains the legs; walking and standing give them back. */
export function updateStamina(p, sprinting, dt) {
  if (sprinting && Math.hypot(p.vx, p.vy) > 40) {
    p.stamina = Math.max(0, p.stamina - STAMINA_SPRINT_DRAIN * dt);
  } else {
    p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  }
  if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
  if (p.pickupCooldown > 0) p.pickupCooldown -= dt;
}

/** The top speed a player can reach now: sprinting needs legs for it. */
export function topSpeed(p, base, sprint) {
  if (!sprint) return base;
  const tired = p.stamina < STAMINA_TIRED_BELOW ? p.stamina / STAMINA_TIRED_BELOW : 1;
  const fresh = p.role === 'GK' ? 250 : 292;
  return base + (fresh - base) * tired;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
