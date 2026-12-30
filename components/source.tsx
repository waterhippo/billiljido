import Link from 'next/link';
import { weekText } from '@/lib/data';
import { categoryUrl } from '@/lib/links';
export const Source = ({ week, stale, category }: { week: string; stale: boolean; category: string }) => (
  <p className="source">{stale && <b>새 자료를 받지 못해 지난번에 저장한 자료를 보여&nbsp;드려요.</b>}출처: <a href={categoryUrl(category)} target="_blank" rel="noreferrer">GenRank.com</a> {weekText(week)}, 공공데이터포털, 공유누리 <Link href="/about">출처와 기준</Link></p>
);
