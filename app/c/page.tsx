'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { AdSenseSlot } from '@/components/ads/AdSenseSlot';
import { FieldBriefingSection } from '@/components/field/FieldBriefingSection';
import { FieldRouteSection } from '@/components/field/FieldRouteSection';
import { useCases } from '@/lib/hooks/useCases';
import { useRightsUnlock } from '@/lib/hooks/useRightsUnlock';

export default function FieldPrepPage() {
  const { cases, activeCase, activeId, setActiveId } = useCases();
  const { unlocked, chapterMarkLabel } = useRightsUnlock();
  const [focusCaseId, setFocusCaseId] = useState<string | null>(null);
  const [focusOrder, setFocusOrder] = useState<number | null>(null);
  const hasRiskFlags = Boolean(activeCase?.riskFlags?.length);

  const briefingCase = useMemo(() => {
    const id = focusCaseId ?? activeId;
    if (!id) return activeCase;
    return cases.find((c) => c.id === id) ?? activeCase;
  }, [cases, focusCaseId, activeId, activeCase]);

  const focusCase = useCallback(
    (id: string, order?: number) => {
      setFocusCaseId(id);
      setFocusOrder(order && order > 0 ? order : null);
      setActiveId(id);
    },
    [setActiveId],
  );

  return (
    <>
      <div className="chapter-mark">
        {chapterMarkLabel('C', '임장 준비')}
      </div>
      <h1 className="page-title">
        임장 동선을 짜고
        <br />
        물건 <em>브리핑</em>을 확인합니다.
      </h1>
      <p className="page-sub">
        마감일·동선을 본 뒤 물건을 고르면 연식·실거래 브리핑이 표시됩니다.
      </p>

      {unlocked && !hasRiskFlags && activeCase ? (
        <div className="banner">
          제2장 권리분석을 아직 하지 않으셨습니다.{' '}
          <Link href="/b">대조체크를 진행</Link>하면 현장 전에 위험 요소를
          먼저 짚어둘 수 있습니다.
        </div>
      ) : null}

      <AdSenseSlot slot="4645239749" label="마감일 우선 임장동선 섹션 위" />
      <FieldRouteSection onFocusCase={focusCase} />
      <FieldBriefingSection
        caseFile={briefingCase}
        stopOrder={briefingCase?.id === focusCaseId ? focusOrder : null}
      />
    </>
  );
}
