import type { MetadataRoute } from 'next';
import { getSiteUrl, PUBLIC_PAGES } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl().replace(/\/$/, '');
  const lastModified = new Date();

  return PUBLIC_PAGES.map((page) => ({
    url: `${base}${page.path === '/' ? '' : page.path}`,
    lastModified,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
