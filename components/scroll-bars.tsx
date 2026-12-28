'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

let until = 0;
/** 화면이 스스로 움직이는 동안에는 막대를 보인 채로 둔다 */
export function holdBars(ms = 900) {
  until = Date.now() + ms;
  delete document.documentElement.dataset.bars;
}

/** 휴대폰: 아래로 읽어 내려가면 위아래 막대를 치우고, 위로 올리면 다시 보인다. 치우는 모습은 app.css의 [data-bars=away].
    내용이 상단바 밑으로 지나가기 시작하면 data-scrolled를 붙여 유리를 띄우고, 상태 줄까지 올라붙으면 data-stuck으로 유리를 아래로 늘인다 */
export function ScrollBars() {
  const path = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    let mark = scrollY; // 방향이 바뀐 자리
    const move = () => {
      const max = root.scrollHeight - innerHeight, y = Math.min(Math.max(scrollY, 0), max), away = root.dataset.bars === 'away';
      const title = document.querySelector('.ex-title'), bar = document.querySelector<HTMLElement>('.top');
      root.toggleAttribute('data-scrolled', y > 4);
      root.toggleAttribute('data-stuck', title && bar ? title.getBoundingClientRect().bottom + 16 <= bar.offsetHeight : y > 4);
      // 맨 위와 맨 아래에서는 늘 보인다
      if (Date.now() < until || y < 160 || y > max - 8) { delete root.dataset.bars; mark = y; }
      else if (away ? y > mark : y < mark) mark = y;
      else if (away && mark - y > 12) { delete root.dataset.bars; mark = y; }
      else if (!away && y - mark > 24) { root.dataset.bars = 'away'; mark = y; }
    };
    move();
    addEventListener('scroll', move, { passive: true });
    return () => { removeEventListener('scroll', move); delete root.dataset.bars; root.removeAttribute('data-stuck'); root.removeAttribute('data-scrolled'); };
  }, [path]);
  return null;
}
