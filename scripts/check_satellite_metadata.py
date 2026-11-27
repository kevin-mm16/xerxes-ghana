"""Local, bounded Earth Search v1 metadata preflight for the Tarkwa-Prestea pilot.

No network, raster, database, geometry repair or publication operations occur.
Exit 0 means metadata preflight passed ONLY; analysis/publication remain blocked.
This is a reviewed provider contract, not a general STAC JSON Schema validator.
"""

import argparse
import hashlib
import json
import math
import re
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.parse import unquote, urlsplit

POLICY_VERSION = "tarkwa-prestea-stac-preflight-v1"
COLLECTION = "sentinel-2-c1-l2a"
LEGACY_COLLECTION = "sentinel-2-l2a"
PILOT_BBOX = [-2.25, 5.25, -1.85, 5.65]
REQUIRED_TILES = {"30NWL", "30NWM", "30NXL", "30NXM"}
# Declared metadata observed in the retained 2023/24/25 and 2026-11-26 pilot items.
# This contract is not an independent check of native raster headers/geolocation.
PILOT_ORIGINS = {
    "30NWL": (499980, 600000),
    "30NXL": (600000, 600000),
    "30NWM": (499980, 700020),
    "30NXM": (600000, 700020),
}
REVIEWED_BASELINES = {"05.10", "05.11", "05.13"}
CATALOG = "https://earth-search.aws.element84.com/v1/collections/"
ASSET_HOSTS = {
    COLLECTION: "e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com",
    LEGACY_COLLECTION: "sentinel-cogs.s3.us-west-2.amazonaws.com",
}
LICENSE_HOSTS = {"sentinel.esa.int", "sentinels.copernicus.eu"}
MAX_FILE_BYTES = 8 * 1024 * 1024
MAX_TOTAL_BYTES = 32 * 1024 * 1024
MAX_FILES = 16
MAX_ITEMS = 128
MAX_VERTICES = 20000
MAX_METADATA_AGE = timedelta(days=30)
ASSETS = {
    "red": ("B04.tif", "red", 10),
    "nir": ("B08.tif", "nir", 10),
    "scl": ("SCL.tif", None, 20),
}
REMAINING_GATES = [
    (
        "Exact valid footprint union covers the versioned AOI in EACH comparison window; "
        "bounding boxes, tile presence and AOI corners cannot establish this."
    ),
    (
        "Verify retained source bytes/ranges, native grids and item-specific calibration "
        "against independent provider/reference evidence before calculating indices."
    ),
    (
        "Measure AOI nodata/saturation/cloud/cirrus/shadow masks and joint-valid coverage; "
        "whole-scene cloud percentages cannot establish usable AOI pixels."
    ),
    (
        "Approve comparable seasonal windows, mosaic rules, quality thresholds, reference "
        "evidence, algorithm/version and uncertainty before change/area interpretation."
    ),
    (
        "Review source permission/attribution for the intended derived use; then perform "
        "separate human review and authenticated publication approval."
    ),
]


class InvalidInput(ValueError):
    """Bounded, safe error code; never include metadata or operating-system errors."""


def finite(value):
    if not isinstance(value, (float, int)) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?"
        r"(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)",
        value,
    ):
        raise InvalidInput("invalid_timestamp")
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        raise InvalidInput("invalid_timestamp") from None
    if parsed.tzinfo is None:
        raise InvalidInput("timezone_required")
    try:
        return parsed.astimezone(UTC)
    except (ValueError, OverflowError):
        raise InvalidInput("invalid_timestamp") from None


def bbox_valid(value):
    return (
        isinstance(value, list)
        and len(value) == 4
        and all(finite(v) for v in value)
        and -180 <= value[0] < value[2] <= 180
        and -90 <= value[1] < value[3] <= 90
    )


def overlaps(left, right):
    return (
        left[0] < right[2]
        and right[0] < left[2]
        and left[1] < right[3]
        and right[1] < left[3]
    )


