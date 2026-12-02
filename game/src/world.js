// The garden's state and rules: 6 beds of 4 plots, 30 days, coins, seeds,
// harvest, weather, pests and weeds, and the day-end step that grows it all.
// No drawing here — render.js reads this state and paints it.
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, GOAL_KG, PEST_CHANCE, SEASONS,
  START_COINS, TOTAL_DAYS, WEATHER, WEED_CHANCE, WILT_DAYS,
} from './config.js';
import { growthStage, isFavoured, isRipe, marketPrice, seasonOf } from './crops.js';
import { makeRng, rollWeather } from './random.js';

export const BED_COUNT = 6;
export const PLOTS_PER_BED = 4;

export function newPlot() {
  return {
    crop: null,      // crop id or null when empty
    growth: 0,       // watered days of growth so far
    water: 0,        // waterings given today
    dryDays: 0,      // waterless days in a row
    pest: false,     // aphids eating this plot
    weed: false,     // weeds choking this plot
    wilted: false,   // true once dryDays reaches WILT_DAYS
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed || 1);
  const world = {
    seed: seed || 1,
    rng,
    day: 1,
    coins: START_COINS,
    // Seeds on hand: enough to plant the first beds, then the shop.
    seeds: { lettuce: 6, carrot: 4, tomato: 4, strawberry: 2, sunflower: 2, pumpkin: 2 },
    selectedSeed: 'tomato',
    tool: 'can',
    waterLeft: CAN_CAPACITY,
    beds: [],
    // Harvest basket, kilos per crop, sold for coins at market price.
    basket: { lettuce: 0, carrot: 0, tomato: 0, strawberry: 0, sunflower: 0, pumpkin: 0 },
    totalHarvestKg: 0,
    totalEarned: 0,
    weather: 'sunny',
    forecast: ['sunny', 'cloudy', 'rain'],
    wobble: 0,
    log: ['Welcome to Sunnybrook! Plant, water, harvest — 60 kg by the Fair.'],
    message: 'Mira: first bed, first seed. The Fair is 30 days away.',
    shopOpen: false,
    fairOpen: false,
    over: false,
    ribbon: null,
    // The gardener stands beside the plot she last worked, can in hand.
    gardener: { bed: 0, plot: 0, watering: 0, harvestFlash: 0 },
    stats: { planted: 0, watered: 0, harvested: 0, pestsCleared: 0, weedsPulled: 0 },
  };
  for (let b = 0; b < BED_COUNT; b += 1) {
    const bed = [];
    for (let p = 0; p < PLOTS_PER_BED; p += 1) bed.push(newPlot());
    world.beds.push(bed);
  }
  // Roll the opening forecast from the seed so every game differs a little.
  world.forecast = [rollWeather(rng), rollWeather(rng), rollWeather(rng)];
  world.weather = world.forecast[0];
  return world;
}

export function seasonIndex(world) {
  return seasonOf(world.day);
}

export function daysLeft(world) {
  return TOTAL_DAYS - world.day + 1;
}

export function goalProgress(world) {
  return Math.min(1, world.totalHarvestKg / GOAL_KG);
}

export function basketKg(world) {
  return CROP_ORDER.reduce((sum, id) => sum + world.basket[id], 0);
}

export function basketValue(world) {
  return Math.round(CROP_ORDER.reduce(
    (sum, id) => sum + world.basket[id] * marketPrice(id, world.day, world.wobble),
    0,
  ));
}

export function plotAt(world, bed, plot) {
  return world.beds[bed][plot];
}

// ---- player actions: each returns true when it did something ----------

export function plantSeed(world, bed, plot) {
  const cell = plotAt(world, bed, plot);
  if (cell.crop || cell.weed) return false;
  const id = world.selectedSeed;
  if ((world.seeds[id] || 0) <= 0) {
    world.message = `No ${CROPS[id].name} seeds left — buy more at the shop (B).`;
    return false;
  }
  world.seeds[id] -= 1;
  cell.crop = id;
  cell.growth = 0;
  cell.water = 0;
  cell.dryDays = 0;
  world.stats.planted += 1;
  world.gardener.bed = bed;
  world.gardener.plot = plot;
  world.message = `Planted ${CROPS[id].name} in bed ${bed + 1}. Water it today!`;
  return true;
}

