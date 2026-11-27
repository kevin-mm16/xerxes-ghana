# Data engineering progress / resume

Updated 2026-11-27 on `feature/time-alignment`; the foundation work recorded below
was completed on `feature/data-quality-foundation`. User priority: improve data
quality through a permanent dedicated data engineer. First satellite pilot
remains the user-selected **Tarkwa–Prestea** corridor; nationwide ingestion or a
demonstration result is not the priority.

## Temporal alignment continuation, 2026-11-27

Lead created `feature/time-alignment` and invoked task `time_contract_data`,
explicitly instructing it to read/apply the committed
`.codex/agents/xersxes_data_engineer.toml`, AGENTS and both progress records.
The client exposed a task-name invocation; it did not select a custom role.
Map task `xersxes_map_time` independently applies the map agent configuration.
The lead owns integration, independent review, final tests/restart and commits.

Agreed contract: default dated display uses exact advertised semiannual
`gm_s2_semiannual` / `simple_rgb` IDs; latest is January-June 2026, not a current
scene. Source period and reviewed observations share the half-open UTC window.
No Esri/Google or another period silently substitutes on dated failure; old or
unknown-vintage geography/labels remain separately dated context. Technical
display alignment does not clear scientific, permission, human-review or
publication gates. Existing Tarkwa-Prestea pilot work below remains pending.

Data/backend ownership in this continuation:

- Added exclusive timezone-qualified `before` beside existing inclusive `to`;
  reject using both and reject `from >= before`. SQL filters authoritative event
  timestamps before LIMIT, with no millisecond end-of-day approximation.
- Map/detail public `observedAt` share UTC calendar serialization and retain
  date-only precision. Added optional GSS `representedYear` (existing census_year
  2021), separate from archive `sourceDate=2023-10-05`; no migration/source repair.
- Maintained all four data documents and retained bounded public-source checks
  under ignored `.local/time-alignment/`. The checked-in catalogue is unchanged;
  its November 7 verification time is not replaced with a satellite-only check.
- Follow-up source report completed 2026-11-27T13:05:24.338658Z: 19 exact WMS
  date IDs and three small central-Ghana display PNGs (2017-01-01, 2021-07-01,
  2026-01-01) with request metadata and retained-byte hashes. An earlier 2017
  request timed out at 25 seconds; local documentation fetch was HTTP 403 while
  the primary page was readable through browsing. Keep those access limits and
  sample transparency explicit; no national pixel/analysis acceptance.
- Focused coordinated PostGIS tests: **36 passed in 2.52s**; lead's subsequent
  full suite passed **181 in 23.82s**, one existing Starlette/httpx warning.
  Ruff checks passed; final browser/web acceptance is recorded below.
  New synthetic cases cover interval ends,
  offsets/microseconds, pre-cap filtering, invalid/ambiguous bounds, preserved
  inclusive-to semantics, non-UTC DB-session dates and census/archive separation.

Map engineer owns frontend query/type/helper/control/renderer changes,
empty-intersection suppression and dated unavailable/camera behaviour. Lead owns
the imagery contract's cross-document integration and final browser acceptance.
No data-agent server restart, commit, push, merge or deployment. Before resuming,
read the temporal contract in DATA_CONTRACTS and the lead's latest map test report;
do not treat the foundation's historical map results as this feature's tests.

### Same-origin dated tile delivery follow-up

Lead later reproduced a browser transport blocker: direct DE Africa tiles were
HTTP 403 HTML/ORB failures (54 requests), while the same URL succeeded via ordinary
Node server fetch as a real PNG. Lead explicitly assigned the data specialist
three new web files as an exception to map/frontend ownership:
`app/api/imagery/[period]/[z]/[x]/[y]/route.ts`,
`src/services/dated-imagery-proxy.ts` and
`tests/dated-imagery-proxy.test.ts` under `apps/web/`.
Map specialist owns the Leaflet URL template, bounds, provider watchdog and all
other frontend integration; lead owns live acceptance and full build/checks.

Implemented fixed-source same-origin delivery: exact completed catalogue period,
canonical XYZ zooms 6..14, shared Ghana navigation frame plus five-tile padding,
server-computed EPSG:3857 BBOX, 256x256 PNG. No arbitrary URL/query, client cookie
or authorization is forwarded. Redirects are rejected, fetch/streaming is bounded
by 30 seconds / 2 MiB, and PNG signature/IHDR dimensions, complete chunk framing,
per-chunk CRC32, nonempty contiguous IDAT and terminal IEND are checked. Returned
source bytes remain unchanged. Only validated success gets public cache headers
for 300 seconds; errors remain `no-store` with safe status/reason. Cache/delivery
time never replaces the source period or catalogue check time.

