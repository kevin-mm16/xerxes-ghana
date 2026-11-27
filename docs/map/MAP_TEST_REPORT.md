# Map engineering verification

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
