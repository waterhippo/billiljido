import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './tokens.css';
import '@/design/components.css';
import './app.css';
import { GuideLink } from '@/components/guide-link';
import { Logo } from '@/components/logo';
import { ScrollBars } from '@/components/scroll-bars';
import { SITE } from '@/lib/data';

const description = 'AI에게 물은 답을 GenRank.com에서 가져와, 그 물건을 살 때와 동네 공공기관에서 빌릴 때로 견줘 드려요. 살까 말까? 어쩌면 동네에서 빌릴지도.';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: '빌릴지도: AI가 추천한 준비물, 전부 사야 할까요?', template: '%s | 빌릴지도' },
  description,
  openGraph: { siteName: '빌릴지도', locale: 'ko_KR', type: 'website', description },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f9f9fc' }, { media: '(prefers-color-scheme: dark)', color: '#16161e' }] };

export default function Layout({ children, guide }: { children: React.ReactNode; guide: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <header className="top wrap">
          <i className="top-glass ds-glass" aria-hidden />
          {/* 고른 조건을 모두 비우도록 새로 연다 */}
          <a href="/" className="brand"><Logo /></a>
          <div className="tools">
            <GuideLink /></div>
        </header>
        <ScrollBars />
        {guide}
        <main id="main" className="wrap">{children}</main>
      </body>
    </html>
  );
}
