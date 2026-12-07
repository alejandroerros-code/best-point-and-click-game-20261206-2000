// The game's rules and state, with no drawing and no browser in it: Mara, the inventory, the
// lamp, the drawer, the gull and the logbook, and the one puzzle that ties them together.
// step() advances one fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates after createWorld
// returns, except the short strings a line of dialogue already owns.

import { FIELD, FLOOR_Y, HOTSPOTS, ITEMS, LINES, WALK } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_FILL = 4;
export const EVENT_LIGHT = 8;
export const EVENT_WIN = 16;
export const EVENT_TALK = 32;

export const ITEM_KEY = 'key';
export const ITEM_OIL = 'oil';
export const ITEM_MATCHES = 'matches';

/** Find a hotspot by id. */
export function hotspotById(id) {
  for (const spot of HOTSPOTS) if (spot.id === id) return spot;
  return null;
}

/** The hotspots that exist right now: matches only once the drawer stands open. */
export function liveHotspots(state) {
  return HOTSPOTS.filter((spot) => spot.id !== 'matches' || state.drawerOpen);
}

export function createWorld(random) {
  const state = {
    mara: { x: 430, y: FLOOR_Y, facing: 1, walking: false, targetX: null, arriveId: null, arriveItem: null },
    inventory: [],
    selected: null,
    drawerOpen: false,
    lampFilled: false,
    lampLit: false,
    readLogbook: false,
    metGull: false,
    line: LINES.intro,
    lineAt: 0,
    elapsed: 0,
    won: false,
    // Rain and the gull's bob, drawn from the seeded stream so a staged frame is stable.
    rain: [],
    gullBob: 0,
  };
  for (let index = 0; index < 60; index += 1) {
    state.rain.push({ x: random() * FIELD.width, y: random() * FIELD.height, speed: 260 + random() * 160, length: 12 + random() * 10 });
  }

  function reset() {
    state.mara.x = 430;
    state.mara.facing = 1;
    state.mara.walking = false;
    state.mara.targetX = null;
    state.mara.arriveId = null;
    state.mara.arriveItem = null;
    state.inventory.length = 0;
    state.selected = null;
    state.drawerOpen = false;
    state.lampFilled = false;
    state.lampLit = false;
    state.readLogbook = false;
    state.metGull = false;
    state.line = LINES.intro;
    state.lineAt = 0;
    state.elapsed = 0;
    state.won = false;
    state.gullBob = 0;
  }

  function has(item) {
    return state.inventory.indexOf(item) !== -1;
  }

  function take(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function drop(item) {
    const index = state.inventory.indexOf(item);
    if (index !== -1) state.inventory.splice(index, 1);
    if (state.selected === item) state.selected = null;
  }

  function say(line) {
    state.line = line;
    state.lineAt = state.elapsed;
  }

  /** The gull's line, which remembers what Mara has done. */
  function gullLine() {
    if (state.lampLit) return LINES.gullLit;
    if (state.lampFilled) return LINES.gullFlame;
    if (has(ITEM_OIL) || state.lampFilled) return LINES.gullOil;
    return LINES.gullStart;
  }

  /**
   * What happens when Mara reaches a hotspot: the puzzle itself. Returns the event flags, so the
   * caller can play a sound or announce it. `item` is the inventory item she carries to it, or
   * null when she just walks over. A carried item is the only one tried: the wrong one earns the
   * hotspot's own hint, never a silent shrug. With nothing carried, the right item is used for
   * her when she holds it.
   */
  function useHotspot(id, item) {
    let events = 0;
    if (id === 'key') {
      if (!has(ITEM_KEY)) {
        take(ITEM_KEY);
        say(LINES.takeKey);
        events |= EVENT_PICKUP;
      } else say({ who: 'Mara', text: 'Already in my satchel.' });
    } else if (id === 'oil') {
      if (!has(ITEM_OIL)) {
        take(ITEM_OIL);
        say(LINES.takeOil);
        events |= EVENT_PICKUP;
      } else say({ who: 'Mara', text: 'Already in my satchel.' });
    } else if (id === 'matches') {
      if (state.drawerOpen && !has(ITEM_MATCHES)) {
        take(ITEM_MATCHES);
        say(LINES.takeMatches);
        events |= EVENT_PICKUP;
      } else if (has(ITEM_MATCHES)) say({ who: 'Mara', text: 'Already in my satchel.' });
    } else if (id === 'logbook') {
      state.readLogbook = true;
      say(LINES.logbook);
      events |= EVENT_TALK;
    } else if (id === 'gull') {
      state.metGull = true;
      say(gullLine());
      events |= EVENT_TALK;
    } else if (id === 'drawer') {
      if (state.drawerOpen) {
        say(LINES.drawerOpen);
      } else if (item === ITEM_KEY || (item === null && has(ITEM_KEY))) {
        state.drawerOpen = true;
        say(LINES.useKeyDrawer);
        events |= EVENT_UNLOCK;
      } else {
        say(LINES.drawerLocked);
      }
    } else if (id === 'lamp') {
      if (state.lampLit) {
        say(LINES.lampLit);
      } else if (!state.lampFilled) {
        if (item === ITEM_OIL || (item === null && has(ITEM_OIL))) {
          state.lampFilled = true;
          drop(ITEM_OIL);
          say(LINES.useOilLamp);
          events |= EVENT_FILL;
        } else {
          say(LINES.lampDry);
        }
      } else if (item === ITEM_MATCHES || (item === null && has(ITEM_MATCHES))) {
        state.lampLit = true;
        state.won = true;
        say(LINES.useMatchesLamp);
        events |= EVENT_LIGHT | EVENT_WIN;
      } else {
        say(LINES.lampFull);
      }
    }
    return events;
  }

  /** Walk Mara to a hotspot, then use it; `item` is the selected inventory item, or null. */
  function goTo(id, item) {
    const spot = hotspotById(id);
    if (spot === null || state.won) return;
    state.mara.targetX = spot.walkTo;
    state.mara.arriveId = id;
    state.mara.arriveItem = item;
    state.mara.walking = true;
  }

  /** Walk Mara to an x on the floor (arrow keys), with no hotspot waiting at the end. */
  function walkTo(x) {
    if (state.won) return;
    state.mara.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
    state.mara.arriveId = null;
    state.mara.arriveItem = null;
    state.mara.walking = true;
  }

  function step(dt) {
    state.elapsed += dt;
    state.gullBob = Math.sin(state.elapsed * 1.4) * 3;
    for (const drop of state.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.25 * dt;
      if (drop.y > FIELD.height) {
        drop.y = -20;
        drop.x = 60 + random() * (FIELD.width - 40);
      }
    }
    const mara = state.mara;
    if (!mara.walking || mara.targetX === null) return 0;
    const distance = mara.targetX - mara.x;
    if (Math.abs(distance) <= WALK.arrive) {
      mara.x = mara.targetX;
      mara.walking = false;
      mara.targetX = null;
      if (mara.arriveId !== null) {
        const id = mara.arriveId;
        const item = mara.arriveItem;
        mara.arriveId = null;
        mara.arriveItem = null;
        return useHotspot(id, item);
      }
      return 0;
    }
    const stepSize = WALK.speed * dt;
    mara.facing = distance > 0 ? 1 : -1;
    mara.x += Math.sign(distance) * Math.min(stepSize, Math.abs(distance));
    return 0;
  }

  return { state, reset, has, take, drop, say, gullLine, useHotspot, goTo, walkTo, step, liveHotspots: () => liveHotspots(state) };
}
