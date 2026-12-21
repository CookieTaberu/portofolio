/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bun:sqlite", "node:sqlite"],
  outputFileTracingIncludes: {
    "/api/jp/**": ["./data/processed/japanese.sqlite"],
  },
  outputFileTracingExcludes: {
    "/api/jp/**": ["./data/processed/learner.sqlite*", "./data/processed/*.gz"],
  },
};

export default nextConfig;