export function waterPlot(world, bed, plot) {
  const cell = plotAt(world, bed, plot);
  if (world.waterLeft <= 0) {
    world.message = 'The can is empty — refill it at the tap (R).';
    return false;
  }
  if (!cell.crop) {
    world.message = 'Nothing planted here yet — water a growing crop.';
    return false;
  }
  if (cell.water >= CROPS[cell.crop].waterNeed) {
    world.message = 'That crop has drunk enough for today.';
    return false;
  }
  world.waterLeft -= 1;
  cell.water += 1;
  cell.dryDays = 0;
  cell.wilted = false; // a drink revives a wilted crop, though lost growth stays lost
  world.stats.watered += 1;
  world.gardener.bed = bed;
  world.gardener.plot = plot;
  world.gardener.watering = 1;
  world.message = `Watered the ${CROPS[cell.crop].name} — ${world.waterLeft} splashes left in the can.`;
  return true;
}

export function harvestPlot(world, bed, plot) {
  const cell = plotAt(world, bed, plot);
  if (!cell.crop || !isRipe(cell.crop, cell.growth)) return false;
  const id = cell.crop;
  const kg = CROPS[id].yieldKg * (isFavoured(id, world.day) ? 1.5 : 1);
  world.basket[id] += kg;
  world.totalHarvestKg += kg;
  world.stats.harvested += 1;
  world.gardener.bed = bed;
  world.gardener.plot = plot;
  world.gardener.harvestFlash = 1;
  world.beds[bed][plot] = newPlot();
  world.message = `Harvested ${kg} kg of ${CROPS[id].name}! Basket: ${basketKg(world)} kg.`;
  if (world.totalHarvestKg >= GOAL_KG && !world.over) {
    world.log.push(`Goal reached — ${world.totalHarvestKg} kg for the Fair!`);
  }
  return true;
}

export function clearPest(world, bed, plot) {
  const cell = plotAt(world, bed, plot);
  if (cell.pest) {
    cell.pest = false;
    world.stats.pestsCleared += 1;
    world.message = 'Aphids shooed away. The crop can breathe again.';
    return true;
  }
  if (cell.weed) {
    cell.weed = false;
    world.stats.weedsPulled += 1;
    world.message = 'Weed pulled. The bed is tidy again.';
    return true;
  }
  return false;
}

export function refillCan(world) {
  if (world.waterLeft >= CAN_CAPACITY) return false;
  world.waterLeft = CAN_CAPACITY;
  world.message = 'Can refilled at the tap — 10 splashes ready.';
  return true;
}

export function buySeeds(world, cropId, count) {
  const cost = CROPS[cropId].seedCost * count;
  if (world.coins < cost) {
    world.message = `Not enough coins for ${count}× ${CROPS[cropId].name} seeds (${cost}c). Sell harvest first.`;
    return false;
  }
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + count;
  world.message = `Bought ${count}× ${CROPS[cropId].name} seeds for ${cost} coins.`;
  return true;
}

export function sellBasket(world) {
  const value = basketValue(world);
  if (value <= 0) {
    world.message = 'The basket is empty — harvest something ripe first.';
    return false;
  }
  world.coins += value;
  world.totalEarned += value;
  const kg = basketKg(world);
  CROP_ORDER.forEach((id) => { world.basket[id] = 0; });
  world.message = `Sold ${kg} kg at market for ${value} coins. The Fair fund grows!`;
  world.log.push(`Day ${world.day}: sold ${kg} kg for ${value} coins.`);
  return true;
}

export function applyTool(world, bed, plot) {
  if (world.over || world.fairOpen) return false;
  if (world.tool === 'can') return waterPlot(world, bed, plot);
  if (world.tool === 'trowel') return plantSeed(world, bed, plot);
  if (world.tool === 'basket') return harvestPlot(world, bed, plot);
  if (world.tool === 'spray') return clearPest(world, bed, plot);
  return false;
}

