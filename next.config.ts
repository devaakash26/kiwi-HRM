import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "typeorm",
    "pg",
    "reflect-metadata",
    "bcryptjs",
    "nodemailer",
    "cloudinary",
    "pdf-parse",
    "pdfjs-dist",
  ],
  devIndicators: false,
};

export default nextConfig;
