import type { MetadataRoute } from 'next';
import { ITEMS, SITE, regionsFor } from '@/lib/data';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/about', ...ITEMS.flatMap((i) => [`/${i.key}`, ...regionsFor(i.key).map((r) => `/${i.key}/${r.key}`)])].map((p) => ({ url: SITE + p, changeFrequency: 'weekly' as const }));
}
