import type { MetadataRoute } from 'next';
import { ITEMS, SITE, regionsFor } from '@/lib/data';
import { SITUATIONS } from '@/lib/situations.mjs';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/map', '/about', ...SITUATIONS.map((s) => `/plan/${s.key}`), ...ITEMS.map((i) => `/item/${i.key}`), ...ITEMS.flatMap((i) => [`/${i.key}`, ...regionsFor(i.key).map((r) => `/${i.key}/${r.key}`)])].map((p) => ({ url: SITE + p, changeFrequency: 'weekly' as const }));
}
