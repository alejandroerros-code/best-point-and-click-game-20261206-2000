// The screenshot scenes behind ?shot=start|play|end. Each one sets the world to a fixed,
// hand-built state — no simulation, no clock — so the frame is what the game really looks like
// at that moment and the same seed always gives the same frame.
//
//   start: the title card over the room, Mara by the desk, the gull watching.
//   play:  mid-puzzle — the key and the oil can in the satchel, the gull mid-hint, the lamp
//          still dark, the drawer still locked.
//   end:   the lamp lit, its beam sweeping the sea, the ending line in the dialogue bar.

import { LINES } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function stageStart(world) {
  world.reset();
  world.state.mara.x = 430;
  world.state.mara.facing = 1;
  world.state.elapsed = 1.2;
  world.state.line = LINES.intro;
  return { screen: SCREEN_TITLE };
}

function stagePlay(world) {
  world.reset();
  world.state.mara.x = 640;
  world.state.mara.facing = -1;
  world.state.elapsed = 2.4;
  world.state.inventory.push('key', 'oil');
  world.state.line = LINES.gullOil;
  world.state.metGull = true;
  return { screen: SCREEN_PLAY, hoverId: 'drawer', focusId: null };
}

function stageEnd(world) {
  world.reset();
  world.state.mara.x = 700;
  world.state.mara.facing = 1;
  world.state.elapsed = 3.0;
  world.state.inventory.push('key', 'oil', 'matches');
  world.state.drawerOpen = true;
  world.state.lampFilled = true;
  world.state.lampLit = true;
  world.state.won = true;
  world.state.line = LINES.lampLit;
  return { screen: SCREEN_WIN };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw and, for the play scene, the hotspot to highlight.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
