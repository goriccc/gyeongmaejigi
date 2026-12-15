'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Section } from '@/components/ui/Section';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { RepaymentMethodGuideModal } from '@/components/ui/RepaymentMethodGuideModal';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Badge } from '@/components/ui/Badge';
import { AdSenseSlot } from '@/components/ads/AdSenseSlot';
import { RegionEligibilityMap } from '@/components/RegionEligibilityMap';
import { calcEntryMatch } from '@/lib/calc/entryMatch';
import {
  normalizeRegZone,
  type HouseCount,
  type RegZone,
} from '@/lib/calc/acquisitionTax';
import { CREDIT_MAP, type CreditState } from '@/lib/calc/ltv';
import type { StressDsrMode } from '@/lib/calc/dsr';
import {
  STRESS_DSR_NOTICE,
  DSR_GRACE_MONTHS_DEFAULT,
  DSR_GRACE_MONTHS_MAX,
  DSR_GRACE_MONTHS_MIN,
  clampGraceMonths,
} from '@/lib/calc/dsr';
import type { DsrRepaymentMethod } from '@/lib/calc/entryMatch';
import { fmtWon, formatComma, parseNumberInput } from '@/lib/format';
import { useCases } from '@/lib/hooks/useCases';
import { useDebouncedSave } from '@/lib/hooks/useDebouncedSave';
import { afterEntryMatchSaved } from '@/lib/stage';
import { loadEntryProfile, saveEntryProfile } from '@/lib/entryProfile';
import { normalizeCaseTrack } from '@/lib/caseUtils';
import {
  downloadDeviceBackup,
  parseBackupFile,
  restoreDeviceBackup,
} from '@/lib/deviceBackup';
import { ko } from '@/messages/ko';
import {
  ROOM_DEDUCTION_ZONE_LABEL,
  SMALL_TENANT_PRIORITY,
  defaultRoomDeductionZone,
  isRoomDeductionZone,
  roomDeductionWonFromZone,
  type RoomDeductionZone,
} from '@/data/smallTenantPriority';

type LenderType = '1금융권' | '2금융권';

const STRESS_MODE_LABEL: Record<StressDsrMode, string> = {
  policy: '정책기본',
  none: '스트레스 제외',
};

function normalizeStressMode(
  mode?: string | null,
): StressDsrMode {
  return mode === 'none' ? 'none' : 'policy';
}

const REPAYMENT_LABEL: Record<DsrRepaymentMethod, string> = {
  equalPrincipal: '원금균등',
  equalPayment: '원리금균등',
};

function defaultContractRatePct(credit: CreditState): string {
  return String(+(CREDIT_MAP[credit].rate * 100).toFixed(1));
}

const LENDER_DSR: Record<LenderType, number> = {
  '1금융권': 0.4,
  '2금융권': 0.5,
};

const REG_ZONE_LABEL: Record<RegZone, string> = {
  none: '비규제지역',
  adjusted: '규제지역 (조정대상지역·투기과열지구)',
};

const REG_ZONE_BADGE: Record<RegZone, 'neutral' | 'mid' | 'warn'> = {
  none: 'neutral',
  adjusted: 'warn',
};

const HOUSE_LABELS: Record<HouseCount, string> = {
  0: '무주택',
  1: '1주택',
  2: '2주택',
  3: '3주택 이상',
};

function MapSummaryPanel({
  seedMoneyLabel,
  houseCount,
  creditState,
  sudogwon,
  regZone,
  lowPriceException,
  dispositionPlanned,
  firstTimeBuyer,
  realDemand,
  bidCapacityLabel,
  ltvLabel,
  taxLabel,
}: {
  seedMoneyLabel: string;
  houseCount: HouseCount;
  creditState: CreditState;
  sudogwon: boolean;
  regZone: RegZone;
  lowPriceException: boolean;
  dispositionPlanned: boolean;
  firstTimeBuyer: boolean;
  realDemand: boolean;
  bidCapacityLabel: string;
  ltvLabel: string;
  taxLabel: string;
}) {
  return (
    <div className="map-summary">
      <div className="ms-title">현재 입력한 기본정보</div>
      <div className="ms-row">
        <span>시드머니</span>
        <span>{seedMoneyLabel}</span>
      </div>
      <div className="ms-row">
        <span>주택수</span>
        <span>{HOUSE_LABELS[houseCount]}</span>
      </div>
      <div className="ms-row">
        <span>신용 상태</span>
        <span>{CREDIT_MAP[creditState].label}</span>
      </div>
      <div className="ms-row">
        <span>소재지 권역</span>
        <span>{sudogwon ? '수도권' : '지방'}</span>
      </div>
      <div className="ms-row">
        <span>규제구분</span>
        <span>{REG_ZONE_LABEL[regZone]}</span>
      </div>
      <div className="ms-row">
        <span>저가주택 특례</span>
        <span>{lowPriceException ? '해당함' : '해당 없음'}</span>
      </div>
      <div className="ms-row">
        <span>처분조건부</span>
        <span>{dispositionPlanned ? '해당함' : '해당 없음'}</span>
      </div>
      <div className="ms-row">
        <span>생애최초</span>
        <span>{firstTimeBuyer ? '해당함' : '해당 없음'}</span>
      </div>
      <div className="ms-row" style={{ borderBottom: 'none' }}>
        <span>서민·실수요자</span>
        <span>{realDemand ? '해당함' : '해당 없음'}</span>
      </div>
      <div className="ms-title" style={{ marginTop: 14 }}>
        계산 결과
      </div>
      <div className="ms-row">
        <span>실투자 가능 낙찰가</span>
        <span>{bidCapacityLabel}</span>
      </div>
      <div className="ms-row">
        <span>적용 LTV</span>
        <span>{ltvLabel}</span>
      </div>
      <div className="ms-row">
        <span>예상 취득세</span>
        <span>{taxLabel}</span>
      </div>
    </div>
  );
}

