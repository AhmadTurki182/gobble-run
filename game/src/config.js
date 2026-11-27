// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, where the farmyard ends and the barn begins, and where the kitchen begins. */
export const STAGES = [
  { name: 'FARMYARD', until: 300, speed: 340 },
  { name: 'BARN', until: 650, speed: 400 },
  { name: 'KITCHEN', until: 1000, speed: 460 },
];
export const ESCAPE_DISTANCE = 1000;

export const TURKEY = {
  x: 300,
  minX: 90,
  maxX: 560,
  width: 76,
  height: 58,
  runSpeed: 300,
  jumpVelocity: -1000,
  airJumpVelocity: -920,
  gravity: 2200,
  duckHeight: 34,
};

export const FARMER = {
  startGap: 170,
  stumbleLoss: 62,
  recoverPerSecond: 9,
  catchGap: 0,
};

export const LIVES = 3;

export const HAZARD = {
  hayWidth: 74,
  hayHeight: 52,
  fenceWidth: 46,
  fenceHeight: 66,
  ovenWidth: 72,
  ovenHeight: 80,
  pumpkinRadius: 26,
  knifeWidth: 26,
  knifeHeight: 64,
  knifeFallSpeed: 300,
  swingLength: 167,
};

export const CORN = {
  width: 30,
  height: 34,
  points: 25,
  goldenPoints: 100,
};

/** Seconds of play before hazards get denser, and the cap. */
export const DIFFICULTY = { rampSeconds: 45, max: 2.2 };

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fc9a4a',
  skyLow: '#f2824f',
  sun: '#ffe9a8',
  hillFar: '#b0713a',
  hillNear: '#8a5a2e',
  ground: '#7a4a22',
  groundTop: '#a06a35',
  grass: '#c98a3d',
  barn: '#8c3b2e',
  barnRoof: '#5e2a22',
  fence: '#6b4423',
  tree: '#5d7a2a',
  treeDark: '#46611f',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#c96a2e', '#e8a33c', '#a0522d', '#d2691e'],
  turkeyHead: '#e8e4da',
  turkeyBeak: '#e8862e',
  turkeyWattle: '#d63c2f',
  turkeyLeg: '#e8862e',
  farmerSkin: '#e8b98a',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2e4a6e',
  farmerHat: '#d9b23c',
  farmerHatBand: '#7a4a26',
  ovenBody: '#4a4a52',
  ovenDoor: '#2a2a30',
  ovenFire: '#ff9a1f',
  ovenGlow: '#ffb347',
  knifeBlade: '#d7dce4',
  knifeHandle: '#5e3a1e',
  corn: '#f2c94c',
  cornHusk: '#5d8a2a',
  goldCorn: '#ffe066',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff6e8',
  muted: '#e8c9a0',
  danger: '#ff4d3d',
  heart: '#ff5a6e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
