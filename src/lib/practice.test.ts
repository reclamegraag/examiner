import { describe, it, expect } from 'vitest';
import { buildOptions, createCard, createCards } from '@/lib/practice';
import type { WordPair } from '@/types';

function makePair(id: number, termA: string, termB: string, setId = 1): WordPair {
  return {
    id, setId, termA, termB,
    easeFactor: 2.5, interval: 0, nextReview: new Date(), correctCount: 0, incorrectCount: 0,
  };
}

const pairs = [
  makePair(1, 'hond', 'chien'),
  makePair(2, 'kat', 'chat'),
  makePair(3, 'huis', 'maison'),
  makePair(4, 'boom', 'arbre'),
  makePair(5, 'fiets', 'vélo'),
];

describe('createCard', () => {
  it('asks B and expects A when reversed', () => {
    expect(createCard(pairs[0], 'b-to-a')).toMatchObject({ question: 'chien', answer: 'hond', reversed: true });
  });

  it('keeps every pair exactly once', () => {
    const cards = createCards(pairs, 'random');
    expect(cards.map(c => c.pair.id).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('buildOptions', () => {
  it.each(['a-to-b', 'b-to-a'] as const)('only offers options in the answer language (%s)', direction => {
    const answers = pairs.map(p => (direction === 'a-to-b' ? p.termB : p.termA));

    for (let i = 0; i < 20; i++) {
      const card = createCard(pairs[2], direction);
      const options = buildOptions(card, pairs);

      expect(options).toHaveLength(4);
      expect(options).toContain(card.answer);
      expect(options.every(o => answers.includes(o))).toBe(true);
    }
  });

  it('never offers the same option twice', () => {
    const duplicates = [pairs[0], makePair(6, 'poes', 'chat'), makePair(7, 'kat', 'Chat '), makePair(8, 'teef', 'chien')];
    const options = buildOptions(createCard(pairs[0], 'a-to-b'), duplicates);

    expect(options.map(o => o.trim().toLowerCase()).sort()).toEqual(['chat', 'chien']);
  });

  it('leaves out other valid translations of the same question', () => {
    const synonyms = [makePair(1, 'snel', 'vite'), makePair(2, 'snel', 'rapide'), makePair(3, 'traag', 'lent')];
    const options = buildOptions(createCard(synonyms[0], 'a-to-b'), synonyms);

    expect(options.sort()).toEqual(['lent', 'vite']);
  });

  it('ignores words from other sets', () => {
    const options = buildOptions(createCard(pairs[0], 'a-to-b'), [...pairs.slice(0, 2), makePair(9, 'Hund', 'dog', 2)]);
    expect(options.sort()).toEqual(['chat', 'chien']);
  });
});
