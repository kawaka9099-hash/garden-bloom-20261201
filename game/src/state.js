// Garden Bloom — game state and every rule that changes it.
// One clear job: planting, watering, harvesting, pests, days, shop and score.
// This module knows nothing about drawing or input; it is pure logic, so the
// soak test can drive it headlessly in Node.

import { CROPS, CROP_BY_ID, SEASONS, TOTAL_DAYS, TUNING, seasonOfDay } from './config.js';
import { makeRng, chance } from './random.js';
import { rollForecast, weatherOf } from './weather.js';

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, pest: false, wither: 0, golden: false };
}

export function createGame(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < 20; i++) plots.push(emptyPlot());
  return {
    seed,
    rng: makeRng(seed),
    screen: 'title', // title | play | pause | summary | over
    day: 1,
    coins: TUNING.startCoins,
    energy: TUNING.maxEnergy,
    seeds: { ...TUNING.startSeeds },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    tool: 'can', // a crop id, or 'can' | 'glove' | 'hoe' | 'fertilizer'
    fertilizer: 0,
    upgrades: { bigCan: false, sprinkler: false },
    comboCrop: null,
    combo: 0,
    bestCombo: 0,
    earnedToday: 0,
    harvestedToday: 0,
    totalEarned: 0,
    totalHarvested: 0,
    forecast: rollForecast(seed),
    log: ['Welcome to Garden Bloom! Plant a seed to begin.'],
    lastSummary: null,
    grade: null,
    muted: false,
    pausedFrom: null,
  };
}

export function season(state) {
  return SEASONS[seasonOfDay(state.day)];
}

export function weatherToday(state) {
  return weatherOf(state.forecast, state.day);
}

export function isReady(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROP_BY_ID[plot.crop].growDays;
}

// Growth stage 0..3 for drawing: sprout, growing, bushy, ready.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROP_BY_ID[plot.crop];
  if (plot.growth >= crop.growDays) return 3;
  return Math.min(2, Math.floor((plot.growth / crop.growDays) * 3));
}

function spendEnergy(state, n = 1) {
  if (state.energy < n) return false;
  state.energy -= n;
  return true;
}

function say(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 4) state.log.length = 4;
}

// ---- actions (each returns {ok, msg} and mutates state) ----

export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, msg: 'Pick a seed first.' };
  if (plot.crop) return { ok: false, msg: 'That bed is already planted.' };
  if (plot.pest) return { ok: false, msg: 'Clear the pests with the hoe first.' };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, msg: `No ${crop.name} seeds left — buy more!` };
  if (!spendEnergy(state)) return { ok: false, msg: 'Out of energy — end the day to rest.' };
  state.seeds[cropId]--;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = plot.moisture; // keep existing moisture
  plot.wither = 0;
  plot.golden = chance(state.rng, TUNING.goldenChance);
  say(state, `Planted ${crop.name}${plot.golden ? ' — a golden seed! ✨' : '.'}`);
  return { ok: true, msg: 'planted', crop: cropId, golden: plot.golden };
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return { ok: false, msg: 'Nothing planted here to water.' };
  if (plot.moisture >= 2) return { ok: false, msg: 'This bed is already soaked.' };
  if (!spendEnergy(state)) return { ok: false, msg: 'Out of energy — end the day to rest.' };
  const targets = state.upgrades.bigCan ? neighbours(index) : [index];
  for (const i of targets) {
    const p = state.plots[i];
    if (p.crop) p.moisture = 2;
  }
  say(state, state.upgrades.bigCan ? 'Splashed water over the beds! 💦' : 'Watered the bed. 💦');
  return { ok: true, msg: 'watered', targets };
}

// Big-can splash covers the plot and its orthogonal neighbours.
export function neighbours(index) {
  const col = index % 5;
  const row = Math.floor(index / 5);
  const out = [index];
  if (col > 0) out.push(index - 1);
  if (col < 4) out.push(index + 1);
  if (row > 0) out.push(index - 5);
  if (row < 3) out.push(index + 5);
  return out;
}

