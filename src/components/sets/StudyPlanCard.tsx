'use client';

import Link from 'next/link';
import { Button, Card } from '@/components/ui';
import { useUpdateWordSet } from '@/hooks';
import { planToday, toDateString } from '@/lib/study-plan';
import { faCalendarDay, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { WordPair, WordSet } from '@/types';

function describeTest(daysLeft: number): string {
  if (daysLeft === 0) return 'De toets is vandaag. Succes!';
  if (daysLeft === 1) return 'De toets is morgen';
  return `Nog ${daysLeft} dagen tot de toets`;
}

export function StudyPlanCard({ set, pairs }: { set: WordSet; pairs: WordPair[] }) {
  const { update } = useUpdateWordSet();
  const { daysLeft, review, fresh } = planToday(pairs, set.testDate);
  const total = review.length + fresh.length;
  const setTestDate = (testDate: string | undefined) => update(set.id!, { testDate });

  const parts = [
    fresh.length > 0 && `${fresh.length} nieuw`,
    review.length > 0 && `${review.length} herhalen`,
  ].filter(Boolean).join(', ');

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 font-bold text-sm" htmlFor="test-date">
          <FontAwesomeIcon icon={faCalendarDay} className="w-4 h-4 text-accent" />
          Toetsdatum
        </label>
        <div className="flex items-center gap-1">
          <input
            id="test-date"
            type="date"
            min={toDateString(new Date())}
            value={set.testDate ?? ''}
            onChange={e => setTestDate(e.target.value || undefined)}
            className="bg-card border-2 border-border-bold rounded-xl px-3 py-1.5 text-sm font-medium focus:outline-none focus:border-accent"
          />
          {set.testDate && (
            <button
              type="button"
              aria-label="Toetsdatum wissen"
              onClick={() => setTestDate(undefined)}
              className="p-2 text-muted hover:text-foreground transition-colors cursor-pointer"
            >
              <FontAwesomeIcon icon={faXmark} className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {daysLeft === null && total === 0 ? (
        <p className="text-sm text-muted font-medium mt-2">
          {set.testDate
            ? 'Deze toets is geweest.'
            : 'Vul in wanneer de toets is, dan verdeelt Examiner de woorden over de dagen ervoor.'}
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t-2 border-border">
          <div>
            {daysLeft !== null && <p className="font-bold">{describeTest(daysLeft)}</p>}
            <p className="text-sm text-muted font-medium">Vandaag: {total > 0 ? parts : 'alles gedaan'}</p>
          </div>
          {total > 0 && (
            <Link href={`/sets/${set.id}/practice?filter=today`}>
              <Button size="sm">Oefen vandaag ({total})</Button>
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
