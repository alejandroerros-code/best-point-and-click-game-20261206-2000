// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop colour.
// Flat vector art, painted in code: a dusk lamp room, the great lamp, Mara, the gull, and the
// panels. Text that holds a number is rebuilt only when the number changes, so a frame
// allocates nothing.

import { DIALOGUE, ENDING, FIELD, FONT, INVENTORY, ITEMS, PALETTE, TITLE, UI_FONT } from './config.js';
import { liveHotspots } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';

/** The windows: two arches the storm shows through. */
const WINDOWS = [
  { x: 60, y: 60, width: 360, height: 380, radius: 90 },
  { x: 860, y: 60, width: 360, height: 380, radius: 90 },
];

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.arcTo(x + width, y, x + width, y + radius, radius);
  context.lineTo(x + width, y + height - radius);
  context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  context.lineTo(x + radius, y + height);
  context.arcTo(x, y + height, x, y + height - radius, radius);
  context.lineTo(x, y + radius);
  context.arcTo(x, y, x + radius, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font = FONT) {
    const key = `${size}:${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Split a line into as many lines as fit `maxWidth` at this size and font. */
  function wrap(value, maxWidth, size, font = FONT) {
    const key = `${size}:${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    const words = value.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const next = current === '' ? word : `${current} ${word}`;
      if (context.measureText(next).width <= maxWidth || current === '') current = next;
      else {
        lines.push(current);
        current = word;
      }
    }
    if (current !== '') lines.push(current);
    return lines;
  }

  function ellipse(cx, cy, rx, ry) {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function archPath(window) {
    const { x, y, width, height, radius } = window;
    context.beginPath();
    context.moveTo(x, y + height);
    context.lineTo(x, y + radius);
    context.arc(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5);
    context.lineTo(x + width - radius, y);
    context.arc(x + width - radius, y + radius, radius, Math.PI * 1.5, Math.PI * 2);
    context.lineTo(x + width, y + height);
    context.closePath();
  }

  function drawWindows(state) {
    for (const window of WINDOWS) {
      // The dusk sky, the sea, the storm — clipped to the arch.
      context.save();
      archPath(window);
      context.clip();
      const sky = context.createLinearGradient(0, window.y, 0, window.y + window.height);
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(0.8, PALETTE.skyLow);
      sky.addColorStop(1, PALETTE.sea);
      context.fillStyle = sky;
      context.fillRect(window.x, window.y, window.width, window.height);
      // Storm clouds.
      context.fillStyle = '#241d3a';
      ellipse(window.x + 90, window.y + 70, 110, 34);
      ellipse(window.x + 240, window.y + 110, 130, 30);
      ellipse(window.x + 170, window.y + 45, 90, 26);
      // The sea and its white lines.
      context.fillStyle = PALETTE.sea;
      context.fillRect(window.x, window.y + window.height - 110, window.width, 110);
      context.strokeStyle = PALETTE.seaLight;
      context.lineWidth = 2;
      for (let index = 0; index < 4; index += 1) {
        const waveY = window.y + window.height - 88 + index * 24;
        context.beginPath();
        context.moveTo(window.x + 14 + index * 30, waveY);
        context.quadraticCurveTo(window.x + 120 + index * 40, waveY - 8, window.x + 220 + index * 30, waveY);
        context.quadraticCurveTo(window.x + 300, waveY + 6, window.x + window.width - 16, waveY);
        context.stroke();
      }
      // Rain, falling inside the glass.
      context.strokeStyle = PALETTE.rain;
      context.lineWidth = 1.5;
      context.globalAlpha = 0.55;
      for (const drop of state.rain) {
        if (drop.x < window.x || drop.x > window.x + window.width || drop.y < window.y || drop.y > window.y + window.height) continue;
        context.beginPath();
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x - 3, drop.y + drop.length);
        context.stroke();
      }
      context.globalAlpha = 1;
      context.restore();
      // The brass frame and the mullions.
      context.strokeStyle = PALETTE.brassDark;
      context.lineWidth = 8;
      archPath(window);
      context.stroke();
      context.strokeStyle = PALETTE.brassDark;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(window.x + window.width / 2, window.y + 6);
      context.lineTo(window.x + window.width / 2, window.y + window.height);
      context.moveTo(window.x, window.y + window.height * 0.55);
      context.lineTo(window.x + window.width, window.y + window.height * 0.55);
      context.stroke();
    }
  }

  function drawLamp(state) {
    const cx = 640;
    const lit = state.lampLit;
    const filled = state.lampFilled;
    // The glow, before the lamp itself, so it sits behind the glass.
    if (lit) {
      const glow = context.createRadialGradient(cx, 265, 10, cx, 265, 260);
      glow.addColorStop(0, 'rgba(255, 215, 106, 0.55)');
      glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
      context.fillStyle = glow;
      context.fillRect(cx - 260, 5, 520, 520);
      // The beam, sweeping the sea: a translucent wedge out of the right window.
      const angle = -0.5 + (Math.sin(state.elapsed * 0.35) + 1) * 0.35;
      context.save();
      context.translate(cx, 265);
      context.rotate(angle);
      context.fillStyle = PALETTE.beam;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(560, -46);
      context.lineTo(560, 46);
      context.closePath();
      context.fill();
      context.restore();
    }
    // Pedestal and dome, in brass.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(cx - 26, 380, 52, 14);
    context.fillStyle = PALETTE.brass;
    context.fillRect(cx - 16, 330, 32, 52);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(cx - 70, 322, 140, 10);
    // The glass house.
    context.fillStyle = lit ? '#ffe9a8' : PALETTE.glass;
    roundRect(context, cx - 62, 150, 124, 172, 18);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 6;
    roundRect(context, cx - 62, 150, 124, 172, 18);
    context.stroke();
    // The frame bars.
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, 150);
    context.lineTo(cx, 322);
    context.moveTo(cx - 62, 236);
    context.lineTo(cx + 62, 236);
    context.stroke();
    // The wick — a flame when lit, a dark stub when not.
    if (lit) {
      context.fillStyle = '#ff9d2e';
      context.beginPath();
      context.moveTo(cx, 238);
      context.quadraticCurveTo(cx - 14, 268, cx, 292);
      context.quadraticCurveTo(cx + 14, 268, cx, 238);
      context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.moveTo(cx, 258);
      context.quadraticCurveTo(cx - 7, 274, cx, 288);
      context.quadraticCurveTo(cx + 7, 274, cx, 258);
      context.fill();
    } else {
      context.fillStyle = filled ? '#3a2a12' : '#22303e';
      context.fillRect(cx - 6, 272, 12, 22);
      if (filled) {
        context.fillStyle = '#2a1f0c';
        ellipse(cx, 296, 22, 6);
      }
    }
    // The dome cap.
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.moveTo(cx - 70, 150);
    context.quadraticCurveTo(cx, 96, cx + 70, 150);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(cx - 5, 92, 10, 18);
  }

  function drawDesk(state) {
    // The desk the logbook and the drawer live on.
    context.fillStyle = PALETTE.wood;
    context.fillRect(180, 470, 260, 18);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(195, 488, 16, 72);
    context.fillRect(408, 488, 16, 72);
    // The drawer: shut, or open with the matches showing.
    context.fillStyle = state.drawerOpen ? PALETTE.woodDark : PALETTE.wood;
    context.fillRect(215, 488, 130, 62);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.strokeRect(215, 488, 130, 62);
    if (state.drawerOpen) {
      context.fillStyle = '#3a2412';
      context.fillRect(222, 494, 116, 18);
      if (state.inventory.indexOf('matches') === -1) drawMatchesIcon(282, 520, 1);
    } else {
      context.fillStyle = PALETTE.brass;
      ellipse(280, 519, 12, 7);
      context.fillStyle = PALETTE.brassDark;
      context.fillRect(276, 516, 8, 6);
    }
    // The logbook, cream pages with a red spine.
    context.fillStyle = '#7a2e2e';
    context.fillRect(300, 438, 110, 34);
    context.fillStyle = PALETTE.parchment;
    context.fillRect(306, 442, 98, 26);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 1;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.moveTo(314, 450 + index * 7);
      context.lineTo(396, 450 + index * 7);
      context.stroke();
    }
  }

  function drawShelf(state) {
    // The plank the oil can stands on.
    context.fillStyle = PALETTE.wood;
    context.fillRect(960, 470, 150, 12);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(975, 482, 10, 20);
    context.fillRect(1085, 482, 10, 20);
    if (state.inventory.indexOf('oil') === -1) drawOilIcon(1030, 420, 1.4);
  }

  function drawKeyHook(state) {
    // The brass key, hanging on its hook — gone once Mara takes it.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(182, 250, 6, 14);
    if (state.inventory.indexOf('key') === -1) drawKeyIcon(185, 300, 1.2);
  }

  function drawKeyIcon(cx, cy, scale) {
    context.save();
    context.translate(cx, cy);
    context.scale(scale, scale);
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(0, -12, 10, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(0, -2);
    context.lineTo(0, 22);
    context.moveTo(0, 12);
    context.lineTo(10, 12);
    context.moveTo(0, 20);
    context.lineTo(8, 20);
    context.stroke();
    context.restore();
  }

  function drawOilIcon(cx, cy, scale) {
    context.save();
    context.translate(cx, cy);
    context.scale(scale, scale);
    context.fillStyle = '#7a2e2e';
    roundRect(context, -18, -14, 36, 30, 6);
    context.fill();
    context.fillStyle = '#5a1f1f';
    context.fillRect(-18, 12, 36, 4);
    context.strokeStyle = '#5a1f1f';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(14, -8);
    context.lineTo(26, -22);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.fillRect(-4, -20, 10, 8);
    context.restore();
  }

  function drawMatchesIcon(cx, cy, scale) {
    context.save();
    context.translate(cx, cy);
    context.scale(scale, scale);
    context.fillStyle = '#3a5a8a';
    roundRect(context, -18, -10, 36, 22, 3);
    context.fill();
    context.fillStyle = PALETTE.parchment;
    context.fillRect(-14, -6, 28, 14);
    context.strokeStyle = '#8a6d1c';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-10, 0);
    context.lineTo(10, 0);
    context.moveTo(-6, -4);
    context.lineTo(6, -4);
    context.stroke();
    context.restore();
  }

  function drawGull(state) {
    const bob = state.gullBob;
    const x = 1085;
    const y = 205 + bob;
    // Perched on the right sill.
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 8, y + 26);
    context.lineTo(x - 8, y + 34);
    context.moveTo(x + 8, y + 26);
    context.lineTo(x + 8, y + 34);
    context.stroke();
    context.fillStyle = PALETTE.gull;
    ellipse(x, y, 26, 20);
    context.fillStyle = PALETTE.gullGrey;
    ellipse(x - 4, y - 2, 18, 11);
    // Head, beak, eye.
    context.fillStyle = PALETTE.gull;
    context.beginPath();
    context.arc(x + 20, y - 16, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(x + 28, y - 18);
    context.lineTo(x + 42, y - 13);
    context.lineTo(x + 28, y - 10);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.ink;
    ellipse(x + 24, y - 18, 2, 2);
  }

  function drawMara(state) {
    const mara = state.mara;
    const x = mara.x;
    const feet = mara.y;
    const bob = mara.walking ? Math.sin(state.elapsed * 14) * 2 : 0;
    const facing = mara.facing;
    // Legs, stepping when she walks.
    context.fillStyle = '#2b2118';
    const step = mara.walking ? Math.sin(state.elapsed * 14) * 6 : 0;
    context.fillRect(x - 12 + step, feet - 34, 10, 34);
    context.fillRect(x + 2 - step, feet - 34, 10, 34);
    // The yellow oilskin coat, her silhouette.
    context.fillStyle = PALETTE.coat;
    context.beginPath();
    context.moveTo(x - 26, feet - 32);
    context.lineTo(x - 18, feet - 108);
    context.lineTo(x + 18, feet - 108);
    context.lineTo(x + 26, feet - 32);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.coatDark;
    context.fillRect(x - 26, feet - 40, 52, 6);
    // Arms.
    context.fillStyle = PALETTE.coatDark;
    context.fillRect(x - 30, feet - 100, 9, 52);
    context.fillRect(x + 21, feet - 100, 9, 52);
    // Head and the sou'wester hat.
    context.fillStyle = PALETTE.skin;
    context.beginPath();
    context.arc(x, feet - 122 + bob, 16, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.coatDark;
    context.beginPath();
    context.arc(x, feet - 128 + bob, 17, Math.PI, Math.PI * 2);
    context.fill();
    context.fillRect(x - 24, feet - 130 + bob, 48, 7);
    // A face that reads from either side: one eye, turned to where she walks.
    context.fillStyle = PALETTE.ink;
    ellipse(x + facing * 7, feet - 124 + bob, 2, 2);
  }

  function drawFloor() {
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 560, FIELD.width, 160);
    context.strokeStyle = PALETTE.floorLine;
    context.lineWidth = 2;
    for (let index = 0; index < 6; index += 1) {
      const y = 588 + index * 24;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
      context.stroke();
    }
    context.strokeStyle = PALETTE.floorDark;
    for (let index = 0; index < 9; index += 1) {
      const x = 90 + index * 140;
      context.beginPath();
      context.moveTo(x, 560);
      context.lineTo(x - 30, 720);
      context.stroke();
    }
  }

  function drawHotspotHighlights(state, hoverId, focusId) {
    for (const spot of liveHotspots(state)) {
      const active = spot.id === hoverId || spot.id === focusId;
      if (!active) continue;
      context.save();
      context.strokeStyle = PALETTE.highlight;
      context.lineWidth = 3;
      context.globalAlpha = 0.9;
      context.setLineDash([8, 6]);
      context.lineDashOffset = -state.elapsed * 12;
      roundRect(context, spot.x - 6, spot.y - 6, spot.width + 12, spot.height + 12, 12);
      context.stroke();
      context.restore();
      // Its name, in a small pill above it.
      const label = spot.label;
      context.font = `600 15px ${UI_FONT}`;
      const width = context.measureText(label).width + 20;
      const lx = Math.max(8, Math.min(FIELD.width - width - 8, spot.x + spot.width / 2 - width / 2));
      const ly = Math.max(8, spot.y - 30);
      context.fillStyle = 'rgba(20, 26, 36, 0.9)';
      roundRect(context, lx, ly, width, 24, 12);
      context.fill();
      text(label, lx + width / 2, ly + 17, 15, PALETTE.label, 'center', UI_FONT);
    }
  }

  function drawDialogue(state) {
    const line = state.line;
    context.fillStyle = PALETTE.parchment;
    roundRect(context, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.parchmentDark;
    context.lineWidth = 2;
    roundRect(context, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 10);
    context.stroke();
    if (line.who !== '') text(`${line.who}:`, DIALOGUE.x + 18, DIALOGUE.y + 26, 16, '#7a2e2e', 'left');
    const lines = wrap(line.text, DIALOGUE.width - (line.who !== '' ? 130 : 36), 17);
    for (let index = 0; index < Math.min(lines.length, 2); index += 1) {
      text(lines[index], DIALOGUE.x + (line.who !== '' ? 112 : 18), DIALOGUE.y + 26 + index * 22, 17, PALETTE.ink, 'left');
    }
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(context, INVENTORY.x, INVENTORY.y, INVENTORY.width, INVENTORY.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, INVENTORY.x, INVENTORY.y, INVENTORY.width, INVENTORY.height, 10);
    context.stroke();
    text('Satchel', INVENTORY.x + 18, INVENTORY.y + 37, 16, PALETTE.muted, 'left', UI_FONT);
    for (let slot = 0; slot < INVENTORY.slots; slot += 1) {
      const sx = INVENTORY.x + 110 + slot * (INVENTORY.slot + INVENTORY.gap);
      const sy = INVENTORY.y + 6;
      context.fillStyle = PALETTE.slot;
      roundRect(context, sx, sy, INVENTORY.slot, INVENTORY.slot, 8);
      context.fill();
      context.strokeStyle = state.selected !== null && state.inventory[slot] === state.selected ? PALETTE.highlight : PALETTE.slotEdge;
      context.lineWidth = state.selected !== null && state.inventory[slot] === state.selected ? 3 : 1.5;
      roundRect(context, sx, sy, INVENTORY.slot, INVENTORY.slot, 8);
      context.stroke();
      const item = state.inventory[slot];
      if (item === undefined) continue;
      const cx = sx + INVENTORY.slot / 2;
      const cy = sy + INVENTORY.slot / 2;
      if (item === 'key') drawKeyIcon(cx, cy + 2, 0.85);
      else if (item === 'oil') drawOilIcon(cx, cy, 0.8);
      else if (item === 'matches') drawMatchesIcon(cx, cy, 0.85);
    }
    const hint = state.selected !== null
      ? `Carrying the ${ITEMS[state.selected].name} — click a spot to use it there.`
      : 'Click a glowing spot to walk over and use it.';
    text(hint, INVENTORY.x + 110 + INVENTORY.slots * (INVENTORY.slot + INVENTORY.gap) + 16, INVENTORY.y + 37, 14, PALETTE.muted, 'left', UI_FONT);
  }

  function drawScene(state, hoverId, focusId) {
    // Wall and wainscot.
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, 560);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(0, 480, FIELD.width, 80);
    drawWindows(state);
    drawLamp(state);
    drawDesk(state);
    drawShelf(state);
    drawKeyHook(state);
    drawGull(state);
    drawMara(state);
    drawFloor();
    drawHotspotHighlights(state, hoverId, focusId);
    drawDialogue(state);
    drawInventory(state);
  }

  function drawTitle(state) {
    drawScene(state, null, null);
    context.fillStyle = 'rgba(10, 14, 22, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.parchment;
    roundRect(context, 340, 150, 600, 330, 16);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    roundRect(context, 340, 150, 600, 330, 16);
    context.stroke();
    text(TITLE.name, 640, 240, 52, PALETTE.ink, 'center');
    text(TITLE.tag, 640, 286, 20, '#6b5a3e', 'center');
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(480, 316);
    context.lineTo(800, 316);
    context.stroke();
    text('Mara keeps the light. Tonight the storm comes early,', 640, 356, 18, PALETTE.ink, 'center');
    text('and the great lamp is dark.', 640, 382, 18, PALETTE.ink, 'center');
    const pulse = 0.65 + Math.sin(state.elapsed * 3) * 0.35;
    context.globalAlpha = pulse;
    text(TITLE.prompt, 640, 436, 22, '#7a2e2e', 'center');
    context.globalAlpha = 1;
    text(TITLE.controls, 640, 466, 14, PALETTE.muted, 'center', UI_FONT);
  }

  function drawWin(state) {
    // The payoff stays visible: a short banner at the top, the lit lamp and its beam below it.
    drawScene(state, null, null);
    context.fillStyle = 'rgba(10, 14, 22, 0.42)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.parchment;
    roundRect(context, 280, 24, 720, 108, 14);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    roundRect(context, 280, 24, 720, 108, 14);
    context.stroke();
    text(ENDING.title, 640, 74, 40, PALETTE.ink, 'center');
    text(ENDING.text, 640, 110, 18, '#6b5a3e', 'center');
    const pulse = 0.65 + Math.sin(state.elapsed * 3) * 0.35;
    context.globalAlpha = pulse;
    text(ENDING.prompt, 640, 470, 22, PALETTE.parchment, 'center');
    context.globalAlpha = 1;
  }

  function drawPaused() {
    context.fillStyle = 'rgba(10, 14, 22, 0.66)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('Paused', 640, 350, 48, PALETTE.label, 'center');
    text('Esc or P to carry on', 640, 396, 18, PALETTE.muted, 'center', UI_FONT);
  }

  function draw(state, screen, hoverId, focusId) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(-view.x / view.scale, -view.y / view.scale, FIELD.width + (2 * view.x) / view.scale, FIELD.height + (2 * view.y) / view.scale);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_WIN) drawWin(state);
    else {
      drawScene(state, hoverId, focusId);
      if (screen === SCREEN_PAUSED) drawPaused();
    }
  }

  return {
    draw,
    /** Convert a client offset inside the canvas to logical field coordinates. */
    toLogical(clientX, clientY) {
      return { x: (clientX * (canvas.width / canvas.clientWidth) - view.x) / view.scale, y: (clientY * (canvas.height / canvas.clientHeight) - view.y) / view.scale };
    },
  };
}
