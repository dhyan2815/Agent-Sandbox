import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // card previews are the repo's own HTML pages: sealed even when opened directly
  headers: async () => [{ source: '/previews/:path*', headers: [{ key: 'Content-Security-Policy', value: 'sandbox allow-scripts' }] }],
};

export default config;
