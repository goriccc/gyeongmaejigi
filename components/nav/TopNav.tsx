'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ko } from '@/messages/ko';
import { useCases } from '@/lib/hooks/useCases';
import { useRightsUnlock } from '@/lib/hooks/useRightsUnlock';
import { useAdsHide } from '@/lib/hooks/useAdsHide';
import { SealMark } from './SealMark';
import { RightsUnlockModal } from './RightsUnlockModal';
import { countActiveCases } from '@/lib/caseUtils';
import { RIGHTS_UNLOCK_CLICKS } from '@/lib/rightsUnlock';
import { ADS_HIDE_CLICKS, ADS_HIDE_PASSWORD } from '@/lib/adsHide';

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
  const { hidden: adsHidden, hide: hideAds, show: showAds } = useAdsHide();
  const [modalOpen, setModalOpen] = useState(false);
  const [adsModalOpen, setAdsModalOpen] = useState(false);
  const clickCount = useRef(0);
  const clickTimer = useRef<number | undefined>(undefined);
  const navTimer = useRef<number | undefined>(undefined);
  const adsClickCount = useRef(0);
  const adsClickTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(clickTimer.current);
      window.clearTimeout(navTimer.current);
      window.clearTimeout(adsClickTimer.current);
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

  function onTaglineClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    window.clearTimeout(adsClickTimer.current);

    adsClickCount.current += 1;
    if (adsClickCount.current >= ADS_HIDE_CLICKS) {
      adsClickCount.current = 0;
      if (adsHidden) {
        showAds();
      } else {
        setAdsModalOpen(true);
      }
      return;
    }

    adsClickTimer.current = window.setTimeout(() => {
      adsClickCount.current = 0;
    }, 1200);
  }

  return (
    <header className="topnav">
      <Link href="/" className="brand" onClick={onBrandClick}>
        <SealMark />
        <span className="brand-name">{ko.brand}</span>
        <span className="brand-tag" onClick={onTaglineClick}>
          {ko.tagline}
        </span>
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
      <RightsUnlockModal
        open={adsModalOpen}
        onClose={() => setAdsModalOpen(false)}
        onSuccess={hideAds}
        title="광고 숨기기"
        hint="비밀번호를 입력하세요."
        inputId="ads-hide-pw"
        password={ADS_HIDE_PASSWORD}
      />
    </header>
  );
}
