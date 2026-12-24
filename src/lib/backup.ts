import { db } from './db';
import type { PracticeSession, WordPair, WordSet } from '@/types';

const BACKUP_VERSION = 1;

export interface Backup {
  app: 'examiner';
  version: number;
  exportedAt: string;
  wordSets: WordSet[];
  wordPairs: WordPair[];
  practiceSessions: PracticeSession[];
}

export class BackupError extends Error {}

export async function createBackup(): Promise<Backup> {
  return db.transaction('r', db.wordSets, db.wordPairs, db.practiceSessions, async () => ({
    app: 'examiner' as const,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    wordSets: await db.wordSets.toArray(),
    wordPairs: await db.wordPairs.toArray(),
    practiceSessions: await db.practiceSessions.toArray(),
  }));
}

type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

function check(condition: boolean): asserts condition {
  if (!condition) throw new BackupError('Dit back-upbestand is beschadigd.');
}

function parseDate(value: unknown): Date {
  check(typeof value === 'string');
  const date = new Date(value);
  check(!Number.isNaN(date.getTime()));
  return date;
}

function parseRows<T>(value: unknown, parse: (row: Row) => T): T[] {
  check(Array.isArray(value));
  return value.map(row => {
    check(isRow(row));
    return parse(row);
  });
}

function checkTypes(row: Row, strings: string[], numbers: string[]) {
  check(strings.every(key => typeof row[key] === 'string'));
  check(numbers.every(key => Number.isFinite(row[key])));
}

/** Leest en controleert een back-up. Gooit een BackupError met een leesbare melding. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('Dit is geen Examiner-back-up.');
  }
  if (!isRow(data) || data.app !== 'examiner') throw new BackupError('Dit is geen Examiner-back-up.');
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) {
    throw new BackupError('Deze back-up komt uit een nieuwere versie van Examiner.');
  }

  const wordSets = parseRows(data.wordSets, row => {
    check(isId(row.id));
    checkTypes(row, ['name', 'languageA', 'languageB'], []);
    check(row.testDate === undefined || /^\d{4}-\d{2}-\d{2}$/.test(String(row.testDate)));
    return { ...row, createdAt: parseDate(row.createdAt), updatedAt: parseDate(row.updatedAt) } as unknown as WordSet;
  });
  const setIds = new Set(wordSets.map(set => set.id));
  check(setIds.size === wordSets.length);

  const wordPairs = parseRows(data.wordPairs, row => {
    check(isId(row.id) && setIds.has(row.setId as number));
    checkTypes(row, ['termA', 'termB'], ['easeFactor', 'interval', 'correctCount', 'incorrectCount']);
    return {
      ...row,
      nextReview: parseDate(row.nextReview),
      ...(row.firstPractice !== undefined ? { firstPractice: parseDate(row.firstPractice) } : {}),
      ...(row.lastPractice !== undefined ? { lastPractice: parseDate(row.lastPractice) } : {}),
    } as unknown as WordPair;
  });
  check(new Set(wordPairs.map(pair => pair.id)).size === wordPairs.length);

  const practiceSessions = parseRows(data.practiceSessions, row => {
    check(isId(row.id) && Array.isArray(row.reviewedPairs));
    checkTypes(row, ['mode'], ['setId', 'totalQuestions', 'correctAnswers', 'incorrectAnswers']);
    return {
      ...row,
      startedAt: parseDate(row.startedAt),
      ...(row.completedAt !== undefined ? { completedAt: parseDate(row.completedAt) } : {}),
    } as unknown as PracticeSession;
  });
  check(new Set(practiceSessions.map(session => session.id)).size === practiceSessions.length);

  return { app: 'examiner', version: data.version, exportedAt: parseDate(data.exportedAt).toISOString(), wordSets, wordPairs, practiceSessions };
}

/** Vervangt alle gegevens door die uit de back-up. Alles of niets: bij een fout blijft de oude inhoud staan. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.wordSets, db.wordPairs, db.practiceSessions, async () => {
    await Promise.all([db.wordSets.clear(), db.wordPairs.clear(), db.practiceSessions.clear()]);
    await db.wordSets.bulkAdd(backup.wordSets);
    await db.wordPairs.bulkAdd(backup.wordPairs);
    await db.practiceSessions.bulkAdd(backup.practiceSessions);
  });
}
