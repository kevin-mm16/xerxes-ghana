# Map implementation plan

## Temporal alignment follow-up, `feature/time-alignment`

| Work | Acceptance / state |
| --- | --- |
| Source/data agreement | Exact 19 advertised half-year IDs confirmed by data engineer; Jan–Jun/Jul–Dec semantics from primary GeoMAD specification. Display only; scientific gates unchanged. |
| Dated default | Workspace/home preview use latest completed advertised period; exact picker and source/date panel implemented. Unsupported IDs fail unavailable without nearest match. |
| Observation alignment | Same half-open UTC `from`/`before` on API and client admission; stale out-of-period records excluded from map/count/search/details. API before cap, UTC serialization and census represented year are data engineer-owned supporting changes. |
| Context/reference mode | Dated observations-only default; GSS 2021 context explicit opt-in; unknown labels/2007 mask/demo/undated analysis excluded. Reference mode retains existing providers and record filters; separate preferences and last dated period retained. |
| Camera and raster | Google/Leaflet handoff preserves camera and consumes old focus. Raster sessions are keyed by exact period. Stable same-origin XYZ PNG delivery replaces direct browser WMS after lead's reproducible browser 403/ORB versus server 200 finding. DE Africa uses a 45-second watchdog; Esri retains 15. Source failures stay visible without undated fallback. |
| Verification | Lead accepts display alignment: 189 web tests/23 files, standard typecheck and Next 15.5.29 production build (11 static pages), 181 isolated PostGIS API tests, 34 metadata-quality tests and Ruff passed. A test-only exact-option selector correction was followed by all nine Time cases passing at 13:34:26 UTC. Final evidence is lead-owned in MAP_TEST_REPORT. |

Live Edge at 1440×1000, 768×1024 and 390×844 loaded all recorded Jan–Jun 2026
tiles (30/35/12) and Jul–Dec 2025 tiles (35/20/8), with exact matching period
headers. Held requests removed old paths/details immediately; synthetic record
admission, inclusive/exclusive boundaries, reference years, historical context,
remembered periods, fullscreen camera, mobile drawer/labels and New York UTC dates
passed. Production injected imagery 502 and API 503 recovered; imagery failure
preserved public vectors/camera and never substituted Esri in dated mode. These
local checks establish the implemented display behavior, not broad browser
coverage, live Google, scientific analysis or provider availability guarantees.

No source geometry repair, new raster analysis, model output, dependencies,
migrations, private-evidence exposure or provider replacement is included. The
implemented dated display is accepted with real imagery/behavior evidence. The
lead completed guarded cleanup of the three synthetic QA fixtures after verifying
real withdrawal, public 404/private 200-withdrawn and seven audit events each.
Only the exact no-media observations were deleted; no media objects or existing
evidence/reviewer were removed, and no synthetic public records remain. The lead
owns final handoff and [the final evidence record](MAP_TEST_REPORT.md).
Calibration, ground truth, concessions, scientific mining/change data,
GSS licensing/current geography and topology remain unresolved; no scientific
product is accepted by this display pass.

## Previous engineering pass (historical verification)

2026-11-27; scope authorized by the map engineering commission.

| Phase | Work and acceptance | State |
| --- | --- | --- |
| 1 Audit | Inspect adapters/API/PostGIS/providers/tests and record source-backed priorities before architecture changes. | Complete for this engineering pass; source findings and current runtime measurements recorded. |
| 2 Stabilization | External geometry validation; safe latest-response reconciliation; bounded tile watchdog and cleanup. Regression tests for malformed responses, stale requests, unchanged geometry, withdrawal and failures. | Implemented and reviewed. Tests cover five additional QA corrections; production API/imagery recovery passed. |
| 3 Geography | Retain pinned display mask, GSS provenance and CRS; centralize district threshold. No raw source rewrite. Lead checks Accra/Kumasi/Tarkwa/Obuasi/Prestea/Tamale alignment. | Coordinate navigation to all six towns passed at zoom 16; CRS/provenance audit complete. Licensed current reference and measured coverage defects remain unresolved; this is not positional/legal certification. |
| 4 UI | Functional fullscreen, collapsible legend, per-layer opacity, accessible loaded-feature inspection; resize without camera reset. Preserve UI System V2. | Implemented; production Edge desktop/tablet/mobile, native attribution hit test, nested Escape/focus and center-preserving fullscreen checks passed. |
| 5 Features | Integrate only existing published summaries/media. Keep absent AI/concession/NDVI/change data unavailable; no fake endpoints. | Contract retained. Server timestamp ranges govern rolling filters before cap; UTC years/date validation verified. Public synthetic video played at readyState 4. Real withdrawal, refresh removal, public404/private200 and guarded synthetic-only cleanup passed; see MAP_TEST_REPORT. |
| 6 Optimization | Measure current payloads/repeated pan geometry reuse/tile recovery. Bounded reuse of current response, avoid unbounded cache. | Measured national 1,210 bytes/zero districts with one synthetic case; Kumasi detail payload scales with bbox. Three pans coalesced to one request; visibility refresh zero SVG path mutations. 32 production navigation cycles retained one instance/document and bounded sampled DOM/resources; final measurements are in MAP_TEST_REPORT. |
| 7 QA | Focused web tests/typecheck by specialist; lead coordinates full web suite/build and real PostGIS suite plus browser failure/responsive/navigation profiles. | Final full web: 130 tests/20 files passed; typecheck/build and Ruff passed. Current-run API: 169 real PostGIS tests passed; later changes were frontend only. Production Edge evidence recorded; live Google unavailable without key. |
| 8 Lead review | Independent diff/privacy/integration review, truthful acceptance and unresolved conditions in MAP_TEST_REPORT. No automatic merge/deploy. | Independent reviewer accepted fixes and lead accepts engineering pass. Final resource/cleanup outcomes belong in MAP_TEST_REPORT. Full scientific map remains unresolved; no merge/deploy performed by specialist. |

Coordinate shared build output, database suites and server restarts with lead. Keep captures, source data, credentials and local runtime artifacts ignored. Lead owns commits.

Current geography follow-up uses the SELECT-only `scripts/audit_map_geography.py` and its ignored output `.local/map-engineering/geography-audit.json` (verified 2026-11-27 09:19:19 UTC): distinguish **69 source shared-edge flags** from **261 independently simplified shared-edge flags**. All 261 source geometries individually validate; approximate source summed area minus union is **18.4813 km² in UTM30N**. Keep those unresolved until an appropriately licensed reference/topology process is reviewed. No application/source repair is authorized by these diagnostics.

Final production resource and synthetic cleanup outcomes are recorded in MAP_TEST_REPORT. Preserve traceable commits without automatic merge/deploy. Next map assignment should obtain GSS redistribution clarity/current reference evidence, assess shared-edge coverage with source owners, and verify any proposed scientific dataset's provenance, acquisition periods and publication contract before adding a functional layer. The local Edge sample does not establish all-browser coverage, legal accuracy, live imagery or whole-map scientific completion.
