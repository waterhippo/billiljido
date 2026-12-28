'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Lead } from '@/lib/genrank';
import { questionUrl } from '@/lib/links';
import { GenRankMark } from './chat-room';
import { holdBars } from './scroll-bars';
import { FilterButton, useSheet } from './sheet';
import { Speech } from './speech';

export type Post = {
  id: string; href: string; cats: string[]; title: string; lead: Lead; weekText: string;
  versus: { buy: string | null; rent: string | null; bar: { buy: number; low: number; high: number } | null };
};
type Sort = 'best' | 'save' | 'cheap' | 'new';
const ALL = 'all';
const SORTS: [Sort, string, string][] = [['best', '많이 말한 순', 'AI 답이 모인 순서'], ['save', '많이 아끼는 순', '사는 값과 차이가 큰 순서'], ['cheap', '빌리는 값 싼 순', '무료인 곳부터'], ['new', '최근 측정순', '새로 물은 답부터']];
const strength = (p: Post) => p.lead.said / p.lead.answers;
const ORDER: Record<Sort, (a: Post, b: Post) => number> = {
  best: (a, b) => strength(b) - strength(a) || b.lead.answers - a.lead.answers,
  // 모르는 값은 뒤로 보낸다
  save: (a, b) => (b.versus.bar ? b.versus.bar.buy - b.versus.bar.high : -Infinity) - (a.versus.bar ? a.versus.bar.buy - a.versus.bar.high : -Infinity),
  cheap: (a, b) => (a.versus.bar?.high ?? Infinity) - (b.versus.bar?.high ?? Infinity),
  new: (a, b) => b.lead.week.localeCompare(a.lead.week) || strength(b) - strength(a),
};

/**
 * 글 하나. 개요만 보여 준다: 궁금한 순서대로 AI가 뭐라고 했나(썸네일) → 몇 개가 그렇게 말했나 → 사면·빌리면 한 줄.
 * 글 어디를 눌러도 상세로 가고, GenRank.com 배지만 그 질문의 원문으로 간다.
 */
function Card({ post: { href, title, lead, weekText, versus }, cat }: { post: Post; cat: string }) {
  return (
    <article className="post">
      <Link className="cover" href={href} aria-label={`${lead.text} ${title} 자세히 보기`} />
      <div className="thumb">
        <p className="badges"><a className="badge src" href={questionUrl(lead.slug)} target="_blank" rel="noreferrer" aria-label="GenRank.com에서 이 질문 보기"><GenRankMark />GenRank.com</a><span className="badge">{cat}</span></p>
        <div className="thumb-chat">
          <p className="ask">{lead.text}</p>
          {lead.quotes.slice(0, 1).map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}
        </div>
        <h3>{title}</h3>
      </div>
      <div className="post-info">
        <p className="meter"><span className="dots" aria-hidden>{Array.from({ length: lead.answers }, (_, i) => <i key={i} data-on={i < lead.said || undefined} />)}</span><span><b>AI 답 {lead.answers}개 중 {lead.said}개</b>가 {lead.say}</span></p>
        <p className="gist"><span>사면 <b>{versus.buy ?? '가격 모름'}</b></span><i aria-hidden /><span className="on">빌리면 <b>{versus.rent ?? '전화로 확인'}</b></span></p>
        <p className="post-foot">출처: GenRank.com {weekText}</p>
      </div>
    </article>
  );
}

/**
 * 뉴스 피드. 가져온 질문을 모두 보여 준다.
 * 처음에는 상황별로 묶어 근거가 센 상황부터 보여 준다. 오른쪽 아래 필터로 상황과 순서를 바꾸고, 지금 조건은 위 막대 아래에 적는다.
 * 읽어 내려가면 위 막대와 필터가 물러나고, 올리면 다시 나온다(ScrollBars).
 */
