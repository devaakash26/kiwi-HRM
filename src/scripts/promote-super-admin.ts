import "reflect-metadata";
import { DataSource } from "typeorm";
import { config } from "dotenv";
import { User, Role } from "../lib/db/entities/User";
import { Company } from "../lib/db/entities/Company";

config({ path: ".env.local" });

const email = process.argv[2];
if (!email) {
  console.error("Usage: npx tsx src/scripts/promote-super-admin.ts <email>");
  process.exit(1);
}

async function main() {
  const ds = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT ?? 6543),
    database: process.env.DB_NAME ?? "postgres",
    username: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    ssl: { rejectUnauthorized: false },
    entities: [User, Company],
    synchronize: false,
    extra: { max: 2 },
  });

  await ds.initialize();
  const repo = ds.getRepository(User);
  const user = await repo.findOne({ where: { email } });

  if (!user) {
    console.error(`❌ No user found with email: ${email}`);
  } else {
    user.role = Role.SUPER_ADMIN;
    await repo.save(user);
    console.log(`✅ ${email} is now SUPER_ADMIN`);
  }

  await ds.destroy();
}

main().catch(console.error);
