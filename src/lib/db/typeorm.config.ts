/**
 * TypeORM CLI data-source.
 * Used only by the `typeorm` CLI (migrations:generate, migrations:run, etc.).
 * Never imported by the Next.js app directly.
 *
 * Run via:
 *   npm run db:migration:generate -- src/lib/db/migrations/<MigrationName>
 *   npm run db:migration:run
 *   npm run db:migration:revert
 */
import "reflect-metadata";
import { DataSource } from "typeorm";
import { config } from "dotenv";
import { User } from "./entities/User";
import { Company } from "./entities/Company";
import { Post } from "./entities/Post";
import { AiResumeEvaluation } from "./entities/AiResumeEvaluation";
import { AiResumeBatch } from "./entities/AiResumeBatch";
import { AiResumeBatchItem } from "./entities/AiResumeBatchItem";

// Load .env.local when running CLI outside Next.js
config({ path: ".env.local" });

const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST!,
  port: Number(process.env.DB_PORT ?? 6543),
  database: process.env.DB_NAME ?? "postgres",
  username: process.env.DB_USER!,
  password: process.env.DB_PASSWORD!,
  ssl: { rejectUnauthorized: false },
  entities: [User, Company, Post, AiResumeEvaluation, AiResumeBatch, AiResumeBatchItem],
  migrations: ["src/lib/db/migrations/*.ts"],
  // NEVER enable synchronize in the CLI config
  synchronize: false,
  logging: true,
  extra: { max: 2 },
});

export default AppDataSource;
