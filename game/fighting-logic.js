// Ember Clash — fighting logic: the pure match simulation.
// No DOM, no canvas, no audio: Node can import this file and drive a whole
// match headlessly, which is how the entry is tested (see ../test-fighting-logic.mjs).
import { fighterDef } from './fighters.js';
import { combatAttackHits, combatResolveHit } from './combat.js';

export const FLOOR_Y = 560;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 2200;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;

export function createFighter(defId, x, facing) {
  const def = fighterDef(defId);
  return {
    defId,
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    width: def.width,
    height: def.height,
    health: 100,
    meter: 0,
    wins: 0,
    state: 'idle', // idle | walk | jump | crouch | attack | block | hitstun | blockstun | ko
    stateTime: 0,
    hitstun: 0,
    onGround: true,
    blocking: false,
    attack: null, // 'punch' | 'kick' | null
    attackHasHit: false,
    move: null,
    specialCooldown: 0,
  };
}

export function createMatch(defId1, defId2) {
  const match = {
    p1: createFighter(defId1, 420, 1),
    p2: createFighter(defId2, 860, -1),
    timer: ROUND_TIME,
    round: 1,
    phase: 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseTime: 0,
    roundWinner: null, // 0 = player 1, 1 = player 2, -1 = draw
    matchWinner: null,
    projectiles: [],
    koSlowmo: 0,
    lastHit: null,
  };
  return match;
}

/** Reset both fighters for a fresh round (wins and round number are kept). */
export function startRound(match) {
  const wins1 = match.p1.wins;
  const wins2 = match.p2.wins;
  match.p1 = createFighter(match.p1.defId, 420, 1);
  match.p2 = createFighter(match.p2.defId, 860, -1);
  match.p1.wins = wins1;
  match.p2.wins = wins2;
  match.timer = ROUND_TIME;
  match.phase = 'intro';
  match.phaseTime = 0;
  match.roundWinner = null;
  match.projectiles = [];
  match.koSlowmo = 0;
  match.lastHit = null;
}

/** Higher health wins the round when the timer runs out; equal health is a draw. */
export function roundWinnerByHealth(match) {
  if (match.p1.health > match.p2.health) return 0;
  if (match.p2.health > match.p1.health) return 1;
  return -1;
}

function endRound(match, winnerIndex) {
  match.roundWinner = winnerIndex;
  if (winnerIndex === 0) match.p1.wins += 1;
  if (winnerIndex === 1) match.p2.wins += 1;
  if (match.p1.wins >= ROUNDS_TO_WIN) match.matchWinner = 0;
  else if (match.p2.wins >= ROUNDS_TO_WIN) match.matchWinner = 1;
  match.phase = 'roundEnd';
  match.phaseTime = 0;
}

function beginAttack(fighter, kind) {
  const move = fighter.def[kind];
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attack = kind;
  fighter.move = move;
  fighter.attackHasHit = false;
  fighter.vx = 0;
}

function launchSpecial(match, fighter, opponent) {
  if (fighter.meter < 100 || fighter.specialCooldown > 0) return false;
  if (fighter.state === 'attack' || fighter.state === 'hitstun' || fighter.state === 'ko') return false;
  fighter.meter = 0;
  fighter.specialCooldown = 0.6;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attack = 'special';
  fighter.move = null;
  fighter.attackHasHit = false;
  match.projectiles.push({
    x: fighter.x + fighter.facing * (fighter.width / 2 + 24),
    y: fighter.y - fighter.height * 0.55,
    vx: fighter.facing * fighter.def.special.speed,
    direction: fighter.facing,
    damage: fighter.def.special.damage,
    specialName: fighter.def.special.name,
    color: fighter.def.special.color,
    glow: fighter.def.special.glow,
    owner: fighter,
  });
  return true;
}

function updateFighter(fighter, opponent, input, dt) {
  fighter.stateTime += dt;
  if (fighter.specialCooldown > 0) fighter.specialCooldown -= dt;

  if (fighter.state === 'ko') {
    fighter.vx *= 0.9;
    return;
  }
  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    if (fighter.stateTime >= fighter.hitstun) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
    fighter.vx *= 0.86;
  } else if (fighter.state === 'attack') {
    const move = fighter.move;
    const total = move ? move.startup + move.active + move.recovery : 0.45;
    if (move && !fighter.attackHasHit
      && fighter.stateTime >= move.startup
      && fighter.stateTime <= move.startup + move.active) {
      if (combatAttackHits(fighter, opponent, move)) {
        fighter.attackHasHit = true;
        return { hit: combatResolveHit(fighter, opponent, move), attacker: fighter, defender: opponent };
      }
    }
    if (fighter.stateTime >= total) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.attack = null;
      fighter.move = null;
    }
    fighter.vx *= 0.8;
  } else {
    // Idle / walk / jump / crouch / block: read the player's input.
    fighter.blocking = Boolean(input.down && fighter.onGround);
    if (fighter.blocking) {
      fighter.state = 'block';
      fighter.vx = 0;
    } else if (!fighter.onGround) {
      fighter.state = 'jump';
    } else if (input.down) {
      fighter.state = 'crouch';
      fighter.vx = 0;
    } else if (input.left || input.right) {
      fighter.state = 'walk';
      const dir = input.left ? -1 : 1;
      fighter.vx = dir * fighter.def.walkSpeed;
    } else {
      fighter.state = 'idle';
      fighter.vx = 0;
    }
    if (input.jump && fighter.onGround && !fighter.blocking) {
      fighter.vy = fighter.def.jumpVelocity;
      fighter.onGround = false;
      fighter.state = 'jump';
    }
    if (input.punch && fighter.onGround) beginAttack(fighter, 'punch');
    else if (input.kick && fighter.onGround) beginAttack(fighter, 'kick');
    else if (input.special && fighter.onGround) {
      // Special is launched by the match (it owns the projectile list).
      fighter.pendingSpecial = true;
    }
    // Face the opponent while free to move.
    if (fighter.state !== 'attack') {
      fighter.facing = opponent.x >= fighter.x ? 1 : -1;
    }
  }

  // Physics: gravity, floor, arena walls.
  fighter.vy += GRAVITY * dt;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;
  if (fighter.y >= FLOOR_Y) {
    fighter.y = FLOOR_Y;
    fighter.vy = 0;
    fighter.onGround = true;
  } else if (fighter.y < FLOOR_Y - 320) {
    fighter.y = FLOOR_Y - 320;
  }
  fighter.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, fighter.x));
  return null;
}

