'use client';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { AiItem } from '@/lib/ai';
import { REGIONS, findItem, findRegion, fullName, itemsIn, km, placesFor, regionsFor, type Place, type Region } from '@/lib/data';
import { GROUPS } from '@/lib/items.mjs';
import { questionUrl } from '@/lib/links';
import { addDays, isFree, lowestFee, verdict, won } from '@/lib/verdict.mjs';
import { Evidence } from './evidence';
import { KoreaMap } from './korea-map';
import { saveLoan, today } from './loans';
import { PlaceList } from './place-list';
import { Source } from './source';

type Sel = { item: string; sido: string | null; region: string | null; free: boolean };
const SIDOS = [...new Set(REGIONS.map((r) => r.sido))];
const FIRST = 5;

/** 주소와 화면 상태를 맞춘다: /물건/지역?free=1 */
const toPath = (s: Sel) => `/${s.item}${s.region ? `/${s.region}` : ''}${s.free ? '?free=1' : ''}`;
function fromPath(base: Sel): Sel {
  const [i, r] = location.pathname.split('/').filter(Boolean);
  const item = findItem(i)?.key ?? base.item, region = regionsFor(item).find((x) => x.key === r);
  return { item, region: region?.key ?? null, sido: region?.sido ?? null, free: new URLSearchParams(location.search).has('free') };
}

