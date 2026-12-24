'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button, ProgressBar, CircularProgress } from '@/components/ui';
import { useSpeech, recordAnswer } from '@/hooks';
import { faVolumeHigh, faArrowLeft, faCheck, faXmark, faRedo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { createCards, type PracticeCard } from '@/lib/practice';
import type { ReviewedPair } from '@/types';
import { getCardLanguages, type PracticeRunnerProps, type SessionResult } from './PracticeRunner';

type QuickModeProps = PracticeRunnerProps & { onComplete: (result: SessionResult) => void };

export function QuickMode({ pairs: pairsProp, sets, config, backHref, completeActions, onComplete }: QuickModeProps) {
  const { speakText, isSupported } = useSpeech();

  const [pairs] = useState(pairsProp);
  const [queue, setQueue] = useState<PracticeCard[]>(() => createCards(pairs, config.direction));
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewedPairs, setReviewedPairs] = useState<ReviewedPair[]>([]);
  const sessionStartedAt = useRef<Date | null>(null);
  const questionStartedAt = useRef(0);
  const sessionSaved = useRef(false);

  const currentCard: PracticeCard | null = queue[0] ?? null;
  const isComplete = queue.length === 0;
  const completedCount = pairs.length - queue.length;
  const progress = pairs.length > 0 ? (completedCount / pairs.length) * 100 : 0;
  const correctCount = reviewedPairs.filter(r => r.correct).length;
  const incorrectCount = reviewedPairs.length - correctCount;
  const question = currentCard?.question ?? '';
  const correctAnswer = currentCard?.answer ?? '';

  useEffect(() => {
    questionStartedAt.current = Date.now();
  }, [reviewedPairs.length]);

  const handleShowAnswer = () => {
    setShowAnswer(true);
  };

  const handleAnswer = (isCorrect: boolean) => {
    if (!currentCard) return;
    const { pair } = currentCard;
    const timeMs = Date.now() - questionStartedAt.current;
    const isRetry = reviewedPairs.some(r => r.pairId === pair.id);

    setReviewedPairs(prev => [...prev, {
      pairId: pair.id!,
      termA: pair.termA,
      termB: pair.termB,
      correct: isCorrect,
      timeSpent: timeMs,
    }]);
    setQueue(prev => (isCorrect ? prev.slice(1) : [...prev.slice(1), currentCard]));
    setShowAnswer(false);
    recordAnswer(pair.id!, isCorrect, { timeMs, isRetry });
  };

  useEffect(() => {
    if (!isComplete) {
      sessionStartedAt.current ??= new Date();
      return;
    }
    if (sessionSaved.current) return;
    sessionSaved.current = true;

    // Score van de eerste keer dat elk woord langskwam.
    const firstTryCorrect = reviewedPairs.filter((r, i) =>
      r.correct && reviewedPairs.findIndex(p => p.pairId === r.pairId) === i
    ).length;

    onComplete({
      startedAt: sessionStartedAt.current ?? new Date(),
      completedAt: new Date(),
      totalQuestions: pairs.length,
      correctAnswers: firstTryCorrect,
      incorrectAnswers: pairs.length - firstTryCorrect,
      reviewedPairs,
    });
    sessionStartedAt.current = null;
  }, [isComplete, pairs, reviewedPairs, onComplete]);

  const handleReset = () => {
    setQueue(createCards(pairs, config.direction));
    setShowAnswer(false);
    setReviewedPairs([]);
    sessionSaved.current = false;
  };

  const handleSpeak = () => {
    if (isSupported && currentCard) {
      speakText(question, getCardLanguages(currentCard, sets).questionLanguage);
    }
  };

  if (isComplete) {
    return (
      <div className="flex flex-col items-center justify-center px-4 pt-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="bg-card border-2 border-border-bold rounded-3xl p-8 shadow-brutal inline-block">
            <CircularProgress
              value={completedCount}
              max={pairs.length}
              size={140}
              color="success"
            />
          </div>
          <h2 className="text-2xl font-bold mt-6 mb-2">Alles goed!</h2>
          <p className="text-muted font-medium mb-2">
            {completedCount} van {pairs.length} woorden onder de knie
          </p>
          <p className="text-sm text-muted mb-6 font-medium">
            {correctCount} goed, {incorrectCount} fout
          </p>
          {completeActions && (
            <div className="flex flex-col gap-3 max-w-xs mx-auto mb-3">{completeActions}</div>
          )}
          <div className="flex flex-wrap gap-3 max-w-xs mx-auto justify-center">
            <Button
              variant="secondary"
              onClick={handleReset}
              icon={<FontAwesomeIcon icon={faRedo} />}
            >
              Opnieuw
            </Button>
            <Link href={backHref}>
              <Button>
                Terug
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <div className="flex items-center justify-between mb-1">
        <Link href={backHref} aria-label="Stoppen" className="p-2 text-muted hover:text-foreground transition-colors">
          <FontAwesomeIcon icon={faArrowLeft} className="w-5 h-5" />
        </Link>
        <span className="text-sm text-muted font-bold bg-card px-3 py-1 rounded-lg border-2 border-border">
          {completedCount} / {pairs.length} onder de knie
        </span>
      </div>
      <ProgressBar value={progress} color="success" size="sm" />

      <div className="flex flex-col items-center pt-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-4">
            {isSupported && (
              <button
                type="button"
                aria-label="Uitspraak beluisteren"
                onClick={handleSpeak}
                className="mb-2 p-2 text-muted hover:text-accent transition-colors"
              >
                <FontAwesomeIcon icon={faVolumeHigh} className="w-5 h-5" />
              </button>
            )}
            <p className="text-2xl md:text-3xl font-bold">{question}</p>
            <p className="text-sm text-muted mt-2 font-medium">
              <span className="bg-warning-light px-2 py-0.5 rounded-md border border-warning/30 text-warning font-bold">
                {queue.length} resterend
              </span>
            </p>
          </div>

          <div className={`mb-3 ${!showAnswer ? 'invisible' : ''}`}>
            <div className="bg-accent-light border-2 border-accent rounded-2xl p-4 shadow-brutal-sm">
              <p className="text-2xl font-bold text-accent">{showAnswer ? correctAnswer : '\u00A0'}</p>
            </div>
          </div>

          {!showAnswer ? (
            <Button
              size="lg"
              className="w-full"
              onClick={handleShowAnswer}
            >
              Toon antwoord
            </Button>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="danger"
                  size="lg"
                  className="flex-1"
                  onClick={() => handleAnswer(false)}
                  icon={<FontAwesomeIcon icon={faXmark} />}
                >
                  Nog niet
                </Button>
                <Button
                  size="lg"
                  className="flex-1 !bg-success !border-border-bold hover:!bg-success/90"
                  onClick={() => handleAnswer(true)}
                  icon={<FontAwesomeIcon icon={faCheck} />}
                >
                  Goed
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
