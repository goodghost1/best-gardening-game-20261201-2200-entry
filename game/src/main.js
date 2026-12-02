// Boot and loop: load the canvas, build the world (or stage a screenshot
// when ?shot= is on the URL), and repaint every animation frame. The
// watering-can droplets and harvest flash decay here, so the gardener's
// motion is visible in play and frozen mid-splash in a staged shot.
import { VIEW_H, VIEW_W } from './config.js';
import { sfx } from './audio.js';
import { createWorld } from './world.js';
import { renderFrame } from './render.js';
import { doAction, handleClick, handleKey, restartWorld } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let world = shotName ? stageShot(shotName, seed) : createWorld(seed);
const ui = { hover: { x: -1, y: -1 }, clickables: [] };

function announce() {
  if (status) {
    status.textContent = `Day ${world.day} of 30. ${world.totalHarvestKg} kilograms harvested. ${world.coins} coins. ${world.message}`;
  }
}

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  ui.hover = toCanvas(event);
});

canvas.addEventListener('click', (event) => {
  const at = toCanvas(event);
  const before = { tool: world.tool, day: world.day, coins: world.coins };
  const result = handleClick(world, ui, at.x, at.y);
  if (result === 'restart') {
    world = restartWorld(world.seed);
    announce();
    return;
  }
  if (result) {
    if (world.tool === 'can' || before.tool === 'can') sfx.water();
    if (before.coins !== world.coins && world.coins > before.coins) sfx.coin();
    announce();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') event.preventDefault();
  if (event.key === 'm' || event.key === 'M') return;
  const result = handleKey(world, event.key);
  if (result === 'restart') {
    world = restartWorld(world.seed);
  } else if (result) {
    if (event.key === ' ') sfx.bell();
    announce();
  }
});

document.addEventListener('visibilitychange', () => {
  // Nothing to pause: the garden only grows when a day ends.
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // Decay the gardener's motion so droplets fall and flashes fade — except
  // in the staged cover shot, where the splash is held mid-air for the frame.
  if (shotName !== 'cover' && world.gardener.watering > 0) world.gardener.watering = Math.max(0, world.gardener.watering - dt * 1.2);
  if (world.gardener.harvestFlash > 0) world.gardener.harvestFlash = Math.max(0, world.gardener.harvestFlash - dt * 2);
  renderFrame(ctx, world, ui);
  if (!shotName) requestAnimationFrame(frame);
}
renderFrame(ctx, world, ui);
announce();
requestAnimationFrame(frame);
