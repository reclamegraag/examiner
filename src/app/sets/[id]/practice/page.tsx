'use client';

import { useState, use } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button, Modal } from '@/components/ui';
import { PracticeSetup } from '@/components/practice';
import { useWordSet, useWordPairs, useResetWordPairStats } from '@/hooks';
import { parsePracticeSettings } from '@/lib/practice-settings';
import { faArrowsRotate } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function PracticeSetupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const setId = parseInt(id);
  const searchParams = useSearchParams();

  const { set } = useWordSet(setId);
  const { pairs, isLoading } = useWordPairs(setId);
  const { resetStats } = useResetWordPairStats();
  const [resetModal, setResetModal] = useState(false);

  const handleResetStats = async () => {
    await resetStats(setId);
    setResetModal(false);
  };

  if (!set || isLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-border rounded w-1/3" />
          <div className="h-4 bg-border rounded w-1/2" />
        </div>
      </div>
    );
  }

  return (
    <>
      <PracticeSetup
        title={set.name}
        backHref={`/sets/${setId}`}
        sessionHref={`/sets/${setId}/practice/session`}
        sets={[set]}
        pairs={pairs}
        filters={['all', 'today', 'mistakes']}
        initialFilter={parsePracticeSettings(searchParams).filter}
      >
        {pairs.some(p => p.lastPractice) && (
          <button
            type="button"
            onClick={() => setResetModal(true)}
            className="mt-4 px-1 inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <FontAwesomeIcon icon={faArrowsRotate} className="w-3.5 h-3.5" />
            Reset scores
          </button>
        )}
      </PracticeSetup>

      <Modal isOpen={resetModal} onClose={() => setResetModal(false)} title="Scores resetten?" size="sm">
        <p className="text-muted mb-6 font-medium">
          Alle scores en de herhaalplanning van deze set worden gewist. Je kunt daarna opnieuw testen of je alles weet.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setResetModal(false)}>
            Annuleren
          </Button>
          <Button variant="danger" className="flex-1" onClick={handleResetStats}>
            Resetten
          </Button>
        </div>
      </Modal>
    </>
  );
}