Independent review reproduced cached acceptance of an IHDR-only truncated PNG in
the first validator; the complete chunk/CRC gate now rejects that case and other
truncated/corrupted structures. Final focused proxy tests: **36 passed / 1 file**,
2026-11-27 13:21:23 host time; 0.647 seconds total, including zoom endpoints,
body-stall deadline and the independent review regressions.
No Next type generation/build, Python/DB suite, source-data
mutation, dependency install or server restart was performed by the specialist.
Lead production browser/full frontend acceptance is complete as recorded below.
Reproduce with `npm.cmd --prefix apps/web run test -- tests/dated-imagery-proxy.test.ts`.
Keep this delivery fix separate from the still-blocked scientific pilot below.

### Final lead acceptance / resume state

API/runtime/test code is frozen in lead-owned local commits `332c253` (API) and
`1b12ee9` (web). Final checks: **181 API tests / 23.82s**, **189 web tests / 23
files / 8.91s**, **34 standalone satellite-quality tests**, Ruff, standard
typecheck and Next **15.5.29** production build all passed. The web total includes
the 36 accepted PNG-proxy tests; independent review also passed 90 XYZ/3857
projection checks and resolved the truncated-PNG cache finding.

Lead's production Edge desktop/tablet/mobile sessions loaded real January-June
2026 PNGs **30/35/12** and July-December 2025 PNGs **35/20/8**. Live half-open
event checks admitted June 30's last microsecond, excluded July 1, and admitted
December 31's last microsecond in the older period. Reference all-three-fixture
and 2025-year filtering, census represented 2021 versus archive 2023 HTTP fields,
and America/New_York **30 Jun 2026** map/report dates passed. No JavaScript error,
horizontal overflow or mode-switch camera reset was observed. A forced dated
502 recovered **12/12** real PNGs with the same camera/period and no undated
fallback; API 503/retry also recovered.

The earlier direct-browser WMS 403/ORB blocker is resolved for these measured
production sessions; live acceptance is no longer pending. This is acceptance
of display delivery and temporal filtering, not scientific calibration, AOI
usable-pixel coverage, ground truth, mining analysis or legal/census accuracy.
Existing census permission/topology issues and the scientific pilot's blocked
gates remain. Controlled cleanup is complete: the lead verified all three QA
withdrawals as public 404 / authorized private 200-withdrawn and seven audit events
per case, then deleted only those exact media-free fixture rows under identity,
title, withdrawn-state and local application-database guards. No media objects,
existing evidence or reviewer were removed; no synthetic public QA record remains.
Detailed ignored evidence is `.local/time-alignment/cleanup-results.json`; no
fixture IDs, titles or private fields belong in these data documents. Lead owns
[MAP_TEST_REPORT](../map/MAP_TEST_REPORT.md) and final source/cleanup evidence.
This final data update changes documentation only; no runtime mutation, merge,
deployment, dependency install or new source ingestion was performed.

Reproduce focused integration checks only after reserving the shared `*_test`
database with the lead: load the existing `.env` through `python-dotenv`, then
run pytest on `apps/api/tests/test_spatial.py`, `test_boundaries.py` and
`test_public_dates.py` using `apps/api/.venv/Scripts/python.exe`. The lead's full
suite remains `apps/api/.venv/Scripts/python.exe scripts/run_api.py test`.

## Foundation ownership and actual invocation

Lead appointed task `xersxes_data_engineer`, explicitly instructed it to read/apply
`.codex/agents/xersxes_data_engineer.toml`, AGENTS, map progress and imagery
contracts. The available delegation client exposed a task name, not a custom-role
selector. No claim is made that the client selected/loaded a role automatically.
Read this file and that configuration before resuming. Lead owns integration,
independent review, commits and acceptance; no automatic merge/deploy.

Data engineer owns the four `docs/data/` records and
`scripts/check_satellite_metadata.py` / `scripts/tests/test_satellite_metadata.py`.
Lead owns agent config, AGENTS, README, Git ignore exceptions and CI integration.
Map/source specialist supplied bounded public STAC/COG research; source/data
contracts and rendering stay separate. No shared runtime/API/map contract changed.

## Foundation work completed

- Inspected repository source/import/coverage/intake/media/publication contracts
  without auditing/exporting private intake rows. Created
  [inventory](DATA_INVENTORY.md), [contracts](DATA_CONTRACTS.md) and
  [quality report](DATA_QUALITY_REPORT.md) with use-specific suitability and gaps.
