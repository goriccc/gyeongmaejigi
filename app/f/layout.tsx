import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '제5장 대출상품 비교',
  description: '대출상담사 조건을 비교·정렬하고 세후 수익을 검토합니다.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
