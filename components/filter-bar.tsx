'use client';
import { useEffect, useRef, useState } from 'react';
import { findItem, fullName, type Region } from '@/lib/data';
import { GROUPS } from '@/lib/items.mjs';

/** 휴대폰 아래에 떠 있는 필터. 물건과 지역은 바 위로 펼친다 */
export function FilterBar({ item, region, regions, free, onItem, onRegion, onFree, onLocate }: {
  item: string; region: Region | null; regions: Region[]; free: boolean;
  onItem: (k: string) => void; onRegion: (k: string | null) => void; onFree: () => void; onLocate: () => void;
}) {
  const [open, setOpen] = useState<'item' | 'region' | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('.sheet [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); root.current?.querySelector<HTMLElement>('[aria-expanded=true]')?.focus(); } };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (f: () => void) => () => { setOpen(null); f(); };
  const sidos = [...new Set(regions.map((r) => r.sido))];
  return (
    <div className="dock" ref={root} role="group" aria-label="찾는 조건">
      {open && (
        <div className="sheet glass" id="dock-sheet">
          {open === 'item' ? GROUPS.map((g) => (
            <div key={g.name} className="sheet-row"><h3>{g.name}</h3><div>{g.items.map((k) => <button key={k} type="button" aria-pressed={k === item} onClick={pick(() => onItem(k))}>{findItem(k)!.short}</button>)}</div></div>
          )) : <>
            <div className="sheet-row"><h3>전체</h3><div><button type="button" aria-pressed={!region} onClick={pick(() => onRegion(null))}>전국</button></div></div>
            {sidos.map((s) => <div key={s} className="sheet-row"><h3>{s}</h3><div>{regions.filter((r) => r.sido === s).map((r) => <button key={r.key} type="button" aria-pressed={r.key === region?.key} onClick={pick(() => onRegion(r.key))}>{r.name}</button>)}</div></div>)}
          </>}
        </div>
      )}
      <div className="bar glass">
        <button type="button" aria-expanded={open === 'item'} aria-controls="dock-sheet" onClick={() => setOpen(open === 'item' ? null : 'item')}><small>물건</small><b>{findItem(item)!.short}</b></button>
        <button type="button" aria-expanded={open === 'region'} aria-controls="dock-sheet" onClick={() => setOpen(open === 'region' ? null : 'region')}><small>지역</small><b>{region ? fullName(region) : '전국'}</b></button>
        <button type="button" className="chip" aria-pressed={free} onClick={pick(onFree)}>무료만</button>
        <button type="button" className="loc" aria-label="내 위치에서 가까운 곳" onClick={pick(onLocate)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="6.500" /><circle cx="12" cy="12" r="1.500" fill="currentColor" /><path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22" /></svg></button>
      </div>
    </div>
  );
}
