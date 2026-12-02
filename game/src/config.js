// Sunnybrook Harvest — configuration: the garden's numbers, all in one place.
// A complete original gardening game: Mira has 30 days, across Spring, Summer
// and Autumn, to harvest 60 kg for the Autumn Fair. Every crop pays off on a
// different schedule, water and soil carry between days, and each season
// rewards two crops above the rest, so what to plant now is a real choice.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const SEASONS = [
  { name: 'Spring', days: 10, sky: ['#bfe3ff', '#e8f7d9'], favoured: ['lettuce', 'strawberry'], bonus: 1.5 },
  { name: 'Summer', days: 10, sky: ['#ffe9a8', '#fff3c4'], favoured: ['tomato', 'sunflower'], bonus: 1.5 },
  { name: 'Autumn', days: 10, sky: ['#ffd9a0', '#ffe8c9'], favoured: ['pumpkin', 'carrot'], bonus: 1.5 },
];
export const TOTAL_DAYS = 30;
export const GOAL_KG = 60;
export const START_COINS = 40;

// Crops: growDays is watered days to ripen; yieldKg is the harvest;
// value is coins per kg at market; waterNeed is how many waterings the
// plot wants before it can grow that day (1 = thirsty, 2 = very thirsty).
export const CROPS = {
  lettuce:    { name: 'Lettuce',    icon: '🥬', seedCost: 2, growDays: 3, yieldKg: 1, value: 4, waterNeed: 1, colour: '#5da83c', fruit: '#8fce5a' },
  carrot:     { name: 'Carrot',     icon: '🥕', seedCost: 3, growDays: 4, yieldKg: 2, value: 5, waterNeed: 1, colour: '#e07b39', fruit: '#ff9a4d' },
  tomato:     { name: 'Tomato',     icon: '🍅', seedCost: 4, growDays: 5, yieldKg: 2, value: 6, waterNeed: 2, colour: '#c93a2e', fruit: '#ff5a45' },
  strawberry: { name: 'Strawberry', icon: '🍓', seedCost: 5, growDays: 6, yieldKg: 2, value: 9, waterNeed: 2, colour: '#d6336c', fruit: '#ff4d6d' },
  sunflower:  { name: 'Sunflower',  icon: '🌻', seedCost: 4, growDays: 7, yieldKg: 2, value: 7, waterNeed: 1, colour: '#e9a13b', fruit: '#ffd23f' },
  pumpkin:    { name: 'Pumpkin',    icon: '🎃', seedCost: 6, growDays: 9, yieldKg: 4, value: 6, waterNeed: 2, colour: '#d96c1e', fruit: '#ff8c2e' },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'strawberry', 'sunflower', 'pumpkin'];

// Growth stages, shown as a fraction of growDays reached.
export const STAGES = [
  { at: 0.0, label: 'seed' },
  { at: 0.25, label: 'sprout' },
  { at: 0.5, label: 'leafy' },
  { at: 0.75, label: 'flowering' },
  { at: 1.0, label: 'ripe' },
];

export const TOOLS = {
  can:      { name: 'Watering can', key: 'W', hint: 'click a plot to water it' },
  trowel:   { name: 'Trowel', key: 'T', hint: 'click an empty plot to plant' },
  basket:   { name: 'Basket', key: 'H', hint: 'click a ripe crop to harvest' },
  spray:    { name: 'Bug spray', key: 'S', hint: 'click a pest to clear it' },
};
export const TOOL_ORDER = ['can', 'trowel', 'basket', 'spray'];

export const CAN_CAPACITY = 10; // waterings before the can runs dry
export const PEST_CHANCE = 0.10; // per plot per day, when crops are leafy+
export const WEED_CHANCE = 0.08; // per empty plot per day
export const WILT_DAYS = 2; // waterless days in a row before a crop wilts

// Weather: what the sky does, and what it does to the garden.
export const WEATHER = {
  sunny:  { label: 'Sunny',  icon: '☀️', waterFree: false, note: 'Soil dries fast today.' },
  rain:   { label: 'Rain',   icon: '🌧️', waterFree: true,  note: 'Rain waters every bed for free.' },
  cloudy: { label: 'Cloudy', icon: '☁️', waterFree: false, note: 'Kind light, steady growth.' },
  storm:  { label: 'Storm',  icon: '⛈️', waterFree: true,  note: 'Wild wind — ripe crops may bruise.' },
};

// Fair ribbons, awarded at the end of Day 30 by kilos harvested.
export const RIBBONS = [
  { minKg: 60, name: 'GOLD RIBBON', colour: '#d4a017' },
  { minKg: 45, name: 'SILVER RIBBON', colour: '#8a94a6' },
  { minKg: 30, name: 'BRONZE RIBBON', colour: '#b0703c' },
  { minKg: 0, name: 'GREEN THUMB', colour: '#5da83c' },
];
