import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EarthBaseLayer } from "@/components/map/EarthBaseLayer";
import { SatelliteLayers } from "@/components/map/SatelliteLayers";
import { StrictMode, useEffect } from "react";

type Handlers = {
  loading: () => void;
  tileload: (event?: { tile?: HTMLElement }) => void;
  tileerror: (event?: { tile?: HTMLElement }) => void;
  load: () => void;
  tileloadstart: (event: { tile: HTMLElement }) => void;
};
const initialBatch = vi.hoisted(() => ({ enabled: false, handlers: undefined as Handlers | undefined, composite: undefined as Handlers | undefined }));
vi.mock("react-leaflet", () => ({
  TileLayer: ({ eventHandlers: h, url, minNativeZoom, maxNativeZoom, bounds }: { eventHandlers: Handlers; url: string; minNativeZoom?: number; maxNativeZoom?: number; bounds?: unknown }) => {
    const composite = url.startsWith("/api/imagery/");
    useEffect(() => {
      if (composite || !initialBatch.enabled) return;
      initialBatch.handlers = h;
      h.loading();
      document.querySelectorAll<HTMLElement>("[data-initial-tile]").forEach((tile) => h.tileloadstart({ tile }));
    }, []);
    if (composite) {
      initialBatch.composite = h;
      return <div data-testid="composite" data-url={url} data-min-native-zoom={minNativeZoom} data-max-native-zoom={maxNativeZoom} data-frame={JSON.stringify(bounds)}>
        <img data-testid="composite-tile" alt="" />
        <button onClick={() => h.tileload()}>Composite tile loaded</button>
        <button onClick={() => h.tileerror()}>Composite tile failed</button>
        <button onClick={h.load}>Composite batch finished</button>
      </div>;
    }
    return (
    <div>
      <img data-testid="detailed-tile" alt="" />
      {initialBatch.enabled && [0, 1, 2].map((index) => <img key={index} data-initial-tile={index} alt="" />)}
      <button
        onClick={() =>
          h.tileload({
            tile: document.querySelector(
              '[data-testid="detailed-tile"]',
            ) as HTMLImageElement,
          })
        }
      >
        Detailed tile loaded
      </button>
      <button
        onClick={() =>
          h.tileerror({
            tile: document.querySelector(
              '[data-testid="detailed-tile"]',
            ) as HTMLImageElement,
          })
        }
      >
        Detailed tile failed
      </button>
      <button onClick={h.load}>Detailed batch finished</button>
      <button onClick={h.loading}>Detailed batch started</button>
    </div>
    );
  },
}));
afterEach(() => {
  vi.useRealTimers();
  initialBatch.enabled = false;
  initialBatch.handlers = undefined;
  initialBatch.composite = undefined;
});

it("starts with detailed satellite tiles and keeps them when only part of a batch fails", () => {
  const report = vi.fn();
  render(<EarthBaseLayer onStateChange={report} />);
  expect(screen.queryByText("Composite tile failed")).toBeNull();
  fireEvent.click(screen.getByText("Detailed tile failed"));
  fireEvent.click(screen.getByText("Detailed tile failed"));
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  fireEvent.click(screen.getByText("Detailed batch finished"));
  expect(screen.getByText("Detailed tile loaded")).toBeTruthy();
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({ provider: "esri", state: "ready" }),
  );
});
it("falls back only for a failed batch, and reports when neither satellite service works", () => {
  const report = vi.fn();
  render(<EarthBaseLayer onStateChange={report} />);
  fireEvent.click(screen.getByText("Detailed tile failed"));
  fireEvent.click(screen.getByText("Detailed batch finished"));
  expect(screen.getByText("Composite tile failed")).toBeTruthy();
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({
      provider: "deafrica",
      label: expect.stringContaining("lower detail"),
    }),
  );
  fireEvent.click(screen.getByText("Composite tile failed"));
  fireEvent.click(screen.getByText("Composite batch finished"));
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({ state: "unavailable" }),
  );
  expect(screen.queryByRole("button")).toBeNull();
});
it("recovers from a satellite source that never produces a usable image", () => {
  vi.useFakeTimers();
  render(<EarthBaseLayer onStateChange={vi.fn()} />);
  act(() => vi.advanceTimersByTime(15001));
  expect(screen.getByText("Composite tile failed")).toBeTruthy();
});

