// Garden Bloom — everything the player sees.
// One clear job: draw the garden, HUD, sidebar and overlays on the canvas,
// and report the clickable zones so input can hit-test against them.

import { CANVAS_W, CANVAS_H, CROPS, CROP_BY_ID, LAYOUT, plotRect, seasonOfDay, dayInSeason, SEASONS } from './config.js';
import { growthStage, isReady, season, weatherToday, shopItems, sellPrice } from './state.js';
import { weatherInfo } from './weather.js';
import { drawFx } from './particles.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// ---- crop drawing: each crop is recognisable at every stage ----

function drawLeaves(ctx, x, y, s, color, count = 4) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    ellipse(ctx, x + Math.cos(a) * s * 0.55, y - s * 0.25 + Math.sin(a) * s * 0.3, s * 0.42, s * 0.2, a);
  }
}

export function drawCrop(ctx, crop, stage, cx, cy, s, golden, ready, t) {
  const bounce = ready ? Math.sin(t * 3 + cx) * 1.5 : 0;
  const y = cy + bounce;
  ctx.save();
  if (ready) {
    ctx.globalAlpha = 0.25 + 0.12 * Math.sin(t * 3);
    ctx.fillStyle = '#ffe066';
    ellipse(ctx, cx, y, s * 1.05, s * 0.95);
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.strokeStyle = '#2f7d32';
  ctx.fillStyle = crop.leaf;
  if (stage === 0) {
    // Sprout: two tiny leaves.
    drawLeaves(ctx, cx, y + s * 0.35, s * 0.32, crop.leaf, 2);
    ctx.strokeStyle = '#3f9e4d';
    ctx.beginPath(); ctx.moveTo(cx, y + s * 0.4); ctx.lineTo(cx, y + s * 0.1); ctx.stroke();
  } else if (stage === 1) {
    ctx.beginPath(); ctx.moveTo(cx, y + s * 0.45); ctx.lineTo(cx, y - s * 0.15); ctx.stroke();
    drawLeaves(ctx, cx, y + s * 0.1, s * 0.5, crop.leaf, 4);
  } else if (stage === 2) {
    ctx.beginPath(); ctx.moveTo(cx, y + s * 0.45); ctx.lineTo(cx, y - s * 0.35); ctx.stroke();
    drawLeaves(ctx, cx, y, s * 0.72, crop.leaf, 5);
    drawCropFruit(ctx, crop, cx, y - s * 0.1, s * 0.42, false);
  } else {
    drawCropPlant(ctx, crop, cx, y, s);
  }
  if (golden) {
    ctx.fillStyle = '#ffd94a';
    const tw = 0.6 + 0.4 * Math.sin(t * 5 + cx);
    ctx.globalAlpha = tw;
    for (const [dx, dy] of [[-s * 0.7, -s * 0.7], [s * 0.75, -s * 0.55], [0, -s * 0.95]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, dy + y - 5); ctx.lineTo(cx + dx + 3, dy + y); ctx.lineTo(cx + dx, dy + y + 5); ctx.lineTo(cx + dx - 3, dy + y);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawCropFruit(ctx, crop, cx, cy, s, full) {
  ctx.fillStyle = crop.color;
  switch (crop.id) {
    case 'radish':
      ellipse(ctx, cx, cy + s * 0.5, s * 0.55, s * 0.6);
      ctx.fillStyle = '#fff';
      ellipse(ctx, cx - s * 0.2, cy + s * 0.3, s * 0.12, s * 0.18);
      break;
    case 'lettuce':
      ctx.fillStyle = '#8fd14f';
      ellipse(ctx, cx, cy + s * 0.2, s * 0.85, s * 0.7);
      ctx.fillStyle = '#a9e26b';
      ellipse(ctx, cx, cy, s * 0.55, s * 0.45);
      break;
    case 'carrot':
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.4, cy); ctx.lineTo(cx + s * 0.4, cy); ctx.lineTo(cx, cy + s * 1.1); ctx.closePath();
      ctx.fill();
      break;
    case 'tomato':
      for (const [dx, dy] of [[-s * 0.45, s * 0.1], [s * 0.45, s * 0.05], [0, s * 0.45]]) {
        ellipse(ctx, cx + dx, cy + dy, s * 0.42, s * 0.42);
      }
      break;
    case 'sunflower':
      ctx.fillStyle = '#7a4a21';
      ellipse(ctx, cx, cy - s * 0.2, s * 0.5, s * 0.5);
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ellipse(ctx, cx + Math.cos(a) * s * 0.85, cy - s * 0.2 + Math.sin(a) * s * 0.85, s * 0.38, s * 0.18, a);
      }
      break;
    case 'pumpkin':
      ellipse(ctx, cx, cy + s * 0.35, s * 0.95, s * 0.75);
      ctx.strokeStyle = '#c85f0e';
      ctx.lineWidth = 2;
      for (const dx of [-0.4, 0, 0.4]) {
        ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.35, s * (0.95 - Math.abs(dx) * 0.9), s * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    default:
      break;
  }
}

function drawCropPlant(ctx, crop, cx, y, s) {
  ctx.strokeStyle = '#2f7d32';
  if (crop.id === 'sunflower') {
    ctx.lineWidth = s * 0.1;
    ctx.beginPath(); ctx.moveTo(cx, y + s * 0.45); ctx.lineTo(cx, y - s * 0.6); ctx.stroke();
    drawLeaves(ctx, cx, y + s * 0.1, s * 0.55, crop.leaf, 3);
    drawCropFruit(ctx, crop, cx, y - s * 0.35, s * 0.62, true);
  } else if (crop.id === 'pumpkin') {
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.8, y + s * 0.4);
    ctx.quadraticCurveTo(cx, y + s * 0.1, cx + s * 0.8, y + s * 0.4);
    ctx.stroke();
    drawLeaves(ctx, cx - s * 0.4, y + s * 0.25, s * 0.45, crop.leaf, 3);
    drawLeaves(ctx, cx + s * 0.45, y + s * 0.25, s * 0.45, crop.leaf, 3);
    drawCropFruit(ctx, crop, cx, y + s * 0.05, s * 0.62, true);
  } else if (crop.id === 'tomato') {
    drawLeaves(ctx, cx, y + s * 0.05, s * 0.85, crop.leaf, 6);
    drawCropFruit(ctx, crop, cx, y - s * 0.05, s * 0.55, true);
  } else if (crop.id === 'lettuce') {
    drawCropFruit(ctx, crop, cx, y, s * 0.62, true);
  } else if (crop.id === 'carrot') {
    drawLeaves(ctx, cx, y - s * 0.15, s * 0.6, crop.leaf, 5);
    drawCropFruit(ctx, crop, cx, y - s * 0.1, s * 0.55, true);
  } else {
    drawLeaves(ctx, cx, y + s * 0.05, s * 0.7, crop.leaf, 5);
    drawCropFruit(ctx, crop, cx, y, s * 0.55, true);
  }
}

// ---- the watering can, drawn in the player's hand (the cursor) ----

export function drawWateringCan(ctx, x, y, scale = 1, tilt = -0.15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // body
  ctx.fillStyle = '#5b8def';
  rr(ctx, -26, -14, 46, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#4a7ad6';
  rr(ctx, -26, 8, 46, 12, 6);
  ctx.fill();
  // spout
  ctx.strokeStyle = '#4a7ad6';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(40, -16); ctx.stroke();
  ctx.fillStyle = '#7fb0ff';
  ellipse(ctx, 42, -17, 7, 5);
  // handle
  ctx.strokeStyle = '#3d68b8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-24, -10); ctx.quadraticCurveTo(-40, -22, -26, -30); ctx.stroke();
  // highlight
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ellipse(ctx, -8, -7, 10, 4);
  ctx.restore();
}

// ---- top bar, calendar, garden, sidebar ----

function drawTopBar(ctx, state, ui) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#24492a';
  ctx.fillRect(b.x, b.y + b.h - 4, b.w, 4);
  text(ctx, '🌷 Garden Bloom', 20, 30, 26, '#fff', 800);
  const s = season(state);
  text(ctx, `${s.emoji} ${s.name} · Day ${state.day} / 20`, 330, 30, 20, '#ffe9a8', 700);
  const w = weatherInfo(weatherToday(state));
  text(ctx, `${w.emoji} ${w.name}`, 560, 30, 20, '#dcefe0', 600);
  // coins
  text(ctx, `🪙 ${state.coins}`, 700, 30, 22, '#ffd94a', 800);
  // energy
  const ex = 800, ew = 150;
  text(ctx, '⚡', ex - 8, 30, 20, '#fff', 700);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, ex + 18, 18, ew, 22, 11); ctx.fill();
  ctx.fillStyle = state.energy <= 6 ? '#ff8a5c' : '#ffd94a';
  rr(ctx, ex + 18, 18, Math.max(0, (ew * state.energy) / 24), 22, 11); ctx.fill();
  text(ctx, `${state.energy}/24`, ex + 18 + ew / 2, 30, 15, '#3a2b00', 800, 'center');
  // combo (short, so it never reaches the sound / pause buttons)
  if (state.combo >= 2) {
    text(ctx, `🔥 ${state.combo}× combo`, 985, 30, 16, '#ffb703', 800);
  }
  // sound / pause buttons
  drawIconButton(ctx, LAYOUT.soundBtn, state.muted ? '🔇' : '🔊', ui.hoverZone === 'sound');
  drawIconButton(ctx, LAYOUT.pauseBtn, state.screen === 'pause' ? '▶️' : '⏸️', ui.hoverZone === 'pause');
}

function drawIconButton(ctx, r, label, hover) {
  ctx.fillStyle = hover ? '#4a7d4f' : '#3a6b3f';
  rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
  ctx.font = '20px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawCalendar(ctx, state) {
  const c = LAYOUT.calendar;
  for (let d = 1; d <= 20; d++) {
    const si = seasonOfDay(d);
    const x = c.x + (d - 1) * (c.cellW + c.cellGap);
    const isToday = d === state.day;
    const isPast = d < state.day;
    ctx.fillStyle = SEASONS[si].color;
    ctx.globalAlpha = isPast ? 0.45 : 1;
    rr(ctx, x, c.y, c.cellW, c.h, 8); ctx.fill();
    ctx.globalAlpha = 1;
    if (isToday) {
      ctx.strokeStyle = '#2e5d33';
      ctx.lineWidth = 3;
      rr(ctx, x - 1, c.y - 1, c.cellW + 2, c.h + 2, 9); ctx.stroke();
    }
    text(ctx, String(d), x + c.cellW / 2, c.y + 13, 13, '#4a3220', 800, 'center');
    const w = weatherInfo(state.forecast[d - 1]);
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(w.emoji, x + c.cellW / 2, c.y + 29);
  }
}

function drawPlots(ctx, state, ui, t) {
  const p = LAYOUT.plots;
  const s = season(state);
  // lawn
  ctx.fillStyle = s.ground;
  rr(ctx, p.x - 16, p.y - 16, p.cols * (p.w + p.gapX) - p.gapX + 32, p.rows * (p.h + p.gapY) - p.gapY + 32, 18);
  ctx.fill();
  for (let row = 0; row < p.rows; row++) {
    for (let col = 0; col < p.cols; col++) {
      const i = row * p.cols + col;
      const plot = state.plots[i];
      const r = plotRect(col, row);
      const hovered = ui.hoverPlot === i && state.screen === 'play';
      // soil
      ctx.fillStyle = plot.moisture > 0 ? '#6b4423' : '#8a5a33';
      rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.fillStyle = plot.moisture > 0 ? '#5d3a1e' : '#7a4e2b';
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9); ctx.fill();
      // furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 3;
      for (const fy of [r.y + 34, r.y + 66, r.y + 98]) {
        ctx.beginPath(); ctx.moveTo(r.x + 10, fy); ctx.lineTo(r.x + r.w - 10, fy); ctx.stroke();
      }
      // moisture drops
      if (plot.moisture > 0) {
        ctx.font = '15px ' + FONT;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('💧'.repeat(plot.moisture), r.x + 8, r.y + 6);
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = growthStage(plot);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 6, 30, plot.golden, isReady(plot), t);
        if (isReady(plot)) {
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 16, 13, '#fff', 800, 'center');
        } else {
          const left = crop.growDays - plot.growth;
          text(ctx, `${left}d left`, r.x + r.w / 2, r.y + r.h - 12, 11, '#e8dcc8', 700, 'center');
        }
      } else if (plot.pest) {
        ctx.font = '34px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🐞', r.x + r.w / 2, r.y + r.h / 2);
        text(ctx, 'PESTS!', r.x + r.w / 2, r.y + 16, 13, '#ffb703', 800, 'center');
      } else {
        text(ctx, '＋ plant', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255,255,255,0.5)', 700, 'center');
      }
      if (plot.pest && plot.crop) {
        ctx.font = '26px ' + FONT;
        ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.fillText('🐞', r.x + r.w - 6, r.y + 4);
      }
      if (hovered) {
        ctx.strokeStyle = '#ffd94a';
        ctx.lineWidth = 3;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 13); ctx.stroke();
      }
    }
  }
}

