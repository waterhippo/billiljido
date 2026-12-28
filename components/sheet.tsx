'use client';
import { useEffect, useRef, type RefObject } from 'react';

/** 펼친 필터: Esc로 닫고, 열려 있는 동안 위 막대는 눌리지 않는다. mobileOnly면 넓은 화면으로 바뀔 때 닫는다 */
export function useSheet(open: boolean, close: () => void, mobileOnly = false): RefObject<HTMLButtonElement | null> {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); button.current?.focus(); } };
    const wide = matchMedia('(min-width:900px)'), top = document.querySelector<HTMLElement>('.top');
    document.addEventListener('keydown', esc);
    if (mobileOnly) wide.addEventListener('change', close);
    if (top) top.inert = true;
    return () => { document.removeEventListener('keydown', esc); wide.removeEventListener('change', close); if (top) top.inert = false; };
  });
  return button;
}

/** 오른쪽 아래 동그란 필터 단추. 열려 있으면 닫기로 바뀐다 */
export const FilterButton = ({ ref, open, now, onClick }: { ref: RefObject<HTMLButtonElement | null>; open: boolean; now: string; onClick: () => void }) => (
  <button type="button" className="round ds-key" ref={ref} aria-label={open ? '필터 닫기' : `필터, 지금은 ${now}`} aria-expanded={open} aria-controls="dock-sheet" onClick={onClick}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <><path d="M4 8h8M18 8h2M4 16h2M12 16h8" /><circle cx="15" cy="8" r="2.500" /><circle cx="9" cy="16" r="2.500" /></>}</svg>
  </button>
);