it("reports readiness once for a tile batch instead of rerendering on every tile", () => {
  const report = vi.fn();
  render(<EarthBaseLayer onStateChange={report} />);
  for (let tile = 0; tile < 25; tile++)
    fireEvent.click(screen.getByText("Detailed tile loaded"));
  expect(
    report.mock.calls.filter(([state]) => state.state === "ready"),
  ).toHaveLength(1);
});

it("retries transient holes twice without discarding usable imagery, and clears the degraded state on recovery", () => {
  vi.useFakeTimers();
  const report = vi.fn();
  render(<EarthBaseLayer onStateChange={report} />);
  const tile = screen.getByTestId("detailed-tile") as HTMLImageElement;
  const source = vi.spyOn(tile, "src", "set");
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  for (let attempt = 0; attempt < 3; attempt++) {
    fireEvent.click(screen.getByText("Detailed tile failed"));
    fireEvent.click(screen.getByText("Detailed batch finished"));
    act(() => vi.advanceTimersByTime(5000));
  }
  expect(source).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({ provider: "esri", degraded: true }),
  );
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  fireEvent.click(screen.getByText("Detailed batch finished"));
  expect(report.mock.lastCall![0]).toEqual(
    expect.objectContaining({ provider: "esri", degraded: false }),
  );
  expect(screen.queryByText("Composite tile failed")).toBeNull();
});

it("bounds a partly stalled batch and clears its warning on recovery without requiring another batch load event", () => {
  vi.useFakeTimers();
  const report = vi.fn();
  render(<EarthBaseLayer onStateChange={report} />);
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  act(() => vi.advanceTimersByTime(15001));
  expect(report.mock.lastCall![0]).toEqual(expect.objectContaining({ state: "ready", degraded: true }));
  expect(screen.queryByText("Composite tile failed")).toBeNull();
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  expect(report.mock.lastCall![0]).toEqual(expect.objectContaining({ degraded: false }));
});

it("cleans up watchdog and pending retries when unmounted or the viewport starts another batch", () => {
  vi.useFakeTimers();
  const report = vi.fn();
  const view = render(<EarthBaseLayer onStateChange={report} />);
  const tile = screen.getByTestId("detailed-tile") as HTMLImageElement;
  const source = vi.spyOn(tile, "src", "set");
  fireEvent.click(screen.getByText("Detailed tile loaded"));
  fireEvent.click(screen.getByText("Detailed tile failed"));
  fireEvent.click(screen.getByText("Detailed batch finished"));
  fireEvent.click(screen.getByText("Detailed batch started"));
  act(() => vi.advanceTimersByTime(2000));
  expect(source).not.toHaveBeenCalled();
  view.unmount();
  const calls = report.mock.calls.length;
  act(() => vi.advanceTimersByTime(30000));
  expect(report).toHaveBeenCalledTimes(calls);
  expect(vi.getTimerCount()).toBe(0);
});

it.each([false, true])("keeps initial child-owned pending images through parent effects (Strict Mode %s)", (strict) => {
  vi.useFakeTimers();
  initialBatch.enabled = true;
  const report = vi.fn();
  const layer = <EarthBaseLayer onStateChange={report} />;
  render(strict ? <StrictMode>{layer}</StrictMode> : layer);
  const tiles = document.querySelectorAll<HTMLElement>("[data-initial-tile]");
  act(() => initialBatch.handlers?.tileload({ tile: tiles[0] }));
  act(() => vi.advanceTimersByTime(15001));
  expect(report.mock.lastCall![0]).toEqual(expect.objectContaining({ degraded: true }));
  act(() => initialBatch.handlers?.tileload({ tile: tiles[1] }));
  expect(report.mock.lastCall![0]).toEqual(expect.objectContaining({ degraded: true }));
  act(() => initialBatch.handlers?.tileload({ tile: tiles[2] }));
  expect(report.mock.lastCall![0]).toEqual(expect.objectContaining({ degraded: false }));
});

