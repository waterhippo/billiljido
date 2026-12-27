import Link from 'next/link';
import { weekText } from '@/lib/data';
export const Source = ({ week, stale }: { week: string; stale: boolean }) => (
  <p className="source">출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> {weekText(week)}{stale && ' 저장본'}, <Link href="/about">공공데이터포털</Link></p>
);
