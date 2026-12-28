'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** 머리글의 안내 아이콘. 이름은 가리키거나 초점이 갔을 때 보인다 */
export function GuideLink() {
  const here = usePathname() === '/about';
  return (
    <Link href="/about" className="guide ds-key" aria-label="정보 출처와 기준" aria-current={here ? 'page' : undefined}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 7v13M12 7c-1.500-2-4-3-8-3v13c4 0 6.500 1 8 3 1.500-2 4-3 8-3V4c-4 0-6.500 1-8 3Z" /></svg>
      <span aria-hidden>정보 출처와 기준</span>
    </Link>
  );
}
