import Link from 'next/link';
import { weekText } from '@/lib/data';
import { categoryUrl } from '@/lib/links';
export const Source = ({ week, stale, category }: { week: string; stale: boolean; category: string }) => (
  <p className="source">출처: <a href={categoryUrl(category)} target="_blank" rel="noreferrer">GenRank.com</a> {weekText(week)}{stale && ' (저장된 자료)'}, 공공데이터포털 <Link href="/about">자세히</Link></p>
);
