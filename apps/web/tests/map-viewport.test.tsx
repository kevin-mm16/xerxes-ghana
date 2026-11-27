import { useEffect } from "react";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MapExplorer } from "@/components/map/MapExplorer";
import type { IntelligenceMapProps } from "@/components/map/map-props";
import type { MapViewport } from "@/utils/map-view";
import { useMapFeatures } from "@/hooks/useMapFeatures";

const map = vi.hoisted(() => ({
  props: undefined as IntelligenceMapProps | undefined,
}));
vi.mock("@/components/map/BrowserMaps", () => ({
  HotspotMap: (props: IntelligenceMapProps) => {
    map.props = props;
    useEffect(() => {
      props.onViewportChange?.({ bbox: [-3.5, 4.3, 1.5, 11.3], zoom: 7 });
    }, []);
    return (
      <div data-testid="rendered-public-features">
        {props.features.map((feature) => feature.properties.title).join(",")}
      </div>
    );
  },
}));

const collection = (title?: string) => ({
  type: "FeatureCollection",
  truncated: false,
  features: title
    ? [
        {
          type: "Feature",
          id: title,
          geometry: { type: "Point", coordinates: [-1.6, 6.7] },
          properties: {
            featureType: "citizen_observation",
            layer: "observations",
            title,
            status: "approved",
            source: "Published API",
          },
        },
      ]
    : [],
});
const response = (title?: string) => ({
  ok: true,
  json: async () => collection(title),
});
const view = (bbox: MapViewport["bbox"], zoom = 10) => {
  act(() => map.props?.onViewportChange?.({ bbox, zoom }));
};
async function advance(milliseconds = 250) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds);
  });
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderReferenceExplorer() {
  const rendered = render(<MapExplorer />);
  fireEvent.click(screen.getByRole("button", { name: "Imagery time and sources" }));
  fireEvent.change(screen.getByLabelText("Map time"), { target: { value: "reference" } });
  fireEvent.click(screen.getByRole("button", { name: "Close imagery time and sources" }));
  return rendered;
}

it("does not download districts nationally, then fetches the eligible viewport at zoom9", async () => {
  const fetch = vi.fn().mockResolvedValue(response());
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  expect(fetch).not.toHaveBeenCalled();
  await advance();
  expect(fetch).toHaveBeenCalledTimes(1);
  const national = new URL(fetch.mock.calls[0][0], "https://example.test");
  expect(national.searchParams.get("layers")).toBe("observations");
  expect(national.searchParams.get("bbox")).toBe("-3.5,4.3,1.5,11.3");
  view([-2.1, 6.3, -1.1, 7.1], 9);
  await advance();
  expect(fetch).toHaveBeenCalledTimes(2);
  const district = new URL(fetch.mock.calls[1][0], "https://example.test");
  expect(district.searchParams.get("layers")).toBe("boundaries,observations");
  expect(district.searchParams.get("bbox")).toBe("-2.1,6.3,-1.1,7.1");
  view([-2.1, 6.3, -1.1, 7.1], 8);
  await advance();
  expect(
    new URL(fetch.mock.calls[2][0], "https://example.test").searchParams.get(
      "layers",
    ),
  ).toBe("observations");
});

it("coalesces rapid settled pan events into one request for the final bbox", async () => {
  const fetch = vi.fn().mockResolvedValue(response());
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  await advance();
  view([-2.2, 6.1, -1.8, 6.5]);
  await advance(100);
  view([-2.1, 6.2, -1.7, 6.6]);
  await advance(100);
  view([-2, 6.3, -1.6, 6.7]);
  await advance(249);
  expect(fetch).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(
    new URL(fetch.mock.calls[1][0], "https://example.test").searchParams.get(
      "bbox",
    ),
  ).toBe("-2,6.3,-1.6,6.7");
});

it("aborts superseded reads and ignores late responses even if fetch ignores cancellation", async () => {
  const resolve: Array<(value: ReturnType<typeof response>) => void> = [];
  const fetch = vi.fn(
    (_input: RequestInfo | URL, _options?: RequestInit) =>
      new Promise<ReturnType<typeof response>>((done) => resolve.push(done)),
  );
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  await advance();
  const staleSignal = fetch.mock.calls[0][1]?.signal as AbortSignal;
  view([-2.1, 6.3, -1.1, 7.1]);
  expect(staleSignal.aborted).toBe(true);
  await advance();
  await act(async () => resolve[1](response("Current public record")));
  expect(screen.getByTestId("rendered-public-features").textContent).toBe(
    "Current public record",
  );
  await act(async () => resolve[0](response("Obsolete public record")));
  expect(screen.getByTestId("rendered-public-features").textContent).toBe(
    "Current public record",
  );
});

