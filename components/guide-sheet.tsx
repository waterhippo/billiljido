'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

let close: (() => void) | null = null;
/** 펼쳐진 안내가 있으면 접는다 */
export const closeGuide = () => { close?.(); return !!close; };

/** 안내 버튼에서 펼쳐져 나오고, 닫으면 버튼으로 접혀 들어간다. 접힌 뒤에 이전 주소로 돌아간다 */
export function GuideSheet({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), router = useRouter();
  const [closing, setClosing] = useState(false);
  useLayoutEffect(() => {
    const r = document.querySelector('.guide')?.getBoundingClientRect();
    if (r) { box.current!.style.setProperty('--x', `${r.left + r.width / 2}px`); box.current!.style.setProperty('--y', `${r.top + r.height / 2}px`); }
  }, []);
  useEffect(() => {
    const main = document.getElementById('main'), esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setClosing(true); };
    close = () => setClosing(true);
    if (main) main.inert = true;
    document.addEventListener('keydown', esc);
    return () => { close = null; if (main) main.inert = false; document.removeEventListener('keydown', esc); };
  }, []);
  return (
    <div ref={box} className={closing ? 'guide-sheet closing' : 'guide-sheet'} role="region" aria-label="정보 출처와 기준" onAnimationEnd={(e) => { if (closing && e.target === e.currentTarget) router.back(); }}>
      <div className="wrap">{children}</div>
    </div>
  );
}
