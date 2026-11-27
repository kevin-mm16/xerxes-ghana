// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "../app/api/imagery/[period]/[z]/[x]/[y]/route";
import type { DatedTileParams } from "@/services/dated-imagery-proxy";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const tile = { period: "2026-01-01", z: "7", x: "63", y: "61" };
const context = (params: DatedTileParams = tile) => ({ params: Promise.resolve(params) });
const request = (query = "", signal?: AbortSignal) => new Request(`http://localhost/api/imagery/2026-01-01/7/63/61${query}`, {
  signal, headers: { Cookie: "PRIVATE_COOKIE", Authorization: "Bearer PRIVATE_TOKEN" },
});

// A complete Pillow-generated transparent synthetic PNG, never geographic evidence.
function png(width = 256, height = 256) {
  const bytes = new Uint8Array(Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAABFUlEQVR42u3BMQEAAADCoPVP7WsIoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAMBPAAB2ClDBAAAAABJRU5ErkJggg==",
    "base64",
  ));
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  return bytes;
}
const response = (body = png(), headers: Record<string, string> = {}) => new Response(body, {
  headers: { "Content-Type": "image/png", "Set-Cookie": "PRIVATE_UPSTREAM_COOKIE", ...headers },
});

it("serves the exact PNG from a fixed WMS XYZ request without forwarding credentials or private headers", async () => {
  const upstream = vi.fn().mockResolvedValue(response());
  vi.stubGlobal("fetch", upstream);
  const result = await GET(request(), context());
  expect(result.status).toBe(200);
  expect(new Uint8Array(await result.arrayBuffer())).toEqual(png());
  expect(result.headers.get("content-type")).toBe("image/png");
  expect(result.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
  expect(result.headers.get("x-imagery-period")).toBe("2026-01-01");
  expect(result.headers.get("x-imagery-period-end-exclusive")).toBe("2026-07-01T00:00:00.000Z");
  expect(result.headers.has("set-cookie")).toBe(false);
  const [url, options] = upstream.mock.calls[0];
  const source = new URL(url);
  expect(source.origin + source.pathname).toBe("https://ows.digitalearth.africa/wms");
  expect(source.searchParams.get("time")).toBe("2026-01-01");
  expect(source.searchParams.get("layers")).toBe("gm_s2_semiannual");
  expect(source.searchParams.get("styles")).toBe("simple_rgb");
  expect(source.searchParams.get("crs")).toBe("EPSG:3857");
  const bbox = source.searchParams.get("bbox")!.split(",").map(Number);
  [-313086.06785608, 626172.13571217, 0, 939258.203568246].forEach((coordinate, index) => expect(bbox[index]).toBeCloseTo(coordinate, 5));
  expect(options).toMatchObject({ headers: { Accept: "image/png" }, credentials: "omit", redirect: "error", cache: "no-store" });
  expect(JSON.stringify(options)).not.toContain("PRIVATE");
});

it.each([
  { z: "6", x: "31", y: "30" },
  { z: "14", x: "8146", y: "7829" },
])("accepts Ghana display tiles at the supported native zoom endpoints: %o", async (patch) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response()));
  expect((await GET(request(), context({ ...tile, ...patch }))).status).toBe(200);
});

it.each([
  { period: "2026-07-01" }, { period: "2016-01-01" }, { period: "2026-01-02" },
  { z: "5" }, { z: "15" }, { z: "07" }, { z: "7.0" },
  { x: "-1" }, { x: "1e2" }, { x: "128" }, { y: "128" }, { y: "NaN" },
  { x: "0", y: "0" }, { period: "https://private.invalid" },
])("rejects unsupported periods, noncanonical XYZ or tiles outside the Ghana display frame: %o", async (patch) => {
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  const result = await GET(request(), context({ ...tile, ...patch }));
  expect(result.status).toBe(400);
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(upstream).not.toHaveBeenCalled();
});

it("rejects an advertised period until its six-month window has completed", async () => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-06-30T23:59:59Z"));
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  expect((await GET(request(), context())).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});

it("rejects client query parameters instead of accepting WMS options or arbitrary URLs", async () => {
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  expect((await GET(request("?url=https://private.invalid&layers=other"), context())).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});

it.each([
  () => new Response("PRIVATE_UPSTREAM_HTML", { status: 403, headers: { "Content-Type": "text/html" } }),
  () => new Response(null, { status: 302, headers: { Location: "https://private.invalid" } }),
  () => response(png(), { "Content-Type": "text/html" }),
  () => response(new Uint8Array(33)),
  () => response(png().slice(0, 33)),
  () => response(png().slice(0, -12)),
  () => response(new Uint8Array([...png().slice(0, 33), ...png().slice(-12)])),
  () => response(new Uint8Array([...png(), 0])),
  () => { const corrupt = png(); corrupt[50] ^= 1; return response(corrupt); },
  () => { const corrupt = png(); new DataView(corrupt.buffer).setUint32(33, 0xffffffff); return response(corrupt); },
  () => response(png(512, 256)),
  () => response(png(), { "Content-Length": "2097153" }),
])("withholds upstream errors, wrong types, invalid PNGs and oversized responses", async (createResponse) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createResponse()));
  const result = await GET(request(), context());
  expect(result.status).toBe(502);
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(result.headers.has("set-cookie")).toBe(false);
  expect(await result.text()).not.toContain("PRIVATE");
});

it("enforces the streamed body budget even when Content-Length is absent", async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(2097153)); }, cancel });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(stream, { headers: { "Content-Type": "image/png" } })));
  const result = await GET(request(), context());
  expect(result.status).toBe(502);
  expect(cancel).toHaveBeenCalledOnce();
});

it("aborts the upstream after 30 seconds and returns an uncached timeout", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn((_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener("abort", () => reject(new Error("aborted"))))));
  const pending = GET(request(), context());
  await vi.advanceTimersByTimeAsync(30_000);
  const result = await pending;
  expect(result.status).toBe(504);
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(result.headers.get("x-imagery-failure")).toBe("upstream-timeout");
});

it("retains the deadline while an upstream PNG body is stalled after its headers arrive", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn((_url, options) => Promise.resolve(new Response(new ReadableStream({
    start(controller) { options.signal.addEventListener("abort", () => controller.error(new Error("body aborted"))); },
  }), { headers: { "Content-Type": "image/png" } }))));
  const pending = GET(request(), context());
  await vi.advanceTimersByTimeAsync(30_000);
  expect((await pending).status).toBe(504);
});

it("does not start a source fetch for an already cancelled client request", async () => {
  const abort = new AbortController();
  abort.abort();
  const upstream = vi.fn();
  vi.stubGlobal("fetch", upstream);
  expect((await GET(request("", abort.signal), context())).status).toBe(408);
  expect(upstream).not.toHaveBeenCalled();
});

it("stops an upstream fetch on client abort and never caches the cancelled response", async () => {
  const abort = new AbortController();
  let started!: () => void;
  const ready = new Promise<void>((resolve) => { started = resolve; });
  vi.stubGlobal("fetch", vi.fn((_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(new Error("aborted")));
    started();
  })));
  const pending = GET(request("", abort.signal), context());
  await ready;
  abort.abort();
  const result = await pending;
  expect(result.status).toBe(408);
  expect(result.headers.get("cache-control")).toBe("no-store");
});
