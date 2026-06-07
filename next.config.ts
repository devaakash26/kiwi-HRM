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
  // TypeORM derives each entity's internal name from its JS class name (e.g. "User", "Company").
  // Server minification renames classes to short identifiers like "s", which can collide across
  // different entities and break TypeORM's relation dependency sort ("Cyclic dependency: \"s\"").
  experimental: {
    serverMinification: false,
  },
  devIndicators: false,
};

export default nextConfig;