it("refreshes visible public data and removes a withdrawn selected record instead of serving cached publication state", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(response("Published synthetic record")).mockResolvedValue(response());
  vi.stubGlobal("fetch", fetch);
  const hook = renderHook(() => useMapFeatures({ layers: ["observations"], bbox: [-2, 5, -1, 7] }));
  await advance();
  expect(hook.result.current.features).toHaveLength(1);
  await advance(60_000);
  await advance();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(hook.result.current.features).toEqual([]);
  hook.unmount();
  await advance(60_000);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("shares unchanged current-response geometry across panning while accepting updated public metadata", async () => {
  const first = collection("Synthetic public test");
  const next = structuredClone(first);
  next.features[0].properties.title = "Updated synthetic public title";
  const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => first }).mockResolvedValue({ ok: true, json: async () => next });
  vi.stubGlobal("fetch", fetch);
  const hook = renderHook(({ bbox }) => useMapFeatures({ layers: ["observations"], bbox }), { initialProps: { bbox: [-2, 5, -1, 7] as MapViewport["bbox"] } });
  await advance();
  const geometry = hook.result.current.features[0].geometry;
  hook.rerender({ bbox: [-2.1, 5, -1.1, 7] });
  await advance();
  expect(hook.result.current.features[0].geometry).toBe(geometry);
  expect(hook.result.current.features[0].properties.title).toBe("Updated synthetic public title");
});

it("sends the chosen observation year before the service cap and keeps All available if its filtered result is empty", async () => {
  const initial = collection("Synthetic older observation");
  Object.assign(initial.features[0].properties, { observedAt: "2025-05-01" });
  initial.truncated = true;
  const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => initial }).mockResolvedValue(response());
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  await advance();
  expect(screen.getByText("Some features are omitted by the service limit.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "2025" }));
  await advance();
  const query = new URL(fetch.mock.calls[1][0], "https://example.test").searchParams;
  expect(query.get("from")).toBe("2025-01-01T00:00:00.000Z");
  expect(query.get("before")).toBe("2026-01-01T00:00:00.000Z");
  expect(query.has("to")).toBe(false);
  expect(screen.getByRole("button", { name: /^All$/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^All$/ }));
  await advance();
  expect(new URL(fetch.mock.calls[2][0], "https://example.test").searchParams.has("from")).toBe(false);
});

it("keeps a cutoff-day observation included by the API's full timestamp range", async () => {
  vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
  const included = collection("Synthetic cutoff-day observation");
  // The source timestamp is Nov 20 at 18:00Z, inside the seven-day interval.
  // Public GeoJSON deliberately exposes only its calendar date.
  Object.assign(included.features[0].properties, { observedAt: "2026-11-20" });
  const fetch = vi.fn().mockResolvedValueOnce(response()).mockResolvedValue({ ok: true, json: async () => included });
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  await advance();
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  fireEvent.change(screen.getByLabelText("Observation period"), { target: { value: "Last 7 days" } });
  await advance();
  const query = new URL(fetch.mock.calls[1][0], "https://example.test").searchParams;
  expect(query.get("from")).toMatch(/^2026-11-20T12:00:00/);
  expect(screen.getByTestId("rendered-public-features").textContent).toBe("Synthetic cutoff-day observation");
});

it("uses UTC years consistently for query bounds and any timestamp-valued public observation date", async () => {
  const included = collection("Synthetic UTC year-boundary observation");
  Object.assign(included.features[0].properties, { observedAt: "2025-12-31T23:30:00-02:00" });
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => included });
  vi.stubGlobal("fetch", fetch);
  renderReferenceExplorer();
  await advance();
  expect(screen.queryByRole("button", { name: "2025" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "2026" }));
  await advance();
  const query = new URL(fetch.mock.calls[1][0], "https://example.test").searchParams;
  expect(query.get("from")).toBe("2026-01-01T00:00:00.000Z");
  expect(query.get("before")).toBe("2027-01-01T00:00:00.000Z");
  expect(query.has("to")).toBe(false);
  expect(screen.getByTestId("rendered-public-features").textContent).toBe("Synthetic UTC year-boundary observation");
});

it("includes exclusive before in request identity and cancels a response for the previous period", async () => {
  const resolve: Array<(value: ReturnType<typeof response>) => void> = [];
  const fetch = vi.fn((_input: RequestInfo | URL, _options?: RequestInit) => new Promise<ReturnType<typeof response>>((done) => resolve.push(done)));
  vi.stubGlobal("fetch", fetch);
  const hook = renderHook(({ before }) => useMapFeatures({ layers: ["observations"], from: "2025-01-01T00:00:00.000Z", before }), { initialProps: { before: "2026-01-01T00:00:00.000Z" } });
  await advance();
  const oldSignal = fetch.mock.calls[0][1]?.signal as AbortSignal;
  hook.rerender({ before: "2026-07-01T00:00:00.000Z" });
  expect(oldSignal.aborted).toBe(true);
  await advance();
  expect(new URL(String(fetch.mock.calls[1][0]), "https://example.test").searchParams.get("before")).toBe("2026-07-01T00:00:00.000Z");
  await act(async () => resolve[1](response("Current period synthetic record")));
  await act(async () => resolve[0](response("Previous period synthetic record")));
  expect(hook.result.current.features[0].properties.title).toBe("Current period synthetic record");
});
