// Garden Bloom — keyboard and mouse input.
// One clear job: turn pointer and key events into game actions.
// It owns no game rules; it calls state.js and reports what happened.

import { CROP_BY_ID } from './config.js';
import { applyTool, buySeeds, buyShopItem, endDay, startNextDay } from './state.js';
import { plotAt } from './config.js';
import { zoneAt } from './render.js';
import { sfx, setMuted, startMusic } from './audio.js';
import { burst, droplets, floatText } from './particles.js';
import { plotRect } from './config.js';

export function createInput(canvas, getState, fx, hooks) {
  const ui = {
    mouseX: null, mouseY: null,
    hoverPlot: null, hoverZone: null,
    time: 0, watering: false,
  };

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 800,
    };
  }

  function refreshHover(e) {
    const { x, y } = toLogical(e);
    ui.mouseX = x;
    ui.mouseY = y;
    const state = getState();
    ui.hoverZone = zoneAt(state, x, y);
    const p = state.screen === 'play' ? plotAt(x, y) : null;
    ui.hoverPlot = p ? p.index : null;
  }

  canvas.addEventListener('mousemove', refreshHover);
  canvas.addEventListener('mouseleave', () => {
    ui.mouseX = null; ui.mouseY = null; ui.hoverPlot = null; ui.hoverZone = null;
  });

  canvas.addEventListener('mousedown', (e) => {
    const state = getState();
    const { x, y } = toLogical(e);
    refreshHover(e);
    startMusic();
    handleClick(state, ui.hoverZone, x, y);
  });

  function handleClick(state, zone, x, y) {
    if (!zone) return;
    const [kind, arg] = zone.split(':');
    if (kind === 'sound') {
      state.muted = !state.muted;
      setMuted(state.muted);
      return;
    }
    if (kind === 'pause') {
      if (state.screen === 'play') { state.pausedFrom = 'play'; state.screen = 'pause'; }
      else if (state.screen === 'pause') state.screen = state.pausedFrom || 'play';
      sfx.click();
      return;
    }
    if (state.screen === 'title' && kind === 'start') {
      hooks.startGame();
      return;
    }
    if (state.screen === 'pause' && kind === 'resume') {
      state.screen = state.pausedFrom || 'play';
      sfx.click();
      return;
    }
    if (state.screen === 'over' && kind === 'restart') {
      hooks.restartGame();
      return;
    }
    if (state.screen === 'summary') {
      if (kind === 'shop') {
        const r = buyShopItem(state, arg);
        if (r.ok) sfx.coin(); else sfx.error();
        return;
      }
      if (kind === 'nextday') {
        startNextDay(state);
        sfx.season();
        return;
      }
      return;
    }
    if (state.screen !== 'play') return;
    if (kind === 'endday') {
      endDay(state);
      sfx.dayEnd();
      return;
    }
    if (kind === 'seed') {
      state.tool = arg;
      sfx.click();
      return;
    }
    if (kind === 'buy') {
      const r = buySeeds(state, arg, 1);
      if (r.ok) sfx.coin(); else sfx.error();
      return;
    }
    if (kind === 'tool') {
      state.tool = arg;
      sfx.click();
      return;
    }
    if (kind === 'shop') {
      const r = buyShopItem(state, arg);
      if (r.ok) sfx.coin(); else sfx.error();
      return;
    }
    if (kind === 'plot') {
      const index = Number(arg);
      const before = state.plots[index].crop;
      const result = applyTool(state, index);
      const r = plotRect(index % 5, Math.floor(index / 5));
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (!result.ok) { sfx.error(); return; }
      if (result.msg === 'planted') {
        sfx.plant();
        burst(fx, cx, cy, { n: 10, colors: ['#8a5a33', '#3f9e4d', '#7dc242'], gravity: 200 });
      } else if (result.msg === 'watered') {
        sfx.water();
        ui.watering = true;
        setTimeout(() => { ui.watering = false; }, 350);
        for (const i of result.targets) {
          const pr = plotRect(i % 5, Math.floor(i / 5));
          droplets(fx, pr.x + pr.w / 2, pr.y + 20);
        }
      } else if (result.msg === 'harvested') {
        sfx.harvest();
        sfx.coin();
        burst(fx, cx, cy, { n: 18, colors: ['#ffd94a', '#ffb703', '#fff3b0'] });
        floatText(fx, cx, cy - 20, `+${result.price} 🪙`);
        if (result.combo >= 2) floatText(fx, cx, cy - 48, `${result.combo}× COMBO!`, '#e8912d');
      } else if (result.msg === 'pest-cleared' || result.msg === 'cleared') {
        sfx.hoe();
        burst(fx, cx, cy, { n: 8, colors: ['#8a5a33', '#c9a24b'], gravity: 200 });
      } else if (result.msg === 'fertilized') {
        sfx.plant();
        burst(fx, cx, cy, { n: 12, colors: ['#7dc242', '#a9e26b', '#ffd94a'], gravity: 120 });
      }
      return;
    }
  }

  window.addEventListener('keydown', (e) => {
    const state = getState();
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      return;
    }
    if (key === 'p' || key === 'escape') {
      if (state.screen === 'play') { state.pausedFrom = 'play'; state.screen = 'pause'; }
      else if (state.screen === 'pause') state.screen = state.pausedFrom || 'play';
      return;
    }
    if (state.screen === 'over' && key === 'r') { hooks.restartGame(); return; }
    if (state.screen === 'title' && (key === 'enter' || key === ' ')) { hooks.startGame(); return; }
    if (state.screen === 'summary' && (key === 'enter' || key === ' ')) {
      startNextDay(state);
      sfx.season();
      return;
    }
    if (state.screen !== 'play') return;
    if (key === ' ') { endDay(state); sfx.dayEnd(); e.preventDefault(); return; }
    const seedKeys = ['1', '2', '3', '4', '5', '6'];
    const seedIndex = seedKeys.indexOf(key);
    if (seedIndex >= 0) {
      // CROPS order is the seed order: 1 radish, 2 lettuce, 3 carrot,
      // 4 tomato, 5 sunflower, 6 pumpkin.
      state.tool = Object.values(CROP_BY_ID)[seedIndex].id;
      sfx.click();
      return;
    }
    if (key === 'q') { state.tool = 'can'; sfx.click(); }
    else if (key === 'e') { state.tool = 'glove'; sfx.click(); }
    else if (key === 'x') { state.tool = 'hoe'; sfx.click(); }
    else if (key === 'f') { state.tool = 'fertilizer'; sfx.click(); }
  });

  return ui;
}
