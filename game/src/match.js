// match.js — the match itself: the state machine (title, kickoff, play,
// a goal celebration, full time), the clock, the score, restarts after the
// ball leaves play, and the human's hands on the controlled Harbor player.

import { bestPassTarget, passTo, shootAtGoal, tryTackle, updateTeamAI } from './ai.js';
import { createBall, kickBall, resetBall, stepBall } from './ball.js';
import {
  GOAL_CELEBRATION_SECONDS,
  KICKOFF_SECONDS,
  MATCH_SECONDS,
  PLAYER_DRIBBLE_SPEED,
  PLAYER_WALK_SPEED,
  POSSESSION_RANGE,
  SHOT_SPEED,
  TEAMS,
} from './config.js';
import { createCrowd, createConfetti, stepConfetti, updateCrowd } from './crowd.js';
import { createPlayers, distance, movePlayer, resetFormation, topSpeed, updateStamina } from './players.js';

export function createMatch(audio, input, seed) {
  const players = createPlayers();
  const state = {
    players,
    ball: createBall(),
    crowd: createCrowd(seed),
    confetti: [],
    audio,
    input,
    score: [0, 0],
    clock: MATCH_SECONDS,
    phase: 'title',
    phaseTime: 0,
    time: 0,
    banner: '',
    bannerTime: 0,
    lastScorer: null,
    lastGoalTeam: -1,
    resultLine: '',
    controlled: null,
  };
  resetFormation(players);
  setControlled(state, players.find((p) => p.team === 0 && p.role === 'MF'));
  return state;
}

function setControlled(state, player) {
  if (state.controlled) state.controlled.controlled = false;
  state.controlled = player;
  if (player) player.controlled = true;
}

/** Start (or restart) the match: score wiped, Harbor to kick off. */
export function startMatch(state) {
  state.score = [0, 0];
  state.clock = MATCH_SECONDS;
  state.confetti = [];
  state.resultLine = '';
  kickoff(state, 0);
  state.audio.whistle(false);
  showBanner(state, 'KICK OFF!', KICKOFF_SECONDS);
}

function kickoff(state, teamWithBall) {
  resetFormation(state.players);
  resetBall(state.ball);
  const taker = state.players.find((p) => p.team === teamWithBall && p.role === 'MF');
  state.ball.owner = taker;
  state.ball.lastTouch = teamWithBall;
  state.phase = 'play';
  state.phaseTime = 0;
  if (teamWithBall === 0) setControlled(state, taker);
}

function showBanner(state, text, seconds) {
  state.banner = text;
  state.bannerTime = seconds;
}

export function updateMatch(state, dt) {
  state.time += dt;
  if (state.bannerTime > 0) state.bannerTime -= dt;
  updateCrowd(state.crowd, dt);
  if (state.confetti.length > 0) stepConfetti(state.confetti, dt);

  switch (state.phase) {
    case 'title':
      if (state.input.startPressed) {
        state.audio.unlock();
        startMatch(state);
      }
      break;
    case 'play':
      updatePlay(state, dt);
      break;
    case 'goal':
      state.phaseTime += dt;
      updateTeamAI(state, dt);
      if (state.phaseTime >= GOAL_CELEBRATION_SECONDS) {
        kickoff(state, 1 - state.lastGoalTeam);
      }
      break;
    case 'fulltime':
      if (state.input.startPressed) {
        state.audio.unlock();
        startMatch(state);
      }
      break;
  }
  state.input.endFrame();
}

function updatePlay(state, dt) {
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    finishMatch(state);
    return;
  }

  runHumanControl(state, dt);
  updateTeamAI(state, dt);
  for (const p of state.players) updateStamina(p, isSprinting(state, p), dt);

  const event = stepBall(state.ball, dt);
  if (event) handleBallEvent(state, event);
  else handlePickup(state);
}

/** Is this player actually sprinting right now (for the stamina drain)? */
function isSprinting(state, p) {
  if (p === state.controlled) return state.input.sprinting();
  return Math.hypot(p.vx, p.vy) > 245;
}

