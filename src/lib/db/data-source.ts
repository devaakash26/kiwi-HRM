import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entities/User";
import { Company } from "./entities/Company";
import { Post } from "./entities/Post";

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
    entities: [User, Company, Post],
    synchronize: process.env.NODE_ENV === "development",
    logging: false,
    extra: { max: 2 },
  });
}

export async function getDataSource(): Promise<DataSource> {
  if (global.__typeormDataSource?.isInitialized) {
    // Guard against Turbopack HMR: entity class objects change on hot-reload.
    // If the current User class is no longer registered, destroy and reinit.
    try {
      global.__typeormDataSource.getMetadata(User);
      global.__typeormDataSource.getMetadata(Company);
      global.__typeormDataSource.getMetadata(Post);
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
