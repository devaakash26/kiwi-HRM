import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entities/User";
import { Company } from "./entities/Company";
import { Post } from "./entities/Post";
import { AiResumeEvaluation } from "./entities/AiResumeEvaluation";
import { AiResumeBatch } from "./entities/AiResumeBatch";
import { AiResumeBatchItem } from "./entities/AiResumeBatchItem";

declare global {
  // eslint-disable-next-line no-var
  var __typeormDataSource: DataSource | undefined;
}

function createDataSource(): DataSource {
  return new DataSource({
    type: "postgres",
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT!),
    database: process.env.DB_NAME!,
    username: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    ssl: { rejectUnauthorized: false },
    entities: [User, Company, Post, AiResumeEvaluation, AiResumeBatch, AiResumeBatchItem],
    synchronize: process.env.NODE_ENV === "development",
    logging: false,
    extra: {
      max: 2,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    },
  });
}

export async function getDataSource(): Promise<DataSource> {
  if (global.__typeormDataSource?.isInitialized) {
    try {
      // Guard against HMR: entity metadata changes on hot-reload
      global.__typeormDataSource.getMetadata(User);
      global.__typeormDataSource.getMetadata(Company);
      global.__typeormDataSource.getMetadata(Post);
      global.__typeormDataSource.getMetadata(AiResumeEvaluation);
      global.__typeormDataSource.getMetadata(AiResumeBatch);
      global.__typeormDataSource.getMetadata(AiResumeBatchItem);
      // Guard against terminated idle connections: verify the connection is alive
      await global.__typeormDataSource.query("SELECT 1");
      return global.__typeormDataSource;
    } catch {
      await global.__typeormDataSource.destroy().catch(() => {});
      global.__typeormDataSource = undefined;
    }
  }

  const ds = createDataSource();
  await ds.initialize();
  global.__typeormDataSource = ds;
  return ds;
}
