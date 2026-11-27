import catalog from "@/config/imagery-catalog.json";

export type ImagerySelection =
  | { mode: "reference" }
  | { mode: "dated"; periodStart: string };

export const imageryCatalogVerifiedAt = catalog.verifiedAt;

/** WMS TIME values identify six-month composite starts, not acquisition dates. */
export const satellitePeriods = catalog.products.satellite.dates
  .filter((date) => /^\d{4}-(?:01|07)-01$/.test(date))
  .map((date) => {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7)) - 1;
    return {
      date,
      from: new Date(Date.UTC(year, month, 1)).toISOString(),
      before: new Date(Date.UTC(year, month + 6, 1)).toISOString(),
      label: `${month === 0 ? "Jan–Jun" : "Jul–Dec"} ${year}`,
      layer: catalog.products.satellite.layer,
      style: catalog.products.satellite.style,
      endpoint: catalog.endpoint,
    };
  })
  .sort((a, b) => a.date.localeCompare(b.date));

export type SatellitePeriod = (typeof satellitePeriods)[number];

/** Exact advertised ID only. Unsupported requests never select a nearby period. */
export function satelliteForPeriod(periodStart: string) {
  return satellitePeriods.find((period) => period.date === periodStart);
}

export function latestCompletedSatellitePeriod(now = Date.now()) {
  return satellitePeriods.filter((period) => Date.parse(period.before) <= now).at(-1);
}

export function satelliteForYear(year: number) {
  const product = catalog.products.satellite;
  const dates = product.dates.filter(
    (date) => Number(date.slice(0, 4)) <= year,
  );
  return {
    ...product,
    date: dates.at(-1) ?? product.dates[0],
    endpoint: catalog.endpoint,
  };
}

export interface ImageryStatus {
  state: "loading" | "ready" | "unavailable";
  provider: "esri" | "deafrica" | "unavailable";
  label: string;
}

export const detailImagery = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  attribution:
    'Source: <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9">Esri, Vantor, Earthstar Geographics, GIS User Community</a>',
  maxNativeZoom: 19,
};

export const placeLabels = {
  url: "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
  transportUrl:
    "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
  attribution:
    'Labels: <a href="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer">Esri, HERE, Garmin, OpenStreetMap contributors</a>',
};