function drawHintBar(ctx, state, ui) {
  const h = LAYOUT.hintBar;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, h.x, h.y, h.w, h.h, 10); ctx.fill();
  ctx.strokeStyle = '#e0cfa8';
  ctx.lineWidth = 1.5;
  rr(ctx, h.x, h.y, h.w, h.h, 10); ctx.stroke();
  const msg = state.log[0] || '';
  text(ctx, '💡 ' + msg, h.x + 14, h.y + h.h / 2, 15, '#5d4a2a', 600);
  // End Day button
  const b = LAYOUT.endDayBtn;
  const hover = ui.hoverZone === 'endday';
  ctx.fillStyle = hover ? '#3a6b3f' : '#2e5d33';
  rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, '🌙 End Day', b.x + b.w / 2, b.y + b.h / 2, 17, '#fff', 800, 'center');
}

function panelTitle(ctx, x, y, label) {
  text(ctx, label, x, y, 13, '#8a7a5c', 800);
}

function drawSidebar(ctx, state, ui) {
  const sb = LAYOUT.sidebar;
  // ---- tools: seeds + hand tools ----
  const t = LAYOUT.tools;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, t.x, t.y, t.w, t.h, 14); ctx.fill();
  ctx.strokeStyle = '#e0cfa8'; ctx.lineWidth = 1.5;
  rr(ctx, t.x, t.y, t.w, t.h, 14); ctx.stroke();
  panelTitle(ctx, t.x + 14, t.y + 16, '🌱 SEEDS — click to plant');
  const cardW = 128, cardH = 62, gap = 8;
  CROPS.forEach((crop, i) => {
    const cx = t.x + 14 + (i % 3) * (cardW + gap);
    const cy = t.y + 30 + Math.floor(i / 3) * (cardH + gap);
    const selected = state.tool === crop.id;
    const owned = (state.seeds[crop.id] || 0) > 0;
    ctx.fillStyle = selected ? '#ffe9a8' : owned ? '#ffffff' : '#f0e6d2';
    rr(ctx, cx, cy, cardW, cardH, 10); ctx.fill();
    if (selected) { ctx.strokeStyle = '#e8912d'; ctx.lineWidth = 3; rr(ctx, cx, cy, cardW, cardH, 10); ctx.stroke(); }
    ctx.font = '24px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(crop.emoji, cx + 8, cy + 20);
    text(ctx, crop.name, cx + 38, cy + 14, 14, '#4a3220', 800);
    text(ctx, `${crop.growDays}d · ${crop.sell}🪙`, cx + 38, cy + 32, 12, '#7a6a4f', 600);
    text(ctx, `×${state.seeds[crop.id] || 0}`, cx + 38, cy + 50, 13, owned ? '#2e5d33' : '#c0392b', 800);
    // buy button
    const bx = cx + cardW - 34, by = cy + cardH - 24;
    ctx.fillStyle = '#2e5d33';
    rr(ctx, bx, by, 28, 18, 6); ctx.fill();
    text(ctx, `+${crop.seedCost}🪙`, bx + 14, by + 10, 10, '#fff', 800, 'center');
  });
  // hand tools row
  const tools = [
    { id: 'can', label: '💧 Can', key: 'Q' },
    { id: 'glove', label: '🧤 Harvest', key: 'E' },
    { id: 'hoe', label: '⛏️ Hoe', key: 'X' },
    { id: 'fertilizer', label: `🌱 Fert ×${state.fertilizer}`, key: 'F' },
  ];
  tools.forEach((tool, i) => {
    const bx = t.x + 14 + i * 106;
    const by = t.y + 30 + 2 * (cardH + gap) + 6;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    rr(ctx, bx, by, 98, 30, 9); ctx.fill();
    if (selected) { ctx.strokeStyle = '#e8912d'; ctx.lineWidth = 3; rr(ctx, bx, by, 98, 30, 9); ctx.stroke(); }
    text(ctx, tool.label, bx + 49, by + 16, 13, '#4a3220', 700, 'center');
  });

  // ---- harvest inventory ----
  const hv = LAYOUT.harvest;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, hv.x, hv.y, hv.w, hv.h, 14); ctx.fill();
  ctx.strokeStyle = '#e0cfa8'; ctx.lineWidth = 1.5;
  rr(ctx, hv.x, hv.y, hv.w, hv.h, 14); ctx.stroke();
  panelTitle(ctx, hv.x + 14, hv.y + 16, `🧺 HARVEST — ${state.totalHarvested} picked · ${state.totalEarned}🪙 earned`);
  CROPS.forEach((crop, i) => {
    const cx = hv.x + 14 + i * 70;
    ctx.font = '26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(crop.emoji, cx + 30, hv.y + 52);
    text(ctx, `×${state.harvest[crop.id] || 0}`, cx + 30, hv.y + 88, 14, '#4a3220', 800, 'center');
  });

  // ---- season box ----
  const sbox = LAYOUT.seasonBox;
  const s = season(state);
  const star = CROP_BY_ID[s.star];
  ctx.fillStyle = s.color;
  rr(ctx, sbox.x, sbox.y, sbox.w, sbox.h, 14); ctx.fill();
  text(ctx, `${s.emoji} ${s.name} star: ${star.emoji} ${star.name} ×2 — ${star.sell * 2}🪙`, sbox.x + 16, sbox.y + 22, 15, '#4a3220', 800);
  const tomorrow = state.day < 20 ? weatherInfo(state.forecast[state.day]) : null;
  text(ctx, tomorrow ? `Tomorrow: ${tomorrow.emoji} ${tomorrow.name} — ${tomorrow.note}` : 'Last day of the year — make it count!', sbox.x + 16, sbox.y + 52, 14, '#5d4a2a', 600);
  text(ctx, `Season ${seasonOfDay(state.day) + 1}/4 · Day ${dayInSeason(state.day)}/5 of ${s.name}`, sbox.x + 16, sbox.y + 72, 12, '#7a5a3a', 600);

  // ---- shop ----
  const sh = LAYOUT.shop;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, sh.x, sh.y, sh.w, sh.h, 14); ctx.fill();
  ctx.strokeStyle = '#e0cfa8'; ctx.lineWidth = 1.5;
  rr(ctx, sh.x, sh.y, sh.w, sh.h, 14); ctx.stroke();
  panelTitle(ctx, sh.x + 14, sh.y + 16, '🛒 GARDEN SHOP — upgrades');
  shopItems(state).forEach((item, i) => {
    const bx = sh.x + 14 + i * 140;
    const by = sh.y + 30;
    const afford = state.coins >= item.cost && !item.owned;
    ctx.fillStyle = item.owned ? '#e8f5d8' : afford ? '#ffffff' : '#f0e6d2';
    rr(ctx, bx, by, 132, 88, 10); ctx.fill();
    if (afford) { ctx.strokeStyle = '#2e5d33'; ctx.lineWidth = 2; rr(ctx, bx, by, 132, 88, 10); ctx.stroke(); }
    ctx.font = '26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(item.emoji, bx + 66, by + 22);
    text(ctx, item.name, bx + 66, by + 46, 12, '#4a3220', 800, 'center');
    text(ctx, item.owned ? 'OWNED ✓' : `${item.cost}🪙`, bx + 66, by + 68, 13, item.owned ? '#2e5d33' : '#b7791f', 800, 'center');
  });
}

