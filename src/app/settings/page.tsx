'use client';

import { useRef, useState } from 'react';
import { Button, Card, Input, Modal } from '@/components/ui';
import { useWordSets } from '@/hooks';
import { BackupError, createBackup, parseBackup, restoreBackup, type Backup } from '@/lib/backup';
import { getGeminiApiKey, setGeminiApiKey } from '@/lib/settings';
import { toDateString } from '@/lib/study-plan';
import { faDownload, faUpload } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

function BackupCard() {
  const { sets } = useWordSets();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDownload = async () => {
    const blob = new Blob([JSON.stringify(await createBackup())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `examiner-backup-${toDateString(new Date())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatus(null);
    try {
      setPending(parseBackup(await file.text()));
    } catch (error) {
      setStatus({ ok: false, text: error instanceof BackupError ? error.message : 'Het bestand kon niet worden gelezen.' });
    }
  };

  const handleRestore = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending);
      setStatus({ ok: true, text: 'De back-up is teruggezet.' });
    } catch {
      setStatus({ ok: false, text: 'Terugzetten is mislukt. Je huidige gegevens zijn niet gewijzigd.' });
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  return (
    <Card>
      <h2 className="text-lg font-bold mb-1">Back-up</h2>
      <p className="text-sm text-muted font-medium mb-4">
        Je sets en voortgang staan alleen in deze browser. Bewaar af en toe een back-up, of gebruik er een om over te
        stappen naar een ander apparaat. Je Gemini-sleutel zit niet in de back-up.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleDownload} disabled={sets.length === 0} icon={<FontAwesomeIcon icon={faDownload} />}>
          Back-up downloaden
        </Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()} icon={<FontAwesomeIcon icon={faUpload} />}>
          Back-up terugzetten
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label="Back-upbestand"
          onChange={handleFile}
          className="hidden"
        />
      </div>
      {status && (
        <p role="status" className={`mt-4 text-sm font-bold ${status.ok ? 'text-success' : 'text-error'}`}>
          {status.text}
        </p>
      )}

      <Modal isOpen={pending !== null} onClose={() => setPending(null)} title="Back-up terugzetten?" size="sm">
        <p className="text-muted mb-6 font-medium">
          De back-up van {pending && new Date(pending.exportedAt).toLocaleDateString('nl-NL')} bevat{' '}
          {pending?.wordSets.length} sets en {pending?.wordPairs.length} woorden.
          {sets.length > 0 && (
            <span className="block mt-2 text-error font-bold">
              Je huidige {sets.length === 1 ? 'set' : `${sets.length} sets`} en alle voortgang worden hierdoor vervangen.
            </span>
          )}
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setPending(null)}>Annuleren</Button>
          <Button variant={sets.length > 0 ? 'danger' : 'primary'} className="flex-1" onClick={handleRestore} loading={busy}>
            Terugzetten
          </Button>
        </div>
      </Modal>
    </Card>
  );
}

function GeminiCard() {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const save = (key: string) => {
    setGeminiApiKey(key);
    setValue('');
    setStatus(key ? 'Sleutel opgeslagen.' : 'Sleutel verwijderd.');
  };

  const handleRemove = () => {
    if (getGeminiApiKey()) save('');
    else setStatus('Er is geen sleutel ingesteld.');
  };

  return (
    <Card>
      <h2 className="text-lg font-bold mb-1">Gemini API-sleutel</h2>
      <p className="text-sm text-muted font-medium mb-4">
        Optioneel, voor het genereren van sets en betere tekstherkenning. Gratis aan te maken op ai.google.dev. De
        sleutel blijft in deze browser.
      </p>
      <Input
        type="password"
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder="Plak je Gemini API-sleutel"
        aria-label="Gemini API-sleutel"
      />
      <div className="flex flex-wrap gap-3 mt-3">
        <Button onClick={() => save(value.trim())} disabled={!value.trim()}>Opslaan</Button>
        <Button variant="ghost" onClick={handleRemove}>Sleutel verwijderen</Button>
      </div>
      {status && <p role="status" className="mt-3 text-sm font-bold text-muted">{status}</p>}
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <h1 className="text-2xl md:text-3xl font-bold font-heading">Instellingen</h1>
      <BackupCard />
      <GeminiCard />
    </div>
  );
}
