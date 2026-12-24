'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePracticeSession, useCreatePracticeSession, recordAnswer } from '@/hooks';
import { Button, CircularProgress } from '@/components/ui';
import type { PracticeConfig, PracticeSession, WordPair, WordSet } from '@/types';
import type { PracticeCard } from '@/lib/practice';
import { FlashcardMode } from './FlashcardMode';
import { TypingMode } from './TypingMode';
import { MultipleChoiceMode } from './MultipleChoiceMode';
import { QuickMode } from './QuickMode';

export interface PracticeRunnerProps {
  /** De te oefenen woorden. Worden bij het mounten vastgelegd. */
  pairs: WordPair[];
  /** Alle woorden van de betrokken sets, voor meerkeuze-afleiders. */
  allPairs: WordPair[];
  /** De sets waar `pairs` uit komen, voor de talen. */
  sets: WordSet[];
  config: PracticeConfig;
  /** Onder welke set de sessie wordt opgeslagen. */
  sessionSetId: number;
  backHref: string;
  /** Extra knoppen op het eindscherm. */
  completeActions?: React.ReactNode;
}

export type SessionResult = Omit<PracticeSession, 'id' | 'setId' | 'mode'>;

export function PracticeRunner(props: PracticeRunnerProps) {
  const { config, sessionSetId } = props;
  const { create } = useCreatePracticeSession();

  const handleComplete = (result: SessionResult) => {
    create({ ...result, setId: sessionSetId, mode: config.mode });
  };

  return config.mode === 'quick' ? (
    <QuickMode {...props} onComplete={handleComplete} />
  ) : (
    <RoundsRunner {...props} onComplete={handleComplete} />
  );
}

export function getCardLanguages(card: PracticeCard, sets: WordSet[]) {
  const set = sets.find(s => s.id === card.pair.setId);
  const a = set?.languageA ?? '';
  const b = set?.languageB ?? '';
  return card.reversed
    ? { questionLanguage: b, answerLanguage: a }
    : { questionLanguage: a, answerLanguage: b };
}

function RoundsRunner({
  pairs,
  allPairs,
  sets,
  config,
  backHref,
  completeActions,
  onComplete,
}: PracticeRunnerProps & { onComplete: (result: SessionResult) => void }) {
  const session = usePracticeSession(pairs, config.direction);
  const { currentCard, isComplete, isRetryRound, questionKey, reviewedPairs, stats } = session;

  const sessionSaved = useRef(false);
  const startedAt = useRef<Date | null>(null);

  useEffect(() => {
    if (!isComplete) {
      sessionSaved.current = false;
      startedAt.current ??= new Date();
      return;
    }
    if (sessionSaved.current) return;
    sessionSaved.current = true;
    onComplete({
      startedAt: startedAt.current ?? new Date(),
      completedAt: new Date(),
      totalQuestions: stats.total,
      correctAnswers: stats.correct,
      incorrectAnswers: stats.incorrect,
      reviewedPairs,
    });
    startedAt.current = null;
  }, [isComplete, stats, reviewedPairs, onComplete]);

  if (isComplete) {
    const score = stats.total > 0 ? stats.correct / stats.total : 0;

    return (
      <div className="max-w-lg mx-auto px-4 py-8 min-h-screen flex items-center">
        <div className="text-center w-full">
          <div className="bg-card border-2 border-border-bold rounded-3xl p-8 shadow-brutal inline-block mb-6">
            <CircularProgress
              value={stats.correct}
              max={stats.total}
              size={120}
              color={score >= 0.7 ? 'success' : score >= 0.5 ? 'warning' : 'error'}
            />
          </div>
          <h2 className="text-2xl font-bold mb-2">Klaar!</h2>
          <p className="text-muted mb-6 font-medium">
            <span className="font-bold text-foreground">{stats.correct}</span> van{' '}
            <span className="font-bold text-foreground">{stats.total}</span> goed ({Math.round(score * 100)}%)
          </p>
          <div className="flex flex-col gap-3 max-w-xs mx-auto">
            {completeActions}
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={session.reset}>
                Opnieuw
              </Button>
              <Link href={backHref} className="flex-1">
                <Button className="w-full">Terug</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentCard) return null;

  const commonProps = {
    question: currentCard.question,
    correctAnswer: currentCard.answer,
    ...getCardLanguages(currentCard, sets),
    onAnswer: (isCorrect: boolean, timeMs?: number) => {
      session.answer(isCorrect, timeMs);
      recordAnswer(currentCard.pair.id!, isCorrect, { timeMs, isRetry: isRetryRound });
    },
    onNext: session.next,
    progress: session.progress,
    currentIndex: session.currentIndex,
    totalQuestions: session.totalQuestions,
    backHref,
    isRetryRound,
  };

  switch (config.mode) {
    case 'typing':
      return <TypingMode key={questionKey} {...commonProps} strict={config.strict} />;
    case 'multiple-choice':
      return <MultipleChoiceMode key={questionKey} {...commonProps} card={currentCard} allPairs={allPairs} />;
    default:
      return <FlashcardMode key={questionKey} {...commonProps} />;
  }
}
