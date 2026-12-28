import type { Metadata } from 'next';
import Link from 'next/link';
import { GenRankMark } from '@/components/chat-room';
import { Feed, type Post } from '@/components/feed';
import { Matching } from '@/components/matching';
import { ITEMS, findRegion, fullName, weekText } from '@/lib/data';
import { getWeek, type Lead, type Week } from '@/lib/genrank';
import { findingOf, itemTopic, planItem, situationsOf, startOf, topicOf, versusOf, type Topic } from '@/lib/plan';

export const revalidate = 21600;
export const metadata: Metadata = { alternates: { canonical: '/' } };

/** 글 하나: GenRank의 질문과 답에, 가장 많이 빌릴 수 있는 한 곳의 사면·빌리면을 붙인다 */
function postOf(topic: Topic, lead: Lead, w: Week, href: string, cats: string[]): Post | null {
  const items = topic.items.map((k) => planItem(k, w)), at = startOf(topic, items);
  if (!at) return null;
  return { id: `${topic.key}:${lead.slug}`, href, cats, title: topic.hook, lead, weekText: weekText(lead.week), versus: versusOf(items, at.keys, at.fees, at.place.name) };
}

export default async function Home() {
  const w = await getWeek(), found = findingOf(w);
  // 상황은 근거가 센 순서. 이 순서가 피드의 첫 순서다
  const strength = (l: Lead) => l.said / l.answers;
  const situations = situationsOf(w).sort((a, b) => strength(w.leads[b.key]) - strength(w.leads[a.key]) || w.leads[b.key].answers - w.leads[a.key].answers);
  const used = new Set(situations.map((s) => w.leads[s.key].slug));
  const posts = [
    ...situations.map((s) => postOf(topicOf(s), w.leads[s.key], w, `/plan/${s.key}`, [s.key])),
    // 물건은 질문마다 글 하나. 그 물건이 든 상황에 모두 나오고, 전체에서는 맨 앞 상황에 한 번 나온다
    ...ITEMS.flatMap((i) => {
      const t = itemTopic(i.key, w), cats = situations.filter((s) => s.items.some((k) => k === i.key)).map((s) => s.key);
      // 상황 글에 이미 쓴 질문은 두 번 싣지 않는다
      return t && cats.length ? t.leads.filter((l) => !used.has(l.slug)).map((l) => postOf(t.topic, l, w, l === t.lead ? `/item/${i.key}` : `/q/${l.slug}`, cats)) : [];
    }),
  ].filter((p): p is Post => !!p);
  const where = found && fullName(findRegion(found.place.regions[0])!);
  return (
    <div className="feed">
      <div className="feed-lead">
        <h1>AI가 추천한 물건, 장바구니에 담기&nbsp;전에</h1>
        <p><a href="https://www.genrank.com" target="_blank" rel="noreferrer"><GenRankMark />GenRank.com</a>이 AI에게 물은 질문 {posts.length}개예요. 캠핑, 집들이, 여행을 앞두고 살까 말까 할 때, 동네 공공기관에서 빌리면 얼마인지 지도와 함께 견줘&nbsp;드려요.</p>
        <p className="fresh">{weekText(w.week)}. 새 주의 답이 나오면 글이 바뀌어요.</p>
        {w.stale && <p className="source"><b>새 자료를 받지 못해 지난번에 저장한 자료를 보여&nbsp;드려요.</b></p>}
      </div>
      <Feed posts={posts} cats={situations.map((s) => ({ key: s.key, name: s.name }))} />
      {found && <section className="post home-found"><h2>AI 답에 나온 {found.item.name} {found.rows.length}가지를 {where}의 한 곳에서 찾았어요</h2>
        <Matching rows={found.rows} place={found.place.name} />
        <p className="muted">AI 답 {found.week.answers}개와 공공 보유 목록을 맞대어 봤어요. {!found.place.items[found.item.key].fee && '요금은 자료에 없어 전화로 확인해야\u00a0해요.'}</p>
      </section>}
      <p className="source">출처: <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a> {weekText(w.week)}, 공공데이터포털 <Link href="/about">자세히</Link></p>
    </div>
  );
}
