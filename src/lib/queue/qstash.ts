import { Client } from "@upstash/qstash";

let client: Client | null = null;

function getQStashClient(): Client {
  if (!client) client = new Client({ token: process.env.QSTASH_TOKEN! });
  return client;
}

function getBaseUrl(): string {
  return process.env.AUTH_URL ?? "http://localhost:4000";
}

export async function publishToRoute(
  path: string,
  body: unknown,
  delaySeconds?: number,
): Promise<void> {
  await getQStashClient().publishJSON({
    url: `${getBaseUrl()}${path}`,
    body,
    ...(delaySeconds ? { delay: delaySeconds } : {}),
  });
}
