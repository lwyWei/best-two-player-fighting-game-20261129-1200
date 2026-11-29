// Ember Clash — fighting game: boot, main loop, screens and screenshot hooks.
// Screens: title → character select → fight (best of 3 rounds) → match win.
// Deterministic screenshot hooks: ?shot=title|select|fight|ko (&seed=1) puts
// the game into that exact state with no keypress, so renders are repeatable.
import { createMatch, startRound, updateMatch, emptyInput, ROUND_TIME } from './fighting-logic.js';
import { drawArena, drawFighter, drawProjectile } from './arena.js';
import { drawHealthBars } from './health-bars.js';
import { roundBannerText } from './rounds.js';
import { drawBanner, drawMatchWinScreen, knockoutSlowMoScale } from './knockout.js';
import { createSelectState, updateCharacterSelect, selectedFighters, drawCharacterSelect } from './character-select.js';
import { createTwoPlayerControls } from './two-player-controls.js';
import { FightingSound } from './fighting-sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new FightingSound();
const controls = createTwoPlayerControls();

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot'); // title | select | fight | ko | null
const seed = Number(params.get('seed') || '1');

// A small seeded random for deterministic particles in screenshot mode.
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(seed);

let screen = 'title'; // title | select | fight
let select = createSelectState();
let match = createMatch('ember', 'frost');
let particles = [];
let damageNumbers = [];
let elapsed = 0;
let lastBanner = null;
let lastPhase = null;

function spawnHitParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 120 + rng() * 320;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: 0.35 + rng() * 0.3,
      age: 0,
      size: 3 + rng() * 5,
      color,
    });
  }
}

function spawnDamageNumber(x, y, text, color) {
  damageNumbers.push({ x, y, text, color, age: 0, life: 0.9 });
}

/** Put the game into a deterministic state for a screenshot. */
function applyShotState() {
  if (shotMode === 'title') {
    screen = 'title';
  } else if (shotMode === 'select') {
    screen = 'select';
    select = createSelectState();
    select.cursor1 = 0;
    select.cursor2 = 1;
    select.confirmed1 = true; // both players mid-pick, P1 already ready
  } else if (shotMode === 'fight') {
    screen = 'fight';
    match = createMatch('ember', 'frost');
    match.phase = 'fight';
    match.phaseTime = 0;
    match.timer = 47;
    match.p1.health = 62;
    match.p2.health = 41;
    match.p1.meter = 55;
    match.p2.meter = 70;
    match.p1.x = 560;
    match.p2.x = 690;
    match.p1.facing = 1;
    match.p2.facing = -1;
    // Mid-exchange: Ember's punch is out, Frost is reeling from the hit.
    match.p1.state = 'attack';
    match.p1.attack = 'punch';
    match.p1.move = match.p1.def.punch;
    match.p1.stateTime = 0.1;
    match.p2.state = 'hitstun';
    match.p2.stateTime = 0.05;
    match.p2.hitstun = 0.32;
    spawnHitParticles(660, 430, '#ffd23e', 14);
    spawnDamageNumber(660, 400, '-6', '#ffffff');
    // A fireball already flying, for the special-meter story.
    match.projectiles.push({
      x: 820, y: 430, vx: 540, direction: 1, damage: 12,
      specialName: 'Fireball', color: '#ff7a1a', glow: '#ffcf5e', owner: match.p1,
    });
  } else if (shotMode === 'ko') {
    screen = 'fight';
    match = createMatch('ember', 'frost');
    match.phase = 'ko';
    match.phaseTime = 0.5;
    match.timer = 23;
    match.p1.health = 74;
    match.p2.health = 0;
    match.p1.meter = 100;
    match.p2.meter = 30;
    match.p1.wins = 1;
    match.p2.wins = 0;
    match.round = 2;
    match.roundWinner = 0;
    match.p1.x = 620;
    match.p2.x = 760;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.p2.state = 'ko';
    match.p2.stateTime = 0.5;
    spawnHitParticles(760, 500, '#ff5a1f', 18);
  }
}

function drawTitle(t) {
  drawArena(ctx, t);
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Game name in a fire-to-ice gradient.
  const grad = ctx.createLinearGradient(340, 0, 940, 0);
  grad.addColorStop(0, '#ff5a1f');
  grad.addColorStop(0.5, '#ffd23e');
  grad.addColorStop(1, '#3aa7ff');
  ctx.font = '900 110px Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#12030a';
  ctx.strokeText('EMBER CLASH', 640, 190);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.font = '700 30px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game — one keyboard, best of 3 rounds', 640, 268);
  // The two fighters facing off.
  const demoEmber = { def: match.p1.def, x: 500, y: 560, facing: 1, state: 'idle', stateTime: 0, meter: 100, height: 148, width: 52 };
  const demoFrost = { def: match.p2.def, x: 780, y: 560, facing: -1, state: 'idle', stateTime: 0, meter: 100, height: 166, width: 60 };
  drawFighter(ctx, demoEmber, t);
  drawFighter(ctx, demoFrost, t);
  // Controls card.
  ctx.fillStyle = 'rgba(8, 4, 18, 0.8)';
  ctx.fillRect(240, 560, 800, 118);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 560, 800, 118);
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillStyle = '#ff8c5a';
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1 — Ember', 268, 590);
  ctx.fillStyle = '#7fc8ff';
  ctx.fillText('PLAYER 2 — Frost', 700, 590);
  ctx.font = '500 18px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('WASD move · F punch · G kick', 268, 622);
  ctx.fillText('Arrows move · K punch · L kick', 700, 622);
  ctx.fillText('H special · S block', 268, 650);
  ctx.fillText('; special · ↓ block', 700, 650);
  ctx.textAlign = 'center';
  ctx.font = '800 26px Arial, sans-serif';
  const blink = Math.floor(t * 1.6) % 2 === 0;
  ctx.fillStyle = blink ? '#ffd23e' : '#ffffff';
  ctx.fillText('Press ENTER or click to start', 640, 700);
  ctx.restore();
}

