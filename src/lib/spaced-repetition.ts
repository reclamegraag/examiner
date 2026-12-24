import type { SpacedRepetitionResult, Quality, WordPair } from '@/types';

export function calculateNextReview(
  quality: Quality,
  currentEaseFactor: number,
  currentInterval: number,
  now: Date = new Date()
): SpacedRepetitionResult {
  let easeFactor = currentEaseFactor;
  let interval = currentInterval;

  if (quality < 3) {
    interval = 1;
  } else {
    if (currentInterval === 0) {
      interval = 1;
    } else if (currentInterval === 1) {
      interval = 6;
    } else {
      interval = Math.round(currentInterval * easeFactor);
    }
  }

  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const nextReview = new Date(now);
  nextReview.setDate(nextReview.getDate() + interval);

  return { easeFactor, interval, nextReview };
}

export function getQualityFromCorrect(isCorrect: boolean, timeHint?: number): Quality {
  if (!isCorrect) return 0;
  if (timeHint && timeHint < 3000) return 5;
  if (timeHint && timeHint < 5000) return 4;
  return 3;
}

function endOfDay(date: Date): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

/** Herhalingen gelden per dag: een woord dat vanavond pas aan de beurt is, telt vanochtend al mee. */
export function isDue(pair: Pick<WordPair, 'nextReview'>, now: Date = new Date()): boolean {
  return new Date(pair.nextReview) <= endOfDay(now);
}

interface AnswerContext {
  timeMs?: number;
  /** Het woord kwam in deze sessie al eerder langs. */
  isRetry?: boolean;
  now?: Date;
}

/** Berekent de nieuwe statistieken en planning van een woord na één antwoord.
 *
 *  De planning verandert alleen als het antwoord iets nieuws zegt: een fout woord
 *  dat je een minuut later wél weet, of een woord dat nog niet aan de beurt was,
 *  mag niet dagen vooruit worden geschoven. */
export function applyAnswer(
  pair: WordPair,
  isCorrect: boolean,
  { timeMs, isRetry = false, now = new Date() }: AnswerContext = {}
): Partial<WordPair> {
  const reschedule = !isRetry && (!isCorrect || isDue(pair, now));

  return {
    ...(reschedule
      ? calculateNextReview(getQualityFromCorrect(isCorrect, timeMs), pair.easeFactor, pair.interval, now)
      : {}),
    correctCount: pair.correctCount + (isCorrect ? 1 : 0),
    incorrectCount: pair.incorrectCount + (isCorrect ? 0 : 1),
    ...(pair.lastPractice ? {} : { firstPractice: now }),
    lastPractice: now,
  };
}
