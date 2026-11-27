import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HotspotMap } from "@/components/map/BrowserMaps";
import { GET } from "../app/api/map-config/route";
import type { MapCamera } from "@/utils/map-view";

vi.mock("next/dynamic", async () => {
  const { lazy, Suspense } = await import("react");
  return {
    default: (load: () => Promise<React.ComponentType>) => {
      const Component = lazy(async () => ({ default: await load() }));
      return (props: Record<string, unknown>) => (
        <Suspense fallback={null}>
          <Component {...props} />
        </Suspense>
      );
    },
  };
});
vi.mock("@/components/map/HotspotMap", () => ({
  HotspotMap: ({ initialCamera, onCameraChange }: { initialCamera?: MapCamera; onCameraChange?: (camera: MapCamera) => void }) => (
    <div data-testid="satellite" data-camera={JSON.stringify(initialCamera)}>
      Satellite fallback
      <button onClick={() => onCameraChange?.({ center: [5.4, -2.2], zoom: 14 })}>Move dated map</button>
    </div>
  ),
}));
vi.mock("@/components/map/GoogleIntelligenceMap", () => ({
  GoogleIntelligenceMap: ({
    onUnavailable,
    onCameraChange,
    initialCamera,
  }: {
    onUnavailable: () => void;
    onCameraChange: (camera: MapCamera) => void;
    initialCamera?: MapCamera;
  }) => (
    <div data-testid="google" data-camera={JSON.stringify(initialCamera)}>
      <button onClick={() => onCameraChange({ center: [8.4, -1.2], zoom: 11 })}>Move Google map</button>
      <button
      onClick={() => {
        onCameraChange({ center: [9.2, -1.4], zoom: 13 });
        onUnavailable();
      }}
    >
      Google authentication failed
      </button>
    </div>
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("uses satellite fallback when no browser key is configured", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ googleMapsApiKey: null }),
    }),
  );
  render(<HotspotMap features={[]} onSelectFeature={vi.fn()} />);
  await screen.findByTestId("satellite");
  expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
});

it("falls back when configuration cannot be loaded", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));
  render(<HotspotMap features={[]} onSelectFeature={vi.fn()} />);
  await screen.findByTestId("satellite");
});

it("uses Google with a key and falls back on an authentication failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ googleMapsApiKey: "browser-test-key" }),
    }),
  );
  render(<HotspotMap features={[]} onSelectFeature={vi.fn()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: /Google authentication failed/ }),
  );
  await waitFor(() => expect(screen.getByTestId("satellite")).toBeTruthy());
  expect(screen.getByTestId("satellite").getAttribute("data-camera")).toBe(
    JSON.stringify({ center: [9.2, -1.4], zoom: 13 }),
  );
});

it("exposes only the explicitly configured public browser key at runtime", async () => {
  vi.stubEnv("GOOGLE_MAPS_BROWSER_KEY", "restricted-browser-key");
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "alternate-browser-key");
  vi.stubEnv("DATABASE_URL", "private-connection-string");
  const response = GET();
  expect(await response.json()).toEqual({
    googleMapsApiKey: "restricted-browser-key",
  });
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it("keeps dated imagery outside Google even with a key and retains the camera in both mode-switch directions", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ googleMapsApiKey: "browser-test-key" }) }));
  const props = { features: [], onSelectFeature: vi.fn() };
  const view = render(<HotspotMap {...props} imagerySelection={{ mode: "reference" }} />);
  fireEvent.click(await screen.findByRole("button", { name: "Move Google map" }));
  view.rerender(<HotspotMap {...props} imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} />);
  await waitFor(() => expect(screen.getByTestId("satellite").getAttribute("data-camera")).toBe(JSON.stringify({ center: [8.4, -1.2], zoom: 11 })));
  expect(screen.queryByTestId("google")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Move dated map" }));
  view.rerender(<HotspotMap {...props} imagerySelection={{ mode: "reference" }} />);
  await waitFor(() => expect(screen.getByTestId("google").getAttribute("data-camera")).toBe(JSON.stringify({ center: [5.4, -2.2], zoom: 14 })));
});

it("starts dated Leaflet imagery while optional Google configuration is still pending", async () => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  render(<HotspotMap features={[]} onSelectFeature={vi.fn()} imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} />);
  await screen.findByTestId("satellite");
  expect(screen.queryByTestId("google")).toBeNull();
});
