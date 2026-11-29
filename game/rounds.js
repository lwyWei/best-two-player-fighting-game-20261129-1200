// Ember Clash — rounds: the best-of-3 round state machine's presentation.
// The simulation itself lives in fighting-logic.js; this module turns its
// phases into the banner text and round-win pips the HUD shows.
import { ROUNDS_TO_WIN } from './fighting-logic.js';

export const ROUNDS_TO_WIN_MATCH = ROUNDS_TO_WIN;

/** Banner text for the match's current phase, or null when no banner shows. */
export function roundBannerText(match) {
  if (match.phase === 'intro') {
    return match.phaseTime < 0.9 ? `ROUND ${match.round}` : 'FIGHT!';
  }
  if (match.phase === 'ko') return 'K.O.!';
  if (match.phase === 'roundEnd') {
    if (match.roundWinner === -1) return 'DRAW';
    const winner = match.roundWinner === 0 ? match.p1 : match.p2;
    return `${winner.def.name.toUpperCase()} WINS THE ROUND`;
  }
  if (match.phase === 'matchEnd') {
    const winner = match.matchWinner === 0 ? match.p1 : match.p2;
    return `${winner.def.name.toUpperCase()} WINS THE MATCH!`;
  }
  return null;
}

/** How many round-win pips a fighter has earned (0..ROUNDS_TO_WIN). */
export function roundPips(fighter) {
  return fighter.wins;
}

/** True when the match is over and a champion has been decided. */
export function matchIsOver(match) {
  return match.phase === 'matchEnd' && match.matchWinner !== null;
}

/** Short label for the score line, e.g. "EMBER 1 — 0 FROST". */
export function roundScoreLabel(match) {
  return `${match.p1.def.name.toUpperCase()} ${match.p1.wins} — ${match.p2.wins} ${match.p2.def.name.toUpperCase()}`;
}