function updateParticles(dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
  }
  particles = particles.filter((p) => p.age < p.life);
  for (const n of damageNumbers) {
    n.age += dt;
    n.y -= 60 * dt;
  }
  damageNumbers = damageNumbers.filter((n) => n.age < n.life);
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const n of damageNumbers) {
    ctx.save();
    ctx.globalAlpha = 1 - n.age / n.life;
    ctx.font = '900 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#12030a';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillText(n.text, n.x, n.y);
    ctx.restore();
  }
}

function drawFight(t) {
  drawArena(ctx, t);
  for (const proj of match.projectiles) drawProjectile(ctx, proj, t);
  drawFighter(ctx, match.p1, t);
  drawFighter(ctx, match.p2, t);
  drawParticles();
  drawHealthBars(ctx, match);
  const banner = roundBannerText(match);
  if (banner) drawBanner(ctx, banner, banner === 'FIGHT!' ? '' : roundScoreHint(), match.phaseTime);
  if (match.phase === 'matchEnd') drawMatchWinScreen(ctx, match);
}

function roundScoreHint() {
  if (match.phase === 'roundEnd' && match.matchWinner === null) return 'Press nothing — next round starts soon';
  if (match.phase === 'ko') return `${(match.roundWinner === 0 ? match.p1 : match.p2).def.name} takes the round`;
  return '';
}

function handleHitEvents(events) {
  for (const ev of events) {
    const target = ev.defender;
    const hitX = target.x - ev.attacker.facing * (target.width / 2);
    const hitY = target.y - target.height * 0.6;
    if (ev.hit.blocked) {
      sound.block();
      spawnHitParticles(hitX, hitY, '#bcd8ff', 6);
    } else {
      if (ev.attacker.attack === 'kick') sound.kick();
      else sound.punch();
      spawnHitParticles(hitX, hitY, '#ffd23e', 12);
      spawnDamageNumber(hitX, hitY - 30, `-${ev.hit.damage}`, '#ffffff');
    }
    if (ev.hit.ko) {
      sound.knockout();
      spawnHitParticles(hitX, hitY, '#ff5a1f', 22);
    }
  }
}

function step(dt) {
  // Menu keys are edge-triggered: read them before poll() clears the set.
  const startPressed = controls.wasPressed('Enter') || controls.wasPressed('Space');
  const restartPressed = controls.wasPressed('KeyR') || controls.wasPressed('Enter');
  const { input1, input2 } = controls.poll();

  if (screen === 'title') {
    if (startPressed) {
      sound.ensure();
      sound.select();
      screen = 'select';
      select = createSelectState();
    }
    return;
  }
  if (screen === 'select') {
    if (updateCharacterSelect(select, input1, input2)) {
      sound.select();
      const [d1, d2] = selectedFighters(select);
      match = createMatch(d1, d2);
      screen = 'fight';
      lastPhase = null;
    } else if (input1.punch || input2.punch) {
      sound.select();
    }
    return;
  }

  // Fight screen: R / Enter restarts after the match ends.
  if (match.phase === 'matchEnd' && restartPressed) {
    sound.select();
    screen = 'select';
    select = createSelectState();
    return;
  }

  const scale = match.phase === 'ko' ? knockoutSlowMoScale(match.phaseTime) : 1;
  const events = updateMatch(match, dt * scale, input1, input2);
  handleHitEvents(events);
  if (match.phase !== lastPhase) {
    if (match.phase === 'fight' && lastPhase === 'intro') sound.bell();
    if (match.phase === 'roundEnd') sound.roundWin();
    lastPhase = match.phase;
  }
  if (input1.special || input2.special) sound.special();
  updateParticles(dt);
}

let last = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += rawDt;
  if (!shotMode) step(rawDt);
  else updateParticles(0); // screenshot mode: freeze hit sparks and damage numbers in place
  if (screen === 'title') drawTitle(elapsed);
  else if (screen === 'select') {
    drawArena(ctx, elapsed);
    drawCharacterSelect(ctx, select, elapsed);
  } else drawFight(elapsed);
  requestAnimationFrame(frame);
}

// Click to start on the title screen; click a fighter card to pick it.
canvas.addEventListener('click', (event) => {
  sound.ensure();
  if (screen === 'title') {
    sound.select();
    screen = 'select';
    select = createSelectState();
    return;
  }
  if (screen === 'select') {
    const rect = canvas.getBoundingClientRect();
    const mx = (event.clientX - rect.left) * (canvas.width / rect.width);
    if (mx < 640) {
      select.cursor1 = 0;
      select.confirmed1 = true;
    } else {
      select.cursor2 = 1;
      select.confirmed2 = true;
    }
    sound.select();
  }
});
window.addEventListener('keydown', () => sound.ensure(), { once: true });

applyShotState();
requestAnimationFrame(frame);
