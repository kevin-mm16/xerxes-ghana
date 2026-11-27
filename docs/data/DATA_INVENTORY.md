# Data inventory

Recorded 2026-11-27 on `feature/data-quality-foundation`. Ownership: dedicated
`xersxes_data_engineer`; lead independently accepts changes. This catalogue
describes sources and suitability for named uses, not an endorsement of every
record. See [quality evidence](DATA_QUALITY_REPORT.md), [contracts](DATA_CONTRACTS.md)
and [resume state](DATA_PROGRESS.md). Raw sources and detailed local evidence stay
in ignored `.local/`; no contributor records were exported for this inventory.

Temporal display update, 2026-11-27 on `feature/time-alignment`: dated mode uses
the advertised six-month GeoMAD windows and event-date filters; reference context
keeps its own vintage. `representedYear=2021` now exposes the stored census year
separately from GSS archive `sourceDate=2023-10-05`. No new dataset, legal-validity
claim, source geometry or analytical layer was created. See the
[temporal contract](DATA_CONTRACTS.md#temporal-display-alignment-implemented-2026-11-27).

Dated delivery now uses a bounded same-origin public tile route with fixed
DE Africa source/product/style, exact completed period and server-computed XYZ
bounding box. Complete structurally validated 256x256 PNG bytes with checked
chunk framing/checksums, image data and image end may cache for five minutes;
errors are uncached. This changes transport only, not source ownership, period,
acquisition metadata, attribution, licensing evidence or scientific acceptance.
The upstream remains the source identified below; the proxy is not a new dataset.

Final lead production verification, 2026-11-27: the dated January-June 2026 and
July-December 2025 sources rendered real same-origin PNGs in desktop, tablet and
mobile Edge sessions; forced source failure recovered in the same period without
an undated fallback. Live HTTP also kept GSS represented year 2021 distinct from
archive date 2023-10-05. This accepts the bounded display/temporal integration,
without promoting source calibration, AOI pixel coverage, census permission or
analytical/legal suitability. Full application checks and measured browser counts
are in the [quality report](DATA_QUALITY_REPORT.md) and lead-owned
[map test report](../map/MAP_TEST_REPORT.md).
The three controlled public QA fixtures were withdrawn and removed under exact
local guards after verification; no synthetic public QA record remains. Existing
evidence, reviewer and media objects were retained.

## Sources currently used by the application

| ID / publisher | Version, period, spatial contract | Provenance / permission evidence | Assessed use and limitation |
| --- | --- | --- | --- |
| `gss-districts` / Ghana Statistical Service | `gss-phc2021-district261-2023-10-05`; 2021 census context, processing 2023-10-05; 261 districts / 16 region names; stored MultiPolygon EPSG:4326, GeoJSON longitude/latitude in degrees | [Census atlas](https://statsbank.statsghana.gov.gh/censusatlas/) links [archive](https://statsbank.statsghana.gov.gh/assets/geofiles.zip); pinned SHA-256 below. Local reference-only audit 2026-11-27T10:08:57.248578Z. No explicit reuse licence found in retained archive; GSS redistribution confirmation remains missing. | Existing reference overlay with disclosed vintage/topology limits. Individually valid stored geometry is not seamless coverage or current legal geography. Unsuitable as an unqualified legal boundary, town perimeter, analytical partition or concession layer. Public deployment permission remains unresolved. |
| `ghana-display-focus` / geoBoundaries, original Stanford record | gbOpen `GHA-ADM0-71095829`, pinned commit `9469f09`; represented year **2007**; 1 Polygon / 1,898 vertices; EPSG:4326 lon/lat | [Metadata](https://www.geoboundaries.org/api/current/gbOpen/GHA/ADM0/), [pinned file](https://github.com/wmgeolab/geoBoundaries/blob/9469f09/releaseData/gbOpen/GHA/ADM0/geoBoundaries-GHA-ADM0.geojson), [Stanford](https://purl.stanford.edu/rh271yg5585); source metadata says Public Domain. Retrieved 2026-11-12; local file checksum reproduced 2026-11-27. | Existing reference-mode visual focus mask with the old vintage explicit; excluded from dated mode. No current coastline/legal/geofence or analytical AOI claim. Licensing statement is attributed to source metadata, not a new legal opinion. |
| `monitoring-demo` / XERSXES | Version 1 synthetic Ankobra, Offin and Atewa polygons; explicit development seed; `is_demo=true`; stored EPSG:4326 MultiPolygon; seed validity begins 2020-01-01, which is a fixture value | `apps/api/src/xerxes_api/data/coverage.demo.geojson`, `seed.py`; checksum below; repository-owned illustrative geometry, no external geographic survey | Suitable for development eligibility/workflow tests; excluded from dated display. Not verified operational monitoring coverage, watershed, district or mining boundary. Existing server coverage semantics stay unchanged. |
| `esri-imagery` / Esri and imagery contributors | World Imagery photographic tiles; acquisition time, sensor and native resolution vary by place; Web Mercator display tiles | [Service metadata/attribution](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer?f=pjson); runtime tile loading sampled by lead on 2026-11-27, not a date/accuracy survey | Reference-mode terrain inspection display; never a dated-mode fallback. No quantified freshness, historical alignment, analytical reflectance or live-feed claim. Preserve provider attribution and existing service use. |
| `provider-place-labels` / Esri or Google | Provider town/road/reference labels; date/accuracy vary; raster/Web Mercator or Google map display | [Google map types](https://developers.google.com/maps/documentation/javascript/maptypes), [terms](https://cloud.google.com/maps-platform/terms), existing [map source notes](../map-sources.md) | Reference-mode display context only; excluded from dated mode. Labels do not establish measured town polygons, current legal geography or geocoding accuracy. No extraction into PostGIS or inference. |
| `google-satellite` / Google and imagery contributors | Optional configured Maps JavaScript Satellite/Hybrid display; variable acquisition period/detail | Restricted browser-key contract in [map sources](../map-sources.md). Live Google remains unverified because the current local session lacks a working key. | Optional reference-mode display provider; never a dated-mode fallback. No claim of newly verified coverage/availability, licensing expansion or analytical use. |
| `deafrica-display` / Digital Earth Africa | WMS `gm_s2_semiannual` / `simple_rgb`; six-month composites labelled by period start; 19 exact advertised starts 2017-01-01 through 2026-01-01, latest default January-June 2026; renderer requests WMS 1.3 EPSG:3857 | [GeoMAD specs](https://docs.digitalearthafrica.org/en/latest/data_specs/GeoMAD_specs.html), [capabilities](https://ows.digitalearth.africa/wms?service=WMS&request=GetCapabilities&version=1.3.0); checked-in catalogue verified **2026-11-07T10:05:54.609246Z**, unchanged; separate bounded satellite-only 2026-11-27 check retained under `.local/time-alignment/` | Dated-mode composite display with half-open event filters; existing reduced-detail reference fallback remains separately labelled. Advertised dates and sampled PNGs are not an analytical scene audit or availability guarantee. `ndvi_anomaly` is prepared metadata, not an active analytical output. No exact acquisition or same-year census/legal claim. |

## Satellite candidates for the selected Tarkwa–Prestea pilot

Operational search envelope `[-2.25, 5.25, -1.85, 5.65]` is longitude/latitude in
EPSG:4326. It is a search extent, not a legal, concession, administrative or
observed-mining boundary. It intersects **30NWL, 30NWM, 30NXL, 30NXM**; one tile
does not cover the full corridor. Exact footprint union and clear AOI coverage
remain unassessed. A smaller Tarkwa inspection chip cannot be relabelled as full
Tarkwa–Prestea coverage.

| ID / publisher | Current evidence | Status by use |
| --- | --- | --- |
| `sentinel-c1-pilot` / ESA/Copernicus, COG processing Element 84, AWS hosting | [Earth Search v1 C1 collection](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a); STAC 1.0.0, `red` B04 / `nir` B08 at 10m, categorical SCL at 20m, declared raster EPSG:32630; UInt16 reflectance DN, UInt8 SCL, nodata 0. Collection retrieved 2026-11-27 around 10:05–10:06Z. | Assessed as an accessible candidate metadata source. Preflight is implemented; scientific acceptance/publication is blocked pending the separate gates. |
| `sentinel-c1-recent-check` / same | Bounded 90-day search retrieved **2026-11-27T10:11:17.705829Z**: one page / 8 items / 142,259 bytes, provider reports 108 matches and a next page; latest returned acquisition **2026-11-26** on all four tiles, PB05.13. Whole-scene cloud **44.229913–58.68724%** on that date. No pixel reads in freshness check. | Recent intersecting catalogue entries exist. No exhaustive archive, cloud-free corridor, accepted comparison pair or current derived monitoring product was established. |
| `sentinel-c1-historical-proof` / same | `S2B_T30NXL_20230101T103100_L2A`, acquisition `2023-01-01T10:39:42.704Z`, PB05.09; `S2A_T30NXL_20240131T103903_L2A`, acquisition `2024-01-31T10:39:39.441Z`, PB05.10. Six successful bounded native red/NIR/SCL windows, HTTP206, 6,086,961 returned bytes total. | Historical access proof only. PB05.09 is excluded by this pilot policy because newer provider handling excludes it; this is not a claim that every PB05.09 product is invalid. No accepted pair or independent calibration certificate. |
| `sentinel-legacy-quarantine` / same | [Legacy v1 collection](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a); retained matching scene declares `earthsearch:boa_offset_applied=true` together with `offset=-0.1`; provider [offset issue](https://github.com/Element84/earth-search/issues/71) records related anomalies. | Quarantined for pilot analysis until item-specific calibration is resolved. Never guess zero offset or apply an offset twice. Provider v2 beta is a separate contract; no silent migration. |

The C1 collection uses the literal licence value `proprietary` while linking an
official [Sentinel legal notice](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice).
The [AWS registry](https://registry.opendata.aws/sentinel-2-l2a-cogs/) describes
open access without an AWS account and notes paused historical backfill. Preserve
the actual notice and attribution; do not invent an SPDX identifier or infer paid
access from the literal. Intended derived use still needs a recorded terms review.

## Sensitive evidence and absent sources

| Family | Implementation / source | Quality boundary |
| --- | --- | --- |
| Contributor reports / capture context | Private intake; device/manual context is untrusted; timestamps, accuracy and coverage states validated by current schemas/PostGIS | No row-level audit, export or factual accuracy assessment was performed here. Private descriptions, capture coordinates, uploader identity and upload/session capabilities stay private. |
| Original/review/public media | Separate storage namespaces, integrity hashes, processing versions and authenticated moderation/publication gates | Hashes show byte equality, not truth/authenticity. Metadata stripping is not content redaction. Only certified distinct public derivatives may be delivered; withdrawal remains authoritative. |
| Reviewer labels/activity/public areas | Deliberate reviewed geometry and sanitized public representation; private audit history | Human decisions are not validated training ground truth, a legal determination or a satellite calibration reference. Existing publication gates are separate from technical data checks. |
| Concessions, river/watershed references, validated mining/change labels, field reference measurements, drone products, trained models | No authentic ingested operational datasets established in this audit | **Missing/not assessed**, not failed quality tests. Keep corresponding public analysis layers empty/unavailable. Do not substitute demonstrations or scrape provider maps. |
| Frontend mocks/demo console | `apps/web/src/data/mock*.ts` synthetic development fixtures | Not source evidence, observations, model confidence or environmental measurements. Do not promote into source inventory counts or analysis. |

For current privacy/publication behaviour use [moderation/publication](../moderation-publication.md)
and implementation/tests, not older milestone documents that predate authentication.

## Retained checksums and local lineage

| Object | SHA-256 / interpretation |
| --- | --- |
| Reviewed GSS archive | `a37f1f556283f825194b5a4251f17526e98a2797b273d604e0022a35f67518bb` — pinned importer/stored provenance; not newly downloaded in this assignment |
| `ghana-focus.json` | `7a7c33572d10aa6652c24abb78a0d5df2fa420376680678d67788aa12b971358` — current local bytes reproduced 2026-11-27 |
| `coverage.demo.geojson` | `f781d9e9237d777db75655d3b64cbe74426c29f077322271ed0351ec4fad03c2` — current synthetic fixture bytes |
| `imagery-catalog.json` | `9389dbc5a4c1753a176f5c859ce508dcb7910a50694032b60862429a26ae367c` — current retained catalogue, not proof of live freshness |
| Fresh STAC response | `f3577b81e16b325e38691131189392c96c2afb316046b2768d4a866804e7d435` — 142,259 retained response bytes |

Detailed request parameters, source URLs, item/asset IDs, metadata-file checksums,
retrieval timestamps and partial-range hashes are in ignored
`.local/satellite-pilot/research/source-handoff.json`, freshness and COG-window
records. STAC `file:checksum` is a provider-declared multihash, not an independently
verified full-asset hash. Chunk hashes cover only bytes actually retained.
