// Ember Clash — character select: two fighters, two cursors, one keyboard.
// Player 1 moves with A/D and confirms with F; Player 2 with Left/Right and K.
// Both must confirm before the fight starts.
import { FIGHTER_DEFS, FIGHTER_ORDER } from './fighters.js';

export function createSelectState() {
  return {
    cursor1: 0,
    cursor2: 1,
    confirmed1: false,
    confirmed2: false,
  };
}

/** Update the cursors from edge-triggered inputs. Returns true when both confirmed. */
export function updateCharacterSelect(select, input1, input2) {
  if (input1.left && !select.confirmed1) {
    select.cursor1 = (select.cursor1 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
  }
  if (input1.right && !select.confirmed1) {
    select.cursor1 = (select.cursor1 + 1) % FIGHTER_ORDER.length;
  }
  if (input2.left && !select.confirmed2) {
    select.cursor2 = (select.cursor2 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
  }
  if (input2.right && !select.confirmed2) {
    select.cursor2 = (select.cursor2 + 1) % FIGHTER_ORDER.length;
  }
  if (input1.punch) select.confirmed1 = true;
  if (input2.punch) select.confirmed2 = true;
  return select.confirmed1 && select.confirmed2;
}

/** The fighter each player picked. */
export function selectedFighters(select) {
  return [FIGHTER_ORDER[select.cursor1], FIGHTER_ORDER[select.cursor2]];
}

function drawFighterCard(ctx, defId, x, y, w, h, cursor, playerLabel, confirmed, t) {
  const def = FIGHTER_DEFS[defId];
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 18, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = confirmed ? 6 : 3;
  ctx.strokeStyle = confirmed ? '#ffd23e' : cursor;
  ctx.strokeRect(x, y, w, h);
  // Colour banner with the fighter's name.
  ctx.fillStyle = def.color;
  ctx.fillRect(x, y, w, 86);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText(def.name.toUpperCase(), x + w / 2, y + 46);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '600 20px Arial, sans-serif';
  ctx.fillText(def.title, x + w / 2, y + 112);
  ctx.fillStyle = '#e8e8f2';
  ctx.font = '500 20px Arial, sans-serif';
  ctx.fillText(def.tagline, x + w / 2, y + 146);
  // Stats.
  const stats = [
    ['Speed', def.id === 'ember' ? 0.95 : 0.6],
    ['Power', def.id === 'ember' ? 0.62 : 0.95],
    ['Reach', def.id === 'ember' ? 0.6 : 0.9],
  ];
  let sy = y + 190;
  for (const [label, frac] of stats) {
    ctx.fillStyle = '#c9c9d6';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 28, sy);
    ctx.fillStyle = '#22222e';
    ctx.fillRect(x + 110, sy - 9, w - 140, 16);
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 110, sy - 9, (w - 140) * frac, 16);
    sy += 38;
  }
  // Special move.
  ctx.fillStyle = def.accent;
  ctx.font = '800 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SPECIAL: ${def.special.name.toUpperCase()}  ·  ${def.special.damage} DMG`, x + w / 2, sy + 12);
  // Player tag.
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillStyle = cursor;
  const tag = confirmed ? `${playerLabel} — READY!` : playerLabel;
  ctx.fillText(tag, x + w / 2, y + h - 34);
  // Bounce the tag when it is this player's turn to pick.
  if (!confirmed) {
    const bounce = Math.sin(t * 5) * 4;
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A/D or ←/→ to choose · F or K to confirm', x + w / 2, y + h - 64 + bounce);
  }
  ctx.restore();
}

/** Draw the whole character-select screen. */
export function drawCharacterSelect(ctx, select, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = '#160b26';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 58px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHOOSE YOUR FIGHTER', W / 2, 76);
  ctx.font = '600 22px Arial, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Two players · one keyboard · best of 3 rounds', W / 2, 118);
  const cardW = 420;
  const cardH = 460;
  const y = 150;
  drawFighterCard(ctx, FIGHTER_ORDER[select.cursor1], 150, y, cardW, cardH, '#ff5a1f', 'PLAYER 1', select.confirmed1, t);
  drawFighterCard(ctx, FIGHTER_ORDER[select.cursor2], W - 150 - cardW, y, cardW, cardH, '#3aa7ff', 'PLAYER 2', select.confirmed2, t);
  ctx.font = '500 20px Arial, sans-serif';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText('Player 1: A/D move · F confirm      Player 2: ←/→ move · K confirm', W / 2, H - 44);
  ctx.restore();
}
