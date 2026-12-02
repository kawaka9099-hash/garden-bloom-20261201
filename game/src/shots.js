// Garden Bloom — staged scenes for the entry's screenshots.
// One clear job: build a fixed, lively garden for each ?shot= value, from the
// game's own state and renderer, so every screenshot is a real render.
// Shot names: cover (mid-game Summer), plant (day 1 Spring), harvest
// (Autumn rush), season (end-of-day summary as Summer dawns).

import { CROPS, CROP_BY_ID } from './config.js';
import { createGame, applyDawn } from './state.js';

function setPlot(state, i, cropId, growth, moisture = 2, golden = false) {
  const p = state.plots[i];
  p.crop = cropId;
  p.growth = growth;
  p.moisture = moisture;
  p.golden = golden;
  p.pest = false;
  p.wither = 0;
}

function fillGarden(state, plan) {
  // plan: array of [plotIndex, cropId, growth, moisture, golden]
  for (const [i, crop, growth, moisture, golden] of plan) {
    setPlot(state, i, crop, growth, moisture ?? 2, golden ?? false);
  }
}

export function stageShot(shot, seed = 1) {
  const state = createGame(seed);
  const rng = state.rng;
  state.screen = 'play';
  state.tool = 'can';

  if (shot === 'plant') {
    // Day 1, Spring: fresh beds, first sprouts, a seed in hand.
    state.day = 1;
    state.coins = 30;
    state.energy = 21;
    state.tool = 'lettuce';
    fillGarden(state, [
      [0, 'radish', 0, 2], [1, 'lettuce', 0, 2], [2, 'carrot', 0, 1],
      [5, 'radish', 1, 2], [6, 'tomato', 0, 2], [7, 'lettuce', 1, 1],
      [10, 'sunflower', 0, 2], [11, 'carrot', 1, 2],
    ]);
    state.log = ['Day 1 — plant your first seeds!'];
    return { state, mouse: { x: 330, y: 300 } };
  }

  if (shot === 'harvest') {
    // Day 12, Autumn: beds full of ripe crops, a big combo running.
    state.day = 12;
    state.coins = 342;
    state.energy = 14;
    state.tool = 'glove';
    state.comboCrop = 'pumpkin';
    state.combo = 4;
    state.bestCombo = 5;
    state.totalEarned = 486;
    state.totalHarvested = 31;
    state.harvest = { radish: 9, lettuce: 6, carrot: 5, tomato: 4, sunflower: 3, pumpkin: 4 };
    state.seeds = { radish: 3, lettuce: 2, carrot: 5, tomato: 1, sunflower: 2, pumpkin: 0 };
    state.upgrades.bigCan = true;
    fillGarden(state, [
      [0, 'pumpkin', 4, 1, true], [1, 'pumpkin', 4, 2], [2, 'tomato', 3, 2],
      [3, 'tomato', 3, 1], [4, 'sunflower', 3, 2],
      [5, 'carrot', 2, 2], [6, 'pumpkin', 4, 2], [7, 'lettuce', 2, 1],
      [8, 'radish', 1, 2], [9, 'carrot', 2, 2],
      [10, 'tomato', 2, 2], [11, 'sunflower', 3, 1], [12, 'pumpkin', 3, 2],
      [13, 'lettuce', 1, 2], [14, 'radish', 1, 1],
      [15, 'carrot', 2, 2], [16, 'sunflower', 2, 2], [17, 'tomato', 3, 2],
    ]);
    state.log = ['Harvest time! 4× Pumpkin combo — keep it going!'];
    return { state, mouse: { x: 260, y: 270 } };
  }

  if (shot === 'season') {
    // End of day 5: the summary screen as Summer dawns, shop open.
    state.day = 5;
    state.coins = 128;
    state.energy = 3;
    state.totalEarned = 214;
    state.totalHarvested = 18;
    state.harvest = { radish: 7, lettuce: 5, carrot: 3, tomato: 2, sunflower: 1, pumpkin: 0 };
    fillGarden(state, [
      [0, 'tomato', 2, 1], [1, 'lettuce', 2, 2], [2, 'carrot', 2, 1],
      [5, 'radish', 1, 2], [6, 'sunflower', 1, 2], [7, 'tomato', 1, 1],
      [10, 'lettuce', 2, 2], [11, 'carrot', 1, 2],
    ]);
    state.lastSummary = { day: 5, earned: 74, harvested: 6, seasonChanged: true };
    state.screen = 'summary';
    state.log = ['Spring is over — Summer arrives!'];
    return { state, mouse: { x: 640, y: 508 } };
  }

  // cover (default): Day 8, Summer — beds at every stage of growth,
  // watering can in hand, full seed and harvest panels, calendar on screen.
  state.day = 8;
  state.coins = 187;
  state.energy = 17;
  state.tool = 'can';
  state.totalEarned = 293;
  state.totalHarvested = 22;
  state.comboCrop = 'tomato';
  state.combo = 2;
  state.bestCombo = 3;
  state.harvest = { radish: 8, lettuce: 5, carrot: 4, tomato: 3, sunflower: 1, pumpkin: 1 };
  state.seeds = { radish: 4, lettuce: 3, carrot: 2, tomato: 3, sunflower: 2, pumpkin: 1 };
  state.fertilizer = 2;
  fillGarden(state, [
    [0, 'radish', 1, 2], [1, 'lettuce', 1, 2], [2, 'carrot', 1, 1],
    [3, 'tomato', 2, 2], [4, 'sunflower', 2, 2],
    [5, 'lettuce', 2, 2], [6, 'tomato', 3, 2], [7, 'carrot', 2, 1],
    [8, 'pumpkin', 2, 2], [9, 'radish', 1, 0],
    [10, 'tomato', 1, 2], [11, 'sunflower', 3, 2, true], [12, 'lettuce', 2, 1],
    [13, 'carrot', 2, 2], [14, 'pumpkin', 3, 2],
    [15, 'radish', 0, 2], [16, 'tomato', 2, 2], [17, 'lettuce', 1, 1],
  ]);
  // one pest to show the hoe's job
  state.plots[18].pest = true;
  state.log = ['Summer day 8 — tomatoes are the star crop. Water the dry bed!'];
  void rng;
  return { state, mouse: { x: 400, y: 330 } };
}

export function demoTitleState(seed = 20261201) {
  // The garden behind the title screen: a lively, half-grown Summer bed.
  const state = createGame(seed);
  state.day = 8;
  state.screen = 'title';
  fillGarden(state, [
    [0, 'radish', 1, 2], [1, 'lettuce', 2, 2], [2, 'carrot', 1, 2],
    [3, 'tomato', 3, 2], [4, 'sunflower', 3, 2, true],
    [5, 'lettuce', 1, 2], [6, 'tomato', 2, 2], [7, 'pumpkin', 2, 2],
    [8, 'carrot', 2, 1], [9, 'radish', 1, 2],
    [10, 'sunflower', 2, 2], [11, 'lettuce', 2, 2], [12, 'tomato', 1, 2],
    [13, 'pumpkin', 3, 2], [14, 'carrot', 2, 2],
    [15, 'tomato', 2, 1], [16, 'lettuce', 1, 2], [17, 'radish', 1, 2],
  ]);
  return state;
}

export { CROP_BY_ID, CROPS, applyDawn };