// ---- the day-end step: growth, weather, pests, weeds, market ----------

export function endDay(world) {
  if (world.over) return false;
  const rng = world.rng;
  const rain = world.weather === 'rain' || world.weather === 'storm';
  let grew = 0;
  let wilted = 0;
  let bruised = 0;
  for (let b = 0; b < BED_COUNT; b += 1) {
    for (let p = 0; p < PLOTS_PER_BED; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop) {
        const need = CROPS[cell.crop].waterNeed;
        const watered = rain || cell.water >= need;
        if (cell.pest) {
          // Aphids eat the day's growth.
        } else if (watered) {
          cell.growth += 1;
          cell.dryDays = 0;
          cell.wilted = false;
          grew += 1;
        } else {
          cell.dryDays += 1;
          if (cell.dryDays >= WILT_DAYS && !cell.wilted) {
            cell.wilted = true;
            wilted += 1;
          }
        }
        if (world.weather === 'storm' && isRipe(cell.crop, cell.growth) && rng() < 0.25) {
          // Storm bruises a ripe crop back a day.
          cell.growth = Math.max(0, cell.growth - 1);
          bruised += 1;
        }
        cell.water = 0;
      } else if (!cell.weed && rng() < WEED_CHANCE) {
        cell.weed = true;
      }
      if (cell.crop && !cell.pest && growthStage(cell.crop, cell.growth) >= 2 && rng() < PEST_CHANCE) {
        cell.pest = true;
      }
    }
  }
  // Wilted crops lose a day of growth each morning they stay thirsty.
  for (let b = 0; b < BED_COUNT; b += 1) {
    for (let p = 0; p < PLOTS_PER_BED; p += 1) {
      const cell = world.beds[b][p];
      if (cell.crop && cell.wilted && cell.dryDays >= WILT_DAYS) cell.growth = Math.max(0, cell.growth - 1);
    }
  }
  world.wobble = (rng() - 0.5) * 0.3;
  world.forecast.shift();
  world.forecast.push(rollWeather(rng));
  world.weather = world.forecast[0];
  world.waterLeft = CAN_CAPACITY; // a fresh can each morning
  world.day += 1;
  const bits = [`${grew} crops grew`];
  if (wilted) bits.push(`${wilted} wilted`);
  if (bruised) bits.push(`${bruised} bruised in the storm`);
  world.log.push(`Day ${world.day - 1} ends: ${bits.join(', ')}. ${WEATHER[world.weather].note}`);
  world.message = `Day ${world.day} — ${SEASONS[seasonOf(world.day)].name}. ${WEATHER[world.weather].note}`;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.fairOpen = true;
    world.ribbon = ribbonFor(world.totalHarvestKg);
    world.message = `The Autumn Fair! ${world.totalHarvestKg} kg harvested — ${world.ribbon.name}.`;
    world.log.push(`Fair day: ${world.totalHarvestKg} kg, ${world.coins} coins — ${world.ribbon.name}.`);
  }
  return true;
}

export function ribbonFor(kg) {
  if (kg >= 60) return { minKg: 60, name: 'GOLD RIBBON', colour: '#d4a017' };
  if (kg >= 45) return { minKg: 45, name: 'SILVER RIBBON', colour: '#8a94a6' };
  if (kg >= 30) return { minKg: 30, name: 'BRONZE RIBBON', colour: '#b0703c' };
  return { minKg: 0, name: 'GREEN THUMB', colour: '#5da83c' };
}

// A quick summary for the HUD and for shot staging checks.
export function gardenSummary(world) {
  let planted = 0;
  let ripe = 0;
  const byStage = [0, 0, 0, 0, 0];
  for (const bed of world.beds) {
    for (const cell of bed) {
      if (!cell.crop) continue;
      planted += 1;
      const s = growthStage(cell.crop, cell.growth);
      byStage[s] += 1;
      if (isRipe(cell.crop, cell.growth)) ripe += 1;
    }
  }
  return { planted, ripe, byStage };
}
