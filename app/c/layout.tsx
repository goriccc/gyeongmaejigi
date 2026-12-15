import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '임장 준비',
  description: '입찰 마감일 우선 임장 동선 계획과 지도 안내.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
