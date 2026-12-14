'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ko } from '@/messages/ko';
import { useRightsUnlock } from '@/lib/hooks/useRightsUnlock';
import type { VisibleChapter } from '@/lib/rightsUnlock';

const CHAPTER_HREF: Record<VisibleChapter, string> = {
  A: '/a',
  B: '/b',
  D1: '/d1',
  C: '/c',
  D2: '/d2',
  F: '/f',
};

export function BottomNav() {
  const pathname = usePathname();
  const { visibleChapters, chapterNum } = useRightsUnlock();

  const tabs = [
    { href: '/', label: ko.nav.dashboard },
    ...visibleChapters.map((chapter) => {
      const n = chapterNum(chapter);
      return {
        href: CHAPTER_HREF[chapter],
        label: n != null ? `제${n}장` : '',
      };
    }),
  ];

  return (
    <nav className="bottomnav" id="bottomnav" aria-label="모바일 메뉴">
      {tabs.map((tab) => {
        const active =
          tab.href === '/'
            ? pathname === '/'
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`bn-btn${active ? ' active' : ''}`}
          >
            <span className="bn-dot" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
