# Data contracts and acceptance gates

Policy recorded 2026-11-27. These contracts apply to new ingestion/analysis and
source promotion; this assignment does not silently disable existing displays,
rewrite geography or change application/public API semantics. Data engineer owns
source evidence/quality, map engineer owns display/interaction, lead owns scope
and final acceptance. See [inventory](DATA_INVENTORY.md) and [measured report](DATA_QUALITY_REPORT.md).

## Separate states

| Dimension | States / required meaning |
| --- | --- |
| Source evidence | `discovered`, `documented`, `permission_unresolved`, `quarantined`; stable publisher/URL and retrieval evidence required |
| Technical quality for a named use | `not_assessed`, `passed`, `blocked`; pass names the check/scope/version and cannot imply scientific truth |
| Human review | `unreviewed`, `reviewed`, `rejected`; reviewer and reasoning remain private where appropriate |
| Publication | Existing application approval/publication/withdrawal states remain authoritative; no metadata script can grant publication |

Each retained source/run records publisher, dataset/collection/item identity,
represented/acquisition period separately from retrieval/check time, source URL,
CRS/axis order, units, resolution, processing baseline/version, licence/attribution
evidence, intended use, limitations, checksums of retained bytes, transformations
and output lineage. Unknown fields remain unknown. A windowed read records exact
ranges/requests and chunk hashes; never manufacture a full-file digest.

Raw objects are immutable. Repairs, reprojections, simplification, mosaicking,
masking and generalization create named derivatives with algorithm/version,
parameters, input identities and hashes. No silent value repair, geometry rewrite,
threshold relaxation or substitution to make a demonstration pass.

## Geography and operational coverage

GeoJSON uses EPSG:4326 **longitude, latitude**, degrees, finite coordinates and
bounded structure. Validate feature/schema, identifiers, duplicates, geometry
validity and **shared-edge coverage** separately. Area diagnostics need a named
metric CRS and method; UTM30N area estimates do not establish legal/positional
accuracy. Store raw archives separately from any repaired database geometry.
The historical GSS importer records repairs and rejects >0.1% planar area change;
that safeguard does not certify truth or seamless district coverage.

GSS PHC2021 geography stays reference context, the 2007 ADM0 stays display focus,
and `coverage_regions` alone governs current eligibility through active status,
validity period and accuracy-aware PostGIS checks. Demonstration polygons remain
labelled `is_demo`. Town labels are names, not town perimeters. No source may
expand eligibility or establish concessions without a reviewed operational contract.

Before a new analytical partition: documented current reference/permission,
valid features, reviewed duplicate/gap/overlap/shared-edge diagnostics and a
reproducible derivative across adjacent polygons are required. Existing rendering
tests do not satisfy these source checks.

## Tarkwa–Prestea metadata preflight, implemented

`scripts/check_satellite_metadata.py` is a dependency-free, local-only reviewed
provider validator, not a complete STAC JSON Schema validator. It reads retained
collection/Item/search JSON and never fetches URLs, opens rasters, queries a
database, modifies sources or publishes. `policyVersion` is
`tarkwa-prestea-stac-preflight-v1`.

| Check | Contract |
| --- | --- |
| Scope / provider | Fixed operational bbox `[-2.25,5.25,-1.85,5.65]`; Earth Search **v1** `sentinel-2-c1-l2a`, STAC 1.0.0; provider v2 beta/legacy require review |
| Time | Explicit inclusive RFC3339 start/end and actual retrieval time; valid calendar/offset; no future acquisition relative to retrieval; metadata older than 30 days requires a recheck before new ingestion |
| Identity / lineage | Unique collection/item; official self/collection links; C1 tile/date identifier consistency; retained JSON SHA-256/byte sizes; required tile/date inventory |
| AOI | Required inventory 30NWL/30NWM/30NXL/30NXM. Coordinate/ring/bbox structure and disjoint-envelope rejection only. **Exact polygon coverage/topology stays `not_assessed`, even with all tiles or all AOI corners inside envelopes.** |
| Assets | Required `red` B04 / `nir` B08 / `scl`; exact HTTPS host, tile/year/month/item/file path; no userinfo, port, query, fragment, encoding/traversal or control characters; declared COG media type/data role |
| Calibration | C1 declared reflectance `DN*0.0001-0.1`; UInt16 DN, nodata 0; dimensionless units if declared. Offset-applied conflicts, zero/different C1 offset and red/NIR disagreement block pending review. No per-item calibration certification is inferred. |
| Processing baseline | Observed pilot metadata PB05.10/05.11/05.13 allowed. PB05.09 excluded by this policy because newer provider C1 handling excludes it; other baselines require review. No assertion that all PB05.09 products or other official releases are invalid. |
| Native grids, declared only | EPSG:32630; red/NIR 10 m, shape 10980×10980; SCL 20 m UInt8 categorical, shape 5490×5490, nearest-neighbour required later. Affine north-up transforms and matching extents; exact retained origins below. Native headers/geolocation remain independently unverified. |
| Quality metadata | Scene cloud and other S2 quality percentages finite in 0..100. No cloud percentage is interpreted as AOI quality or a mining label. |
| Integrity / budgets | Required provider SHA-256 multihash/size metadata; provider claims are not verified asset digests. At most 16 files, 8 MiB/file, 32 MiB total, 128 items, 20,000 total footprint vertices. Duplicate JSON keys, malformed/nonfinite values and oversized inputs block. |

