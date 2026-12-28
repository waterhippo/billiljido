'use client';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { AiItem } from '@/lib/ai';
import { ITEMS, PLACES, REGIONS, findItem, findRegion, fullName, itemsIn, km, placesFor, regionsFor, weekText, type Place, type Region } from '@/lib/data';
import { GROUPS } from '@/lib/items.mjs';
import { HOME_URL, questionUrl } from '@/lib/links';
import { breakEven, recommend } from '@/lib/recommend.mjs';
import { isFree, lowestFee, won } from '@/lib/verdict.mjs';
import { BuyList } from './buy-list';
import { BEST, FilterBar } from './filter-bar';
import { KoreaMap } from './korea-map';
import { PlaceList } from './place-list';
import { holdBars } from './scroll-bars';
import { Source } from './source';
import { Speech } from './speech';

type Toast = { id: number; title: string; sub: string };
type Sel = { item: string; sido: string | null; region: string | null; free: boolean };
const SIDOS = [...new Set(REGIONS.map((r) => r.sido))];
const FIRST = 5;
const TABS = [BEST, ...GROUPS.map((g) => g.name)];
/** 지역을 고르기 전에는 사는 사람이 가장 많은 서울에서 빌릴 수 있는 것을 먼저 보여 준다 */
const HOME = '서울';

/** 주소와 화면 상태를 맞춘다: /물건/지역?free=1 */
const toPath = (s: Sel) => `/${s.item}${s.region ? `/${s.region}` : ''}${s.free ? '?free=1' : ''}`;
function fromPath(base: Sel): Sel {
  const [i, r] = location.pathname.split('/').filter(Boolean);
  const item = findItem(i)?.key ?? base.item, region = regionsFor(item).find((x) => x.key === r);
  return { item, region: region?.key ?? null, sido: region?.sido ?? null, free: new URLSearchParams(location.search).has('free') };
}

