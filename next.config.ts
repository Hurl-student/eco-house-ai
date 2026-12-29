import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  turbopack: { root: __dirname },
};
export default config;
