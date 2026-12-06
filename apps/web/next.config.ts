import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
  transpilePackages: ["@truthcall/shared", "@truthcall/db", "@truthcall/api"]
};

export default nextConfig;
