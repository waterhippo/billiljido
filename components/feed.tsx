'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Lead } from '@/lib/genrank';
import { GenRankMark } from './chat-room';
import { Speech } from './speech';
import { Versus } from './versus';

export type Post = {
  id: string; href: string; cats: string[]; title: string; tags: string[]; lead: Lead; weekText: string; where: string;
  versus: { buy: string | null; buyNote: string; rent: string | null; rentNote: string; bar: { buy: number; low: number; high: number } | null };
};
type Sort = 'best' | 'save' | 'cheap' | 'new';
const SORTS: [Sort, string][] = [['best', '많이 말한 순'], ['save', '많이 아끼는 순'], ['cheap', '빌리는 값 싼 순'], ['new', '최근 측정순']];
const strength = (p: Post) => p.lead.said / p.lead.answers;
const ORDER: Record<Sort, (a: Post, b: Post) => number> = {
  best: (a, b) => strength(b) - strength(a) || b.lead.answers - a.lead.answers,
  // 모르는 값은 뒤로 보낸다
  save: (a, b) => (b.versus.bar ? b.versus.bar.buy - b.versus.bar.high : -Infinity) - (a.versus.bar ? a.versus.bar.buy - a.versus.bar.high : -Infinity),
  cheap: (a, b) => (a.versus.bar?.high ?? Infinity) - (b.versus.bar?.high ?? Infinity),
  new: (a, b) => b.lead.week.localeCompare(a.lead.week) || strength(b) - strength(a),
};

/** 글 하나. 썸네일은 GenRank의 질문과 AI 답이고, 글 어디를 눌러도 상세로 간다 */
function Card({ post: { href, title, tags, lead, weekText, where, versus }, cat }: { post: Post; cat: string }) {
  return (
    <article className="post">
      <Link href={href} aria-label={`${lead.text} ${title} 자세히 보기`}>
        <span className="thumb">
          <span className="badges"><span className="badge src"><GenRankMark />GenRank.com</span><span className="badge">{cat}</span></span>
          <span className="thumb-chat">
            <span className="ask">{lead.text}</span>
            {lead.quotes.slice(0, 1).map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}
          </span>
          <strong>{title}</strong>
        </span>
        <span className="post-info">
          <span className="tags">{tags.map((t) => <span key={t}># {t}</span>)}</span>
          <span className="brief">
            <span className="meter"><span className="dots" aria-hidden>{Array.from({ length: lead.answers }, (_, i) => <i key={i} data-on={i < lead.said || undefined} />)}</span><span><b>AI 답 {lead.answers}개 중 {lead.said}개</b>가 {lead.say}</span></span>
            <Versus {...versus} />
            <span className="muted">{where}</span>
          </span>
          <span className="post-foot"><span>출처: GenRank.com {weekText}</span><b>자세히 보기</b></span>
        </span>
      </Link>
    </article>
  );
}

/**
 * 뉴스 피드. 가져온 질문을 모두 보여 준다.
 * 처음에는 상황별로 묶어 근거가 센 상황부터 보여 주고, 상황을 고르거나 순서를 바꿔 볼 수 있다.
 */
export function Feed({ posts, cats }: { posts: Post[]; cats: { key: string; name: string }[] }) {
  const [cat, setCat] = useState('all'), [sort, setSort] = useState<Sort>('best');
  // 상세에 다녀와도 보던 조건이 남게 이 탭에만 적어 둔다
  useEffect(() => { try { const v = JSON.parse(sessionStorage.getItem('feed') ?? 'null'); if (v && (v.cat === 'all' || cats.some((c) => c.key === v.cat)) && v.sort in ORDER) { setCat(v.cat); setSort(v.sort); } } catch { /* 저장이 막힌 브라우저 */ } }, [cats]);
  function pick(c: string, s: Sort) { setCat(c); setSort(s); try { sessionStorage.setItem('feed', JSON.stringify({ cat: c, sort: s })); } catch { /* 위와 같다 */ } }
  const name = (key: string) => cats.find((c) => c.key === key)!.name;
  const shown = posts.filter((p) => cat === 'all' || p.cats.includes(cat)).sort(ORDER[sort]);
  const grouped = cat === 'all' && sort === 'best';
  return (
    <>
      <div className="feed-tools">
        <div className="cats" role="group" aria-label="상황">
          <button type="button" className="ds-key" aria-pressed={cat === 'all'} onClick={() => pick('all', sort)}>전체 {posts.length}</button>
          {cats.map((c) => <button key={c.key} type="button" className="ds-key" aria-pressed={cat === c.key} onClick={() => pick(c.key, sort)}>{c.name} {posts.filter((p) => p.cats.includes(c.key)).length}</button>)}
        </div>
        <span className="Input_selectWrap"><select className="Input_select ds-key" aria-label="순서" value={sort} onChange={(e) => pick(cat, e.target.value as Sort)}>{SORTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          <svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></span>
      </div>
      {grouped ? cats.map((c) => { const list = shown.filter((p) => p.cats[0] === c.key); return list.length > 0 && (
        <section key={c.key} className="feed-group" aria-labelledby={`cat-${c.key}`}><h2 id={`cat-${c.key}`}>{c.name}<small>질문 {list.length}개</small></h2>{list.map((p) => <Card key={p.id} post={p} cat={c.name} />)}</section>
      ); }) : <section className="feed-group" aria-label={cat === 'all' ? '전체' : name(cat)}>{shown.map((p) => <Card key={p.id} post={p} cat={name(cat === 'all' ? p.cats[0] : cat)} />)}</section>}
    </>
  );
}
