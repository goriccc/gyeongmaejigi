'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ko } from '@/messages/ko';
import { useCases } from '@/lib/hooks/useCases';
import { useRightsUnlock } from '@/lib/hooks/useRightsUnlock';
import { SealMark } from './SealMark';
import { RightsUnlockModal } from './RightsUnlockModal';
import { countActiveCases } from '@/lib/caseUtils';
import { RIGHTS_UNLOCK_CLICKS } from '@/lib/rightsUnlock';

const ALL_LINKS = [
  { href: '/', target: 'dashboard', label: ko.nav.dashboard, chapter: null },
  { href: '/a', target: 'a', label: ko.nav.a, chapter: 'A' as const },
  { href: '/b', target: 'b', label: ko.nav.b, chapter: 'B' as const },
  { href: '/d1', target: 'd1', label: ko.nav.d1, chapter: 'D1' as const },
  { href: '/c', target: 'c', label: ko.nav.c, chapter: 'C' as const },
  { href: '/d2', target: 'd2', label: ko.nav.d2, chapter: 'D2' as const },
  { href: '/f', target: 'f', label: ko.nav.f, chapter: 'F' as const },
] as const;

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { cases } = useCases();
  const { bidding } = countActiveCases(cases);
  const { unlocked, unlock, lock } = useRightsUnlock();
  const [modalOpen, setModalOpen] = useState(false);
  const clickCount = useRef(0);
  const clickTimer = useRef<number | undefined>(undefined);
  const navTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(clickTimer.current);
      window.clearTimeout(navTimer.current);
    },
    [],
  );

  const links = ALL_LINKS.filter(
    (link) => link.chapter !== 'B' || unlocked,
  );

  function onBrandClick(e: React.MouseEvent) {
    e.preventDefault();
    window.clearTimeout(navTimer.current);
    window.clearTimeout(clickTimer.current);

    clickCount.current += 1;
    if (clickCount.current >= RIGHTS_UNLOCK_CLICKS) {
      clickCount.current = 0;
      if (unlocked) {
        lock();
        if (pathname.startsWith('/b')) router.replace('/a');
      } else {
        setModalOpen(true);
      }
      return;
    }

    clickTimer.current = window.setTimeout(() => {
      clickCount.current = 0;
    }, 1200);

    navTimer.current = window.setTimeout(() => {
      if (pathname !== '/') router.push('/');
    }, 350);
  }

  return (
    <header className="topnav">
      <Link href="/" className="brand" onClick={onBrandClick}>
        <SealMark />
        <span className="brand-name">{ko.brand}</span>
        <span className="brand-tag">{ko.tagline}</span>
      </Link>
      <nav className="topnav-links" aria-label="주 메뉴">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`tn-link${isActive(pathname, link.href) ? ' active' : ''}`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <span className="tn-status">{ko.common.activeCount(bidding)}</span>
      <RightsUnlockModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={unlock}
      />
    </header>
  );
}
