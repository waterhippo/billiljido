'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';
import { closeGuide } from './guide-sheet';

/** 머리글의 안내 버튼. 누르면 출처와 기준이 펼쳐지고, 한 번 더 누르면 보던 화면으로 돌아간다. 이름은 가리키거나 초점이 갔을 때 보인다 */
export function GuideLink() {
  const here = usePathname() === '/about', router = useRouter();
  const name = here ? '보던 화면으로 돌아가기' : '출처와 기준';
  function leave(e: MouseEvent) {
    if (!here || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (closeGuide()) return;
    // 주소로 바로 들어왔으면 돌아갈 화면이 없으니 처음으로 간다
    const nav = (window as { navigation?: { canGoBack: boolean } }).navigation;
    if (nav?.canGoBack) router.back(); else router.push('/');
  }
  return (
    <Link href={here ? '/' : '/about'} className="tool guide ds-key" aria-label={name} aria-current={here ? 'page' : undefined} onClick={leave}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path className="book" d="M12 7v13M12 7c-1.500-2-4-3-8-3v13c4 0 6.500 1 8 3 1.500-2 4-3 8-3V4c-4 0-6.500 1-8 3Z" /><path className="x" d="M6 6l12 12M18 6 6 18" />
      </svg>
      <span aria-hidden>{name}</span>
    </Link>
  );
}