function taxBadge(
  taxDeduction: number,
  dispositionPlanned: boolean,
  lowPriceException: boolean,
  taxRate: number,
) {
  if (taxDeduction > 0) {
    return (
      <Badge tone="ok">생애최초 감면 {fmtWon(taxDeduction)} 적용</Badge>
    );
  }
  if (dispositionPlanned) {
    return <Badge tone="ok">일시적 2주택 특례 적용</Badge>;
  }
  if (lowPriceException) {
    return <Badge tone="ok">저가주택 특례 적용</Badge>;
  }
  if (taxRate >= 0.08) {
    return <Badge tone="warn">다주택 중과</Badge>;
  }
  return null;
}

function readInitialInputs() {
  if (typeof window === 'undefined') return null;
  return loadEntryProfile()?.inputs ?? null;
}

export default function EntryMatchPage() {
  const { activeCase, cases, updateCase } = useCases();
  const initial = readInitialInputs();

  const [seedMoney, setSeedMoney] = useState(
    initial?.seedMoney ? formatComma(initial.seedMoney / 10000) : '10,000',
  );
  const [houseCount, setHouseCount] = useState<HouseCount>(
    initial?.houseCount ?? 0,
  );
  const [creditState, setCreditState] = useState<CreditState>(
    initial?.creditState ?? '보통',
  );
  const [annualIncome, setAnnualIncome] = useState(
    initial?.annualIncome
      ? formatComma(initial.annualIncome / 10000)
      : '5,000',
  );
  const [lenderType, setLenderType] = useState<LenderType>(
    initial?.lenderType ?? '2금융권',
  );
  const [sudogwon, setSudogwon] = useState(initial?.sudogwon ?? true);
  const [regZone, setRegZone] = useState<RegZone>(() => {
    const isSudogwon = initial?.sudogwon ?? true;
    return isSudogwon ? normalizeRegZone(initial?.regZone) : 'none';
  });
  const [lowPriceException, setLowPriceException] = useState(
    initial?.lowPriceException ?? false,
  );
  const [dispositionPlanned, setDispositionPlanned] = useState(
    initial?.dispositionPlanned ?? false,
  );
  const [firstTimeBuyer, setFirstTimeBuyer] = useState(
    initial?.firstTimeBuyer ?? false,
  );
  const [realDemand, setRealDemand] = useState(initial?.realDemand ?? false);
  const [existingMonthlyDebt, setExistingMonthlyDebt] = useState(
    initial?.existingAnnualDebt
      ? formatComma(Math.round(initial.existingAnnualDebt / 12 / 10000))
      : '',
  );
  const [stressMode, setStressMode] = useState<StressDsrMode>(
    normalizeStressMode(initial?.stressMode),
  );
  const [contractRatePct, setContractRatePct] = useState(() =>
    initial?.contractRate != null
      ? String(+(initial.contractRate * 100).toFixed(2))
      : defaultContractRatePct(initial?.creditState ?? '보통'),
  );
  const [dsrRepaymentMethod, setDsrRepaymentMethod] =
    useState<DsrRepaymentMethod>(
      initial?.dsrRepaymentMethod ?? 'equalPrincipal',
    );
  const [graceMonthsText, setGraceMonthsText] = useState(() =>
    String(
      clampGraceMonths(initial?.graceMonths ?? DSR_GRACE_MONTHS_DEFAULT),
    ),
  );
  const [roomDeductionZone, setRoomDeductionZone] =
    useState<RoomDeductionZone>(() => {
      if (isRoomDeductionZone(initial?.roomDeductionZone)) {
        return initial.roomDeductionZone;
      }
      return defaultRoomDeductionZone(initial?.sudogwon ?? true);
    });
  const [mciMcg, setMciMcg] = useState(initial?.mciMcg ?? false);
  const [roomDeductionMan, setRoomDeductionMan] = useState(() => {
    if (initial?.mciMcg) return '0';
    if (initial?.roomDeductionWon != null && initial.roomDeductionWon >= 0) {
      return formatComma(Math.round(initial.roomDeductionWon / 10000));
    }
    const zone = isRoomDeductionZone(initial?.roomDeductionZone)
      ? initial.roomDeductionZone
      : defaultRoomDeductionZone(initial?.sudogwon ?? true);
    return formatComma(Math.round(roomDeductionWonFromZone(zone) / 10000));
  });
  const [repaymentGuideOpen, setRepaymentGuideOpen] = useState(false);

  const graceMonths = useMemo(() => {
    const n = parseInt(graceMonthsText, 10);
    if (!Number.isFinite(n)) return DSR_GRACE_MONTHS_DEFAULT;
    return clampGraceMonths(n);
  }, [graceMonthsText]);

  const commitGraceMonths = () => {
    setGraceMonthsText(String(graceMonths));
  };

  const nudgeGraceMonths = (delta: number) => {
    const next = clampGraceMonths(graceMonths + delta);
    setGraceMonthsText(String(next));
  };

  useEffect(() => {
    const global = loadEntryProfile();
    const s = activeCase?.entryMatchInputs ?? global?.inputs;
    if (!s) return;
    setSeedMoney(formatComma(s.seedMoney / 10000));
    setHouseCount(s.houseCount);
    setCreditState(s.creditState);
    setLenderType(s.lenderType);
    setSudogwon(s.sudogwon ?? true);
    setRegZone(
      s.sudogwon === false ? 'none' : normalizeRegZone(s.regZone),
    );
    setLowPriceException(s.lowPriceException ?? false);
    setDispositionPlanned(s.dispositionPlanned ?? false);
    setFirstTimeBuyer(s.firstTimeBuyer ?? false);
    setRealDemand(s.realDemand ?? false);
    setAnnualIncome(
      formatComma((s.annualIncome ?? 50_000_000) / 10000),
    );
    setExistingMonthlyDebt(
      s.existingAnnualDebt
        ? formatComma(Math.round(s.existingAnnualDebt / 12 / 10000))
        : '',
    );
    setStressMode(normalizeStressMode(s.stressMode));
    setContractRatePct(
      s.contractRate != null
        ? String(+(s.contractRate * 100).toFixed(2))
        : defaultContractRatePct(s.creditState),
    );
    setDsrRepaymentMethod(s.dsrRepaymentMethod ?? 'equalPrincipal');
    setGraceMonthsText(
      String(clampGraceMonths(s.graceMonths ?? DSR_GRACE_MONTHS_DEFAULT)),
    );
    const nextSudogwon = s.sudogwon ?? true;
    const nextZone = isRoomDeductionZone(s.roomDeductionZone)
      ? s.roomDeductionZone
      : defaultRoomDeductionZone(nextSudogwon);
    setRoomDeductionZone(nextZone);
    const nextMci = s.mciMcg ?? false;
    setMciMcg(nextMci);
    if (nextMci) {
      setRoomDeductionMan('0');
    } else if (s.roomDeductionWon != null && s.roomDeductionWon >= 0) {
      setRoomDeductionMan(
        formatComma(Math.round(s.roomDeductionWon / 10000)),
      );
    } else {
      setRoomDeductionMan(
        formatComma(Math.round(roomDeductionWonFromZone(nextZone) / 10000)),
      );
    }
  }, [activeCase?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sudogwon) setRegZone('none');
  }, [sudogwon]);

  // 특례 boolean — 최상단에서 한 번 계산 후 하위 전부 재사용
  const ftb = houseCount === 0 && firstTimeBuyer;
  const rd = houseCount === 0 && realDemand;
  // 처분예정: 1주택만 선택 가능 / 무주택·2주택+는 해당없음 고정
  const dispositionSelectable = houseCount === 1;
  const dispositionLockedOut = houseCount >= 2;
  const dispositionEffective = dispositionSelectable && dispositionPlanned;

  useEffect(() => {
    if (!dispositionSelectable && dispositionPlanned) {
      setDispositionPlanned(false);
    }
  }, [dispositionSelectable, dispositionPlanned]);

  const result = useMemo(() => {
    const existingAnnualDebt =
      parseNumberInput(existingMonthlyDebt) * 10000 * 12;
    const contractPct = parseFloat(contractRatePct.replace(/,/g, ''));
    const contractRate =
      Number.isFinite(contractPct) && contractPct > 0
        ? contractPct / 100
        : CREDIT_MAP[creditState].rate;
    return calcEntryMatch({
      seedMoney: parseNumberInput(seedMoney) * 10000,
      houseCount,
      creditState,
      annualIncome: parseNumberInput(annualIncome) * 10000,
      dsrRate: LENDER_DSR[lenderType],
      regZone,
      sudogwon,
      lowPriceException,
      dispositionPlanned: dispositionEffective,
      firstTimeBuyer: ftb,
      realDemand: rd,
      existingAnnualDebt,
      stressMode,
      rateType: 'floating',
      contractRate,
      dsrRepaymentMethod,
      graceMonths,
      roomDeductionZone,
      mciMcg,
      roomDeductionWon: mciMcg
        ? 0
        : parseNumberInput(roomDeductionMan) * 10000,
    });
  }, [
    seedMoney,
    houseCount,
    creditState,
    annualIncome,
    lenderType,
    regZone,
    sudogwon,
    lowPriceException,
    dispositionEffective,
    ftb,
    rd,
    existingMonthlyDebt,
    stressMode,
    contractRatePct,
    dsrRepaymentMethod,
    graceMonths,
    roomDeductionZone,
    mciMcg,
    roomDeductionMan,
  ]);

  const savePayload = useMemo(
    () => ({
      seedMoney: parseNumberInput(seedMoney) * 10000,
      houseCount,
      creditState,
      lenderType,
      sudogwon,
      regZone,
      lowPriceException,
      dispositionPlanned: dispositionEffective,
      firstTimeBuyer: ftb,
      realDemand: rd,
      annualIncome: parseNumberInput(annualIncome) * 10000,
      existingAnnualDebt:
        parseNumberInput(existingMonthlyDebt) * 10000 * 12,
      stressMode,
      rateType: 'floating' as const,
      contractRate: (() => {
        const pct = parseFloat(contractRatePct.replace(/,/g, ''));
        return Number.isFinite(pct) && pct > 0
          ? pct / 100
          : CREDIT_MAP[creditState].rate;
      })(),
      dsrRepaymentMethod,
      graceMonths,
      roomDeductionZone,
      mciMcg,
      roomDeductionWon: mciMcg
        ? 0
        : parseNumberInput(roomDeductionMan) * 10000,
      result,
    }),
    [
      seedMoney,
      houseCount,
      creditState,
      lenderType,
      sudogwon,
      regZone,
      lowPriceException,
      dispositionEffective,
      ftb,
      rd,
      annualIncome,
      existingMonthlyDebt,
      stressMode,
      contractRatePct,
      dsrRepaymentMethod,
      graceMonths,
      roomDeductionZone,
      mciMcg,
      roomDeductionMan,
      result,
    ],
  );

  useDebouncedSave(
    savePayload,
    500,
    (payload) => {
      saveEntryProfile(
        {
          seedMoney: payload.seedMoney,
          houseCount: payload.houseCount,
          creditState: payload.creditState,
          propType: '아파트',
          lenderType: payload.lenderType,
          sudogwon: payload.sudogwon,
          regZone: payload.regZone,
          lowPriceException: payload.lowPriceException,
          dispositionPlanned: payload.dispositionPlanned,
          firstTimeBuyer: payload.firstTimeBuyer,
          realDemand: payload.realDemand,
          annualIncome: payload.annualIncome,
          existingAnnualDebt: payload.existingAnnualDebt || undefined,
          stressMode: payload.stressMode,
          rateType: payload.rateType,
          contractRate: payload.contractRate,
          dsrRepaymentMethod: payload.dsrRepaymentMethod,
          graceMonths: payload.graceMonths,
          roomDeductionZone: payload.roomDeductionZone,
          mciMcg: payload.mciMcg,
          roomDeductionWon: payload.roomDeductionWon,
        },
        {
          bidCapacity: payload.result.bidCapacity,
          ltvApplied: payload.result.ltvApplied,
          dsrCapacity: payload.result.dsrCapacity,
          dsrCapacityEqualPayment: payload.result.dsrCapacityEqualPayment,
          dsrCapacityEqualPrincipal: payload.result.dsrCapacityEqualPrincipal,
          assessmentRate: payload.result.assessmentRate,
          stressPremium: payload.result.stressPremium,
          loanCapacity: payload.result.loanCapacity,
          binding: payload.result.binding,
          graceMonths: payload.result.graceMonths,
          stressDsrRatio: payload.result.stressDsrRatio,
          roomDeductionWon: payload.result.roomDeductionWon,
          mciMcg: payload.result.mciMcg,
        },
      );

      const entryMatchInputs = {
        seedMoney: payload.seedMoney,
        houseCount: payload.houseCount,
        creditState: payload.creditState,
        propType: '아파트' as const,
        lenderType: payload.lenderType,
        sudogwon: payload.sudogwon,
        regZone: payload.regZone,
        lowPriceException: payload.lowPriceException,
        dispositionPlanned: payload.dispositionPlanned,
        firstTimeBuyer: payload.firstTimeBuyer,
        realDemand: payload.realDemand,
        annualIncome: payload.annualIncome,
        existingAnnualDebt: payload.existingAnnualDebt || undefined,
        stressMode: payload.stressMode,
        rateType: payload.rateType,
        contractRate: payload.contractRate,
        dsrRepaymentMethod: payload.dsrRepaymentMethod,
        graceMonths: payload.graceMonths,
        roomDeductionZone: payload.roomDeductionZone,
        mciMcg: payload.mciMcg,
        roomDeductionWon: payload.roomDeductionWon,
      };
      const entryMatchResult = {
        bidCapacity: payload.result.bidCapacity,
        ltvApplied: payload.result.ltvApplied,
        dsrCapacity: payload.result.dsrCapacity,
        dsrCapacityEqualPayment: payload.result.dsrCapacityEqualPayment,
        dsrCapacityEqualPrincipal: payload.result.dsrCapacityEqualPrincipal,
        assessmentRate: payload.result.assessmentRate,
        stressPremium: payload.result.stressPremium,
        loanCapacity: payload.result.loanCapacity,
        binding: payload.result.binding,
        graceMonths: payload.result.graceMonths,
        stressDsrRatio: payload.result.stressDsrRatio,
        roomDeductionWon: payload.result.roomDeductionWon,
        mciMcg: payload.result.mciMcg,
      };

      // 모든 입찰 사건에 동일 조건 반영 (명도 트랙 제외)
      for (const c of cases) {
        if (normalizeCaseTrack(c) === 'eviction') continue;
        updateCase(c.id, {
          entryMatchInputs,
          entryMatchResult,
          ...(activeCase?.id === c.id
            ? { stage: afterEntryMatchSaved(c.stage) }
            : {}),
        });
      }
    },
    true,
    activeCase?.id ?? 'global-profile',
  );

  const taxBadgeEl = taxBadge(
    result.taxDeduction,
    dispositionEffective,
    lowPriceException,
    result.taxRate,
  );

  const backupFileRef = useRef<HTMLInputElement>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  const handleExportBackup = () => {
    downloadDeviceBackup();
    setBackupMsg('백업 파일을 다운로드했습니다. 다른 기기로 옮겨 복원하세요.');
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    const parsed = await parseBackupFile(file);
    if (!parsed.ok || !parsed.data) {
      setBackupMsg(parsed.ok ? '백업을 읽을 수 없습니다.' : parsed.error);
      return;
    }
    const ok = window.confirm(
      `백업으로 이 기기 데이터를 덮어쓸까요?\n사건 ${parsed.caseCount}건 · ${parsed.data.exportedAt.slice(0, 10)}\n(현재 이 기기 데이터는 대체됩니다)`,
    );
    if (!ok) {
      setBackupMsg('복원을 취소했습니다.');
      return;
    }
    const result = restoreDeviceBackup(parsed.data);
    if (!result.ok) {
      setBackupMsg(result.error);
      return;
    }
    setBackupMsg(
      `복원 완료 — 사건 ${result.caseCount}건. 화면을 새로고침합니다.`,
    );
    window.setTimeout(() => window.location.reload(), 600);
  };

  return (
    <>
      <div className="chapter-mark">내 입찰 조건 설정</div>
      <h1 className="page-title">
        내 조건으로
        <br />
        <em>얼마까지</em> 입찰할 수 있나요?
      </h1>
      <p className="page-sub">
        시드머니·주택수·소득을 넣으면 취득세·LTV·DSR을 반영한 실투자 가능
        범위를 계산합니다. 특정 지역이나 물건을 추천하지 않습니다.
      </p>

      {!activeCase ? (
        <div className="banner banner-soft">{ko.entryProfile.noCaseHint}</div>
      ) : (
        <div className="banner banner-soft">{ko.entryProfile.globalHint}</div>
      )}

      <AdSenseSlot slot="7251221786" label="기본정보 섹션 위" />

      <Section title="기본 정보">
        <div className="grid2">
          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="seedMoney">시드머니 (만원)</label>
                <input
                  id="seedMoney"
                  type="text"
                  value={seedMoney}
                  onChange={(e) => {
                    const n = parseNumberInput(e.target.value);
                    setSeedMoney(e.target.value === '' ? '' : formatComma(n));
                  }}
                />
              </div>
              <p className="field-hint" />
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="houseCount">현재 주택수</label>
                <select
                  id="houseCount"
                  value={houseCount}
                  onChange={(e) =>
                    setHouseCount(Number(e.target.value) as HouseCount)
                  }
                >
                  <option value={0}>무주택</option>
                  <option value={1}>1주택</option>
                  <option value={2}>2주택</option>
                  <option value={3}>3주택 이상</option>
                </select>
              </div>
              <p className="field-hint" />
            </div>
          </div>

          {houseCount === 0 ? (
            <div className="grid2-row">
              <div className="field">
                <div className="field-box">
                  <label htmlFor="firstTimeBuyer">
                    생애최초 주택구입자 여부{' '}
                    <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                      — 무주택자에게만 적용, 일반 무주택자보다 LTV 우대
                    </span>
                  </label>
                  <select
                    id="firstTimeBuyer"
                    value={firstTimeBuyer ? 'yes' : 'no'}
                    onChange={(e) => {
                      const on = e.target.value === 'yes';
                      setFirstTimeBuyer(on);
                      if (on) setRealDemand(false);
                    }}
                  >
                    <option value="no">해당 없음</option>
                    <option value="yes">
                      해당함 — LTV 수도권·규제지역 70% / 지방·비규제 80%
                    </option>
                  </select>
                </div>
                <p className="field-hint" />
              </div>
              <div className="field">
                <div className="field-box">
                  <label htmlFor="realDemand">
                    서민·실수요자 요건 충족{' '}
                    <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                      — 부부합산 연소득 9천만원 이하 · 주택가액 조정대상
                      8억/투기과열 9억 이하 · 무주택 세대주(생애최초 아닌
                      경우만 의미 있음)
                    </span>
                  </label>
                  <select
                    id="realDemand"
                    value={realDemand ? 'yes' : 'no'}
                    onChange={(e) => {
                      const on = e.target.value === 'yes';
                      setRealDemand(on);
                      if (on) setFirstTimeBuyer(false);
                    }}
                  >
                    <option value="no">해당 없음</option>
                    <option value="yes">해당함 — 규제지역 LTV 60% 적용</option>
                  </select>
                </div>
                <p className="field-hint">
                  주택가액 기준은 낙찰가 확정 전에는 자동 판정이 안 되니, 임장
                  후 예상 매도가 기준으로 직접 확인 후 선택하세요.
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="creditState">
                  신용 상태{' '}
                  <span className="range-val">
                    {CREDIT_MAP[creditState].label}
                  </span>
                </label>
                <select
                  id="creditState"
                  value={creditState}
                  onChange={(e) => {
                    const next = e.target.value as CreditState;
                    setCreditState(next);
                    setContractRatePct(defaultContractRatePct(next));
                  }}
                >
                  <option value="우수">{CREDIT_MAP.우수.label}</option>
                  <option value="보통">{CREDIT_MAP.보통.label}</option>
                  <option value="주의">{CREDIT_MAP.주의.label}</option>
                </select>
              </div>
              <p className="field-hint">
                신용은 정부 LTV 상한을 넘기지 못하며, 상한 안에서 금융사
                적용 비율에만 영향을 줍니다.
              </p>
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="lenderType">경락대출 취급기관</label>
                <select
                  id="lenderType"
                  value={lenderType}
                  onChange={(e) => setLenderType(e.target.value as LenderType)}
                >
                  <option value="1금융권">1금융권 (은행) · DSR 40%</option>
                  <option value="2금융권">
                    2금융권 (저축은행·캐피탈 등) · DSR 50%
                  </option>
                </select>
              </div>
              <p className="field-hint" />
            </div>
          </div>

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="annualIncome">
                  연소득 (만원){' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    — 원천징수 총급여·소득금액증명서
                  </span>
                </label>
                <input
                  id="annualIncome"
                  type="text"
                  value={annualIncome}
                  onChange={(e) => {
                    const n = parseNumberInput(e.target.value);
                    setAnnualIncome(
                      e.target.value === '' ? '' : formatComma(n),
                    );
                  }}
                />
              </div>
              <p className="field-hint" />
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="existingMonthlyDebt">
                  기존 대출 월 상환 (만원){' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    — 선택 · DSR 잔여 여력
                  </span>
                </label>
                <input
                  id="existingMonthlyDebt"
                  type="text"
                  value={existingMonthlyDebt}
                  placeholder="0"
                  onChange={(e) => {
                    const n = parseNumberInput(e.target.value);
                    setExistingMonthlyDebt(
                      e.target.value === '' ? '' : formatComma(n),
                    );
                  }}
                />
              </div>
              <p className="field-hint">
                신용·기타 대출 월 원리금 합계. 없으면 비워 두세요.
              </p>
            </div>
          </div>

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="stressMode">스트레스 DSR 모드</label>
                <select
                  id="stressMode"
                  value={stressMode}
                  onChange={(e) =>
                    setStressMode(e.target.value as StressDsrMode)
                  }
                >
                  <option value="policy">정책기본 — 고시 가산 (권장)</option>
                  <option value="none">스트레스 제외 — 비교용</option>
                </select>
              </div>
              <p className="field-hint">{STRESS_DSR_NOTICE}</p>
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="sudogwon">
                  물건 소재지 권역{' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    — 다주택 대출·스트레스 가산
                  </span>
                </label>
                <select
                  id="sudogwon"
                  value={sudogwon ? 'yes' : 'no'}
                  onChange={(e) => {
                    const next = e.target.value === 'yes';
                    setSudogwon(next);
                    if (!next) setRegZone('none');
                    const nextZone = defaultRoomDeductionZone(next);
                    setRoomDeductionZone(nextZone);
                    if (!mciMcg) {
                      setRoomDeductionMan(
                        formatComma(
                          Math.round(roomDeductionWonFromZone(nextZone) / 10000),
                        ),
                      );
                    }
                  }}
                >
                  <option value="yes">수도권 (서울·경기·인천)</option>
                  <option value="no">지방</option>
                </select>
              </div>
              <p className="field-hint">
                수도권은 조정대상 여부와 무관하게 전역이 대상입니다.
              </p>
            </div>
          </div>

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="regZone">
                  물건 소재지 규제구분{' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    —{' '}
                    <a
                      href="https://www.molit.go.kr"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: 'var(--brass-deep)',
                        textDecoration: 'underline',
                      }}
                    >
                      국토부 현황
                    </a>
                    에서 확인 (취득세)
                  </span>
                </label>
                <select
                  id="regZone"
                  value={regZone}
                  onChange={(e) => setRegZone(e.target.value as RegZone)}
                >
                  <option value="none">비규제지역</option>
                  <option value="adjusted">
                    규제지역 (조정대상·투기과열)
                  </option>
                </select>
              </div>
              <p className="field-hint">
                {sudogwon
                  ? '현재 규제지역은 조정대상·투기과열 동시 지정이라 계산상 구분이 없습니다.'
                  : '지방은 규제구분 없이 비규제로 적용됩니다.'}
              </p>
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="roomDeductionZone">방공제 지역 구분</label>
                <select
                  id="roomDeductionZone"
                  value={roomDeductionZone}
                  onChange={(e) => {
                    const next = e.target.value as RoomDeductionZone;
                    setRoomDeductionZone(next);
                    if (!mciMcg) {
                      setRoomDeductionMan(
                        formatComma(
                          Math.round(roomDeductionWonFromZone(next) / 10000),
                        ),
                      );
                    }
                  }}
                >
                  {(
                    Object.keys(ROOM_DEDUCTION_ZONE_LABEL) as RoomDeductionZone[]
                  ).map((key) => (
                    <option key={key} value={key}>
                      {ROOM_DEDUCTION_ZONE_LABEL[key]}
                    </option>
                  ))}
                </select>
              </div>
              <p className="field-hint">
                과밀억제권역: 서울·인천(일부 제외)·의정부·구리·남양주(일부)·하남·고양·수원·성남·안양·부천·광명·과천·의왕·군포·시흥(반월 제외).
              </p>
            </div>
          </div>

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="roomDeductionMan">방공제 금액 (만원)</label>
                <input
                  id="roomDeductionMan"
                  type="text"
                  inputMode="numeric"
                  value={roomDeductionMan}
                  disabled={mciMcg}
                  onChange={(e) => {
                    const n = parseNumberInput(e.target.value);
                    setRoomDeductionMan(
                      e.target.value === '' ? '' : formatComma(n),
                    );
                  }}
                />
              </div>
              <p className="field-hint">
                소액임차 최우선변제금만큼 한도에서 차감. MCI/MCG 가입 시
                대개 공제 없음. ({SMALL_TENANT_PRIORITY.근거})
              </p>
            </div>
            <div className="field">
              <div className="field-box">
                <label htmlFor="mciMcg">MCI/MCG 가입 예정</label>
                <select
                  id="mciMcg"
                  value={mciMcg ? 'yes' : 'no'}
                  onChange={(e) => {
                    const next = e.target.value === 'yes';
                    setMciMcg(next);
                    if (next) {
                      setRoomDeductionMan('0');
                    } else {
                      setRoomDeductionMan(
                        formatComma(
                          Math.round(
                            roomDeductionWonFromZone(roomDeductionZone) /
                              10000,
                          ),
                        ),
                      );
                    }
                  }}
                >
                  <option value="no">아니오</option>
                  <option value="yes">예 — 방공제 0</option>
                </select>
              </div>
              <p className="field-hint">
                예이면 방공제 0·입력 잠금. 가입 가능 여부는 금융사 확인.
              </p>
            </div>
          </div>

          <div className="grid2-row">
            <div className="field">
              <div className="field-box">
                <label htmlFor="lowPriceException">
                  저가주택 특례 해당 여부{' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    — 공시가격 수도권 1억원 / 지방 2억원 이하 (정비구역 제외)
                  </span>
                </label>
                <select
                  id="lowPriceException"
                  value={lowPriceException ? 'yes' : 'no'}
                  onChange={(e) =>
                    setLowPriceException(e.target.value === 'yes')
                  }
                >
                  <option value="no">해당 없음</option>
                  <option value="yes">
                    해당함 — 취득세 일반세율 적용 (대출 조건에는 영향 없음)
                  </option>
                </select>
              </div>
              <p className="field-hint">
                기준은 낙찰가가 아니라 공시가격입니다. 정비구역(재개발·재건축
                지정구역)은 특례 대상에서 제외되니 직접 확인 후 선택하세요.
                저가주택 특례는 취득세에만 적용되고, 수도권 다주택자
                대출금지는 예외 없이 그대로 적용됩니다.
              </p>
            </div>
            <div
              className={`field${dispositionLockedOut ? ' is-dimmed' : ''}`}
            >
              <div className="field-box">
                <label htmlFor="dispositionPlanned">
                  기존 주택 처분 예정 (일시적 2주택){' '}
                  <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                    — 대출 6개월 · 취득세는 조정↔조정 2년, 그 외 3년
                  </span>
                </label>
                <select
                  id="dispositionPlanned"
                  className={houseCount === 0 ? 'select-no-arrow' : undefined}
                  value={dispositionEffective ? 'yes' : 'no'}
                  disabled={!dispositionSelectable}
                  onChange={(e) =>
                    setDispositionPlanned(e.target.value === 'yes')
                  }
                >
                  <option value="no">해당 없음</option>
                  {dispositionSelectable ? (
                    <option value="yes">
                      해당함 — 무주택자와 동일하게 LTV·취득세 적용
                    </option>
                  ) : null}
                </select>
              </div>
              <p className="field-hint">
                {dispositionLockedOut
                  ? '2주택 이상에서는 일시적 2주택(처분조건부) 특례를 적용하지 않습니다.'
                  : houseCount === 0
                    ? '무주택자는 처분할 기존 주택이 없어 해당 없음만 선택할 수 있습니다.'
                    : '대출(6.27대책)은 6개월 내 처분 확약이 조건입니다. 취득세 일시적 2주택은 종전·신규가 모두 조정대상지역일 때만 처분기간 2년(그 외 3년)이며, 2026.10.1 이후 취득분부터 적용됩니다. 2026.8.26 이전 매매·분양계약과 계약금 지급이 증빙되면 종전 3년이 유지됩니다(양도세·종부세 경과 기준 8.3과 다름). 세 기간이 달라 대출 혜택만 놓칠 수 있으니 취득·계약 시점으로 별도 확인하세요.'}
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="대출 여력 (DSR)">
        <p className="s-note">
          스트레스금리는 실제 이자가 아닙니다. 한도 심사에만 쓰는 가상
          금리입니다.
        </p>
        <div className="dsr-rate-breakdown">
          <div className="dsr-rate-row dsr-rate-row-input">
            <label htmlFor="contractRatePct">실제 대출금리</label>
            <div className="dsr-rate-input-wrap">
              <input
                id="contractRatePct"
                type="text"
                inputMode="decimal"
                className="dsr-rate-input"
                value={contractRatePct}
                onChange={(e) =>
                  setContractRatePct(e.target.value.replace(/[^\d.]/g, ''))
                }
              />
              <span className="dsr-rate-input-suffix">%</span>
            </div>
          </div>
          <div className="dsr-rate-row">
            <span>+ 스트레스 가산</span>
            <span>
              {stressMode === 'none'
                ? '0.0%p'
                : `+${(result.stressPremium * 100).toFixed(
                    result.stressPremium % 0.01 === 0 ? 1 : 2,
                  )}%p`}
            </span>
          </div>
          <div className="dsr-rate-row dsr-rate-row-total">
            <span>DSR 산정금리</span>
            <span>{(result.assessmentRate * 100).toFixed(2)}%</span>
          </div>
        </div>
        <p className="field-hint" style={{ marginTop: 8, marginBottom: 16 }}>
          {result.stressLabel} · {result.stressNotice}
          {stressMode === 'policy' ? ` · ${STRESS_DSR_NOTICE}` : null}
        </p>

        <div className="dsr-capacity-toolbar">
          <span className="dsr-capacity-toolbar-label">상환방식 선택</span>
        </div>

        <div className="field dsr-grace-field">
          <div className="field-box">
            <label htmlFor="graceMonths">
              거치기간 (개월){' '}
              <span style={{ fontWeight: 400, color: 'var(--slate)' }}>
                — DSR 한도 · 기본 {DSR_GRACE_MONTHS_DEFAULT}개월
              </span>
            </label>
            <div className="dsr-grace-stepper">
              <input
                id="graceMonths"
                type="text"
                inputMode="numeric"
                value={graceMonthsText}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '' || /^\d{0,3}$/.test(v)) {
                    setGraceMonthsText(v);
                  }
                }}
                onBlur={commitGraceMonths}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    nudgeGraceMonths(1);
                    return;
                  }
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    nudgeGraceMonths(-1);
                  }
                }}
              />
              <div className="dsr-grace-stepper-btns">
                <button
                  type="button"
                  className="dsr-grace-step"
                  aria-label="거치기간 1개월 늘리기"
                  disabled={graceMonths >= DSR_GRACE_MONTHS_MAX}
                  onClick={() => nudgeGraceMonths(1)}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="dsr-grace-step"
                  aria-label="거치기간 1개월 줄이기"
                  disabled={graceMonths <= DSR_GRACE_MONTHS_MIN}
                  onClick={() => nudgeGraceMonths(-1)}
                >
                  ▼
                </button>
              </div>
            </div>
          </div>
          <p className="field-hint">
            거치 중에는 이자만 납부합니다. {DSR_GRACE_MONTHS_MIN}~
            {DSR_GRACE_MONTHS_MAX}개월(미입력 시 기본{' '}
            {DSR_GRACE_MONTHS_DEFAULT}개월). 원금·원리금균등 한도(총상환
            평균)에 반영됩니다.
          </p>
        </div>

        <div className="dsr-capacity-grid">
          <div className="dsr-capacity-grid-spacer" aria-hidden="true" />
          <button
            type="button"
            className="dsr-help-link dsr-capacity-card-help"
            onClick={() => setRepaymentGuideOpen(true)}
          >
            원금균등·원리금균등 차이
          </button>
          <button
            type="button"
            className={`dsr-capacity-card dsr-capacity-card-principal${
              dsrRepaymentMethod === 'equalPrincipal'
                ? ' dsr-capacity-card-selected'
                : ''
            }`}
            onClick={() => setDsrRepaymentMethod('equalPrincipal')}
          >
            <div className="dsr-capacity-title">
              원금균등 · {STRESS_MODE_LABEL[stressMode]}
            </div>
            <div className="dsr-capacity-figure">
              {fmtWon(result.dsrCapacityEqualPrincipal)}
            </div>
            <div className="dsr-capacity-meta">
              {dsrRepaymentMethod === 'equalPrincipal'
                ? '입찰 상한에 반영 · '
                : null}
              월 상환 가능{' '}
              {fmtWon(Math.round(result.annualRepayCapacity / 12))}
              <br />
              총상환액 평균 기준 (거치 반영)
              <br />
              첫 1년 실제 상환 기준 참고 {fmtWon(result.dsrCapacityFirstYearEqualPrincipal)}
            </div>
          </button>
          <button
            type="button"
            className={`dsr-capacity-card dsr-capacity-card-payment${
              dsrRepaymentMethod === 'equalPayment'
                ? ' dsr-capacity-card-selected'
                : ''
            }`}
            onClick={() => setDsrRepaymentMethod('equalPayment')}
          >
            <div className="dsr-capacity-title">
              원리금균등 · {STRESS_MODE_LABEL[stressMode]}
            </div>
            <div className="dsr-capacity-figure dsr-capacity-figure-sub">
              {fmtWon(result.dsrCapacityEqualPayment)}
            </div>
            <div className="dsr-capacity-meta">
              {dsrRepaymentMethod === 'equalPayment'
                ? '입찰 상한에 반영 · '
                : null}
              총상환액 평균 기준 (거치 반영)
              <br />
              첫 1년 실제 상환 기준 참고 {fmtWon(result.dsrCapacityFirstYearEqualPayment)}
            </div>
          </button>
        </div>

        <div className="dsr-breakdown-block">
          <div className="dsr-breakdown-title">산출 근거</div>
          <div className="dsr-breakdown-body">
            <div className="dsr-rate-row">
              <span>
                {parseNumberInput(existingMonthlyDebt) > 0
                  ? '연간 최대 상환 (잔여 여력)'
                  : '연간 최대 상환 (소득 × DSR)'}
              </span>
              <span>{fmtWon(Math.round(result.annualRepayCapacity))}</span>
            </div>
            <div className="dsr-rate-row">
              <span>실제 대출금리</span>
              <span>{(result.contractRate * 100).toFixed(2)}%</span>
            </div>
            <div className="dsr-rate-row">
              <span>스트레스 가산</span>
              <span>
                {stressMode === 'none'
                  ? '0.0%p'
                  : `+${(result.stressPremium * 100).toFixed(
                      result.stressPremium % 0.01 === 0 ? 1 : 2,
                    )}%p`}
              </span>
            </div>
            <div className="dsr-rate-row">
              <span>DSR 산정금리</span>
              <span>{(result.assessmentRate * 100).toFixed(2)}%</span>
            </div>
            <div className="dsr-rate-row">
              <span>
                {stressMode === 'none'
                  ? '적용 DSR (스트레스 제외)'
                  : result.binding === 'DSR'
                    ? '스트레스 DSR'
                    : '스트레스 DSR (적용대출)'}
              </span>
              <span>
                {(result.stressDsrRatio * 100).toFixed(3)}%
                {result.binding === 'DSR'
                  ? parseNumberInput(existingMonthlyDebt) > 0
                    ? ' · 잔여 여력 한도'
                    : ' · DSR 한도 도달'
                  : null}
              </span>
            </div>
            <div className="dsr-rate-row">
              <span>스트레스 모드</span>
              <span>{STRESS_MODE_LABEL[stressMode]}</span>
            </div>
            <div className="dsr-rate-row">
              <span>상환방식 (입찰 상한)</span>
              <span>{REPAYMENT_LABEL[dsrRepaymentMethod]}</span>
            </div>
            <div className="dsr-rate-row">
              <span>거치기간</span>
              <span>{result.graceMonths}개월</span>
            </div>
            <div className="dsr-rate-row">
              <span>상환기간</span>
              <span>30년</span>
            </div>
          </div>
        </div>
        <Disclaimer>
          본 수치는 입찰 전 추정용이며, 은행·상품·심사 기준에 따라 실제 대출
          한도·승인 여부와 다를 수 있습니다. 실제 대출금리·연소득·기존부채
          입력값에 민감하며, 입력 오류나 미반영 부채가 있으면 결과가 크게
          달라질 수 있습니다.
        </Disclaimer>
      </Section>

      <ResultPanel
        mark="입찰 상한 (실시간)"
        figure={fmtWon(result.bidCapacity)}
        caption={
          <>
            {REPAYMENT_LABEL[dsrRepaymentMethod]} DSR ·{' '}
            {STRESS_MODE_LABEL[stressMode]} · LTV·절대금액 캡 중 가장 낮은 쪽
            적용
            {result.binding === 'DSR' ? (
              <>
                {' '}
                · 지금은 <strong>DSR</strong> 때문에 여기까지
              </>
            ) : result.binding === 'LTV' ? (
              <>
                {' '}
                · 지금은{' '}
                <strong>
                  {result.roomDeductionWon > 0
                    ? 'LTV(방공제 포함)'
                    : 'LTV'}
                </strong>{' '}
                때문에 여기까지
              </>
            ) : result.binding === 'CAP' ? (
              <> · 절대금액 캡 적용</>
            ) : null}
          </>
        }
        rows={[
          {
            label: '적용 LTV',
            value: (
              <>
                {(result.ltvApplied * 100).toFixed(0)}%
                {result.ltvUnverified ? (
                  <>
                    {' '}
                    <Badge tone="mid">미확정 참고치</Badge>
                  </>
                ) : null}
              </>
            ),
          },
          {
            label:
              dsrRepaymentMethod === 'equalPrincipal'
                ? 'DSR 한도 (원금균등)'
                : 'DSR 한도 (원리금균등)',
            value: fmtWon(
              dsrRepaymentMethod === 'equalPrincipal'
                ? result.dsrCapacityEqualPrincipal
                : result.dsrCapacityEqualPayment,
            ),
          },
          {
            label: 'DSR 산정금리',
            value: `${(result.assessmentRate * 100).toFixed(2)}% (실제 대출금리 ${(result.contractRate * 100).toFixed(2)}%)`,
          },
          {
            label: '실제 적용 대출한도',
            value: (
              <>
                {fmtWon(result.loanCapacity)}{' '}
                <Badge tone={result.loanBadgeTone}>{result.loanBadge}</Badge>
                <div
                  className="field-hint"
                  style={{ marginTop: 6, textAlign: 'right' }}
                >
                  {result.mciMcg
                    ? 'MCI/MCG 가입 가정 · 방공제 없음'
                    : result.roomDeductionWon > 0
                      ? `방공제 −${formatComma(Math.round(result.roomDeductionWon / 10000))}만원 반영`
                      : null}
                </div>
              </>
            ),
          },
          { label: '추천 물건 규모', value: result.sizeGuide },
          {
            label: '예상 취득세',
            value: (
              <>
                {fmtWon(result.taxAmount)} (
                {(result.taxRate * 100).toFixed(1)}%)
                {taxBadgeEl ? <> {taxBadgeEl}</> : null}
              </>
            ),
          },
          {
            label: '규제지역 여부 (선택값 기준)',
            value: (
              <Badge tone={REG_ZONE_BADGE[regZone]}>
                {REG_ZONE_LABEL[regZone]}
              </Badge>
            ),
          },
        ]}
      />

      <RegionEligibilityMap
        houseCount={houseCount}
        sudogwon={sudogwon}
        regZone={regZone}
        ltvApplied={result.ltvApplied}
        taxRate={result.taxRate}
        creditState={creditState}
        referencePrice={result.bidCapacity}
        lowPriceException={lowPriceException}
        dispositionPlanned={dispositionEffective}
        firstTimeBuyer={ftb}
        realDemand={rd}
        summary={
          <MapSummaryPanel
            seedMoneyLabel={`${seedMoney || '0'}만원`}
            houseCount={houseCount}
            creditState={creditState}
            sudogwon={sudogwon}
            regZone={regZone}
            lowPriceException={lowPriceException}
            dispositionPlanned={dispositionEffective}
            firstTimeBuyer={ftb}
            realDemand={rd}
            bidCapacityLabel={fmtWon(result.bidCapacity)}
            ltvLabel={`${(result.ltvApplied * 100).toFixed(0)}%`}
            taxLabel={`${fmtWon(result.taxAmount)} (${(result.taxRate * 100).toFixed(1)}%)`}
          />
        }
      />

      <Section title="기기 백업 · 복원">
        <p className="field-hint" style={{ marginTop: 0 }}>
          계정 동기화는 아직 없습니다. PC↔휴대폰 이전은 백업 JSON을 내려받아
          다른 기기에서 복원하세요. 사건·입찰 조건·권리분석 잠금 해제가
          포함됩니다.
        </p>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div className="grid2-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleExportBackup}
            >
              백업 다운로드
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => backupFileRef.current?.click()}
            >
              백업에서 복원
            </button>
          </div>
        </div>
        <input
          ref={backupFileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            void handleImportBackup(file);
            e.target.value = '';
          }}
        />
        {backupMsg ? (
          <p className="field-hint" style={{ marginTop: 10 }}>
            {backupMsg}
          </p>
        ) : null}
        <Disclaimer>
          복원 시 이 기기의 기존 데이터가 백업 내용으로 대체됩니다. 중요한
          작업 전에는 먼저 백업을 받아 두세요.
        </Disclaimer>
      </Section>

      <RepaymentMethodGuideModal
        open={repaymentGuideOpen}
        onClose={() => setRepaymentGuideOpen(false)}
        selectedMethod={dsrRepaymentMethod}
      />
    </>
  );
}
