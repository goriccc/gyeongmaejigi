import type { Metadata } from 'next';
import { IBM_Plex_Mono } from 'next/font/google';
import localFont from 'next/font/local';
import Script from 'next/script';
import { AppShell } from '@/components/layout/AppShell';
import { getSiteUrl } from '@/lib/site';
import './globals.css';

const pretendard = localFont({
  src: [
    {
      path: '../fonts/pretendard/Pretendard-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../fonts/pretendard/Pretendard-Medium.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../fonts/pretendard/Pretendard-SemiBold.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../fonts/pretendard/Pretendard-Bold.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-sans',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

/** 커스텀 도메인 DNS 미연결 시 vercel.app 사용 (og:image 절대 URL) */
const siteUrl = getSiteUrl();
const ogImageUrl = `${siteUrl}/og.png`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '경매지기 — 입찰 전 셀프 점검, 놓친 건 없나요?',
    template: '%s · 경매지기',
  },
  description:
    '입찰가는 맞는지, 대출은 나오는지. 입찰 조건 설정부터 임장 전후 입찰가, 대출상품 비교까지 단계별로 한 번 더 확인하세요.',
  icons: {
    icon: [{ url: '/f.png', type: 'image/png', sizes: '110x110' }],
    apple: [{ url: '/f.png', type: 'image/png', sizes: '110x110' }],
    shortcut: '/f.png',
  },
  openGraph: {
    title: '경매지기 — 입찰 전 셀프 점검, 놓친 건 없나요?',
    description:
      '입찰가는 맞는지, 대출은 나오는지. 입찰 조건 설정부터 임장 전후 입찰가, 대출상품 비교까지 단계별로 한 번 더 확인하세요.',
    url: siteUrl,
    siteName: '경매지기',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: ogImageUrl,
        secureUrl: ogImageUrl,
        width: 1199,
        height: 630,
        alt: '경매지기 — 입찰 전 셀프 점검, 놓친 건 없나요?',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '경매지기 — 입찰 전 셀프 점검, 놓친 건 없나요?',
    description:
      '입찰가는 맞는지, 대출은 나오는지. 입찰 조건 설정부터 임장 전후 입찰가, 대출상품 비교까지 단계별로 한 번 더 확인하세요.',
    images: [ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    other: {
      'naver-site-verification': '50b731f58f5c7b5758372c1c61003940fdd7eac7',
    },
  },
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': `${siteUrl}/rss.xml`,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <Script
          id="adsense"
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3698932552006269"
          crossOrigin="anonymous"
          strategy="beforeInteractive"
        />
      </head>
      <body
        className={`${pretendard.variable} ${plexMono.variable}`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
