# Map engineering verification

## Temporal alignment follow-up, 2026-11-27 (lead accepted)

Branch `feature/time-alignment`. Current source adds an exact dated composite
default plus same-window observation admission; the previous accepted pass below
is historical evidence, not verification of these changes. Runtime commits are
`332c253` (API) and `1b12ee9` (map/delivery). No migration, source-geometry rewrite,
main merge or production deployment was performed.

### Final lead verification

| Check | Result |
| --- | --- |
| Full web suite | **189 tests / 23 files passed**, 13:29:55 UTC, 8.91 s |
| API/PostGIS suite | **181 passed**, 23.82 s; one existing Starlette/httpx deprecation warning |
| Data-quality regressions | **34 passed**; offline metadata checks retain their separate scope |
| Standard web typecheck / production build | Passed on Next 15.5.29; all 11 static pages and the new dynamic imagery route generated |
| Final test correction | Removed an unsupported test-only `getByRole` option; exact string-name matching remains. All 9 time-control cases reran successfully before typecheck/build |
| Ruff / whitespace | API source/tests/migrations and data-quality scripts passed; `git diff --check` passed |
| Independent review | Temporal/API/provider/UTC checks accepted; 90 tile bounds matched Leaflet, and complete PNG/CRC plus malformed-response, cache and abort checks passed |

Edge 158 live checks used desktop **1440×1000**, tablet **768×1024** and mobile
**390×844**. The lead inspected captured source/period and map screenshots.

| View | Jan–Jun 2026 visible tiles ready | Jul–Dec 2025 visible tiles ready |
| --- | ---: | ---: |
| Desktop | 30 / 30 | 35 / 35 |
| Tablet | 35 / 35 | 20 / 20 |
| Mobile | 12 / 12 | 8 / 8 |

All captured visible tiles were complete, with no failed/pending images. Normal
dated proxy responses were 200 with the matching `X-Imagery-Period`; the browser
made no direct WMS or Esri request while in dated mode. These are sampled display
results, not guarantees of provider availability or usable analytical pixels.

Three clearly synthetic, media-free observations traversed actual HTTP intake,
authenticated review and publication: last microsecond of 2025, last microsecond
of June 2026, and exactly 1 July 2026. The dated default admitted only its June
record; the older composite admitted only the 2025 record. Reference mode showed
all three; its 2025 year filter retained the final microsecond of that year. Live
API checks also confirmed `representedYear=2021` separately from archive
`sourceDate=2023-10-05`.

A held older-period API request confirmed old geometry disappears immediately.
Unit and independent checks also cover search/count/detail admission. Period and
mode changes retained the Leaflet instance/camera; remembered periods and
historical-context opt-in worked. Fullscreen, exact accessible control labels,
mobile drawer-to-Time navigation and no horizontal overflow passed. There were
no page exceptions. A New York browser displayed **30 Jun 2026** consistently in
the map drawer and the public evidence record.

After a clean build, the production server passed mobile failure/recovery checks:
an injected 502 tile outage remained explicitly unavailable, preserved its vector
and camera, and made zero undated substitutions. Retry restored **12/12 real
Jan–Jun 2026 PNGs** with the same instance, centre and zoom. Production also loaded
a real Jul–Dec 2025 tile with the matching record. An injected API 503 cleared
record geometry and Retry restored the in-period record without remounting.

All three test records were then withdrawn through the real API: public detail
404 and private detail 200/withdrawn, with seven audit events verified per case.
Only those exact synthetic media-free records were removed afterward, guarded by
IDs, exact titles, withdrawn state and the isolated local application database.
No media objects, existing evidence or reviewer account were removed. No
synthetic public case remains. Evidence is retained under ignored
`.local/time-alignment/`: `browser-results.json`, `timezone-results.json`,
`production-results.json`, `api-live-proof.json`, `source-verification.json` and
`cleanup-results.json`, with associated captures and helpers.

Accepted: consistent **display periods and observation event dates**, explicit
reference vintages, bounded dated delivery, interaction and failure handling.
The composite is a six-month aggregation at 10 m source resolution, not one
acquisition or validated mining analysis. Cold WMS loads can be slow; completed
public tiles cache for five minutes and failures remain uncached. Scientific
calibration/masks/joint-valid coverage, ground truth, GSS terms/topology, current
legal geography and live Google remain unresolved. No source was relabelled to
make its year appear current.

