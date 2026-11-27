"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Icon, Input } from "@/components/ui";
import type {
  IntelligenceFeature,
  MapLayerKey,
  MapLayerState,
  MapLayerOpacity,
} from "@/types/intelligence";
import { useMapFeatures } from "@/hooks/useMapFeatures";
import { districtMinimumZoom, type MapViewport } from "@/utils/map-view";
import { HotspotMap } from "./BrowserMaps";
import { IntelligenceDrawer } from "./IntelligenceDrawer";
import { MapFilters, type MapFilterState } from "./MapFilters";
import { MapLayerControl } from "./MapLayerControl";
import { MapPanel } from "./MapPanel";
import { TimelineControl } from "./TimelineControl";
import { MapLegend } from "./MapLegend";
import { MapTimeControl } from "./MapTimeControl";
import { latestCompletedSatellitePeriod, satelliteForPeriod, type ImagerySelection } from "@/services/imagery";
import { observationInSatellitePeriod } from "@/utils/map-time";

const defaultFilters: MapFilterState = { search: "", dateRange: "All" };
const defaultLayers: MapLayerState = {
  coverage: false,
  observations: true,
  ai: false,
  satellite: false,
  boundaries: true,
};
const defaultDatedLayers: MapLayerState = {
  coverage: false,
  observations: true,
  ai: false,
  satellite: false,
  boundaries: false,
};
function matches(feature: IntelligenceFeature, search: string) {
  return [
    feature.properties.title,
    feature.properties.coverageCode,
    feature.properties.publicLabel,
    feature.properties.region,
  ]
    .join(" ")
    .toLowerCase()
    .includes(search.toLowerCase().trim());
}

