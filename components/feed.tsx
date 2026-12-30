'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { REGIONS, findPlace, findRegion, fullName, weekText } from '@/lib/data';
import type { Kit, Post } from '@/lib/feed';
import { questionUrl } from '@/lib/links';
import { costOf, topPlace } from '@/lib/plan';
import { cheapOf } from '@/lib/receipt.mjs';
import { saidText } from '@/lib/said';
import { won } from '@/lib/verdict.mjs';
import { locate, locateIfAllowed, setRegion, useRegion } from '@/lib/where';
import { ItemIcon } from './item-icon';
import { holdBars } from './scroll-bars';
import { RegionOptions, Select } from './select';
import { dragScroll, swipe } from './swipe';

type Sort = 'best' | 'save' | 'cheap' | 'new';
const ALL = 'all', NEAR = 'near';
const SORTS: [Sort, string][] = [['best', '추천순'], ['save', '많이 아끼는 순'], ['cheap', '빌리는 값 싼 순'], ['new', '최근 측정순']];

/** 고른 지역(없으면 예로 든 지역)에서 준비물을 가장 많이 빌릴 수 있는 한 곳과 그 값 */
function resultOf(kit: Kit, region: string | null) {
  const key = region ?? kit.start, place = kit.tops[key] ? findPlace(kit.tops[key])! : topPlace(key, kit.keys);
  if (!place) return null;
  const keys = kit.keys.filter((k) => place.items[k]);
  return { place, region: findRegion(key)!, cost: costOf(keys, kit.prices, () => place) };
}
type Row = { post: Post; result: ReturnType<typeof resultOf> };
const saving = (r: Row) => r.result?.cost.range?.[0] ?? -Infinity;
const ORDER: Record<Sort, ((a: Row, b: Row) => number) | null> = {
  best: null,
  save: (a, b) => (saving(a) === saving(b) ? 0 : saving(b) - saving(a)),
  cheap: (a, b) => { const [x, y] = [a, b].map((r) => (r.result ? cheapOf(r.result.cost) : Infinity)); return x === y ? 0 : x - y; },
  new: (a, b) => b.post.lead.week.localeCompare(a.post.lead.week),
};

/** 한 줄: 질문 → AI가 뭐라고 했나 → 어디서 얼마에 빌리나. 출처는 따로 눌린다 */
function Question({ row: { post, result }, icon, on, sort, example }: { row: Row; icon: string; on: boolean; sort: Sort; example: boolean }) {
  const { lead } = post, cost = result?.cost, save = sort === 'save' && cost?.range && cost.range[0] > 0 ? cost : null;
  return (
    <li className="q" data-on={on || undefined}>
      <Link href={post.href} aria-current={on ? 'true' : undefined}>
        <span className="q-icon"><ItemIcon item={icon} /></span>
        <b>{lead.text}</b>
        <span>{saidText(lead)}</span>
        <span className="q-rent">{!result || !cost ? '고른 지역에는 아직 없어요' : <>
          {save ? <>{save.keys.length > 1 && `${save.keys.length}개 `}빌리면 적어도 <strong>{won(save.range![0])}</strong> 덜 들어요</>
            : cost.all ? <>{cost.total > 1 && `${cost.partial ? `${cost.total}개 중 ${cost.fees.known.length}` : cost.total}개 `}빌리면 <strong>{cost.all}</strong></> : <>{cost.total > 1 && `${cost.total}개 `}빌릴 수 있어요</>}
          <em>{example ? `${fullName(result.region)} 예` : result.place.name}</em></>}</span>
      </Link>
      <a className="q-src" href={questionUrl(lead.slug)} target="_blank" rel="noreferrer">출처: GenRank.com {weekText(lead.week)}</a>
    </li>
  );
}

/**
 * 질문 목록. 상황과 지역, 순서만 고른다. 지역은 상세와 함께 쓴다.
 * PC에서는 왼쪽에 늘 남아 있고, 휴대폰에서는 상세에 다녀와도 보던 자리로 돌아온다.
 */