### Earlier specialist checks and diagnostic history

Earlier tile-delivery integration verification: **69 tests / 7 files passed** at
13:18:24 UTC (4.34 s), including the data engineer's 26 same-origin PNG adapter
tests and map imagery/time/provider/camera/viewport regressions. Plain
`node node_modules/typescript/bin/tsc --noEmit --incremental false` and
`git diff --check` passed after the delivery correction; no route generation/build
mutation was performed. Earlier wider verification was **92 / 14 passed** at
13:11:05 UTC, before the same-origin delivery correction; it is not substituted
for current imagery validation. The standard typecheck passed earlier in this
follow-up. The final lead results above supersede these focused counts.

New regressions exercise exact advertised IDs, unsupported/future-period rejection,
inclusive start/exclusive next-period boundary including sub-millisecond source
events, default workspace/preview alignment, old response exclusion from map/
search/count/details, context opt-in, remembered period/preferences, UTC calendar
formatting with a simulated New York viewer, additive query/proxy forwarding,
hook cancellation on `before` changes, Google exclusion/camera handoff in both
directions, consumed initial Google focus, dated raster failures/retries, stale
period callbacks, excluded mask/labels and unchanged Leaflet camera.

Lead's initial live smoke exposed blank dated imagery with 84 WMS requests.
Investigation first found new WMS `params` identity on each raster-status rerender,
causing React-Leaflet 5 redraws/aborts. An interim memoization removed that churn.
The lead then reproduced direct browser `403 text/html`/Chromium ORB responses,
while the identical URL returned `200 image/png` (99,568 bytes) through server Node
fetch. Final delivery therefore uses fixed-source same-origin XYZ PNG `TileLayer`
URLs for all DE Africa display, with native zoom 6–14 and the existing Ghana
display frame. DE Africa waits up to 45 seconds, based on approximately 20-second
successful provider samples; Esri retains 15. Updated regressions exercise exact
URLs/period keys, stable tile nodes/status updates and separate watchdog bounds.
The focused 69-test integration run covered this delivery change before the final
189-test suite. Real same-origin PNG loading/recovery subsequently passed as
recorded above; no broad imagery availability claim is made. Evidence is ignored
in `.local/time-alignment/`. Mocked Google
checks do not verify a live Google key or provider account.

Lead subsequently reported successful same-origin desktop national loading:
**30/30 visible tiles ready**, Jan–Jun 2026, with no external Esri/direct WMS
requests in dated mode. The completed responsive checks above supersede this
initial smoke. Its mobile 390×844
check found the selected-feature drawer covering Time's period selector. Opening
Time now clears selection/details first while retaining admitted feature identity
and the map. Focused follow-up: **17 tests / 3 files passed**, 13:25:37 UTC.
Live browser exact label selection then exposed option text concatenation from
labels wrapping a custom Select wrapper. Separate sibling labels now associate
with the native controls by `htmlFor`/`id`. Exact combobox names, exact label
queries and label text without options are covered in workspace/preview tests.
Focused accessibility follow-up: **24 tests / 4 files passed**, 13:27:57 UTC.

## Previous accepted engineering pass (historical)

Verified 2026-11-27 UTC on `feature/map-engineering`, application commit `d3dd64b`, based on accepted moderation/publication `6cdbcf7`. Lead coordinated the specialist, independently reviewed its changes, reproduced failures in the browser, required fixes and reran acceptance checks. This accepts the implemented engineering pass, not current legal geography or the entire scientific mapping programme.

## Reproducible automated checks

| Check | Result |
| --- | --- |
| `npm.cmd --prefix apps/web run test` | **130 tests / 20 files passed**, final run 09:43:33 UTC, 21.50s |
| `npm.cmd --prefix apps/web run typecheck` | Passed after final source edits |
| `npm.cmd --prefix apps/web run build` | Passed; Next 15.5.29 production build, all 11 static pages generated |
| `apps/api/.venv/Scripts/python.exe scripts/run_api.py test` | **169 passed** against isolated native PostGIS test database in this execution; one existing Starlette/httpx deprecation warning. No API application changes in this map pass |
| API Ruff: `.venv/Scripts/ruff.exe check src tests migrations` from `apps/api` | Passed |
| `apps/api/.venv/Scripts/ruff.exe check scripts/audit_map_geography.py` | Passed |
| `git diff --check` | Passed |
| Agent configuration | Python TOML parsing and local Codex 0.171.0-alpha.13 `app-server --strict-config --print-startup-config` exited 0 |

