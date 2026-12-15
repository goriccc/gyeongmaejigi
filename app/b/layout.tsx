import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '권리분석',
  description:
    '등기·매각물건명세서 등으로 권리분석을 한 번 더 대조합니다.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