// ---- overlays ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 45, 25, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function overlayPanel(ctx, x, y, w, h) {
  ctx.fillStyle = '#fff8e7';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#e0cfa8'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
}

function bigButton(ctx, r, label, hover, enabled = true) {
  ctx.fillStyle = !enabled ? '#b9b09a' : hover ? '#3a6b3f' : '#2e5d33';
  rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 20, '#fff', 800, 'center');
}

function drawTitle(ctx, state, ui) {
  dim(ctx);
  overlayPanel(ctx, 340, 130, 600, 540);
  text(ctx, '🌷 Garden Bloom', 640, 200, 52, '#2e5d33', 800, 'center');
  text(ctx, 'Grow a garden through four seasons. Plant, water,', 640, 258, 18, '#5d4a2a', 600, 'center');
  text(ctx, 'harvest — and chase the season’s star crop.', 640, 284, 18, '#5d4a2a', 600, 'center');
  const lines = [
    '🌱  Click a seed, then a bed — water it so it grows at dawn.',
    '💧  Rain waters for free. Sunny days dry the soil out.',
    '🧺  Harvest the same crop in a row to build a combo.',
    '🐞  Hoe away pests before they stop a crop growing.',
    '🪙  20 days, 4 seasons — the star crop pays double.',
  ];
  lines.forEach((l, i) => text(ctx, l, 380, 340 + i * 30, 16, '#4a3220', 600));
  bigButton(ctx, { x: 440, y: 520, w: 400, h: 56 }, '▶  Start Gardening', ui.hoverZone === 'start');
  text(ctx, 'Keys: 1–6 seeds · Q can · E harvest · X hoe · Space end day · P pause', 640, 610, 13, '#8a7a5c', 600, 'center');
  text(ctx, 'An original game — art, sounds and names made for this garden.', 640, 638, 12, '#a89a7c', 600, 'center');
}

