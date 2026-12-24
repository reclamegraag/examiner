'use client';

import { useSearchParams } from 'next/navigation';
import { useWordSet, useWordPairs, useSetId } from '@/hooks';
import { PracticeLauncher } from '@/components/practice';
import { parsePracticeSettings } from '@/lib/practice-settings';

export default function PracticeSessionPage() {
  const setId = useSetId();
  const searchParams = useSearchParams();

  const { set } = useWordSet(setId);
  const { pairs, isLoading } = useWordPairs(setId);

  if (!set || isLoading) return null;

  return (
    <PracticeLauncher
      settings={parsePracticeSettings(searchParams)}
      sets={[set]}
      pairs={pairs}
      sessionSetId={setId}
      backHref={`/sets/${setId}`}
      setupHref={`/sets/${setId}/practice`}
    />
  );
}
