import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  rewrites: async () => [{ source: '/', destination: '/index.html' }],
  // addresses from the first Next.js version
  redirects: async () => ['/login', '/i/:path*'].map((source) => ({ source, destination: '/', permanent: false })),
};

export default config;