Declared grid origins (easting, northing metres) in the retained four-tile metadata:
WL `(499980,600000)`, XL `(600000,600000)`, WM `(499980,700020)`, XM `(600000,700020)`.
This narrow contract intentionally fails closed when provider metadata changes;
review/revise the policy with retained evidence instead of removing a failed check.

Run from the repository root with an unused ignored output filename:

```powershell
apps/api/.venv/Scripts/python.exe scripts/check_satellite_metadata.py --collection .local/satellite-pilot/research/sentinel-2-c1-l2a-collection.json --items .local/satellite-pilot/research/c1-corridor-last90days-20261127-search.json --retrieved-at 2026-11-27T10:11:17.705829+00:00 --start 2026-08-29T10:11:16Z --end 2026-11-27T10:11:16Z --output .local/data-quality/stac-preflight-new.json
apps/api/.venv/Scripts/python.exe -m unittest discover -s scripts/tests -p "test_satellite_metadata.py" -v
```

Reports include separate `metadataStatus`, `analysisStatus="blocked"`,
`publicationStatus="not_approved"`, `exactFootprintCoverage="not_assessed"`,
per-item calibration/pixel uncertainty, findings and remaining gates. Exit 0 means
metadata preflight only, exit 1 blocked metadata checks, exit 2 invalid input/local
IO. Outputs must be new `.json` files inside ignored `.local/`; existing files
are not overwritten. Explicit query windows are candidate filters, not approved
comparison seasons or a completed archive inventory.

Provider references: [collection/version/baseline/offset documentation](https://raw.githubusercontent.com/Element84/earth-search/main/docs/collections/sentinel-2-l2a.md),
[reported legacy offset anomaly](https://github.com/Element84/earth-search/issues/71),
[STAC specification](https://stacspec.org/en/about/stac-spec/),
[Sentinel processing/SCL](https://sentiwiki.copernicus.eu/web/s2-processing).

## Scientific gates, required before any pilot result

1. **AOI/coverage:** version and approve the operational AOI; spatially validate
   full footprint union including holes in each comparison window. Quantify missing
   pixels, overlapping-tile precedence and resampling. All four IDs or enclosing
   bboxes cannot satisfy this gate.
2. **Calibration/integrity:** inspect actual native headers/grids and bounded
   item-specific source/reference pixels; resolve offsets/baselines once, mask
   nodata/saturation before scaling, retain exact requests/ranges/bytes and lineage.
   The six access-proof chips do not independently certify radiometry.
3. **Quality masks:** review cloud/cirrus/shadow, nodata, saturation, haze and mask
   resolution over the AOI. Report usable/withheld fractions per date and their
   joint-valid intersection. Proposed terrestrial experiment permits SCL 4/5 only,
   excludes 0/1/2/3/6/7/8/9/10/11, and resamples SCL categorically. This is a proposed
   experiment mask, not a validated universal land-cover/mining classifier.
4. **Method/thresholds:** document comparable seasonal windows, rainfall/phenology,
   Harmattan/atmosphere, sun/sensor differences and registration uncertainty; choose
   and justify AOI quality thresholds **before** selecting a winning pair. No
   numerical AOI threshold or pair is yet approved. A near-zero/nonpositive index
   denominator must be withheld; never silently clamp invalid values into a result.
5. **Reference/review:** validate the method with appropriate independent reference
   evidence and additional dates/context; record algorithm/version, parameters,
   masks, pixel area method and uncertainty. Spectral greenness/change does not
   establish cause, illegal activity, liability, contamination or concession status.
6. **Permission/publication:** record intended-use terms/attribution review; keep
   technical quality separate from human review and authenticated publication.
   Public output exposes approved summaries and scientific provenance only.

The [official notice](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice)
requires raw attribution `Copernicus Sentinel data [Year]` and, when adapted,
`Contains modified Copernicus Sentinel data [Year]`. Preserve source year(s),
processing/publisher attribution and limitations. Legal permission and scientific
quality are separate decisions.

## Freshness and privacy

Historical analyses retain acquisition windows; age alone does not invalidate
a historical reference. New monitoring claims require a checked catalogue period,
actual latest acquisition, AOI usable coverage and disclosed processing lag; no
"live" or fixed revisit guarantee is inferred. The 30-day metadata recheck is an
operational policy, not a satellite acquisition SLA. Recheck provider/terms when
version/contracts change. Census/reference geography is labelled by represented
vintage until reviewed; a new download date does not make it current legal data.

Do not audit/export private intake rows to populate source documentation. Raw
capture context, uploader/reviewer identity, private descriptions/media and
capabilities never enter public GeoJSON, diagnostics or source catalogues.
Current private/review/public namespaces and publication/withdrawal checks remain
authoritative. Never copy capture positions to reviewed activity locations or
replace generalized public areas with precise coordinates during data processing.
