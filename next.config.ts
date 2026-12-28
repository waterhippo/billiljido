import type { NextConfig } from 'next';

// 개발 서버만 eval을 쓴다. 인라인 스크립트는 Next.js와 밝기 설정(lib/theme.ts)이 쓴다
const script = `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`;
const config: NextConfig = {
  turbopack: { root: __dirname },
  poweredByHeader: false,
  outputFileTracingIncludes: { '/**': ['./assets/*.otf', './public/brand/*.svg'] },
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