- Coordinated fresh reference-only audit: 2026-11-27T10:08:57.248578Z,
  `.local/data-quality/geography-audit.json`; 261 districts / 16 regions, all stored
  individually valid EPSG:4326; 69 source-resolution shared-edge flags versus
  261 after independent simplification; 18.4813 km² summed area minus union UTM30N.
  No geography repair or eligibility change.
- Recorded official provider/version/calibration/legal references and exact
  bounded public-source evidence. Recent catalogue items exist 2026-11-26 across
  all four tiles; this is separate from historical 2023/24 access proof and
  unassessed AOI pixel quality. No accepted pair or analytical output.
- Implemented stdlib local-only metadata preflight with fail-closed provenance,
  calibration/grid/baseline/time/input-budget checks, retained-byte hashes and
  explicit analysis/publication separation. No network fetches, raster writes,
  database access, source changes or new dependencies in the gate.
- Added meaningful synthetic unit/CLI regression cases and addressed independent
  review reproductions: huge integer/platform/geometry-type failures, timestamp
  UTC overflow, control-character URLs, exact asset paths, unknown baseline,
  coherently wrong native-grid metadata, declared units and C1 offset semantics.

## Foundation verification and retained evidence

Final specialist verification completed around 2026-11-27 10:19 UTC:
**34 stdlib tests passed**, Ruff format/check passed. Independent reviewer also
ran 34 tests and retained real C1 metadata, then exercised the reproduced malformed
input/calibration/grid/unit cases; no unresolved source-code blocker was reported.
Lead's three real-input CLI cases passed their expected outcomes: recent 8-item C1
metadata exited 0; legacy offset conflict exited 1; historical single-tile PB05.09
exited 1. All three retained analysis blocked/publication unapproved. Evidence is
`.local/data-quality/lead-verification.json` and `lead-*-101647.json`.

These checks concern the standalone metadata gate. No fresh application/web or
PostGIS suite was run by the data specialist for this change; lead owns broader
regression scheduling and acceptance. Historical map results retain their dates.

Reproduce from repository root (no database required):

```powershell
apps/api/.venv/Scripts/python.exe -m unittest discover -s scripts/tests -p "test_satellite_metadata.py" -v
apps/api/.venv/Scripts/python.exe -m ruff check scripts/check_satellite_metadata.py scripts/tests/test_satellite_metadata.py
```

Existing ignored evidence to preserve:

- `.local/satellite-pilot/research/source-handoff.json`: exact URLs/IDs, source
  citations, fixture checksums, retrieval times, calibration and masks proposal.
- `c1-corridor-last90days-20261127-search.json` and
  `c1-corridor-freshness-20261127.json`: one bounded current page, no pixels.
- `cog-window-verification.json`: six historical 32×32 native-window responses;
  retained-range hashes only. Metadata/COG files are not committed.
- `.local/data-quality/current-stac-preflight.json`: lead's first real 8-item run;
  preserve rather than overwrite. New verified revisions use new output names.

## Blocking conditions before analysis/publication

No independently resolved item calibration, exact full AOI footprint proof,
AOI cloud/shadow/nodata/saturation or joint-valid pixel measurement, approved
seasonal comparison/quality thresholds, validated reference method or accepted
pair. Legacy offset conflict quarantined; PB05.09 excluded by narrow pilot policy.
GSS redistribution/current-reference and coverage topology remain unresolved.
Missing concessions/rivers/ground-truth/models are not substituted with mocks.

Do not relax gates or represent source accessibility, a passing preflight, a
32×32 sample, all four tile names or a low scene cloud percentage as scientific
acceptance. Do not describe spectral change/citizen claims as proof of illegal mining.

## Next bounded assignment

1. Lead independently reviews/finalizes this foundation and records final checks.
2. Data engineer prepares a versioned operational AOI, candidate seasonal windows,
   quality thresholds and bounded native calibration/coverage verification plan
   with exact source evidence. No nationwide archive or arbitrary public URLs.
3. Data/map engineers agree geometry/raster CRS/grid, acquisition periods,
   provenance/quality/unavailable states before proposing a shared endpoint or
   display change. Lead accepts the reviewed contract and method.
4. Only then process one small reproducible pilot with masks, uncertainty and
   reference evidence; a public product requires separate human publication.

Keep raw data, credentials, private evidence and captures ignored. Coordinate
dependency installs/backend tests/server restarts with lead. Preserve unrelated
work; no independent commits, push, merge or deployment.