export function Feed({ posts, kits, cats, found, children }: { posts: Post[]; kits: Record<string, Kit>; cats: { key: string; name: string }[]; found: { href: string; text: string } | null; children: ReactNode }) {
  const path = usePathname(), router = useRouter(), region = useRegion();
  const [cat, setCat] = useState(ALL), [sort, setSort] = useState<Sort>('best'), [note, setNote] = useState(''), [rest, setRest] = useState(false);
  const [drag] = useState(dragScroll), [dir, setDir] = useState(0);
  const box = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null), spot = useRef(0), last = useRef('');
  const home = path === '/', now = home ? posts[0].href : path.replace(/\/make$/, '');
  const isNow = (p: Post) => p.href === now || p.also === now || `/q/${p.lead.slug}` === now;
  const inCat = (p: Post, c: string) => c === ALL || p.cats.includes(c);

  // 보던 조건을 이 탭에만 적어 둔다. 바로 연 질문이 조건에 없으면 전체를 보여 준다
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem('feed') ?? 'null'), p = posts.find(isNow);
      if (!v || !(v.sort in ORDER)) return;
      setSort(v.sort);
      if (cats.some((c) => c.key === v.cat) && (home || !p || inCat(p, v.cat))) setCat(v.cat);
    } catch { /* 저장이 막힌 브라우저 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { try { sessionStorage.setItem('feed', JSON.stringify({ cat, sort })); } catch { /* 위와 같다 */ } }, [cat, sort]);
  // 휴대폰: 목록을 떠난 자리와 눌렀던 질문으로 돌아온다. PC: 질문이 바뀌면 상세만 맨 위로 간다
  useLayoutEffect(() => {
    if (home) { if (last.current && !wide()) { holdBars(); scrollTo(0, spot.current); box.current?.querySelector<HTMLElement>(`[href="${last.current}"]`)?.focus({ preventScroll: true }); } }
    else last.current = path;
    document.querySelector('.pane')?.scrollTo(0, 0);
  }, [home, path]);

  // 위치를 이미 허락해 둔 브라우저에서는 처음부터 내 주변으로 연다
  useEffect(() => {
    locateIfAllowed([...REGIONS], Object.values(kits).flatMap((k) => k.keys), (k) => { setRegion(k); follow(ALL, k); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 누르는 순간의 자리. 상세가 열리면 화면이 맨 위로 가서 그때는 알 수 없다 */
  const leave = () => { spot.current = scrollY; };
  const rowsOf = (c: string, r: string | null) => posts.filter((p) => inCat(p, c)).map((post): Row => ({ post, result: resultOf(kits[post.topic], r) }));
  const rows = rowsOf(cat, region), order = ORDER[sort], sorted = order ? [...rows].sort(order) : rows;
  const shown = sorted.filter((r) => r.result), none = sorted.filter((r) => !r.result);
  /** 고른 조건에 지금 질문이 없으면 PC의 상세를 남은 첫 질문으로 바꾼다 */
  function follow(c: string, r: string | null) {
    const list = rowsOf(c, r).filter((x) => x.result);
    if (wide() && list.length && !list.some((x) => isNow(x.post))) router.replace(list[0].post.href, { scroll: false });
  }
  // PC에서 다른 길(뒤로 가기, 로고)로 온 질문이 지금 조건에 없을 때 목록과 상세를 맞춘다
  useEffect(() => {
    const p = posts.find(isNow);
    if (!p || !wide()) return;
    if (home) follow(cat, region); else if (!inCat(p, cat)) setCat(ALL);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, home && region]);
  function pickCat(c: string) {
    setCat(c); setRest(false); follow(c, region); holdBars();
    const top = box.current!.querySelector<HTMLElement>('.feed-lead')!.offsetHeight;
    if (wide()) box.current!.scrollTo(0, 0); else if (scrollY > top) scrollTo(0, top);
  }
  /** 목록을 옆으로 밀면 이웃 상황으로 */
  const all = [{ key: ALL, name: '전체' }, ...cats];
  const turn = swipe((step) => { const next = all[all.findIndex((c) => c.key === cat) + step]; if (next) { setDir(step); pickCat(next.key); } });
  // 고른 상황이 가려져 있으면 탭 줄만 옆으로 옮긴다
  useEffect(() => { const t = tabs.current, b = t?.querySelector<HTMLElement>('[aria-pressed=true]'); if (t && b) t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [cat]);
  function pickRegion(v: string) {
    setNote(''); setRest(false);
    if (v === NEAR) return void locate([...REGIONS], cat === ALL ? Object.values(kits).flatMap((k) => k.keys) : rows.flatMap((x) => kits[x.post.topic].keys), setNote, (k) => { setRegion(k); follow(cat, k); });
    setRegion(v || null); follow(cat, v || null);
  }
  const Title = home ? 'h1' : 'p';
  const list = (x: Row[]) => x.map((r) => <Question key={r.post.href} row={r} icon={kits[r.post.topic].keys[0]} on={isNow(r.post)} sort={sort} example={!region} />);
  return (
    <div className="feed" ref={box}>
      <div className="feed-lead ex-title">
        <Title className="feed-title">AI가 추천한 물건, 동네에서 빌릴지도</Title>
        <p>첫 캠핑이나 집들이를 앞두고 AI가 추천한 물건을 사려던 참이라면, 먼저 동네에서 빌릴 곳과 값을&nbsp;보세요.</p>
        {found && <p className="feed-found" onClickCapture={leave}><Link href={found.href}>{found.text}</Link></p>}
      </div>
      {/* 지역은 목록과 상세 전체에 걸리니 맨 위에, 순서는 목록에만 걸리니 목록 바로 위에 둔다 */}
      <div className="where">
        <Select label="지역" value={region ?? ''} onPick={pickRegion}><option value="">어디에 사세요?</option><RegionOptions /></Select>
        <button type="button" className="toggle ds-key" onClick={() => pickRegion(NEAR)}>내 주변</button>
      </div>
      <p className="muted feed-note" role="status">{note}</p>
      <div className="status ds-tabs" ref={tabs} role="group" aria-label="상황" {...drag}>
        {all.map((c) => <button key={c.key} type="button" aria-pressed={c.key === cat} onClick={() => { setDir(0); pickCat(c.key); }}>{c.name}</button>)}
      </div>
      <div className="qs-head"><p>질문 <b>{shown.length}</b>개</p>
        <label><select aria-label="순서" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
      <ul className="qs" key={cat} data-dir={dir || undefined} onClickCapture={leave} {...turn}>{list(shown)}</ul>
      {none.length > 0 && <div className="feed-none">
        <p>{shown.length ? `${fullName(findRegion(region!)!)}에서 빌릴 곳을 못 찾은 질문이 ${none.length}개 있어요.` : `${fullName(findRegion(region!)!)}에는 이 상황의 물건을 빌려주는 곳이 아직 없어요.`}</p>
        {!rest && <button type="button" className="toggle ds-key" onClick={() => setRest(true)}>다른 지역에서 보기</button>}
      </div>}
      {rest && <ul className="qs" onClickCapture={leave}>{list(none)}</ul>}
      {children}
    </div>
  );
}
/** 목록과 상세를 나란히 보여 주는 너비인지 */
const wide = () => matchMedia('(min-width:1024px)').matches;
