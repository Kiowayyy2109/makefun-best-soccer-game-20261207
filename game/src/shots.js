// shots.js — posed scenes for the entry's screenshots. When the page is
// opened with ?shot=<name>&seed=<n>, the match is arranged into a still
// that shows the game at its best and drawn once, deterministically:
// the same seed always poses the same render.

import { CENTER, MATCH_SECONDS, PITCH } from './config.js';
import { createConfetti, stepConfetti } from './crowd.js';
import { mulberry32 } from './random.js';

const POSES = ['kickoff', 'attack', 'goal', 'fulltime'];

export function isShotName(name) {
  return POSES.includes(name);
}

/** Arrange the match into the named pose. Returns nothing; render after. */
export function poseMatch(state, name, seed) {
  const rng = mulberry32(seed * 1000 + 17);
  const jitter = (p, amt) => {
    p.x += (rng() - 0.5) * amt;
    p.y += (rng() - 0.5) * amt;
  };
  const byRole = (team, role) => state.players.find((p) => p.team === team && p.role === role);
  const place = (p, x, y, faceX, faceY) => {
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    if (faceX !== undefined) {
      p.faceX = faceX;
      p.faceY = faceY;
    }
  };

  state.phase = 'play';
  state.banner = '';
  state.bannerTime = 0;
  state.confetti = [];

  // A dribbled ball sits at its owner's feet, as stepBall keeps it in play.
  const pinBall = () => {
    if (!state.ball.owner) return;
    const o = state.ball.owner;
    state.ball.x = o.x + o.faceX * 20;
    state.ball.y = o.y + o.faceY * 20;
  };

  if (name === 'kickoff') {
    state.score = [0, 0];
    state.clock = MATCH_SECONDS;
    for (const p of state.players) jitter(p, 7);
    state.ball.owner = byRole(0, 'MF');
    state.ball.lastTouch = 0;
    pinBall();
    return;
  }

  if (name === 'attack') {
    // Harbor's striker is through the middle, the ball at his feet, Metro's
    // defence converging and their keeper set — a move being shaped.
    state.score = [1, 0];
    state.clock = 63;
    const fw = byRole(0, 'FW');
    place(fw, PITCH.right - 265, CENTER.y - 58, 1, 0.15);
    state.ball.owner = fw;
    state.ball.lastTouch = 0;
    place(byRole(0, 'MF'), PITCH.right - 430, CENTER.y + 88, 1, -0.2);
    place(byRole(0, 'DF'), CENTER.x - 120, CENTER.y - 190, 1, 0);
    place(byRole(0, 'DF'), CENTER.x - 60, CENTER.y + 205, 1, 0);
    place(byRole(0, 'GK'), PITCH.left + 18, CENTER.y + 30, 1, 0);
    place(byRole(1, 'DF'), PITCH.right - 150, CENTER.y - 130, -1, 0.3);
    place(byRole(1, 'DF'), PITCH.right - 185, CENTER.y + 42, -1, -0.2);
    place(byRole(1, 'MF'), PITCH.right - 330, CENTER.y - 150, -1, 0.4);
    place(byRole(1, 'FW'), CENTER.x + 90, CENTER.y + 130, -1, 0);
    place(byRole(1, 'GK'), PITCH.right - 18, CENTER.y - 26, -1, 0);
    for (const p of state.players) p.stamina = 62 + rng() * 34;
    pinBall();
    return;
  }

  if (name === 'goal') {
    // The ball is in Metro's net, the scorer is bouncing in front of it,
    // the crowd is up and the confetti is falling.
    state.score = [2, 0];
    state.clock = 41;
    state.phase = 'goal';
    state.phaseTime = 1.2;
    state.lastGoalTeam = 0;
    const fw = byRole(0, 'FW');
    place(fw, PITCH.right - 120, CENTER.y + 66, 1, 0);
    state.lastScorer = fw;
    state.ball.owner = null;
    state.ball.x = PITCH.right + 16;
    state.ball.y = CENTER.y + 18;
    state.ball.vx = 0;
    state.ball.vy = 0;
    place(byRole(0, 'MF'), PITCH.right - 250, CENTER.y + 130, 1, -0.3);
    place(byRole(0, 'DF'), CENTER.x - 40, CENTER.y - 160, 1, 0);
    place(byRole(0, 'DF'), CENTER.x + 30, CENTER.y + 190, 1, 0);
    place(byRole(0, 'GK'), PITCH.left + 18, CENTER.y, 1, 0);
    place(byRole(1, 'DF'), PITCH.right - 90, CENTER.y - 120, -1, 0.2);
    place(byRole(1, 'DF'), PITCH.right - 210, CENTER.y + 10, -1, 0);
    place(byRole(1, 'MF'), CENTER.x + 180, CENTER.y - 90, -1, 0);
    place(byRole(1, 'FW'), CENTER.x - 60, CENTER.y + 60, -1, 0);
    place(byRole(1, 'GK'), PITCH.right - 40, CENTER.y - 64, -1, 0.3);
    state.crowd.excitement = 1;
    state.confetti = createConfetti(seed + 5);
    for (let i = 0; i < 52; i++) stepConfetti(state.confetti, 1 / 30);
    state.banner = 'GOAL! HARBOR REDS';
    state.bannerTime = 2.5;
    return;
  }

  if (name === 'fulltime') {
    state.score = [2, 1];
    state.clock = 0;
    state.phase = 'fulltime';
    state.resultLine = 'Harbor Reds take the roof!';
    for (const p of state.players) jitter(p, 26);
    state.ball.owner = null;
    state.ball.x = CENTER.x + 130;
    state.ball.y = CENTER.y + 90;
    state.ball.vx = 0;
    state.ball.vy = 0;
  }
}
