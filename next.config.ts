import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/expense-tracker-ai",
  assetPrefix: "/expense-tracker-ai",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
