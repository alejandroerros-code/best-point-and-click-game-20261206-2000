// The Keeper's Lamp — every tuning number, colour, hotspot and line of dialogue in one
// place. The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Mara's walk speed in logical pixels per second, and how close she must stand to use a spot. */
export const WALK = { speed: 380, arrive: 14 };

/** The floor line Mara walks on, and where her feet rest. */
export const FLOOR_Y = 560;

export const PALETTE = {
  backdrop: '#141a24',
  wall: '#2e3d4e',
  wallDark: '#24303e',
  wainscot: '#1d2836',
  floor: '#6b4a2f',
  floorDark: '#54371f',
  floorLine: '#4a2f1a',
  wood: '#5a3a22',
  woodDark: '#452a18',
  brass: '#c9a227',
  brassDark: '#8a6d1c',
  brassLight: '#e8c94a',
  glass: '#bfe3ea',
  glassDark: '#7fa8b5',
  skyTop: '#3b2f5e',
  skyMid: '#8a4a6b',
  skyLow: '#e08a4e',
  sea: '#1d2f45',
  seaLight: '#3a5a7a',
  rain: '#9fb8c8',
  parchment: '#f2e3c0',
  parchmentDark: '#d9c49a',
  ink: '#2b2118',
  coat: '#e8b93c',
  coatDark: '#b98f22',
  skin: '#e8b98f',
  hair: '#4a2f1a',
  gull: '#f4f6f8',
  gullGrey: '#c8ccd2',
  beak: '#e08a2e',
  lampGlow: '#ffd76a',
  beam: 'rgba(255, 215, 106, 0.28)',
  label: '#eef1f5',
  muted: '#9aa5b5',
  panel: '#1d2836',
  panelEdge: '#3a4a5e',
  slot: '#2a3547',
  slotEdge: '#4a5a72',
  highlight: '#ffd76a',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The three inventory items, in the order their slots fill. */
export const ITEMS = {
  key: { name: 'Brass Key', blurb: 'Cold as the sea. It must fit the drawer.' },
  oil: { name: 'Oil Can', blurb: 'Half full of lamp oil. Heavy, and it sloshes.' },
  matches: { name: 'Matches', blurb: 'Dry matches. One strike and the lamp will wake.' },
};

/**
 * The hotspots: what the eye can click. Each has a label, a hit box (in logical pixels), the
 * floor x Mara walks to before she uses it, and the order Tab cycles them in. The matches
 * hotspot only exists once the drawer is open (see world.js).
 */
export const HOTSPOTS = [
  { id: 'lamp', label: 'Great Lamp', x: 545, y: 130, width: 190, height: 250, walkTo: 640 },
  { id: 'key', label: 'Brass Key', x: 150, y: 250, width: 70, height: 90, walkTo: 185 },
  { id: 'logbook', label: 'Logbook', x: 300, y: 430, width: 110, height: 60, walkTo: 355 },
  { id: 'drawer', label: 'Locked Drawer', x: 215, y: 480, width: 130, height: 70, walkTo: 280 },
  { id: 'oil', label: 'Oil Can', x: 990, y: 380, width: 80, height: 90, walkTo: 1030 },
  { id: 'gull', label: 'Gull', x: 1040, y: 170, width: 90, height: 80, walkTo: 1000 },
  { id: 'matches', label: 'Box of Matches', x: 240, y: 470, width: 80, height: 50, walkTo: 280 },
];

/** Where the dialogue bar and the inventory strip sit. */
export const DIALOGUE = { x: 40, y: 566, width: 1200, height: 74 };
export const INVENTORY = { x: 40, y: 650, width: 1200, height: 58, slots: 3, slot: 46, gap: 14 };

/** Every line anyone says, keyed by the moment it is said. */
export const LINES = {
  intro: { who: 'Mara', text: 'Storm’s coming, and the great lamp is still dark. Oil first — then a flame.' },
  lampDry: { who: 'Mara', text: 'Dark and dry. It needs oil first — and then a flame.' },
  lampFull: { who: 'Mara', text: 'Full of oil, but no flame. I need something to strike.' },
  lampFilled: { who: 'Mara', text: 'The lamp gurgles as the oil runs in. Now it needs a flame.' },
  lampLit: { who: 'Mara', text: 'There she burns! The light is lit — the ships will find the shore.' },
  takeKey: { who: 'Mara', text: 'A brass key, cold as the sea. It must fit the drawer.' },
  takeOil: { who: 'Mara', text: 'Half full of lamp oil. Heavy, and it sloshes.' },
  takeMatches: { who: 'Mara', text: 'Dry matches. One strike and the lamp will wake.' },
  drawerLocked: { who: 'Mara', text: 'Locked tight. The key must be somewhere in this room.' },
  drawerOpen: { who: 'Mara', text: 'The key turns. Inside: a box of matches.' },
  logbook: { who: 'Logbook', text: '“Lamp drinks before it burns. Oil first, then flame.” — the old keeper’s hand.' },
  gullStart: { who: 'Gull', text: 'The gull eyes you. “Storm’s coming, keeper. The lamp’s still dark.”' },
  gullOil: { who: 'Gull', text: '“Oil, good. A lamp drinks before it burns.” The gull shuffles closer.' },
  gullFlame: { who: 'Gull', text: '“A flame now, and the sea will see us.” The gull puffs its chest.' },
  gullLit: { who: 'Gull', text: '“There she burns! The ships will find the shore tonight.”' },
  wrongUse: { who: 'Mara', text: 'That won’t work here.' },
  useKeyDrawer: { who: 'Mara', text: 'The key turns. Inside: a box of matches.' },
  useOilLamp: { who: 'Mara', text: 'The lamp gurgles as the oil runs in. Now it needs a flame.' },
  useMatchesLamp: { who: 'Mara', text: 'One strike — the wick catches. The lamp wakes.' },
  walkHint: { who: '', text: 'Click a glowing spot to walk over and use it. Click an item, then a spot, to use it there.' },
};

/** The title screen and the ending, word for word. */
export const TITLE = {
  name: 'The Keeper’s Lamp',
  tag: 'A point-and-click tale in one room',
  prompt: 'Click to begin',
  controls: 'Mouse to walk and use · Tab to choose a spot · Enter to use it · Esc to pause',
};

export const ENDING = {
  title: 'The light is lit.',
  text: 'The beam sweeps the black sea — a ship turns toward home.',
  prompt: 'Click to play again',
};
