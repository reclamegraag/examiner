import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Uniek per build, zodat de service worker na een deploy wordt ververst.
    NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_DEPLOYMENT_ID ?? Date.now().toString(36),
  },
};

export default nextConfig;
