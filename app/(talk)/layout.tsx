import Link from 'next/link';
import { Feed } from '@/components/feed';
import { weekText } from '@/lib/data';
import { factsOf, nextWeek } from '@/lib/facts';
import { feedOf } from '@/lib/feed';
import { getWeek } from '@/lib/genrank';

export const revalidate = 21600;

/** 질문 목록과 상세. PC에서는 나란히, 휴대폰에서는 한 번에 하나만 보인다. 상세를 오가도 목록은 그대로 남는다 */
export default async function Talk({ children }: { children: React.ReactNode }) {
  const w = await getWeek(), { posts, kits, cats } = feedOf(w);
  return (
    <div className="talk">
      <Feed posts={posts} kits={kits} cats={cats} facts={factsOf(w)} week={w.week} next={nextWeek(w.week)}>
        <p className="source">{w.stale && <b>새 자료를 받지 못해 지난번에 저장한 자료를 보여&nbsp;드려요.</b>}출처: <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a> {weekText(w.week)}, 공공데이터포털, 공유누리 <Link href="/about">출처와 기준</Link></p>
      </Feed>
      <div className="pane">{children}</div>
    </div>
  );
}
