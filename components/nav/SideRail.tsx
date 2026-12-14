'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ko } from '@/messages/ko';
import { useCases } from '@/lib/hooks/useCases';
import { useRightsUnlock } from '@/lib/hooks/useRightsUnlock';
import { getCaseChapterProgress, getChapterProgress } from '@/lib/stage';
import type { VisibleChapter } from '@/lib/rightsUnlock';

const ITEM_META: Record<
  VisibleChapter,
  { href: string; name: string }
> = {
  A: { href: '/a', name: ko.rail.a },
  B: { href: '/b', name: ko.rail.b },
  D1: { href: '/d1', name: ko.rail.d1 },
  C: { href: '/c', name: ko.rail.c },
  D2: { href: '/d2', name: ko.rail.d2 },
  F: { href: '/f', name: ko.rail.f },
};

export function SideRail() {
  const pathname = usePathname();
  const { activeCase } = useCases();
  const { visibleChapters, chapterNum } = useRightsUnlock();
  const stage = activeCase?.stage ?? 'A';

  const items = [
    { href: '/', chapter: 'dashboard' as const, num: '설정', name: ko.rail.cover },
    ...visibleChapters.map((chapter) => {
      const meta = ITEM_META[chapter];
      const n = chapterNum(chapter);
      return {
        href: meta.href,
        chapter,
        num: n != null ? `제${n}장` : '',
        name: meta.name,
      };
    }),
  ];

  return (
    <aside className="rail">
      <div className="rail-index">{ko.rail.index}</div>
      {items.map((item) => {
        const active =
          item.href === '/'
            ? pathname === '/'
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const progress =
          item.chapter === 'dashboard'
            ? null
            : activeCase
              ? getCaseChapterProgress(activeCase, item.chapter)
              : getChapterProgress(stage, item.chapter, 'bidding');

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rail-item${active ? ' active' : ''}${progress === '건너뜀' ? ' is-skipped' : ''}`}
          >
            <span className="r-num">{item.num}</span>
            <span className="r-name">{item.name}</span>
            {progress ? (
              <span
                className={`r-stage${progress === '건너뜀' ? ' muted' : ''}`}
              >
                {progress}
              </span>
            ) : null}
          </Link>
        );
      })}
    </aside>
  );
}