function drawPause(ctx, ui) {
  dim(ctx);
  overlayPanel(ctx, 440, 280, 400, 200);
  text(ctx, '⏸️ Paused', 640, 340, 34, '#2e5d33', 800, 'center');
  text(ctx, 'Take a breath — the garden will wait.', 640, 382, 15, '#5d4a2a', 600, 'center');
  bigButton(ctx, { x: 490, y: 410, w: 300, h: 50 }, '▶  Keep Gardening', ui.hoverZone === 'resume');
}

function drawSummary(ctx, state, ui) {
  dim(ctx);
  const sum = state.lastSummary;
  overlayPanel(ctx, 330, 120, 620, 560);
  const seasonChanged = sum && sum.seasonChanged;
  text(ctx, seasonChanged ? `🍂 Day ${sum.day} done — a new season dawns!` : `🌙 Day ${sum.day} complete`, 640, 172, 30, '#2e5d33', 800, 'center');
  if (seasonChanged) {
    const next = SEASONS[seasonOfDay(state.day + 1)];
    text(ctx, `${next.emoji} ${next.name} arrives — ${CROP_BY_ID[next.star].name} pays double now!`, 640, 208, 17, '#b7791f', 800, 'center');
  }
  text(ctx, `Earned today: ${sum ? sum.earned : 0} 🪙   ·   Harvested: ${sum ? sum.harvested : 0}   ·   Coins: ${state.coins} 🪙`, 640, 246, 18, '#5d4a2a', 700, 'center');
  text(ctx, '🛒 Garden Shop', 380, 292, 16, '#2e5d33', 800);
  shopItems(state).forEach((item, i) => {
    const bx = 380 + i * 200;
    const by = 310;
    const afford = state.coins >= item.cost && !item.owned;
    ctx.fillStyle = item.owned ? '#e8f5d8' : afford ? '#ffffff' : '#f0e6d2';
    rr(ctx, bx, by, 188, 116, 12); ctx.fill();
    if (afford) { ctx.strokeStyle = '#2e5d33'; ctx.lineWidth = 2; rr(ctx, bx, by, 188, 116, 12); ctx.stroke(); }
    ctx.font = '30px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(item.emoji, bx + 94, by + 28);
    text(ctx, item.name, bx + 94, by + 58, 14, '#4a3220', 800, 'center');
    text(ctx, item.owned ? 'OWNED ✓' : `${item.cost} 🪙`, bx + 94, by + 82, 14, item.owned ? '#2e5d33' : '#b7791f', 800, 'center');
    text(ctx, item.desc, bx + 94, by + 103, 10, '#8a7a5c', 600, 'center');
  });
  text(ctx, 'Seeds: buy more from the seed cards on the right.', 640, 448, 14, '#8a7a5c', 600, 'center');
  bigButton(ctx, { x: 440, y: 480, w: 400, h: 56 }, `▶  Start Day ${state.day + 1}`, ui.hoverZone === 'nextday');
  text(ctx, 'Tip: water every bed before you sleep — crops only grow when wet.', 640, 566, 13, '#a89a7c', 600, 'center');
}

