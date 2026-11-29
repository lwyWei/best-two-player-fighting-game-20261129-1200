// Ember Clash — knockout: the KO sequence, slow-motion and banners.
// Draws the big K.O. banner, the round-win banner and the match-win screen.

/** Slow-motion time scale during the KO beat: 0.3x, easing back to 1x. */
export function knockoutSlowMoScale(koTime) {
  if (koTime < 0.15) return 0.25;
  if (koTime < 0.7) return 0.35;
  if (koTime < 1.2) return 0.6;
  return 1;
}

/** Draw a huge outlined banner centred on the canvas. */
export function drawBanner(ctx, text, subtext, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const pop = 1 + Math.max(0, 0.18 - t * 0.5);
  ctx.save();
  ctx.translate(W / 2, H / 2 - 40);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 110px Arial, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#1a0500';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -60, 0, 60);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.5, '#ffb347');
  grad.addColorStop(1, '#ff3d00');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.restore();
  if (subtext) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 30px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1a0500';
    ctx.strokeText(subtext, W / 2, H / 2 + 62);
    ctx.fillText(subtext, W / 2, H / 2 + 62);
    ctx.restore();
  }
}

/** The full match-win screen: winner name, score, and how to play again. */
export function drawMatchWinScreen(ctx, match) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const winner = match.matchWinner === 0 ? match.p1 : match.p2;
  const loser = match.matchWinner === 0 ? match.p2 : match.p1;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 20, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#12030a';
  ctx.strokeText('WINNER', W / 2, 170);
  const grad = ctx.createLinearGradient(0, 120, 0, 220);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(1, '#ff8c1a');
  ctx.fillStyle = grad;
  ctx.fillText('WINNER', W / 2, 170);
  ctx.font = '900 64px Arial, sans-serif';
  ctx.fillStyle = winner.def.color;
  ctx.strokeText(winner.def.name.toUpperCase(), W / 2, 260);
  ctx.fillText(winner.def.name.toUpperCase(), W / 2, 260);
  ctx.font = '600 30px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  const score = `Final score  ${match.p1.wins} — ${match.p2.wins}  ·  ${loser.def.name} fought bravely`;
  ctx.fillText(score, W / 2, 330);
  ctx.font = '700 28px Arial, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Press R or ENTER to fight again', W / 2, 420);
  ctx.font = '500 22px Arial, sans-serif';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText('Player 1: WASD + F punch, G kick, H special   ·   Player 2: Arrows + K punch, L kick, ; special', W / 2, 470);
  ctx.restore();
}
