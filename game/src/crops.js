// Crop knowledge: growth stages, season favour, and market value.
// Kept apart from the garden state so the rules can be read in one place.
import { CROPS, SEASONS, STAGES } from './config.js';

export function cropDef(id) {
  return CROPS[id];
}

// 0..4 stage index from watered growth days; stage 4 is ripe.
export function growthStage(cropId, growth) {
  const def = CROPS[cropId];
  const frac = Math.min(1, growth / def.growDays);
  let stage = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (frac >= STAGES[i].at) stage = i;
  }
  return stage;
}

export function stageLabel(cropId, growth) {
  return STAGES[growthStage(cropId, growth)].label;
}

export function isRipe(cropId, growth) {
  return growth >= CROPS[cropId].growDays;
}

// The season the day belongs to (0 Spring, 1 Summer, 2 Autumn).
export function seasonOf(day) {
  if (day <= 10) return 0;
  if (day <= 20) return 1;
  return 2;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function isFavoured(cropId, day) {
  return SEASONS[seasonOf(day)].favoured.includes(cropId);
}

// Coins per kilo at today's market: base value, 1.5x in its favoured
// season, with a small daily wobble so selling on the right day matters.
export function marketPrice(cropId, day, wobble) {
  const def = CROPS[cropId];
  const base = isFavoured(cropId, day) ? def.value * SEASONS[seasonOf(day)].bonus : def.value;
  return Math.max(1, Math.round(base * (1 + (wobble || 0))));
}

// A one-line market tip for the panel: which crop the season rewards.
export function seasonTip(day) {
  const s = SEASONS[seasonOf(day)];
  const names = s.favoured.map((id) => CROPS[id].name).join(' + ');
  return `${s.name} favours ${names} (x${s.bonus} value)`;
}
