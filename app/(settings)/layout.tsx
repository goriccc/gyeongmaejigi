import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '내 입찰 조건 설정',
  description:
    '시드머니·주택수·연소득으로 LTV·DSR·방공제를 반영한 실투자 가능 낙찰가를 역산합니다.',
  alternates: {
    canonical: '/',
  },
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
