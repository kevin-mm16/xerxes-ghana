import type { IntelligenceFeature, MapLayerKey } from "@/types/intelligence";
import type { MapApiFeature } from "@/types/api";
import { apiRequest } from "./api";
import type { MapBbox } from "@/utils/map-view";
import { safePublicMedia } from "@/utils/public-media";
import { validateMapCollection } from "@/utils/map-validation";

export interface MapFeatureQuery {
  bbox?: MapBbox;
  layers: MapLayerKey[];
  from?: string;
  to?: string;
  before?: string;
}

/** The renderer consumes this domain shape, independent of persistence or inference engines. */
export function adaptMapFeature(feature: MapApiFeature): IntelligenceFeature {
  const p = feature.properties;
  return {
    id: feature.id,
    type: p.featureType,
    geometry: feature.geometry,
    observedAt: p.observedAt,
    properties: {
      title: p.title,
      layer: p.layer,
      source: p.source,
      summary: p.summary,
      status: p.status === "approved" ? "Verified" : undefined,
      coverageCode: p.code,
      isDemo: p.isDemo,
      publicLabel: p.publicLabel,
      observationId: p.observationId,
      precisionLevel: p.precisionLevel,
      modelVersion: p.modelVersion,
      confidence: p.confidence,
      inferenceTimestamp: p.inferenceTimestamp,
      sourceImagery: p.sourceImagery,
      reviewState: p.reviewState,
      sourceUrl: p.sourceUrl,
      datasetVersion: p.datasetVersion,
      boundaryLevel: p.boundaryLevel,
      licenseNote: p.licenseNote,
      region: p.region,
      sourceDate: p.sourceDate,
      representedYear: p.representedYear,
      media:
        p.status === "approved" &&
        p.layer === "observations" &&
        (p.featureType === "citizen_observation" ||
          p.featureType === "approved_video")
          ? safePublicMedia(p.media)
          : undefined,
    },
  };
}
export async function getMapFeatures(
  signal?: AbortSignal,
  query: MapFeatureQuery | MapLayerKey | "all" = "all",
) {
  const { bbox, layers, from, to, before } =
    typeof query === "string"
      ? {
          bbox: [-3.5, 4.3, 1.5, 11.3],
          layers:
            query === "all"
              ? ["coverage", "observations", "ai", "satellite", "boundaries"]
              : [query],
        }
      : query;
  if (!layers.length) return { features: [], truncated: false };
  const parameters = new URLSearchParams();
  if (bbox) parameters.set("bbox", bbox.join(","));
  parameters.set("layers", layers.join(","));
  if (from) parameters.set("from", from);
  if (to) parameters.set("to", to);
  if (before) parameters.set("before", before);
  const collection = await apiRequest<unknown>(
    `/map/features?${parameters.toString().replaceAll("%2C", ",")}`,
    { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : undefined },
  );
  validateMapCollection(collection);
  return {
    features: collection.features.map(adaptMapFeature),
    truncated: collection.truncated,
  };
}
