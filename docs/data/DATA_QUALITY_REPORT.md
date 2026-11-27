# Data quality report

Foundation assessed 2026-11-27. Scope: repository source/contract inspection, administrative
reference-only SELECT diagnostics, retained public satellite metadata and bounded
source-agent access evidence. No private contributor rows/media were audited;
no source geometry, application data, database schema or publication state changed.
Results concern named uses. A missing/unassessed source is not a failed dataset.

## Temporal display alignment, 2026-11-27

This later application-contract change keeps source windows, observation event
dates, census vintage, archive processing and publication times distinct. It adds
an exclusive `before` filter before the public map result cap, UTC calendar-date
serialization shared by map/detail, and GSS `representedYear` from stored
`census_year`. Existing inclusive `to`, source geometry, privacy, authenticated
publication/withdrawal and coverage eligibility remain authoritative.

Live bounded GetCapabilities at **2026-11-27T12:00:34.661751Z** returned
1,294,960 bytes and advertised `gm_s2_semiannual` / `simple_rgb` with the same
19 exact dates as the committed catalogue: 2017-01-01 through 2026-01-01, default
2026-01-01. The provider's capability abstract still mentions 2017-2021 while its
time dimension includes 2026; the exact dimension supplies selectable IDs, and
the [primary specification](https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html)
supplies January-June / July-December semantics. No unsupported period is inferred.

A single initial central-Ghana EPSG:3857 / 256x256 PNG for `2026-01-01` returned
156,273 bytes at **2026-11-27T12:01:52.087830Z**, SHA-256
`38864d3e0cc6f7e0452ca8b083eba71cd261ffe3616e638642bcedc6353e529e`.
Retained follow-up requests/check times/hashes are in ignored
`.local/time-alignment/source-verification.json`; this is satellite-display
verification, not full-country pixel availability, independent calibration,
per-pixel acquisition, cloud/usable coverage or analytical acceptance. The
checked-in catalogue's earlier `verifiedAt` remains unchanged.

Retained follow-up completed **2026-11-27T13:05:24.338658Z**: the same 19 date IDs
and three 256x256 central-Ghana PNGs for 2017-01-01, 2021-07-01 and 2026-01-01
(154,227 / 151,435 / 156,273 bytes; hashes/requests in the ignored report).
Their display alpha had 62 / 1 / 0 fully transparent pixels respectively; these
are sample rendering measurements, not source quality masks or full coverage.
An earlier 2017 sample request timed out at 25 seconds before a later request
succeeded. The local provider-document fetch returned HTTP 403 while the primary
specification was readable through browsing; the report preserves that distinction.
Advertised periods and later access success do not guarantee service availability.

Lead's subsequent browser diagnosis found direct provider requests returning
HTTP 403 HTML/ORB failures for all 54 requested tiles, while a Node server fetch
of the same URL returned HTTP 200 PNG (99,568 bytes). This is evidence of a browser
delivery failure, independent of composite-period or scientific quality gates.
A bounded same-origin route now uses ordinary server fetch against the fixed
provider URL, preserving the selected source bytes and period. No provider/user
headers are impersonated and no browser authentication is sent upstream.

Final focused delivery verification passed **36 tests / 1 file** on 2026-11-27 at
13:21:23 host time (0.647 seconds total). Tests cover server-computed EPSG:3857 XYZ,
exact completed-period acceptance, canonical zoom/coordinate and Ghana-frame
rejection, arbitrary-query rejection, credential isolation, byte preservation,
PNG signature/IHDR dimensions, complete chunk framing and CRC32, image-data/end
requirements, wrong content type/redirect/status/size rejection,
streamed size enforcement, both native zoom endpoints, 30-second fetch/body
timeouts, initial/mid-fetch client abort and successful-only
five-minute public cache headers. Independent review reproduced an IHDR-only
acceptance gap in the initial validator; complete chunk/CRC checks now reject
header-only, truncated, missing-IDAT/IEND, trailing-byte and CRC-corrupted input
with uncached errors. Complete Pillow-generated synthetic PNGs are test fixtures,
not source evidence. Upstream requests use no persistent fetch cache; errors are
`no-store`. Independent review also passed 90 XYZ/EPSG:3857 projection checks;
these verify coordinate calculations, not source positional accuracy or ground
truth. The lead subsequently accepted live same-origin delivery as recorded below.

Coordinated real PostGIS focused verification passed **36 tests** on 2026-11-27
(spatial, boundaries and public-date tests, 2.52 seconds). New cases exercise exact
Jan 1/Jul 1 bounds, microseconds, offset-qualified equivalent bounds, filtering
before LIMIT, ambiguity/empty-range rejection, unchanged inclusive-to behaviour,
non-UTC database-session date serialization, census represented/archive dates
and date-only privacy. Pure date cases reject timezone-free input. Synthetic
fixture times are test inputs, never source evidence. Lead's subsequent full real
PostGIS suite passed **181 tests in 23.82 seconds**, with one existing
Starlette/httpx deprecation warning. Final web verification passed **189 tests /
23 files in 8.91 seconds**, including the 36 focused proxy cases. The standalone
satellite quality gate's **34 tests** passed, Ruff passed, and standard typecheck
and the Next **15.5.29** production build passed. The lead independently accepted
the temporal display integration; runtime/API/test source is frozen in local
commits `332c253` (API) and `1b12ee9` (web), with no merge or deployment implied.