export function sellPrice(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  let price = crop.sell;
  if (season(state).star === cropId) price *= 2; // season star pays double
  if (weatherToday(state) === 'breezy' && cropId === 'sunflower') price += 2;
  const comboMult = 1 + Math.min(TUNING.comboCap - 1, (state.combo - 1) * TUNING.comboStep);
  return Math.round(price * comboMult);
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return { ok: false, msg: 'Nothing to harvest here.' };
  if (plot.pest) return { ok: false, msg: 'Pests! Clear them with the hoe first.' };
  if (!isReady(plot)) return { ok: false, msg: 'Not ripe yet — water it and wait for dawn.' };
  if (!spendEnergy(state)) return { ok: false, msg: 'Out of energy — end the day to rest.' };
  const crop = CROP_BY_ID[plot.crop];
  // Combo: same crop harvested in a row builds a multiplier.
  if (state.comboCrop === plot.crop) state.combo += 1;
  else { state.comboCrop = plot.crop; state.combo = 1; }
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  let price = sellPrice(state, plot.crop);
  if (plot.golden) price *= TUNING.goldenMult;
  state.coins += price;
  state.totalEarned += price;
  state.earnedToday += price;
  state.harvest[plot.crop]++;
  state.totalHarvested++;
  state.harvestedToday++;
  const golden = plot.golden;
  Object.assign(plot, emptyPlot());
  say(state, `Harvested ${crop.name} for ${price} coins!${golden ? ' ✨ GOLDEN!' : ''}`);
  return { ok: true, msg: 'harvested', crop: crop.id, price, golden, combo: state.combo };
}

export function hoePlot(state, index) {
  const plot = state.plots[index];
  if (plot.pest) {
    if (!spendEnergy(state)) return { ok: false, msg: 'Out of energy — end the day to rest.' };
    plot.pest = false;
    say(state, 'Cleared the pests. 🐞');
    return { ok: true, msg: 'pest-cleared' };
  }
  if (!plot.crop) return { ok: false, msg: 'This bed is already clear.' };
  if (!spendEnergy(state)) return { ok: false, msg: 'Out of energy — end the day to rest.' };
  const name = CROP_BY_ID[plot.crop].name;
  Object.assign(plot, emptyPlot());
  say(state, `Cleared the ${name}.`);
  return { ok: true, msg: 'cleared' };
}

export function fertilizePlot(state, index) {
  const plot = state.plots[index];
  if (state.fertilizer <= 0) return { ok: false, msg: 'No fertilizer — buy a pack in the shop.' };
  if (!plot.crop) return { ok: false, msg: 'Nothing planted here to feed.' };
  if (isReady(plot)) return { ok: false, msg: 'Already ripe — harvest it!' };
  state.fertilizer--;
  plot.growth = Math.min(CROP_BY_ID[plot.crop].growDays, plot.growth + 1);
  say(state, 'Fertilizer worked its magic! 🌱');
  return { ok: true, msg: 'fertilized' };
}

export function buySeeds(state, cropId, n = 1) {
  const crop = CROP_BY_ID[cropId];
  const cost = crop.seedCost * n;
  if (state.coins < cost) return { ok: false, msg: `Need ${cost} coins for ${n} ${crop.name} seed${n > 1 ? 's' : ''}.` };
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  say(state, `Bought ${n} ${crop.name} seed${n > 1 ? 's' : ''}.`);
  return { ok: true, msg: 'bought' };
}

// ---- shop (offered on the end-of-day summary) ----

export function shopItems(state) {
  return [
    { id: 'bigCan', name: 'Big Watering Can', emoji: '🚿', cost: TUNING.bigCanCost, desc: 'Waters a + shape of beds at once', owned: state.upgrades.bigCan },
    { id: 'sprinkler', name: 'Garden Sprinkler', emoji: '💧', cost: TUNING.sprinklerCost, desc: 'Waters 4 random beds each dawn', owned: state.upgrades.sprinkler },
    { id: 'fertilizer', name: 'Fertilizer ×3', emoji: '🌱', cost: TUNING.fertilizerCost, desc: 'Instantly grows a crop one stage', owned: false },
  ];
}

