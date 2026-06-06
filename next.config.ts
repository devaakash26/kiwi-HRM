import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "typeorm",
    "pg",
    "reflect-metadata",
    "bcryptjs",
    "nodemailer",
    "cloudinary",
  ],
  devIndicators: false,
};

export default nextConfig;
