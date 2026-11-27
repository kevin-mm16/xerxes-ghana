"use client";

import { useEffect, useState } from "react";
import { TileLayer } from "react-leaflet";
import { EarthBaseLayer, type TileImageryStatus } from "./EarthBaseLayer";
import { MapSourceStatus } from "./MapSourceStatus";
import { placeLabels, satelliteForPeriod, type ImagerySelection } from "@/services/imagery";

interface SatelliteLayerProps {
  showLabels: boolean;
  timelineVisible: boolean;
  imagerySelection?: ImagerySelection;
}

// Raster progress is deliberately local. It must never rerender vector geometry.
export function SatelliteLayers(props: SatelliteLayerProps) {
  const identity = props.imagerySelection?.mode === "dated" ? `dated:${props.imagerySelection.periodStart}` : "reference";
  return <SatelliteLayerSession key={identity} {...props} />;
}

function SatelliteLayerSession({
  showLabels,
  timelineVisible,
  imagerySelection,
}: SatelliteLayerProps) {
  const [imagery, setImagery] = useState<TileImageryStatus>();
  const [labelsFailed, setLabelsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dated = imagerySelection?.mode === "dated";
  const period = dated ? satelliteForPeriod(imagerySelection.periodStart) : undefined;
  useEffect(() => setLabelsFailed(false), [showLabels]);
  return (
    <>
      <EarthBaseLayer key={attempt} imagerySelection={imagerySelection} onStateChange={setImagery} />
      {showLabels && !dated && (
        <>
          <TileLayer
            url={placeLabels.transportUrl}
            maxNativeZoom={19}
            zIndex={399}
            opacity={0.8}
            updateWhenIdle
            eventHandlers={{ tileerror: () => setLabelsFailed(true) }}
          />
          <TileLayer
            url={placeLabels.url}
            attribution={placeLabels.attribution}
            maxNativeZoom={19}
            zIndex={400}
            opacity={0.85}
            updateWhenIdle
            eventHandlers={{ tileerror: () => setLabelsFailed(true) }}
          />
        </>
      )}
      <MapSourceStatus
        provider={imagery?.provider ?? (dated ? "deafrica" : "esri")}
        timelineVisible={timelineVisible}
        label={imagery?.label ?? (dated ? `Loading dated Sentinel-2 | ${period?.label ?? "unavailable period"} · six-month composite…` : "Loading satellite imagery…")}
      >
        {showLabels && !dated && (
          <span>
            {labelsFailed ? " · Some labels unavailable" : " · Esri labels"}
          </span>
        )}
        {imagery?.degraded && <span> · Some satellite tiles unavailable</span>}
        {(imagery?.state === "unavailable" || imagery?.degraded) && (
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="ml-2 min-h-8 px-1 font-semibold text-white underline"
          >
            Retry imagery
          </button>
        )}
      </MapSourceStatus>
    </>
  );
}
