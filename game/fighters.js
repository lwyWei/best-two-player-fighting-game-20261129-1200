// Ember Clash — fighter definitions.
// Two original fighters: Ember, a fast flame striker, and Frost, a slower,
// harder-hitting ice brawler. Pure data: no DOM, no canvas, no audio.

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'The Flame Striker',
    tagline: 'Fast fists, burning speed.',
    color: '#ff5a1f',
    dark: '#a8230a',
    light: '#ffb347',
    accent: '#ffd23e',
    skin: '#f2c29b',
    height: 148,
    width: 52,
    walkSpeed: 335,
    jumpVelocity: -880,
    punch: {
      name: 'Flame Jab',
      damage: 6, range: 82, startup: 0.08, active: 0.12, recovery: 0.16,
      hitstun: 0.32, knockback: 150, meterGain: 9,
    },
    kick: {
      name: 'Ember Roundhouse',
      damage: 9, range: 104, startup: 0.14, active: 0.12, recovery: 0.24,
      hitstun: 0.45, knockback: 250, meterGain: 13,
    },
    special: {
      name: 'Fireball',
      damage: 12, speed: 540, color: '#ff7a1a', glow: '#ffcf5e',
    },
  },
  frost: {
    id: 'frost',
    name: 'Frost',
    title: 'The Glacier Brawler',
    tagline: 'Slow, heavy, freezing cold.',
    color: '#3aa7ff',
    dark: '#0d4d9e',
    light: '#a8dcff',
    accent: '#d8f3ff',
    skin: '#e8d8c0',
    height: 166,
    width: 60,
    walkSpeed: 248,
    jumpVelocity: -820,
    punch: {
      name: 'Glacier Hook',
      damage: 8, range: 88, startup: 0.11, active: 0.12, recovery: 0.20,
      hitstun: 0.36, knockback: 190, meterGain: 9,
    },
    kick: {
      name: 'Avalanche Kick',
      damage: 12, range: 116, startup: 0.18, active: 0.14, recovery: 0.28,
      hitstun: 0.52, knockback: 320, meterGain: 13,
    },
    special: {
      name: 'Ice Blast',
      damage: 12, speed: 470, color: '#7fd4ff', glow: '#e6f7ff',
    },
  },
};

export const FIGHTER_ORDER = ['ember', 'frost'];

export function fighterDef(id) {
  return FIGHTER_DEFS[id] ?? FIGHTER_DEFS.ember;
}