function finishMatch(state) {
  state.phase = 'fulltime';
  state.phaseTime = 0;
  state.ball.owner = null;
  const [h, a] = state.score;
  state.resultLine =
    h > a ? 'Harbor Reds take the roof!' : a > h ? 'Metro Blues take the roof!' : 'Honours shared on the roof.';
  state.audio.whistle(true);
  showBanner(state, 'FULL TIME', 2.4);
}

/** A loose ball at a player's feet becomes theirs — unless it is a shot
 *  flying at the keeper, who parries it away instead of catching it. */
function handlePickup(state) {
  const ball = state.ball;
  if (ball.owner || ball.z > 26) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of state.players) {
    if (p.pickupCooldown > 0) continue;
    const reach = p.role === 'GK' ? POSSESSION_RANGE - 4 : POSSESSION_RANGE + 4;
    if (distance(p, ball) > reach) continue;
    if (p.role === 'GK' && speed > 430) {
      // The save: parried up and away from the goal the keeper defends.
      const dirY = ball.y < p.y ? -1 : 1;
      const dirX = TEAMS[p.team].attacksRight ? 1 : -1;
      kickBall(ball, dirX * 0.55, dirY * 0.83, 520, 150);
      ball.lastTouch = p.team;
      p.kickCooldown = 0.7;
      state.audio.kick(0.9);
      return;
    }
    if (speed > 430) {
      // Too hot to trap: the ball blocks off the player's body and stays
      // live, spinning away at a fraction of its pace.
      const away = Math.hypot(ball.x - p.x, ball.y - p.y) || 1;
      const spread = Math.sin(state.time * 7 + p.index * 3.3) * 0.5;
      kickBall(
        ball,
        (ball.x - p.x) / away + spread * 0.4,
        (ball.y - p.y) / away + spread * 0.3,
        speed * 0.36,
        70,
      );
      ball.lastTouch = p.team;
      p.pickupCooldown = 0.3;
      state.audio.kick(0.6);
      return;
    }
    ball.owner = p;
    ball.lastTouch = p.team;
    if (p.team === 0) setControlled(state, p);
    return;
  }
}

function handleBallEvent(state, event) {
  const ball = state.ball;
  if (event.type === 'post') {
    state.audio.postPing();
    return;
  }
  if (event.type === 'goal') {
    const scorer = ball.lastTouch === event.team ? findScorer(state, event.team) : null;
    state.score[event.team] += 1;
    state.phase = 'goal';
    state.phaseTime = 0;
    state.lastScorer = scorer;
    state.lastGoalTeam = event.team;
    state.crowd.excitement = 1;
    state.confetti = createConfetti(Math.floor(state.time * 10) + state.score[event.team] * 31);
    state.audio.goalCheer();
    state.audio.whistle(false);
    showBanner(state, `GOAL! ${TEAMS[event.team].fullName.toUpperCase()}`, GOAL_CELEBRATION_SECONDS);
    return;
  }
  if (event.type === 'out') {
    restartFromDeadBall(state, event);
  }
}

/** The player credited with a goal: the carrier of the scoring team nearest the ball. */
function findScorer(state, team) {
  const mates = state.players.filter((p) => p.team === team);
  return mates.reduce((a, b) => (distance(a, state.ball) < distance(b, state.ball) ? a : b));
}

/** Throw-ins, corners and goal kicks: the ball is placed, a player of the
 *  team awarded it steps up, and play goes on without a pause. */
function restartFromDeadBall(state, event) {
  const ball = state.ball;
  const team = event.kind === 'throw' ? 1 - ball.lastTouch : event.team;
  ball.x = event.x;
  ball.y = event.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  const taker = state.players
    .filter((p) => p.team === team && p.role !== 'GK')
    .reduce((a, b) => (distance(a, ball) < distance(b, ball) ? a : b));
  taker.x = ball.x - (team === 0 ? 6 : -6);
  taker.y = ball.y;
  ball.owner = taker;
  ball.lastTouch = team;
  if (team === 0) setControlled(state, taker);
  const label = event.kind === 'throw' ? 'THROW-IN' : event.kind === 'corner' ? 'CORNER' : 'GOAL KICK';
  showBanner(state, label, 0.9);
}

