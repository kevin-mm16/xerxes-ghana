# Imagery and analysis boundaries

## Current display

The map workspace and home preview default to a dated Digital Earth Africa
Sentinel-2 GeoMAD display: `gm_s2_semiannual`, style `simple_rgb`. Users choose an
exact advertised Jan–Jun or Jul–Dec six-month composite, currently ending at
Jan–Jun 2026. The default is the latest advertised completed period. A composite
combines many acquisitions; its 10 m source resolution does not provide exact
per-pixel dates, a single acquisition photograph or validated mining analysis.
Unsupported dates are unavailable; no nearby year or undated provider is silently
substituted. Closer display zoom adds no new source resolution.

The workspace fits Ghana's country display bounds on opening. A Ghana overview
button restores those bounds; zoom/scale controls and a coordinate navigator
support closer inspection without creating observations or requesting device
location. Tile fading is disabled to prevent pale transitional squares during
source changes. No decorative satellite texture or synthetic raster is rendered.

DE Africa browser display uses fixed same-origin XYZ PNG URLs for the exact
period, `/api/imagery/{period}/{z}/{x}/{y}`. The server adapter constructs the fixed
DE Africa WMS 1.3/EPSG:3857 request and validates bounded image responses, including
PNG dimensions, chunks and CRCs; it accepts no arbitrary source URL and forwards
no user credentials. This preserves the
selected source/date when direct browser requests receive provider HTML/403/ORB
instead of imagery. Native tile zoom is 6–14, limited to tiles intersecting the
existing Ghana display frame. That frame is presentation only. DE Africa waits
up to 45 seconds for its slower composites; Esri retains a 15-second watchdog.
Failure still exposes unavailable imagery and never changes the dated period.

Dated observations use the identical half-open UTC period, `[period start, next
half-year start)`, through inclusive API `from` and exclusive `before` before the
feature cap. Client admission immediately excludes undated/out-of-period records
during request transitions; map/search/count/details share that admission.
Observation dates are public UTC calendar dates, separate from imagery pixel
acquisitions. In dated mode record-year/relative-date controls are absent, the
2007 display mask and undated labels/demo/analysis are excluded, and GSS 2021
census districts are optional historical context with their represented year
separate from source archive dates.

Reference imagery mode retains optional Google satellite/hybrid and cached Esri
World Imagery for detailed inspection. Their acquisition dates vary and exact
dates for the view are unknown. Reference-mode record-year/rolling filters only
filter observations; they do not date the imagery. Reference year queries use an
exclusive next-year bound, preserving database sub-millisecond observations.
Location/intake/review previews retain this explicitly labelled reference mode.
Digital Earth Africa remains its lower-detail recovery source. Recovery evaluates
a complete tile batch; isolated errors retain usable tiles. Dated recovery retries
the selected composite only, and shows unavailable if it cannot load. Camera and
vector overlays survive raster period/status updates and provider handoff.

`scripts/verify_imagery.py` fetches live GetCapabilities, checks layer/style/time dimensions, and fetches real Ghana PNG responses. Its catalog is checked in at `apps/web/src/config/imagery-catalog.json`. WMS verification uses 1.3/EPSG:3857 to avoid EPSG:4326 axis-order reversal. `ndvi_anomaly`/`style_ndvi_mean` remains validated preparation, not an active view.

The Time panel and persistent source status identify the active mode, composite
period and source limitations. The committed catalog check time describes catalog
verification, not scene freshness or analysis acceptance. Real WMS availability,
cloud/nodata quality and precise acquisition support must not be inferred from
an advertised date or a successful tile. The reference observation timeline
describes only loaded record years. A reproducible scene pipeline remains
necessary for calibrated change comparison or derived scientific products.

The implemented display alignment is accepted after real local Edge checks at
desktop/tablet/mobile sizes, including two exact composite periods, immediate
old-record removal, source/API failure and Retry, stable camera, historical
context opt-in and matching UTC dates in map details/public records. Final web
verification passed 189 tests/23 files, typecheck and production build; the real
PostGIS API suite passed 181 tests. This verifies the display contract rather than
scientific analysis, current legal geography or illegal-mining findings. Ground
truth, calibration, concessions and scientific output remain unavailable or
unaccepted. Google integration is covered by mocks; live Google remains
unverified. Detailed evidence is recorded in
[the map test report](map/MAP_TEST_REPORT.md).

Sources: [DE Africa GeoMAD](https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html), [NDVI anomaly](https://docs.digitalearthafrica.org/en/latest/data_specs/NDVI_Anomaly_specs.html), [live capabilities](https://ows.digitalearth.africa/wms?service=WMS&request=GetCapabilities&version=1.3.0), [Esri service attribution](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer?f=pjson). Preserve license/attribution requirements when replacing display providers.

## Reproducible pipeline, later

The display WMS is not the analytical source of truth. Future workers in `services/geospatial` should ingest catalogued imagery through STAC, retain COG/object-storage assets, and record sensor (Sentinel-2, Sentinel-1, Landsat), collection/item identifiers, acquisition time, bands, CRS, resolution, nodata, cloud/quality masks, license, processing parameters, source asset checksums, and processing version. Digital Earth Africa can be one provider rather than the whole data architecture.

Derived NDVI, NDWI, bare-soil, or change products must retain their input scene/time windows, algorithm version, masks, CRS, and provenance. Analyses must compare appropriate seasons and report uncertainty. Raster tiles and reviewed vector summaries may be published separately. Do not build a national data cube before validating one study area.

## AI result boundary

Workers should emit an internal inference record with geometry, category, model version, inference timestamp, calibrated confidence, source imagery identifiers, processing provenance, and review state. The publication layer validates/sanitizes it before translating into the stable GeoJSON map contract:

```text
Feature { id, geometry, properties: {
  featureType: ai_candidate | satellite_change,
  layer: ai | satellite,
  title, source, modelVersion, inferenceTimestamp,
  confidence, sourceImagery, reviewState
} }
```

The TypeScript map contract and public API schema reserve these fields. They do not fabricate outputs. Predictions remain candidates/signals for human review and do not imply illegal mining. Model architecture can change without changing the Leaflet renderer or public geometry contract. Reviewed activity geometry must be independent of contributor device positions.
