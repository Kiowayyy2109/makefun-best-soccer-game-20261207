// main.js — boots Rooftop Derby: canvas, input, audio and the match, then
// the frame loop. Opened with ?shot=<name>&seed=<n> it poses one still
// scene for the entry's screenshots instead of playing.

import { createAudio } from './audio.js';
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createMatch, updateMatch } from './match.js';
import { drawScene } from './render.js';
import { isShotName, poseMatch } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const state = createMatch(audio, input, seed * 7919 + 13);
state.input = input;

const shot = params.get('shot');
if (shot && isShotName(shot)) {
  poseMatch(state, shot, seed);
  state.time = 2.4;
  drawScene(ctx, state);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateMatch(state, dt);
    drawScene(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
