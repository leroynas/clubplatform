import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mail-libraries draaien alleen server-side; niet bundelen.
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer"],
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
