import type { ClassCount, SeatClass, SeatCounts } from './types';

/**
 * Seat attributes for a group of passengers: disabled, wheelchair, carer, child, bicycle.
 * Other attributes, for example "Strefa Ciszy*" (quiet zone), mean a normal seat.
 */
export const SPECIAL_SEAT = /OzN|wózk|opiekun|dzieck|rower/i;

export const BICYCLE_SEAT = /rower/i;

export const emptyCounts = (): SeatCounts => ({
  1: { free: 0, special: 0, types: {} },
  2: { free: 0, special: 0, types: {} },
});

const bump = (record: Record<string, number>, key: string, n = 1): void => {
  record[key] = (record[key] ?? 0) + n;
};

/** Add the counts of `b` to `a` (in place) and return `a`. */
export function addCounts(a: SeatCounts, b: SeatCounts): SeatCounts {
  for (const cls of [1, 2] as const) {
    a[cls].free += b[cls].free;
    a[cls].special += b[cls].special;
    for (const [type, n] of Object.entries(b[cls].types)) bump(a[cls].types, type, n);
    // Optional parts: add a key only when `b` has it.
    for (const key of ['places', 'layouts'] as const) {
      const from = b[cls][key];
      if (!from) continue;
      const into = (a[cls][key] ??= {});
      for (const [name, n] of Object.entries(from)) bump(into, name, n);
    }
  }
  return a;
}

/**
 * Parse one seat from its aria-label, for example:
 * "Miejsce 93 klasa 1,  środek,  Wolne , niewybrane , Miejsce dla OzN – nie na wózku (4)"
 * `type` is set only for a special seat.
 */
export function parseSeatLabel(label: string): { cls: SeatClass; type: string | null } {
  const cls: SeatClass = /klasa\s*1\b/i.test(label) ? 1 : 2;
  const attr = label.match(/niewybrane\s*,\s*(.+)$/)?.[1];
  if (!attr || !SPECIAL_SEAT.test(attr)) return { cls, type: null };
  return { cls, type: attr.replace(/\s*\(\d+\)\s*$/, '').trim() };
}

/**
 * Place of a seat in its row: "okno", "korytarz" or "środek". Null when the label has no place.
 * The place is between the class and the status, for example "Miejsce 15 klasa 1,  okno,  Wolne , niewybrane ".
 * The API sends "?rodek" instead of "środek" (see wagon-ic134-272.svg), so both count.
 */
export function seatPlace(label: string): string | null {
  const place = label.match(/,\s*(okno|korytarz|[śs?]rodek)\s*,/i)?.[1]?.toLowerCase();
  if (!place) return null;
  return place === 'okno' || place === 'korytarz' ? place : 'środek';
}

const WAGON_LAYOUTS: readonly string[] = ['WITH_COMPARTMENTS', 'WITHOUT_COMPARTMENTS', 'MIXED'];

/**
 * Layout of a wagon from its schema in `wagonySchemat`, for example "2022,WITH_COMPARTMENTS".
 * Null for an unknown value, so a new API value never gets a wrong label.
 */
export function wagonLayout(schema: string | undefined): string | null {
  const last = schema?.split(',').at(-1)?.trim();
  return last && WAGON_LAYOUTS.includes(last) ? last : null;
}

/**
 * Count the free seats in the SVG seat map of one wagon.
 * In the SVG, each seat is a <g aria-label="Miejsce …"> with an <image status="…">.
 * status="1" is free, status="3" is taken or not available.
 * `layout` (see wagonLayout) goes to the layouts of the normal seats. Special seats are in neither
 * the places nor the layouts: their types say more.
 */
export function countWagonSvg(
  svgText: string,
  parser: DOMParser = new DOMParser(),
  layout: string | null = null,
): SeatCounts {
  const counts = emptyCounts();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  for (const seat of doc.querySelectorAll('g[aria-label^="Miejsce"]')) {
    if (!seat.querySelector('[status="1"]')) continue;
    const label = seat.getAttribute('aria-label') ?? '';
    const { cls, type } = parseSeatLabel(label);
    if (type) {
      counts[cls].special++;
      bump(counts[cls].types, type);
    } else {
      counts[cls].free++;
      const place = seatPlace(label);
      if (place) bump((counts[cls].places ??= {}), place);
      if (layout) bump((counts[cls].layouts ??= {}), layout);
    }
  }
  return counts;
}

/** Number of free bicycle seats in one class. */
export const bicycleSeats = (classCount: ClassCount): number =>
  Object.entries(classCount.types)
    .filter(([type]) => BICYCLE_SEAT.test(type))
    .reduce((sum, [, n]) => sum + n, 0);
