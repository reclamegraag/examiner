import type { PracticeConfig, PracticeFilter, PracticeMode, WordPair, WordSet } from '@/types';
import { prioritize, selectToday } from './study-plan';

export interface PracticeSettings extends PracticeConfig {
  filter: PracticeFilter;
  /** Maximaal aantal woorden per sessie; null = alles. */
  limit: number | null;
}

const MODES: PracticeMode[] = ['flashcard', 'typing', 'multiple-choice', 'quick'];
const DIRECTIONS: PracticeConfig['direction'][] = ['a-to-b', 'b-to-a', 'random'];
const FILTERS: PracticeFilter[] = ['all', 'today', 'mistakes'];

function oneOf<T extends string>(value: string | null, allowed: T[]): T {
  return allowed.includes(value as T) ? (value as T) : allowed[0];
}

export function parsePracticeSettings(params: Pick<URLSearchParams, 'get'>): PracticeSettings {
  const limit = parseInt(params.get('limit') ?? '');
  return {
    mode: oneOf(params.get('mode'), MODES),
    direction: oneOf(params.get('direction'), DIRECTIONS),
    filter: oneOf(params.get('filter'), FILTERS),
    limit: limit > 0 ? limit : null,
    strict: params.get('strict') === '1',
  };
}

export function practiceSettingsToQuery({ mode, direction, filter, limit, strict }: PracticeSettings): string {
  return new URLSearchParams({
    mode,
    direction,
    ...(filter !== 'all' ? { filter } : {}),
    ...(limit ? { limit: String(limit) } : {}),
    ...(strict ? { strict: '1' } : {}),
  }).toString();
}

export function filterPairs(filter: PracticeFilter, sets: WordSet[], pairs: WordPair[], now?: Date): WordPair[] {
  switch (filter) {
    case 'today': return selectToday(sets, pairs, now);
    case 'mistakes': return pairs.filter(p => p.incorrectCount > 0);
    default: return pairs;
  }
}

export function selectPairs(
  { filter, limit }: Pick<PracticeSettings, 'filter' | 'limit'>,
  sets: WordSet[],
  pairs: WordPair[],
  now?: Date
): WordPair[] {
  const candidates = filterPairs(filter, sets, pairs, now);
  if (!limit || candidates.length <= limit) return candidates;
  return (filter === 'today' ? candidates : prioritize(candidates, now)).slice(0, limit);
}
