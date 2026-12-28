'use client';

const DARK = '(prefers-color-scheme:dark)';

/** 밝은 화면과 어두운 화면을 오간다. 기기 설정과 같은 쪽을 고르면 저장을 지우고 다시 기기를 따른다 */
export function ThemeButton() {
  function flip() {
    const root = document.documentElement, system = matchMedia(DARK).matches ? 'dark' : 'light';
    const next = (root.dataset.theme ?? system) === 'dark' ? 'light' : 'dark';
    const set = () => {
      if (next === system) delete root.dataset.theme; else root.dataset.theme = next;
      try { if (next === system) localStorage.removeItem('theme'); else localStorage.setItem('theme', next); } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 */ }
    };
    // 색이 한꺼번에 튀지 않게 화면 전체를 겹쳐 바꾼다
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(set); else set();
  }
  return (
    <button type="button" className="tool mode ds-key" aria-label="밝은 화면과 어두운 화면 바꾸기" onClick={flip}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path className="moon" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" />
        <path className="sun" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" />
      </svg>
      <span aria-hidden>화면 밝기</span>
    </button>
  );
}
