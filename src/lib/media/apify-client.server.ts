import { MediaError } from "./types";

const API_URL = "https://api.apify.com/v2";

export function isApifyConfigured(): boolean {
  return Boolean(process.env["APIFY_API_KEY"]?.trim());
}

export async function apifyRequest<T>(
  path: string,
  timeoutMs: number,
  input?: unknown,
): Promise<T> {
  const key = process.env["APIFY_API_KEY"]?.trim();
  if (!key) throw new MediaError("not_downloadable");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: input === undefined ? "GET" : "POST",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${key}`,
        ...(input === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: input === undefined ? null : JSON.stringify(input),
    });
  } catch {
    throw new MediaError("network");
  }

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    console.error(`Apify request failed (HTTP ${response.status})`);
    if (response.status === 429) throw new MediaError("rate_limited");
    throw new MediaError("conversion_failed");
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new MediaError("conversion_failed");
  }
}

export async function runActor<T>(actor: string, input: unknown, timeoutMs: number): Promise<T[]> {
  const items = await apifyRequest<T[]>(
    `/acts/${actor}/run-sync-get-dataset-items`,
    timeoutMs,
    input,
  );
  if (!Array.isArray(items)) throw new MediaError("conversion_failed");
  return items;
}
