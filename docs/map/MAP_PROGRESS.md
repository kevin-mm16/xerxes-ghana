# Map progress / resume

## Current assignment: temporal alignment, 2026-11-27

Branch `feature/time-alignment`; lead owns integration/review/commits. Actual
specialist invocation was task `xersxes_map_time`, explicitly instructed to read
and apply `.codex/agents/xersxes_map_engineer.toml`, AGENTS and both map/data
progress files. The client exposed no custom-role selector. Data specialist owns
backend/public-date/represented-year changes, the fixed-source tile adapter and
four data documents. Map specialist owns existing frontend/renderers/tests and
four map implementation records; the lead owns final `MAP_TEST_REPORT.md`,
integration, runtime QA, fixture cleanup and acceptance.

Implemented: default latest completed advertised Jan–Jun 2026 composite in both
explorer variants; Time/source panel with exact six-month picker and explicit
reference mode; no nearest-period or undated fallback in dated mode. Half-open
UTC `from`/`before` governs observations server-side and immediate client admission;
search/counts/details use admitted data. Reference year queries now also use
exclusive next-year bounds without losing sub-millisecond events; rolling date
behavior remains API-authoritative. UTC calendar formatting preserves public
event dates regardless of viewer timezone. Census represented year is separate
from archive date, with unknown years explicit.

Dated defaults observations only; known GSS 2021 context is opt-in. Undated labels,
2007 focus mask, demonstration coverage and incompatible analysis are excluded.
Mode preferences/last dated period, Leaflet camera, optional Google handoff and
new explicit feature navigation are retained. Dated Leaflet starts without
waiting for optional Google config. Raster sessions isolate period callbacks and
preserve vectors. Lead's initial live WMS abort/redraw reproduction led to
an interim memoized WMS adapter. The final browser blocker was reproducible
`403 text/html`/ORB from direct WMS while the identical server fetch returned a
real PNG. All DE Africa display now uses fixed same-origin XYZ PNG tiles for the
exact catalog period. Native zoom 6–14, Ghana display-frame bounds and zero
retained buffer bound display requests; DE Africa's measured approximately
20-second source samples justify a 45-second watchdog, while Esri retains 15.
The mobile Time-panel overlap is fixed by closing selected details when opening
Time; its selects have separate clean associated labels. Features and camera are
preserved. PNG signature/dimensions/chunks/CRC validation rejects malformed source
responses; the adapter has 36 focused tests.

The lead accepts the implemented display alignment. Final full web verification:
**189 tests / 23 files passed**, 13:29:55 UTC, 8.91 s. A subsequent test-only exact
unsupported-option selector correction changed no runtime behavior; all nine Time
cases passed again at 13:34:26 UTC. Standard typecheck and Next 15.5.29 production
build passed, generating 11 static pages. The isolated real PostGIS API suite
passed **181 tests** in 23.82 s; **34 metadata-quality tests** and Ruff passed.

Live local Edge checks covered 1440×1000, 768×1024 and 390×844. Recorded ready
tiles were **30/35/12** for Jan–Jun 2026 and **35/20/8** for Jul–Dec 2025. Normal
proxy responses were 200 PNG with period headers matching requested URLs. Held
period requests immediately removed old paths/details; only the appropriate one
of three synthetic dated records appeared before API caps, while Reference showed
all three. Year 2025 retained the last sub-millisecond event. Historical GSS opt-in,
remembered periods, fullscreen map/camera, mobile Time controls and no page error/
horizontal overflow passed. New York drawer/report both displayed 30 Jun 2026.

Production mobile injected-502 imagery failure preserved the one public vector,
showed unavailable with no Esri substitution, then Retry loaded 12/12 real PNGs
with the same map ID/center/zoom. An older 2025 period loaded matching real imagery
and its record; API 503/Retry recovered. These are local Edge results, not broad
browser/device coverage or live Google verification; Google remains mock-tested.
Exact final evidence belongs in the lead-owned MAP_TEST_REPORT and ignored
`.local/time-alignment/` artifacts.

Source and implementation documentation are frozen. The lead completed real
withdrawal of all three synthetic fixtures: public 404/private 200-withdrawn and
seven audit events each were verified before guarded deletion of only those exact
no-media records. App database host/port, titles and state were checked; zero media
objects were removed, existing evidence/reviewer retained, and no synthetic public
records remain. Evidence is ignored in `.local/time-alignment/cleanup-results.json`;
the final record is [MAP_TEST_REPORT.md](MAP_TEST_REPORT.md). Lead owns the final
traceable handoff; no merge/deploy is authorized automatically. Source/catalog success does not
validate analytical pixel quality: calibration, ground truth, concessions,
scientific mining/change outputs, GSS licensing/current geography and topology
remain unresolved. No scene processing, mining inference, raw geometry repair or
new dependency was introduced. Historical evidence remains below and in data
progress; the next scientific work retains the Tarkwa–Prestea pilot priority.

## Previous accepted assignment (historical)

Updated 2026-11-27. Branch `feature/map-engineering`; implementation baseline `6cdbcf7`. Specialist task invocation explicitly read `.codex/agents/xersxes_map_engineer.toml` and AGENTS; custom-role selector was not available. No previous progress file existed.

Completed: source audit of web adapters/hooks/services, geometry/utilities/providers, public API queries, migrations and relevant tests; wrote MAP_AUDIT, MAP_ARCHITECTURE, MAP_IMPLEMENTATION_PLAN before architectural edits. No engine/provider replacement, source rewrite or backend contract change planned.

