/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bun:sqlite", "node:sqlite"],
  outputFileTracingIncludes: {
    "/api/jp/**/*": ["./data/processed/japanese.sqlite"],
  },
};

export default nextConfig;
