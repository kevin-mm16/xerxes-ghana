"use client";

import { Select } from "@/components/ui";
import {
  imageryCatalogVerifiedAt,
  latestCompletedSatellitePeriod,
  satelliteForPeriod,
  satellitePeriods,
  type ImagerySelection,
} from "@/services/imagery";
import { formatDate } from "@/utils/format";

export function MapTimeControl({
  selection,
  onChange,
  showDistrictContext,
  lastDatedPeriodStart,
}: {
  selection: ImagerySelection;
  onChange: (selection: ImagerySelection) => void;
  showDistrictContext: boolean;
  lastDatedPeriodStart?: string;
}) {
  const period = selection.mode === "dated" ? satelliteForPeriod(selection.periodStart) : undefined;
  const completedPeriods = satellitePeriods.filter((item) => Date.parse(item.before) <= Date.now());
  return (
    <div className="space-y-4 text-xs leading-5 text-muted">
      <div>
        <label className="block text-sm font-medium text-ink" htmlFor="map-imagery-mode">Map time</label>
        <Select id="map-imagery-mode" value={selection.mode} className="mt-2 w-full"
          onChange={(event) => onChange(event.target.value === "dated"
            ? { mode: "dated", periodStart: lastDatedPeriodStart ?? latestCompletedSatellitePeriod()?.date ?? "" }
            : { mode: "reference" })}>
          <option value="dated">Dated satellite period</option>
          <option value="reference">Reference imagery · dates vary</option>
        </Select>
      </div>
      {selection.mode === "dated" ? (
        <>
          <div>
            <label className="block text-sm font-medium text-ink" htmlFor="map-imagery-period">Satellite composite period</label>
            <Select id="map-imagery-period" value={selection.periodStart} className="mt-2 w-full"
              onChange={(event) => onChange({ mode: "dated", periodStart: event.target.value })}>
              {!period && <option value={selection.periodStart}>Unavailable period</option>}
              {[...completedPeriods].reverse().map((item) => <option key={item.date} value={item.date}>{item.label}</option>)}
            </Select>
          </div>
          <p>Six-month composite of many acquisitions. Sentinel-2 source resolution is 10 m; closer zoom adds no new source detail. This is not a single dated photograph or mining analysis.</p>
          <dl className="space-y-3 border-y border-line py-3">
            <div><dt className="font-medium text-ink">Imagery source</dt><dd>Digital Earth Africa · Copernicus Sentinel-2 GeoMAD</dd></div>
            <div><dt className="font-medium text-ink">Period</dt><dd>{period ? `${period.label} (UTC)` : "Unavailable · no advertised period matches"}</dd></div>
            <div><dt className="font-medium text-ink">Reviewed observations</dt><dd>{period ? "Only public observation dates within this same period. A record date is separate from pixel acquisition dates." : "Hidden because the selected period is unavailable."}</dd></div>
            <div><dt className="font-medium text-ink">Reference context</dt><dd>{showDistrictContext ? "GSS 2021 census districts enabled as historical context; they do not represent the selected period." : "Historical census districts are off. Enable them explicitly in Layers for context."} Undated labels, demonstration areas and the 2007 display outline are excluded.</dd></div>
          </dl>
          <p>Missing tiles remain unavailable. The map does not replace this period with undated imagery. Provider availability does not certify cloud-free pixels or analytical quality.</p>
        </>
      ) : (
        <>
          <p>Google or Esri reference imagery has varying acquisition dates. Exact dates for this view are unknown; it does not represent a selected year.</p>
          <p>Observation filters apply to public record dates. They do not date the reference imagery. A dated six-month Sentinel composite may provide a lower-detail fallback if reference imagery fails.</p>
          <p>GSS districts represent the 2021 census. The display outline represents 2007; provider labels have unknown reference dates.</p>
        </>
      )}
      <p>Committed imagery catalog checked {formatDate(imageryCatalogVerifiedAt, "UTC")} UTC. This check date is separate from the imagery period and pixel acquisition dates.</p>
      <a className="inline-block min-h-8 font-medium text-forest-800 underline underline-offset-4" href="https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html" target="_blank" rel="noreferrer">GeoMAD source and period specification</a>
    </div>
  );
}
