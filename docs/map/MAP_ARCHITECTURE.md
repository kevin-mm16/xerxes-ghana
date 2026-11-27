# Map architecture

## Current temporal display contract, 2026-11-27

`MapExplorer` workspace and home preview default to the latest advertised,
completed six-month `gm_s2_semiannual` period: currently Jan–Jun 2026. The
`ImagerySelection` prop is either `{ mode: "reference" }` or
`{ mode: "dated", periodStart: <exact catalog ID> }`. Primitive map adapters keep
their optional-prop reference default for location/review previews. The explorer
retains separate layer preferences by mode and remembers the last dated period.

`services/imagery` maps exact advertised IDs to half-open UTC intervals:
`[January 1, July 1)` or `[July 1, January 1 of the next year)`. An unsupported ID
produces unavailable imagery and no observation request/admission. There is no
nearest-year lookup in dated mode. The six-month composite combines acquisitions;
its 10 m source resolution is not proof of exact pixel dates, current mining,
cloud-free coverage or scientific quality. Catalog verification is separate.

`BrowserMaps` starts dated Leaflet without waiting for optional Google config and
never routes dated imagery through Google. Reference mode retains optional Google
and Esri/Sentinel recovery. Both adapters retain the latest camera on handoff and
consume old initial feature focus when restoring it; new focus requests navigate.
Period changes keep the Leaflet map and vector geometry, replacing only keyed
raster sessions. Old tile callbacks/watchdogs/retries lose their active session.
DE Africa display uses a stable same-origin XYZ `TileLayer` URL,
`/api/imagery/{exact-period}/{z}/{x}/{y}`, for dated imagery and reference fallback.
The fixed-source server adapter constructs WMS 1.3/EPSG:3857 requests, without
client-supplied destinations or credential forwarding. It validates exact
periods, tile coordinates/frame, PNG dimensions/size/chunks/CRC and bounded upstream
responses. Only tiles intersecting the existing Ghana display frame are requested;
native zoom is 6–14 and retained buffer is zero. The display frame is not a legal
boundary or monitoring geofence. This replaces the interim memoized browser WMS
adapter after real browser `403`/ORB responses despite successful server PNG fetch.
DE Africa's watchdog is 45 seconds to accommodate measured approximately 20-second
provider samples; Esri's remains 15 seconds. Raster status updates retain the tile
node/URL and cannot trigger a WMS parameter redraw. Dated failures remain
explicitly unavailable and retry the same period; they never substitute undated
imagery. Partial batches retain usable tiles and existing bounded retry behavior.

The same selected interval goes to public `map/features` as inclusive `from` and
exclusive `before`, before the service cap. The API rejects `before` plus `to` and
reversed/empty half-open ranges. Hook query identity includes `before`. Immediate
client UTC-date admission excludes out-of-period/undated observations while a new
request is pending. Search, counts, map features and details use admitted data.
Relative observation filters and record-year controls appear only in reference
mode, where they remain independent of imagery. Reference year intervals also
use exact exclusive next-year boundaries; rolling windows retain inclusive `to`
when that is the earlier upper bound. The API's full timestamps govern rolling
cutoffs; public calendar dates are not re-filtered against an instant.

Dated layers default to observations only. GSS 2021 census districts may be
explicitly enabled as historical context, with `representedYear` independent from
the source archive's `sourceDate`. Unknown/other-year districts are excluded from
this context. The 2007 focus mask, unknown-date provider labels, demo coverage and
analysis without a compatible acquisition-period contract are excluded. Navigation
bounds remain presentation only. Drawers render public observation/calendar dates
in UTC and never invent unknown represented years. The Time panel and persistent
source status expose the selected period, provider, catalog check and limitations.
Opening Time closes selected feature details first, preventing the mobile drawer
from covering period controls without changing the camera or admitted features.
Time and period selects use separate visible labels associated by `htmlFor`/`id`,
keeping option text out of their accessible names.

The lead accepts this display contract after the final 189-test web suite,
standard typecheck/production build, 181 isolated PostGIS tests and responsive
real-PNG period/failure/retry checks. Normal imagery headers matched exact period
URLs. Held responses removed old data immediately; production failure preserved
the same map camera and public vector, and Retry recovered real PNGs. Public
drawer and report calendar dates agreed for a New York viewer. This acceptance
does not establish exact pixel acquisition dates, calibrated analysis, ground
truth, concessions, legal/current boundaries or broad browser coverage. Google
handoff remains mock-tested. The lead completed guarded withdrawal and cleanup of
the three exact synthetic no-media records after public 404/private 200-withdrawn
and audit checks; no media objects or existing evidence/reviewer were removed.
Final evidence is lead-owned in [MAP_TEST_REPORT.md](MAP_TEST_REPORT.md).
Scientific provenance and human publication gates remain separate.

The earlier architecture below is retained as historical engineering context;
this temporal contract supersedes its undated-only base and record-year decisions.

