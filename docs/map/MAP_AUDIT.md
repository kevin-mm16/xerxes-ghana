# Map engineering audit

## Temporal alignment follow-up, 2026-11-27

Current branch: `feature/time-alignment`. The lead assigned this follow-up through
task `xersxes_map_time`, which explicitly read/applied the committed
`.codex/agents/xersxes_map_engineer.toml`; the client did not select a custom role.
This section supersedes the previous decision to defer a dated base selector.

| Priority | Source-backed finding | Accepted implementation |
| --- | --- | --- |
| High | `EarthBaseLayer` selects a fallback by the current year; `satelliteForYear` may select an earlier advertised composite. `BrowserMaps` always prefers undated Google when a key exists. Neither behavior can represent an exact selected imagery period. | Default explorer to the latest advertised completed six-month Sentinel-2 composite; exact catalog IDs only; dated mode uses the exact DE Africa period and fails unavailable without Esri/Google substitution. Retain an explicitly labelled reference mode. |
| High | `MapExplorer` retains previous response features while fetching and uses unfiltered response data for search/counts/details. A period switch could leave out-of-period observations visible or selectable. | One half-open UTC interval governs imagery and the API's additive exclusive `before` bound. Admit only observations whose public UTC calendar dates are inside it immediately; counts/search/selection share eligible data. Unsupported periods admit no observations. |
| Medium | The 2007 ADM0 mask, unknown-date provider labels and demonstration coverage currently remain visible regardless of record year. GSS metadata exposes an archive date but not the stored represented census year. | Exclude the mask/labels/demo/undated analysis in dated mode; GSS 2021 reference context is opt-in and explicitly separate from the selected period. Expose represented year independently of archive date. |
| Medium | Google restores the last camera but its focus effect replays a previously consumed selected feature on remount. | Consume initial feature focus when restoring a camera, matching Leaflet; retain new explicit focus navigation. Period changes replace raster only. |
| High | Lead's first live dated smoke recorded 84 WMS requests, aborted requests and no retained tile elements. `EarthBaseLayer` recreated WMS `params` on every raster-status render; React-Leaflet 5 calls `setParams`/redraw when that identity changes. | Interim memoization fixed identity churn; final delivery uses a stable same-origin XYZ `TileLayer`, removing browser WMS parameter updates entirely. Focused URL/node retention and period isolation regressions cover the final adapter. |
| High | After identity stabilization the lead observed direct browser WMS responses `403 text/html`, blocked by Chromium ORB; the identical URL returned `200 image/png` (99,568 bytes) through server Node fetch. Successful small public samples also took about 20 seconds, exceeding the inherited 15-second first-image watchdog. | All DE Africa display, dated or reference fallback, uses a bounded fixed-source same-origin PNG route; no arbitrary destination, credentials or provider/date fallback. DE Africa watchdog is 45 seconds; Esri remains 15. Requests intersect the existing Ghana display frame, native zoom 6–14, zero retained buffer. Lead verified real responsive PNG loading, exact period headers and production failure/retry. |
| Medium | Lead's live 390×844 QA selected a public feature then opened Time. The drawer (`z-650`) covered the period selector in the panel (`z-640`). | Opening Time clears the current selection/details before showing its controls. Map features and camera remain unchanged; targeted regression covers immediate drawer removal. |
| Medium | Live browser exact label selection failed because Time/period labels wrapped a custom Select wrapper, concatenating option text into label content. | Use separate visible sibling labels associated by `htmlFor`/`id`. Regressions assert exact combobox names, exact label queries and label text without any option strings. |

Data engineer's bounded live GetCapabilities check at
`2026-11-27T12:00:34.661751Z` found the same 19 advertised `gm_s2_semiannual`
IDs as the committed catalog, ending `2026-01-01`. The provider's
[GeoMAD specification](https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html)
defines Jan–Jun and Jul–Dec composites. IDs identify period starts, not individual
pixel acquisition dates. Catalog verification is separate from image age, pixel
quality, scientific acceptance and human publication. The catalog's committed
verification time remains unchanged; no new scene processing or analysis is added.

The observations' public dates and reference archive dates are formatted in UTC.
Date-only shared formatting also defaults to UTC; full timestamp callers retain
their existing local display unless they explicitly request UTC. Reference
observation-year queries now use the exclusive start of the next year, preserving
database events after the last millisecond of December 31. Rolling intervals retain
their authoritative API timestamp behavior; no redundant instant cutoff is applied
to a public date-only value.

### Current acceptance and limits

