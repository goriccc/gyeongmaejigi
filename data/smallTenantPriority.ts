/**
 * 소액임차인 최우선변제금(방공제) — 주택임대차보호법 시행령 제10조
 * 단위: 만원. 계산 시 ×10,000.
 */
export const SMALL_TENANT_PRIORITY = {
  서울: 5500,
  과밀억제권역등: 4800,
  광역시등: 2800,
  그밖의지역: 2500,
  기준일: '2023-02-21',
  근거: '주택임대차보호법 시행령 제10조(2023.2.21 개정)',
} as const;

export type RoomDeductionZone =
  | '서울'
  | '과밀억제권역등'
  | '광역시등'
  | '그밖의지역';

export const ROOM_DEDUCTION_ZONE_LABEL: Record<RoomDeductionZone, string> = {
  서울: '서울특별시',
  과밀억제권역등: '과밀억제권역(서울 제외)·세종·용인·화성·김포',
  광역시등: '광역시(과밀억제권역·군지역 제외)·안산·광주·파주·이천·평택',
  그밖의지역: '그 밖의 지역',
};

export function defaultRoomDeductionZone(
  sudogwon: boolean,
): RoomDeductionZone {
  return sudogwon ? '과밀억제권역등' : '그밖의지역';
}

/** 방공제 금액(원). 알 수 없는 zone이면 그 밖의 지역. */
export function roomDeductionWonFromZone(zone: RoomDeductionZone): number {
  const man =
    zone === '서울'
      ? SMALL_TENANT_PRIORITY.서울
      : zone === '과밀억제권역등'
        ? SMALL_TENANT_PRIORITY.과밀억제권역등
        : zone === '광역시등'
          ? SMALL_TENANT_PRIORITY.광역시등
          : SMALL_TENANT_PRIORITY.그밖의지역;
  return man * 10_000;
}

export function isRoomDeductionZone(v: unknown): v is RoomDeductionZone {
  return (
    v === '서울' ||
    v === '과밀억제권역등' ||
    v === '광역시등' ||
    v === '그밖의지역'
  );
}