export function MapExplorer({
  variant = "workspace",
}: {
  variant?: "workspace" | "preview";
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const [imagerySelection, setImagerySelection] = useState<ImagerySelection>(() => ({
    mode: "dated", periodStart: latestCompletedSatellitePeriod()?.date ?? "",
  }));
  const dated = imagerySelection.mode === "dated";
  const lastDatedPeriod = useRef(imagerySelection.mode === "dated" ? imagerySelection.periodStart : "");
  if (imagerySelection.mode === "dated") lastDatedPeriod.current = imagerySelection.periodStart;
  const satellitePeriod = dated ? satelliteForPeriod(imagerySelection.periodStart) : undefined;
  const [modeLayers, setModeLayers] = useState({ reference: defaultLayers, dated: defaultDatedLayers });
  const layers = modeLayers[imagerySelection.mode];
  const setLayers = useCallback((next: MapLayerState) => {
    setModeLayers((current) => ({ ...current, [imagerySelection.mode]: next }));
  }, [imagerySelection.mode]);
  const [layerOpacity, setLayerOpacity] = useState<MapLayerOpacity>({ coverage: 1, observations: 1, ai: 1, satellite: 1, boundaries: 1 });
  const [fullscreen, setFullscreen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fullscreen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        if (container.current?.querySelector('section[role="dialog"], #map-details-title')) return;
        setFullscreen(false);
        container.current?.querySelector<HTMLButtonElement>("#map-fullscreen-control")?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", escape);
    };
  }, [fullscreen]);
  const [viewport, setViewport] = useState<MapViewport>();
  const [selectedYear, setSelectedYear] = useState<number>();
  const [periodClock, setPeriodClock] = useState(() => Date.now());
  useEffect(() => {
    if (dated || filters.dateRange === "All") return;
    const refresh = () => { if (!document.hidden) setPeriodClock(Date.now()); };
    refresh();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [filters.dateRange, dated]);
  const observationPeriod = useMemo(() => {
    if (dated) return { from: satellitePeriod?.from, before: satellitePeriod?.before, to: undefined, empty: !satellitePeriod };
    const now = periodClock;
    const days = filters.dateRange === "Last 7 days" ? 7 : filters.dateRange === "Last 30 days" ? 30 : 90;
    const rangeFrom = filters.dateRange === "All" ? undefined : now - days * 86400000;
    const rangeTo = filters.dateRange === "All" ? undefined : now;
    const yearFrom = selectedYear === undefined ? undefined : Date.UTC(selectedYear, 0, 1);
    const yearBefore = selectedYear === undefined ? undefined : Date.UTC(selectedYear + 1, 0, 1);
    const from = rangeFrom === undefined ? yearFrom : yearFrom === undefined ? rangeFrom : Math.max(rangeFrom, yearFrom);
    // Preserve database sub-millisecond events on the last day of a year.
    // A rolling window keeps its existing inclusive 'now' bound unless the
    // exclusive year boundary is earlier; the API accepts one upper bound.
    const before = yearBefore !== undefined && (rangeTo === undefined || yearBefore <= rangeTo) ? yearBefore : undefined;
    const to = before === undefined ? rangeTo : undefined;
    // An incompatible year/range is explicitly empty; do not issue a reversed API range.
    return { from: from === undefined ? undefined : new Date(from).toISOString(),
      to: to === undefined ? undefined : new Date(to).toISOString(),
      before: before === undefined ? undefined : new Date(before).toISOString(),
      empty: from !== undefined && (before !== undefined ? from >= before : to !== undefined && from > to) };
  }, [filters.dateRange, selectedYear, periodClock, dated, satellitePeriod]);
  const onViewportChange = useCallback((next: MapViewport) => {
    setViewport((current) =>
      current?.zoom === next.zoom &&
      current.bbox.every((value, index) => value === next.bbox[index])
        ? current
        : next,
    );
  }, []);
  const requestedLayers = useMemo(
    () =>
      (Object.keys(layers) as MapLayerKey[]).filter(
        (layer) =>
          layers[layer] &&
          (!dated || layer === "observations" || layer === "boundaries") &&
          (layer !== "observations" || !observationPeriod.empty) &&
          (layer !== "boundaries" ||
            (viewport?.zoom ?? 0) >= districtMinimumZoom),
      ),
    [layers, viewport?.zoom, observationPeriod.empty, dated],
  );
  const data = useMapFeatures({
    bbox: viewport?.bbox,
    layers: requestedLayers,
    from: observationPeriod.empty ? undefined : observationPeriod.from,
    to: observationPeriod.empty ? undefined : observationPeriod.to,
    before: observationPeriod.empty ? undefined : observationPeriod.before,
    enabled: Boolean(viewport),
  });
  const [panel, setPanel] = useState<"filters" | "layers" | "legend" | "features" | "time">();
  const [selectedId, setSelectedId] = useState<string>();
  const [showLabels, setShowLabels] = useState(false);
  const [focusFeature, setFocusFeature] = useState<IntelligenceFeature>();
  const compact = variant === "preview";
  const select = useCallback(
    (feature: IntelligenceFeature) => setSelectedId(feature.id),
    [],
  );
  const closePanel = useCallback(() => setPanel(undefined), []);
  const closeDetails = useCallback(() => setSelectedId(undefined), []);
  const features = useMemo(
    () =>
      data.features.filter((feature) => {
        if (!layers[feature.properties.layer]) return false;
        if (dated) {
          if (feature.properties.layer === "observations") {
            if (!observationInSatellitePeriod(feature.observedAt, satellitePeriod)) return false;
          } else if (feature.properties.layer !== "boundaries" || feature.properties.representedYear !== 2021) return false;
        }
        if (
          !dated &&
          selectedYear !== undefined &&
          feature.observedAt &&
          new Date(feature.observedAt).getUTCFullYear() !== selectedYear
        )
          return false;
        if (filters.search.trim() && !matches(feature, filters.search))
          return false;
        // The API filters full observation timestamps before its feature cap.
        // observedAt is a public calendar date, so a local rolling cutoff would
        // discard valid observations on the first included day.
        return true;
      }),
    [data.features, filters, layers, selectedYear, dated, satellitePeriod],
  );
  const counts = useMemo(() => {
    const result: Record<MapLayerKey, number> = {
      coverage: 0,
      observations: 0,
      ai: 0,
      satellite: 0,
      boundaries: 0,
    };
    for (const feature of features) result[feature.properties.layer]++;
    return result;
  }, [features]);
  const searchResults = useMemo(
    () =>
      filters.search.trim()
        ? features
        : [],
    [features, filters.search],
  );
  const selected = features.find((feature) => feature.id === selectedId);
  const years = useMemo(
    () =>
      Array.from(
        new Set([
          ...(selectedYear === undefined ? [] : [selectedYear]),
          ...data.features
            .filter(
              (feature) =>
                feature.properties.layer === "observations" &&
                feature.observedAt,
            )
            .map((feature) => new Date(feature.observedAt!).getUTCFullYear()),
        ]),
      ).sort((a, b) => a - b),
    [data.features, selectedYear],
  );
  const timelineVisible = !dated && !compact && layers.observations && years.length > 0;

  return (
    <div
      ref={container}
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
      aria-label={fullscreen ? "Fullscreen Ghana map" : undefined}
      onKeyDown={(event) => {
        if (!fullscreen || event.key !== "Tab") return;
        const items = Array.from(container.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]',
        ) ?? []).filter((item) => item.getClientRects().length > 0);
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }}
      className={
        fullscreen
          ? "fixed inset-0 z-[1000] overflow-hidden bg-[#172021]"
          : compact
          ? "relative h-[60vh] min-h-[420px] max-h-[640px] overflow-hidden bg-[#172021]"
          : "relative h-[calc(100dvh-var(--app-header-height))] min-h-[420px] overflow-hidden bg-[#172021]"
      }
    >
      <HotspotMap
        showLabels={!dated && showLabels}
        imagerySelection={imagerySelection}
        timelineVisible={timelineVisible}
        features={features}
        selectedFeatureId={selectedId}
        onSelectFeature={select}
        compact={compact}
        focusFeature={focusFeature}
        onViewportChange={onViewportChange}
        layerOpacity={layerOpacity}
      />
      <div className="absolute left-3 right-3 top-3 z-[600] flex items-start gap-1.5 sm:right-auto sm:max-w-[calc(100%-15rem)]">
        {!compact && (
          <div className="relative min-w-0 flex-1 sm:w-44 sm:flex-none lg:w-64">
            <label htmlFor="map-feature-search" className="sr-only">
              Search public map features
            </label>
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted sm:top-3"
            />
            <Input
              id="map-feature-search"
              type="search"
              value={filters.search}
              placeholder="Find a district or record"
              autoComplete="off"
              aria-controls={
                filters.search.trim() ? "map-search-results" : undefined
              }
              onKeyDown={(event) => {
                if (event.key === "Escape")
                  setFilters((current) => ({ ...current, search: "" }));
              }}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  search: event.target.value,
                }))
              }
              className="h-11 min-h-11 w-full bg-paper/95 pl-9 text-[13px] sm:h-10 sm:min-h-10"
            />
            {filters.search.trim() && (
              <div
                id="map-search-results"
                className="absolute left-0 top-12 w-[min(340px,calc(100vw-1.5rem))] overflow-hidden rounded-md border border-line bg-paper shadow-lift"
              >
                <p className="border-b border-line px-3 py-2 text-[11px] text-muted">
                  Searches loaded features in this view. Zoom in for districts.
                </p>
                {searchResults.length === 0 ? (
                  <p role="status" className="p-3 text-sm text-muted">
                    No matching public features.
                  </p>
                ) : (
                  <ul className="max-h-64 overflow-y-auto">
                    {searchResults.slice(0, 8).map((feature) => (
                      <li key={feature.id}>
                        <button
                          type="button"
                          className="block w-full border-b border-line px-3 py-2.5 text-left hover:bg-white focus-visible:bg-white"
                          onClick={() => {
                            document
                              .getElementById("map-feature-search")
                              ?.focus();
                            setLayers({
                              ...layers,
                              [feature.properties.layer]: true,
                            });
                            setSelectedId(feature.id);
                            setFocusFeature({ ...feature });
                            setFilters(defaultFilters);
                            setSelectedYear(undefined);
                          }}
                        >
                          <span className="block text-sm font-medium text-ink">
                            {feature.properties.title}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted">
                            {feature.type === "administrative_boundary"
                              ? "District reference"
                              : "Public map feature"}
                            {feature.properties.region
                              ? ` · ${feature.properties.region}`
                              : ""}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {searchResults.length > 8 && (
                  <p className="px-3 py-2 text-[11px] text-muted">
                    {searchResults.length} matches. Refine your search.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label="Layers"
          title="Map layers"
          aria-expanded={panel === "layers"}
          aria-controls="map-layers"
          onClick={() => setPanel(panel === "layers" ? undefined : "layers")}
          className={`h-11 min-h-11 gap-2 bg-paper/95 px-3 sm:h-10 sm:min-h-10 ${panel === "layers" ? "border-forest-600 text-forest-800" : ""}`}
        >
          <Icon name="layers" className="h-4 w-4" />
          <span className={compact ? "" : "hidden sm:inline"}>Layers</span>
        </Button>
        <Button type="button" variant="secondary" size="sm" aria-label="Imagery time and sources"
          title="Imagery time and sources" aria-expanded={panel === "time"} aria-controls="map-time"
          onClick={() => {
            if (panel !== "time") setSelectedId(undefined);
            setPanel(panel === "time" ? undefined : "time");
          }}
          className={`h-11 min-h-11 gap-2 bg-paper/95 px-3 sm:h-10 sm:min-h-10 ${dated || panel === "time" ? "border-forest-600 text-forest-800" : ""}`}>
          <Icon name="clock" className="h-4 w-4" /><span className="hidden sm:inline">Time</span>
        </Button>
        {!compact && !dated && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Filters"
            title="Observation filters"
            aria-expanded={panel === "filters"}
            aria-controls="map-filters"
            onClick={() =>
              setPanel(panel === "filters" ? undefined : "filters")
            }
            className={`h-11 min-h-11 gap-2 bg-paper/95 px-3 sm:h-10 sm:min-h-10 ${panel === "filters" || filters.dateRange !== "All" ? "border-forest-600 text-forest-800" : ""}`}
          >
            <Icon name="filter" className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
          </Button>
        )}
      </div>
      <div className="absolute left-3 top-28 z-[600] flex gap-1.5 sm:top-16">
        <Button type="button" variant="secondary" size="sm" aria-label="Legend"
          aria-expanded={panel === "legend"} aria-controls="map-legend"
          onClick={() => setPanel(panel === "legend" ? undefined : "legend")}
          className="h-11 min-h-11 bg-paper/95 px-3 sm:h-10 sm:min-h-10">
          <Icon name="info" className="h-4 w-4" /><span className="sr-only">Legend</span>
        </Button>
        <Button id="map-fullscreen-control" type="button" variant="secondary" size="sm"
          aria-label={fullscreen ? "Exit fullscreen map" : "Fullscreen map"} aria-pressed={fullscreen}
          onClick={() => setFullscreen(!fullscreen)}
          className="h-11 min-h-11 bg-paper/95 px-3 sm:h-10 sm:min-h-10">
          <Icon name={fullscreen ? "x" : "arrow-up-right"} className="h-4 w-4" />
        </Button>
      </div>
      {data.loading && (
        <p
          role="status"
          className="absolute left-3 top-40 z-[600] bg-paper/95 px-3 py-2 text-xs text-muted sm:top-28"
        >
          Loading public geography…
        </p>
      )}
      {data.error && (
        <div
          role="alert"
          className="absolute left-3 top-40 z-[600] max-w-64 border border-line bg-paper p-3 text-xs leading-5 text-ink sm:top-28"
        >
          Public monitoring data unavailable.{" "}
          <button
            type="button"
            onClick={data.retry}
            className="font-medium text-forest-800 underline"
          >
            Retry
          </button>
        </div>
      )}
      {data.truncated && (
        <p className="absolute left-3 top-40 z-[600] max-w-64 bg-paper/95 p-3 text-xs text-muted sm:top-28">
          Some features are omitted by the service limit.
        </p>
      )}
      {dated && !data.loading && !data.error && layers.observations && counts.observations === 0 && (
        <p role="status" className="absolute left-3 top-40 z-[600] max-w-64 bg-paper/95 p-3 text-xs leading-5 text-muted sm:top-28">
          {satellitePeriod ? filters.search.trim() ? `No reviewed public observations match this search in ${satellitePeriod.label}.` : `No reviewed public observations in ${satellitePeriod.label} in this view. Reference imagery mode shows all record dates.` : "The selected satellite period is unavailable. Observations are hidden."}
        </p>
      )}
      {panel === "time" && (
        <MapPanel title="Imagery time and sources" id="map-time" onClose={closePanel}>
          <MapTimeControl selection={imagerySelection} onChange={setImagerySelection} showDistrictContext={layers.boundaries} lastDatedPeriodStart={lastDatedPeriod.current} />
        </MapPanel>
      )}
      {panel === "filters" && !dated && (
        <MapPanel
          title="Observation filters"
          id="map-filters"
          onClose={closePanel}
        >
          <MapFilters
            filters={filters}
            onChange={setFilters}
            onReset={() => {
              setFilters(defaultFilters);
              setSelectedYear(undefined);
            }}
          />
        </MapPanel>
      )}
      {panel === "layers" && (
        <MapPanel title="Map layers" id="map-layers" onClose={closePanel}>
          <MapLayerControl
            layers={layers}
            onChange={setLayers}
            counts={counts}
            showLabels={showLabels}
            onLabelsChange={setShowLabels}
            loading={data.loading}
            unavailable={Boolean(data.error)}
            zoom={viewport?.zoom ?? 0}
            opacity={layerOpacity}
            onOpacityChange={setLayerOpacity}
            dated={dated}
          />
        </MapPanel>
      )}
      {panel === "legend" && (
        <MapPanel title="Map legend" id="map-legend" onClose={closePanel}>
          <MapLegend layers={layers} zoom={viewport?.zoom ?? 0} imagerySelection={imagerySelection} />
          <Button type="button" variant="secondary" size="sm" className="mt-4 w-full"
            onClick={() => setPanel("features")}>
            Browse loaded features ({features.length})
          </Button>
        </MapPanel>
      )}
      {panel === "features" && (
        <MapPanel title="Loaded map features" id="map-features" onClose={closePanel}>
          <p className="mb-3 text-xs leading-5 text-muted">Public features in this view and current filters. Zoom in to load district references.</p>
          {features.length === 0 && <p role="status" className="text-sm text-muted">No public features in this view.</p>}
          <ul className="divide-y divide-line">
            {features.map((feature) => <li key={feature.id}>
              <button type="button" className="w-full py-3 text-left text-sm text-ink hover:text-forest-800"
                onClick={() => { setSelectedId(feature.id); setFocusFeature({ ...feature }); setPanel(undefined); }}>
                {feature.properties.title}<span className="mt-1 block text-xs text-muted">{feature.properties.source}</span>
              </button>
            </li>)}
          </ul>
        </MapPanel>
      )}
      {timelineVisible && (
        <div className="absolute bottom-7 left-3 right-16 z-[600] lg:right-[408px]">
          <TimelineControl
            years={years}
            selectedYear={selectedYear}
            onSelect={setSelectedYear}
          />
        </div>
      )}
      <IntelligenceDrawer feature={selected} onClose={closeDetails} />
    </div>
  );
}
