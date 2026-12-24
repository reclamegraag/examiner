import { usePathname } from 'next/navigation';

/** Het set-ID uit de URL.
 *
 *  Bewust niet uit `params`: offline levert de service worker voor elke set
 *  dezelfde pagina, en daarin staat het ID van een andere (niet-bestaande) set. */
export function useSetId(): number {
  return parseInt(usePathname().split('/')[2] ?? '');
}
