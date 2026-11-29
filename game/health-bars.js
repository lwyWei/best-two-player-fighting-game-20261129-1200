// Ember Clash — health bars and HUD: the two health bars, round timer,
// round-win pips and special meters drawn across the top of the screen.
import { ROUNDS_TO_WIN } from './fighting-logic.js';

function drawHealthBar(ctx, x, y, w, h, health, flip, color, dark) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#2a0e0e';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, health / 100);
  const fillW = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, dark);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Low health flashes red.
  if (health <= 25 && Math.floor(performance.now() / 300) % 2 === 0) {
    ctx.fillStyle = 'rgba(255, 40, 40, 0.35)';
    ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawPips(ctx, cx, y, wins, color) {
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + i * 26, y, 9, 0, Math.PI * 2);
    if (i < wins) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMeter(ctx, x, y, w, h, frac, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#101018';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#7a5cff');
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  if (frac >= 1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPECIAL READY', x + w / 2, y + h / 2);
  }
  ctx.restore();
}

/** Draw the full HUD: health bars, names, timer, round pips, special meters. */
export function drawHealthBars(ctx, match) {
  const W = ctx.canvas.width;
  const barW = 470;
  const barH = 30;
  const y = 26;
  ctx.save();
  ctx.textBaseline = 'middle';

  // Player 1 (left) and Player 2 (right) health bars.
  drawHealthBar(ctx, 30, y, barW, barH, match.p1.health, false, '#ffcf3d', '#c22a00');
  drawHealthBar(ctx, W - 30 - barW, y, barW, barH, match.p2.health, true, '#ffcf3d', '#c22a00');

  // Fighter names above the bars.
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`P1 · ${match.p1.def.name.toUpperCase()}`, 32, y + barH + 22);
  ctx.textAlign = 'right';
  ctx.fillText(`${match.p2.def.name.toUpperCase()} · P2`, W - 32, y + barH + 22);

  // Round timer in a circle between the bars.
  const cx = W / 2;
  ctx.beginPath();
  ctx.arc(cx, y + barH / 2, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#14081f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd23e';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer)), cx, y + barH / 2 + 1);

  // Round-win pips under each bar.
  drawPips(ctx, 40, y + barH + 48, match.p1.wins, '#ffd23e');
  drawPips(ctx, W - 40 - (ROUNDS_TO_WIN - 1) * 26, y + barH + 48, match.p2.wins, '#ffd23e');

  // Special meters under the health bars.
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = '#e8e8f2';
  ctx.textAlign = 'left';
  ctx.fillText('SPECIAL', 32, y + barH + 74);
  drawMeter(ctx, 110, y + barH + 66, 300, 16, match.p1.meter / 100, match.p1.def.color);
  ctx.textAlign = 'right';
  ctx.fillText('SPECIAL', W - 32, y + barH + 74);
  drawMeter(ctx, W - 110 - 300, y + barH + 66, 300, 16, match.p2.meter / 100, match.p2.def.color);

  // Round label under the timer.
  ctx.textAlign = 'center';
  ctx.font = '800 18px Arial, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`ROUND ${match.round}  ·  FIRST TO ${ROUNDS_TO_WIN}`, cx, y + barH + 48);
  ctx.restore();
}
