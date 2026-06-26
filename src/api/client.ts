// Static demo client.
//
// This build has NO backend. Every "API" call is served from static JSON/asset
// files bundled under `public/demo/` (see `endpoints.ts`). There is no axios and
// no network egress — the app is fully self-contained for Azure Static Web Apps.

/** Base path for the bundled demo assets, honouring Vite's deploy base URL. */
const BASE = `${import.meta.env.BASE_URL}demo/`.replace(/([^:]\/)\/+/g, "$1");

/** Fetch and parse a bundled demo JSON file (e.g. `dashboard`, `history`). */
export async function fetchDemoJson<T>(name: string): Promise<T> {
  const res = await fetch(`${BASE}${name}.json`, { cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`Demo data "${name}" is unavailable (${res.status}).`);
  }
  return (await res.json()) as T;
}

/** Resolve the URL of a bundled demo asset (xlsx / hyper / twb / twbx). */
export function demoAssetUrl(filename: string): string {
  return `${BASE}${filename}`;
}

/** Extract a human-readable message from an error (kept API-compatible). */
export function apiError(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string" && msg) return msg;
  }
  return error instanceof Error ? error.message : "Unexpected error";
}
