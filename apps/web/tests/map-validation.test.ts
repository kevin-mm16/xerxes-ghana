import { describe, expect, it } from "vitest";
import { validateMapCollection, mapDataLimits } from "@/utils/map-validation";
import { reconcileMapFeatures } from "@/utils/map-feature-reuse";
import { adaptMapFeature } from "@/services/map-data";

const feature = () => ({
  type: "Feature" as const,
  id: "synthetic-public",
  geometry: { type: "Point" as const, coordinates: [-1.6, 6.7] as [number, number] },
  properties: { featureType: "citizen_observation" as const, layer: "observations" as const,
    title: "Synthetic public test", source: "Synthetic test", status: "approved" },
});
const collection = (item: unknown = feature()) => ({ type: "FeatureCollection", features: [item], truncated: false });

describe("external public map geometry", () => {
  it("accepts points and closed polygons with holes without modifying coordinates", () => {
    const value = collection();
    expect(() => validateMapCollection(value)).not.toThrow();
    const polygon = collection({ ...feature(), geometry: { type: "MultiPolygon", coordinates: [[
      [[-2, 5], [-1, 5], [-1, 6], [-2, 5]],
      [[-1.9, 5.1], [-1.8, 5.1], [-1.8, 5.2], [-1.9, 5.1]],
    ]] } });
    const before = JSON.stringify(polygon);
    validateMapCollection(polygon);
    expect(JSON.stringify(polygon)).toBe(before);
  });
  it.each([
    { type: "Point", coordinates: [NaN, 6] },
    { type: "Point", coordinates: [-1, Infinity] },
    { type: "Point", coordinates: [-181, 6] },
    { type: "Point", coordinates: [-1, 91] },
    { type: "Point", coordinates: [-1, 6, 100] },
    { type: "Polygon", coordinates: [] },
    { type: "Polygon", coordinates: [[[-2, 5], [-1, 5], [-1, 6]]] },
    { type: "Polygon", coordinates: [[[-2, 5], [-1, 5], [-1, 6], [-2, 6]]] },
    { type: "MultiPolygon", coordinates: [[]] },
    { type: "LineString", coordinates: [[-1, 6], [-2, 6]] },
  ])("rejects malformed geometry %j", (geometry) => {
    expect(() => validateMapCollection(collection({ ...feature(), geometry }))).toThrow(/invalid or oversized/);
  });
  it("rejects unsafe source links, unapproved observations, mismatched layers and duplicate ids", () => {
    for (const properties of [{ sourceUrl: "javascript:alert(1)" }, { status: "pending" }, { layer: "boundaries" }, { observedAt: "unknown" }])
      expect(() => validateMapCollection(collection({ ...feature(), properties: { ...feature().properties, ...properties } }))).toThrow();
    expect(() => validateMapCollection({ ...collection(), features: [feature(), feature()] })).toThrow();
  });
  it("bounds feature and vertex budgets before rendering", () => {
    expect(() => validateMapCollection({ ...collection(), features: Array(mapDataLimits.features + 1).fill(feature()) })).toThrow();
    const geometry = { type: "Polygon", coordinates: [Array(mapDataLimits.perFeature + 1).fill([-1, 6])] };
    expect(() => validateMapCollection(collection({ ...feature(), geometry }))).toThrow();
  });
  it.each(["November 20, 2026", "2026-02-30", "2026-13-01", "2026-11-20T25:00:00Z", "2026-11-20T12:00:00", "2026-11-20 12:00:00Z"])("rejects noncanonical or invalid calendar dates %s", (observedAt) => {
    expect(() => validateMapCollection(collection({ ...feature(), properties: { ...feature().properties, observedAt } }))).toThrow();
  });
  it.each(["2024-02-29", "2026-11-20T18:00:00Z", "2025-12-31T23:30:00-02:00", "2026-11-20T18:00:00.123456+00:00"])("accepts canonical dates and timezone-qualified timestamps %s", (observedAt) => {
    expect(() => validateMapCollection(collection({ ...feature(), properties: { ...feature().properties, observedAt } }))).not.toThrow();
  });
  it("validates represented census years independently from archive and observation dates", () => {
    for (const representedYear of [0, 10000, 2021.5, "2021", null]) {
      expect(() => validateMapCollection(collection({ ...feature(), properties: { ...feature().properties, representedYear } }))).toThrow();
    }
    expect(() => validateMapCollection(collection({ ...feature(), properties: { ...feature().properties, representedYear: 2021 } }))).not.toThrow();
  });
});

describe("current response geometry reuse", () => {
  it("reuses identical features, retains geometry for metadata changes, and removes withdrawn records", () => {
    const old = adaptMapFeature(feature());
    const same = adaptMapFeature(feature());
    expect(reconcileMapFeatures([old], [same])[0]).toBe(old);
    const changed = { ...same, properties: { ...same.properties, title: "Updated public title" } };
    const result = reconcileMapFeatures([old], [changed])[0];
    expect(result.properties.title).toBe("Updated public title");
    expect(result.geometry).toBe(old.geometry);
    expect(reconcileMapFeatures([old], [])).toEqual([]);
    const moved = { ...same, geometry: { type: "Point" as const, coordinates: [-1.5, 6.8] as [number, number] } };
    expect(reconcileMapFeatures([old], [moved])[0]).toBe(moved);
  });
});