The lead accepts implemented display alignment after **189 web tests / 23 files**,
standard typecheck, Next 15.5.29 production build (11 static pages), **181 real
PostGIS API tests**, 34 metadata-quality tests and Ruff passed. The subsequent
test-only exact-option selector correction was followed by all nine Time cases
passing. The fixed-source adapter's 36 tests include malformed PNG/chunk/CRC
rejection, separate from scientific pixel acceptance.

Live Edge sizes 1440×1000, 768×1024 and 390×844 loaded all recorded Jan–Jun 2026
tiles (30/35/12) and Jul–Dec 2025 tiles (35/20/8). Period headers matched URLs;
dated mode used no direct Esri/WMS requests. Delayed period requests immediately
removed old features/details, and reviewed dates matched period admission before
caps. Reference mode included all three synthetic dates; UTC dates, the last
microsecond of 2025, historical context, camera/fullscreen and mobile controls
passed. Production source-502/Retry preserved a public vector and restored 12/12
real PNGs without fallback or camera change; API-503/Retry also recovered.

This acceptance concerns display and data time alignment. Ground truth,
calibration, concessions, verified mining/change outputs, current legal geography,
GSS licensing/topology and broad browser/device coverage remain unresolved. Live
Google is mock-tested only. The lead completed cleanup of exactly three synthetic
fixtures after real public-404/private-200-withdrawn and seven-audit-event checks
for each. Exact-ID/title/state and app-database guards limited deletion to those
no-media records; zero media objects were removed, existing evidence/reviewer
retained and no synthetic public records remain. Final measured evidence and
handoff belong in lead-owned [MAP_TEST_REPORT.md](MAP_TEST_REPORT.md);
captures/source bytes/private data remain ignored locally.

## Previous engineering pass (historical verification)

Audit date: 2026-11-27. Baseline: accepted moderation/publication head `6cdbcf7`; branch `feature/map-engineering`. Specialist invoked through a task named `xersxes_map_engineer` and explicitly read `.codex/agents/xersxes_map_engineer.toml`; this client did not select a custom-role field. No previous `docs/map/MAP_PROGRESS.md` existed.

## Inventory and boundaries

- Web: Next 15.5.29 / React 19, Leaflet 1.9.4 / React-Leaflet 5, optional Google JS loader 2.1.3. `BrowserMaps` owns browser-only imports, public browser-key configuration timeout and last-camera handoff. `HotspotMap` and `GoogleIntelligenceMap` share domain types, Ghana bounds and focus geometry.
- `MapExplorer` owns filters, layer preferences, selection and settled viewport; `useMapFeatures` debounces 250 ms, aborts superseded requests and rejects late results. National requests exclude districts below zoom 9. `MapFeatureLayers` memoizes coordinates; raster progress is isolated in `SatelliteLayers`.
- `GET /api/v1/map/features`: FastAPI/PostGIS; bounded bbox/limit, approved published observation select and public derivative media only. Coverage, public location and administrative geography remain separate. No private intake endpoint is consumed by the public map. See `observations.PUBLIC_SELECT`, `public_delivery.media_representation`, migrations 0001/0005 and publication tests.
- GeoJSON/API/PostGIS: EPSG:4326 longitude, latitude; Leaflet positions reverse to latitude, longitude; Google uses explicit lat/lng fields. Satellite tile display uses Web Mercator. Digital Earth Africa WMS 1.3 uses Leaflet's projected CRS handling; no manual EPSG:4326 axis substitution.
- Base: Esri World Imagery, optional Google satellite/hybrid; labels are provider reference content. Sentinel-2 semiannual WMS is lower-resolution fallback, date selected from the committed catalog (last verified 2026-11-07). No current acquisition dates exist for Esri/Google. Date filters are record filters, not imagery comparison.
- Geography: geoBoundaries pinned ADM0, represented year 2007, 1,898 vertices, public-domain metadata, visual focus only; GSS PHC2021 261 districts in PostGIS, source-resolution retained, display simplified independently at 0.0003 degrees. Current measured shared-edge issues and unconfirmed GSS redistribution terms remain unresolved. See the current geography measurements below, plus `docs/map-focus.md` and `docs/map-sources.md` for hashes/source URLs.
- Real capabilities: public reviewed image/video records, source-labelled demo coverage, district references, public feature search, coordinates/reset, labels, dates, provider recovery. Unsupported: concession/deposit datasets, verified mining disturbance footprints, model outputs, river/elevation overlays, validated NDVI workflow and live/historical imagery comparison. Empty reserved analysis layers must remain unavailable.

