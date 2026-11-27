"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { TileLayer, WMSTileLayer } from "react-leaflet";
import type { WMSParams } from "leaflet";
import {
  detailImagery,
  satelliteForYear,
  type ImageryStatus,
} from "@/services/imagery";

type Provider = ImageryStatus["provider"];
export type TileImageryStatus = ImageryStatus & { degraded?: boolean };
export function EarthBaseLayer({
  onStateChange,
}: {
  onStateChange: (state: TileImageryStatus) => void;
}) {
  const [provider, setProvider] = useState<Provider>("esri");
  const lifecycle = useMemo(() => ({ active: true }), [provider]);
  const degraded = useRef(false);
  const batch = useRef({ loaded: 0, failed: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const failedTiles = useRef(new Set<HTMLImageElement>());
  const pendingTiles = useRef(new Set<HTMLElement>());
  const retryCounts = useRef(new WeakMap<HTMLImageElement, number>());
  const retryTimers = useRef(
    new Map<HTMLImageElement, ReturnType<typeof setTimeout>>(),
  );
  const product = satelliteForYear(new Date().getFullYear());
  const label =
    provider === "esri"
      ? "Satellite imagery | Esri / Vantor | acquisition dates vary"
      : provider === "deafrica"
        ? `Sentinel-2 fallback | ${product.date} period start · six-month composite | lower detail`
        : "Satellite imagery unavailable. Monitoring overlays remain usable.";
  const clearWatchdog = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  const clearRetries = useCallback(() => {
    retryTimers.current.forEach(clearTimeout);
    retryTimers.current.clear();
    failedTiles.current.clear();
    pendingTiles.current.clear();
  }, []);
  const advance = useCallback(() => {
    if (!lifecycle.active) return;
    setProvider((current) =>
      current !== provider
        ? current
        : current === "esri"
          ? "deafrica"
          : "unavailable",
    );
  }, [provider, lifecycle]);
  const armWatchdog = useCallback(() => {
    if (!lifecycle.active) return;
    clearWatchdog();
    timer.current = setTimeout(() => {
      timer.current = undefined;
      if (!lifecycle.active) return;
      if (batch.current.loaded === 0) advance();
      else {
        degraded.current = true;
        onStateChange({ provider, state: "ready", label, degraded: true });
      }
    }, 15000);
  }, [advance, clearWatchdog, lifecycle, onStateChange, provider, label]);
  const startBatch = useCallback(() => {
    if (!lifecycle.active) return;
    batch.current = { loaded: 0, failed: 0 };
    degraded.current = false;
    clearRetries();
    armWatchdog();
  }, [clearRetries, armWatchdog, lifecycle]);
  // React-Leaflet children attach layers in passive effects. Activate before
  // those effects, including Strict Mode's repeated mount/effect cycle.
  useLayoutEffect(() => {
    lifecycle.active = true;
    return () => { lifecycle.active = false; };
  }, [lifecycle]);
  useEffect(() => {
    onStateChange({
      provider,
      state: provider === "unavailable" ? "unavailable" : batch.current.loaded > 0 ? "ready" : "loading",
      label,
    });
    // Child loading/tileloadstart events can precede this effect. Never restart
    // their batch here: doing so discards ownership of still-pending images.
    if (provider !== "unavailable" && timer.current === undefined &&
        (batch.current.loaded === 0 || pendingTiles.current.size > 0)) armWatchdog();
    return () => {
      lifecycle.active = false;
      clearWatchdog();
      clearRetries();
    };
  }, [provider, label, onStateChange, armWatchdog, clearWatchdog, clearRetries, lifecycle]);
  const handlers = useMemo(
    () => ({
      loading: startBatch,
      tileloadstart: (event: { tile: HTMLElement }) => {
        if (lifecycle.active) pendingTiles.current.add(event.tile);
      },
      tileunload: (event: { tile: HTMLElement }) => {
        pendingTiles.current.delete(event.tile);
        if (event.tile instanceof HTMLImageElement) {
          clearTimeout(retryTimers.current.get(event.tile));
          retryTimers.current.delete(event.tile);
          failedTiles.current.delete(event.tile);
        }
      },
      tileload: (event?: { tile?: HTMLElement }) => {
        if (!lifecycle.active) return;
        batch.current.loaded++;
        if (event?.tile) pendingTiles.current.delete(event.tile);
        if (event?.tile instanceof HTMLImageElement)
          failedTiles.current.delete(event.tile);
        // One ready transition per batch, rather than one React update per tile.
        if (batch.current.loaded === 1)
          onStateChange({ provider, state: "ready", label });
        if (degraded.current && failedTiles.current.size === 0 && pendingTiles.current.size === 0) {
          degraded.current = false;
          onStateChange({ provider, state: "ready", label, degraded: false });
        }
      },
      tileerror: (event?: { tile?: HTMLElement }) => {
        if (!lifecycle.active) return;
        batch.current.failed++;
        if (event?.tile) pendingTiles.current.delete(event.tile);
        if (event?.tile instanceof HTMLImageElement)
          failedTiles.current.add(event.tile);
      },
      load: () => {
        if (!lifecycle.active) return;
        clearWatchdog();
        // Wait for a complete failed batch. A couple of missing tiles must not
        // discard successful high-resolution images that are already on screen.
        if (batch.current.loaded === 0 && batch.current.failed > 0) {
          advance();
          return;
        }
        if (batch.current.loaded > 0 && batch.current.failed > 0) {
          degraded.current = failedTiles.current.size > 0;
          onStateChange({
            provider,
            state: "ready",
            label,
            degraded: failedTiles.current.size > 0,
          });
          // Retry only transient holes in an otherwise usable batch. Keep good
          // tiles in place, stagger requests, and cap each image at two retries.
          [...failedTiles.current].forEach((tile, index) => {
            const attempts = retryCounts.current.get(tile) ?? 0;
            if (
              attempts >= 2 ||
              retryTimers.current.has(tile) ||
              !tile.isConnected
            )
              return;
            retryCounts.current.set(tile, attempts + 1);
            retryTimers.current.set(
              tile,
              setTimeout(
                () => {
                  retryTimers.current.delete(tile);
                  if (lifecycle.active && tile.isConnected && failedTiles.current.has(tile))
                    tile.src = tile.src;
                },
                (attempts + 1) * 600 + index * 100,
              ),
            );
          });
        }
      },
    }),
    [provider, label, startBatch, clearWatchdog, advance, onStateChange, lifecycle],
  );
  if (provider === "unavailable") return null;
  if (provider === "esri")
    return (
      <TileLayer
        key="esri"
        url={detailImagery.url}
        attribution={detailImagery.attribution}
        maxNativeZoom={detailImagery.maxNativeZoom}
        updateWhenIdle
        keepBuffer={2}
        eventHandlers={handlers}
      />
    );
  const params: WMSParams & { time: string } = {
    layers: product.layer,
    styles: product.style,
    format: "image/png",
    transparent: false,
    version: "1.3.0",
    time: product.date,
  };
  return (
    <WMSTileLayer
      key={product.date}
      url={product.endpoint}
      params={params}
      maxNativeZoom={14}
      updateWhenIdle
      keepBuffer={2}
      attribution='Digital Earth Africa | Copernicus Sentinel-2 | <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'
      eventHandlers={handlers}
    />
  );
}
