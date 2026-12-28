import type { NextConfig } from 'next';
const config: NextConfig = {
  turbopack: { root: __dirname },
  poweredByHeader: false,
  outputFileTracingIncludes: { '/**': ['./assets/*.otf', './public/brand/*.svg'] },
};
export default config;