def safe_https(value, hosts):
    if (
        not isinstance(value, str)
        or len(value) > 2048
        or not value.isprintable()
        or any(c.isspace() for c in value)
    ):
        return False
    try:
        parts = urlsplit(value)
        decoded = unquote(parts.path)
        return (
            parts.scheme == "https"
            and parts.hostname in hosts
            and parts.netloc == parts.hostname
            and not parts.query
            and not parts.fragment
            and "%" not in parts.path
            and "\\" not in decoded
            and not any(p in {".", ".."} for p in decoded.split("/"))
        )
    except ValueError:
        return False


def source_link(document, rel, expected):
    links = document.get("links")
    return isinstance(links, list) and any(
        isinstance(link, dict)
        and link.get("rel") == rel
        and link.get("href") == expected
        for link in links
    )


def geometry_bounds(geometry):
    """Check bounded coordinates/rings only. Does NOT establish polygon topology/coverage."""
    if not isinstance(geometry, dict):
        raise InvalidInput("invalid_footprint")
    kind, coordinates = geometry.get("type"), geometry.get("coordinates")
    if (
        not isinstance(kind, str)
        or kind not in {"Polygon", "MultiPolygon"}
        or not isinstance(coordinates, list)
    ):
        raise InvalidInput("invalid_footprint")
    polygons = [coordinates] if kind == "Polygon" else coordinates
    if not polygons:
        raise InvalidInput("empty_footprint")
    xs, ys = [], []
    for polygon in polygons:
        if not isinstance(polygon, list) or not polygon:
            raise InvalidInput("invalid_rings")
        for ring in polygon:
            if not isinstance(ring, list) or len(ring) < 4 or ring[0] != ring[-1]:
                raise InvalidInput("unclosed_or_short_ring")
            if len(xs) + len(ring) > MAX_VERTICES:
                raise InvalidInput("footprint_vertex_budget")
            for point in ring:
                if (
                    not isinstance(point, list)
                    or len(point) != 2
                    or not all(finite(c) for c in point)
                    or not -180 <= point[0] <= 180
                    or not -90 <= point[1] <= 90
                ):
                    raise InvalidInput("invalid_coordinate")
                xs.append(point[0])
                ys.append(point[1])
    return [min(xs), min(ys), max(xs), max(ys)], len(xs)


def load_json(path):
    """Read at most one byte beyond the budget; reject non-JSON numbers and duplicate keys."""

    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise InvalidInput("duplicate_json_key")
            result[key] = value
        return result

    def invalid_constant(_):
        raise InvalidInput("nonfinite_json_number")

    try:
        with Path(path).open("rb") as handle:
            raw = handle.read(MAX_FILE_BYTES + 1)
    except OSError:
        raise InvalidInput("unreadable_input") from None
    if len(raw) > MAX_FILE_BYTES:
        raise InvalidInput("input_file_budget")
    try:
        document = json.loads(
            raw, object_pairs_hook=unique_keys, parse_constant=invalid_constant
        )
    except (ValueError, UnicodeError, RecursionError):
        raise InvalidInput("invalid_json") from None
    if not isinstance(document, dict):
        raise InvalidInput("json_object_required")
    return document, {
        "name": Path(path).name,
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }


def unpack_items(documents):
    items = []
    for document in documents:
        if document.get("type") == "Feature":
            additions = [document]
        elif document.get("type") == "FeatureCollection":
            additions = document.get("features")
            if not isinstance(additions, list):
                raise InvalidInput("features_array_required")
        else:
            raise InvalidInput("item_or_search_required")
        if len(items) + len(additions) > MAX_ITEMS:
            raise InvalidInput("item_budget")
        if not all(isinstance(item, dict) for item in additions):
            raise InvalidInput("item_object_required")
        items.extend(additions)
    return items


