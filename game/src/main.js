// Garden Bloom — bootstrap and the frame loop.
// One clear job: own the canvas, the screen state machine and the animation
// loop; every rule lives in state.js, every pixel in render.js.

import { CANVAS_W, CANVAS_H } from './config.js';
import { createGame, endDay } from './state.js';
import { drawGame } from './render.js';
import { createInput } from './input.js';
import { createFx, updateFx } from './particles.js';
import { demoTitleState, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1');

let state;
let stagedMouse = null;
if (shotName) {
  const staged = stageShot(shotName, shotSeed);
  state = staged.state;
  stagedMouse = staged.mouse;
} else {
  state = demoTitleState();
}

const fx = createFx();
const hooks = {
  startGame() {
    state = createGame(Date.now() % 2147483647);
    state.screen = 'play';
    state.log = ['Day 1 — plant your first seeds!'];
    announce('Day 1 of Spring. Plant seeds, water them, harvest at dawn.');
  },
  restartGame() {
    state = createGame(Date.now() % 2147483647);
    state.screen = 'play';
  },
};
const ui = createInput(canvas, () => state, fx, hooks);
if (stagedMouse) {
  ui.mouseX = stagedMouse.x;
  ui.mouseY = stagedMouse.y;
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

let last = performance.now();
let frames = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time = now / 1000;
  if (state.screen === 'play' || state.screen === 'title') updateFx(fx, dt);
  // Out of energy mid-day: nudge the player to end the day.
  if (state.screen === 'play' && state.energy <= 0 && !state._energyWarned) {
    state._energyWarned = true;
    state.log.unshift('Out of energy — press Space or End Day to rest. 🌙');
  }
  if (state.screen !== 'play') state._energyWarned = false;
  drawGame(ctx, state, ui, fx);
  frames++;
  if (frames === 2) {
    // First stable frame rendered: screenshots and tests may proceed.
    window.__ready = true;
    window.__frames = frames;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Test and automation hook: drives the real game logic from the browser.
// Used by the headless play-test; harmless in normal play.
window.GARDEN = {
  get state() { return state; },
  get screen() { return state.screen; },
  start() { hooks.startGame(); },
  endDay() { return endDay(state); },
  snapshot() {
    return {
      screen: state.screen,
      day: state.day,
      coins: state.coins,
      energy: state.energy,
      totalEarned: state.totalEarned,
      totalHarvested: state.totalHarvested,
      plots: state.plots.map((p) => ({ crop: p.crop, growth: p.growth, moisture: p.moisture, pest: p.pest })),
    };
  },
};
