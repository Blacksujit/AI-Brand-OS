const { securityHeaders } = require("./securityHeaders.js");

// Netlify sets CONTEXT only while building ("production", "branch-deploy", "deploy-preview"); functions do not see it
// at runtime, so it is inlined here. lib/config/stage.ts treats anything but "production" as staging (ADR-029-1).
const deployContext = (process.env.CONTEXT || "").trim();
const isProduction = deployContext === "production";

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { DEPLOY_CONTEXT: deployContext },
  output: process.env.NO_STANDALONE ? undefined : "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async headers() {
    // Staging and previews must not be indexed next to the real site.
    const noindex = isProduction ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [{ source: "/:path*", headers: [...securityHeaders(), ...noindex] }];
  },
  async redirects() {
    // The old BrandOS landing page was retired; keep its links working.
    return [{ source: "/landing", destination: "/", permanent: true }];
  },
};

module.exports = nextConfig;
