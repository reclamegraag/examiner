'use client';

import { useState, useCallback, useRef } from 'react';
import type { WordPair, ReviewedPair, PracticeConfig } from '@/types';
import { createCards, shuffleArray, type PracticeCard } from '@/lib/practice';

interface RoundStats {
  correct: number;
  incorrect: number;
  total: number;
}

/** Een oefensessie: eerst alle woorden, daarna herhaalrondes met de foute woorden.
 *  `pairs` wordt bij het starten vastgelegd; wijzigingen daarna hebben geen invloed. */
export function usePracticeSession(pairs: WordPair[], direction: PracticeConfig['direction']) {
  const [initialPairs] = useState(pairs);
  const [queue, setQueue] = useState<PracticeCard[]>(() => createCards(initialPairs, direction));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reviewedPairs, setReviewedPairs] = useState<ReviewedPair[]>([]);
  const [isRetryRound, setIsRetryRound] = useState(false);
  const [firstRoundStats, setFirstRoundStats] = useState<RoundStats | null>(null);
  const [questionKey, setQuestionKey] = useState(0);
  const incorrectInRound = useRef<Set<number>>(new Set());

  const currentCard: PracticeCard | null = queue[currentIndex] ?? null;
  const totalQuestions = queue.length;
  const progress = totalQuestions > 0 ? (currentIndex / totalQuestions) * 100 : 0;
  const isComplete = totalQuestions > 0 && currentIndex >= totalQuestions;

  const answer = useCallback((isCorrect: boolean, timeMs?: number) => {
    if (!currentCard) return;
    const { pair } = currentCard;

    setReviewedPairs(prev => [...prev, {
      pairId: pair.id!,
      termA: pair.termA,
      termB: pair.termB,
      correct: isCorrect,
      timeSpent: timeMs,
    }]);

    if (!isCorrect) incorrectInRound.current.add(pair.id!);
  }, [currentCard]);

  const next = useCallback(() => {
    const nextIndex = currentIndex + 1;
    const incorrect = incorrectInRound.current;
    setQuestionKey(prev => prev + 1);

    if (nextIndex < queue.length) {
      setCurrentIndex(nextIndex);
      return;
    }

    if (!isRetryRound) {
      setFirstRoundStats({
        correct: queue.length - incorrect.size,
        incorrect: incorrect.size,
        total: queue.length,
      });
    }

    if (incorrect.size > 0) {
      // Zelfde richting als waarin het fout ging.
      setQueue(shuffleArray(queue.filter(card => incorrect.has(card.pair.id!))));
      setCurrentIndex(0);
      setIsRetryRound(true);
      incorrectInRound.current = new Set();
      return;
    }

    setCurrentIndex(nextIndex);
  }, [currentIndex, queue, isRetryRound]);

  const reset = useCallback(() => {
    setQueue(createCards(initialPairs, direction));
    setCurrentIndex(0);
    setReviewedPairs([]);
    setIsRetryRound(false);
    setFirstRoundStats(null);
    setQuestionKey(prev => prev + 1);
    incorrectInRound.current = new Set();
  }, [initialPairs, direction]);

  return {
    currentCard,
    currentIndex,
    totalQuestions,
    reviewedPairs,
    progress,
    isComplete,
    isRetryRound,
    questionKey,
    /** De score is die van de eerste ronde. */
    stats: firstRoundStats ?? { correct: 0, incorrect: 0, total: 0 },
    answer,
    next,
    reset,
  };
}