function drawGameOver(ctx, state, ui) {
  dim(ctx);
  overlayPanel(ctx, 340, 130, 600, 540);
  text(ctx, '🎉 Harvest Festival!', 640, 200, 44, '#2e5d33', 800, 'center');
  text(ctx, 'The year is over — here is your garden’s story.', 640, 246, 17, '#5d4a2a', 600, 'center');
  text(ctx, state.grade, 640, 350, 110, '#e8912d', 800, 'center');
  const gradeWords = { S: 'Legendary Gardener!', A: 'Master Gardener!', B: 'Fine Gardener!', C: 'Growing Gardener!', D: 'A Start — Try Again!' };
  text(ctx, gradeWords[state.grade] || '', 640, 428, 20, '#b7791f', 800, 'center');
  text(ctx, `💰 ${state.totalEarned} coins earned   ·   🧺 ${state.totalHarvested} crops harvested`, 640, 472, 18, '#4a3220', 700, 'center');
  text(ctx, `🔥 Best combo: ${state.bestCombo}×   ·   Best grade: ${state.grade}`, 640, 502, 16, '#5d4a2a', 600, 'center');
  bigButton(ctx, { x: 440, y: 540, w: 400, h: 56 }, '↻  Play Again  (R)', ui.hoverZone === 'restart');
}