## Prioritized findings before implementation

| Priority | Evidence / reproduction | Intended response |
| --- | --- | --- |
| High | `services/map-data.ts` checks only FeatureCollection/array. Point with NaN/out-of-range coordinates, unclosed/empty polygon, unsupported geometry or invalid layer can pass to renderer; `featureBounds` assumes nonempty coordinates. | Validate external geometry, domain properties and finite WGS84 coordinates with explicit collection/vertex limits. Reject malformed responses without inventing geography. |
| High | `useMapFeatures` replaces every feature with freshly parsed API objects after each pan. `MapFeatureLayers` memoizes by geometry identity; Google re-adds whenever feature identity differs. Repeated unchanged viewport responses therefore defeat both renderer reuse paths. | Structurally reconcile only the latest response, bounded to its feature limit. Reuse identical geometry/feature objects; remove omitted records immediately on successful response. Do not introduce stale public-evidence response caching. |
| High | `EarthBaseLayer.startBatch` watchdog only advances when loaded count is zero; one success plus a never-finishing tile clears no actionable stalled state after 15 seconds. Retry callbacks and late tile events lack explicit tile ownership/generation tracking. | Bound partial-batch waits, expose degraded/retry state, clear timers and ignore old-provider/unmounted events. Add meaningful stalled/recovery tests. |
| High | Independent lead review found date/year filtering occurred only after the newest 500 API records were returned. Existing API `from`/`to` were not forwarded, so older matching observations could be omitted before client filtering. | Forward date bounds before the server cap; use that authoritative timestamp range instead of a local rolling cutoff over public date-only values. Keep UTC-year checks and label available years as loaded observation years. Preserve All when a chosen year returns empty. |
| Medium | Minimum district zoom is duplicated (`map-view`, geometry tiers, control help). | Centralize configuration while preserving current threshold and visual tiers. |
| Medium | No fullscreen, collapsible legend or vector opacity control in `MapExplorer`. Feature picking requires pointer or knowing a loaded feature name. | Add provider-neutral working controls, compact legend and keyboard-accessible loaded-feature list, preserve map instance/camera, retain UI System V2. |
| Medium | Bbox filtering returns whole intersecting districts and independently simplified edges. Payload cost increases near dense boundaries; 3.35 MB historical national payload is not a new measurement. | Measure current viewport payloads in lead QA. Preserve full geometry for feature inspection; no clipping/source rewriting without measured need. |
| Medium | GSS license/shared-edge limitations; old display ADM0 cannot prove legal alignment. | Preserve provenance and limitations; no fabricated fixes or redistributed derivative. Validate representative navigation visually with lead. |
| Low | Label failure state persists through toggling and has no explicit recovery indicator. | Reset state when labels are re-enabled; scope label recovery separately from base imagery. |

## Current geography measurements

Lead's reproducible read-only `scripts/audit_map_geography.py` records `verifiedAt: 2026-11-27T09:19:19.797437+00:00` in ignored `.local/map-engineering/geography-audit.json`. The script explicitly sets each diagnostic transaction read-only and queries administrative references only; it does not read evidence or modify geometry.

| Diagnostic | Current measured result |
| --- | --- |
| Dataset | `gss-phc2021-district261-2023-10-05` |
| Inventory | 261 districts / 16 regions / 1,043,714 source vertices |
| Individual source geometry validity | 261 valid, all EPSG:4326 |
| Source shared-edge coverage flags | 69 districts |
| Shared-edge flags after independent topology-preserving simplification at 0.0003 degrees | 261 districts, before GeoJSON decimal serialization |
| Approximate duplicate source area | 18.4813 km²: summed source areas minus union area, projected to EPSG:32630 (UTM 30N) |

Individual validity does not establish shared-edge coverage validity. Duplicate area is an aggregate overlap diagnostic, not a surveyed positional error or legal area, and is not the area of the simplified display layer. Coverage flags are not permission to rewrite source boundaries. These are current data-quality limitations, superseding the earlier historical-only reference.

## Implementation and verification status

High-priority validation, current-response identity reuse, request timeout, visible-page refresh, date forwarding and tile lifecycle changes are implemented. Current budgets: 1,000 features, 100,000 vertices per feature, 500,000 vertices per response. Invalid shapes fail closed without modification. Only current-response objects are retained; omitted observations disappear on success, failure clears data, visible pages refresh every minute and on visibility resume. Existing API/publication contract and source geometry are unchanged.

