import type { EntryMatchInputs } from '@/types/case';
import {
  defaultRoomDeductionZone,
  isRoomDeductionZone,
  roomDeductionWonFromZone,
} from '@/data/smallTenantPriority';
import {
  acquisitionTaxRate,
  firstTimeTaxDeduction,
  normalizeRegZone,
  type HouseCount,
  type RegZone,
} from './acquisitionTax';
import {
  clampGraceMonths,
  DSR_GRACE_MONTHS_DEFAULT,
  dsrAnnualRepayCapacity,
  dsrAssessmentRate,
  dsrLoanCapacityEqualPayment,
  dsrLoanCapacityEqualPrincipal,
  stressDsrBreakdown,
  type StressDsrMode,
} from './dsr';
import {
  applyLtvWithPolicy,
  CREDIT_MAP,
  loanAmountCap,
  ltvCap,
  type CreditState,
} from './ltv';

/** 입찰가 기본 가정 — 입찰 조건 미설정 시 (무주택·수도권·LTV 70%) */
export const DEFAULT_BID_POLICY_INPUTS: EntryMatchInputs = {
  seedMoney: 0,
  houseCount: 0,
  creditState: '보통',
  propType: '아파트',
  lenderType: '1금융권',
  regZone: 'none',
  sudogwon: true,
  lowPriceException: false,
  dispositionPlanned: false,
  firstTimeBuyer: false,
  realDemand: false,
};

export type ResolvedBidPolicy = {
  houseCount: HouseCount;
  regZone: RegZone;
  sudogwon: boolean;
  lowPriceException: boolean;
  dispositionPlanned: boolean;
  firstTimeBuyer: boolean;
  realDemand: boolean;
  creditState: CreditState;
  ltvRate: number;
  /** 실제 차감 방공제(원). MCI/MCG·레거시면 0 */
  roomDeductionWon: number;
  mciMcg: boolean;
  /** DSR 대출 상한(원). 연소득 없으면 null(미적용) */
  dsrLoanCap: number | null;
  loanBadge: string;
  loanBadgeTone: 'ok' | 'warn' | 'mid';
  usesDefaultPolicy: boolean;
};

export type AcquisitionTaxContext = {
  houseCount: HouseCount;
  regZone: RegZone;
  lowPriceException: boolean;
  dispositionPlanned: boolean;
  firstTimeBuyer: boolean;
};

function normalizeHouseCount(n: number): HouseCount {
  if (n >= 3) return 3;
  if (n === 2) return 2;
  if (n === 1) return 1;
  return 0;
}

function bidLoanBadge(params: {
  firstTimeBuyer: boolean;
  realDemand: boolean;
  dispositionPlanned: boolean;
  houseCount: HouseCount;
  sudogwon: boolean;
  zoneCap: number;
  ltvRate: number;
}): { loanBadge: string; loanBadgeTone: 'ok' | 'warn' | 'mid' } {
  const {
    firstTimeBuyer,
    realDemand,
    dispositionPlanned,
    houseCount,
    sudogwon,
    zoneCap,
    ltvRate,
  } = params;

  if (firstTimeBuyer) {
    return { loanBadge: '생애최초 우대 LTV 적용', loanBadgeTone: 'ok' };
  }
  if (realDemand) {
    return { loanBadge: '서민·실수요자 우대 LTV 적용', loanBadgeTone: 'ok' };
  }
  if (dispositionPlanned && houseCount === 1) {
    return {
      loanBadge: '처분조건부 · 무주택자 기준 적용',
      loanBadgeTone: 'mid',
    };
  }
  if (sudogwon && houseCount >= 1 && zoneCap === 0) {
    return { loanBadge: '수도권 다주택 대출금지', loanBadgeTone: 'warn' };
  }
  if (ltvRate <= 0) {
    return { loanBadge: '대출 없음 (LTV 0%)', loanBadgeTone: 'warn' };
  }
  return {
    loanBadge: `LTV ${(ltvRate * 100).toFixed(0)}% 적용`,
    loanBadgeTone: 'mid',
  };
}

function resolveRoomDeduction(
  raw: Partial<EntryMatchInputs> | null | undefined,
  sudogwon: boolean,
  usesDefaultPolicy: boolean,
): { roomDeductionWon: number; mciMcg: boolean } {
  const hasRoomFields =
    raw != null &&
    (raw.mciMcg != null ||
      raw.roomDeductionWon != null ||
      raw.roomDeductionZone != null);
  // 레거시·기본 가정: 방공제 미적용 (기존 입찰가와 호환)
  if (usesDefaultPolicy || !hasRoomFields) {
    return { roomDeductionWon: 0, mciMcg: true };
  }
  const mciMcg = Boolean(raw.mciMcg);
  if (mciMcg) return { roomDeductionWon: 0, mciMcg: true };
  const zone = isRoomDeductionZone(raw.roomDeductionZone)
    ? raw.roomDeductionZone
    : defaultRoomDeductionZone(sudogwon);
  const won =
    raw.roomDeductionWon != null && Number.isFinite(raw.roomDeductionWon)
      ? Math.max(0, raw.roomDeductionWon)
      : roomDeductionWonFromZone(zone);
  return { roomDeductionWon: won, mciMcg: false };
}