export function Explorer({ ai, week, stale, item: item0 = 'drill', region: region0 }: { ai: Record<string, AiItem>; week: string; stale: boolean; item?: string; region?: string }) {
  const [sel, setSel] = useState<Sel>({ item: item0, region: region0 ?? null, sido: region0 ? findRegion(region0)!.sido : null, free: false });
  const [often, setOften] = useState(false);
  const [note, setNote] = useState('');
  const [all, setAll] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const panel = useRef<HTMLElement>(null);
  // 뒤로 가기로 돌아오거나 ?free=1 주소로 열었을 때
  useEffect(() => setSel((s) => { const n = fromPath(s); return toPath(n) === toPath(s) ? s : n; }), []);

  const item = findItem(sel.item)!, info = ai[item.key];
  const region = sel.region ? findRegion(sel.region)! : null;
  const list = (k: string, r?: string, free = sel.free) => placesFor(k, r).filter((p) => !free || isFree(p.items[k].fee));
  const regions = regionsFor(item.key).filter((r) => list(item.key, r.key).length);
  const count = (r: Region) => list(item.key, r.key).length;
  const places = list(item.key, sel.region ?? undefined).filter((p) => region || !sel.sido || p.regions.some((k) => findRegion(k)!.sido === sel.sido));
  const shown = sel.sido ? regions.filter((r) => r.sido === sel.sido) : [...regions].sort((a, b) => count(b) - count(a));
  const group = GROUPS.find((g) => g.items.includes(item.key))!;
  const nearest = (k: string, from: { lat: number; lon: number }, free = sel.free) =>
    regionsFor(k).filter((r) => list(k, r.key, free).length).sort((a, b) => km(from, a) - km(from, b))[0];

  function go(next: Sel, message = '') {
    setSel(next); setNote(message); setAll(false);
    history.replaceState(null, '', toPath(next));
    const r = next.region && findRegion(next.region);
    document.title = `${r ? `${fullName(r)} ` : ''}${findItem(next.item)!.name} 빌리는 곳 | 빌릴지도`;
  }
  function pickItem(k: string) {
    if (!region) return go({ ...sel, item: k, sido: null });
    if (list(k, region.key).length) return go({ ...sel, item: k });
    const near = nearest(k, region);
    if (!near) return go({ ...sel, item: k, sido: null, region: null });
    go({ ...sel, item: k, sido: near.sido, region: near.key }, `${region.name}에는 없어 가까운 ${fullName(near)}로 옮겼습니다`);
  }
  function pickRegion(key: string, message = '') {
    go({ ...sel, region: key, sido: findRegion(key)!.sido }, message);
    // 휴대폰에서 결과가 화면 밖이면 지도와 결과가 함께 보이는 데까지만 올린다
    requestAnimationFrame(() => {
      const top = panel.current?.getBoundingClientRect().top ?? 0;
      if (top > innerHeight * 0.6) scrollBy({ top: top - innerHeight * 0.45, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    });
  }
  function pickSido(s: string) {
    const rs = regions.filter((r) => r.sido === s);
    if (rs.length === 1) pickRegion(rs[0].key); else go({ ...sel, sido: s, region: null });
  }
  const reset = () => go({ ...sel, sido: null, region: null });
  function locate() {
    if (!navigator.geolocation) return setNote('이 브라우저에서는 위치를 쓸 수 없습니다. 지역을 직접 골라 주세요');
    setNote('위치를 확인하고 있습니다');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const me = { lat: coords.latitude, lon: coords.longitude }, r = nearest(item.key, me);
      if (!r) return setNote('조건에 맞는 곳이 없습니다');
      pickRegion(r.key, `가장 가까운 곳은 ${fullName(r)}, 약 ${Math.max(1, Math.round(km(me, r)))}km입니다`);
    }, () => setNote('위치를 확인하지 못했습니다. 지역을 직접 골라 주세요'), { timeout: 8000, maximumAge: 600000 });
  }
  const soft = (f: () => void) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); f(); };

  const known = places.find((p) => p.items[item.key].fee)?.items[item.key].fee ?? null;
  const v = verdict({ uses: often ? 'often' : 1, price: info.price?.median ?? null, fee: known, isToy: item.key === 'toy' });
  const save = (p: Place) => {
    const fee = p.items[item.key].fee, start = today();
    saveLoan({ item: item.name, place: p.name, phone: p.phone, start, due: p.days ? addDays(start, p.days) : '', price: info.price?.median ?? null, cost: fee ? fee.year ?? fee.per[1] : null });
    setSaved([...saved, p.id]);
  };
  const total = region ? places.length : shown.length;

  return (
    <>
      <div className="ex">
        <div className="ex-title">
          <h1>살래 말래? 동네에서 <em>빌릴지도</em></h1>
          <p>몇 번 안 쓸 물건, 빌려주는 공공기관을 지도에서 찾으세요.</p>
        </div>

        <div className="filters">
          <div className="tabs" role="group" aria-label="종류">
            {GROUPS.map((g) => <button key={g.name} type="button" aria-pressed={g === group} onClick={() => g !== group && pickItem(g.items.find((k) => region && list(k, region.key).length) ?? g.items[0])}>{g.name}</button>)}
          </div>
          <nav className="items" aria-label={`${group.name} 물건`}>
            {group.items.map((k) => <a key={k} href={`/${k}`} onClick={soft(() => pickItem(k))} aria-current={k === item.key || undefined}>{findItem(k)!.short}</a>)}
          </nav>
          <div className="where">
            <span className="Input_selectWrap"><select className="Input_select" aria-label="지역" value={sel.region ?? ''} onChange={(e) => (e.target.value ? pickRegion(e.target.value) : reset())}>
              <option value="">전국</option>
              {SIDOS.map((s) => { const rs = regions.filter((r) => r.sido === s); return rs.length > 0 && <optgroup key={s} label={s}>{rs.map((r) => <option key={r.key} value={r.key}>{fullName(r)}</option>)}</optgroup>; })}
              {region && !count(region) && <option value={region.key}>{fullName(region)}</option>}
            </select><Chevron /></span>
            <button type="button" className="toggle" aria-pressed={sel.free} onClick={() => go({ ...sel, free: !sel.free })}>무료만</button>
            <button type="button" className="toggle" onClick={locate}>내 위치</button>
          </div>
        </div>

        <div className="map-side">
          <KoreaMap regions={regions} count={count} sido={sel.sido} region={sel.region} onSido={pickSido} onRegion={(k) => pickRegion(k)} onReset={reset} />
          <p className="note" role="status">{note}</p>
        </div>

        <section className="panel" ref={panel} aria-label="찾은 결과">
          <div className="panel-head">
            <h2>{region ? fullName(region) : sel.sido ?? '전국'} {item.name} <span>{places.length}곳</span></h2>
            {region && places.length > 0 && <span className={`stamp ${v.kind}`} key={v.kind}>{v.kind === 'borrow' ? '빌리세요' : '사세요'}</span>}
          </div>
          {places.length > 0 && <>
            <dl className="cost">
              <div><dt>빌리면</dt><dd className="rent">{lowestFee(places.map((p) => p.items[item.key].fee))}</dd></div>
              <div><dt>사면</dt><dd>{info.price ? won(info.price.median) : '값 모름'}</dd></div>
            </dl>
            {region && <div className="tabs uses" role="group" aria-label="쓰는 횟수">
              <button type="button" aria-pressed={!often} onClick={() => setOften(false)}>한두 번 쓰기</button>
              <button type="button" aria-pressed={often} onClick={() => setOften(true)}>매달 쓰기</button>
            </div>}
            <p className="muted basis">{info.price ? `사는 값은 AI 답에 적힌 가격 ${info.price.count}개의 가운데값. ` : 'AI 답에 적힌 가격이 모자라 사는 값은 비워 뒀습니다. '}
              {info.questions[0] && <a href={questionUrl((info.mentions[0] ?? info.questions[0]).slug)}>{info.mentions.length ? `AI 답 ${info.answers}개 중 ${info.mentions.length}개가 대여를 말함` : `AI 답 ${info.answers}개 중 대여를 말한 답은 없음`}</a>}</p>
          </>}
          <Source week={week} stale={stale} />

          {places.length === 0 ? (
            <div className="empty">
              <p>{region ? `${fullName(region)}에는` : ''} 무료로 확인된 {item.name} 대여처가 없습니다. 요금을 적지 않은 곳은 무료여도 빠집니다.</p>
              <div className="pair">
                <button type="button" className="Button_btn Button_md Button_primary" onClick={() => go({ ...sel, free: false })}>요금 있는 곳도 보기</button>
                {region && nearest(item.key, region) && <button type="button" className="Button_btn Button_md Button_outline" onClick={() => pickRegion(nearest(item.key, region).key)}>{fullName(nearest(item.key, region))} 보기</button>}
              </div>
            </div>
          ) : region ? <PlaceList places={places} item={item.key} limit={all ? Infinity : FIRST} saved={saved} onSave={save} /> : (
            <ul className="index">{shown.map((r, i) => (
              <li key={r.key} hidden={!all && i >= FIRST}><a href={`/${item.key}/${r.key}`} className="ds-hover-surface row" onClick={soft(() => pickRegion(r.key))}>
                <span>{fullName(r)} <span className="muted">{count(r)}곳</span></span><b>{lowestFee(list(item.key, r.key).map((p) => p.items[item.key].fee))}</b></a></li>
            ))}</ul>
          )}
          {!all && total > FIRST && <button type="button" className="Button_btn Button_md Button_outline more" onClick={() => setAll(true)}>{total - FIRST}곳 더 보기</button>}
          {region && itemsIn(region.key).length > 1 && <div className="others"><h3>{region.name}에서 빌릴 수 있는 다른 물건</h3>
            <p>{itemsIn(region.key).filter((i) => i.key !== item.key).map((i) => <a key={i.key} href={`/${i.key}/${region.key}`} onClick={soft(() => go({ ...sel, item: i.key, free: false }))}>{i.name}</a>)}</p></div>}
        </section>
      </div>
      <Evidence item={item} data={info} week={week} />
    </>
  );
}
const Chevron = () => <svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>;
