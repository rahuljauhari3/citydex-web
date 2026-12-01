import type { NextConfig } from "next";

/**
 * The browser calls the API on this site's own origin (/api/...), and Next.js
 * forwards those requests to the Express server. That keeps the session cookie
 * first-party on the Vercel domain, so browsers that block third-party cookies
 * (Safari, incognito windows) still stay signed in.
 */
const API_SERVER = (process.env.NEXT_PUBLIC_HTTP_SERVER || "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_SERVER}/api/:path*` }];
  },
};

export default nextConfig;
