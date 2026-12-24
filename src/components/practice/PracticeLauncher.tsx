'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { filterPairs, selectPairs, type PracticeSettings } from '@/lib/practice-settings';
import type { WordPair, WordSet } from '@/types';
import { PracticeRunner, type PracticeRunnerProps } from './PracticeRunner';

interface PracticeLauncherProps extends Pick<PracticeRunnerProps, 'sessionSetId' | 'backHref'> {
  settings: PracticeSettings;
  sets: WordSet[];
  /** Alle woorden van de sets, live uit de database. */
  pairs: WordPair[];
  setupHref: string;
}

/** Kiest de woorden voor een sessie en start daarna eventueel een volgende portie. */
export function PracticeLauncher(props: PracticeLauncherProps) {
  const [round, setRound] = useState(0);
  return <Round key={round} {...props} onNextRound={() => setRound(r => r + 1)} />;
}

function Round({
  settings,
  sets,
  pairs,
  setupHref,
  sessionSetId,
  backHref,
  onNextRound,
}: PracticeLauncherProps & { onNextRound: () => void }) {
  // Vastgelegd bij de start: tijdens het oefenen verandert de selectie in de
  // database (een geoefend woord is niet meer "vandaag" aan de beurt).
  const [selected] = useState(() => selectPairs(settings, sets, pairs));

  if (selected.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8 text-center">
        <p className="text-muted font-medium mb-4">Geen woorden om te oefenen.</p>
        <Link href={setupHref}>
          <Button>Terug naar instellingen</Button>
        </Link>
      </div>
    );
  }

  const remaining = filterPairs(settings.filter, sets, pairs).length;
  const hasMore = settings.limit !== null && remaining > (settings.filter === 'today' ? 0 : settings.limit);

  return (
    <PracticeRunner
      pairs={selected}
      allPairs={pairs}
      sets={sets}
      config={settings}
      sessionSetId={sessionSetId}
      backHref={backHref}
      completeActions={hasMore && (
        <Button className="w-full" onClick={onNextRound}>Volgende woorden</Button>
      )}
    />
  );
}
