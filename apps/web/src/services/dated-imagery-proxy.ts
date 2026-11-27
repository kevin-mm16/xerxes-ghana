import { imageryCatalogVerifiedAt, satelliteForPeriod } from "@/services/imagery";
import { ghanaViewBounds } from "@/utils/map-view";

export interface DatedTileParams {
  period: string;
  z: string;
  x: string;
  y: string;
}

const endpoint = "https://ows.digitalearth.africa/wms";
const halfWorld = 20037508.342789244;
const byteLimit = 2 * 1024 * 1024;
const timeoutMs = 30_000;
const tilePadding = 5;
const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const crcTable = Uint32Array.from(Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
}));

function validPngChunks(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let imageBytes = 0;
  let seenImage = false;
  let imageEnded = false;
  while (offset + 12 <= bytes.byteLength) {
    const length = view.getUint32(offset);
    const end = offset + length + 12;
    if (end > bytes.byteLength) return false;
    const type = String.fromCharCode(...bytes.slice(offset + 4, offset + 8));
    if (!/^[A-Za-z]{4}$/.test(type) || (offset === 8 ? type !== "IHDR" || length !== 13 : type === "IHDR")) return false;
    let crc = 0xffffffff;
    for (let index = offset + 4; index < end - 4; index++) crc = crcTable[(crc ^ bytes[index]) & 255] ^ (crc >>> 8);
    if (((crc ^ 0xffffffff) >>> 0) !== view.getUint32(end - 4)) return false;
    if (type === "IDAT") {
      if (imageEnded) return false;
      seenImage = true;
      imageBytes += length;
    } else if (seenImage) imageEnded = true;
    if (type === "IEND") return length === 0 && imageBytes > 0 && end === bytes.byteLength;
    if (type[0] === type[0].toUpperCase() && !["IHDR", "PLTE", "IDAT"].includes(type)) return false;
    offset = end;
  }
  return false;
}

function failure(status: number, reason: string) {
  return Response.json(
    { detail: status === 400 ? "Invalid dated imagery tile." : "Dated imagery is unavailable. Please retry." },
    { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Imagery-Failure": reason } },
  );
}

function sourceForTile(params: DatedTileParams) {
  const period = satelliteForPeriod(params.period);
  if (!period || !Number.isFinite(Date.parse(period.before)) || Date.parse(period.before) > Date.now()) return;
  if (![params.z, params.x, params.y].every((part) => /^(0|[1-9]\d{0,4})$/.test(part))) return;
  const [z, x, y] = [params.z, params.x, params.y].map(Number);
  const count = 2 ** z;
  if (z < 6 || z > 14 || x >= count || y >= count) return;
  const [[south, west], [north, east]] = ghanaViewBounds;
  const tileX = (longitude: number) => (longitude + 180) / 360 * count;
  const tileY = (latitude: number) => (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * count;
  // A display frame with viewport padding, never a legal or operational boundary.
  if (x < Math.floor(tileX(west)) - tilePadding || x > Math.floor(tileX(east)) + tilePadding ||
      y < Math.floor(tileY(north)) - tilePadding || y > Math.floor(tileY(south)) + tilePadding) return;
  const span = 2 * halfWorld / count;
  const left = -halfWorld + x * span;
  const top = halfWorld - y * span;
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    service: "WMS", request: "GetMap", version: "1.3.0",
    layers: "gm_s2_semiannual", styles: "simple_rgb", time: period.date,
    crs: "EPSG:3857", bbox: [left, top - span, left + span, top].join(","),
    width: "256", height: "256", format: "image/png",
  }).toString();
  return { url, period };
}

async function boundedPng(upstream: Response) {
  const declaredLength = upstream.headers.get("content-length");
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > byteLimit)) {
    await upstream.body?.cancel();
    throw new Error("Invalid response size");
  }
  const reader = upstream.body?.getReader();
  if (!reader) throw new Error("Missing PNG body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > byteLimit) {
        await reader.cancel();
        throw new Error("Response size exceeded");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const view = new DataView(bytes.buffer);
  if (size < 33 || pngSignature.some((value, index) => bytes[index] !== value) ||
      view.getUint32(8) !== 13 || String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR" ||
      view.getUint32(16) !== 256 || view.getUint32(20) !== 256 || !validPngChunks(bytes)) throw new Error("Invalid PNG structure or integrity");
  return bytes;
}

/** Fixed public display source only; incoming cookies, credentials and query strings never reach it. */
export async function datedImageryResponse(request: Request, params: DatedTileParams) {
  if (new URL(request.url).search || request.method !== "GET") return failure(400, "invalid-request");
  const source = sourceForTile(params);
  if (!source) return failure(400, "invalid-tile-or-period");
  if (request.signal.aborted) return failure(408, "request-aborted");
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), timeoutMs);
  const signal = AbortSignal.any([request.signal, timeout.signal]);
  try {
    const upstream = await fetch(source.url, {
      method: "GET", headers: { Accept: "image/png" }, credentials: "omit",
      redirect: "error", cache: "no-store", signal,
    });
    if (upstream.status !== 200 || upstream.redirected ||
        upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "image/png") {
      await upstream.body?.cancel();
      return failure(502, "upstream-response");
    }
    const bytes = await boundedPng(upstream);
    if (signal.aborted) throw new Error("Request aborted");
    return new Response(bytes, { headers: {
      "Content-Type": "image/png", "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=300, s-maxage=300", "X-Content-Type-Options": "nosniff",
      "X-Imagery-Provider": "deafrica", "X-Imagery-Product": "gm_s2_semiannual",
      "X-Imagery-Period": source.period.date, "X-Imagery-Period-End-Exclusive": source.period.before,
      "X-Imagery-Catalog-Verified-At": imageryCatalogVerifiedAt,
    } });
  } catch {
    if (request.signal.aborted) return failure(408, "request-aborted");
    return timeout.signal.aborted ? failure(504, "upstream-timeout") : failure(502, "upstream-unavailable-or-invalid");
  } finally {
    clearTimeout(timer);
  }
}
