'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button, Card } from '@/components/ui';
import { filterPairs, practiceSettingsToQuery } from '@/lib/practice-settings';
import { faPlay, faArrowLeft, faLayerGroup, faKeyboard, faList, faBolt } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { PracticeConfig, PracticeFilter, PracticeMode, WordPair, WordSet } from '@/types';

const modes: { id: PracticeMode; name: string; description: string; icon: typeof faLayerGroup }[] = [
  { id: 'flashcard', name: 'Flashcards', description: 'Draai de kaart om en beoordeel jezelf', icon: faLayerGroup },
  { id: 'typing', name: 'Typen', description: 'Typ het juiste antwoord', icon: faKeyboard },
  { id: 'multiple-choice', name: 'Multiple Choice', description: 'Kies uit 4 opties', icon: faList },
  { id: 'quick', name: 'Snelle modus', description: 'Oefen tot alles goed zit', icon: faBolt },
];

const filterLabels: Record<PracticeFilter, { name: string; empty: string }> = {
  all: { name: 'Alles', empty: 'Deze set heeft nog geen woorden.' },
  today: { name: 'Vandaag', empty: 'Er staat vandaag niets op de planning.' },
  mistakes: { name: 'Fouten', empty: 'Je hebt nog geen fouten gemaakt. Oefen eerst de hele set!' },
};

const LIMITS = [10, 20];

function ChoiceButton({ selected, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`py-2.5 px-2 rounded-xl text-sm font-bold border-2 transition-all cursor-pointer ${
        selected
          ? 'border-accent bg-accent-light text-foreground shadow-brutal-sm'
          : 'border-border text-muted hover:border-border-bold'
      } ${className}`}
      {...props}
    />
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-bold text-muted mb-3 uppercase tracking-wide">{children}</h3>;
}

interface PracticeSetupProps {
  title: string;
  backHref: string;
  /** Pagina van de sessie, zonder query. */
  sessionHref: string;
  sets: WordSet[];
  pairs: WordPair[];
  filters: PracticeFilter[];
  initialFilter?: PracticeFilter;
  /** Extra inhoud onder de selectie. */
  children?: React.ReactNode;
}

export function PracticeSetup({
  title,
  backHref,
  sessionHref,
  sets,
  pairs,
  filters,
  initialFilter = filters[0],
  children,
}: PracticeSetupProps) {
  const router = useRouter();
  const [mode, setMode] = useState<PracticeMode>('flashcard');
  const [direction, setDirection] = useState<PracticeConfig['direction']>('a-to-b');
  const [filter, setFilter] = useState<PracticeFilter>(initialFilter);
  const [chosenLimit, setLimit] = useState<number | null>(null);
  const [strict, setStrict] = useState(false);

  const counts = new Map(filters.map(f => [f, filterPairs(f, sets, pairs).length]));
  const available = counts.get(filter) ?? 0;
  const limits = LIMITS.filter(l => l < available);
  const limit = chosenLimit !== null && limits.includes(chosenLimit) ? chosenLimit : null;

  const single = sets.length === 1 ? sets[0] : null;
  const [a, b] = single ? [single.languageA.toUpperCase(), single.languageB.toUpperCase()] : ['A', 'B'];

  const handleStart = () => {
    const query = practiceSettingsToQuery({ mode, direction, filter, limit, strict: strict && mode === 'typing' });
    router.push(`${sessionHref}?${query}`);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 md:py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Link href={backHref} className="inline-flex items-center text-muted hover:text-foreground mb-4 transition-colors font-bold text-sm">
          <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4 mr-2" />
          Terug
        </Link>

        <h1 className="text-2xl md:text-3xl font-bold font-heading mb-2 break-words">{title}</h1>
        <p className="text-muted mb-6 font-medium">
          {limit ?? available} {(limit ?? available) === 1 ? 'woord' : 'woorden'} om te oefenen
        </p>

        {(filters.length > 1 || limits.length > 0 || children) && (
          <Card className="mb-6">
            {filters.length > 1 && (
              <>
                <SectionTitle>Selectie</SectionTitle>
                <div className="grid grid-cols-3 gap-2">
                  {filters.map(f => (
                    <ChoiceButton key={f} selected={filter === f} onClick={() => setFilter(f)}>
                      {filterLabels[f].name} ({counts.get(f)})
                    </ChoiceButton>
                  ))}
                </div>
                {available === 0 && (
                  <p className="text-sm text-warning font-medium mt-3 px-1">{filterLabels[filter].empty}</p>
                )}
              </>
            )}

            {limits.length > 0 && (
              <div className={filters.length > 1 ? 'mt-5' : ''}>
                <SectionTitle>Aantal woorden</SectionTitle>
                <div className="grid grid-cols-3 gap-2">
                  {limits.map(l => (
                    <ChoiceButton key={l} selected={limit === l} onClick={() => setLimit(l)}>{l}</ChoiceButton>
                  ))}
                  <ChoiceButton selected={limit === null} onClick={() => setLimit(null)}>
                    Alle {available}
                  </ChoiceButton>
                </div>
              </div>
            )}

            {children}
          </Card>
        )}

        <Card className="mb-6">
          <SectionTitle>Kies een modus</SectionTitle>
          <div className="space-y-2">
            {modes.map(m => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                  mode === m.id
                    ? 'border-accent bg-accent-light shadow-brutal-sm'
                    : 'border-border hover:border-border-bold'
                }`}
              >
                <div className={`p-2 rounded-lg border-2 ${mode === m.id ? 'bg-accent border-border-bold text-white' : 'bg-background border-border'}`}>
                  <FontAwesomeIcon icon={m.icon} className="w-4 h-4" />
                </div>
                <div className="text-left flex-1">
                  <p className={`font-bold ${mode === m.id ? 'text-foreground' : 'text-muted'}`}>{m.name}</p>
                  <p className="text-xs text-muted">{m.description}</p>
                </div>
              </button>
            ))}
          </div>

          {mode === 'typing' && (
            <label className="flex items-start gap-3 cursor-pointer select-none mt-4 px-1">
              <input
                type="checkbox"
                checked={strict}
                onChange={e => setStrict(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-accent cursor-pointer"
              />
              <span>
                <span className="block text-sm font-bold text-foreground">Streng nakijken</span>
                <span className="block text-xs text-muted font-medium">
                  Alleen het volledige antwoord is goed. Handig voor rijtjes als &quot;gehen, ging, gegangen&quot;.
                </span>
              </span>
            </label>
          )}
        </Card>

        <Card className="mb-6">
          <SectionTitle>Richting</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            <ChoiceButton selected={direction === 'a-to-b'} onClick={() => setDirection('a-to-b')}>{a} → {b}</ChoiceButton>
            <ChoiceButton selected={direction === 'b-to-a'} onClick={() => setDirection('b-to-a')}>{b} → {a}</ChoiceButton>
            <ChoiceButton selected={direction === 'random'} onClick={() => setDirection('random')}>Willekeurig</ChoiceButton>
          </div>
        </Card>

        <Button
          size="lg"
          className="w-full"
          onClick={handleStart}
          disabled={available === 0}
          icon={<FontAwesomeIcon icon={faPlay} />}
        >
          Start oefenen
        </Button>
      </motion.div>
    </div>
  );
}
