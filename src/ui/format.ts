import { bicycleSeats } from '../seats';
import type { ClassCount, ConnectionResult, SeatClass } from '../types';

export type BadgeState = 'ok' | 'special' | 'none';

export interface BadgeText {
  state: BadgeState;
  main: string;
  sub: string;
}

/**
 * A number with a Polish adjective about seats ("miejsca"):
 * 1, 2-4, 22-24, … take the nominative ("2 wolne"), the other numbers the genitive ("5 wolnych").
 * 12-14 take the genitive ("12 wolnych").
 */
export function seats(n: number, nominative: string, genitive: string): string {
  const last = n % 10;
  const lastTwo = n % 100;
  const useNominative = n === 1 || (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14));
  return `${n} ${useNominative ? nominative : genitive}`;
}

const free = (n: number) => seats(n, 'wolne', 'wolnych');
const special = (n: number) => seats(n, 'specjalne', 'specjalnych');
const normal = (n: number) => seats(n, 'zwykłe', 'zwykłych');

/** Texts for one class cell. Pure function, no DOM. */
export function badgeText(result: ConnectionResult, cls: SeatClass): BadgeText {
  const c = result.total[cls];
  // For a connection with changes, the bicycle seats of one leg do not help on the other legs.
  const bikes = result.legs.length === 1 ? bicycleSeats(c) : 0;
  const bikeNote = `🚲 ${bikes}`;

  if (c.free > 0) {
    const sub = c.special > 0 ? `+${special(c.special)}` + (bikes ? ` (${bikeNote})` : '') : '';
    return { state: 'ok', main: free(c.free), sub };
  }
  if (c.special > 0) {
    return { state: 'special', main: `tylko specjalne: ${c.special}`, sub: bikes ? `w tym ${bikeNote}` : '' };
  }
  return { state: 'none', main: 'brak miejsc', sub: '' };
}

const defaultTime = (t: number) => new Date(t).toLocaleTimeString('pl-PL');

/** Keys of `ClassCount.places` and `ClassCount.layouts` in the order of the tooltip, with their Polish words. */
const PLACE_WORDS: [key: string, word: string][] = [
  ['okno', 'przy oknie'],
  ['korytarz', 'od korytarza'],
  ['środek', 'w środku'],
];
const LAYOUT_WORDS: [key: string, word: string][] = [
  ['WITH_COMPARTMENTS', 'przedziałowych'],
  ['WITHOUT_COMPARTMENTS', 'bezprzedziałowych'],
  ['MIXED', 'mieszanych'],
];

/** "przy oknie 20, od korytarza 12": the parts of `record` that exist, in the order of `words`. */
const parts = (record: Record<string, number> | undefined, words: [string, string][]): string =>
  words
    .filter(([key]) => record?.[key])
    .map(([key, word]) => `${word} ${record![key]}`)
    .join(', ');

/** The normal seats of one class by place and by wagon layout. Empty when the data has neither. */
function breakdownLines(c: ClassCount): string[] {
  // Some seats have no place in their label (IC 3816, wagon 13). Count them, or the places add up
  // to less than the badge. Without `places` (a cache entry of IC3 1.0) there is nothing to compare.
  const placed = PLACE_WORDS.reduce((sum, [key]) => sum + (c.places?.[key] ?? 0), 0);
  const noPlace = c.places ? c.free - placed : 0;
  const places = [parts(c.places, PLACE_WORDS), noPlace > 0 ? `bez opisu miejsca ${noPlace}` : ''].filter(Boolean).join(', ');
  const layouts = parts(c.layouts, LAYOUT_WORDS);
  return [places && `Zwykłe: ${places}`, layouts && `Zwykłe: w wagonach ${layouts}`].filter(Boolean);
}

/**
 * Tooltip text: normal seats by place and wagon layout, special seat types
 * (both for each leg of a connection with changes) and the time of the oldest data.
 */
export function tooltipText(result: ConnectionResult, cls: SeatClass, formatTime = defaultTime): string {
  const multi = result.legs.length > 1;
  const indent = multi ? '   ' : '';
  const lines: string[] = [];
  result.legs.forEach((leg, i) => {
    const c = leg[cls];
    if (multi) lines.push(`Odcinek ${i + 1}: ${normal(c.free)}, ${special(c.special)}`);
    for (const line of breakdownLines(c)) lines.push(indent + line);
    for (const [type, n] of Object.entries(c.types).sort((a, b) => b[1] - a[1])) {
      lines.push(`${indent}${type}: ${n}`);
    }
  });
  if (lines.length) lines.push('');
  lines.push(`Dane z ${formatTime(Math.min(...result.legs.map((l) => l.time)))}`);
  return lines.join('\n');
}
