'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAllWordPairs, useWordSets } from '@/hooks';
import { PracticeLauncher } from '@/components/practice';
import { parsePracticeSettings } from '@/lib/practice-settings';
import { REVIEW_SET_ID } from '@/lib/study-plan';

function ReviewSession() {
  const searchParams = useSearchParams();
  const { sets, isLoading: setsLoading } = useWordSets();
  const { pairs, isLoading: pairsLoading } = useAllWordPairs();

  if (setsLoading || pairsLoading) return null;

  return (
    <PracticeLauncher
      settings={{ ...parsePracticeSettings(searchParams), filter: 'today' }}
      sets={sets}
      pairs={pairs}
      sessionSetId={REVIEW_SET_ID}
      backHref="/"
      setupHref="/review"
    />
  );
}

export default function ReviewSessionPage() {
  return (
    <Suspense>
      <ReviewSession />
    </Suspense>
  );
}
