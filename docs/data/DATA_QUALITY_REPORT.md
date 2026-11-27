# Data quality report

Assessed 2026-11-27. Scope: repository source/contract inspection, administrative
reference-only SELECT diagnostics, retained public satellite metadata and bounded
source-agent access evidence. No private contributor rows/media were audited;
no source geometry, application data, database schema or publication state changed.
Results concern named uses. A missing/unassessed source is not a failed dataset.

## Current suitability

| Use | Finding | Decision / next evidence |
| --- | --- | --- |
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
