import type { PracticeConfig, WordPair } from '@/types';

/** Eén oefenvraag. De richting ligt vast zodra de kaart is gemaakt, zodat een
 *  re-render (bijv. door een Dexie live-query) vraag en antwoord nooit omwisselt. */
export interface PracticeCard {
  pair: WordPair;
  question: string;
  answer: string;
  /** true als er van taal B naar taal A wordt gevraagd. */
  reversed: boolean;
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function createCard(pair: WordPair, direction: PracticeConfig['direction']): PracticeCard {
  const reversed = direction === 'random' ? Math.random() > 0.5 : direction === 'b-to-a';
  return reversed
    ? { pair, question: pair.termB, answer: pair.termA, reversed }
    : { pair, question: pair.termA, answer: pair.termB, reversed };
}

export function createCards(pairs: WordPair[], direction: PracticeConfig['direction']): PracticeCard[] {
  return shuffleArray(pairs).map(pair => createCard(pair, direction));
}

const normalize = (text: string) => text.trim().toLowerCase();

/** Meerkeuze-opties: het juiste antwoord plus maximaal 3 afleiders uit dezelfde set,
 *  in dezelfde taal als het antwoord. Dubbele opties en andere goede vertalingen
 *  van dezelfde vraag vallen af. */
export function buildOptions(card: PracticeCard, allPairs: WordPair[]): string[] {
  const seen = new Set([normalize(card.answer)]);
  const distractors: string[] = [];

  for (const pair of shuffleArray(allPairs)) {
    if (distractors.length === 3) break;
    if (pair.setId !== card.pair.setId) continue;

    const question = card.reversed ? pair.termB : pair.termA;
    const answer = card.reversed ? pair.termA : pair.termB;
    if (normalize(question) === normalize(card.question) || seen.has(normalize(answer))) continue;

    seen.add(normalize(answer));
    distractors.push(answer);
  }

  return shuffleArray([...distractors, card.answer]);
}