/** Keep the two fighters from standing inside each other. */
function separateFighters(a, b) {
  const minGap = (a.width + b.width) / 2 + 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) >= minGap) return;
  const push = (minGap - Math.abs(dx)) / 2;
  const dir = dx >= 0 ? 1 : -1;
  a.x = Math.max(ARENA_LEFT, a.x - push * dir);
  b.x = Math.min(ARENA_RIGHT, b.x + push * dir);
}

function updateProjectiles(match, dt) {
  const { p1, p2 } = match;
  for (const proj of match.projectiles) {
    proj.x += proj.vx * dt;
    const target = proj.owner === p1 ? p2 : p1;
    if (Math.abs(proj.x - target.x) < target.width / 2 + 18
      && Math.abs(proj.y - (target.y - target.height / 2)) < target.height / 2 + 30) {
      match.lastHit = combatResolveHit(
        { facing: proj.direction, meter: 0 },
        target,
        { name: proj.specialName, damage: proj.damage, knockback: 300, hitstun: 0.5, meterGain: 0 },
      );
      proj.dead = true;
      if (target.health <= 0) {
        target.state = 'ko';
        target.stateTime = 0;
      }
    }
    if (proj.x < 20 || proj.x > 1260) proj.dead = true;
  }
  match.projectiles = match.projectiles.filter((p) => !p.dead);
}

/**
 * Advance the match by dt seconds. Inputs are {left,right,up,down,jump,punch,
 * kick,special} with punch/kick/special edge-triggered (true only on the frame
 * the key went down). Returns a list of hit events that happened this frame.
 */
export function updateMatch(match, dt, input1, input2) {
  const events = [];
  match.phaseTime += dt;

  if (match.phase === 'intro') {
    if (match.phaseTime >= 1.6) {
      match.phase = 'fight';
      match.phaseTime = 0;
    }
    return events;
  }
  if (match.phase === 'ko') {
    match.koSlowmo = Math.max(0, match.koSlowmo - dt);
    if (match.phaseTime >= 1.9) {
      endRound(match, match.roundWinner);
    }
    return events;
  }
  if (match.phase === 'roundEnd') {
    if (match.phaseTime >= 2.4) {
      if (match.matchWinner !== null) {
        match.phase = 'matchEnd';
        match.phaseTime = 0;
      } else {
        match.round += 1;
        startRound(match);
      }
    }
    return events;
  }
  if (match.phase !== 'fight') return events;

  // Round timer counts down only while the round is being fought.
  match.timer = Math.max(0, match.timer - dt);
  if (match.timer <= 0) {
    endRound(match, roundWinnerByHealth(match));
    return events;
  }

  // Specials are launched here so the projectile list lives on the match.
  if (input1.special) launchSpecial(match, match.p1, match.p2);
  if (input2.special) launchSpecial(match, match.p2, match.p1);

  const hit1 = updateFighter(match.p1, match.p2, input1, dt);
  const hit2 = updateFighter(match.p2, match.p1, input2, dt);
  if (hit1) events.push(hit1);
  if (hit2) events.push(hit2);
  separateFighters(match.p1, match.p2);
  updateProjectiles(match, dt);

  // A projectile can also score the knockout: enter the KO phase for it too.
  if (match.phase === 'fight' && (match.p1.health <= 0 || match.p2.health <= 0)) {
    const winner = match.p1.health <= 0 ? 1 : 0;
    const loser = winner === 0 ? match.p1 : match.p2;
    loser.state = 'ko';
    loser.stateTime = 0;
    match.roundWinner = winner;
    match.phase = 'ko';
    match.phaseTime = 0;
    match.koSlowmo = 0.55;
  }

  for (const ev of events) {
    match.lastHit = ev.hit;
    if (ev.hit.ko) {
      ev.defender.state = 'ko';
      ev.defender.stateTime = 0;
      match.roundWinner = ev.attacker === match.p1 ? 0 : 1;
      match.phase = 'ko';
      match.phaseTime = 0;
      match.koSlowmo = 0.55;
    }
  }
  return events;
}

/** A blank input frame (no keys held). */
export function emptyInput() {
  return { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, special: false };
}