// ---- custom cursor: the tool in hand ----

function drawCursor(ctx, state, ui) {
  if (ui.mouseX == null) return;
  const { mouseX: x, mouseY: y } = ui;
  if (state.screen !== 'play') return;
  ctx.save();
  if (state.tool === 'can') {
    drawWateringCan(ctx, x + 8, y + 6, 0.9);
    if (ui.watering) {
      ctx.fillStyle = '#6db7ff';
      for (let i = 0; i < 5; i++) {
        ellipse(ctx, x + 42 + i * 4, y + 26 + (i % 2) * 8, 2.5, 4);
      }
    }
  } else if (CROP_BY_ID[state.tool]) {
    const crop = CROP_BY_ID[state.tool];
    ctx.font = '30px ' + FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(crop.emoji, x + 6, y - 4);
    text(ctx, `×${state.seeds[state.tool] || 0}`, x + 38, y + 8, 14, '#2e5d33', 800);
  } else if (state.tool === 'glove') {
    ctx.font = '30px ' + FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('🧤', x + 6, y - 4);
  } else if (state.tool === 'hoe') {
    ctx.font = '30px ' + FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('⛏️', x + 6, y - 4);
  } else if (state.tool === 'fertilizer') {
    ctx.font = '30px ' + FONT;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('🌱', x + 6, y - 4);
    text(ctx, `×${state.fertilizer}`, x + 38, y + 8, 14, '#2e5d33', 800);
  }
  ctx.restore();
}

