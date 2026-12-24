import type { WordPair, WordSet } from '@/types';
import { isDue } from './spaced-repetition';

/** `setId` van sessies die over meerdere sets heen gaan. Dexie nummert vanaf 1. */
export const REVIEW_SET_ID = 0;

export interface TodayPlan {
  /** Dagen tot de toets, of null als er geen (toekomstige) toets is. */
  daysLeft: number | null;
  /** Eerder geoefende woorden die vandaag aan de beurt zijn. */
  review: WordPair[];
  /** Nieuwe woorden die vandaag geleerd moeten worden om de toets te halen. */
  fresh: WordPair[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isToday(date: Date | undefined, now: Date): boolean {
  return !!date && startOfDay(new Date(date)).getTime() === startOfDay(now).getTime();
}

export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Aantal kalenderdagen tot een datum in de vorm JJJJ-MM-DD (0 = vandaag). */
export function daysUntil(dateString: string, now: Date = new Date()): number {
  const [year, month, day] = dateString.split('-').map(Number);
  const diff = new Date(year, month - 1, day).getTime() - startOfDay(now).getTime();
  // Afronden vangt de zomer-/wintertijdwissel op.
  return Math.round(diff / 86_400_000);
}

export function isNew(pair: WordPair): boolean {
  return !pair.lastPractice;
}

/** Bepaalt wat er vandaag voor één set geoefend moet worden.
 *
 *  Met een toetsdatum worden nieuwe woorden gelijk verdeeld over de dagen tot
 *  twee dagen voor de toets. De dag ervoor (en de dag zelf) komt alles nog een
 *  keer langs. Zonder toetsdatum telt alleen de gewone herhaalplanning. */
export function planToday(pairs: WordPair[], testDate?: string, now: Date = new Date()): TodayPlan {
  const days = testDate ? daysUntil(testDate, now) : -1;
  const daysLeft = days >= 0 ? days : null;
  const newPairs = pairs.filter(isNew);
  const practiced = pairs.filter(p => !isNew(p));

  if (daysLeft === null) {
    return { daysLeft, review: practiced.filter(p => isDue(p, now)), fresh: [] };
  }

  if (daysLeft <= 1) {
    return { daysLeft, review: practiced.filter(p => !isToday(p.lastPractice, now)), fresh: newPairs };
  }

  const learnedToday = practiced.filter(p => isToday(p.firstPractice, now)).length;
  const perDay = Math.ceil((newPairs.length + learnedToday) / (daysLeft - 1));
  return {
    daysLeft,
    review: practiced.filter(p => isDue(p, now)),
    fresh: newPairs.slice(0, Math.max(0, perDay - learnedToday)),
  };
}

const byDate = (key: 'nextReview' | 'lastPractice') => (a: WordPair, b: WordPair) =>
  new Date(a[key] ?? 0).getTime() - new Date(b[key] ?? 0).getTime();

/** Alle woorden voor vandaag, over meerdere sets heen; herhalingen eerst. */
export function selectToday(sets: WordSet[], pairs: WordPair[], now: Date = new Date()): WordPair[] {
  const plans = sets.map(set => planToday(pairs.filter(p => p.setId === set.id), set.testDate, now));
  return [
    ...plans.flatMap(p => p.review).sort(byDate('nextReview')),
    ...plans.flatMap(p => p.fresh),
  ];
}

/** Zet de nuttigste woorden vooraan: eerst wat herhaald moet worden, dan nieuwe
 *  woorden, dan de woorden die het langst geleden geoefend zijn. */
export function prioritize(pairs: WordPair[], now: Date = new Date()): WordPair[] {
  const practiced = pairs.filter(p => !isNew(p));
  return [
    ...practiced.filter(p => isDue(p, now)).sort(byDate('nextReview')),
    ...pairs.filter(isNew),
    ...practiced.filter(p => !isDue(p, now)).sort(byDate('lastPractice')),
  ];
}
