import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "../app/api/v1/[...path]/route";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("preserves the exact map period query through the public proxy without forwarding client credentials", async () => {
  vi.stubEnv("API_INTERNAL_URL", "http://api.internal.test");
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ type: "FeatureCollection", features: [], truncated: false }), { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  const query = new URLSearchParams({ layers: "observations", from: "2026-01-01T00:00:00.000Z", before: "2026-07-01T00:00:00.000Z" });
  const response = await GET(new NextRequest(`http://localhost:3000/api/v1/map/features?${query}`, { headers: { Cookie: "private-cookie", Authorization: "private-authorization" } }), { params: Promise.resolve({ path: ["map", "features"] }) });
  expect(response.status).toBe(200);
  const forwarded = new URL(fetch.mock.calls[0][0]);
  expect(forwarded.searchParams.get("before")).toBe("2026-07-01T00:00:00.000Z");
  expect(forwarded.searchParams.has("to")).toBe(false);
  expect(fetch.mock.calls[0][1].headers).toEqual({ "Content-Type": "application/json" });
});
