import { getSiteUrl, PUBLIC_PAGES } from '@/lib/site';

export const runtime = 'nodejs';

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function GET() {
  const base = getSiteUrl().replace(/\/$/, '');
  const now = new Date().toUTCString();

  const items = PUBLIC_PAGES.map((page) => {
    const link = `${base}${page.path === '/' ? '' : page.path}`;
    return `    <item>
      <title>${escapeXml(page.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(page.description)}</description>
      <pubDate>${now}</pubDate>
    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>경매지기</title>
    <link>${escapeXml(base)}</link>
    <description>입찰 전, 한 번 더 확인하세요. 시드머니·권리분석·임장·입찰가 역산까지 경매 한 건의 전 과정을 잇는 도구.</description>
    <language>ko</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${escapeXml(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
