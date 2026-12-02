// Polite HTTP helpers for the collector: identifies itself, times out, retries once, spaces requests.

const UA = "Mozilla/5.0 (compatible; CompetitionIndexBot/1.0)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchJson<T>(url: string, init: RequestInit = {}, timeoutMs = 30000): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "user-agent": UA, accept: "application/json", ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      await sleep(2000);
    }
  }
  throw lastErr;
}

/**
 * "dead" only when the page is really gone (404/410, or the domain doesn't resolve).
 * Bot-protection answers (401/403/429) and server hiccups are "unknown": the listing was
 * confirmed open by the source's own API in the same run, so we keep it.
 */
export async function checkLink(url: string, timeoutMs = 15000): Promise<"alive" | "dead" | "unknown"> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { "user-agent": UA },
        signal: AbortSignal.timeout(timeoutMs),
      });
      res.body?.cancel().catch(() => {});
      if (res.status < 400) return "alive";
      if (res.status === 404 || res.status === 410) return "dead";
    } catch (err) {
      const code = (err as { cause?: { code?: string } }).cause?.code;
      if (code === "ENOTFOUND") return "dead";
      // timeouts and resets: try once more, then call it unknown
    }
    await sleep(1500);
  }
  return "unknown";
}

/** Run async work over items with a fixed number of parallel workers. */
export async function mapPool<T, R>(items: T[], workers: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(workers, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}
