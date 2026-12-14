import type { CaseFile, CreateCaseInput } from '@/types/case';
import { loadEntryProfile } from '@/lib/entryProfile';

export const CASES_KEY = 'gyeongmaejigi:cases';
export const ACTIVE_CASE_KEY = 'gyeongmaejigi:activeCaseId';

export interface CaseStore {
  getAll(): CaseFile[];
  getById(id: string): CaseFile | undefined;
  create(input: CreateCaseInput): CaseFile;
  update(id: string, patch: Partial<CaseFile>): CaseFile | undefined;
  remove(id: string): void;
  getActiveId(): string | null;
  setActiveId(id: string | null): void;
}

function migrateCase(raw: CaseFile): CaseFile {
  const track = raw.track ?? 'bidding';
  const bidCalcInputsPost = raw.bidCalcInputsPost ?? raw.bidCalcInputs;
  return {
    ...raw,
    track,
    propertyNumber: raw.propertyNumber ?? 1,
    bidOutcome:
      raw.bidOutcome ??
      (raw.stage === 'E' || raw.stage === 'done' ? 'won' : 'pending'),
    bidCalcInputsPre: raw.bidCalcInputsPre,
    bidCalcInputsPost,
    // 구버전 리더 호환 — 임장후와 동기화
    bidCalcInputs: bidCalcInputsPost ?? raw.bidCalcInputs,
  };
}

function readCases(): CaseFile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CaseFile[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(migrateCase);
  } catch {
    return [];
  }
}

function writeCases(cases: CaseFile[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CASES_KEY, JSON.stringify(cases));
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `case-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** 1단계 localStorage 구현체 — 2단계에서 Supabase 구현체로 교체 가능 */
export const localCaseStore: CaseStore = {
  getAll() {
    return readCases();
  },

  getById(id) {
    return readCases().find((c) => c.id === id);
  },

  create(input) {
    const cases = readCases();
    const track = input.track ?? 'bidding';
    const profile = loadEntryProfile();
    const isPostWin = input.postWinGoals != null;
    const stage =
      input.stage ??
      (track === 'eviction' ? 'E' : isPostWin
        ? input.postWinGoals?.loanCompare
          ? 'F'
          : 'E'
        : 'A');

    const created: CaseFile = {
      id: createId(),
      name: input.name.trim(),
      caseNumber: input.caseNumber?.trim() ?? '',
      propertyNumber: input.propertyNumber ?? 1,
      courtCode: input.courtCode?.trim() || undefined,
      courtName: input.courtName?.trim() || undefined,
      address: input.address?.trim() || undefined,
      exclusiveAreaM2: input.exclusiveAreaM2,
      fieldBriefing: input.fieldBriefing,
      latitude: input.latitude,
      longitude: input.longitude,
      stage,
      track,
      appraisalValue: input.appraisalValue ?? 0,
      auctionDate: input.auctionDate ?? '',
      auctionRound: input.auctionRound,
      bidDepositRate: input.bidDepositRate,
      minimumSalePrice: input.minimumSalePrice,
      bidDepositAmount: input.bidDepositAmount,
      clientLabel: input.clientLabel?.trim() || undefined,
      bidOutcome:
        input.bidOutcome ?? (track === 'eviction' || isPostWin ? 'won' : 'pending'),
      postWinGoals: input.postWinGoals,
      winningBidWon: input.winningBidWon,
      bidCalcInputs: input.bidCalcInputsPost ?? input.bidCalcInputs,
      bidCalcInputsPre: input.bidCalcInputsPre,
      bidCalcInputsPost: input.bidCalcInputsPost ?? input.bidCalcInputs,
      riskFlags: [],
      checklist: [],
      ...(track === 'bidding' && profile && !isPostWin
        ? {
            entryMatchInputs: profile.inputs,
            entryMatchResult: profile.result,
            stage: profile.result ? 'B' : 'A',
          }
        : {}),
    };

    cases.unshift(created);
    writeCases(cases);
    localStorage.setItem(ACTIVE_CASE_KEY, created.id);
    return created;
  },

  update(id, patch) {
    const cases = readCases();
    const idx = cases.findIndex((c) => c.id === id);
    if (idx < 0) return undefined;
    const next = { ...cases[idx], ...patch, id };
    cases[idx] = next;
    writeCases(cases);
    return next;
  },

  remove(id) {
    const cases = readCases().filter((c) => c.id !== id);
    writeCases(cases);
    const active = localStorage.getItem(ACTIVE_CASE_KEY);
    if (active === id) {
      localStorage.setItem(ACTIVE_CASE_KEY, cases[0]?.id ?? '');
      if (!cases[0]) localStorage.removeItem(ACTIVE_CASE_KEY);
    }
  },

  getActiveId() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACTIVE_CASE_KEY);
  },

  setActiveId(id) {
    if (typeof window === 'undefined') return;
    if (!id) {
      localStorage.removeItem(ACTIVE_CASE_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_CASE_KEY, id);
  },
};
