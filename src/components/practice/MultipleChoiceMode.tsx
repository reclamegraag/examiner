'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button, ProgressBar } from '@/components/ui';
import { useSpeech, useElapsed } from '@/hooks';
import { faVolumeHigh, faArrowLeft, faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { buildOptions, type PracticeCard } from '@/lib/practice';
import type { WordPair } from '@/types';
import type { PracticeModeProps } from './types';

interface MultipleChoiceModeProps extends PracticeModeProps {
  card: PracticeCard;
  allPairs: WordPair[];
}

export function MultipleChoiceMode({
  question,
  correctAnswer,
  questionLanguage,
  onAnswer,
  onNext,
  progress,
  currentIndex,
  totalQuestions,
  backHref,
  card,
  allPairs,
  isRetryRound,
}: MultipleChoiceModeProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const getElapsed = useElapsed();
  const { speakText, isSupported } = useSpeech();

  // Eenmalig per vraag: het component wordt per vraag opnieuw gemount.
  const [options] = useState(() => buildOptions(card, allPairs));

  const onNextRef = useRef(onNext);
  useEffect(() => { onNextRef.current = onNext; });

  useEffect(() => {
    if (selected === null) return;
    const timer = setTimeout(() => {
      onNextRef.current();
    }, 2500);
    return () => clearTimeout(timer);
  }, [selected]);

  const handleSelect = (option: string) => {
    if (selected) return;

    setSelected(option);
    const timeMs = getElapsed();
    onAnswer(option === correctAnswer, timeMs);
  };

  const handleNext = () => {
    onNext();
  };

  const handleSpeak = () => {
    if (isSupported) {
      speakText(question, questionLanguage);
    }
  };

  const isCorrect = selected === correctAnswer;
  const showFeedback = selected !== null;

  return (
    <div className="px-4 pt-3">
      <div className="flex items-center justify-between mb-1">
        <Link href={backHref} aria-label="Stoppen" className="p-2 text-muted hover:text-foreground transition-colors">
          <FontAwesomeIcon icon={faArrowLeft} className="w-5 h-5" />
        </Link>
        <span className="text-sm text-muted font-bold bg-card px-3 py-1 rounded-lg border-2 border-border">
          {isRetryRound && <span className="text-warning mr-1">↻</span>}
          {currentIndex + 1} / {totalQuestions}
        </span>
      </div>
      <ProgressBar value={progress} size="sm" />

      <div className="flex flex-col items-center pt-4">
        <div className="w-full max-w-sm">
          {isRetryRound && (
            <p className="text-center text-sm text-warning font-bold mb-2">Herhaling van foute woorden</p>
          )}
          <div className="text-center mb-3">
            {isSupported && (
              <button
                type="button"
                aria-label="Uitspraak beluisteren"
                onClick={handleSpeak}
                className="mb-1 p-2 text-muted hover:text-accent transition-colors"
              >
                <FontAwesomeIcon icon={faVolumeHigh} className="w-5 h-5" />
              </button>
            )}
            <p className="text-2xl md:text-3xl font-bold">{question}</p>
          </div>

          <div className="space-y-2">
            {options.map((option, index) => {
              const isSelected = selected === option;
              const isCorrectOption = option === correctAnswer;

              let styles = 'bg-card border-border-bold hover:border-accent';
              if (showFeedback) {
                if (isCorrectOption) {
                  styles = 'bg-success-light border-success text-success';
                } else if (isSelected && !isCorrectOption) {
                  styles = 'bg-error-light border-error text-error';
                } else {
                  styles = 'bg-card border-border opacity-50';
                }
              }

              return (
                <motion.button
                  key={index}
                  onClick={() => handleSelect(option)}
                  disabled={showFeedback}
                  className={`w-full p-3 rounded-xl border-2 text-left transition-all font-medium cursor-pointer ${styles} ${
                    !showFeedback ? 'shadow-brutal-sm active:shadow-none active:translate-x-[2px] active:translate-y-[2px]' : ''
                  }`}
                  whileTap={{ scale: showFeedback ? 1 : 0.98 }}
                >
                  <span className="text-base">{option}</span>
                  {showFeedback && isCorrectOption && (
                    <FontAwesomeIcon icon={faCheck} className="w-4 h-4 ml-2" />
                  )}
                  {showFeedback && isSelected && !isCorrectOption && (
                    <FontAwesomeIcon icon={faXmark} className="w-4 h-4 ml-2" />
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className={`mt-3 ${!showFeedback ? 'invisible' : ''}`}>
            <Button
              size="lg"
              className="w-full"
              onClick={handleNext}
            >
              {isCorrect ? 'Volgende' : 'Doorgaan'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
