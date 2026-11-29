// Ember Clash — combat: hit detection and damage resolution.
// Pure functions over fighter state: no DOM, no canvas, no audio.

/** True when the attacker's strike can reach the defender right now. */
export function combatAttackHits(attacker, defender, move) {
  const dx = defender.x - attacker.x;
  const inFront = attacker.facing > 0 ? dx > 0 : dx < 0;
  if (!inFront) return false;
  const reach = move.range + defender.width / 2;
  if (Math.abs(dx) > reach) return false;
  // Strikes only connect when both fighters are near the same height.
  if (Math.abs(defender.y - attacker.y) > 130) return false;
  return true;
}

/** True when the defender is blocking toward the attacker. */
export function combatIsBlocking(defender, attacker) {
  return defender.blocking && defender.onGround && defender.facing === -attacker.facing;
}

/**
 * Resolve one landed strike. Mutates the defender (health, hitstun, knockback,
 * blocking pose) and the attacker (meter). Returns a result describing the hit.
 */
export function combatResolveHit(attacker, defender, move) {
  const blocked = combatIsBlocking(defender, attacker);
  const damage = blocked ? 1 : move.damage; // blocked hits only chip damage
  defender.health = Math.max(0, defender.health - damage);
  defender.vx = attacker.facing * (blocked ? move.knockback * 0.35 : move.knockback);
  if (!blocked) {
    defender.state = 'hitstun';
    defender.stateTime = 0;
    defender.hitstun = move.hitstun;
  } else {
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.hitstun = 0.18;
  }
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.meter = Math.min(100, defender.meter + move.meterGain * 0.5);
  return {
    damage,
    blocked,
    ko: defender.health <= 0,
    kind: move.name,
  };
}

/** Resolve a special projectile hitting the defender. Same rules as a strike. */
export function combatResolveProjectileHit(projectile, defender) {
  const move = {
    name: projectile.specialName,
    damage: projectile.damage,
    knockback: 300,
    hitstun: 0.5,
    meterGain: 0,
  };
  const attacker = { facing: projectile.direction, meter: 0 };
  const result = combatResolveHit(attacker, defender, move);
  result.projectile = true;
  return result;
}
