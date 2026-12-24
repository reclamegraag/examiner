import { describe, it, expect } from 'vitest';
import { daysUntil, planToday, prioritize, selectToday, toDateString } from '@/lib/study-plan';
import { parsePracticeSettings, practiceSettingsToQuery, selectPairs } from '@/lib/practice-settings';
import { applyAnswer } from '@/lib/spaced-repetition';
import type { WordPair, WordSet } from '@/types';

const now = new Date(2026, 0, 10, 9, 0);
const day = (d: number) => new Date(2026, 0, d, 12, 0);

function makePair(id: number, overrides: Partial<WordPair> = {}): WordPair {
  return {
    id, setId: 1, termA: `a${id}`, termB: `b${id}`,
    easeFactor: 2.5, interval: 0, nextReview: day(1), correctCount: 0, incorrectCount: 0, ...overrides,
  };
}
const newPairs = (count: number) => Array.from({ length: count }, (_, i) => makePair(i + 1));
const practiced = (id: number, last: number, next: number) =>
  makePair(id, { firstPractice: day(last), lastPractice: day(last), nextReview: day(next), interval: next - last });
const ids = (pairs: WordPair[]) => pairs.map(p => p.id);

describe('daysUntil', () => {
  it('counts calendar days', () => {
    expect(daysUntil('2026-01-10', now)).toBe(0);
    expect(daysUntil('2026-01-16', now)).toBe(6);
    expect(daysUntil('2026-01-09', now)).toBe(-1);
  });

  it('formats dates in local time', () => {
    expect(toDateString(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});

describe('planToday', () => {
  it('without a test date only contains practised words that are due', () => {
    const plan = planToday([...newPairs(3), practiced(4, 5, 10), practiced(5, 9, 15)], undefined, now);
    expect(plan.daysLeft).toBeNull();
    expect(ids(plan.review)).toEqual([4]);
    expect(plan.fresh).toEqual([]);
  });

  it('spreads new words over the days before the test', () => {
    expect(planToday(newPairs(20), '2026-01-16', now).fresh).toHaveLength(4);
  });

  it('does not hand out extra new words after today’s portion is done', () => {
    const pairs = newPairs(20).map((p, i) => (i < 4 ? { ...p, ...applyAnswer(p, true, { now }) } : p));
    const plan = planToday(pairs, '2026-01-16', now);
    expect(plan.fresh).toEqual([]);
    expect(plan.review).toEqual([]);
  });

  it('introduces every word before the last day when following the plan', () => {
    let pairs = newPairs(23);
    for (let d = 10; d <= 14; d++) {
      const today = new Date(2026, 0, d, 9, 0);
      const plan = planToday(pairs, '2026-01-16', today);
      const planned = new Set(ids([...plan.review, ...plan.fresh]));
      pairs = pairs.map(p => (planned.has(p.id) ? { ...p, ...applyAnswer(p, true, { now: today }) } : p));
    }
    expect(pairs.filter(p => !p.lastPractice)).toEqual([]);
    expect(planToday(pairs, '2026-01-16', new Date(2026, 0, 15, 9, 0)).review).toHaveLength(23);
  });

  it('repeats everything once on the day before the test', () => {
    const plan = planToday([makePair(1), practiced(2, 9, 20), practiced(3, 10, 11)], '2026-01-11', now);
    expect(ids(plan.review)).toEqual([2]);
    expect(ids(plan.fresh)).toEqual([1]);
  });

  it('falls back to normal repetition after the test', () => {
    const plan = planToday([makePair(1), practiced(2, 5, 9)], '2026-01-09', now);
    expect(plan).toMatchObject({ daysLeft: null, fresh: [] });
    expect(ids(plan.review)).toEqual([2]);
  });
});

describe('selectToday', () => {
  it('combines sets, most overdue first', () => {
    const sets = [{ id: 1 }, { id: 2, testDate: '2026-01-11' }] as WordSet[];
    const pairs = [practiced(1, 5, 10), { ...practiced(2, 1, 7), setId: 2 }, makePair(3, { setId: 2 }), makePair(4)];
    expect(ids(selectToday(sets, pairs, now))).toEqual([2, 1, 3]);
  });
});

describe('selectPairs', () => {
  const pairs = [practiced(1, 9, 15), practiced(2, 8, 14), makePair(3), practiced(4, 5, 10)];

  it('orders by due, new, then longest ago', () => {
    expect(ids(prioritize(pairs, now))).toEqual([4, 3, 2, 1]);
  });

  it('limits to the most useful words', () => {
    expect(ids(selectPairs({ filter: 'all', limit: 2 }, [], pairs, now))).toEqual([4, 3]);
    expect(selectPairs({ filter: 'all', limit: null }, [], pairs, now)).toHaveLength(4);
  });
});

describe('practice settings in the URL', () => {
  it('survives a round trip', () => {
    const settings = { mode: 'typing', direction: 'random', filter: 'today', limit: 20, strict: true } as const;
    expect(parsePracticeSettings(new URLSearchParams(practiceSettingsToQuery(settings)))).toEqual(settings);
  });

  it('falls back to defaults for unknown values', () => {
    expect(parsePracticeSettings(new URLSearchParams('mode=x&limit=-3&filter=y'))).toEqual({
      mode: 'flashcard', direction: 'a-to-b', filter: 'all', limit: null, strict: false,
    });
  });
});
