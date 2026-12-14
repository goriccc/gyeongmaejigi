import type { BidCalcInputs, BidCalcPhase, CaseFile } from '@/types/case';

/** 임장후 우선, 없으면 구버전 bidCalcInputs */
export function bidCalcPostFromCase(
  caseFile: CaseFile | null | undefined,
): BidCalcInputs | undefined {
  if (!caseFile) return undefined;
  return caseFile.bidCalcInputsPost ?? caseFile.bidCalcInputs;
}

export function bidCalcFromCase(
  caseFile: CaseFile | null | undefined,
  phase: BidCalcPhase,
): BidCalcInputs | undefined {
  if (!caseFile) return undefined;
  if (phase === 'pre') return caseFile.bidCalcInputsPre;
  return bidCalcPostFromCase(caseFile);
}

export function hasBidCalcInputs(
  caseFile: CaseFile | null | undefined,
  phase: BidCalcPhase,
): boolean {
  const saved = bidCalcFromCase(caseFile, phase);
  return saved != null && saved.sellPrice > 0;
}

export function bidCalcPhaseHref(phase: BidCalcPhase): '/d1' | '/d2' {
  return phase === 'pre' ? '/d1' : '/d2';
}

export function bidCalcPhaseTitle(phase: BidCalcPhase): string {
  return phase === 'pre' ? '임장전 입찰가 계산' : '임장후 입찰가 계산';
}

export function bidCalcPhaseChapter(
  phase: BidCalcPhase,
): 'D1' | 'D2' {
  return phase === 'pre' ? 'D1' : 'D2';
}
