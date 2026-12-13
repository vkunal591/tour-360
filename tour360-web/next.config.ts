import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const createNextConfig = (phase: string): NextConfig => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next' : '.next-prod',
  reactStrictMode: true,
  transpilePackages: ['@tour360/shared-contracts'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
});

export default createNextConfig;
