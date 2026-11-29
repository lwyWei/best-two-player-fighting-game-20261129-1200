// Ember Clash — arena: the dusk rooftop stage and the fighters drawn on it.
// Everything is drawn with canvas shapes: an original sunset skyline, a
// rooftop floor, paper lanterns and a cheering crowd silhouette.

export const ARENA_FLOOR_Y = 560;

/** A tiny deterministic pseudo-random helper for the arena's decoration. */
export function arenaRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Draw the rooftop arena background. `t` is seconds since the screen opened. */
export function drawArena(ctx, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#5b2a63');
  sky.addColorStop(0.72, '#c94f43');
  sky.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Low sun.
  ctx.save();
  ctx.beginPath();
  ctx.arc(640, 330, 92, 0, Math.PI * 2);
  const sun = ctx.createRadialGradient(640, 330, 10, 640, 330, 120);
  sun.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
  sun.addColorStop(0.6, 'rgba(255, 170, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = sun;
  ctx.fill();
  ctx.restore();
  // Skyline silhouettes, two depths.
  const rnd = arenaRandom(20261129);
  ctx.fillStyle = '#3a2050';
  let x = -20;
  while (x < W) {
    const bw = 60 + rnd() * 90;
    const bh = 90 + rnd() * 150;
    ctx.fillRect(x, 430 - bh, bw, bh);
    x += bw + 14;
  }
  ctx.fillStyle = '#241338';
  x = -40;
  while (x < W) {
    const bw = 80 + rnd() * 110;
    const bh = 60 + rnd() * 110;
    ctx.fillRect(x, 470 - bh, bw, bh);
    // A few lit windows.
    ctx.fillStyle = 'rgba(255, 210, 110, 0.8)';
    for (let wy = 470 - bh + 14; wy < 450; wy += 26) {
      if (rnd() < 0.5) ctx.fillRect(x + 12 + rnd() * (bw - 30), wy, 8, 10);
    }
    ctx.fillStyle = '#241338';
    x += bw + 22;
  }
  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, ARENA_FLOOR_Y, 0, H);
  floor.addColorStop(0, '#4a3550');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA_FLOOR_Y, W, H - ARENA_FLOOR_Y);
  ctx.fillStyle = '#6b4d63';
  ctx.fillRect(0, ARENA_FLOOR_Y, W, 6);
  // Floor tiles.
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  for (let tx = 0; tx < W; tx += 80) {
    ctx.beginPath();
    ctx.moveTo(tx, ARENA_FLOOR_Y + 6);
    ctx.lineTo(tx - 30, H);
    ctx.stroke();
  }
  // Paper lanterns swaying gently.
  for (let i = 0; i < 5; i += 1) {
    const lx = 120 + i * 260;
    const sway = Math.sin(t * 1.1 + i * 1.7) * 6;
    ctx.save();
    ctx.translate(lx + sway, 470);
    ctx.strokeStyle = '#1c1024';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#ff5a3c' : '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-14, -4, 28, 5);
    ctx.restore();
  }
  // Crowd silhouettes cheering along the bottom edge.
  ctx.fillStyle = '#120a1a';
  const crowd = arenaRandom(77);
  for (let cx = 0; cx < W; cx += 46) {
    const ch = 26 + crowd() * 22;
    const bounce = Math.abs(Math.sin(t * 2.4 + cx * 0.05)) * 6;
    ctx.beginPath();
    ctx.arc(cx + 18, H - ch - bounce, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + 4, H - ch - bounce + 8, 28, ch);
  }
}

