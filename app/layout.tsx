import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './tokens.css';
import '@/design/components.css';
import './app.css';
import { GuideLink } from '@/components/guide-link';
import { Logo } from '@/components/logo';
import { ScrollBars } from '@/components/scroll-bars';
import { ThemeButton } from '@/components/theme-button';
import { themeScript } from '@/lib/theme';
import { SITE } from '@/lib/data';

const description = '가끔 쓰는 물건, 사기 전에 동네에서 빌려 보세요. 캠핑용품, 공구, 장난감을 빌려주는 공공기관을 지도에서 찾고 요금과 전화번호를 확인할 수 있어요.';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: '빌릴지도: 사기 전에 동네에서 빌릴 곳 찾기', template: '%s | 빌릴지도' },
  description,
  openGraph: { siteName: '빌릴지도', locale: 'ko_KR', type: 'website', description },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f9f9fc' }, { media: '(prefers-color-scheme: dark)', color: '#16161e' }] };

export default function Layout({ children, guide }: { children: React.ReactNode; guide: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <header className="top wrap">
          <i className="top-glass ds-glass" aria-hidden />
          {/* 고른 조건을 모두 비우도록 새로 연다 */}
          <a href="/" className="brand"><Logo /></a>
          <div className="tools"><ThemeButton /><GuideLink /></div>
        </header>
        <ScrollBars />
        {guide}
        <main id="main" className="wrap">{children}</main>
      </body>
    </html>
  );
}
