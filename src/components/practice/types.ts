export interface PracticeModeProps {
  question: string;
  correctAnswer: string;
  questionLanguage: string;
  answerLanguage: string;
  onAnswer: (isCorrect: boolean, timeMs?: number) => void;
  onNext: () => void;
  progress: number;
  currentIndex: number;
  totalQuestions: number;
  backHref: string;
  isRetryRound?: boolean;
}
