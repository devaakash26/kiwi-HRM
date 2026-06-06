import { config } from "dotenv";
config({ path: ".env.local" });
import pg from "pg";

async function main() {
  const client = new pg.Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const res = await client.query(
    `SELECT column_name, data_type FROM information_schema.columns
     WHERE table_name = 'users'
     AND column_name IN ('dateOfBirth','bio','onboardingCompleted','date_of_birth','onboarding_completed','bio')
     ORDER BY column_name`
  );
  console.log("✅ Users new columns:", res.rows);

  const res2 = await client.query(
    `SELECT table_name FROM information_schema.tables WHERE table_name = 'posts'`
  );
  console.log("✅ Posts table exists:", res2.rows.length > 0 ? "YES" : "NO");

  await client.end();
}

main().catch(console.error);
