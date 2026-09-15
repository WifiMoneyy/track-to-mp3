import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { parseLink } from "./parse";
import { MediaError, type AnalyzeResult, type MediaErrorCode } from "./types";

export type AnalyzeResponse =
  | { ok: true; result: AnalyzeResult }
  | { ok: false; code: MediaErrorCode; detail?: string };

const inputSchema = z.object({ url: z.string().min(1).max(2048) });

// Simple in-memory limiter, per instance. Enough to blunt abusive bursts.
const hits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

export const analyzeLink = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<AnalyzeResponse> => {
    const ip =
      getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anonymous";
    if (rateLimited(ip)) return { ok: false, code: "rate_limited" };

    const link = parseLink(data.url);
    if (!link) {
      const looksLikeUrl = /^(https?:\/\/)?[^\s]+\.[^\s]+/i.test(data.url.trim());
      return { ok: false, code: looksLikeUrl ? "unsupported_source" : "invalid_url" };
    }

    try {
      const { resolveLink } = await import("./providers.server");
      const result = await resolveLink(link);
      return { ok: true, result };
    } catch (error) {
      if (error instanceof MediaError) {
        return error.message !== error.code
          ? { ok: false, code: error.code, detail: error.message }
          : { ok: false, code: error.code };
      }
      console.error("analyzeLink failed", error);
      return { ok: false, code: "network" };
    }
  });
