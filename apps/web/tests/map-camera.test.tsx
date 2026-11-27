import type { ReactNode } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HotspotMap } from "@/components/map/HotspotMap";
import type { IntelligenceFeature } from "@/types/intelligence";

const mocks = vi.hoisted(() => ({
  setView: vi.fn(), fitBounds: vi.fn(), invalidateSize: vi.fn(), disconnect: vi.fn(),
  resized: undefined as (() => void) | undefined,
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  ZoomControl: () => null,
  ScaleControl: () => null,
  useMapEvents: () => null,
  useMap: () => stableMap,
}));
const stableMap = {
  setView: mocks.setView, fitBounds: mocks.fitBounds, invalidateSize: mocks.invalidateSize,
  getContainer: () => document.body,
  getCenter: () => ({ lat: 6.7, lng: -1.6 }),
  getZoom: () => 11,
  getBounds: () => ({ getWest: () => -2, getSouth: () => 6, getEast: () => -1, getNorth: () => 7 }),
};
vi.mock("@/components/map/SatelliteLayers", () => ({ SatelliteLayers: () => null }));
vi.mock("@/components/map/MapFeatureLayers", () => ({ MapFeatureLayers: () => null }));
vi.mock("@/components/map/MapNavigation", () => ({ MapNavigation: () => null }));
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
const consumed: IntelligenceFeature = {
  id: "synthetic-old-selection", type: "citizen_observation",
  geometry: { type: "Point", coordinates: [-2.1, 5.3] },
  properties: { title: "Synthetic old selection", layer: "observations", source: "Synthetic test" },
};

it("restores the latest fallback camera without replaying a consumed old selection, then accepts new navigation", () => {
  const props = { features: [consumed], onSelectFeature: vi.fn(), initialCamera: { center: [6.7, -1.6] as [number, number], zoom: 11 } };
  const view = render(<HotspotMap {...props} focusFeature={consumed} />);
  expect(mocks.setView).toHaveBeenCalledTimes(1);
  expect(mocks.setView).toHaveBeenCalledWith([6.7, -1.6], 11, { animate: false });
  const later = { ...consumed };
  view.rerender(<HotspotMap {...props} focusFeature={later} />);
  expect(mocks.setView).toHaveBeenCalledTimes(2);
  expect(mocks.setView).toHaveBeenLastCalledWith([5.3, -2.1], 14);
});

it("keeps Leaflet's center-preserving pan when its container resizes, without resetting zoom or fitting bounds", () => {
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { mocks.resized = callback; }
    observe() {}
    disconnect = mocks.disconnect;
  });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const view = render(<HotspotMap features={[]} onSelectFeature={vi.fn()} initialCamera={{ center: [6.7, -1.6], zoom: 11 }} />);
  mocks.setView.mockClear();
  act(() => mocks.resized?.());
  expect(mocks.invalidateSize).toHaveBeenCalledWith({ animate: false });
  expect(mocks.setView).not.toHaveBeenCalled();
  expect(mocks.fitBounds).not.toHaveBeenCalled();
  view.unmount();
  expect(mocks.disconnect).toHaveBeenCalledOnce();
});

it("keeps the Leaflet camera unchanged when only the dated raster period changes", () => {
  const props = { features: [], onSelectFeature: vi.fn(), initialCamera: { center: [6.7, -1.6] as [number, number], zoom: 11 } };
  const view = render(<HotspotMap {...props} imagerySelection={{ mode: "dated", periodStart: "2026-01-01" }} />);
  mocks.setView.mockClear();
  view.rerender(<HotspotMap {...props} imagerySelection={{ mode: "dated", periodStart: "2025-07-01" }} />);
  expect(mocks.setView).not.toHaveBeenCalled();
  expect(mocks.fitBounds).not.toHaveBeenCalled();
});
