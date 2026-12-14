import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '임장후 입찰가 계산',
  description: '임장 확정 매도가와 목표마진으로 입찰가를 역산합니다.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
