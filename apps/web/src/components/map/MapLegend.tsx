import type { MapLayerState } from "@/types/intelligence";
import { districtMinimumZoom } from "@/utils/map-view";

export function MapLegend({ layers, zoom }: { layers: MapLayerState; zoom: number }) {
  return (
    <div className="space-y-4 text-xs leading-5 text-muted">
      <p>Satellite reference imagery. Acquisition dates vary; this is not a live feed.</p>
      {layers.boundaries && <p><span aria-hidden="true" className="mr-2 inline-block w-6 border-t border-[#c7b998] align-middle" />GSS 2021 census districts{zoom < districtMinimumZoom ? ` · load from zoom ${districtMinimumZoom}` : ""}. Reference geography, not mining concessions or surveyed town boundaries.</p>}
      {layers.coverage && <p><span aria-hidden="true" className="mr-2 inline-block w-6 border-t border-[#7ba88c] align-middle" />Demonstration monitoring areas. Separate from administrative geography.</p>}
      {layers.observations && <p><span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#346c55] ring-1 ring-forest-800" />Human-reviewed public observations. Public locations may be generalized; review does not establish illegal mining.</p>}
      <p>The subdued country outline represents 2007 display geography. It is not a current legal boundary or a monitoring geofence.</p>
      <p>Concessions, verified disturbance footprints and model analysis are unavailable. Observation dates filter records, not satellite imagery.</p>
    </div>
  );
}
