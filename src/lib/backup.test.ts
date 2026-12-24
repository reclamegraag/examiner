import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/lib/db';
import { createBackup, parseBackup, restoreBackup } from '@/lib/backup';

const date = new Date('2026-01-10T09:00:00Z');

async function seed() {
  await Promise.all([db.wordSets.clear(), db.wordPairs.clear(), db.practiceSessions.clear()]);
  await db.wordSets.add({ id: 7, name: 'Dieren', languageA: 'nl', languageB: 'fr', createdAt: date, updatedAt: date, testDate: '2026-01-16' });
  await db.wordPairs.add({
    id: 11, setId: 7, termA: 'hond', termB: 'chien', easeFactor: 2.3, interval: 6,
    nextReview: date, correctCount: 2, incorrectCount: 1, firstPractice: date, lastPractice: date,
  });
  await db.practiceSessions.add({
    id: 3, setId: 7, mode: 'typing', startedAt: date, completedAt: date,
    totalQuestions: 1, correctAnswers: 1, incorrectAnswers: 0, reviewedPairs: [{ pairId: 11, termA: 'hond', termB: 'chien', correct: true }],
  });
}

const contents = async () => [await db.wordSets.toArray(), await db.wordPairs.toArray(), await db.practiceSessions.toArray()];

describe('backup', () => {
  beforeEach(seed);

  it('restores everything exactly, including progress and dates', async () => {
    const before = await contents();
    const text = JSON.stringify(await createBackup());

    await db.wordPairs.clear();
    await db.wordSets.update(7, { name: 'Anders' });
    await db.wordSets.add({ name: 'Extra', languageA: 'nl', languageB: 'en', createdAt: date, updatedAt: date });
    await restoreBackup(parseBackup(text));

    expect(await contents()).toEqual(before);
  });

  it.each([
    ['no JSON', 'hallo', 'geen Examiner-back-up'],
    ['another file', '{"foo":1}', 'geen Examiner-back-up'],
    ['a newer version', '{"app":"examiner","version":99}', 'nieuwere versie'],
    ['missing tables', '{"app":"examiner","version":1}', 'beschadigd'],
  ])('rejects %s', (_, text, message) => {
    expect(() => parseBackup(text)).toThrow(message);
  });

  it('rejects words that belong to a missing set and invalid dates', async () => {
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect(() => parseBackup(JSON.stringify({ ...backup, wordSets: [] }))).toThrow('beschadigd');
    backup.wordPairs[0].nextReview = 'gisteren';
    expect(() => parseBackup(JSON.stringify(backup))).toThrow('beschadigd');
  });

  it('keeps the current data when restoring fails halfway', async () => {
    const before = await contents();
    const backup = parseBackup(JSON.stringify(await createBackup()));
    await expect(restoreBackup({ ...backup, wordPairs: [backup.wordPairs[0], backup.wordPairs[0]] })).rejects.toThrow();
    expect(await contents()).toEqual(before);
  });
});
