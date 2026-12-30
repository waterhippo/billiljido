'use client';
import { useEffect, useRef, useState } from 'react';

/** 몇 개 중 하나를 고르는 작은 메뉴. 기기의 고르기 창 대신 우리 모양으로 연다 */
export function Menu<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  const [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null);
  const name = options.find(([k]) => k === value)?.[1] ?? '';
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);
  return (
    <div className="menu">
      <button type="button" ref={button} className="menu-btn" aria-expanded={open} aria-label={`${label}, 지금은 ${name}`} onClick={() => setOpen(!open)}>{name}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></button>
      {open && <>
        <div className="menu-away" onClick={() => setOpen(false)} aria-hidden />
        <div className="menu-list" role="group" aria-label={label}>
          {options.map(([k, n]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => { onPick(k); setOpen(false); button.current?.focus(); }}>{n}
            {k === value && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg>}</button>)}
        </div>
      </>}
    </div>
  );
}
