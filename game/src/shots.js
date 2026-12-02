// Screenshot staging: each named shot plays the real rules forward from a
// fresh world for a fixed number of days, steered by a simple gardener
// policy (harvest ripe, water thirsty, plant the season's favourites in
// empty beds, sell when the basket is heavy), so the frame is what a real
// run looks like at that moment — never minute zero, never a mock. The
// cover is Day 27 of Autumn: every bed full at mixed stages, the can in
// hand mid-water, the basket heavy, the Fair three days away.
import { CROP_ORDER, CROPS } from './config.js';
import { isFavoured, isRipe } from './crops.js';
import { applyTool, buySeeds, createWorld, endDay, gardenSummary, sellBasket } from './world.js';

const SHOT_DAYS = {
  cover: 26,    // play 26 days, show Day 27 — the dense late garden
  planting: 2,  // play 2 days, show Day 3 of Spring — beds half planted
  summer: 13,   // play 13 days, show Day 14 of Summer — harvest rush
  fair: 30,     // play the whole season, show the Fair results
};

// One day of the policy gardener: harvest, water, plant, tidy, sell.
function playOneDay(world) {
  // 1. Harvest everything ripe.
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop && isRipe(cell.crop, cell.growth)) {
        world.tool = 'basket';
        applyTool(world, b, p);
      }
    }
  }
  // 2. Clear pests and weeds.
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const cell = world.beds[b][p];
      if (cell.pest || cell.weed) {
        world.tool = 'spray';
        applyTool(world, b, p);
      }
    }
  }
  // 3. Water thirsty crops — but the can holds only 10 splashes a day,
  // so the gardener waters the crops closest to ripe first and lets the
  // rest wait. No mid-day refill: the tap is a morning job, like the game.
  const thirsty = [];
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop && cell.water < CROPS[cell.crop].waterNeed) {
        thirsty.push({ b, p, frac: cell.growth / CROPS[cell.crop].growDays });
      }
    }
  }
  thirsty.sort((a, z) => z.frac - a.frac);
  for (const t of thirsty) {
    if (world.waterLeft <= 0) break;
    const cell = world.beds[t.b][t.p];
    while (cell.water < CROPS[cell.crop].waterNeed && world.waterLeft > 0) {
      world.tool = 'can';
      if (!applyTool(world, t.b, t.p)) break;
    }
  }
  // 4. Plant a few empty plots each day — never all at once, so the beds
  // stay staggered and the garden always shows several growth stages.
  // The crop rotates through the book, favouring the season's picks.
  const daysLeft = 30 - world.day;
  // Late in the season only a couple of quick crops still have time.
  const plantCap = daysLeft <= 4 ? 2 : 5;
  let plantedToday = 0;
  for (let b = 0; b < 6 && plantedToday < plantCap; b += 1) {
    for (let p = 0; p < 4 && plantedToday < plantCap; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop || cell.weed) continue;
      const candidates = CROP_ORDER
        .filter((id) => CROPS[id].growDays <= daysLeft)
        .sort((a, c) => (isFavoured(c, world.day) ? 1 : 0) - (isFavoured(a, world.day) ? 1 : 0)
          || CROPS[c].growDays - CROPS[a].growDays);
      if (!candidates.length) continue;
      const choice = candidates[(world.day + b + p) % candidates.length];
      if (!choice) continue;
      if ((world.seeds[choice] || 0) <= 0) {
        if (world.coins >= CROPS[choice].seedCost * 5) buySeeds(world, choice, 5);
        else continue;
      }
      world.selectedSeed = choice;
      world.tool = 'trowel';
      if (applyTool(world, b, p)) plantedToday += 1;
    }
  }
  // 5. Sell a heavy basket — but keep the late harvest for the Fair, so
  // the final days show a full basket instead of an empty one.
  let kg = 0;
  CROP_ORDER.forEach((id) => { kg += world.basket[id]; });
  if (kg >= 12 && world.day < 24) sellBasket(world);
  endDay(world);
}

// A ripening day: water only, no harvest, no new seed — the beds advance
// one day together, so every growth stage shows at once.
function playRipeningDay(world) {
  const thirsty = [];
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop && cell.water < CROPS[cell.crop].waterNeed) {
        thirsty.push({ b, p, frac: cell.growth / CROPS[cell.crop].growDays });
      }
    }
  }
  thirsty.sort((a, z) => z.frac - a.frac);
  for (const t of thirsty) {
    if (world.waterLeft <= 0) break;
    const cell = world.beds[t.b][t.p];
    while (cell.water < CROPS[cell.crop].waterNeed && world.waterLeft > 0) {
      world.tool = 'can';
      if (!applyTool(world, t.b, t.p)) break;
    }
  }
  endDay(world);
}

// Stage `name` on a fresh world and return it ready to paint.
export function stageShot(name, seed) {
  const world = createWorld(seed || 1);
  const days = SHOT_DAYS[name] ?? SHOT_DAYS.cover;
  if (name === 'cover') {
    for (let d = 0; d < days - 1; d += 1) playOneDay(world);
    playRipeningDay(world);
  } else {
    for (let d = 0; d < days; d += 1) playOneDay(world);
  }
  if (name === 'planting') {
    // Spring planting: shop open, trowel in hand, beds half sown.
    world.shopOpen = true;
    world.tool = 'trowel';
    world.gardener.watering = 0;
    world.selectedSeed = 'tomato';
    world.message = 'Spring Day 3 — the shop has fresh seed. Plant the favourites first!';
  } else if (name === 'summer') {
    world.tool = 'basket';
    world.gardener.watering = 0;
    world.message = 'Summer Day 14 — pumpkins are ripe and the basket is heavy. Sell before the storm!';
  } else if (name === 'fair') {
    world.tool = 'can';
    world.gardener.watering = 0;
    // Fair dialog is already open (endDay past 30 opens it).
  } else {
    // Cover: Autumn Day 27, can in hand, watering the last thirsty bed.
    // The final day is a ripening day — water, no harvest, no new seed —
    // so the beds show every stage at once instead of fresh sowings.
    world.tool = 'can';
    world.gardener.watering = 0.6;
    world.message = `Autumn Day 27 — Fair in 3 days! ${world.totalHarvestKg} kg banked, beds still growing.`;
  }
  return world;
}

export function shotSummary(world) {
  const s = gardenSummary(world);
  return `day ${world.day} planted ${s.planted} ripe ${s.ripe} stages ${s.byStage.join('/')} ` +
    `harvest ${world.totalHarvestKg}kg coins ${world.coins} basket ${world.basket.tomato + world.basket.pumpkin + world.basket.carrot}kg`;
}
