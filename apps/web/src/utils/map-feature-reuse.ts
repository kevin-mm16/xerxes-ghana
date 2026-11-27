import type { IntelligenceFeature } from "@/types/intelligence";

/** Only reconcile against the current response, never retain omitted public data. */
export function reconcileMapFeatures(previous: IntelligenceFeature[], next: IntelligenceFeature[]) {
  const current = new Map(previous.map((feature) => [feature.id, feature]));
  return next.map((feature) => {
    const old = current.get(feature.id);
    if (!old || JSON.stringify(old.geometry) !== JSON.stringify(feature.geometry)) return feature;
    if (old.type === feature.type && old.observedAt === feature.observedAt &&
        JSON.stringify(old.properties) === JSON.stringify(feature.properties)) return old;
    return { ...feature, geometry: old.geometry };
  });
}
