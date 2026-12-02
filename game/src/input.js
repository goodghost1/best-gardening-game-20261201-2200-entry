// Keyboard and mouse: clicks hit the rects render.js registered, keys pick
// seeds and tools, Space ends the day. Everything routes through the world's
// actions, so a staged screenshot and a human play the same rules.
import { CROP_ORDER, TOOL_ORDER } from './config.js';
import {
  applyTool, buySeeds, createWorld, endDay, refillCan, sellBasket,
} from './world.js';

export function handleClick(world, ui, x, y) {
  // Clickables are registered topmost-last; walk backwards so dialogs win.
  for (let i = ui.clickables.length - 1; i >= 0; i -= 1) {
    const c = ui.clickables[i];
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
      return doAction(world, c.action);
    }
  }
  return false;
}

export function doAction(world, action) {
  switch (action.type) {
    case 'seed':
      world.selectedSeed = action.crop;
      world.tool = 'trowel';
      world.message = `Selected ${action.crop} seeds — click an empty plot to plant.`;
      return true;
    case 'tool':
      world.tool = action.tool;
      world.message = `Tool: ${action.tool}.`;
      return true;
    case 'plot':
      return applyTool(world, action.bed, action.plot);
    case 'endDay':
      return endDay(world);
    case 'sell':
      return sellBasket(world);
    case 'shop':
      world.shopOpen = !world.shopOpen;
      return true;
    case 'closeShop':
      world.shopOpen = false;
      return true;
    case 'buy':
      return buySeeds(world, action.crop, action.count);
    case 'refill':
      return refillCan(world);
    case 'restart':
      return 'restart';
    default:
      return false;
  }
}

export function handleKey(world, key) {
  const k = key.toLowerCase();
  if (world.fairOpen) {
    if (key === 'Enter') return 'restart';
    return false;
  }
  if (world.shopOpen) {
    if (k === 'b' || key === 'Escape') { world.shopOpen = false; return true; }
    return false;
  }
  if (k >= '1' && k <= '6') {
    world.selectedSeed = CROP_ORDER[Number(k) - 1];
    world.tool = 'trowel';
    world.message = `Selected ${world.selectedSeed} seeds — click an empty plot to plant.`;
    return true;
  }
  if (k === 'w') { world.tool = 'can'; return true; }
  if (k === 't') { world.tool = 'trowel'; return true; }
  if (k === 'h') { world.tool = 'basket'; return true; }
  if (k === 's') { world.tool = 'spray'; return true; }
  if (k === 'r') return refillCan(world);
  if (k === 'b') { world.shopOpen = true; return true; }
  if (k === 'v') return sellBasket(world);
  if (key === ' ' || key === 'Enter') return endDay(world);
  if (key === 'Tab') {
    const i = TOOL_ORDER.indexOf(world.tool);
    world.tool = TOOL_ORDER[(i + 1) % TOOL_ORDER.length];
    return true;
  }
  return false;
}

// A fresh world for "Play again" (same seed family, new roll).
export function restartWorld(seed) {
  return createWorld((seed || 1) + 7);
}
