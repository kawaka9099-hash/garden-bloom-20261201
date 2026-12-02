// Garden Bloom — tuning, crops, seasons and layout geometry.
// One clear job: every number and name the game balances on lives here.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// ---- crops: id, name, emoji, seed cost, days to grow, sell price, season star ----
export const CROPS = [
  { id: 'radish',    name: 'Radish',    emoji: '🌱', seedCost: 2,  growDays: 1, sell: 6,  color: '#e05252', leaf: '#3f9e4d', season: 0 },
  { id: 'lettuce',   name: 'Lettuce',   emoji: '🥬', seedCost: 4,  growDays: 2, sell: 12, color: '#7dc242', leaf: '#4d8f2f', season: 0 },
  { id: 'carrot',    name: 'Carrot',    emoji: '🥕', seedCost: 5,  growDays: 2, sell: 15, color: '#f28c28', leaf: '#3f9e4d', season: 3 },
  { id: 'tomato',    name: 'Tomato',    emoji: '🍅', seedCost: 8,  growDays: 3, sell: 26, color: '#e23b2e', leaf: '#2f7d32', season: 1 },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedCost: 7,  growDays: 3, sell: 20, color: '#f7c531', leaf: '#3f9e4d', season: 1 },
  { id: 'pumpkin',   name: 'Pumpkin',   emoji: '🎃', seedCost: 12, growDays: 4, sell: 45, color: '#ef7d1a', leaf: '#2f7d32', season: 2 },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// ---- seasons: 5 days each, 20 days a full year ----
export const SEASONS = [
  { name: 'Spring', emoji: '🌸', color: '#f7a8c4', star: 'lettuce',  ground: '#8fce62' },
  { name: 'Summer', emoji: '☀️', color: '#f7c531', star: 'tomato',   ground: '#7ec850' },
  { name: 'Autumn', emoji: '🍂', color: '#e8912d', star: 'pumpkin',  ground: '#c9a24b' },
  { name: 'Winter', emoji: '❄️', color: '#8ecae6', star: 'carrot',   ground: '#a8c6a0' },
];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = 20;

// ---- weather: id, name, emoji, what it does at dawn ----
export const WEATHERS = {
  sunny:  { name: 'Sunny',  emoji: '☀️', note: 'Soil dries fast' },
  cloudy: { name: 'Cloudy', emoji: '☁️', note: 'A calm day' },
  rainy:  { name: 'Rainy',  emoji: '🌧️', note: 'Rain waters every bed' },
  breezy: { name: 'Breezy', emoji: '🍃', note: 'Bees love sunflowers' },
};

// ---- tuning ----
export const TUNING = {
  maxEnergy: 24,
  startCoins: 30,
  startSeeds: { radish: 6, lettuce: 4, carrot: 4, tomato: 2, sunflower: 2, pumpkin: 1 },
  goldenChance: 0.08,
  goldenMult: 3,
  pestChancePerDawn: 0.18,
  comboStep: 0.1,          // +10% per combo step
  comboCap: 2,             // combo multiplier caps at x2
  witherDays: 2,           // ready crops wither after this many unharvested dawns
  bigCanCost: 60,
  sprinklerCost: 90,
  fertilizerCost: 25,      // per pack of 3
  fertilizerPerPack: 3,
  sprinklerPlotsPerDawn: 4,
};

// ---- layout geometry (logical 1280x800 canvas), shared by render and input ----
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  calendar: { x: 48, y: 64, w: 1184, h: 40, cellW: 56, cellGap: 3 },
  plots: { x: 48, y: 124, cols: 5, rows: 4, w: 132, h: 118, gapX: 14, gapY: 14 },
  hintBar: { x: 48, y: 664, w: 560, h: 44 },
  endDayBtn: { x: 624, y: 664, w: 140, h: 44 },
  sidebar: { x: 800, y: 124, w: 432, h: 584 },
  tools: { x: 800, y: 124, w: 432, h: 216 },
  harvest: { x: 800, y: 352, w: 432, h: 118 },
  seasonBox: { x: 800, y: 482, w: 432, h: 84 },
  shop: { x: 800, y: 578, w: 432, h: 130 },
  soundBtn: { x: 1120, y: 10, w: 40, h: 36 },
  pauseBtn: { x: 1168, y: 10, w: 40, h: 36 },
};

export function seasonOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function plotRect(col, row) {
  const p = LAYOUT.plots;
  return { x: p.x + col * (p.w + p.gapX), y: p.y + row * (p.h + p.gapY), w: p.w, h: p.h };
}
export function plotAt(px, py) {
  const p = LAYOUT.plots;
  if (px < p.x || py < p.y) return null;
  const col = Math.floor((px - p.x) / (p.w + p.gapX));
  const row = Math.floor((py - p.y) / (p.h + p.gapY));
  if (col >= p.cols || row >= p.rows) return null;
  const r = plotRect(col, row);
  if (px > r.x + r.w || py > r.y + r.h) return null;
  return { col, row, index: row * p.cols + col };
}