Fullscreen map expansion, collapsible legend, loaded-feature keyboard browsing and enabled-layer opacity are implemented with provider parity. Leaflet observes size changes without resetting its camera; mobile detail drawer reserves a 28px strip for native attribution. Relative record windows also advance each minute. Legend/source text explicitly separates six-month Sentinel composites, variable-dated basemaps and record dates.

## Independent review and QA corrections

The lead and independent reviewer identified five additional defects during integration. All five were fixed with focused regressions, and the reviewer accepted the resulting changes:

| Priority | Defect and final correction |
| --- | --- |
| Medium | The redundant local rolling cutoff compared date-only `observedAt` with the current instant, dropping API-included observations on the cutoff day. The queried API timestamp range now governs rolling periods; year extraction and bounds use UTC. Existing abort/generation defenses remain. |
| Medium | A parent effect restarted a tile batch after child loading events, clearing initial pending-tile ownership and dismissing a stall warning too early. Initialization now preserves child-owned batches; ordinary and Strict Mode regressions cover three pending tiles. |
| Medium | `invalidateSize({pan:false})` shifted the geographic center on fullscreen resize. Default center-preserving pan with animation disabled now retains camera/instance within Leaflet pixel rounding. |
| Medium | Broad `Date.parse` accepted non-ISO and normalized invalid calendar dates. Validation now requires valid ISO calendar dates or timezone-qualified ISO timestamps. |
| Medium | Provider fallback restored the latest camera then replayed a previously consumed feature focus. Leaflet skips that initial focus object when restoring a camera, while later new focus objects still navigate. |

The final targeted correction run passed 49 tests / 6 files at 09:42:52 (6.14s), plus typecheck. Lead's final full web run supersedes earlier focused totals: **130 tests / 20 files passed**, 2026-11-27 09:43:33, 21.5s; typecheck and production build passed on Next 15.5.29. The current execution's real PostGIS suite passed **169 tests** before these frontend-only corrections; no API code changed. Ruff passed. Exact final integration evidence belongs in MAP_TEST_REPORT.

## Current production browser measurements

Lead inspected the production build in local Microsoft Edge at desktop 1440×1000, tablet 768×1024 and mobile 390×844. These are measured local results, not broad browser/device coverage or source accuracy certification. Evidence is kept ignored in `.local/map-engineering/browser-results.json`, `failure-profile-results.json`, `playback.json` and associated captures/scripts.

- Coordinate UI navigation to Accra, Kumasi, Tarkwa, Obuasi, Prestea and Tamale reached zoom 16 using the same map instance. Fullscreen retained zoom/instance with center rounding below 0.00035 degrees at zoom 11. Nested Escape/focus behavior, loaded-feature inspection and attribution hit testing passed. Public synthetic video playback reached readyState 4 and played.
- National Esri visible tiles were ready: desktop 54/54, tablet 35/35, mobile 15/15. Detail zoom 11: 28/28, 20/20, 12/12; selected-feature screen: 35/35, 20/20, 8/8. This establishes provider success during this run only.
- Three pan events 140ms apart coalesced into one request. Visibility-triggered unchanged-data refresh produced zero SVG `d` mutations. Superseded reads were cancelled (`net::ERR_ABORTED`), an expected cancellation result.
- API 503 and malformed-response recovery passed. Forced Esri → Sentinel → unavailable → manual Esri retry retained the camera and 37 district paths.

| Measured API response | Bytes | Features | Districts |
| --- | ---: | ---: | ---: |
| National, with one explicitly synthetic published QA case | 1,210 | 1 | 0 |
| Kumasi zoom 11, desktop | 433,597 | 38 | 37 |
| Kumasi zoom 11, tablet | 316,329 | 32 | Not separately recorded here |
| Kumasi zoom 11, mobile | 145,891 | 21 | Not separately recorded here |

Response sizes are local uncompressed payload measurements and depend on bbox, enabled layers and the temporary synthetic case. They are not a directly comparable benchmark against the historical national 3.35 MB case. The lead completed the 32-cycle production resource profile and exact fixture withdrawal/cleanup; consult MAP_TEST_REPORT for final measurements and limits.

No critical finding was established by this source audit. The lead accepts this engineering pass for the available map contract; the full scientific map remains unresolved because of the measured source topology issues, old display outline, GSS licensing, missing verified analysis/concession datasets and unavailable live Google key. Prior 2026-11-12 browser results remain historical. This is not a security certification, positional survey, production deployment or provider-availability guarantee. No manual base selector is added: existing Google/Esri basemaps and automatic Sentinel recovery remain the supported flow.
