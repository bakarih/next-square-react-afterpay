import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

// Initialises Cloudflare bindings (env vars, KV, etc.) in `next dev`.
// Tree-shaken out of production builds automatically.
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