Decision date: 2026-11-27. Retain Leaflet and optional Google: existing adapters, attribution, camera handoff, public data and tests already work; no measured reason justifies engine migration, paid service, vector tiles, clustering or workers.

## Ownership

1. `MapExplorer`: user state, current bbox/layer eligibility, public selection, record filters, accessible toolbar/panels.
2. `useMapFeatures`: debounce, AbortController, generation checks, latest response reconciliation. Reuse identical geometry only within the current successful response; no long-lived evidence cache. Fresh success removes absent records; failures clear public data. Visible pages refresh every 60 seconds and on visibility return, with a 12-second composed request timeout. Date/year `from`/`to` bounds are included in the query identity and forwarded before the API's feature cap; relative windows advance each minute. The API's full timestamp range governs rolling periods: date-only public `observedAt` must not be compared with an instant to repeat that cutoff locally. Year extraction and query bounds use UTC. The year chooser describes loaded observation years and retains All even after an empty filtered result.
3. `services/map-data` and validation utility: public API query, runtime shape/coordinate/size validation, explicit whitelisted adaptation and public-media gate. Neither adapter sees capture coordinates, uploader data, review keys or private media.
4. Shared map utilities: WGS84 bounds/coordinate parsing, display outline, vertex conversion, reference zoom tiers and style. Source geometries remain unchanged.
5. `BrowserMaps`: provider config, lazy browser import and camera handoff. Leaflet/Google adapters render shared feature types and per-layer opacity. Controls outside adapters preserve camera and map instances. Leaflet observes container size changes and invalidates pixel size with center-preserving pan and animation disabled, allowing only normal pixel rounding. A restored camera consumes any old initial feature-focus object; later new focus objects still navigate. Fullscreen is a fixed viewport expansion with scroll restoration and keyboard focus bounds, not a browser native fullscreen request. Nested panels/details take Escape first. Google retains Data geometry when public metadata changes, updating title properties separately. A collapsible legend also exposes the loaded-feature list for keyboard inspection.
6. `EarthBaseLayer`: provider-local batch/retry/watchdog lifecycle. Parent initialization preserves child-owned pending-tile batches; layout activation supports React Strict Mode without treating old-provider events as current. Raster transitions do not mutate vector geometry. Failed partial batches preserve usable tiles and expose bounded manual recovery; wholly failed batches use Sentinel then unavailable.
7. API/PostGIS: existing immutable imported reference releases, indexed spatial filtering, full source geometry, approved/public-summary joins and public derivative delivery. No persistence or endpoint contract change planned.

## Geographic and scientific contract

API/GeoJSON: `[longitude, latitude]`, EPSG:4326. Leaflet: `[latitude, longitude]`; Google: `{lat,lng}`. Navigation bounds and inverse ADM0 mask are presentation only. GSS districts are 2021 census references, never concessions or monitoring eligibility. Demo coverage is separate from public generalized locations. Provider labels do not define surveyed towns. Imagery dates are variable unless a WMS catalog date is supplied; record-year filters never change imagery.

Runtime validation rejects unsupported/invalid shapes rather than repairing, closing rings, swapping axes, clamping or simplifying source geography. Limits: 1,000 features, 100,000 vertices per feature, 500,000 vertices total; finite 2D WGS84 coordinates, nonempty closed polygon rings, allowed layer/type pairings and approved observation status. Dates must be valid ISO calendar dates or timezone-qualified ISO timestamps. Client validation prevents malformed renderer input but does not establish polygon topology or legal accuracy. Geometry reuse compares exact values and never hides changed public metadata or withdrawn features. Media still passes the existing explicit public-derivative validator/whitelist.

## Deferred decisions

The current read-only geography audit (`2026-11-27T09:19:19.797437+00:00`, `.local/map-engineering/geography-audit.json`, reproduced by `scripts/audit_map_geography.py`) finds 69 source shared-edge coverage flags and 261 after independent 0.0003-degree simplification, despite all 261 source geometries being individually valid EPSG:4326. Source summed area minus union area is approximately 18.4813 km² in UTM30N; it is an aggregate overlap diagnostic, not positional/legal accuracy or simplified-layer area. Preserve original geometries and separate display processing from coverage eligibility; a renderer/style change cannot resolve these data-quality issues.

Current licensed authoritative boundary/reference coverage and shared-edge repair require source-owner work. Clipped display geometry, vector tiles, worker parsing and clustering require payload/render profiles first. No fabricated analysis layer, external geocoder or new paid provider is introduced. Live Google verification requires a valid restricted public browser key.

The lead and independent reviewer accept this engineering pass. Final full web tests (130/20 files), typecheck/build and the current execution's 169-test real PostGIS suite pass; production Edge checks cover the recorded responsive sizes, six target towns, public-video inspection, attribution and recovery. MAP_AUDIT summarizes measured payload/render behavior; MAP_TEST_REPORT records final evidence, completed 32-cycle resource measurements and guarded synthetic fixture cleanup. This does not establish full scientific-map completion or live Google behavior; no working Google browser key was configured.
