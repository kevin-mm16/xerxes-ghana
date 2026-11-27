import type { MapFeatureCollection } from "@/types/api";

// Match the API's maximum feature limit. Vertex budgets bound renderer work;
// they do not simplify, repair or otherwise alter the supplied geography.
export const mapDataLimits = { features: 1000, vertices: 500_000, perFeature: 100_000 };
const featureLayers: Record<string, string> = {
  administrative_boundary: "boundaries",
  coverage_region: "coverage",
  citizen_observation: "observations",
  approved_video: "observations",
  ai_candidate: "ai",
  satellite_change: "satellite",
};
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown) => typeof value === "string" && value.length <= 20_000;
const isoDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/.test(value)) return false;
  const calendarDate = value.slice(0, 10);
  const day = new Date(`${calendarDate}T00:00:00.000Z`);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === calendarDate &&
    Number.isFinite(Date.parse(value));
};

export function validateMapCollection(value: unknown): asserts value is MapFeatureCollection {
  function invalid(): never {
    throw new Error("The map service returned invalid or oversized public geography.");
  }
  if (!record(value) || value.type !== "FeatureCollection" ||
      !Array.isArray(value.features) || value.features.length > mapDataLimits.features ||
      typeof value.truncated !== "boolean") invalid();
  let vertices = 0;
  const ids = new Set<string>();
  for (const feature of value.features) {
    const before = vertices;
    function point(value: unknown): value is [number, number] {
      vertices++;
      return vertices <= mapDataLimits.vertices && vertices - before <= mapDataLimits.perFeature &&
        Array.isArray(value) && value.length === 2 &&
        typeof value[0] === "number" && Number.isFinite(value[0]) && Math.abs(value[0]) <= 180 &&
        typeof value[1] === "number" && Number.isFinite(value[1]) && Math.abs(value[1]) <= 90;
    }
    function ring(value: unknown) {
      if (!Array.isArray(value) || value.length < 4 || !value.every(point)) return false;
      const first = value[0];
      const last = value[value.length - 1];
      return first[0] === last[0] && first[1] === last[1];
    }
    function polygon(value: unknown) {
      return Array.isArray(value) && value.length > 0 && value.every(ring);
    }
    if (!record(feature) || feature.type !== "Feature" || !text(feature.id) ||
        !feature.id || ids.has(feature.id as string) || !record(feature.geometry) ||
        !record(feature.properties)) invalid();
    ids.add(feature.id as string);
    const g = feature.geometry;
    if (!(g.type === "Point" ? point(g.coordinates) :
          g.type === "Polygon" ? polygon(g.coordinates) :
          g.type === "MultiPolygon" && Array.isArray(g.coordinates) &&
          g.coordinates.length > 0 && g.coordinates.every(polygon))) invalid();
    const p = feature.properties;
    if (typeof p.featureType !== "string" ||
        !Object.hasOwn(featureLayers, p.featureType) || featureLayers[p.featureType] !== p.layer ||
        !text(p.title) || !text(p.source)) invalid();
    if (p.layer === "observations" && p.status !== "approved") invalid();
    for (const key of ["summary", "code", "status", "publicLabel", "precisionLevel", "observedAt",
      "observationId", "modelVersion", "inferenceTimestamp", "reviewState", "sourceUrl",
      "datasetVersion", "boundaryLevel", "licenseNote", "region", "sourceDate"]) {
      if (p[key] !== undefined && p[key] !== null && !text(p[key])) invalid();
    }
    for (const key of ["observedAt", "inferenceTimestamp", "sourceDate"]) {
      if (typeof p[key] === "string" && !isoDate(p[key])) invalid();
    }
    if (p.sourceUrl !== undefined && p.sourceUrl !== null) {
      try {
        if (!["https:", "http:"].includes(new URL(p.sourceUrl as string).protocol)) invalid();
      } catch { invalid(); }
    }
    if (p.confidence !== undefined && (typeof p.confidence !== "number" ||
        !Number.isFinite(p.confidence) || p.confidence < 0 || p.confidence > 1)) invalid();
    if (p.isDemo !== undefined && typeof p.isDemo !== "boolean") invalid();
    if (p.representedYear !== undefined &&
        (typeof p.representedYear !== "number" || !Number.isInteger(p.representedYear) ||
          p.representedYear < 1 || p.representedYear > 9999)) invalid();
    if (p.sourceImagery !== undefined && (!Array.isArray(p.sourceImagery) ||
        p.sourceImagery.length > 100 || !p.sourceImagery.every(text))) invalid();
  }
}