// ---- clickable zones (render and input share these) ----

export function computeZones(state) {
  const zones = [];
  const add = (id, r) => zones.push({ id, ...r });
  add('sound', LAYOUT.soundBtn);
  add('pause', LAYOUT.pauseBtn);
  if (state.screen === 'title') {
    add('start', { x: 440, y: 520, w: 400, h: 56 });
    return zones;
  }
  if (state.screen === 'pause') {
    add('resume', { x: 490, y: 410, w: 300, h: 50 });
    return zones;
  }
  if (state.screen === 'summary') {
    shopItems(state).forEach((item, i) => add(`shop:${item.id}`, { x: 380 + i * 200, y: 310, w: 188, h: 116 }));
    add('nextday', { x: 440, y: 480, w: 400, h: 56 });
    return zones;
  }
  if (state.screen === 'over') {
    add('restart', { x: 440, y: 540, w: 400, h: 56 });
    return zones;
  }
  // play screen
  const p = LAYOUT.plots;
  for (let row = 0; row < p.rows; row++) {
    for (let col = 0; col < p.cols; col++) {
      add(`plot:${row * p.cols + col}`, plotRect(col, row));
    }
  }
  const t = LAYOUT.tools;
  const cardW = 128, cardH = 62, gap = 8;
  CROPS.forEach((crop, i) => {
    const cx = t.x + 14 + (i % 3) * (cardW + gap);
    const cy = t.y + 30 + Math.floor(i / 3) * (cardH + gap);
    add(`seed:${crop.id}`, { x: cx, y: cy, w: cardW, h: cardH });
    add(`buy:${crop.id}`, { x: cx + cardW - 34, y: cy + cardH - 24, w: 28, h: 18 });
  });
  const tools = ['can', 'glove', 'hoe', 'fertilizer'];
  tools.forEach((id, i) => {
    add(`tool:${id}`, { x: t.x + 14 + i * 106, y: t.y + 30 + 2 * (cardH + gap) + 6, w: 98, h: 30 });
  });
  const sh = LAYOUT.shop;
  shopItems(state).forEach((item, i) => add(`shop:${item.id}`, { x: sh.x + 14 + i * 140, y: sh.y + 30, w: 132, h: 88 }));
  add('endday', LAYOUT.endDayBtn);
  return zones;
}

export function zoneAt(state, x, y) {
  for (const z of computeZones(state)) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.id;
  }
  return null;
}

// ---- the frame ----

export function drawGame(ctx, state, ui, fx) {
  const t = ui.time;
  // sky / backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#fdf6e3');
  sky.addColorStop(1, '#f3e5c3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // soft sun
  ctx.fillStyle = 'rgba(255, 214, 90, 0.35)';
  ellipse(ctx, 1180, 40, 90, 90);
  drawTopBar(ctx, state, ui);
  drawCalendar(ctx, state);
  drawPlots(ctx, state, ui, t);
  drawSidebar(ctx, state, ui);
  drawHintBar(ctx, state, ui);
  drawFx(ctx, fx);
  if (state.screen === 'title') drawTitle(ctx, state, ui);
  else if (state.screen === 'pause') drawPause(ctx, ui);
  else if (state.screen === 'summary') drawSummary(ctx, state, ui);
  else if (state.screen === 'over') drawGameOver(ctx, state, ui);
  drawCursor(ctx, state, ui);
}
