import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "typeorm",
    "pg",
    "reflect-metadata",
    "bcryptjs",
    "nodemailer",
    "cloudinary",
    "unpdf",
  ],
  devIndicators: false,
};

export default nextConfig;