def check_metadata(
    collection, items, *, retrieved_at, checked_at=None, aoi=None, start=None, end=None
):
    """Return preflight findings; never claim scientific approval or exact AOI coverage."""
    checked_at = checked_at or datetime.now(UTC)
    aoi = PILOT_BBOX.copy() if aoi is None else aoi
    if not bbox_valid(aoi) or aoi != PILOT_BBOX:
        raise InvalidInput("unsupported_aoi_requires_policy_review")
    if not isinstance(collection, dict) or not isinstance(items, list):
        raise InvalidInput("invalid_documents")
    if len(items) > MAX_ITEMS or not all(isinstance(i, dict) for i in items):
        raise InvalidInput("item_budget_or_type")
    retrieved = timestamp(retrieved_at)
    start_time = timestamp(start) if start is not None else None
    end_time = timestamp(end) if end is not None else None
    if start_time and end_time and start_time > end_time:
        raise InvalidInput("reversed_time_window")
    findings = []

    def add(code, message, item_index=None, level="blocked"):
        finding = {"code": code, "state": level, "message": message}
        if item_index is not None:
            finding["itemIndex"] = item_index
        findings.append(finding)

    if retrieved > checked_at + timedelta(minutes=5):
        add("retrieval_in_future", "Metadata retrieval timestamp is in the future.")
    if checked_at - retrieved > MAX_METADATA_AGE:
        add(
            "metadata_recheck_due",
            "Recheck provider metadata after 30 days before new ingestion.",
        )
    if not start_time or not end_time:
        add(
            "comparison_window_missing",
            "Provide explicit timezone-aware start/end bounds.",
        )
    if (
        collection.get("type") != "Collection"
        or collection.get("id") != COLLECTION
        or collection.get("stac_version") != "1.0.0"
    ):
        add(
            "collection_contract",
            "Only the reviewed Earth Search v1 C1 STAC 1.0 contract is supported.",
        )
    if not source_link(collection, "self", CATALOG + COLLECTION):
        add(
            "collection_provenance",
            "Collection self link does not match the reviewed provider.",
        )
    license_links = (
        [
            link.get("href")
            for link in collection.get("links", [])
            if isinstance(link, dict) and link.get("rel") == "license"
        ]
        if isinstance(collection.get("links"), list)
        else []
    )
    if collection.get("license") != "proprietary" or not any(
        safe_https(url, LICENSE_HOSTS)
        and urlsplit(url).path == "/documents/247904/690755/Sentinel_Data_Legal_Notice"
        for url in license_links
    ):
        add(
            "license_evidence",
            "Reviewed Copernicus legal-notice metadata is missing or changed.",
        )
    add(
        "permission_review",
        "Legal-notice presence is not approval of the intended use.",
        level="not_assessed",
    )
    if not items:
        add(
            "no_items",
            "No imagery items were supplied; an empty search is not coverage.",
        )

    seen = set()
    tiles = set()
    dates = {}
    summaries = []
    total_vertices = 0
    for index, item in enumerate(items):
        item_id, item_collection = item.get("id"), item.get("collection")
        valid_id = isinstance(item_id, str) and re.fullmatch(
            r"[A-Za-z0-9_.-]{1,160}", item_id
        )
        summary = {
            "index": index,
            "id": item_id if valid_id else None,
            "footprintCoverage": "not_assessed",
            "aoiValidPixels": "not_assessed",
            "calibrationVerified": False,
        }
        summaries.append(summary)
        if not valid_id:
            add("item_id", "Item identifier is missing or invalid.", index)
        identity = (
            item_collection if isinstance(item_collection, str) else None,
            item_id if valid_id else None,
        )
        if identity in seen:
            add(
                "duplicate_item",
                "Duplicate collection/item identity; do not double-count scenes.",
                index,
            )
        seen.add(identity)
        if (
            item.get("type") != "Feature"
            or item.get("stac_version") != "1.0.0"
            or item_collection != COLLECTION
        ):
            add(
                "item_contract",
                "Item is outside the reviewed v1 C1 contract; legacy/v2 is quarantined.",
                index,
            )
        if valid_id and isinstance(item_collection, str):
            expected = CATALOG + item_collection
            if not source_link(
                item, "self", expected + "/items/" + item_id
            ) or not source_link(item, "collection", expected):
                add(
                    "item_provenance",
                    "Item links do not identify the reviewed catalog entry.",
                    index,
                )
        properties = item.get("properties")
        if not isinstance(properties, dict):
            add("item_properties", "Item properties object is missing.", index)
            continue
        try:
            acquired = timestamp(properties.get("datetime"))
            summary["acquiredAt"] = acquired.isoformat()
            if acquired > retrieved + timedelta(minutes=5):
                add(
                    "acquisition_after_retrieval",
                    "Scene date is later than metadata retrieval.",
                    index,
                )
            if (start_time and acquired < start_time) or (
                end_time and acquired > end_time
            ):
                add(
                    "outside_time_window",
                    "Acquisition falls outside the explicit candidate window.",
                    index,
                )
        except InvalidInput:
            acquired = None
            add(
                "acquisition_time",
                "Scene acquisition datetime must be valid and timezone-aware.",
                index,
            )
        tile = properties.get("grid:code")
        tile = tile.removeprefix("MGRS-") if isinstance(tile, str) else None
        summary["tile"] = tile if tile in REQUIRED_TILES else None
        if tile not in REQUIRED_TILES:
            add(
                "pilot_tile",
                "MGRS tile is missing or outside the four-tile pilot policy.",
                index,
            )
        else:
            tiles.add(tile)
            if acquired:
                dates.setdefault(acquired.date().isoformat(), set()).add(tile)
        if item_collection == COLLECTION and valid_id:
            parsed_id = re.fullmatch(
                r"S2[ABC]_T(30N[WX][LM])_(\d{8})T\d{6}_L2A", item_id
            )
            if (
                not parsed_id
                or parsed_id[1] != tile
                or (acquired and parsed_id[2] != acquired.strftime("%Y%m%d"))
            ):
                add(
                    "item_identity_conflict",
                    "C1 identifier disagrees with its tile/date contract.",
                    index,
                )
        if properties.get("proj:epsg") != 32630:
            add(
                "pilot_crs",
                "The pilot requires EPSG:32630 raster grids (GeoJSON remains lon/lat).",
                index,
            )
        platform = properties.get("platform")
        if (
            not isinstance(platform, str)
            or platform not in {"sentinel-2a", "sentinel-2b", "sentinel-2c"}
            or properties.get("constellation") != "sentinel-2"
            or properties.get("instruments") != ["msi"]
            or properties.get("s2:product_type") != "S2MSI2A"
        ):
            add(
                "sensor_product",
                "Expected a Sentinel-2 MSI Level-2A surface-reflectance item.",
                index,
            )
        baseline = properties.get("s2:processing_baseline")
        summary["processingBaseline"] = baseline if isinstance(baseline, str) else None
        if not isinstance(baseline, str) or not re.fullmatch(r"\d{2}\.\d{2}", baseline):
            add(
                "processing_baseline",
                "Processing baseline is missing or malformed.",
                index,
            )
        elif baseline == "05.09" or baseline < "05.00":
            add(
                "excluded_baseline",
                "Pilot policy excludes 05.09 because the newer provider API "
                "excludes it; this is not a claim that every 05.09 product is invalid. "
                "Pre-05.00 is outside the reviewed C1 contract.",
                index,
            )
        elif baseline not in REVIEWED_BASELINES:
            add(
                "unreviewed_baseline",
                "This processing baseline needs a provider/pilot contract review.",
                index,
            )
        cloud = properties.get("eo:cloud_cover")
        summary["sceneCloudPercent"] = cloud if finite(cloud) else None
        if not finite(cloud) or not 0 <= cloud <= 100:
            add(
                "scene_cloud_range",
                "Scene-wide cloud percentage must be finite and within 0..100.",
                index,
            )
        for name, value in properties.items():
            if (
                name.startswith("s2:")
                and name.endswith("_percentage")
                and (not finite(value) or not 0 <= value <= 100)
            ):
                add(
                    "scene_quality_range",
                    "A scene-wide quality percentage is invalid.",
                    index,
                )
                break
        try:
            bounds, vertices = geometry_bounds(item.get("geometry"))
            total_vertices += vertices
            if total_vertices > MAX_VERTICES:
                raise InvalidInput("total_footprint_vertex_budget")
            box = item.get("bbox")
            if not bbox_valid(box) or any(
                abs(a - b) > 1e-5 for a, b in zip(box, bounds)
            ):
                add(
                    "footprint_bbox",
                    "Item bbox must agree with the retained footprint coordinates.",
                    index,
                )
            if not overlaps(bounds, aoi):
                add(
                    "aoi_disjoint",
                    "Item footprint envelope does not intersect the AOI.",
                    index,
                )
            summary["footprintEnvelope"] = bounds
        except InvalidInput as error:
            add("footprint_structure", str(error), index)
        assets = item.get("assets")
        if not isinstance(assets, dict):
            add(
                "assets_missing", "Required red, NIR and SCL assets are missing.", index
            )
            continue
        grids = {}
        calibration = {}
        for key, (filename, common_name, resolution) in ASSETS.items():
            asset = assets.get(key)
            if not isinstance(asset, dict):
                add("asset_missing", "A required red/NIR/SCL asset is missing.", index)
                continue
            href = asset.get("href")
            host = (
                ASSET_HOSTS.get(item_collection)
                if isinstance(item_collection, str)
                else None
            )
            expected_path = None
            if valid_id and tile in REQUIRED_TILES and acquired:
                expected_path = (
                    f"/sentinel-2-c1-l2a/30/N/{tile[3:]}/{acquired.year}/"
                    f"{acquired.month}/{item_id}/{filename}"
                )
            if (
                not host
                or not safe_https(href, {host})
                or not urlsplit(href).path.endswith("/" + filename)
                or (
                    item_collection == COLLECTION
                    and urlsplit(href).path != expected_path
                )
            ):
                add(
                    "asset_url",
                    "A required asset is outside the exact reviewed HTTPS source/path.",
                    index,
                )
            media_type = asset.get("type")
            if not isinstance(media_type, str) or {
                part.strip().lower() for part in media_type.split(";")
            } != {"image/tiff", "application=geotiff", "profile=cloud-optimized"}:
                add(
                    "asset_type",
                    "A required asset is not declared as a cloud-optimized GeoTIFF.",
                    index,
                )
            roles = asset.get("roles")
            if not isinstance(roles, list) or "data" not in roles:
                add("asset_role", "A required asset lacks the data role.", index)
            bands = asset.get("raster:bands")
            if (
                not isinstance(bands, list)
                or len(bands) != 1
                or not isinstance(bands[0], dict)
            ):
                add(
                    "raster_metadata",
                    "A required asset needs exactly one raster band.",
                    index,
                )
                continue
            band = bands[0]
            if "unit" in band and (
                not isinstance(band["unit"], str) or band["unit"] != "1"
            ):
                add(
                    "raster_unit",
                    "Expected dimensionless reflectance/categorical values; "
                    "unexpected declared units require review.",
                    index,
                )
            if (
                band.get("nodata") != 0
                or isinstance(band.get("nodata"), bool)
                or band.get("data_type") != ("uint8" if key == "scl" else "uint16")
                or band.get("spatial_resolution") != resolution
                or asset.get("gsd", resolution) != resolution
            ):
                add(
                    "raster_contract",
                    "Native resolution/data type/nodata differ from the pilot contract.",
                    index,
                )
            if common_name:
                eo_bands = asset.get("eo:bands")
                if (
                    not isinstance(eo_bands, list)
                    or len(eo_bands) != 1
                    or not isinstance(eo_bands[0], dict)
                    or eo_bands[0].get("common_name") != common_name
                    or (
                        item_collection == COLLECTION
                        and eo_bands[0].get("name") != filename.removesuffix(".tif")
                    )
                ):
                    add(
                        "band_identity",
                        "Red/NIR EO band identity is missing or conflicts.",
                        index,
                    )
                scale, offset = band.get("scale"), band.get("offset")
                if (
                    not finite(scale)
                    or not math.isclose(scale, 0.0001, abs_tol=1e-12)
                    or not finite(offset)
                    or offset not in {0, -0.1}
                    or (item_collection == COLLECTION and offset != -0.1)
                ):
                    add(
                        "calibration_metadata",
                        "Reflectance scale/offset is outside the reviewed contract.",
                        index,
                    )
                else:
                    calibration[key] = (scale, offset)
                    applied = properties.get("earthsearch:boa_offset_applied")
                    if applied is not None and not isinstance(applied, bool):
                        add(
                            "offset_flag",
                            "Offset-applied flag must be boolean when present.",
                            index,
                        )
                    if (applied is True and offset != 0) or (
                        applied is False and offset != -0.1
                    ):
                        add(
                            "offset_conflict",
                            "Offset-applied flag conflicts with the declared offset; "
                            "quarantine rather than correcting twice.",
                            index,
                        )
            elif band.get("scale", 1) != 1 or band.get("offset", 0) != 0:
                add(
                    "scl_categorical",
                    "SCL classes must not receive reflectance scaling/offset.",
                    index,
                )
            shape, transform = asset.get("proj:shape"), asset.get("proj:transform")
            if (
                not isinstance(shape, list)
                or len(shape) != 2
                or not all(
                    isinstance(n, int) and not isinstance(n, bool) and 0 < n <= 20000
                    for n in shape
                )
                or not isinstance(transform, list)
                or len(transform) != 6
                or not all(finite(n) for n in transform)
                or transform[0] != resolution
                or transform[4] != -resolution
                or transform[1] != 0
                or transform[3] != 0
            ):
                add(
                    "native_grid",
                    "Native shape/affine transform is missing or not the reviewed grid.",
                    index,
                )
            else:
                grids[key] = (shape, transform)
                expected_shape = [5490, 5490] if key == "scl" else [10980, 10980]
                if (
                    shape != expected_shape
                    or tile not in PILOT_ORIGINS
                    or (transform[2], transform[5]) != PILOT_ORIGINS.get(tile)
                ):
                    add(
                        "pilot_grid_contract",
                        "Declared grid differs from the retained four-tile "
                        "shape/origin contract; native headers remain independently unverified.",
                        index,
                    )
            if "proj:epsg" in asset and asset["proj:epsg"] != 32630:
                add(
                    "asset_crs_conflict",
                    "Asset CRS conflicts with the item/pilot CRS.",
                    index,
                )
            checksum = asset.get("file:checksum")
            if not isinstance(checksum, str) or not re.fullmatch(
                r"1220[0-9a-f]{64}", checksum
            ):
                add(
                    "provider_checksum",
                    "A required asset lacks the expected SHA-256 multihash metadata.",
                    index,
                )
            size = asset.get("file:size")
            if (
                not isinstance(size, int)
                or isinstance(size, bool)
                or not 0 < size <= 1024**3
            ):
                add(
                    "asset_size",
                    "Asset byte-size metadata is missing or outside the reviewed budget.",
                    index,
                )
        if "red" in grids and "nir" in grids and grids["red"] != grids["nir"]:
            add(
                "red_nir_grid_mismatch",
                "Red/NIR grids differ; no index may be computed implicitly.",
                index,
            )
        if "red" in grids and "scl" in grids:
            (red_shape, red_t), (scl_shape, scl_t) = grids["red"], grids["scl"]
            if (
                red_t[2] != scl_t[2]
                or red_t[5] != scl_t[5]
                or any(r != s * 2 for r, s in zip(red_shape, scl_shape))
            ):
                add(
                    "scl_grid_mismatch",
                    "SCL and reflectance extents/origins are not aligned at 20m/10m.",
                    index,
                )
        if len(calibration) == 2 and calibration["red"] != calibration["nir"]:
            add(
                "band_calibration_mismatch",
                "Red/NIR calibration metadata differ; review is required.",
                index,
            )
        summary["declaredCalibration"] = {
            k: {"scale": v[0], "offset": v[1]} for k, v in calibration.items()
        }
    missing = sorted(REQUIRED_TILES - tiles)
    if missing:
        add(
            "incomplete_tile_inventory",
            "Candidate set is missing required corridor MGRS tiles: "
            + ", ".join(missing)
            + ". Tile presence alone still cannot establish coverage.",
        )
    add(
        "exact_aoi_coverage",
        "Polygon topology, holes, footprint union and per-window coverage "
        "require a spatial proof; no bbox/corner coverage inference is made.",
        level="not_assessed",
    )
    add(
        "aoi_pixel_quality",
        "Scene metadata do not measure AOI usable pixels or joint-valid coverage.",
        level="not_assessed",
    )
    return {
        "policyVersion": POLICY_VERSION,
        "scope": "local_metadata_preflight_only",
        "checkedAt": checked_at.isoformat(),
        "metadataRetrievedAt": retrieved.isoformat(),
        "candidateWindow": {"start": start, "end": end},
        "aoiBbox": aoi,
        "metadataStatus": "blocked"
        if any(f["state"] == "blocked" for f in findings)
        else "passed",
        "analysisStatus": "blocked",
        "publicationStatus": "not_approved",
        "exactFootprintCoverage": "not_assessed",
        "itemCount": len(items),
        "tileInventory": sorted(tiles),
        "missingRequiredTiles": missing,
        "dateTileInventory": {d: sorted(t) for d, t in sorted(dates.items())},
        "items": summaries,
        "findings": findings,
        "remainingGates": REMAINING_GATES.copy(),
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--collection", required=True, type=Path, help="Retained collection JSON"
    )
    parser.add_argument(
        "--items",
        required=True,
        nargs="+",
        type=Path,
        help="Retained Item or search FeatureCollection JSON; no URLs are fetched",
    )
    parser.add_argument(
        "--retrieved-at", required=True, help="Actual metadata retrieval time with zone"
    )
    parser.add_argument(
        "--start", required=True, help="Candidate-window inclusive start, with zone"
    )
    parser.add_argument(
        "--end", required=True, help="Candidate-window inclusive end, with zone"
    )
    parser.add_argument(
        "--output", type=Path, help="Write new report under ignored .local/ only"
    )
    args = parser.parse_args(argv)
    try:
        output = None
        if args.output:
            root = Path(__file__).resolve().parents[1] / ".local"
            output = args.output.resolve()
            if not output.is_relative_to(root.resolve()) or output.suffix != ".json":
                raise InvalidInput("output_must_be_local_json")
            if output.exists():
                raise InvalidInput("output_already_exists")
        paths = [args.collection, *args.items]
        if len(paths) > MAX_FILES:
            raise InvalidInput("input_file_count_budget")
        loaded, retained = [], []
        total_bytes = 0
        for path in paths:
            document, evidence = load_json(path)
            total_bytes += evidence["bytes"]
            if total_bytes > MAX_TOTAL_BYTES:
                raise InvalidInput("total_input_budget")
            loaded.append((document, evidence))
            retained.append(evidence)
        report = check_metadata(
            loaded[0][0],
            unpack_items([d[0] for d in loaded[1:]]),
            retrieved_at=args.retrieved_at,
            start=args.start,
            end=args.end,
        )
        report["retainedMetadata"] = retained
        rendered = json.dumps(report, allow_nan=False, indent=2) + "\n"
        if output:
            output.parent.mkdir(parents=True, exist_ok=True)
            with output.open("x", encoding="utf-8") as handle:
                handle.write(rendered)
        print(rendered, end="")
        return 0 if report["metadataStatus"] == "passed" else 1
    except (InvalidInput, OSError) as error:
        code = str(error) if isinstance(error, InvalidInput) else "local_io_failed"
        print(
            json.dumps(
                {
                    "scope": "local_metadata_preflight_only",
                    "metadataStatus": "blocked",
                    "analysisStatus": "blocked",
                    "publicationStatus": "not_approved",
                    "error": code,
                }
            )
        )
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
