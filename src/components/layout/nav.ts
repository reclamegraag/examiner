import { faChartLine, faFolderOpen, faGear, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';

export const navItems = [
  { href: '/', label: 'Dashboard', icon: faChartLine },
  { href: '/sets', label: 'Sets', icon: faFolderOpen },
  { href: '/sets/generate', label: 'Genereer', icon: faWandMagicSparkles },
  { href: '/settings', label: 'Instellingen', icon: faGear },
];

/** Het meest specifieke item dat bij het pad hoort, zodat er nooit twee tegelijk actief zijn. */
export function getActiveHref(pathname: string): string | undefined {
  return navItems
    .map(item => item.href)
    .filter(href => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
}
