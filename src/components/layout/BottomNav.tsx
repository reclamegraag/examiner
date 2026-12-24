'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getActiveHref, navItems } from './nav';

export function BottomNav() {
  const activeHref = getActiveHref(usePathname());

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t-2 border-border-bold z-40">
      <div className="h-full flex items-center justify-around px-2">
        {navItems.map(item => {
          const isActive = item.href === activeHref;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center w-20 py-1"
            >
              <div className={`relative p-2 rounded-xl transition-all ${
                isActive ? 'text-accent' : 'text-muted'
              }`}>
                {isActive && (
                  <motion.div
                    layoutId="bottomnav-indicator"
                    className="absolute inset-0 bg-accent-light rounded-xl border-2 border-accent"
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                )}
                <FontAwesomeIcon icon={item.icon} className="w-5 h-5 relative z-10" />
              </div>
              <span className={`text-xs mt-0.5 font-bold ${
                isActive ? 'text-accent' : 'text-muted'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
