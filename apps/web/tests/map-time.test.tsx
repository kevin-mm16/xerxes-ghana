import { useEffect } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MapExplorer } from "@/components/map/MapExplorer";
import { IntelligenceDrawer } from "@/components/map/IntelligenceDrawer";
import type { IntelligenceMapProps } from "@/components/map/map-props";
import type { IntelligenceFeature } from "@/types/intelligence";
import { latestCompletedSatellitePeriod, satelliteForPeriod } from "@/services/imagery";
import { observationInSatellitePeriod } from "@/utils/map-time";
import { formatDate } from "@/utils/format";

const map = vi.hoisted(() => ({ props: undefined as IntelligenceMapProps | undefined, mounted: vi.fn(), query: vi.fn() }));
const observation = (id: string, observedAt?: string): IntelligenceFeature => ({
  id, type: "citizen_observation", observedAt,
  geometry: { type: "Point", coordinates: [-2, 5.5] },
  properties: { title: `Synthetic ${id}`, layer: "observations", source: "Synthetic test", status: "Verified" },
});
const current = observation("start", "2026-01-01");
const features: IntelligenceFeature[] = [
  observation("older", "2025-12-31"), current,
  observation("last-day", "2026-06-30T23:59:59.999999Z"),
  observation("next-period", "2026-07-01"), observation("undated"),
  { ...observation("district"), type: "administrative_boundary", properties: { title: "Synthetic historical district", layer: "boundaries", source: "Synthetic GSS reference", representedYear: 2021, sourceDate: "2023-10-05" } },
  { ...observation("demo"), type: "coverage_region", properties: { title: "Synthetic demo coverage", layer: "coverage", source: "Synthetic demo", isDemo: true } },
];
vi.mock("@/hooks/useMapFeatures", () => ({
  useMapFeatures: (query: unknown) => {
    map.query(query);
    // Deliberately retain the previous response through period changes. The
    // explorer must apply admission before rendering/search/counts/selection.
    return { features, loading: false, error: "", truncated: false, retry: vi.fn() };
  },
}));
vi.mock("@/components/map/BrowserMaps", () => ({
  HotspotMap: (props: IntelligenceMapProps) => {
    map.props = props;
    useEffect(() => {
      map.mounted();
      props.onViewportChange?.({ bbox: [-2.5, 5, -1.5, 6], zoom: 10 });
    }, []);
    return <div data-testid="time-features">{props.features.map((feature) => feature.id).join(",")}</div>;
  },
}));
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const openTime = () => fireEvent.click(screen.getByRole("button", { name: "Imagery time and sources" }));
const closeTime = () => fireEvent.click(screen.getByRole("button", { name: "Close imagery time and sources" }));

it("uses exact advertised completed periods and half-open UTC boundaries without nearest matches", () => {
  const period = satelliteForPeriod("2026-01-01");
  expect(period).toEqual(expect.objectContaining({ from: "2026-01-01T00:00:00.000Z", before: "2026-07-01T00:00:00.000Z", label: "Jan–Jun 2026" }));
  expect(latestCompletedSatellitePeriod()?.date).toBe("2026-01-01");
  expect(latestCompletedSatellitePeriod(Date.parse("2016-12-31"))).toBeUndefined();
  expect(satelliteForPeriod("2026-02-01")).toBeUndefined();
  expect(satelliteForPeriod("2030-01-01")).toBeUndefined();
  for (const date of [undefined, "invalid", "2025-12-31", "2026-07-01"]) expect(observationInSatellitePeriod(date, period)).toBe(false);
  for (const date of ["2026-01-01", "2026-06-30", "2025-12-31T23:30:00-02:00", "2026-06-30T23:59:59.999999Z"]) expect(observationInSatellitePeriod(date, period)).toBe(true);
  expect(observationInSatellitePeriod("2026-01-01", undefined)).toBe(false);
});