Regression tests cover bounded/finite GeoJSON, holes/multipolygons, ISO/calendar dates, strict public adaptation, unchanged geometry reuse and updated metadata, omission/withdrawal refresh, cancellation/late responses, date queries before truncation, cutoff-day inclusion, UTC year extraction, initial tile ownership under Strict Mode, partial stalls/retry cleanup, camera handoff, resizing, fullscreen cleanup, legend, keyboard feature inspection and opacity. Existing intake/auth/moderation/public derivative tests remain green. Google tests use mocks; they are not live Google verification.

The permanent custom agent uses the current standalone `.codex/agents/*.toml` schema, with required name/description/developer instructions and high reasoning. Model/provider/permissions inherit. The current collaboration API exposes task names, so this execution explicitly launched `xersxes_map_engineer` and loaded its committed instructions; it did not claim an unavailable custom-role selector. See the [official subagent configuration](https://learn.chatgpt.com/docs/agent-configuration/subagents).

## Live application and browser checks

Native PostgreSQL 18/PostGIS 3.6 on isolated port 55432, API 8000, native media worker and Next server 3000 ran locally without Docker. Development checks were followed by a clean production build and the production server. No production deployment or main merge occurred.

Microsoft Edge 158.0.4370.45 via Playwright inspected **1440×1000, 768×1024 and 390×844**. The lead inspected national and selected-feature screenshots, including the mobile drawer and provider attribution. No page exceptions or horizontal document overflow occurred in these flows. Additional production checks at **320×844 and 390×844** passed live town/road labels (24/36 visible tiles all ready), disabled unavailable analysis controls, API `from`/`to` forwarding, fullscreen Tab/Shift-Tab wrapping and Ghana overview reset without remounting or horizontal overflow.

- The actual coordinate form navigated to Accra, Kumasi, Tarkwa, Obuasi, Prestea and Tamale at zoom 16, in latitude/longitude order, retaining one map instance. Inputs are representative navigation locations, not surveyed town centroids or independent positional control points.
- National, zoom-11 detail and selected-feature views loaded all intersecting visible satellite tiles. Counts were respectively **54/28/35 desktop**, **35/20/20 tablet**, **15/12/8 mobile**, with zero failed/pending tiles at capture. These are viewport-specific measurements, not provider availability guarantees.
- Fullscreen expanded the existing instance; zoom stayed constant. Centre rounding was under 0.00035 degrees at zoom 11 (under half a map pixel), after fixing a reproducible larger resize shift. Escape closed nested panels first, then fullscreen, and focus returned to its control. Legend, loaded-feature list, layer controls and opacity worked. Desktop district stroke opacity changed to 0.279 at the 45% setting.
- The loaded-feature list selected a controlled synthetic public video, opened details and the real evidence record, and played its sanitized derivative: readyState 4, 320×180 frames and advancing playback time. Provider credits remained visible and passed DOM hit testing with the drawer open. This is synthetic verification, not an environmental observation.
- API 503 and malformed public LineString responses showed the recoverable public-data error. Retry restored valid data with no renderer exception or camera reset.
- Controlled tile failures exercised **Esri → Sentinel fallback → unavailable → Retry Esri**. The map instance, zoom, centre and 37 vector paths remained unchanged. Recovery fetched real Esri tiles. The fallback transition was injected; its image availability was separately checked with a real DE Africa WMS GetMap response.
- A held superseded viewport read was aborted (`net::ERR_ABORTED`); the latest viewport won. Three pans within 140ms produced one debounced map request. A visibility-resume refresh of identical data produced **zero SVG `d` attribute mutations** on all three primary viewports.

The local browser API-key configuration was checked as a boolean only: Google is not configured. Google satellite/hybrid live rendering, billing/referrer restrictions and cross-provider native attribution remain unverified. Edge plus a Chromium resource run do not certify Firefox, Safari, physical touch devices or low-memory phones.

## Data quality and source checks

Run from the repository root:

```powershell
apps/api/.venv/Scripts/python.exe scripts/audit_map_geography.py --output .local/map-engineering/geography-audit.json
```

This reads administrative geography in read-only transactions, with a 30-second query timeout. It reads no private evidence and never repairs source geometry. Recorded at `2026-11-27T09:19:19.797437+00:00`:

| Diagnostic | Current result |
| --- | --- |
| Dataset | `gss-phc2021-district261-2023-10-05` |
| Source | 261 districts, 16 regions, 1,043,714 vertices |
| Individual validity / CRS | 261 valid; EPSG:4326 throughout |
| Source shared-edge coverage flags | **69 districts** |
| Independent 0.0003-degree simplification coverage flags | **261 districts**, before decimal serialization |
| Approximate duplicate source area | **18.4813 km²**, sum of areas minus union in EPSG:32630 |

Coverage checks find overlap/edge-matching problems; individual validity does not establish a seamless coverage. The area diagnostic is approximate and is not positional or legal certification. See [PostGIS coverage diagnostics](https://postgis.net/docs/ST_CoverageInvalidEdges.html).

Independent source review confirmed current GSS references still identify PHC2021, and geoBoundaries ADM0 metadata still represents 2007. GSS redistribution terms and current authoritative town/administrative updates remain unresolved. Provider reference labels do not define surveyed town polygons. Esri attribution was checked against service metadata. DE Africa capabilities match the committed layer/style/date; a real Ghana WMS 1.3/EPSG:3857 request returned a 156,273-byte PNG. Sentinel dates identify six-month composite period starts, not exact acquisition instants. See [map sources](../map-sources.md), [GSS census geography](https://statsbank.statsghana.gov.gh/censusatlas/), [geoBoundaries ADM0 metadata](https://www.geoboundaries.org/api/current/gbOpen/GHA/ADM0/) and [GeoMAD specifications](https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html).

## Payload, rendering and resources

Production public responses, with exactly one temporary synthetic published case:

| View | Uncompressed JSON bytes | Features / districts |
| --- | ---: | ---: |
| National, all three viewports | 1,210 | 1 / 0 |
| Kumasi zoom 11, desktop | 433,597 | 38 / 37 |
| Kumasi zoom 11, tablet | 316,329 | 32 / 31 |
| Kumasi zoom 11, mobile | 145,891 | 21 / 20 |
| Six town navigation requests at zoom 16 | 7,430–24,188 | viewport-dependent |

Historical 3.35MB national geometry measurements are not a controlled before/after benchmark for this pass. District suppression below zoom 9 already existed. Whole intersecting districts are still transferred; clipping/vector tiles require a separate evidence-based decision.

A production Chromium 156.0.8078.4 run repeated 32 pans/zoom changes and sampled after explicit garbage collection: one map instance/document, **247–251 DOM nodes**, **749–773 listeners**, **24–30 tile elements**, and **36–38 vector paths**. Cold JS heap was 9,860,804 bytes; subsequent samples ranged 12,094,076–12,729,740 bytes. A prior development sample grew from 14.5MB to 19.2MB and was not treated as a production leak finding. This short run shows bounded sampled DOM/resource counts, not proof of leak freedom or low-end-device performance. No invented FPS or universal latency claim is made.

## Public/private workflow and cleanup

One synthetic colour-pattern video traversed real HTTP upload, native processing, authenticated review, a separately reviewed activity location, public derivative preparation, approval and publication. Public JSON excluded private sentinel/capture fields. After testing, the real withdrawal endpoint was called: a refreshed national map removed the observation without remounting, the public record and media returned **404**, and authenticated private detail remained **200 / withdrawn**. Ten private audit events were verified before cleanup.

The exact synthetic case and its three private/two public storage objects were then removed using ID/title/object-root guards. Existing observations and the local reviewer account were retained. No user evidence was deleted. Browser captures, scripts, fixture receipts and measurements remain under ignored `.local/map-engineering/`; portable regression coverage is committed in `apps/web/tests`.

## Lead acceptance and unresolved work

Five defects found during independent/live review were fixed and re-reviewed: date-only cutoff omission, stalled initial tile ownership, permissive date parsing, old focus replay during fallback, and resize centre drift. No remaining blocker was found in those fixes. Engine/provider choices, public-only contracts and source geometry were preserved.

Accepted: implemented controls, current backend integration, visible satellite imagery, error recovery, regression checks and bounded sampled rendering behaviour. **Unresolved:** legal/current geography, source/display shared-edge defects and GSS terms; independently surveyed overlay alignment; live Google and broader browser/device coverage; authoritative concession/disturbance/model data; true dated imagery comparison and longer hardware-specific profiling. The country mask is presentation based on an older outline. These constraints prevent declaring the whole map scientifically complete.
