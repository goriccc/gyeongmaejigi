/** 공개 사이트 origin (sitemap·RSS·OG 공통) */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(
      /\/$/,
      '',
    );
  }
  return 'https://www.money-earth.com';
}

export type PublicPage = {
  path: string;
  title: string;
  description: string;
  priority: number;
  changeFrequency:
    | 'always'
    | 'hourly'
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'yearly'
    | 'never';
};

/** 검색엔진·RSS에 노출할 공개 페이지 (권리분석 제외·잠금 목차 기준) */
export const PUBLIC_PAGES: PublicPage[] = [
  {
    path: '/',
    title: '내 입찰 조건 설정',
    description:
      '시드머니·주택수·연소득으로 LTV·DSR을 반영한 실투자 가능 낙찰가를 역산합니다.',
    priority: 1,
    changeFrequency: 'weekly',
  },
  {
    path: '/a',
    title: '제1장 · 입찰사건',
    description:
      '입찰 준비 사건을 등록·관리하고, 임장·입찰가 계산까지 한 건의 흐름으로 이어갑니다.',
    priority: 0.9,
    changeFrequency: 'weekly',
  },
  {
    path: '/d1',
    title: '제2장 · 임장전 입찰가 계산',
    description:
      '임장 전 가정 매도가와 목표마진으로 입찰 가능가를 미리 역산합니다.',
    priority: 0.8,
    changeFrequency: 'weekly',
  },
  {
    path: '/c',
    title: '제3장 · 임장 준비',
    description:
      '입찰 마감일·유사지역 우선 임장 동선 계획과 지도 안내를 제공합니다.',
    priority: 0.8,
    changeFrequency: 'weekly',
  },
  {
    path: '/d2',
    title: '제4장 · 임장후 입찰가 계산',
    description:
      '임장 확정 매도가와 목표마진으로 원단위 입찰가와 세후 예상수익을 역산합니다.',
    priority: 0.8,
    changeFrequency: 'weekly',
  },
  {
    path: '/f',
    title: '제5장 · 대출상품 비교',
    description:
      '낙찰 후 대출상품을 비교하고 상환 조건을 검토합니다.',
    priority: 0.7,
    changeFrequency: 'monthly',
  },
];
