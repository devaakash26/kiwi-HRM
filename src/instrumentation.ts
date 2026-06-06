/**
 * Next.js instrumentation hook — runs once before any route handler on the server.
 * Importing reflect-metadata here AND in each entity file guarantees TypeORM
 * decorator metadata is registered regardless of module evaluation order.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("reflect-metadata");
    // Eagerly initialize the DataSource so entities are registered
    // before the first request hits any route handler
    const { getDataSource } = await import("@/lib/db/data-source");
    await getDataSource().catch(console.error);
  }
}
