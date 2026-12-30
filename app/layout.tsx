import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './tokens.css';
import '@/design/components.css';
import './app.css';
import { GuideLink } from '@/components/guide-link';
import { Logo } from '@/components/logo';
import { ScrollBars } from '@/components/scroll-bars';
import { SITE } from '@/lib/data';

const description = '첫 캠핑, 집들이, 셀프 인테리어를 앞두고 AI가 추천한 물건을 사기 전에 여세요. GenRank.com이 모은 AI 답에 나온 물건을 동네 공공기관 어디서 얼마에 빌리는지, 사는 값과 얼마나 다른지 견줘 드려요.';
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
