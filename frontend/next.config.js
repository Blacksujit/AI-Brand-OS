/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NO_STANDALONE ? undefined : "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async redirects() {
    // The old BrandOS landing page was retired; keep its links working.
    return [{ source: "/landing", destination: "/", permanent: true }];
  },
};

module.exports = nextConfig;