/** The human's hands: move the controlled player, pass, shoot, tackle, switch. */
function runHumanControl(state, dt) {
  const p = state.controlled;
  const input = state.input;
  if (!p) return;

  if (input.switchPressed) {
    switchToNearest(state);
    return;
  }

  const move = input.moveVector();
  const hasBall = state.ball.owner === p;

  if (hasBall) {
    if (input.passPressed) {
      const mate = choosePassTarget(state, p);
      if (mate) passTo(state, p, mate);
    } else if (input.shootPressed || input.pointer.clicked) {
      shootFromInput(state, p);
    }
  } else if (input.passPressed && state.ball.owner && state.ball.owner.team === 1) {
    tryTackle(state, p, state.ball.owner);
  }

  if (move) {
    const cap = hasBall ? PLAYER_DRIBBLE_SPEED : PLAYER_WALK_SPEED;
    const speed = topSpeed(p, cap, input.sprinting());
    movePlayer(p, { x: p.x + move.x * 60, y: p.y + move.y * 60 }, speed, dt);
  } else {
    movePlayer(p, { x: p.x, y: p.y }, 0, dt, faceTowardPlay(state, p));
  }
}

/** Switch control to the Harbor player nearest the ball (never the keeper
 *  while another outfield player is closer to the action). */
function switchToNearest(state) {
  const mates = state.players.filter((q) => q.team === 0 && q !== state.controlled);
  const next = mates.reduce((a, b) => (distance(a, state.ball) < distance(b, state.ball) ? a : b));
  setControlled(state, next);
}

/** Pass target: the teammate nearest the aim (pointer or movement) direction. */
function choosePassTarget(state, p) {
  const input = state.input;
  let aim = null;
  if (input.pointer.inside) aim = { x: input.pointer.x - p.x, y: input.pointer.y - p.y };
  const move = input.moveVector();
  if (move && (!aim || Math.hypot(aim.x, aim.y) < 30)) aim = move;
  if (!aim) return bestPassTarget(state, p);
  const len = Math.hypot(aim.x, aim.y) || 1;
  aim = { x: aim.x / len, y: aim.y / len };
  let best = null;
  let bestDot = 0.25;
  for (const q of state.players) {
    if (q.team !== 0 || q === p || q.role === 'GK') continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const dot = ((q.x - p.x) / d) * aim.x + ((q.y - p.y) / d) * aim.y;
    if (dot > bestDot) {
      bestDot = dot;
      best = q;
    }
  }
  return best ?? bestPassTarget(state, p);
}

/** Shoot: at the pointer when it is aimed, else at the far corner like the AI. */
function shootFromInput(state, p) {
  const input = state.input;
  if (input.pointer.inside && Math.hypot(input.pointer.x - p.x, input.pointer.y - p.y) > 50) {
    const ball = state.ball;
    const tx = input.pointer.x;
    const ty = input.pointer.y;
    const d = Math.hypot(tx - ball.x, ty - ball.y) || 1;
    ball.lastTouch = p.team;
    kickBall(ball, (tx - ball.x) / d, (ty - ball.y) / d, SHOT_SPEED, 200);
    p.kickCooldown = 1;
    state.audio.kick(1);
  } else {
    shootAtGoal(state, p);
  }
}

function faceTowardPlay(state, p) {
  if (state.ball.owner === p) return { x: p.faceX, y: p.faceY };
  const d = Math.hypot(state.ball.x - p.x, state.ball.y - p.y) || 1;
  return { x: (state.ball.x - p.x) / d, y: (state.ball.y - p.y) / d };
}
