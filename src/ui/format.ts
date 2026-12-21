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

/** Rows and columns of the table of normal seats: key in `ClassCount.grid` and Polish header. */
const LAYOUT_ROWS: [layout: string, label: string][] = [
  ['WITH_COMPARTMENTS', 'w przedziale'],
  ['WITHOUT_COMPARTMENTS', 'bez przedziału'],
  // The seat label does not say if a seat of a mixed wagon is in a compartment.
  ['MIXED', 'wagon mieszany'],
  ['', 'inny wagon'],
];
const PLACE_COLUMNS: [place: string, label: string][] = [
  ['okno', 'okno'],
  ['środek', 'środek'],
  ['korytarz', 'korytarz'],
  ['', 'bez opisu'],
];

/** Short names of the special seat types. The order matters: "opiekuna osoby na wózku" and "nie na wózku". */
const SHORT_TYPES: [RegExp, string][] = [
  [/opiekun/i, 'opiekun'],
  [/OzN/i, 'OzN'],
  [/wózk/i, 'wózek'],
  [/rower/i, 'rower'],
  [/dzieck/i, 'dziecko do 6 lat'],
];

/** One leg in the tooltip. Only the rows and the columns with seats are in the table. */
export interface TooltipLeg {
  /** Empty for a connection without changes. */
  title: string;
  free: number;
  columns: string[];
  rows: { label: string; cells: number[] }[];
  special: number;
  /** For example "rower 8", the largest group first. */
  types: string[];
}

export interface TooltipModel {
  legs: TooltipLeg[];
  time: string;
}

function seatTable(c: ClassCount): Pick<TooltipLeg, 'columns' | 'rows'> {
  const count = (layout: string, place: string) => c.grid?.[`${layout}|${place}`] ?? 0;
  const columns = PLACE_COLUMNS.filter(([place]) => LAYOUT_ROWS.some(([layout]) => count(layout, place)));
  const rows = LAYOUT_ROWS.filter(([layout]) => columns.some(([place]) => count(layout, place))).map(([layout, label]) => ({
    label,
    cells: columns.map(([place]) => count(layout, place)),
  }));
  return { columns: columns.map(([, label]) => label), rows };
}

function shortTypes(types: Record<string, number>): string[] {
  const byName = new Map<string, number>();
  for (const [type, n] of Object.entries(types)) {
    const name = SHORT_TYPES.find(([pattern]) => pattern.test(type))?.[1] ?? type;
    byName.set(name, (byName.get(name) ?? 0) + n);
  }
  return [...byName].sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} ${n}`);
}

/**
 * Data of the tooltip: normal seats by wagon layout and place, special seats by type
 * (both for each leg) and the time of the oldest data. `trains` names the legs, e.g. "IC 38106".
 */
export function tooltipModel(
  result: ConnectionResult,
  cls: SeatClass,
  trains: string[] = [],
  formatTime = defaultTime,
): TooltipModel {
  const multi = result.legs.length > 1;
  return {
    legs: result.legs.map((leg, i) => {
      const c = leg[cls];
      const title = multi ? [`Odcinek ${i + 1}`, trains[i]].filter(Boolean).join(' · ') : '';
      return { title, free: c.free, ...seatTable(c), special: c.special, types: shortTypes(c.types) };
    }),
    time: `Dane z ${formatTime(Math.min(...result.legs.map((l) => l.time)))}`,
  };
}
