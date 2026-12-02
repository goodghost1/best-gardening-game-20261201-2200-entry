// The painter: every pixel of Sunnybrook Harvest is drawn here from the
// world's state — beds, crops at five growth stages, Mira with her watering
// can, seed and harvest inventories, the season calendar, and the dialogs.
// No images are loaded: plants, tools and the gardener are all drawn shapes.
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, GOAL_KG, SEASONS, TOOL_ORDER, TOOLS,
  TOTAL_DAYS, VIEW_H, VIEW_W, WEATHER,
} from './config.js';
import { growthStage, isFavoured, isRipe, marketPrice, seasonName, seasonTip } from './crops.js';
import { basketKg, basketValue, daysLeft, gardenSummary, goalProgress, seasonIndex } from './world.js';

// Layout of the 1280x800 frame.
const TOP_H = 64;
const LEFT_X = 8;
const LEFT_W = 200;
const GARDEN_X = 224;
const GARDEN_W = 784;
const RIGHT_X = 1016;
const RIGHT_W = 256;
const BOTTOM_Y = 648;

const BED_COLS = 2;
const BED_ROWS = 3;
const BED_GAP_X = 16;
const BED_GAP_Y = 14;
const BED_W = (GARDEN_W - BED_GAP_X) / BED_COLS;
const BED_H = (520 - BED_GAP_Y * (BED_ROWS - 1)) / BED_ROWS;

function bedRect(bed) {
  const col = bed % BED_COLS;
  const row = Math.floor(bed / BED_COLS);
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP_X),
    y: TOP_H + 16 + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

