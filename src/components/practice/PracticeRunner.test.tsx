import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { StrictMode } from 'react';
import { db } from '@/lib/db';
import { PracticeRunner } from './PracticeRunner';
import type { PracticeMode, WordPair } from '@/types';

const set = { id: 1, name: 'Dieren', languageA: 'nl', languageB: 'fr', createdAt: new Date(), updatedAt: new Date() };

async function renderRunner(mode: PracticeMode, words: [string, string][], direction: 'a-to-b' | 'b-to-a' = 'a-to-b') {
  await db.wordPairs.bulkAdd(words.map(([termA, termB]) => ({
    setId: 1, termA, termB,
    easeFactor: 2.5, interval: 0, nextReview: new Date(), correctCount: 0, incorrectCount: 0,
  })) as WordPair[]);
  const pairs = await db.wordPairs.toArray();
  render(
    <StrictMode>
      <PracticeRunner
        pairs={pairs} allPairs={pairs} sets={[set]} config={{ mode, direction, strict: false }}
        sessionSetId={1} backHref="/sets/1"
      />
    </StrictMode>
  );
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('PracticeRunner', () => {
  beforeEach(async () => {
    await db.wordPairs.clear();
    await db.practiceSessions.clear();
  });
  afterEach(cleanup);

  it('does not store a session before anything is answered', async () => {
    await renderRunner('flashcard', [['hond', 'chien']]);
    await new Promise(r => setTimeout(r, 50));
    expect(await db.practiceSessions.count()).toBe(0);
  });

  it('stores one session with the first-round score and keeps the mistake', async () => {
    await renderRunner('flashcard', [['hond', 'chien']]);
    click('Fout');
    expect(screen.getByText('Herhaling van foute woorden')).toBeTruthy();
    click('Goed');

    await screen.findByText('Klaar!');
    await waitFor(async () => expect(await db.practiceSessions.count()).toBe(1));
    expect((await db.practiceSessions.toArray())[0]).toMatchObject({ totalQuestions: 1, correctAnswers: 0, incorrectAnswers: 1 });
    await waitFor(async () =>
      expect((await db.wordPairs.toArray())[0]).toMatchObject({ correctCount: 1, incorrectCount: 1, interval: 1 }));
  });

  it('quick mode keeps earlier mistakes and schedules the word', async () => {
    await renderRunner('quick', [['hond', 'chien']]);
    for (const answer of ['Nog niet', 'Nog niet', 'Goed']) {
      click('Toon antwoord');
      click(answer);
    }

    await screen.findByText('Alles goed!');
    await waitFor(async () =>
      expect((await db.wordPairs.toArray())[0]).toMatchObject({ correctCount: 1, incorrectCount: 2, interval: 1 }));
    expect(await db.practiceSessions.toArray()).toMatchObject([{ mode: 'quick', totalQuestions: 1, correctAnswers: 0 }]);
  });

  it('pronounces the question in its own language', async () => {
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; constructor(public text: string) {} });
    const speak = vi.mocked(window.speechSynthesis.speak);
    speak.mockClear();

    await renderRunner('multiple-choice', [['huis', 'maison']], 'b-to-a');
    click('Uitspraak beluisteren');

    expect(speak.mock.calls[0][0]).toMatchObject({ text: 'maison', lang: 'fr-FR' });
    vi.unstubAllGlobals();
  });

  describe('typing', () => {
    const type = (placeholder: string, value: string) =>
      fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
    const firstPair = async () => (await db.wordPairs.toArray())[0];

    it('counts an overridden answer as correct only', async () => {
      await renderRunner('typing', [['snel', 'vite']]);
      type('Typ je antwoord...', 'rapide');
      click('Controleren');
      click('Mijn antwoord was toch goed');

      await screen.findByText('Klaar!');
      await waitFor(async () => expect(await firstPair()).toMatchObject({ correctCount: 1, incorrectCount: 0 }));
    });

    it('records "Weet ik niet" once as a mistake, without an override', async () => {
      await renderRunner('typing', [['snel', 'vite']]);
      click('Weet ik niet');
      expect(screen.queryByRole('button', { name: 'Mijn antwoord was toch goed' })).toBeNull();
      type('Typ het juiste antwoord...', 'vite');
      click('Controleren');
      click('Volgende');

      await screen.findByText('Herhaling van foute woorden');
      await waitFor(async () => expect(await firstPair()).toMatchObject({ correctCount: 0, incorrectCount: 1 }));
    });
  });
});
