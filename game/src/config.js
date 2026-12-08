// Golden Hour Cup — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Height of the scoreboard bar at the top; the pitch lives below it. */
export const HUD_H = 56;

/** The pitch rectangle, inside the canvas. */
export const PITCH = { x0: 48, y0: 72, x1: 1232, y1: 704 };
export const GOAL = { mouthHalf: 75, depth: 26, post: 5 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A match lasts two minutes of play. */
export const MATCH_SECONDS = 120;

/** Seconds the goal celebration banner stays up before kickoff resumes. */
export const GOAL_PAUSE = 2.4;

export const BALL = {
  r: 9,
  friction: 1.15,
  maxSpeed: 920,
  bounce: 0.62,
};

export const PLAYER = {
  r: 16,
  outfieldSpeed: 252,
  keeperSpeed: 228,
  accel: 1900,
  kickPower: 560,
  aiShootPower: 750,
  kickCooldown: 0.4,
  /** How close the ball must be to be kicked (centre distance). */
  kickReach: 30,
  /** How close the ball must be to count as dribbling contact. */
  touchReach: 26,
};

export const TEAMS = [
  {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#ff7a1a',
    trim: '#fff3e0',
    socks: '#c2410c',
    attacks: 1, // scores in the right-hand goal
  },
  {
    key: 'gulls',
    name: 'Harbor Gulls',
    short: 'GUL',
    shirt: '#14b8a6',
    trim: '#ecfeff',
    socks: '#0f766e',
    attacks: -1, // scores in the left-hand goal
  },
];

/**
 * Kickoff formations: [goalkeeper, defender, defender, midfielder, forward].
 * Foxes line up on the left and attack right; Gulls mirror them.
 */
export const FORMATION = [
  { role: 'gk', x: 92, y: 388, num: 1 },
  { role: 'df', x: 300, y: 216, num: 2 },
  { role: 'df', x: 300, y: 560, num: 3 },
  { role: 'mf', x: 520, y: 388, num: 8 },
  { role: 'fw', x: 700, y: 388, num: 10 },
];

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyBottom: '#ff9a3d',
  stand: '#1c1440',
  crowdA: '#ffd166',
  crowdB: '#ef476f',
  crowdC: '#06d6a0',
  crowdD: '#f8f9fa',
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  board: '#241a4d',
  boardText: '#ffd166',
  hud: 'rgba(16,12,40,0.92)',
  hudText: '#f5f1e6',
  hudMuted: '#b9b3d6',
  ball: '#f8fafc',
  ballMark: '#1e293b',
  shadow: 'rgba(0,0,0,0.28)',
  gold: '#ffd166',
  white: '#ffffff',
  panel: 'rgba(16,12,40,0.82)',
  panelEdge: 'rgba(255,209,102,0.9)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Crowd dots are drawn from this seed so every load paints the same crowd. */
export const CROWD_SEED = 20261207;
