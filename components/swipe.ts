import type { PointerEvent, MouseEvent, TouchEvent } from 'react';

/** 마우스로도 옆으로 끌어 넘긴다. 손가락은 브라우저가 이미 넘긴다 */
export function dragScroll() {
  let from: { x: number; left: number } | null = null, moved = false;
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { moved = false; from = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, left: e.currentTarget.scrollLeft } : null; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!from) return;
      if (!e.buttons) { from = null; return; }
      const d = e.clientX - from.x;
      if (Math.abs(d) > 5) moved = true;
      if (moved) e.currentTarget.scrollLeft = from.left - d;
    },
    onPointerUp: () => { from = null; },
    onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
    /** 끌고 난 뒤의 누름은 고른 것으로 치지 않는다 */
    onClickCapture: (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } },
  };
}

const EDGE = 28, FAR = 56; // 화면 끝에서 시작한 손짓은 기기의 뒤로 가기에 맡긴다
/** 내용을 옆으로 밀면 이웃 탭으로. 위아래로 읽는 손짓과 섞이지 않게 뚜렷한 가로 손짓만 받는다 */
export function swipe(go: (step: 1 | -1) => void) {
  let at: { x: number; y: number } | null = null;
  return {
    onTouchStart: (e: TouchEvent) => { const t = e.touches[0]; at = e.touches.length === 1 && t.clientX > EDGE && t.clientX < innerWidth - EDGE ? { x: t.clientX, y: t.clientY } : null; },
    onTouchCancel: () => { at = null; },
    onTouchEnd: (e: TouchEvent) => {
      if (!at) return;
      const t = e.changedTouches[0], x = t.clientX - at.x, y = t.clientY - at.y; at = null;
      if (Math.abs(x) > FAR && Math.abs(x) > Math.abs(y) * 2) go(x < 0 ? 1 : -1);
    },
  };
}
