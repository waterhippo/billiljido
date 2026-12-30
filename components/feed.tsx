'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { REGIONS, dateText, findPlace, findRegion, fullName, mapUrl, weekText } from '@/lib/data';
import type { Fact } from '@/lib/facts';
import type { Kit, Post } from '@/lib/feed';
import { questionUrl } from '@/lib/links';
import { costOf, topPlace } from '@/lib/plan';
import { cheapOf } from '@/lib/receipt.mjs';
import { saidText } from '@/lib/said';
import { won } from '@/lib/verdict.mjs';
import { locate, locateIfAllowed, setFocus, setRegion, setRegions, useRegions } from '@/lib/where';
import { ItemIcon } from './item-icon';
import { Menu } from './menu';
import { holdBars } from './scroll-bars';
import { useSheet } from './sheet';
import { dragScroll, swipe } from './swipe';

type Sort = 'best' | 'save' | 'cheap' | 'new';
const ALL = 'all';
const SIDOS = [...new Set(REGIONS.map((r) => r.sido))];
const SORTS: [Sort, string][] = [['best', '추천순'], ['save', '많이 아끼는 순'], ['cheap', '빌리는 값 싼 순'], ['new', '최근 측정순']];

/** 한 지역에서 준비물을 가장 많이 빌릴 수 있는 한 곳과 그 값 */
function inRegion(kit: Kit, key: string) {
  const place = kit.tops[key] ? findPlace(kit.tops[key])! : topPlace(key, kit.keys);
  if (!place) return null;
  const keys = kit.keys.filter((k) => place.items[k]);
  return { place, region: findRegion(key)!, count: keys.length, cost: costOf(keys, kit.prices, () => place) };
}
const memo = new Map<string, ReturnType<typeof inRegion>>();
/** 고른 지역들(없으면 예로 든 지역) 가운데 준비물을 가장 많이 빌릴 수 있는 곳. 같으면 더 많이 아끼는 곳, 그래도 같으면 먼저 고른 지역 */
function resultOf(kit: Kit, topic: string, regions: readonly string[]) {
  let best: ReturnType<typeof inRegion> = null;
  for (const key of regions.length ? regions : [kit.start]) {
    const id = `${topic}|${key}`;
    if (!memo.has(id)) memo.set(id, inRegion(kit, key));
    const x = memo.get(id)!, gain = (v: NonNullable<typeof x>) => v.cost.range?.[0] ?? -Infinity;
    if (x && (!best || x.count > best.count || (x.count === best.count && gain(x) > gain(best)))) best = x;
  }
  return best;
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
function Question({ row: { post, result }, icon, on, sort, example, many, changed }: { row: Row; icon: string; on: boolean; sort: Sort; example: boolean; many: boolean; changed: boolean }) {
  const { lead } = post, cost = result?.cost, place = cost ? result!.place : null, map = place && mapUrl(place), save = sort === 'save' && cost?.range && cost.range[0] > 0 ? cost : null;
  return (
    <li className="q" data-on={on || undefined}>
      <Link href={post.href} aria-current={on ? 'true' : undefined} onClick={() => { if (result) setFocus(result.region.key); }}>
        <span className="q-icon"><ItemIcon item={icon} /></span>
        <b>{lead.text}{changed && <small className="q-new">지난번과 달라졌어요</small>}</b>
        <span>{saidText(lead)}</span>
        <span className="q-rent">{!result || !cost ? '고른 지역에는 아직 없어요' : <>
          {save ? <>{save.keys.length > 1 && `${save.keys.length}개 `}빌리면 적어도 <strong>{won(save.range![0])}</strong> 덜 들어요</>
            : cost.all ? <>{cost.total > 1 && `${cost.partial ? `${cost.total}개 중 ${cost.fees.known.length}` : cost.total}개 `}빌리면 <strong>{cost.all}</strong></> : <>{cost.total > 1 && `${cost.total}개 `}빌릴 수 있어요</>}
          <em>{example ? `${fullName(result.region)} 예` : many ? `${result.region.name} ${result.place.name}` : result.place.name}</em></>}</span>
      </Link>
      {/* 결과에서 바로 할 일: 그곳에 전화하거나 가는 길을 본다 */}
      {place && (place.phone || map) && <p className="q-go">
        {place.phone && <a href={`tel:${place.phone}`} aria-label={`${place.name}에 전화하기, ${place.phone}`}>전화</a>}
        {map && <a href={map} target="_blank" rel="noreferrer" aria-label={`${place.name} 가는 길을 네이버 지도에서 보기`}>길 찾기</a>}
      </p>}
      <a className="q-src" href={questionUrl(lead.slug)} target="_blank" rel="noreferrer" aria-label={`출처: GenRank.com ${weekText(lead.week)}. 이 질문의 답을 GenRank.com에서 보기`}>출처: GenRank.com {weekText(lead.week)} · <u>답 원문 보기</u></a>
    </li>
  );
}

/**
 * 질문 목록. 상황과 지역, 순서만 고른다. 지역은 상세와 함께 쓴다.
 * PC에서는 왼쪽에 늘 남아 있고, 휴대폰에서는 상세에 다녀와도 보던 자리로 돌아온다.
 */
export function Feed({ posts, kits, cats, facts, week, next, children }: { posts: Post[]; kits: Record<string, Kit>; cats: { key: string; name: string }[]; facts: Fact[]; week: string; next: string; children: ReactNode }) {
  const path = usePathname(), router = useRouter(), regions = useRegions();
  const [cat, setCat] = useState(ALL), [sort, setSort] = useState<Sort>('best'), [note, setNote] = useState(''), [rest, setRest] = useState(false);
  const [drag] = useState(dragScroll), [dir, setDir] = useState(0);
  // 지난번에 본 주와 그때의 숫자. 새 주가 나오면 달라진 질문을 알려 준다. 이 브라우저에만 적는다
  const [since, setSince] = useState<{ week: string; slugs: string[] } | null>(null);
  useEffect(() => {
    try {
      const now = Object.fromEntries(posts.map((p) => [p.lead.slug, `${p.lead.week}|${p.lead.said}/${p.lead.answers}`]));
      let seen = JSON.parse(localStorage.getItem('seen') ?? 'null') as { week: string; rows: Record<string, string>; prev: { week: string; rows: Record<string, string> } | null } | null;
      if (!seen?.rows || seen.week !== week) { seen = { week, rows: now, prev: seen?.rows && seen.week < week ? { week: seen.week, rows: seen.rows } : null }; localStorage.setItem('seen', JSON.stringify(seen)); }
      const prev = seen.prev;
      if (prev) setSince({ week: prev.week, slugs: Object.keys(now).filter((s) => prev.rows[s] !== now[s]) });
    } catch { /* 저장이 막힌 브라우저 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 지역 고르기 시트. 시도 탭은 고른 지역의 시도에서 시작한다
  const [sheet, setSheet] = useState<'' | 'region' | 'cat' | 'sort'>(''), [sido, setSido] = useState(''), [dragSido] = useState(dragScroll);
  const opener = useSheet(!!sheet, () => setSheet(''));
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
    locateIfAllowed([...REGIONS], Object.values(kits).flatMap((k) => k.keys), (k) => { setRegion(k); follow(ALL, [k]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 누르는 순간의 자리. 상세가 열리면 화면이 맨 위로 가서 그때는 알 수 없다 */
  const leave = () => { spot.current = scrollY; };
  const rowsOf = (c: string, r: readonly string[]) => posts.filter((p) => inCat(p, c)).map((post): Row => ({ post, result: resultOf(kits[post.topic], post.topic, r) }));
  const rows = rowsOf(cat, regions), order = ORDER[sort], sorted = order ? [...rows].sort(order) : rows;
  const shown = sorted.filter((r) => r.result), none = sorted.filter((r) => !r.result);
  // 여러 지역을 골랐을 때 상세는 목록에서 그 질문에 보인 지역으로 연다
  const focusKey = regions.length > 1 ? rowsOf(ALL, regions).find((x) => isNow(x.post))?.result?.region.key ?? null : null;
  useEffect(() => { setFocus(focusKey); }, [focusKey]);
  /** 고른 조건에 지금 질문이 없으면 PC의 상세를 남은 첫 질문으로 바꾼다 */
  function follow(c: string, r: readonly string[]) {
    const list = rowsOf(c, r).filter((x) => x.result);
    if (wide() && list.length && !list.some((x) => isNow(x.post))) router.replace(list[0].post.href, { scroll: false });
  }
  // PC에서 다른 길(뒤로 가기, 로고)로 온 질문이 지금 조건에 없을 때 목록과 상세를 맞춘다
  useEffect(() => {
    const p = posts.find(isNow);
    if (!p || !wide()) return;
    if (home) follow(cat, regions); else if (!inCat(p, cat)) setCat(ALL);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, home && regions.join()]);
  function pickCat(c: string) {
    setCat(c); setRest(false); follow(c, regions); holdBars();
    const top = box.current!.querySelector<HTMLElement>('.feed-lead')!.offsetHeight;
    if (wide()) box.current!.scrollTo(0, 0); else if (scrollY > top) scrollTo(0, top);
  }
  /** 목록을 옆으로 밀면 이웃 상황으로 */
  const all = [{ key: ALL, name: '전체' }, ...cats];
  const turn = swipe((step) => { const next = all[all.findIndex((c) => c.key === cat) + step]; if (next) { setDir(step); pickCat(next.key); } });
  // 고른 상황이 가려져 있으면 탭 줄만 옆으로 옮긴다
  useEffect(() => { const t = tabs.current, b = t?.querySelector<HTMLElement>('[aria-pressed=true]'); if (t && b) t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [cat]);
  /** 내 주변: 가장 가까운 한 지역만 남긴다 */
  function near() {
    setNote(''); setRest(false);
    locate([...REGIONS], cat === ALL ? Object.values(kits).flatMap((k) => k.keys) : rows.flatMap((x) => kits[x.post.topic].keys), setNote, (k) => { setRegion(k); follow(cat, [k]); });
  }
  /** 지역은 여러 곳을 함께 고를 수 있다. 누를 때마다 넣고 뺀다 */
  const setPicked = (next: string[]) => { setNote(''); setRest(false); setRegions(next); follow(cat, next); };
  const toggle = (k: string) => setPicked(regions.includes(k) ? regions.filter((x) => x !== k) : [...regions, k]);
  const here = regions.length ? findRegion(regions[0]) ?? null : null, tab = sido || here?.sido || SIDOS[0];
  const inTab = REGIONS.filter((r) => r.sido === tab), allIn = inTab.every((r) => regions.includes(r.key));
  const toggleAll = () => setPicked(allIn ? regions.filter((k) => !inTab.some((r) => r.key === k)) : [...new Set([...regions, ...inTab.map((r) => r.key)])]);
  const where = !here ? null : regions.length === 1 ? fullName(here) : `${fullName(here)} 외 ${regions.length - 1}곳`, whereText = regions.length > 1 ? '고른 지역' : here ? fullName(here) : '';
  const open = (k: typeof sheet) => { setSido(''); setSheet(sheet === k ? '' : k); };
  const stroke = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
  const pin = <><path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" /><circle cx="12" cy="9.500" r="2.500" /></>;
  const Title = home ? 'h1' : 'p';
  const list = (x: Row[]) => x.map((r) => <Question key={r.post.href} row={r} icon={kits[r.post.topic].keys[0]} on={isNow(r.post)} sort={sort} example={!regions.length} many={regions.length > 1} changed={!!since?.slugs.includes(r.post.lead.slug)} />);
  return (
    <div className="feed" ref={box}>
      <div className="feed-lead ex-title">
        <Title className="feed-title">AI가 추천한 물건, 동네에서 빌릴지도</Title>
        <p>첫 캠핑이나 집들이를 앞두고 AI가 추천한 물건을 사려던 참이라면, 먼저 동네에서 빌릴 곳과 값을&nbsp;보세요.</p>
        {facts.length > 0 && <section className="finds" aria-label="이번 주에 찾은 것" onClickCapture={leave}>
          <h2>이번 주에 찾은 것</h2>
          <ul>{facts.map((f) => <li key={f.key}><Link href={f.href}>{f.text}</Link> <a href={f.src} target="_blank" rel="noreferrer">GenRank.com 답</a></li>)}</ul>
        </section>}
      </div>
      {/* 지역과 상황 고르기. PC에서는 목록 위에 그대로 놓이고, 휴대폰에서는 아래에 떠 있는 막대가 된다(app.css의 .feed-bar) */}
      {sheet && <div className="scrim" onClick={() => setSheet('')} aria-hidden />}
      <div className="feed-bar ds-glass">
      <div className="where">
        <button type="button" ref={opener} className="region-btn ds-key" aria-expanded={sheet === 'region'} aria-controls="region-sheet" aria-label={`지역, 지금은 ${where ?? '전국'}`} onClick={() => open('region')}>
          <svg {...stroke} width={18} height={18}>{pin}</svg>
          <span>{where ?? '어디에 사세요?'}</span>
          <svg className="region-chev" {...stroke} width={16} height={16}><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <button type="button" className="toggle ds-key" onClick={near}>내 주변</button>
        {sheet === 'region' && <div className="sheet region-sheet" id="region-sheet" role="group" aria-label="지역 고르기">
          {/* 지금 고른 지역. 눌러서 하나씩 뺀다 */}
          <div className="sheet-picked" role="group" aria-label="고른 지역">
            {regions.length ? regions.map((k) => <button key={k} type="button" aria-label={`${fullName(findRegion(k)!)} 빼기`} onClick={() => toggle(k)}>{fullName(findRegion(k)!)}<svg {...stroke} width={14} height={14}><path d="M6 6l12 12M18 6 6 18" /></svg></button>)
              : <p>전국에서 찾고 있어요. 여러 곳을 함께 고를 수 있어요.</p>}
          </div>
          <div className="sheet-tabs ds-tabs" role="group" aria-label="시도" {...dragSido}>
            {SIDOS.map((s) => { const n = REGIONS.filter((r) => r.sido === s && regions.includes(r.key)).length; return <button key={s} type="button" aria-pressed={s === tab} onClick={(e) => { setSido(s); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}>{s}{n > 0 && <small aria-label={`${n}곳 고름`}>{n}</small>}</button>; })}
          </div>
          <div className="sheet-list"><div>
            <button type="button" className="ds-key all" aria-pressed={allIn} onClick={toggleAll}><b>{tab} 전체</b></button>
            {inTab.map((r) => <button key={r.key} type="button" className="ds-key" aria-pressed={regions.includes(r.key)} onClick={() => toggle(r.key)}><b>{r.name}</b></button>)}
          </div></div>
          <div className="sheet-foot">
            <button type="button" className="toggle ds-key" onClick={() => { near(); setSheet(''); }}>내 주변</button>
            {regions.length > 0 && <button type="button" className="toggle ds-key" onClick={() => setPicked([])}>모두 지우기</button>}
            <button type="button" className="Button_btn Button_md Button_primary" onClick={() => setSheet('')}>{regions.length ? `${regions.length}곳으로 보기` : '닫기'}</button>
          </div>
        </div>}
      </div>
      <p className="muted feed-note" role="status">{note}</p>
      {/* 휴대폰 막대의 세 단추: 지역, 상황, 순서. 누르면 막대 위로 시트가 열린다 */}
      <div className="bar-nav" role="group" aria-label="목록 조건">
        <button type="button" aria-expanded={sheet === 'region'} aria-label={`지역, 지금은 ${where ?? '전국'}`} onClick={() => open('region')}><svg {...stroke}>{pin}</svg><span>{where ?? '지역'}</span></button>
        <button type="button" aria-expanded={sheet === 'cat'} aria-label={`상황, 지금은 ${all.find((c) => c.key === cat)!.name}`} onClick={() => open('cat')}><svg {...stroke}><rect x="4" y="4" width="6.500" height="6.500" rx="1.500" /><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500" /><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500" /><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500" /></svg><span>{cat === ALL ? '상황' : all.find((c) => c.key === cat)!.name}</span></button>
        <button type="button" aria-expanded={sheet === 'sort'} aria-label={`순서, 지금은 ${SORTS.find(([k]) => k === sort)![1]}`} onClick={() => open('sort')}><svg {...stroke}><path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3" /></svg><span>{SORTS.find(([k]) => k === sort)![1]}</span></button>
      </div>
      {sheet === 'cat' && <div className="sheet pick-sheet" role="group" aria-label="상황 고르기"><div className="sheet-list"><p>어떤 상황인가요?</p><div>
        {all.map((c) => <button key={c.key} type="button" className="ds-key" aria-pressed={c.key === cat} onClick={() => { setDir(0); pickCat(c.key); setSheet(''); }}><b>{c.name}</b></button>)}
      </div></div></div>}
      {sheet === 'sort' && <div className="sheet pick-sheet" role="group" aria-label="순서 고르기"><div className="sheet-list"><p>어떤 순서로 볼까요?</p><div>
        {SORTS.map(([k, n]) => <button key={k} type="button" className="ds-key" aria-pressed={k === sort} onClick={() => { setSort(k); setSheet(''); }}><b>{n}</b></button>)}
      </div></div></div>}
      <div className="status ds-tabs" ref={tabs} role="group" aria-label="상황" {...drag}>
        {all.map((c) => <button key={c.key} type="button" aria-pressed={c.key === cat} onClick={() => { setDir(0); pickCat(c.key); }}>{c.name}</button>)}
      </div>
      </div>
      <p className="feed-next" role="status">{since ? <><b>{dateText(since.week)} 주에 본 뒤 새 측정이 나왔어요.</b> {since.slugs.length ? `숫자가 달라진 질문 ${since.slugs.length}개에 표시했어요.` : '숫자는 그대로예요.'} </> : null}매주 다시 재서 숫자가 바뀌어요. 다음 측정은 {dateText(next)} 주예요.</p>
      <div className="qs-head"><p>질문 <b>{shown.length}</b>개</p>
        <Menu label="순서" value={sort} options={SORTS} onPick={setSort} /></div>
      <ul className="qs" key={cat} data-dir={dir || undefined} onClickCapture={leave} {...turn}>{list(shown)}</ul>
      {none.length > 0 && <div className="feed-none">
        <p>{shown.length ? `${whereText}에서 빌릴 곳을 못 찾은 질문이 ${none.length}개 있어요.` : `${whereText}에는 이 상황의 물건을 빌려주는 곳이 아직 없어요.`}</p>
        {!rest && <button type="button" className="toggle ds-key" onClick={() => setRest(true)}>다른 지역에서 보기</button>}
      </div>}
      {rest && <ul className="qs" onClickCapture={leave}>{list(none)}</ul>}
      {children}
    </div>
  );
}
/** 목록과 상세를 나란히 보여 주는 너비인지 */
const wide = () => matchMedia('(min-width:1024px)').matches;
