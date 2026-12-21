import { describe, expect, test } from 'bun:test';
import { result } from '../test-helpers';
import type { TrainResult } from '../types';
import { badgeText, seats, tooltipModel } from './format';

const one = (leg: TrainResult) => ({ legs: [leg], total: leg });
const BIKE = 'Miejsce dla osoby z rowerem';

describe('badgeText', () => {
  test('free seats, no special seats: no "+0"', () => {
    expect(badgeText(one(result({ free: 36 })), 1)).toEqual({ state: 'ok', main: '36 wolnych', sub: '' });
  });

  test('free seats and special seats with bicycles', () => {
    const r = one(result({}, { free: 87, special: 32, types: { [BIKE]: 18, OzN: 14 } }));
    expect(badgeText(r, 2)).toEqual({ state: 'ok', main: '87 wolnych', sub: '+32 specjalne (🚲 18)' });
  });

  test('only special seats: the number is in the main line', () => {
    expect(badgeText(one(result({}, { special: 7 })), 2)).toEqual({
      state: 'special',
      main: 'tylko specjalne: 7',
      sub: '',
    });
  });

  test('only special seats with bicycles', () => {
    expect(badgeText(one(result({}, { special: 3, types: { [BIKE]: 3 } })), 2).sub).toBe('w tym 🚲 3');
  });

  test('no seats', () => {
    expect(badgeText(one(result()), 1)).toEqual({ state: 'none', main: 'brak miejsc', sub: '' });
  });

  test('connection with changes: no bicycle note', () => {
    const leg = result({}, { free: 5, special: 2, types: { [BIKE]: 2 } });
    expect(badgeText({ legs: [leg, leg], total: leg }, 2).sub).toBe('+2 specjalne');
  });
});

describe('tooltipModel', () => {
  const time = () => '19:08:59';
  const model = (r: Parameters<typeof tooltipModel>[0], trains: string[] = []) => tooltipModel(r, 1, trains, time);

  test('normal seats in a table: rows by wagon layout, columns by place', () => {
    const r = one(
      result({
        free: 19,
        grid: {
          'WITHOUT_COMPARTMENTS|korytarz': 13,
          'WITHOUT_COMPARTMENTS|okno': 2,
          'WITH_COMPARTMENTS|środek': 3,
          'WITH_COMPARTMENTS|korytarz': 1,
        },
      }),
    );
    expect(model(r).legs[0]).toMatchObject({
      title: '',
      free: 19,
      columns: ['okno', 'środek', 'korytarz'],
      rows: [
        { label: 'w przedziale', cells: [0, 3, 1] },
        { label: 'bez przedziału', cells: [2, 0, 13] },
      ],
    });
  });

  test('a mixed wagon, an unknown wagon and seats without a place have their own row or column', () => {
    const r = one(result({ free: 9, grid: { 'MIXED|': 6, '|okno': 3 } }));
    expect(model(r).legs[0]).toMatchObject({
      columns: ['okno', 'bez opisu'],
      rows: [
        { label: 'wagon mieszany', cells: [0, 6] },
        { label: 'inny wagon', cells: [3, 0] },
      ],
    });
  });

  test('special types: short names, the largest group first, both child types together', () => {
    const types = {
      'Miejsce dla opiekuna osoby na wózku': 1,
      'Miejsce dla OzN – nie na wózku': 5,
      'Miejsce dla osoby na wózku': 2,
      'Miejsce dla osoby z rowerem': 8,
      'Miejsce dla os. z dzieckiem do lat 6': 4,
      'Przedział dla osoby z dzieckiem do lat 6': 3,
      'Inny nowy typ': 1,
    };
    expect(model(one(result({ special: 24, types }))).legs[0]!.types).toEqual([
      'rower 8',
      'dziecko do 6 lat 7',
      'OzN 5',
      'wózek 2',
      'opiekun 1',
      'Inny nowy typ 1',
    ]);
  });

  test('a cache entry of IC3 1.0 has no grid: no table', () => {
    expect(model(one(result({ free: 3 }))).legs[0]).toMatchObject({ free: 3, columns: [], rows: [] });
  });

  test('connection with changes: each leg has its train in the title, the time is the oldest', () => {
    const a = result({ free: 4 }, {}, 200);
    const b = result({}, {}, 100);
    const seen: number[] = [];
    const m = tooltipModel({ legs: [a, b], total: a }, 1, ['IC 38106', 'IC 75108'], (t) => (seen.push(t), 'T'));
    expect(m.legs.map((l) => l.title)).toEqual(['Odcinek 1 · IC 38106', 'Odcinek 2 · IC 75108']);
    expect(m.time).toBe('Dane z T');
    expect(seen).toEqual([100]);
  });
});

test.each([
  [1, '1 wolne'],
  [2, '2 wolne'],
  [4, '4 wolne'],
  [5, '5 wolnych'],
  [11, '11 wolnych'],
  [12, '12 wolnych'],
  [14, '14 wolnych'],
  [22, '22 wolne'],
  [25, '25 wolnych'],
  [112, '112 wolnych'],
  [124, '124 wolne'],
  [0, '0 wolnych'],
])('Polish plural: %i -> %s', (n, text) => {
  expect(seats(n, 'wolne', 'wolnych')).toBe(text);
});
