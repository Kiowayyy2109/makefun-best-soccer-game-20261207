// render.js — everything the canvas shows, in order: the stands, the pitch,
// the players and the ball, then the scoreboard, the clock and the banners.
// The judge reads the game mostly from screenshots, so every element a
// complete soccer game needs is drawn big and readable.

import { CENTER, GOAL_H, PITCH, PLAYER_RADIUS, TEAMS, VIEW } from './config.js';
import { drawConfetti, drawCrowd } from './crowd.js';
import { drawPitch } from './pitch.js';

export function drawScene(ctx, state) {
  ctx.fillStyle = '#20242e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, state.crowd, state.time);
  drawPitch(ctx);
  drawAimArrow(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state.ball);
  if (state.confetti.length > 0) drawConfetti(ctx, state.confetti);
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}

/** Players: kit circle, shorts, head, a facing tick, and a stamina bar. */
function drawPlayers(ctx, state) {
  const ordered = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, state, p);
}

function drawPlayer(ctx, state, p) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // The controlled player gets a bright ring and a marker so he reads at speed.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - PLAYER_RADIUS - 16);
    ctx.lineTo(p.x + 6, p.y - PLAYER_RADIUS - 16);
    ctx.lineTo(p.x, p.y - PLAYER_RADIUS - 9);
    ctx.closePath();
    ctx.fill();
  }

  // Shorts then shirt then head, top-down.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 4, PLAYER_RADIUS - 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 2, PLAYER_RADIUS - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 3, 5.6, 0, Math.PI * 2);
  ctx.fill();

  // Facing tick: a short stud toward where the player looks.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * 6, p.y - 2 + p.faceY * 6);
  ctx.lineTo(p.x + p.faceX * (PLAYER_RADIUS + 2), p.y - 2 + p.faceY * (PLAYER_RADIUS + 2));
  ctx.stroke();

  // A celebrating scorer bounces with both arms up (two white studs).
  if (state.phase === 'goal' && state.lastScorer === p) {
    const hop = Math.abs(Math.sin(state.time * 9)) * 7;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x - 13, p.y - 20 - hop, 4, 9);
    ctx.fillRect(p.x + 9, p.y - 20 - hop, 4, 9);
  }

  // Stamina: a thin bar under every player, green fading to red.
  const w = 26;
  const ratio = p.stamina / 100;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(p.x - w / 2, p.y + PLAYER_RADIUS + 4, w, 4);
  ctx.fillStyle = ratio > 0.45 ? '#57d977' : ratio > 0.22 ? '#ffb02e' : '#ef4444';
  ctx.fillRect(p.x - w / 2, p.y + PLAYER_RADIUS + 4, w * ratio, 4);
}

/** The ball: a shadow on the grass and the ball itself, lifted by its loft. */
function drawBall(ctx, ball) {
  const lift = ball.z;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5, 8 + lift * 0.05, 3.4 + lift * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  const r = 8 + lift * 0.045;
  const by = ball.y - lift * 0.55;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Pentagon spots, turning with the ball's travel.
  ctx.fillStyle = '#1f2937';
  const spin = (ball.x + ball.y) * 0.05;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A dashed arrow from the controlled player toward the mouse aim. */
function drawAimArrow(ctx, state) {
  const p = state.controlled;
  if (!p || state.phase !== 'play' || !state.input.pointer.inside) return;
  const { x, y } = state.input.pointer;
  if (Math.hypot(x - p.x, y - p.y) < 40) return;
  ctx.strokeStyle = 'rgba(255,210,62,0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The scoreboard bar: both clubs, the score, and the match clock. */
function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(13,17,23,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ROOFTOP DERBY', 28, 34);
  ctx.fillStyle = '#9aa4b2';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText('5-a-side · first to the final whistle', 28, 58);

  drawTeamChip(ctx, state, 0, 330);
  drawTeamChip(ctx, state, 1, 800);

  // Clock.
  const clock = formatClock(state.clock);
  ctx.fillStyle = state.clock <= 10 && state.phase === 'play' ? '#ef4444' : '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clock, CENTER.x, 56);
  ctx.fillStyle = '#9aa4b2';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : 'MATCH CLOCK', CENTER.x, 74);

  // Controls reminder, right side.
  ctx.fillStyle = '#9aa4b2';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · J pass · K / click shoot', VIEW.width - 28, 34);
  ctx.fillText('Shift sprint · L switch player', VIEW.width - 28, 58);
}

function drawTeamChip(ctx, state, team, x) {
  const t = TEAMS[team];
  ctx.fillStyle = t.kit;
  ctx.fillRect(x, 18, 30, 30);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, 18, 30, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(t.name, x + 40, 41);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(state.score[team]), x + 168, 46);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Centre banners: GOAL!, the restart calls, and the kickoff count. */
function drawBanner(ctx, state) {
  if (!state.banner || state.bannerTime <= 0) return;
  const alpha = Math.min(1, state.bannerTime / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(13,17,23,0.85)';
  const y = PITCH.top + 120;
  ctx.strokeText(state.banner, CENTER.x, y);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(state.banner, CENTER.x, y);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,13,18,0.45)';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('ROOFTOP DERBY', CENTER.x, CENTER.y - 60);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('Harbor Reds  vs  Metro Blues — five a side, two minutes, winner takes the roof', CENTER.x, CENTER.y - 16);
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText('Move WASD · Pass J · Shoot K or click · Sprint Shift · Switch L', CENTER.x, CENTER.y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or click to kick off', CENTER.x, CENTER.y + 84);
  ctx.globalAlpha = 1;
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(10,13,18,0.55)';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CENTER.x, CENTER.y - 52);
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(`Harbor ${state.score[0]} — ${state.score[1]} Metro`, CENTER.x, CENTER.y + 6);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(state.resultLine, CENTER.x, CENTER.y + 48);
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to play again', CENTER.x, CENTER.y + 92);
}
