'use client';
import { useEffect, useRef, useState } from 'react';
import { findItem, fullName, type Region } from '@/lib/data';
import { GROUPS } from '@/lib/items.mjs';

type Cell = { key: string; name: string; sub: string };
export const BEST = '추천';
const ALL = 'sido:';

/** 휴대폰 아래 막대. 가운데는 빌리면/사면, 오른쪽 동그라미는 필터 */
export function FilterBar({ toast, onToastEnd, open, onOpen, buying, rent, price, onShow, total, item, region, sido, sidos, free, near, bestItems, bestRegions, regionsIn, itemSub, regionSub, sidoSub, onItem, onRegion, onSido, onFree, onLocate }: {
  toast: { id: number; title: string; sub: string } | null; onToastEnd: () => void;
  open: boolean; onOpen: (open: boolean) => void; buying: boolean; rent: string; price: string; onShow: (buy: boolean) => void; total: number;
  item: string; region: Region | null; sido: string | null; sidos: string[]; free: boolean; near: boolean;
  bestItems: string[]; bestRegions: Region[]; regionsIn: (sido: string) => Region[]; itemSub: (k: string) => string; regionSub: (r: Region) => string; sidoSub: (s: string | null) => string;
  onItem: (k: string) => void; onRegion: (k: string) => void; onSido: (s: string | null) => void; onFree: () => void; onLocate: () => void;
}) {
  const [kind, setKind] = useState<'item' | 'region'>('item');
  const [tab, setTab] = useState(BEST);
  const round = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { onOpen(false); round.current?.focus(); } };
    // 열려 있는 동안 뒤 화면은 움직이지도 눌리지도 않는다. 넓은 화면으로 바뀌면 닫는다
    const wide = matchMedia('(min-width:900px)'), shut = () => onOpen(false), top = document.querySelector<HTMLElement>('.top');
    document.addEventListener('keydown', esc); wide.addEventListener('change', shut);
    if (top) top.inert = true;
    return () => { document.removeEventListener('keydown', esc); wide.removeEventListener('change', shut); if (top) top.inert = false; };
  });
  const pickKind = (k: 'item' | 'region') => { setKind(k); setTab(BEST); list.current?.scrollTo(0, 0); };
  const where = region ? fullName(region) : sido ?? '전국';
  const tabs = [BEST, ...(kind === 'item' ? GROUPS.map((g) => g.name) : sidos)];
  const toCell = (r: Region): Cell => ({ key: r.key, name: tab === BEST ? fullName(r) : r.name, sub: regionSub(r) });
  const cells: Cell[] = kind === 'item'
    ? (tab === BEST ? bestItems : GROUPS.find((g) => g.name === tab)?.items ?? []).map((k) => ({ key: k, name: findItem(k)!.short, sub: itemSub(k) }))
    : tab === BEST ? [{ key: ALL, name: '전국', sub: sidoSub(null) }, ...bestRegions.map(toCell)] : [{ key: ALL + tab, name: `${tab} 전체`, sub: sidoSub(tab) }, ...regionsIn(tab).map(toCell)];
  const now = kind === 'item' ? item : region?.key ?? ALL + (sido ?? '');
  const why = kind === 'item' ? `${region ? fullName(region) : sido ?? '서울'}에서 빌리면 돈을 많이 아끼는 순서` : near ? '내 위치에서 가까운 순서' : '빌릴 곳이 많은 순서 (서울 먼저)';
  const pick = (key: string) => (kind === 'item' ? onItem(key) : key.startsWith(ALL) ? onSido(key.slice(ALL.length) || null) : onRegion(key));
  return (
    <>
      {open && <div className="scrim" onClick={() => onOpen(false)} aria-hidden />}
      <div className="dock">
        <div role="status">{toast && <div key={toast.id} className="ds-toast" onAnimationEnd={onToastEnd}><b>{toast.title}</b>{toast.sub && <span>{toast.sub}</span>}</div>}</div>
        {open && (
          <div className="sheet ds-glass" id="dock-sheet" role="group" aria-label="필터">
            <div className="sheet-kind ds-segment">
              <button type="button" aria-pressed={kind === 'item'} onClick={() => pickKind('item')}>물건</button>
              <button type="button" aria-pressed={kind === 'region'} onClick={() => pickKind('region')}>지역</button>
            </div>
            <div className="sheet-tabs ds-tabs" role="group" aria-label={kind === 'item' ? '물건 종류' : '시도'}>
              {tabs.map((t) => <button key={t} type="button" aria-pressed={t === tab} onClick={(e) => { setTab(t); list.current?.scrollTo(0, 0); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}>{t}</button>)}
            </div>
            <div className="sheet-list" ref={list}>
              {tab === BEST && <p>{why}</p>}
              <div>{cells.map((c) => <button key={c.key} type="button" className="ds-key" aria-pressed={c.key === now} onClick={() => pick(c.key)}><b>{c.name}</b><small>{c.sub}</small></button>)}</div>
            </div>
            <p className="sheet-sum"><small>지금 선택</small><b>{findItem(item)!.short}</b><b>{region || !sido ? where : `${sido} 전체`}</b>{free && <b>무료만</b>}</p>
            <div className="sheet-foot">
              <button type="button" className="toggle ds-key" aria-pressed={free} onClick={onFree}>무료만</button>
              <button type="button" className="toggle ds-key" onClick={onLocate}>내 주변</button>
              <button type="button" className="Button_btn Button_md Button_primary" onClick={() => onOpen(false)}>{total ? `${total}곳 보기` : '닫기'}</button>
            </div>
          </div>
        )}
        <div className="bar">
          <div className="duo ds-glass ds-segment" role="group" aria-label="빌릴지 살지">
            <button type="button" className={rent.length > 8 ? 'long' : undefined} aria-pressed={!buying} onClick={() => { onOpen(false); onShow(false); }}><small className="ds-segment-name">빌리면</small><b>{rent}</b></button>
            <button type="button" aria-pressed={buying} onClick={() => { onOpen(false); onShow(true); }}><small className="ds-segment-name">사면</small><b>{price}</b></button>
          </div>
          <button type="button" className="round ds-key" ref={round} aria-label={open ? '필터 닫기' : `필터, 지금은 ${where} ${findItem(item)!.name}`} aria-expanded={open} aria-controls="dock-sheet" onClick={() => onOpen(!open)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <><path d="M4 8h8M18 8h2M4 16h2M12 16h8" /><circle cx="15" cy="8" r="2.500" /><circle cx="9" cy="16" r="2.500" /></>}</svg>
          </button>
        </div>
      </div>
    </>
  );
}
