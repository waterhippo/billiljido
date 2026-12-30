import { existsSync } from 'node:fs';
import type { NextConfig } from 'next';

// 개발 서버만 eval을 쓴다. 인라인 스크립트는 Next.js가 쓴다
const script = `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`;
const config: NextConfig = {
  turbopack: { root: __dirname },
  poweredByHeader: false,
  // 공유누리 물건 사진은 작게 줄여 상세에서만 보여 준다. 다른 주소의 사진은 받지 않는다
  images: { remotePatterns: [{ protocol: 'https', hostname: 'www.eshare.go.kr', pathname: '/UserPortal/Upv/*/fileDetail.do', search: '?file_sn=1' }], imageSizes: [96, 192], deviceSizes: [384], minimumCacheTTL: 2592000 },
  // GenRank.com 공식 로고 파일을 넣으면 대화방 프로필에 쓴다. 없으면 이름 첫 글자를 쓴다
  env: { NEXT_PUBLIC_GENRANK_LOGO: existsSync('public/brand/genrank.svg') ? '/brand/genrank.svg' : '' },
  outputFileTracingIncludes: { '/**': ['./assets/*.otf', './public/brand/*.svg'] },
  // 없앤 화면(전체 지도, 내 준비물)은 처음 화면으로
  redirects: async () => ['/map', '/card'].map((source) => ({ source, destination: '/', permanent: false })),
  headers: async () => [{
    source: '/(.*)',
    headers: [
      { key: 'Content-Security-Policy', value: `default-src 'self'; ${script}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=()' },
    ],
  }],
};
export default config;