### Lead production browser acceptance

The final production Edge sessions exercised desktop, tablet and mobile views.
The table counts actual ready PNG tiles in each sampled dated view, replacing
the earlier direct-browser WMS 403/ORB blocker with observed same-origin delivery.

| Composite period | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| January-June 2026 | 30 | 35 | 12 |
| July-December 2025 | 35 | 20 | 8 |

Live event checks included 2026-06-30's final microsecond in January-June 2026 and
excluded the exact July 1 boundary; July-December 2025 included 2025-12-31's final
microsecond. Reference mode showed all three controlled public QA fixtures and
the correct 2025 subset. Live HTTP distinguished `representedYear=2021` from
archive `sourceDate=2023-10-05`. An America/New_York browser retained **30 Jun 2026**
on both map and report. No JavaScript errors, horizontal overflow or mode-switch
camera reset were observed in these sessions.

A forced production dated-source 502 recovered to **12/12 real PNGs**, retaining
the camera and selected period without an undated fallback. Public API 503/retry
also recovered. These are bounded browser/runtime observations, not a service
availability guarantee, nationwide pixel survey or scientific/legal acceptance.
Controlled cleanup is complete in ignored
`.local/time-alignment/cleanup-results.json`: all three QA cases were withdrawn,
with public 404 and authorized private 200/withdrawn responses verified before
deletion; seven audit events per case were checked. Exact fixture identity/title,
withdrawn-state and local application-database guards then permitted deletion of
only those three media-free QA rows. No media objects, existing evidence or
reviewer were removed, and no synthetic public QA record remains. The lead keeps
final source/cleanup evidence in [MAP_TEST_REPORT](../map/MAP_TEST_REPORT.md);
no fixture identifiers, titles or private fields are included here.

Suitable use: honest period-selected **display and reviewed-event filtering**.
Unknown imagery dates remain in reference mode; dated failures remain unavailable.
Old geography may be explicitly labelled context only. The independent satellite
pilot's unresolved scientific/permission/publication gates below are unchanged;
same-window display is not a mining finding, historical legal map or accepted
analytical comparison.

## Current suitability

| Use | Finding | Decision / next evidence |
| --- | --- | --- |
| Period-selected display and public-event filtering | Exact half-year IDs/bounds and pre-cap event filters, with separate census/processing/publication dates | Suitable for dated display only; no unknown-vintage imagery fallback, demo coverage or same-day acquisition claim. Optional census context keeps 2021 vintage. |
| Existing photographic/reference display | Existing provider loading and rendering evidence in [map test report](../map/MAP_TEST_REPORT.md); variable imagery dates, old ADM0, GSS vintage/topology and permission limitations | Preserve current display/attribution and explicit limitations. Rendering success does not certify scientific or legal accuracy. |
| Current legal/admin/analytical district partition | Stored GSS reference features individually valid, shared-edge coverage diagnostics fail; licence/current legal reference unresolved | Block promotion to an unqualified current/legal/seamless analytical partition. Obtain source-owner/reference and terms evidence; do not silently repair. |
| Development eligibility workflows | Three explicitly synthetic monitoring polygons; current server validation exists | Suitable for controlled development/test scope. No real monitoring perimeter certification. |
| Tarkwa–Prestea candidate discovery | Recent authentic v1/C1 metadata exists across all four required tiles | Suitable for bounded candidate metadata preflight. Exact AOI clear coverage and accepted seasonal comparison remain unassessed. |
| Spectral/change/mining/environmental area results | No accepted pair, independent calibration verification, AOI joint-valid pixel measurement, approved thresholds or validated reference method | **Blocked for analysis/publication.** No NDVI, disturbance area, mining classification or illegality inference produced. |
| Reviewed public evidence | Existing authenticated sanitized-publication/withdrawal boundary remains; content truth not audited in this assignment | Preserve current gates. Do not call reviewer decisions or media hashes verified environmental ground truth. |
| Concessions/rivers/validated training labels/models | No authentic operational source established | Missing/not assessed; prepare source requirements without demonstration substitutes. |

## Reproduced administrative geography result

Lead ran `scripts/audit_map_geography.py` with the project API Python; retained
`.local/data-quality/geography-audit.json` at
**2026-11-27T10:08:57.248578Z**. It uses read-only transactions and 30-second
statement timeouts, queries administrative reference tables only and leaves
source geometries intact. This fresh audit reproduces earlier map diagnostics.