/** Draw one fighter as a stylised figure: body, head, limbs, attack poses. */
export function drawFighter(ctx, fighter, t) {
  const def = fighter.def;
  const f = fighter.facing;
  const h = fighter.height;
  const w = fighter.width;
  const x = fighter.x;
  const y = fighter.y; // feet on the floor
  ctx.save();
  ctx.translate(x, y);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.75, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const ko = fighter.state === 'ko';
  if (ko) {
    // Lying flat on the floor, eyes closed.
    ctx.rotate(f * -Math.PI / 2 * 0.92);
    ctx.translate(0, -h * 0.28);
  }

  const crouch = fighter.state === 'crouch' || fighter.state === 'block';
  const bodyH = crouch ? h * 0.72 : h;
  const bob = fighter.state === 'walk' ? Math.sin(t * 12) * 2 : 0;
  const flash = fighter.state === 'hitstun' && Math.floor(t * 20) % 2 === 0;

  // Legs.
  ctx.fillStyle = '#241a2e';
  const legSwing = fighter.state === 'walk' ? Math.sin(t * 12) * 10 : 0;
  ctx.fillRect(-w * 0.32 + legSwing, -h * 0.34, w * 0.22, h * 0.34);
  ctx.fillRect(w * 0.1 - legSwing, -h * 0.34, w * 0.22, h * 0.34);

  // Torso (gi) in the fighter's colour.
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.beginPath();
  ctx.roundRect(-w * 0.42, -bodyH + bob, w * 0.84, bodyH * 0.62, 8);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : def.dark;
  ctx.fillRect(-w * 0.42, -bodyH * 0.52 + bob, w * 0.84, 8);

  // Belt.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-w * 0.44, -bodyH * 0.42 + bob, w * 0.88, 7);

  // Head with hair / headband.
  const headY = -bodyH + bob - 12;
  ctx.fillStyle = flash ? '#ffffff' : def.skin;
  ctx.beginPath();
  ctx.arc(0, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(0, headY - 4, 17, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-17, headY - 8, 34, 5); // headband
  ctx.fillStyle = def.accent;
  ctx.fillRect(f * 14, headY - 8, 16, 4);

  // Eyes look toward the opponent.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(f * 6, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  if (ko) {
    ctx.strokeStyle = '#14101c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f * 2, headY - 6);
    ctx.lineTo(f * 10, headY + 2);
    ctx.moveTo(f * 10, headY - 6);
    ctx.lineTo(f * 2, headY + 2);
    ctx.stroke();
  }

  // Arms: guard pose, block pose, or extended strike.
  const armY = -bodyH * 0.72 + bob;
  ctx.strokeStyle = flash ? '#ffffff' : def.skin;
  ctx.lineCap = 'round';
  if (fighter.state === 'attack' && fighter.attack === 'punch') {
    const ext = attackExtension(fighter);
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(f * (w * 0.5 + ext), armY + 4);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(f * (w * 0.5 + ext), armY + 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flash ? '#ffffff' : def.skin;
    ctx.beginPath();
    ctx.moveTo(0, armY + 12);
    ctx.lineTo(-f * 8, armY + 26);
    ctx.stroke();
  } else if (fighter.state === 'attack' && fighter.attack === 'kick') {
    const ext = attackExtension(fighter);
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.3);
    ctx.lineTo(f * (w * 0.5 + ext), -h * 0.42);
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(-f * 10, armY + 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, armY + 6);
    ctx.lineTo(f * 12, armY + 18);
    ctx.stroke();
  } else if (fighter.state === 'block' || fighter.state === 'blockstun') {
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(f * 16, armY - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, armY + 10);
    ctx.lineTo(f * 16, armY + 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,220,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f * 20, armY - 6, 26, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else {
    // Guard: both fists up.
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(f * 16, armY - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, armY + 12);
    ctx.lineTo(f * 14, armY + 2);
    ctx.stroke();
  }

  // Special glow when the meter is full.
  if (fighter.meter >= 100 && fighter.state !== 'ko') {
    ctx.strokeStyle = fighter.def.accent;
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -h * 0.55, w * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** How far a strike's limb extends, by the attack's startup/active/recovery. */
function attackExtension(fighter) {
  const move = fighter.move;
  if (!move) return 20;
  const total = move.startup + move.active + move.recovery;
  const p = fighter.stateTime / total;
  if (p < 0.3) return 20 + (p / 0.3) * 46;
  if (p < 0.55) return 66;
  return 66 - ((p - 0.55) / 0.45) * 46;
}

/** Draw a special projectile (fireball / ice blast) with a glowing trail. */
export function drawProjectile(ctx, proj, t) {
  ctx.save();
  const grad = ctx.createRadialGradient(proj.x, proj.y, 2, proj.x, proj.y, 30);
  grad.addColorStop(0, proj.glow);
  grad.addColorStop(0.5, proj.color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, 9 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