it.each(["workspace", "preview"] as const)("defaults %s to the same dated imagery and observation interval", (variant) => {
  render(<MapExplorer variant={variant} />);
  expect(map.props?.imagerySelection).toEqual({ mode: "dated", periodStart: "2026-01-01" });
  expect(screen.getByTestId("time-features").textContent).toBe("start,last-day");
  expect(map.query.mock.lastCall?.[0]).toEqual(expect.objectContaining({ layers: ["observations"], from: "2026-01-01T00:00:00.000Z", before: "2026-07-01T00:00:00.000Z", to: undefined }));
  expect(screen.queryByRole("button", { name: "2026" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
  openTime();
  const mode = screen.getByRole("combobox", { name: "Map time" }) as HTMLSelectElement;
  const period = screen.getByRole("combobox", { name: "Satellite composite period" }) as HTMLSelectElement;
  expect(screen.getByLabelText("Map time", { exact: true })).toBe(mode);
  expect(screen.getByLabelText("Satellite composite period", { exact: true })).toBe(period);
  expect(mode.labels?.[0].textContent?.trim()).toBe("Map time");
  expect(period.labels?.[0].textContent?.trim()).toBe("Satellite composite period");
  expect(period).toHaveProperty("value", "2026-01-01");
  expect(screen.getByText(/Six-month composite of many acquisitions/)).toBeTruthy();
});

it("filters stale records from the map, search, counts and details immediately when the imagery period changes", () => {
  render(<MapExplorer />);
  act(() => map.props?.onSelectFeature(current));
  expect(screen.getByRole("region", { name: "Synthetic start" })).toBeTruthy();
  openTime();
  fireEvent.change(screen.getByLabelText("Satellite composite period"), { target: { value: "2025-07-01" } });
  closeTime();
  expect(screen.getByTestId("time-features").textContent).toBe("older");
  expect(screen.queryByRole("region", { name: "Synthetic start" })).toBeNull();
  expect(map.query.mock.lastCall?.[0]).toEqual(expect.objectContaining({ from: "2025-07-01T00:00:00.000Z", before: "2026-01-01T00:00:00.000Z" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "next-period" } });
  expect(screen.queryByRole("button", { name: /Synthetic next-period Public map feature/ })).toBeNull();
  expect(screen.getByText("No reviewed public observations match this search in Jul–Dec 2025.")).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Layers" }));
  expect(screen.getByRole("checkbox", { name: /Reviewed observations/ }).parentElement?.textContent).toContain("1");
  expect(screen.queryByRole("checkbox", { name: /Town and road/ })).toBeNull();
  expect(screen.queryByRole("checkbox", { name: /Monitoring areas/ })).toBeNull();
  expect(screen.queryByRole("checkbox", { name: /AI candidates/ })).toBeNull();
  expect(map.mounted).toHaveBeenCalledTimes(1);
});

it("closes selected feature details when opening Time so the mobile period controls remain accessible", () => {
  render(<MapExplorer />);
  act(() => map.props?.onSelectFeature(current));
  expect(screen.getByRole("region", { name: "Synthetic start" })).toBeTruthy();
  const displayed = map.props?.features;
  openTime();
  expect(screen.queryByRole("region", { name: "Synthetic start" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "Imagery time and sources" })).toBeTruthy();
  expect(screen.getByLabelText("Satellite composite period")).toBeTruthy();
  expect(map.props?.selectedFeatureId).toBeUndefined();
  expect(map.props?.features).toBe(displayed);
  expect(map.mounted).toHaveBeenCalledTimes(1);
});

it("makes dated census context an explicit opt-in and keeps reference preferences independent", () => {
  render(<MapExplorer />);
  fireEvent.click(screen.getByRole("button", { name: "Layers" }));
  const district = screen.getByRole("checkbox", { name: /GSS 2021 districts · historical context/ });
  expect(district).toHaveProperty("checked", false);
  fireEvent.click(district);
  expect(screen.getByTestId("time-features").textContent).toBe("start,last-day,district");
  fireEvent.click(screen.getByRole("button", { name: "Close map layers" }));
  openTime();
  fireEvent.change(screen.getByLabelText("Map time"), { target: { value: "reference" } });
  expect(screen.getByText(/Exact dates for this view are unknown/)).toBeTruthy();
  closeTime();
  expect(screen.getByTestId("time-features").textContent).toBe("older,start,last-day,next-period,undated,district");
  expect(map.query.mock.lastCall?.[0]).toEqual(expect.objectContaining({ before: undefined, from: undefined, layers: ["observations", "boundaries"] }));
  expect(screen.getByRole("button", { name: "Filters" })).toBeTruthy();
  openTime();
  fireEvent.change(screen.getByLabelText("Map time"), { target: { value: "dated" } });
  closeTime();
  expect(screen.getByTestId("time-features").textContent).toBe("start,last-day,district");
  expect(map.mounted).toHaveBeenCalledTimes(1);
});

it("fails closed when the selected dated period is unsupported", () => {
  render(<MapExplorer />);
  openTime();
  fireEvent.change(screen.getByLabelText("Satellite composite period"), { target: { value: "unsupported-period" } });
  expect(screen.getByTestId("time-features").textContent).toBe("");
  expect(map.query.mock.lastCall?.[0]).toEqual(expect.objectContaining({ layers: [], from: undefined, before: undefined }));
  expect(screen.getByText("Unavailable · no advertised period matches")).toBeTruthy();
});

it("renders map observation and archive dates in UTC even for a viewer west of UTC, and leaves unknown census years explicit", () => {
  const original = Intl.DateTimeFormat;
  vi.spyOn(Intl, "DateTimeFormat").mockImplementation((locales, options) => new original(locales, { ...options, timeZone: options?.timeZone ?? "America/New_York" }));
  const view = render(<IntelligenceDrawer feature={current} onClose={vi.fn()} />);
  expect(screen.getByText("1 Jan 2026")).toBeTruthy();
  expect(formatDate("2026-01-01")).toBe("1 Jan 2026");
  view.rerender(<IntelligenceDrawer feature={{ ...features[5], properties: { ...features[5].properties, representedYear: undefined } }} onClose={vi.fn()} />);
  expect(screen.getByText("Census reference · year unknown")).toBeTruthy();
  expect(screen.getByText(/5 Oct 2023 · separate from represented year/)).toBeTruthy();
});

it("restores the chosen dated period after visiting reference mode", () => {
  render(<MapExplorer />);
  openTime();
  fireEvent.change(screen.getByLabelText("Satellite composite period"), { target: { value: "2025-07-01" } });
  fireEvent.change(screen.getByLabelText("Map time"), { target: { value: "reference" } });
  fireEvent.change(screen.getByLabelText("Map time"), { target: { value: "dated" } });
  expect(screen.getByLabelText("Satellite composite period")).toHaveProperty("value", "2025-07-01");
  expect(screen.getByTestId("time-features").textContent).toBe("older");
});
