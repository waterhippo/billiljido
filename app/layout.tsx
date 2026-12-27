import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './tokens.css';
import '@/design/components.css';
import './app.css';
import { SITE } from '@/lib/data';

const description = '몇 번 안 쓸 물건, 살래 말래 하다가 동네에서 빌릴지도. 캠핑용품, 공구, 장난감을 빌려주는 공공기관을 지도에서 찾고 요금과 전화번호를 확인하세요.';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: '빌릴지도: 사기 전에 동네에서 빌릴 곳 찾기', template: '%s | 빌릴지도' },
  description,
  openGraph: { siteName: '빌릴지도', locale: 'ko_KR', type: 'website', description },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <header className="top wrap">
          {/* 고른 조건을 모두 비우도록 새로 연다 */}
          <a href="/" className="brand">빌릴지도</a>
          <nav aria-label="주 메뉴"><Link href="/about">자료와 규칙</Link><Link href="/card">내 대출카드</Link></nav>
        </header>
        <main id="main" className="wrap">{children}</main>
      </body>
    </html>
  );
}