export function Explorer({ ai, week, stale, answers, mentions, item: item0, region: region0 }: { ai: Record<string, AiItem>; week: string; stale: boolean; answers: number; mentions: number; item?: string; region?: string }) {
  const [sel, setSel] = useState<Sel>({ item: item0 ?? 'drill', region: region0 ?? null, sido: region0 ? findRegion(region0)!.sido : item0 ? null : HOME, free: false });
  const [tab, setTab] = useState(BEST);
  // 물방울이 왼쪽으로 가는지. 먼저 움직일 끝을 정한다
  const [back, setBack] = useState(false);
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [buying, setBuying] = useState(false);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const changed = useRef(false); // 필터를 연 채로 조건을 바꿨는지
  const panel = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null);
  // 뒤로 가기로 돌아오거나 ?free=1 주소로 열었을 때
  useEffect(() => setSel((s) => { const n = fromPath(s); return toPath(n) === toPath(s) ? s : n; }), []);

  const item = findItem(sel.item)!, info = ai[item.key];
  const region = sel.region ? findRegion(sel.region)! : null;
  const list = (k: string, r?: string, free = sel.free) => placesFor(k, r).filter((p) => !free || isFree(p.items[k].fee));
  const regions = regionsFor(item.key).filter((r) => list(item.key, r.key).length);
  const count = (r: Region) => list(item.key, r.key).length;
  // 여러 구를 함께 맡는 곳은 한 번만 센다
  const listIn = (k: string, s: string, free = sel.free) => list(k, undefined, free).filter((p) => p.regions.some((x) => findRegion(x)!.sido === s));
  const inSido = (s: string) => listIn(item.key, s).length;
  /** 지금 고른 지역에서 이 물건을 빌려주는 곳 */
  const here = (k: string, free = sel.free) => (region ? list(k, region.key, free) : sel.sido ? listIn(k, sel.sido, free) : list(k, undefined, free));
  const places = here(item.key);
  const near = sel.sido ?? HOME;
  const shown = sel.sido ? regions.filter((r) => r.sido === sel.sido) : [...regions].sort((a, b) => count(b) - count(a));
  const low = (ps: Place[], k: string) => { const n = ps.flatMap((p) => p.items[k].fee?.per?.[0] ?? []); return n.length ? Math.min(...n) : null; };
  // 고른 동네에 있는 물건이 먼저, 그다음은 그 시도(처음에는 서울)에 있는 물건
  const rankItems = (find: (k: string) => Place[]) => recommend(ITEMS.map((i) => ({ key: i.key, price: ai[i.key].price?.median ?? null, low: low(find(i.key), i.key), places: find(i.key).length })));
  const best = [...new Set([...(sel.region ? rankItems((k) => list(k, sel.region!)) : []), ...rankItems((k) => listIn(k, near))])].slice(0, 6);
  const bestRegions = [...regions].sort((a, b) => (me ? km(me, a) - km(me, b) : Number(b.sido === HOME) - Number(a.sido === HOME) || count(b) - count(a))).slice(0, 5);
  const brief = (ps: Place[], k = item.key) => (ps.length ? `${ps.length}곳, ${lowestFee(ps.map((p) => p.items[k].fee))}` : '없음');
  const nearest = (k: string, from: { lat: number; lon: number }, free = sel.free) =>
    regionsFor(k).filter((r) => list(k, r.key, free).length).sort((a, b) => km(from, a) - km(from, b))[0];

  const say = (title: string, sub = '') => setToast(title ? { id: Date.now(), title, sub } : null);
  function go(next: Sel, message = '', sub = '') {
    setSel(next); say(message, sub); setAll(false); body.current?.scrollTo(0, 0);
    history.replaceState(null, '', toPath(next));
    const r = next.region && findRegion(next.region);
    // 필터가 열려 있으면 뒤 화면을 움직이지 않고, 닫을 때 옮긴다
    if (open) changed.current = true; else requestAnimationFrame(reveal);
    document.title = `${r ? `${fullName(r)} ` : ''}${findItem(next.item)!.name} 빌리는 곳 | 빌릴지도`;
  }
  function openFilter(next: boolean) {
    setOpen(next); holdBars();
    if (!next && changed.current) requestAnimationFrame(reveal);
    changed.current = false;
  }
  function show(buy: boolean) {
    setBuying(buy); setAll(false); body.current?.scrollTo(0, 0);
    holdBars();
    if (innerWidth < 900) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
  }
  /** 고른 뒤 결과가 화면 밖이면 지도와 결과가 함께 보이는 데로 옮긴다 */
  function reveal() {
    const top = panel.current?.getBoundingClientRect().top ?? 0;
    if (innerWidth < 900 && (top < 0 || top > innerHeight * 0.65)) holdBars(), scrollBy({ top: top - innerHeight * 0.5, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  function pickItem(k: string) {
    // 전국 어디에도 무료가 없으면 빈 화면 대신 무료만을 끈다
    const free = sel.free && list(k).length > 0, base = { ...sel, item: k, free };
    const move = (next: Sel, title = '', sub = '') => (sel.free && !free ? go(next, `무료 ${noun(k)} 없어서 무료만을 껐어요`, sub) : go(next, title, sub));
    if (!region) return !sel.sido || listIn(k, sel.sido, free).length ? move(base) : move({ ...base, sido: null }, `${sel.sido}에는 ${noun(k)} 없어요`, '전국에서 찾아 보여 드려요');
    if (list(k, region.key, free).length) return move(base);
    const near = nearest(k, region, free);
    if (!near) return move({ ...base, sido: null, region: null });
    move({ ...base, sido: near.sido, region: near.key }, `${region.name}에는 ${noun(k)} 없어요`, `가장 가까운 ${fullName(near)}${ends(near.name) ? '을' : '를'} 보여 드려요`);
  }
  /** 무료인 곳이 없으면 켜지 않고, 없다는 것과 대신 볼 곳을 알린다 */
  function pickFree() {
    const k = item.key;
    if (sel.free || here(k, true).length) return go({ ...sel, free: !sel.free });
    const near = region && nearest(k, region, true), rest = list(k, undefined, true).length;
    say(`${region ? `${fullName(region)}에는 ` : sel.sido ? `${sel.sido}에는 ` : ''}무료 ${noun(k)} 없어요`,
      near ? `가장 가까운 무료 대여처는 ${fullName(near)}` : rest ? `전국으로 넓히면 무료인 곳이 ${rest}곳 있어요` : `대신 ${places.length}곳을 그대로 보여 드려요`);
  }
  function pickRegion(key: string, message = '') {
    go({ ...sel, region: key, sido: findRegion(key)!.sido }, message);
  }
  function pickSido(s: string) {
    const rs = regions.filter((r) => r.sido === s);
    if (rs.length === 1) pickRegion(rs[0].key); else go({ ...sel, sido: s, region: null });
  }
  const reset = () => go({ ...sel, sido: null, region: null });
  function locate() {
    if (!navigator.geolocation) return say('이 브라우저에서는 위치를 알 수 없어요. 지역을 직접 골라 주세요');
    say('가까운 곳을 찾고 있어요');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const me = { lat: coords.latitude, lon: coords.longitude }, r = nearest(item.key, me);
      setMe(me);
      if (!r) return say('조건에 맞는 곳이 없어요');
      pickRegion(r.key, `가장 가까운 곳은 ${fullName(r)}, 약 ${Math.max(1, Math.round(km(me, r)))}km 떨어져 있어요`);
    }, () => say('위치를 확인하지 못했어요. 지역을 직접 골라 주세요'), { timeout: 8000, maximumAge: 600000 });
  }
  const soft = (f: () => void) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); f(); };

  const known = places.find((p) => p.items[item.key].fee)?.items[item.key].fee ?? null;
  const price = info.price?.median ?? null, turn = breakEven(price, known);
  const advice = turn ? `${turn}번 넘게 쓸 거라면 사는 게 더\u00a0싸요.` : price && known?.per ? `한두 번만 쓸 거라면 빌려서 약 ${won(price)}을 아낄\u00a0수\u00a0있어요.` : '';
  const rent = places.length ? lowestFee(places.map((p) => p.items[item.key].fee)) : '없음', cost = price ? won(price) : '제품 보기';
  const next = region && !places.length ? nearest(item.key, region) : null;
  const total = region ? places.length : shown.length;

  return (
    <div className="ex">
      <div className="find" inert={open}>
        <div className="ex-title">
          <h1>살래 말래? 동네에서 빌릴지도</h1>
          <p>가끔 쓰는 물건, 사기 전에 빌릴 수 있는지 찾아보세요.</p>
          {/* 추천 답과 공공 대여 목록을 맞대어야 보이는 사실. 두 수 모두 자료에서 센다 */}
          <p className="fact">AI에게 살 물건을 물었더니, 답 {answers}개 중 <b>{mentions ? `${mentions}개${mentions < answers / 10 ? '만' : '가'} 빌려\u00a0보라고` : '빌려\u00a0보라는 답은 없었어요'}</b>{mentions > 0 && ' 했어요'}. 빌릴 곳은 {PLACES.length}곳이나 있는데요.
            <small>출처: <a href={HOME_URL} target="_blank" rel="noreferrer">GenRank.com</a> {weekText(week)}, 공공데이터포털</small></p>
        </div>
        {/* 휴대폰: 지금 고른 조건. 바꾸는 일은 아래 필터에서만 한다. 스크롤해도 위에 남는다 */}
        <dl className="status">
          <div><dt>물건</dt><dd key={item.key}>{item.short}</dd></div>
          <div><dt>지역</dt><dd key={region?.key ?? sel.sido ?? ''}>{region ? fullName(region) : sel.sido ? `${sel.sido} 전체` : '전국'}</dd></div>
          <div><dt>{sel.free ? '무료로 빌릴 곳' : '빌릴 곳'}</dt><dd key={`${places.length}${sel.free}`}>{places.length}곳</dd></div>
        </dl>

        <div className="filters">
          <div className="tabs ds-segment" data-dir={back ? 'back' : undefined} role="group" aria-label="종류">
            {TABS.map((g) => <button key={g} type="button" aria-pressed={g === tab} onClick={() => { setBack(TABS.indexOf(g) < TABS.indexOf(tab)); setTab(g); }}>{g}</button>)}
          </div>
          <div className="where">
            <span className="Input_selectWrap"><select className="Input_select ds-key" aria-label="지역" value={sel.region ?? (sel.sido ? `sido:${sel.sido}` : '')} onChange={(e) => { const v = e.target.value; if (!v) reset(); else if (v.startsWith('sido:')) go({ ...sel, sido: v.slice(5), region: null }); else pickRegion(v); }}>
              <option value="">전국</option>
              {SIDOS.map((s) => { const rs = regions.filter((r) => r.sido === s); return (rs.length > 0 || sel.sido === s) && <optgroup key={s} label={s}><option value={`sido:${s}`}>{s} 전체</option>{rs.map((r) => <option key={r.key} value={r.key}>{fullName(r)}</option>)}</optgroup>; })}
              {region && !count(region) && <option value={region.key}>{fullName(region)}</option>}
            </select><Chevron /></span>
            <button type="button" className="toggle ds-key" aria-pressed={sel.free} onClick={pickFree}>무료만</button>
            <button type="button" className="toggle ds-key" onClick={locate}>내 주변</button>
          </div>
          <nav className="items" aria-label={`${tab} 물건`}>
            {(tab === BEST ? (best.includes(item.key) ? best : [...best.slice(0, 5), item.key]) : GROUPS.find((g) => g.name === tab)!.items).map((k) => <a key={k} className="ds-key" href={`/${k}`} onClick={soft(() => pickItem(k))} aria-current={k === item.key || undefined}>{findItem(k)!.short}</a>)}
          </nav>
        </div>

        <div className="map-side">
          <KoreaMap regions={regions} count={count} sum={inSido} sido={sel.sido} region={sel.region} onSido={pickSido} onRegion={(k) => pickRegion(k)} onReset={reset} />
        </div>
      </div>

      <FilterBar open={open} onOpen={openFilter} toast={toast} onToastEnd={() => setToast(null)} buying={buying} rent={rent} price={cost} onShow={show} total={places.length}
        item={item.key} region={region} sido={sel.sido} sidos={SIDOS.filter((s) => regions.some((r) => r.sido === s))} free={sel.free} near={!!me} bestItems={best} bestRegions={bestRegions} regionsIn={(s) => regions.filter((r) => r.sido === s)}
        itemSub={(k) => brief(here(k), k)} regionSub={(r) => brief(list(item.key, r.key))} sidoSub={(s) => brief(s ? listIn(item.key, s) : list(item.key))}
        onItem={pickItem} onRegion={(k) => pickRegion(k)} onSido={(s) => (s ? go({ ...sel, sido: s, region: null }) : reset())} onFree={pickFree} onLocate={locate} />

      <section className="panel" ref={panel} inert={open} aria-label="찾은 결과">
        <div className="panel-head">
          <h2>{item.name} <span>{region ? fullName(region) : sel.sido ?? '전국'} {places.length}곳</span></h2>
          <div className="cost ds-segment" role="group" aria-label="빌릴지 살지">
            <button type="button" aria-pressed={!buying} onClick={() => show(false)}><span className="ds-segment-name">빌리면</span><b>{rent}</b></button>
            <button type="button" aria-pressed={buying} onClick={() => show(true)}><span className="ds-segment-name">사면</span><b>{cost}</b></button>
          </div>
        </div>
        <div className="panel-body" ref={body}>
          <div hidden={!buying}><BuyList item={item} data={info} all={all} onMore={() => setAll(true)} /></div>
          <div hidden={buying}>
            {region && places.length > 0 && advice && <p className="advice">{advice}</p>}
            {places.length === 0 ? (
              <div className="empty">
                <p>{region ? `${fullName(region)}에는 ` : ''}{item.name}{item.josa} 무료로 빌려주는 곳이 없어요. 요금을 알 수 없는 곳은 뺐어요.</p>
                <div className="ds-actions">
                  <button type="button" className="Button_btn Button_md Button_primary" onClick={() => go({ ...sel, free: false })}>무료 아닌 곳도 보기</button>
                  {next && <button type="button" className="Button_btn Button_md Button_outline" onClick={() => pickRegion(next.key)}>{fullName(next)} 보기</button>}
                </div>
              </div>
            ) : region ? <PlaceList key={`${item.key}/${region.key}`} places={places} item={item.key} limit={all ? Infinity : FIRST} /> : (
              <ul className="index">{shown.map((r, i) => (
                <li key={r.key} hidden={!all && i >= FIRST}><a href={`/${item.key}/${r.key}`} className="row" onClick={soft(() => pickRegion(r.key))}>
                  <span>{fullName(r)} <span className="muted">{count(r)}곳</span></span><b>{lowestFee(list(item.key, r.key).map((p) => p.items[item.key].fee))}</b></a></li>
              ))}</ul>
            )}
            {!all && total > FIRST && <button type="button" className="Button_btn Button_md Button_outline more" onClick={() => setAll(true)}>{total - FIRST}곳 더 보기</button>}
            {info.mentions.length > 0 && <section><h3>AI도 빌려 보라고 했어요</h3>
              {info.mentions.map((m) => <Speech key={m.model} model={m.model}>{m.quote} <a href={questionUrl(m.slug)} target="_blank" rel="noreferrer">전체 답 보기</a></Speech>)}</section>}
            {region && itemsIn(region.key).length > 1 && <section className="others"><h3>{region.name}에서 빌릴 수 있는 다른 물건</h3>
              <div>{itemsIn(region.key).filter((i) => i.key !== item.key).map((i) => <a key={i.key} className="ds-key" href={`/${i.key}/${region.key}`} onClick={soft(() => go({ ...sel, item: i.key, free: false }))}>{i.name}</a>)}</div></section>}
          </div>
        </div>
        <Source week={week} stale={stale} category={item.category} />
      </section>
    </div>
  );
}
/** 받침이 있는지 */
const ends = (s: string) => (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0;
const noun = (k: string) => `${findItem(k)!.name}${findItem(k)!.josa === '을' ? '이' : '가'}`;
const Chevron = () => <svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>;