export function Feed({ posts, cats }: { posts: Post[]; cats: { key: string; name: string }[] }) {
  const [cat, setCat] = useState(ALL), [sort, setSort] = useState<Sort>('best');
  const [open, setOpen] = useState(false), [kind, setKind] = useState<'cat' | 'sort'>('cat');
  const changed = useRef(false), button = useSheet(open, () => toggle(false));
  // 상세에 다녀와도 보던 조건이 남게 이 탭에만 적어 둔다
  useEffect(() => { try { const v = JSON.parse(sessionStorage.getItem('feed') ?? 'null'); if (v && (v.cat === ALL || cats.some((c) => c.key === v.cat)) && v.sort in ORDER) { setCat(v.cat); setSort(v.sort); } } catch { /* 저장이 막힌 브라우저 */ } }, [cats]);
  function pick(c: string, s: Sort) { changed.current = true; setCat(c); setSort(s); try { sessionStorage.setItem('feed', JSON.stringify({ cat: c, sort: s })); } catch { /* 위와 같다 */ } }
  /** 조건을 바꾸고 닫으면 첫 글부터 보여 준다 */
  function toggle(next: boolean) {
    setOpen(next); holdBars();
    if (!next && changed.current) requestAnimationFrame(() => { const lead = document.querySelector<HTMLElement>('.feed-lead')!; scrollTo({ top: Math.min(scrollY, lead.offsetTop + lead.offsetHeight - 40) }); });
    changed.current = false;
  }
  const count = (key: string) => posts.filter((p) => key === ALL || p.cats.includes(key)).length;
  const name = (key: string) => cats.find((c) => c.key === key)?.name ?? '전체';
  const shown = posts.filter((p) => cat === ALL || p.cats.includes(cat)).sort(ORDER[sort]), order = SORTS.find(([k]) => k === sort)![1];
  const cells = kind === 'cat'
    ? [ALL, ...cats.map((c) => c.key)].map((k) => ({ key: k, name: name(k), sub: `질문 ${count(k)}개`, on: k === cat, pick: () => pick(k, sort) }))
    : SORTS.map(([k, n, sub]) => ({ key: k, name: n, sub, on: k === sort, pick: () => pick(cat, k) }));
  return (
    <>
      <dl className="status">
        <div><dt>상황</dt><dd key={cat}>{name(cat)} {shown.length}개</dd></div>
        <div><dt>순서</dt><dd key={sort}>{order}</dd></div>
      </dl>
      {cat === ALL && sort === 'best'
        ? cats.map((c) => { const list = shown.filter((p) => p.cats[0] === c.key); return list.length > 0 && <section key={c.key} className="feed-group" aria-labelledby={`cat-${c.key}`}><h2 id={`cat-${c.key}`}>{c.name}</h2>{list.map((p) => <Card key={p.id} post={p} cat={c.name} />)}</section>; })
        : <section className="feed-group" aria-label={name(cat)}>{shown.map((p) => <Card key={p.id} post={p} cat={name(cat === ALL ? p.cats[0] : cat)} />)}</section>}
      {open && <div className="scrim" onClick={() => toggle(false)} aria-hidden />}
      <div className="dock feed-dock">
        {open && (
          <div className="sheet ds-glass" id="dock-sheet" role="group" aria-label="필터">
            <div className="sheet-kind ds-segment" data-dir={kind === 'cat' ? 'back' : undefined}>
              <button type="button" aria-pressed={kind === 'cat'} onClick={() => setKind('cat')}>상황</button>
              <button type="button" aria-pressed={kind === 'sort'} onClick={() => setKind('sort')}>순서</button>
            </div>
            <div className="sheet-list"><div>{cells.map((c) => <button key={c.key} type="button" className="ds-key" aria-pressed={c.on} onClick={c.pick}><b>{c.name}</b><small>{c.sub}</small></button>)}</div></div>
            <div className="sheet-foot"><button type="button" className="Button_btn Button_md Button_primary" onClick={() => toggle(false)}>{shown.length}개 보기</button></div>
          </div>
        )}
        <div className="bar"><FilterButton ref={button} open={open} now={`${name(cat)}, ${order}`} onClick={() => toggle(!open)} /></div>
      </div>
    </>
  );
}
