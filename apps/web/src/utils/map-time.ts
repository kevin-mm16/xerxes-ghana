import type { SatellitePeriod } from "@/services/imagery";

/** Public dates are UTC calendar dates; whole half-year bounds use UTC midnight. */
export function observationInSatellitePeriod(
  observedAt: string | undefined,
  period: SatellitePeriod | undefined,
) {
  if (!observedAt || !period) return false;
  const date = Date.parse(observedAt);
  return Number.isFinite(date) && date >= Date.parse(period.from) && date < Date.parse(period.before);
}
