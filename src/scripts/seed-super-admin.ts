/**
 * Run: npx tsx src/scripts/seed-super-admin.ts
 * Creates a SUPER_ADMIN user if none exists.
 */
import "reflect-metadata";
import { DataSource } from "typeorm";
import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { User, Role, UserStatus } from "../lib/db/entities/User";
import { Company } from "../lib/db/entities/Company";

config({ path: ".env.local" });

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

async function main() {
  await ds.initialize();
  const userRepo = ds.getRepository(User);

  const email = process.env.SUPER_ADMIN_EMAIL ?? "admin@kiwihr.dev";
  const password = process.env.SUPER_ADMIN_PASSWORD ?? "SuperAdmin@2024!";

  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    console.log(`ℹ️  Super admin already exists: ${email}`);
    await ds.destroy();
    return;
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = userRepo.create({
    name: "Super Admin",
    email,
    password: hashed,
    role: Role.SUPER_ADMIN,
    status: UserStatus.ACTIVE,
    isActive: true,
    googleId: null,
    image: null,
    phone: null,
    designation: "Super Administrator",
    companyId: null,
  });

  await userRepo.save(user);
  console.log(`✅ Super admin created:`);
  console.log(`   Email:    ${email}`);
  console.log(`   Password: ${password}`);
  console.log(`   ID:       ${user.id}`);
  console.log(`\n⚠️  Change this password after first login!`);

  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
