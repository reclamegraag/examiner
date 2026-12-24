import { useCallback, useState } from 'react';

/** Geeft een functie die de milliseconden sinds het mounten teruggeeft. */
export function useElapsed(): () => number {
  const [startedAt] = useState(() => Date.now());
  return useCallback(() => Date.now() - startedAt, [startedAt]);
}
