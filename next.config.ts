import type { NextConfig } from "next";

const config: NextConfig = {
  // These load native or Node-only code, so they must stay out of the bundle.
  serverExternalPackages: ["@libsql/client", "libsql", "mammoth"],
  devIndicators: false,
  turbopack: { root: __dirname },
};

export default config;
