/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bun:sqlite", "node:sqlite"],
  outputFileTracingIncludes: {
    "/api/jp/**": ["./data/processed/japanese.sqlite.gz"],
  },
  outputFileTracingExcludes: {
    "/api/jp/**": ["./data/processed/japanese.sqlite", "./data/processed/learner.sqlite"],
  },
};

export default nextConfig;