export function buyShopItem(state, id) {
  const item = shopItems(state).find((s) => s.id === id);
  if (!item) return { ok: false, msg: 'No such item.' };
  if (item.owned) return { ok: false, msg: 'Already owned.' };
  if (state.coins < item.cost) return { ok: false, msg: `Need ${item.cost} coins.` };
  state.coins -= item.cost;
  if (id === 'bigCan') state.upgrades.bigCan = true;
  else if (id === 'sprinkler') state.upgrades.sprinkler = true;
  else if (id === 'fertilizer') state.fertilizer += TUNING.fertilizerPerPack;
  say(state, `Bought ${item.name}!`);
  return { ok: true, msg: 'bought' };
}

// ---- days ----

// Dawn processing when a new day begins: growth, drying, pests, sprinkler.
export function applyDawn(state) {
  const w = weatherToday(state);
  const notes = [];
  if (w === 'rainy') {
    for (const p of state.plots) if (p.crop) p.moisture = 2;
    notes.push('Rain soaked every bed overnight. 🌧️');
  }
  if (state.upgrades.sprinkler) {
    const planted = state.plots.map((p, i) => (p.crop && p.moisture < 2 ? i : -1)).filter((i) => i >= 0);
    for (let k = 0; k < Math.min(TUNING.sprinklerPlotsPerDawn, planted.length); k++) {
      const i = planted.splice(Math.floor(state.rng() * planted.length), 1)[0];
      state.plots[i].moisture = 2;
    }
    if (planted.length >= 0) notes.push('The sprinkler watered some beds. 💧');
  }
  for (const p of state.plots) {
    if (!p.crop) continue;
    if (p.pest) continue; // pests stop growth
    if (p.moisture > 0) {
      p.growth = Math.min(CROP_BY_ID[p.crop].growDays, p.growth + 1);
      if (isReady(p)) p.wither = 0;
    }
    p.moisture = Math.max(0, p.moisture - (w === 'sunny' ? 2 : 1));
    if (isReady(p)) {
      p.wither++;
      if (p.wither > TUNING.witherDays) {
        const name = CROP_BY_ID[p.crop].name;
        Object.assign(p, emptyPlot());
        notes.push(`A ${name} withered — it waited too long. 🥀`);
      }
    }
  }
  // Pests arrive on some dawns.
  const planted = state.plots.map((p, i) => (p.crop && !p.pest ? i : -1)).filter((i) => i >= 0);
  if (planted.length > 0 && chance(state.rng, TUNING.pestChancePerDawn)) {
    const i = planted[Math.floor(state.rng() * planted.length)];
    state.plots[i].pest = true;
    notes.push('Aphids! A bed has pests — hoe them away. 🐞');
  }
  return notes;
}

export function endDay(state) {
  state.lastSummary = {
    day: state.day,
    earned: state.earnedToday,
    harvested: state.harvestedToday,
    seasonChanged: state.day % 5 === 0 && state.day < TOTAL_DAYS,
  };
  state.earnedToday = 0;
  state.harvestedToday = 0;
  state.combo = 0;
  state.comboCrop = null;
  if (state.day >= TOTAL_DAYS) {
    state.screen = 'over';
    state.grade = gradeFor(state.totalEarned);
    return { over: true };
  }
  state.screen = 'summary';
  return { over: false };
}

export function startNextDay(state) {
  state.day++;
  state.energy = TUNING.maxEnergy;
  const notes = applyDawn(state);
  for (const n of notes) say(state, n);
  const s = season(state);
  if (state.day % 5 === 1) say(state, `${s.emoji} ${s.name} is here — ${CROP_BY_ID[s.star].name} pays double!`);
  state.screen = 'play';
}

export function gradeFor(totalEarned) {
  if (totalEarned >= 2500) return 'S';
  if (totalEarned >= 1800) return 'A';
  if (totalEarned >= 1200) return 'B';
  if (totalEarned >= 600) return 'C';
  return 'D';
}

// Apply the currently selected tool to a plot; the single entry point for input.
export function applyTool(state, index) {
  const tool = state.tool;
  if (CROP_BY_ID[tool]) return plantSeed(state, index, tool);
  if (tool === 'can') return waterPlot(state, index);
  if (tool === 'glove') return harvestPlot(state, index);
  if (tool === 'hoe') return hoePlot(state, index);
  if (tool === 'fertilizer') return fertilizePlot(state, index);
  return { ok: false, msg: 'Pick a tool.' };
}
