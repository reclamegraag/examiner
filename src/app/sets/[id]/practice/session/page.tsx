'use client';

import { use } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useWordSet, useWordPairs } from '@/hooks';
import { PracticeRunner } from '@/components/practice';
import { Button } from '@/components/ui';
import type { PracticeMode, PracticeConfig } from '@/types';

export default function PracticeSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const setId = parseInt(id);
  const searchParams = useSearchParams();

  const { set } = useWordSet(setId);
  const { pairs, isLoading } = useWordPairs(setId);

  const mode = (searchParams.get('mode') as PracticeMode) || 'flashcard';
  const direction = (searchParams.get('direction') as PracticeConfig['direction']) || 'a-to-b';
  const mistakesOnly = searchParams.get('filter') === 'mistakes';

  if (!set || isLoading) return null;

  const selected = mistakesOnly ? pairs.filter(p => p.incorrectCount > 0) : pairs;

  if (selected.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8 text-center">
        <p className="text-muted font-medium mb-4">
          {mistakesOnly ? 'Geen foute woorden gevonden in deze set.' : 'Geen woorden gevonden'}
        </p>
        <Link href={`/sets/${setId}/practice`}>
          <Button>Terug naar instellingen</Button>
        </Link>
      </div>
    );
  }

  const allWordsUrl = `/sets/${setId}/practice/session?${new URLSearchParams({ mode, direction })}`;

  return (
    <PracticeRunner
      key={searchParams.toString()}
      pairs={selected}
      allPairs={pairs}
      sets={[set]}
      config={{ mode, direction }}
      sessionSetId={setId}
      backHref={`/sets/${setId}`}
      completeActions={mistakesOnly && (
        <Link href={allWordsUrl}>
          <Button variant="secondary" className="w-full">Oefen alle woorden</Button>
        </Link>
      )}
    />
  );
}
