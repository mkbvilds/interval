import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server bundle the Mac app ships (see ../desktop).
  output: "standalone",
  // Native/WASM database drivers must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