| Diagnostic | Measured result / interpretation |
| --- | --- |
| Dataset | `gss-phc2021-district261-2023-10-05`, source date 2023-10-05 / 2021 census context |
| Stored features / regions | 261 / 16; all 261 individually valid, EPSG:4326, 1,043,714 vertices |
| Stored source-resolution shared edges | **69 features flagged** by `ST_CoverageInvalidEdges`; individual validity is a separate test |
| Independently simplified display geometry | **261 features flagged** after `ST_SimplifyPreserveTopology(...,0.0003)`; before GeoJSON six-decimal serialization, not a separate legal-source measurement |
| Approximate duplicate area | **18.4813 km²**, sum of stored polygon areas minus union in EPSG:32630; not summed simplified area, gap measurement, positional accuracy or legal certification |
| Permission | Retained archive licence note explicitly reports no found reuse licence and requires GSS redistribution confirmation before public deployment |

Historical importer behaviour records small repairs to two source features;
current audited database geometry is stored source-resolution geometry, not a
claim that raw archive polygons were all originally valid. No new repair ran.
Assess raw archival geometry and any derivative separately in future work.

## Satellite evidence and limits

Source specialist handoff completed 2026-11-27T10:10:13.960441Z; freshness follow-up
retrieved 2026-11-27T10:11:17.705829Z. Detailed ignored evidence:
`.local/satellite-pilot/research/source-handoff.json`,
`c1-corridor-freshness-20261127.json`, retained search/item JSON and
`cog-window-verification.json`. Data-agent configuration and the actual task-name
invocation are recorded separately in [progress](DATA_PROGRESS.md).

The most recent first 90-day query fetched one page of 8 items, 142,259 bytes;
provider reported 108 matches with another page available. Latest returned date
was 2026-11-26, all four corridor tiles PB05.13. Scene-wide cloud values were
WL 57.61953%, XL 58.68724%, WM 44.229913%, XM 54.388362%. These are catalogue scene
statistics, **not AOI pixel/cloud/clear-coverage measurements**. Recent scene
availability does not establish a usable pair or exhaustive archive completeness.

Historical proof used only 30NXL: 2023-01-01T10:39:42.704Z / PB05.09 and
2024-01-31T10:39:39.441Z / PB05.10. Six red/NIR/SCL native 32×32 windows returned
HTTP 206, 6,086,961 bytes total, largest returned range 1,595,822 bytes. A 10 m band
window is approximately 320 m across; the 20 m SCL window is 640 m. This proves small
window access around a Tarkwa point, not full corridor coverage, co-registration,
cloud-free pixels or independently certified calibration. Hashes apply only to
downloaded metadata/ranges; retained STAC multihashes remain provider claims.

The older v1 item reports both offset-applied=true and reflectance offset=-0.1;
that conflict is quarantined. C1 examples declare `DN*0.0001-0.1`, but no
independent source-JP2 pixel comparison was made. The pilot excludes PB05.09
because the provider's newer API excludes it; do not generalize that policy
into a finding that all PB05.09 data are invalid. [Provider documentation](https://raw.githubusercontent.com/Element84/earth-search/main/docs/collections/sentinel-2-l2a.md)
and [reported offset anomaly](https://github.com/Element84/earth-search/issues/71)
support keeping these cases explicit.

The 2024 low-cloud example has scene vegetation 0.015753% and bare/nonvegetated
37.451503% (water 53.786141%). That is a reason for closer scene/AOI/atmospheric
review, not evidence of mining, vegetation loss, a calibrated land-cover change
or an automatic failure of the entire source.

## Implemented quality improvement

The new [local metadata preflight](../../scripts/check_satellite_metadata.py)
enforces the [pilot contract](DATA_CONTRACTS.md), records retained JSON hashes,
blocks malformed/provenance/calibration/grid/version conflicts and reports
missing tile inventory. It always keeps exact footprint coverage and AOI pixel
quality unassessed, analysis blocked and publication unapproved. It cannot
silently turn a successful access demonstration into an analytical layer.

Focused synthetic tests cover positive metadata, privacy-safe bounded CLI
errors, unknown/legacy contracts, exact URL paths, units, wrong native-grid
metadata, offset conflicts, cloud/nonfinite numbers, duplicate/missing sources,
time/freshness boundaries and concave/holed footprints. The tests do not assert
geographic truth, full STAC conformance or source freshness from fabricated scenes.
Actual test/check results and retained real-input runs are recorded in
[progress](DATA_PROGRESS.md) after verification.

## Priority actions and acceptance

1. Data engineer: select bounded comparison windows and full corridor candidates;
   preserve request/provenance. Lead: approve AOI and quality thresholds before
   selecting or processing a pair. Map engineer: retain explicit unavailable
   state until reviewed outputs exist.
2. Data engineer: verify per-item calibration/native grids against independent
   primary evidence; measure AOI and joint-valid coverage with reviewed masks.
   No indices/area claims until both gates pass.
3. Data engineer/lead: obtain GSS permission/current-reference evidence and
   inspect shared-edge issues with source-owner context. No raw-source overwrite
   or generalized claim of legal accuracy from this diagnostic.
4. Lead/map/data engineer: agree exact CRS/bounds/dates/precision, source/quality
   states and unavailable-data behaviour before any shared API/display change;
   technical acceptance does not replace human review or publication.

No analysis result, current/legal geography certificate or production readiness
claim is accepted by this report. The narrow quality foundation and its recorded
source limitations are independently reviewable without exposing private evidence.