function plotRect(bed, plot) {
  const b = bedRect(bed);
  const inner = 10;
  const pw = (b.w - inner * 2 - 6 * 3) / 4;
  const ph = b.h - 34;
  return { x: b.x + inner + plot * (pw + 6), y: b.y + 26, w: pw, h: ph };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 'normal'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// A small drawn icon for each crop (no emoji: headless fonts may lack them).
export function drawCropIcon(ctx, id, x, y, r) {
  const def = CROPS[id];
  ctx.save();
  ctx.translate(x, y);
  if (id === 'lettuce') {
    ctx.fillStyle = '#5da83c';
    for (const [dx, dy, rr] of [[-r * 0.4, 0, r * 0.55], [r * 0.4, 0, r * 0.55], [0, -r * 0.35, r * 0.6]]) {
      ctx.beginPath(); ctx.arc(dx, dy, rr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === 'carrot') {
    ctx.fillStyle = '#3f7d2c';
    ctx.beginPath(); ctx.moveTo(-r * 0.4, -r); ctx.lineTo(0, -r * 0.2); ctx.lineTo(r * 0.4, -r); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(r * 0.6, -r * 0.2); ctx.lineTo(0, r); ctx.closePath(); ctx.fill();
  } else if (id === 'tomato' || id === 'strawberry') {
    ctx.fillStyle = '#3f7d2c';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(-r * 0.5, -r * 0.3); ctx.lineTo(r * 0.5, -r * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.1, r * 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'sunflower') {
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.45, r * 0.28, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'pumpkin') {
    ctx.fillStyle = def.fruit;
    ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.95, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c25e14';
    ctx.lineWidth = 2;
    for (const dx of [-r * 0.4, 0, r * 0.4]) {
      ctx.beginPath(); ctx.ellipse(dx, r * 0.1, r * 0.22, r * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#3f7d2c';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.quadraticCurveTo(r * 0.2, -r, r * 0.45, -r * 0.85); ctx.stroke();
  }
  ctx.restore();
}

// One plant at its growth stage, drawn inside a plot rect.
function drawPlant(ctx, id, stage, ripe, wilted, x, y, w, h) {
  const def = CROPS[id];
  const cx = x + w / 2;
  const base = y + h - 8;
  const s = Math.min(w, h) / 2;
  ctx.save();
  if (wilted) ctx.globalAlpha = 0.55;
  if (stage === 0) {
    ctx.fillStyle = '#e8d9a8';
    for (const [dx, dy] of [[-6, -2], [5, 2], [0, -6]]) {
      ctx.beginPath(); ctx.arc(cx + dx, base - 6 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = '#3f7d2c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - s * 0.7); ctx.stroke();
    ctx.fillStyle = '#6fbf4a';
    ctx.beginPath(); ctx.ellipse(cx - s * 0.28, base - s * 0.75, s * 0.32, s * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + s * 0.28, base - s * 0.75, s * 0.32, s * 0.16, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    ctx.fillStyle = '#4c9a35';
    for (const [dx, dy, r, a] of [[-s * 0.35, -s * 0.4, s * 0.4, -0.4], [s * 0.35, -s * 0.4, s * 0.4, 0.4], [0, -s * 0.75, s * 0.45, 0]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, base + dy, r, r * 0.62, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#3f7d2c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - s * 0.7); ctx.stroke();
  } else if (stage === 3) {
    ctx.fillStyle = '#4c9a35';
    for (const [dx, dy, r, a] of [[-s * 0.35, -s * 0.35, s * 0.38, -0.4], [s * 0.35, -s * 0.35, s * 0.38, 0.4], [0, -s * 0.65, s * 0.42, 0]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, base + dy, r, r * 0.6, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    for (const [dx, dy] of [[-s * 0.3, -s * 0.95], [s * 0.3, -s * 0.95], [0, -s * 1.15]]) {
      ctx.beginPath(); ctx.arc(cx + dx, base + dy, s * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(cx + dx, base + dy, s * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
    }
  } else {
    ctx.fillStyle = '#3f7d2c';
    for (const [dx, dy, r, a] of [[-s * 0.4, -s * 0.35, s * 0.36, -0.4], [s * 0.4, -s * 0.35, s * 0.36, 0.4], [0, -s * 0.6, s * 0.4, 0]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, base + dy, r, r * 0.6, a, 0, Math.PI * 2); ctx.fill();
    }
    drawCropIcon(ctx, id, cx, base - s * 0.55, s * (id === 'pumpkin' ? 0.55 : 0.42));
    if (ripe) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, base - s * 0.55, s * 0.85, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

// Mira, the gardener: straw hat, apron, and the watering can in her hand.
// When watering, droplets fall from the can toward the plot.
function drawGardener(ctx, world, x, y, tx, ty) {
  const w = world.gardener.watering;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs and apron dress.
  ctx.fillStyle = '#5b7fa6';
  ctx.fillRect(-11, -34, 9, 34);
  ctx.fillRect(2, -34, 9, 34);
  ctx.fillStyle = '#f4e3c2';
  roundRect(ctx, -15, -62, 30, 34, 8);
  ctx.fill();
  // Apron.
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, -11, -56, 22, 28, 6);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -72, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -80, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -82, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c98a2e';
  ctx.fillRect(-10, -86, 20, 4);
  // Arm + watering can, tilted forward toward the beds.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(26, -40); ctx.stroke();
  ctx.save();
  ctx.translate(34, -38);
  ctx.rotate(w > 0 ? -0.5 : -0.15);
  ctx.fillStyle = '#4a90c2';
  roundRect(ctx, -14, -10, 28, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#35719e';
  ctx.fillRect(-14, -13, 28, 5);
  ctx.strokeStyle = '#35719e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(26, -12); ctx.stroke();
  ctx.fillStyle = '#35719e';
  ctx.beginPath(); ctx.arc(27, -13, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Droplets while watering: an arc from the can's spout to the plot.
  if (w > 0 && tx !== undefined) {
    const sx = 60;
    const sy = -50;
    const ex = tx - x;
    const ey = ty - y;
    ctx.fillStyle = '#7ec8f0';
    for (let i = 0; i < 9; i += 1) {
      const t = ((w * 2 + i * 0.11) % 1);
      const px = sx + (ex - sx) * t;
      const py = sy + (ey - sy) * t - Math.sin(Math.PI * t) * 34;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawButton(ctx, ui, x, y, w, h, label, action, enabled) {
  const hover = ui.hover && ui.hover.x >= x && ui.hover.x <= x + w && ui.hover.y >= y && ui.hover.y <= y + h;
  ctx.fillStyle = enabled === false ? '#b9c0b2' : hover ? '#6a9e4f' : '#5b8c3e';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (enabled !== false) ui.clickables.push({ x, y, w, h, action });
}

function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255,252,240,0.94)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#cbb98a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, title, x + 12, y + 16, 13, '#7a5c2e', 'bold');
  ctx.strokeStyle = '#e0d3ae';
  ctx.beginPath(); ctx.moveTo(x + 12, y + 30); ctx.lineTo(x + w - 12, y + 30); ctx.stroke();
}

export function renderFrame(ctx, world, ui) {
  ui.clickables.length = 0;
  const season = SEASONS[seasonIndex(world)];
  const summary = gardenSummary(world);

  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#8fc25e';
  ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H);
  ctx.fillStyle = '#7fb54f';
  for (let i = 0; i < 40; i += 1) {
    const gx = ((i * 173) % VIEW_W);
    const gy = TOP_H + 20 + ((i * 97) % 560);
    ctx.beginPath(); ctx.ellipse(gx, gy, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ---- top bar: title, day, season, weather, coins, goal --------------
  ctx.fillStyle = '#3e5c2a';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  text(ctx, 'SUNNYBROOK HARVEST', 16, 24, 24, '#ffe9a8', 'bold');
  text(ctx, "Mira's 30 days to the Autumn Fair", 16, 48, 13, '#cfe8b0');
  text(ctx, `DAY ${Math.min(world.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 330, 24, 20, '#fff', 'bold');
  text(ctx, `${seasonName(world.day)}  •  ${daysLeft(world)} days left`, 330, 48, 13, '#cfe8b0');
  const wDef = WEATHER[world.weather];
  text(ctx, `${wDef.label} today`, 520, 24, 18, '#fff', 'bold');
  text(ctx, `Next: ${WEATHER[world.forecast[1]].label}, ${WEATHER[world.forecast[2]].label}`, 520, 48, 13, '#cfe8b0');
  text(ctx, `${world.coins} coins`, 700, 24, 20, '#ffd23f', 'bold');
  text(ctx, `earned ${world.totalEarned} total`, 700, 48, 13, '#cfe8b0');
  // Goal bar.
  text(ctx, `FAIR GOAL  ${world.totalHarvestKg} / ${GOAL_KG} kg`, 850, 20, 14, '#fff', 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 850, 32, 220, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 850, 32, 220 * goalProgress(world), 16, 8);
  ctx.fill();
  // Can level.
  text(ctx, `Can ${world.waterLeft}/${CAN_CAPACITY}`, 1100, 24, 15, '#bfe3ff', 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 1100, 38, 120, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7ec8f0';
  roundRect(ctx, 1100, 38, 120 * (world.waterLeft / CAN_CAPACITY), 10, 5);
  ctx.fill();

  // ---- left panel: seeds and tools -------------------------------------
  drawPanel(ctx, LEFT_X, TOP_H + 12, LEFT_W, 300, 'SEED POUCH  (keys 1-6)');
  CROP_ORDER.forEach((id, i) => {
    const y = TOP_H + 52 + i * 42;
    const sel = world.selectedSeed === id;
    const fav = isFavoured(id, world.day);
    if (sel) {
      ctx.fillStyle = '#fff3c4';
      roundRect(ctx, LEFT_X + 6, y - 18, LEFT_W - 12, 38, 7);
      ctx.fill();
    }
    drawCropIcon(ctx, id, LEFT_X + 26, y, 12);
    text(ctx, `${i + 1}  ${CROPS[id].name}${fav ? ' ★' : ''}`, LEFT_X + 46, y - 6, 14, '#3e5c2a', 'bold');
    text(ctx, `${world.seeds[id] || 0} seeds · ${CROPS[id].seedCost}c · ${CROPS[id].growDays}d · ${CROPS[id].yieldKg}kg`, LEFT_X + 46, y + 10, 11, '#6a7a52');
    ui.clickables.push({ x: LEFT_X + 6, y: y - 18, w: LEFT_W - 12, h: 38, action: { type: 'seed', crop: id } });
  });
  drawPanel(ctx, LEFT_X, TOP_H + 324, LEFT_W, 236, 'TOOLS  (click or W/T/H/S)');
  TOOL_ORDER.forEach((id, i) => {
    const y = TOP_H + 364 + i * 46;
    const sel = world.tool === id;
    if (sel) {
      ctx.fillStyle = '#dceecb';
      roundRect(ctx, LEFT_X + 6, y - 18, LEFT_W - 12, 42, 7);
      ctx.fill();
    }
    text(ctx, `${TOOLS[id].key}  ${TOOLS[id].name}`, LEFT_X + 16, y - 6, 14, '#3e5c2a', 'bold');
    text(ctx, TOOLS[id].hint, LEFT_X + 16, y + 11, 10.5, '#6a7a52');
    ui.clickables.push({ x: LEFT_X + 6, y: y - 18, w: LEFT_W - 12, h: 42, action: { type: 'tool', tool: id } });
  });
  text(ctx, 'R = refill can at the tap', LEFT_X + 12, TOP_H + 556, 11, '#5b6b45');

  // ---- garden beds -------------------------------------------------------
  for (let b = 0; b < 6; b += 1) {
    const br = bedRect(b);
    ctx.fillStyle = '#8a5a2e';
    roundRect(ctx, br.x - 4, br.y - 4, br.w + 8, br.h + 8, 10);
    ctx.fill();
    ctx.fillStyle = '#6e4520';
    roundRect(ctx, br.x, br.y, br.w, br.h, 8);
    ctx.fill();
    text(ctx, `BED ${b + 1}`, br.x + 10, br.y + 13, 12, '#e8c96a', 'bold');
    for (let p = 0; p < 4; p += 1) {
      const pr = plotRect(b, p);
      const cell = world.beds[b][p];
      const hover = ui.hover && ui.hover.x >= pr.x && ui.hover.x <= pr.x + pr.w
        && ui.hover.y >= pr.y && ui.hover.y <= pr.y + pr.h;
      ctx.fillStyle = cell.weed ? '#5c7a3a' : cell.water >= (cell.crop ? CROPS[cell.crop].waterNeed : 1) ? '#5a3d22' : '#7a5230';
      roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 7);
      ctx.fill();
      ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(0,0,0,0.25)';
      ctx.lineWidth = hover ? 3 : 1;
      ctx.stroke();
      // Soil dots.
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let d = 0; d < 5; d += 1) {
        ctx.beginPath(); ctx.arc(pr.x + 12 + d * 18, pr.y + pr.h - 12, 2, 0, Math.PI * 2); ctx.fill();
      }
      if (cell.crop) {
        const stage = growthStage(cell.crop, cell.growth);
        drawPlant(ctx, cell.crop, stage, isRipe(cell.crop, cell.growth), cell.wilted, pr.x + 4, pr.y + 4, pr.w - 8, pr.h - 8);
        if (cell.water < CROPS[cell.crop].waterNeed && !isRipe(cell.crop, cell.growth) && cell.dryDays >= 1) {
          text(ctx, 'THIRSTY', pr.x + pr.w / 2, pr.y + 12, 10, '#bfe3ff', 'bold', 'center');
        }
        if (isRipe(cell.crop, cell.growth)) {
          text(ctx, 'RIPE!', pr.x + pr.w / 2, pr.y + 12, 11, '#ffd23f', 'bold', 'center');
        }
        if (cell.wilted) text(ctx, 'WILTED', pr.x + pr.w / 2, pr.y + pr.h - 10, 10, '#ff9a9a', 'bold', 'center');
      } else if (cell.weed) {
        ctx.fillStyle = '#3f7d2c';
        ctx.beginPath(); ctx.ellipse(pr.x + pr.w / 2, pr.y + pr.h / 2, 16, 8, 0.4, 0, Math.PI * 2); ctx.fill();
        text(ctx, 'WEED', pr.x + pr.w / 2, pr.y + 14, 10, '#e8f7d9', 'bold', 'center');
      } else {
        text(ctx, 'empty', pr.x + pr.w / 2, pr.y + pr.h / 2, 11, 'rgba(255,255,255,0.45)', 'normal', 'center');
      }
      if (cell.pest) {
        ctx.fillStyle = '#2b2b2b';
        for (const [dx, dy] of [[-8, -6], [6, 2], [0, -10]]) {
          ctx.beginPath(); ctx.arc(pr.x + pr.w / 2 + dx, pr.y + pr.h / 2 + dy, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        text(ctx, 'APHIDS!', pr.x + pr.w / 2, pr.y + 14, 10, '#ffb3b3', 'bold', 'center');
      }
      ui.clickables.push({ x: pr.x, y: pr.y, w: pr.w, h: pr.h, action: { type: 'plot', bed: b, plot: p } });
    }
  }

  // Mira stands in her corner of the lawn, can in hand; when she waters,
  // droplets arc from the can's spout to the plot she last worked.
  const g = world.gardener;
  const anchor = plotRect(g.bed, g.plot);
  const gx = GARDEN_X + 70;
  const gy = TOP_H + 16 + 3 * BED_H + 2 * BED_GAP_Y + 18;
  drawGardener(ctx, world, gx, gy, anchor.x + anchor.w / 2, anchor.y + anchor.h / 2);
  text(ctx, 'Mira', gx, gy + 14, 11, '#3e5c2a', 'bold', 'center');

  // ---- right panel: calendar, basket, market, goals ---------------------
  drawPanel(ctx, RIGHT_X, TOP_H + 12, RIGHT_W, 172, 'SEASON CALENDAR');
  const calX = RIGHT_X + 12;
  const calY = TOP_H + 52;
  const cellW = 22;
  const cellH = 20;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const s = Math.floor((d - 1) / 10);
    const col = (d - 1) % 10;
    const row = s;
    const x = calX + col * (cellW + 2);
    const y = calY + row * (cellH + 4);
    ctx.fillStyle = ['#bfe3a8', '#ffe9a8', '#f2c184'][s];
    if (d === world.day && !world.over) {
      ctx.strokeStyle = '#c93a2e';
      ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1;
    }
    roundRect(ctx, x, y, cellW, cellH, 4);
    ctx.fill();
    ctx.stroke();
    text(ctx, String(d), x + cellW / 2, y + cellH / 2 + 1, 11, d < world.day ? '#8a8a7a' : '#3e5c2a', d === world.day ? 'bold' : 'normal', 'center');
  }
  text(ctx, 'Spring', calX, calY + 3 * (cellH + 4) + 12, 11, '#3e5c2a', 'bold');
  text(ctx, 'Summer', calX + 80, calY + 3 * (cellH + 4) + 12, 11, '#3e5c2a', 'bold');
  text(ctx, 'Autumn', calX + 160, calY + 3 * (cellH + 4) + 12, 11, '#3e5c2a', 'bold');
  text(ctx, seasonTip(world.day), RIGHT_X + 12, TOP_H + 168, 11, '#6a7a52');

  drawPanel(ctx, RIGHT_X, TOP_H + 196, RIGHT_W, 190, `HARVEST BASKET  (${basketKg(world)} kg)`);
  CROP_ORDER.forEach((id, i) => {
    const y = TOP_H + 236 + i * 24;
    drawCropIcon(ctx, id, RIGHT_X + 26, y, 9);
    text(ctx, CROPS[id].name, RIGHT_X + 44, y, 13, '#3e5c2a', 'bold');
    const price = marketPrice(id, world.day, world.wobble);
    text(ctx, `${world.basket[id]} kg  @ ${price}c`, RIGHT_X + RIGHT_W - 14, y, 13, '#3e5c2a', 'normal', 'right');
  });
  text(ctx, `Basket sells for ${basketValue(world)} coins today`, RIGHT_X + 12, TOP_H + 384 - 8, 11, '#6a7a52');

  drawPanel(ctx, RIGHT_X, TOP_H + 398, RIGHT_W, 162, 'FAIR GOALS');
  const goals = [
    [`Harvest ${GOAL_KG} kg for the Fair`, world.totalHarvestKg >= GOAL_KG, `${world.totalHarvestKg}/${GOAL_KG} kg`],
    ['Plant all 24 plots once', world.stats.planted >= 24, `${Math.min(world.stats.planted, 24)}/24`],
    ['Harvest 10 crops', world.stats.harvested >= 10, `${Math.min(world.stats.harvested, 10)}/10`],
    ['Water 30 times', world.stats.watered >= 30, `${Math.min(world.stats.watered, 30)}/30`],
    ['Clear 5 pests or weeds', world.stats.pestsCleared + world.stats.weedsPulled >= 5, `${Math.min(world.stats.pestsCleared + world.stats.weedsPulled, 5)}/5`],
  ];
  goals.forEach(([label, done, prog], i) => {
    const y = TOP_H + 438 + i * 22;
    ctx.fillStyle = done ? '#5b8c3e' : '#fff';
    ctx.strokeStyle = '#5b8c3e';
    ctx.lineWidth = 1.5;
    roundRect(ctx, RIGHT_X + 12, y - 8, 14, 14, 3);
    ctx.fill();
    ctx.stroke();
    if (done) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(RIGHT_X + 15, y - 1); ctx.lineTo(RIGHT_X + 18, y + 3); ctx.lineTo(RIGHT_X + 24, y - 5); ctx.stroke();
    }
    text(ctx, label, RIGHT_X + 32, y, 11.5, done ? '#5b8c3e' : '#3e5c2a', done ? 'bold' : 'normal');
    text(ctx, prog, RIGHT_X + RIGHT_W - 12, y, 11, '#6a7a52', 'normal', 'right');
  });

  // ---- bottom bar: message, buttons, help -------------------------------
  ctx.fillStyle = '#3e5c2a';
  ctx.fillRect(0, BOTTOM_Y, VIEW_W, VIEW_H - BOTTOM_Y);
  // The message shrinks to fit the space left of the buttons.
  let msgSize = 15;
  ctx.font = `bold ${msgSize}px system-ui, sans-serif`;
  while (msgSize > 11 && ctx.measureText(world.message).width > 600) {
    msgSize -= 1;
    ctx.font = `bold ${msgSize}px system-ui, sans-serif`;
  }
  text(ctx, world.message, 16, BOTTOM_Y + 22, msgSize, '#fff', 'bold');
  const lastLog = world.log[world.log.length - 1] || '';
  text(ctx, lastLog, 16, BOTTOM_Y + 46, 12.5, '#cfe8b0');
  text(ctx, `Planted ${summary.planted} · ripe ${summary.ripe} · watered ${world.stats.watered} · harvested ${world.stats.harvested}`, 16, BOTTOM_Y + 68, 12.5, '#cfe8b0');
  const bw = 150;
  const bh = 40;
  const bx = VIEW_W - 16 - bw;
  drawButton(ctx, ui, bx, BOTTOM_Y + 14, bw, bh, 'END DAY  (Space)', { type: 'endDay' }, !world.over);
  drawButton(ctx, ui, bx - bw - 10, BOTTOM_Y + 14, bw, bh, `SELL ${basketValue(world)}c  (V)`, { type: 'sell' }, basketValue(world) > 0);
  drawButton(ctx, ui, bx - (bw + 10) * 2, BOTTOM_Y + 14, bw, bh, 'SEED SHOP  (B)', { type: 'shop' }, true);
  drawButton(ctx, ui, bx - (bw + 10) * 3, BOTTOM_Y + 14, bw, bh, 'REFILL CAN  (R)', { type: 'refill' }, world.waterLeft < CAN_CAPACITY);
  text(ctx, 'Click a plot to use the selected tool  •  1-6 seeds  •  W/T/H/S tools  •  Space ends the day', 16, BOTTOM_Y + 92, 12, '#9db98a');
  text(ctx, 'Rain waters free  •  Storms bruise ripe crops  •  Aphids eat a day of growth  •  Weeds choke empty plots', 16, BOTTOM_Y + 112, 12, '#9db98a');

  // ---- shop dialog --------------------------------------------------------
  if (world.shopOpen) {
    ctx.fillStyle = 'rgba(20,30,15,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const dx = 340;
    const dy = 130;
    const dw = 600;
    const dh = 480;
    ctx.fillStyle = '#fffdf4';
    roundRect(ctx, dx, dy, dw, dh, 14);
    ctx.fill();
    ctx.strokeStyle = '#cbb98a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'SEED SHOP — Sunnybrook Market', dx + 24, dy + 32, 20, '#3e5c2a', 'bold');
    text(ctx, `You have ${world.coins} coins. ${seasonTip(world.day)}`, dx + 24, dy + 58, 13, '#6a7a52');
    CROP_ORDER.forEach((id, i) => {
      const y = dy + 96 + i * 56;
      drawCropIcon(ctx, id, dx + 44, y, 16);
      text(ctx, CROPS[id].name, dx + 70, y - 8, 15, '#3e5c2a', 'bold');
      text(ctx, `${CROPS[id].growDays} days · ${CROPS[id].yieldKg} kg · ${marketPrice(id, world.day, world.wobble)}c/kg at market${isFavoured(id, world.day) ? ' · SEASON FAVOURITE' : ''}`, dx + 70, y + 12, 12, '#6a7a52');
      drawButton(ctx, ui, dx + dw - 190, y - 18, 80, 34, `+5  ${CROPS[id].seedCost * 5}c`, { type: 'buy', crop: id, count: 5 }, world.coins >= CROPS[id].seedCost * 5);
      drawButton(ctx, ui, dx + dw - 100, y - 18, 76, 34, `+1  ${CROPS[id].seedCost}c`, { type: 'buy', crop: id, count: 1 }, world.coins >= CROPS[id].seedCost);
    });
    drawButton(ctx, ui, dx + dw - 130, dy + dh - 52, 106, 36, 'CLOSE  (B)', { type: 'closeShop' }, true);
  }

  // ---- fair results dialog -------------------------------------------------
  if (world.fairOpen && world.ribbon) {
    ctx.fillStyle = 'rgba(20,30,15,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const dx = 330;
    const dy = 120;
    const dw = 620;
    const dh = 520;
    ctx.fillStyle = '#fffdf4';
    roundRect(ctx, dx, dy, dw, dh, 14);
    ctx.fill();
    ctx.strokeStyle = world.ribbon.colour;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'THE AUTUMN FAIR', dx + dw / 2, dy + 40, 26, '#3e5c2a', 'bold', 'center');
    text(ctx, `Mira brought ${world.totalHarvestKg} kg to the Fair — goal was ${GOAL_KG} kg.`, dx + dw / 2, dy + 74, 15, '#6a7a52', 'normal', 'center');
    ctx.fillStyle = world.ribbon.colour;
    ctx.beginPath(); ctx.arc(dx + dw / 2, dy + 150, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', dx + dw / 2, dy + 152);
    text(ctx, world.ribbon.name, dx + dw / 2, dy + 230, 24, world.ribbon.colour, 'bold', 'center');
    const rows = [
      ['Crops harvested', `${world.stats.harvested}`],
      ['Kilos harvested', `${world.totalHarvestKg} kg`],
      ['Coins earned at market', `${world.totalEarned}c`],
      ['Coins left', `${world.coins}c`],
      ['Pests cleared', `${world.stats.pestsCleared}`],
      ['Weeds pulled', `${world.stats.weedsPulled}`],
      ['Waterings given', `${world.stats.watered}`],
    ];
    rows.forEach(([label, value], i) => {
      const y = dy + 272 + i * 28;
      text(ctx, label, dx + 60, y, 15, '#3e5c2a');
      text(ctx, value, dx + dw - 60, y, 15, '#3e5c2a', 'bold', 'right');
    });
    text(ctx, world.totalHarvestKg >= GOAL_KG
      ? 'The judges taste every pumpkin. Sunnybrook wins the Fair!'
      : 'A good first season. Next spring, the Fair is yours.', dx + dw / 2, dy + dh - 56, 14, '#6a7a52', 'normal', 'center');
    drawButton(ctx, ui, dx + dw / 2 - 90, dy + dh - 44, 180, 36, 'PLAY AGAIN  (Enter)', { type: 'restart' }, true);
  }
}
