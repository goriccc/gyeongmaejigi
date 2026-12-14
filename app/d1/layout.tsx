import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '임장전 입찰가 계산',
  description: '임장 전 가정 매도가로 입찰가를 미리 역산합니다.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
