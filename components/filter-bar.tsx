'use client';
import { useEffect, useRef, useState } from 'react';
import { findItem, fullName, type Region } from '@/lib/data';
import { GROUPS } from '@/lib/items.mjs';

type Cell = { key: string; name: string; sub: string };
export const BEST = '추천';

/** 휴대폰 아래 필터. 아래부터 고정 바, 목록, 맨 위에 중분류 탭이 쌓인다 */
export function FilterBar({ item, region, sidos, free, near, bestItems, bestRegions, regionsIn, itemSub, regionSub, onItem, onRegion, onFree, onLocate }: {
  item: string; region: Region | null; sidos: string[]; free: boolean; near: boolean;
  bestItems: string[]; bestRegions: Region[]; regionsIn: (sido: string) => Region[]; itemSub: (k: string) => string; regionSub: (r: Region) => string;
  onItem: (k: string) => void; onRegion: (k: string | null) => void; onFree: () => void; onLocate: () => void;
}) {
  const [open, setOpen] = useState<'item' | 'region' | null>(null);
  const [tab, setTab] = useState(BEST);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); root.current?.querySelector<HTMLElement>('[aria-expanded=true]')?.focus(); } };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);
  const toggle = (k: 'item' | 'region') => { setTab(BEST); setOpen(open === k ? null : k); };
  const pick = (f: () => void) => () => { setOpen(null); f(); };
  const tabs = [BEST, ...(open === 'item' ? GROUPS.map((g) => g.name) : sidos)];
  const toCell = (r: Region): Cell => ({ key: r.key, name: tab === BEST ? fullName(r) : r.name, sub: regionSub(r) });
  const cells: Cell[] = open === 'item'
    ? (tab === BEST ? bestItems : GROUPS.find((g) => g.name === tab)?.items ?? []).map((k) => ({ key: k, name: findItem(k)!.short, sub: itemSub(k) }))
    : tab === BEST ? [{ key: '', name: '전국', sub: '모두 보기' }, ...bestRegions.map(toCell)] : regionsIn(tab).map(toCell);
  const now = open === 'item' ? item : region?.key ?? '';
  const why = open === 'item' ? '아끼는 돈이 크고 빌릴 곳이 많은 순서' : near ? '내 위치에서 가까운 순서' : '빌려주는 곳이 많은 순서';
  return (
    <>
      {open && <div className="scrim" onClick={() => setOpen(null)} aria-hidden />}
      <div className="dock glass" ref={root} role="group" aria-label="찾는 조건">
        {open && (
          <div className="sheet" id="dock-sheet">
            <div className="sheet-tabs" role="group" aria-label={open === 'item' ? '물건 종류' : '시도'}>
              {tabs.map((t) => <button key={t} type="button" aria-pressed={t === tab} onClick={(e) => { setTab(t); list.current?.scrollTo(0, 0); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}>{t}</button>)}
            </div>
            <div className="sheet-list" ref={list}>
              {tab === BEST && <p>{why}</p>}
              <div>{cells.map((c) => <button key={c.key} type="button" aria-pressed={c.key === now} onClick={pick(() => (open === 'item' ? onItem(c.key) : onRegion(c.key || null)))}><b>{c.name}</b><small>{c.sub}</small></button>)}</div>
            </div>
          </div>
        )}
        <div className="bar">
          <button type="button" aria-expanded={open === 'item'} aria-controls="dock-sheet" onClick={() => toggle('item')}><small>물건</small><b>{findItem(item)!.short}</b></button>
          <button type="button" aria-expanded={open === 'region'} aria-controls="dock-sheet" onClick={() => toggle('region')}><small>지역</small><b>{region ? fullName(region) : '전국'}</b></button>
          <button type="button" className="chip" aria-pressed={free} onClick={pick(onFree)}>무료만</button>
          <button type="button" className="loc" aria-label="내 위치에서 가까운 곳" onClick={pick(onLocate)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="6.500" /><circle cx="12" cy="12" r="1.500" fill="currentColor" /><path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22" /></svg></button>
        </div>
      </div>
    </>
  );
}
