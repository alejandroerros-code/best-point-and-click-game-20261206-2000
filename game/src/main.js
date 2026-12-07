// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and the ending. A click walks Mara to the spot
// she can reach and uses it; an inventory item, clicked first, is carried to the spot instead.
// Tab cycles the hotspots, Enter uses the one in focus, the arrow keys walk Mara by hand.
//
// ?seed=N fixes the rain and the gull's bob. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FILL, EVENT_LIGHT, EVENT_PICKUP, EVENT_TALK, EVENT_UNLOCK, EVENT_WIN } from './world.js';
import { ACTION_CYCLE, ACTION_PAUSE, ACTION_USE, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

/** Which hotspot the pointer is over, in logical coordinates — or null. Later hotspots win an
 * overlap: the matches sit on the open drawer, so they must answer before it does. */
function hotspotAt(x, y) {
  const spots = world.liveHotspots();
  for (let index = spots.length - 1; index >= 0; index -= 1) {
    const spot = spots[index];
    if (x >= spot.x && x <= spot.x + spot.width && y >= spot.y && y <= spot.y + spot.height) return spot.id;
  }
  return null;
}

/** Which inventory slot the pointer is over — or -1. */
function slotAt(x, y) {
  const bar = { x: 40, y: 650, width: 1200, height: 58 };
  if (y < bar.y || y > bar.y + bar.height) return -1;
  for (let slot = 0; slot < 3; slot += 1) {
    const sx = bar.x + 110 + slot * (46 + 14);
    if (x >= sx && x <= sx + 46) return slot;
  }
  return -1;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.hoverId ?? null, scene.focusId ?? null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let focusIndex = -1;
  let lastLine = null;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    focusIndex = -1;
    screen = SCREEN_PLAY;
    announce('The Keeper’s Lamp. Click a glowing spot to walk over and use it.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    announce('The light is lit. The ships will find the shore.');
  }

  function playEvent(events) {
    if (events & EVENT_LIGHT) sound.light();
    else if (events & EVENT_FILL) sound.fill();
    else if (events & EVENT_UNLOCK) sound.unlock();
    else if (events & EVENT_PICKUP) sound.pickup();
    else if (events & EVENT_TALK) sound.talk();
    if (events & EVENT_WIN) endGame();
  }

  /** Use the focused hotspot (Tab + Enter), or the one nearest Mara. */
  function useFocused() {
    const spots = world.liveHotspots();
    if (spots.length === 0) return;
    if (focusIndex < 0 || focusIndex >= spots.length) focusIndex = 0;
    const spot = spots[focusIndex];
    sound.wake();
    world.goTo(spot.id, world.state.selected);
    world.state.selected = null;
  }

  function handleClick(click) {
    sound.wake();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const slot = slotAt(click.x, click.y);
    if (slot !== -1) {
      const item = world.state.inventory[slot];
      if (item !== undefined) {
        world.state.selected = world.state.selected === item ? null : item;
        announce(world.state.selected === null ? 'Put it away.' : `Carrying the ${item}. Click a spot to use it there.`);
      }
      return;
    }
    const id = hotspotAt(click.x, click.y);
    if (id !== null) {
      world.goTo(id, world.state.selected);
      world.state.selected = null;
      return;
    }
    // Anywhere else on the floor: walk there.
    if (click.y >= 480) world.walkTo(click.x);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
      if (actions & ACTION_USE) startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_CYCLE) {
      const spots = world.liveHotspots();
      focusIndex = spots.length === 0 ? -1 : (focusIndex + 1) % spots.length;
      if (focusIndex >= 0) announce(`${spots[focusIndex].label}. Press Enter to use it.`);
    } else if (actions & ACTION_USE) {
      useFocused();
    }
  }

  function step() {
    const direction = input.direction();
    if (direction !== 0 && !world.state.mara.walking) {
      world.walkTo(world.state.mara.x + direction * 120);
    }
    const events = world.step(STEP);
    // Every line is announced when it is said — not only the ones that raise an event.
    // The line goes first, so a win (or a pause) can still have the last word.
    if (world.state.line !== lastLine) {
      lastLine = world.state.line;
      announce(world.state.line.text);
    }
    if (events !== 0) playEvent(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const click = input.takeClick();
    if (click !== null) handleClick(click);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title screen still breathes: the rain falls and the gull bobs behind the card.
      if (screen === SCREEN_TITLE) world.step(STEP);
    }
    const pointer = input.pointer();
    const hoverId = screen === SCREEN_PLAY && pointer.inside ? hotspotAt(pointer.x, pointer.y) : null;
    const spots = world.liveHotspots();
    const focusId = screen === SCREEN_PLAY && focusIndex >= 0 && focusIndex < spots.length ? spots[focusIndex].id : null;
    canvas.style.cursor = world.state.selected !== null ? 'crosshair' : hoverId !== null || focusId !== null ? 'pointer' : 'default';
    renderer.draw(world.state, screen, hoverId, focusId);
  }

  // Leaving the tab pauses a running game rather than letting the storm roll on unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Keeper’s Lamp. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
