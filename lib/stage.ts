import type { CaseFile, CaseStage, CaseTrack } from '@/types/case';
import { hasBidCalcInputs } from '@/lib/bidCalcPhase';
import { isRegisteredPostWin, normalizeCaseTrack } from '@/lib/caseUtils';

export type ChapterKey =
  | 'dashboard'
  | 'A'
  | 'B'
  | 'D1'
  | 'C'
  | 'D2'
  | 'D'
  | 'F'
  | 'E';

export type ChapterProgress =
  | '완료'
  | '진행중'
  | '시작 전'
  | '해당 없음'
  | '건너뜀';

const STAGE_ORDER: CaseStage[] = ['A', 'B', 'C', 'D', 'F', 'E', 'done'];

function stageIndex(stage: CaseStage): number {
  return STAGE_ORDER.indexOf(stage);
}

function hasReverseCalcInputs(caseFile: CaseFile): boolean {
  return hasBidCalcInputs(caseFile, 'post');
}

function getPostWinChapterProgress(
  caseFile: CaseFile,
  chapter: Exclude<ChapterKey, 'dashboard'>,
): ChapterProgress {
  const goals = caseFile.postWinGoals;
  if (chapter === 'A') return '완료';
  if (chapter === 'B') {
    return caseFile.rightsAnalysis?.analyzedAt ? '완료' : '건너뜀';
  }
  if (chapter === 'D1') {
    return hasBidCalcInputs(caseFile, 'pre') ? '완료' : '건너뜀';
  }
  if (chapter === 'C') {
    return caseFile.fieldBriefing ? '완료' : '건너뜀';
  }
  if (chapter === 'D' || chapter === 'D2') {
    return hasReverseCalcInputs(caseFile) ? '완료' : '건너뜀';
  }
  if (chapter === 'F') {
    if (!goals?.loanCompare) return '건너뜀';
    if (caseFile.stage === 'E' || caseFile.stage === 'done') return '완료';
    if (caseFile.stage === 'F') return '진행중';
    return '시작 전';
  }
  if (chapter === 'E') {
    if (!goals?.eviction) return '건너뜀';
    if (caseFile.stage === 'done') return '완료';
    if (caseFile.stage === 'E') return '진행중';
    return '시작 전';
  }
  return '해당 없음';
}

/**
 * 현재 stage·track 기준으로 각 장의 진행 상태를 반환합니다.
 */
export function getChapterProgress(
  stage: CaseStage,
  chapter: Exclude<ChapterKey, 'dashboard'>,
  track: CaseTrack = 'bidding',
): ChapterProgress {
  if (track === 'eviction') {
    if (chapter === 'E') {
      if (stage === 'done') return '완료';
      return '진행중';
    }
    return '건너뜀';
  }

  if (stage === 'done') {
    return '완료';
  }

  if (chapter === 'E') {
    if (stage === 'E') return '진행중';
    return '시작 전';
  }

  if (chapter === 'D1') {
    if (stageIndex(stage) >= stageIndex('C')) return '완료';
    return '시작 전';
  }

  const stageChapter: CaseStage =
    chapter === 'D2' || chapter === 'D' ? 'D' : (chapter as CaseStage);

  const current = stageIndex(stage);
  const target = stageIndex(stageChapter);

  if (target < 0) return '시작 전';
  if (target < current) return '완료';
  if (target === current) return '진행중';
  return '시작 전';
}

export function getCaseChapterProgress(
  caseFile: CaseFile,
  chapter: Exclude<ChapterKey, 'dashboard'>,
): ChapterProgress {
  if (isRegisteredPostWin(caseFile)) {
    return getPostWinChapterProgress(caseFile, chapter);
  }

  if (chapter === 'D1') {
    if (hasBidCalcInputs(caseFile, 'pre')) return '완료';
    return '시작 전';
  }
  if (chapter === 'D2' || chapter === 'D') {
    if (hasBidCalcInputs(caseFile, 'post')) return '완료';
    if (caseFile.stage === 'D') return '진행중';
    return getChapterProgress(
      caseFile.stage,
      'D',
      normalizeCaseTrack(caseFile),
    );
  }

  return getChapterProgress(
    caseFile.stage,
    chapter,
    normalizeCaseTrack(caseFile),
  );
}

/**
 * 자동 승격 규칙에 따라 stage를 올립니다. (후퇴하지 않음)
 */
export function promoteStage(
  current: CaseStage,
  next: CaseStage,
): CaseStage {
  if (stageIndex(next) > stageIndex(current)) return next;
  return current;
}

/** entryMatchResult 저장 시 A→B */
export function afterEntryMatchSaved(stage: CaseStage): CaseStage {
  return promoteStage(stage, 'B');
}

/** riskFlags 저장 시 B→C */
export function afterRiskFlagsSaved(stage: CaseStage): CaseStage {
  return promoteStage(stage, 'C');
}

/** 임장전 입찰가 저장 — stage 유지 (데이터로 진행 표시) */
export function afterBidPreSaved(stage: CaseStage): CaseStage {
  return stage;
}

/** 임장후 입찰가 첫 입력 저장 시 →D */
export function afterBidCalcSaved(stage: CaseStage): CaseStage {
  return promoteStage(stage, 'D');
}

/** 대출상품 비교 저장 시 D→F */
export function afterLoanCompareSaved(stage: CaseStage): CaseStage {
  return promoteStage(stage, 'F');
}

export function stageBadgeLabel(caseFile: CaseFile): string {
  const track = normalizeCaseTrack(caseFile);

  if (caseFile.stage === 'done' || track === 'eviction') {
    return '완료';
  }

  if (caseFile.bidOutcome === 'lost') return '유찰';
  if (caseFile.bidOutcome === 'skipped') return '입찰 안 함';

  switch (caseFile.stage) {
    case 'A':
      return '입찰사건';
    case 'B': {
      const rightsStarted =
        Boolean(caseFile.rightsAnalysis?.analyzedAt) ||
        caseFile.riskFlags.length > 0;
      return rightsStarted ? '권리분석중' : '입찰 조건 완료';
    }
    case 'C':
      return '임장 준비';
    case 'D':
      return '임장후 입찰가';
    case 'F':
      return '대출비교';
    case 'E':
      // 명도 진입 제거 — 구 stage는 대출비교로 표시
      return '대출비교';
    default:
      return caseFile.stage;
  }
}