Implemented and source frozen: runtime geometry validation with explicit limits; current-response structural sharing; 12-second request timeout; 60-second visible-page/visibility refresh; pre-cap server date/year forwarding and rolling relative windows; tile stall/retry lifecycle cleanup and recovery status; shared district-tier threshold; provider-neutral fullscreen/legend/opacity/loaded-feature access; resize without camera reset; mobile drawer attribution strip; label-error reset. Leaflet/Google remain in place, API/persistence/source geometries untouched. Google metadata changes retain Data geometry.

Five integration QA corrections were implemented and independently accepted: removed the redundant local rolling cutoff over date-only public dates while retaining authoritative API ranges/abort-generation defenses; preserved initial child-owned pending tiles through parent effects and Strict Mode; used center-preserving resize pan; required valid ISO/calendar dates; suppressed replay of consumed initial feature focus when restoring the fallback camera. Later new focus objects still navigate. Year extraction/query bounds use UTC. Backend public-date serialization remains the existing contract; this pass did not alter API timezone behavior.

Final verification supersedes earlier focused counts: lead's `npm.cmd --prefix apps/web run test` passed **130 tests / 20 files**, 2026-11-27 09:43:33 host time, 21.5s. Typecheck and production build passed on Next 15.5.29; Ruff passed. The current execution's coordinated real PostGIS suite passed **169 API tests** before the final frontend-only corrections; API code did not change. Specialist's last focused correction run passed **49 tests / 6 files** at 09:42:52, with typecheck/diff check clean. Historical 2026-11-12 evidence remains historical.

Lead production Edge QA: desktop 1440×1000, tablet 768×1024, mobile 390×844; all six target towns reached via coordinate UI at zoom 16 in the same map instance. National/detail/selection visible Esri tiles were all ready (54/35/15, 28/20/12 and 35/20/8 respectively). Attribution hit testing, fullscreen zoom/instance retention with center rounding below 0.00035 degrees at zoom 11, nested Escape/focus, keyboard loaded-feature inspection and public synthetic video readyState 4/playback passed. API 503/malformed-response retries and Esri → Sentinel → unavailable → Esri retry preserved camera/37 district paths. Three pans within 140ms produced one request; visibility refresh produced zero SVG `d` mutations. Aborted superseded reads are expected. This is one local Edge session across three viewport sizes, not broad browser/device coverage or geographic certification.

Current response measurements: national **1,210 bytes**, one synthetic published QA case, zero districts; Kumasi zoom-11 desktop **433,597 bytes / 38 features / 37 districts**, tablet **316,329 bytes / 32 features**, mobile **145,891 bytes / 21 features**. Evidence remains ignored in `.local/map-engineering/browser-results.json`, `failure-profile-results.json`, `playback.json` and associated captures/scripts. Do not commit synthetic IDs, credentials, private media or QA captures. Live Google remains unverified because no working browser key is configured.

Lead read-only geography evidence: reproducible SELECT-only `scripts/audit_map_geography.py` writes ignored `.local/map-engineering/geography-audit.json`, `verifiedAt: 2026-11-27T09:19:19.797437+00:00`; dataset `gss-phc2021-district261-2023-10-05`, 261 districts/16 regions, individually valid EPSG:4326, 1,043,714 source vertices. Distinguish **69 source shared-edge flags** from **261 flags after independent 0.0003-degree simplification**, before GeoJSON decimal serialization. Approximate **18.4813 km²** is summed source area minus union in EPSG:32630 (UTM30N), not simplified-layer area or a positional/legal certificate. Source/display coverage defects remain unresolved; do not repair from this diagnostic. The script queries administrative references only, uses read-only transactions and leaves source geometry intact.

Unresolved source constraints: old 2007 ADM0 visual outline; GSS PHC2021 licensing and current measured shared-edge issues; Esri/Google acquisition dates vary; committed DE Africa catalog is dated verification, not live freshness, with six-month composites labelled by period start. No official concessions/model/verified mining/change outputs available. No legal accuracy, real-time imagery or broad browser/device claim. No new manual base selector without a suitable verified dataset/provider contract.

Lead final verification is recorded in [MAP_TEST_REPORT.md](MAP_TEST_REPORT.md): 32 production navigation cycles in Chromium 156 kept one map/document, 247–251 nodes and bounded sampled tiles/paths; warm sampled JS heap was 12.09–12.73 MB (decimal MB). Edge 158 also passed live labels, API date bounds, overview, fullscreen Tab trapping and no horizontal overflow at 320/390px. Real withdrawal removed the synthetic public record from refresh; public record/media 404 and private review 200/withdrawn were verified, then only that exact synthetic case and its three private/two public objects were cleaned with guards. Lead owns commits and final handoff; no automatic merge/deploy. No source edits are pending from the specialist. Next map work should resolve GSS licensing/current source reference and coverage topology with source owners; any new concessions/scientific analysis layer needs authentic licensed data, acquisition-period/provenance and publication contracts first.

The independent reviewer and lead accept this engineering pass. The full scientific map remains unresolved because source/legal/coverage issues and missing datasets persist. Resource/cleanup verification is complete for this engineering pass. MAP_TEST_REPORT is the lead-owned final evidence record. Resume source-owner/licensing/topology work next; no application fix remains pending from this assignment.