function resolveDsrLoanCap(
  input: EntryMatchInputs,
  sudogwon: boolean,
  regZone: RegZone,
): number | null {
  const annualIncome = input.annualIncome ?? 0;
  if (!(annualIncome > 0)) return null;
  const dsrRate = input.lenderType === '2금융권' ? 0.5 : 0.4;
  const credit = CREDIT_MAP[(input.creditState ?? '보통') as CreditState];
  const contractRate = input.contractRate ?? credit.rate;
  const stressMode: StressDsrMode =
    input.stressMode === 'none' ? 'none' : 'policy';
  const breakdown = stressDsrBreakdown({
    sudogwon,
    regZone,
    rateType: input.rateType ?? 'floating',
  });
  const assessmentRate =
    stressMode === 'none'
      ? contractRate
      : dsrAssessmentRate(contractRate, breakdown.premium);
  const annualRepay = dsrAnnualRepayCapacity(
    annualIncome,
    dsrRate,
    input.existingAnnualDebt ?? 0,
  );
  const grace = clampGraceMonths(
    input.graceMonths ?? DSR_GRACE_MONTHS_DEFAULT,
  );
  const method = input.dsrRepaymentMethod ?? 'equalPrincipal';
  return method === 'equalPayment'
    ? dsrLoanCapacityEqualPayment(annualRepay, assessmentRate, 30, grace)
    : dsrLoanCapacityEqualPrincipal(annualRepay, assessmentRate, 30, grace);
}

/** 입찰 조건 → 입찰가 LTV·취득세·방공제·DSR 컨텍스트 */
export function resolveBidPolicy(
  raw?: Partial<EntryMatchInputs> | null,
  usesDefaultPolicy = false,
): ResolvedBidPolicy {
  const input = { ...DEFAULT_BID_POLICY_INPUTS, ...raw };
  const houseCount = normalizeHouseCount(input.houseCount);
  const sudogwon = input.sudogwon ?? true;
  const regZone = sudogwon
    ? normalizeRegZone(input.regZone)
    : ('none' as RegZone);
  const lowPriceException = Boolean(input.lowPriceException);
  const dispositionPlanned =
    Boolean(input.dispositionPlanned) && houseCount === 1;
  const firstTimeBuyer = houseCount === 0 && Boolean(input.firstTimeBuyer);
  const realDemand = houseCount === 0 && Boolean(input.realDemand);
  const creditState = (input.creditState ?? '보통') as CreditState;
  const credit = CREDIT_MAP[creditState] ?? CREDIT_MAP.보통;

  const zoneCap = ltvCap(
    sudogwon,
    regZone,
    houseCount,
    lowPriceException,
    dispositionPlanned,
    0.4,
    firstTimeBuyer,
    realDemand,
  );
  const ltvRate = applyLtvWithPolicy(
    houseCount,
    credit.adj,
    sudogwon,
    regZone,
    lowPriceException,
    dispositionPlanned,
    0.4,
    firstTimeBuyer,
    realDemand,
  );

  const { roomDeductionWon, mciMcg } = resolveRoomDeduction(
    raw,
    sudogwon,
    usesDefaultPolicy,
  );
  const dsrLoanCap = usesDefaultPolicy
    ? null
    : resolveDsrLoanCap(input, sudogwon, regZone);

  const { loanBadge, loanBadgeTone } = bidLoanBadge({
    firstTimeBuyer,
    realDemand,
    dispositionPlanned,
    houseCount,
    sudogwon,
    zoneCap,
    ltvRate,
  });

  return {
    houseCount,
    regZone,
    sudogwon,
    lowPriceException,
    dispositionPlanned,
    firstTimeBuyer,
    realDemand,
    creditState,
    ltvRate,
    roomDeductionWon,
    mciMcg,
    dsrLoanCap,
    loanBadge,
    loanBadgeTone,
    usesDefaultPolicy,
  };
}

export function acquisitionContextFromPolicy(
  policy: ResolvedBidPolicy,
): AcquisitionTaxContext {
  return {
    houseCount: policy.houseCount,
    regZone: policy.regZone,
    lowPriceException: policy.lowPriceException,
    dispositionPlanned: policy.dispositionPlanned,
    firstTimeBuyer: policy.firstTimeBuyer,
  };
}

/**
 * 낙찰가 기준 대출원금.
 * LTV 한도 = max(0, 담보×LTV − 방공제) → DSR 상한 → 수도권 절대금액 캡.
 */
export function loanPrincipalAtBid(
  bidPrice: number,
  policy: ResolvedBidPolicy,
): number {
  if (bidPrice <= 0 || policy.ltvRate <= 0) return 0;
  let loan = Math.max(0, bidPrice * policy.ltvRate - policy.roomDeductionWon);
  if (policy.dsrLoanCap != null) {
    loan = Math.min(loan, policy.dsrLoanCap);
  }
  const cap = loanAmountCap(policy.sudogwon, bidPrice);
  return Math.min(loan, cap);
}

export function calcAcquisitionTaxAmount(
  bidPrice: number,
  ctx: AcquisitionTaxContext,
): { rate: number; amount: number; deduction: number } {
  const rate = acquisitionTaxRate(
    bidPrice,
    ctx.houseCount,
    ctx.regZone,
    ctx.lowPriceException,
    ctx.dispositionPlanned,
  );
  const raw = bidPrice * rate;
  const deduction = firstTimeTaxDeduction(
    ctx.firstTimeBuyer,
    bidPrice,
    raw,
  );
  return { rate, amount: raw - deduction, deduction };
}