it("requests the exact dated composite directly and never substitutes undated imagery on failure", () => {
  const report = vi.fn();
  render(<EarthBaseLayer imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} onStateChange={report} />);
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
  expect(screen.getByTestId("composite").getAttribute("data-url")).toBe("/api/imagery/2026-01-01/{z}/{x}/{y}");
  expect(screen.getByTestId("composite").getAttribute("data-min-native-zoom")).toBe("6");
  expect(screen.getByTestId("composite").getAttribute("data-max-native-zoom")).toBe("14");
  expect(screen.getByTestId("composite").getAttribute("data-frame")).toBe("[[4.1,-3.6],[11.5,1.6]]");
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ provider: "deafrica", label: expect.stringContaining("Jan–Jun 2026") }));
  fireEvent.click(screen.getByText("Composite tile failed"));
  fireEvent.click(screen.getByText("Composite batch finished"));
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ state: "unavailable", label: expect.stringContaining("No undated substitution") }));
  expect(screen.queryByTestId("composite")).toBeNull();
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
});

it("isolates old-period tile events and watchdogs when a different exact period is selected", () => {
  vi.useFakeTimers();
  const report = vi.fn();
  const view = render(<EarthBaseLayer imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} onStateChange={report} />);
  const old = initialBatch.composite!;
  view.rerender(<EarthBaseLayer imagerySelection={{ mode: "dated", periodStart: "2025-07-01" }} onStateChange={report} />);
  expect(screen.getByTestId("composite").getAttribute("data-url")).toBe("/api/imagery/2025-07-01/{z}/{x}/{y}");
  const calls = report.mock.calls.length;
  act(() => { old.tileload(); old.tileerror(); old.load(); });
  expect(report).toHaveBeenCalledTimes(calls);
  fireEvent.click(screen.getByText("Composite tile loaded"));
  fireEvent.click(screen.getByText("Composite batch finished"));
  act(() => vi.advanceTimersByTime(15001));
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ state: "ready", label: expect.stringContaining("Jul–Dec 2025") }));
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
});

it("reports an unsupported dated period as unavailable without requesting a nearby composite", () => {
  const report = vi.fn();
  render(<EarthBaseLayer imagerySelection={{ mode: "dated", periodStart: "2030-01-01" }} onStateChange={report} />);
  expect(screen.queryByTestId("composite")).toBeNull();
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ state: "unavailable", label: expect.stringContaining("unsupported period") }));
});

it("keeps the dated status and retry scoped to the selected period and excludes undated label tiles", () => {
  render(<SatelliteLayers showLabels timelineVisible={false} imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} />);
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
  fireEvent.click(screen.getByText("Composite tile failed"));
  fireEvent.click(screen.getByText("Composite batch finished"));
  expect(screen.getByRole("status").textContent).toContain("Jan–Jun 2026");
  expect(screen.getByRole("status").textContent).toContain("No undated substitution");
  fireEvent.click(screen.getByRole("button", { name: "Retry imagery" }));
  expect(screen.getByTestId("composite").getAttribute("data-url")).toBe("/api/imagery/2026-01-01/{z}/{x}/{y}");
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
});

it("keeps the same dated tile node and URL through raster readiness without redrawing the grid", () => {
  render(<SatelliteLayers showLabels={false} timelineVisible={false} imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} />);
  const first = screen.getByTestId("composite-tile");
  fireEvent.click(screen.getByText("Composite tile loaded"));
  expect(screen.getByTestId("composite-tile")).toBe(first);
  expect(screen.getByTestId("composite").getAttribute("data-url")).toBe("/api/imagery/2026-01-01/{z}/{x}/{y}");
  expect(screen.getByRole("status").textContent).toContain("Dated Sentinel-2");
});

it("allows 45 seconds for a pending DE Africa tile but keeps Esri's 15-second watchdog", () => {
  vi.useFakeTimers();
  const report = vi.fn();
  const view = render(<EarthBaseLayer imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} onStateChange={report} />);
  act(() => vi.advanceTimersByTime(15001));
  expect(screen.getByTestId("composite")).toBeTruthy();
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ state: "loading" }));
  act(() => vi.advanceTimersByTime(30000));
  expect(report.mock.lastCall?.[0]).toEqual(expect.objectContaining({ state: "unavailable" }));
  view.unmount();
  render(<EarthBaseLayer onStateChange={report} />);
  act(() => vi.advanceTimersByTime(15001));
  expect(screen.queryByText("Detailed tile loaded")).toBeNull();
  expect(screen.getByTestId("composite")).toBeTruthy();
  act(() => vi.advanceTimersByTime(30000));
  expect(screen.getByTestId("composite")).toBeTruthy();
  act(() => vi.advanceTimersByTime(15001));
  expect(screen.queryByTestId("composite")).toBeNull();
});
