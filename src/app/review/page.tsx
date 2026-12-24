'use client';

import Link from 'next/link';
import { Button, Card } from '@/components/ui';
import { PracticeSetup } from '@/components/practice';
import { useAllWordPairs, useWordSets } from '@/hooks';
import { selectToday } from '@/lib/study-plan';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function ReviewPage() {
  const { sets, isLoading: setsLoading } = useWordSets();
  const { pairs, isLoading: pairsLoading } = useAllWordPairs();

  if (setsLoading || pairsLoading) return null;

  const today = selectToday(sets, pairs);

  if (today.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <Card className="text-center py-12">
          <div className="w-12 h-12 bg-success-light rounded-xl border-2 border-success mx-auto mb-4 flex items-center justify-center">
            <FontAwesomeIcon icon={faCheck} className="w-6 h-6 text-success" />
          </div>
          <h1 className="text-xl font-bold font-heading mb-2">Je bent bij voor vandaag</h1>
          <p className="text-muted font-medium mb-6">Geoefende woorden komen hier terug zodra het tijd is om ze te herhalen.</p>
          <Link href="/sets"><Button>Naar mijn sets</Button></Link>
        </Card>
      </div>
    );
  }

  const perSet = sets
    .map(set => ({ set, count: today.filter(p => p.setId === set.id).length }))
    .filter(({ count }) => count > 0);

  return (
    <PracticeSetup
      title="Vandaag herhalen"
      backHref="/"
      sessionHref="/review/session"
      sets={perSet.map(({ set }) => set)}
      pairs={pairs}
      filters={['today']}
    >
      <ul className="space-y-1 text-sm font-medium [&:not(:first-child)]:mt-5">
        {perSet.map(({ set, count }) => (
          <li key={set.id} className="flex justify-between gap-3">
            <span className="truncate">{set.name}</span>
            <span className="text-muted font-bold">{count}</span>
          </li>
        ))}
      </ul>
    </PracticeSetup>
  );
}
