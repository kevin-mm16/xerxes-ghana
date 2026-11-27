"""Synthetic public metadata only. No network, database, image reads or source mutations."""

import contextlib
import copy
import io
import json
import sys
import tempfile
import unittest
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check_satellite_metadata as gate

NOW = datetime(2026, 11, 27, 11, 0, tzinfo=UTC)
RETRIEVED = "2026-11-27T10:11:17Z"
START = "2026-11-01T00:00:00Z"
END = "2026-11-27T10:11:16Z"


def fixture():
    collection = {
        "type": "Collection",
        "id": gate.COLLECTION,
        "stac_version": "1.0.0",
        "license": "proprietary",
        "links": [
            {"rel": "self", "href": gate.CATALOG + gate.COLLECTION},
            {
                "rel": "license",
                "href": "https://sentinels.copernicus.eu/documents/"
                "247904/690755/Sentinel_Data_Legal_Notice",
            },
        ],
    }
    items = []
    for tile in sorted(gate.REQUIRED_TILES):
        item_id = f"S2B_T{tile}_20261126T103100_L2A"
        source = gate.CATALOG + gate.COLLECTION
        item = {
            "id": item_id,
            "type": "Feature",
            "stac_version": "1.0.0",
            "collection": gate.COLLECTION,
            "bbox": gate.PILOT_BBOX.copy(),
            "geometry": {
                "type": "Polygon",
                "coordinates": [
                    [
                        [-2.25, 5.25],
                        [-1.85, 5.25],
                        [-1.85, 5.65],
                        [-2.25, 5.65],
                        [-2.25, 5.25],
                    ]
                ],
            },
            "links": [
                {"rel": "self", "href": source + "/items/" + item_id},
                {"rel": "collection", "href": source},
            ],
            "properties": {
                "datetime": "2026-11-26T10:39:42.704000Z",
                "grid:code": "MGRS-" + tile,
                "proj:epsg": 32630,
                "platform": "sentinel-2b",
                "constellation": "sentinel-2",
                "instruments": ["msi"],
                "s2:product_type": "S2MSI2A",
                "s2:processing_baseline": "05.13",
                "eo:cloud_cover": 57.6,
            },
            "assets": {},
        }
        for key, (filename, common_name, resolution) in gate.ASSETS.items():
            base = (
                "https://"
                + gate.ASSET_HOSTS[gate.COLLECTION]
                + f"/sentinel-2-c1-l2a/30/N/{tile[3:]}/2026/11/{item_id}/"
            )
            raster = {
                "nodata": 0,
                "data_type": "uint8" if key == "scl" else "uint16",
                "spatial_resolution": resolution,
            }
            asset = {
                "href": base + filename,
                "type": "image/tiff; application=geotiff; profile=cloud-optimized",
                "gsd": resolution,
                "roles": ["data"],
                "raster:bands": [raster],
                "proj:shape": [5490, 5490] if key == "scl" else [10980, 10980],
                "proj:transform": [
                    resolution,
                    0,
                    gate.PILOT_ORIGINS[tile][0],
                    0,
                    -resolution,
                    gate.PILOT_ORIGINS[tile][1],
                ],
                "file:checksum": "1220" + "a" * 64,
                "file:size": 1000000,
            }
            if common_name:
                raster.update({"scale": 0.0001, "offset": -0.1})
                asset["eo:bands"] = [
                    {"name": filename.removesuffix(".tif"), "common_name": common_name}
                ]
            item["assets"][key] = asset
        items.append(item)
    return collection, items


class MetadataGateTests(unittest.TestCase):
    def setUp(self):
        self.collection, self.items = fixture()

    def report(self, **kwargs):
        args = {
            "retrieved_at": RETRIEVED,
            "checked_at": NOW,
            "start": START,
            "end": END,
        }
        args.update(kwargs)
        return gate.check_metadata(self.collection, self.items, **args)

    def assertBlocked(self, code):
        report = self.report()
        self.assertEqual(report["metadataStatus"], "blocked")
        self.assertIn(code, {finding["code"] for finding in report["findings"]})
        self.assertEqual(report["analysisStatus"], "blocked")
        return report

    def test_complete_metadata_never_approves_analysis_or_coverage(self):
        report = self.report()
        self.assertEqual(report["metadataStatus"], "passed")
        self.assertEqual(report["analysisStatus"], "blocked")
        self.assertEqual(report["publicationStatus"], "not_approved")
        self.assertEqual(report["exactFootprintCoverage"], "not_assessed")
        self.assertTrue(
            all(not item["calibrationVerified"] for item in report["items"])
        )
        self.assertTrue(
            all(item["aoiValidPixels"] == "not_assessed" for item in report["items"])
        )
        self.assertEqual(len(report["tileInventory"]), 4)

    def test_holes_and_concavity_never_produce_false_coverage(self):
        geometries = [
            {
                "type": "Polygon",
                "coordinates": [
                    self.items[0]["geometry"]["coordinates"][0],
                    [
                        [-2.1, 5.35],
                        [-2.0, 5.35],
                        [-2.0, 5.45],
                        [-2.1, 5.45],
                        [-2.1, 5.35],
                    ],
                ],
            },
            {
                "type": "Polygon",
                "coordinates": [
                    [
                        [-2.25, 5.25],
                        [-1.85, 5.25],
                        [-1.85, 5.3],
                        [-2.2, 5.3],
                        [-2.2, 5.6],
                        [-1.85, 5.6],
                        [-1.85, 5.65],
                        [-2.25, 5.65],
                        [-2.25, 5.25],
                    ]
                ],
            },
        ]
        for geometry in geometries:
            with self.subTest(geometry=geometry["type"]):
                for item in self.items:
                    item["geometry"] = copy.deepcopy(geometry)
                report = self.report()
                self.assertEqual(report["exactFootprintCoverage"], "not_assessed")
                self.assertEqual(report["analysisStatus"], "blocked")

    def test_scene_cloud_zero_does_not_approve_aoi_pixels(self):
        for item in self.items:
            item["properties"]["eo:cloud_cover"] = 0
        report = self.report()
        self.assertEqual(report["items"][0]["sceneCloudPercent"], 0)
        self.assertEqual(report["items"][0]["aoiValidPixels"], "not_assessed")

    def test_missing_required_tile(self):
        self.items.pop()
        self.assertBlocked("incomplete_tile_inventory")

    def test_duplicate_identity(self):
        self.items.append(copy.deepcopy(self.items[0]))
        self.assertBlocked("duplicate_item")

    def test_empty_search(self):
        self.items.clear()
        self.assertBlocked("no_items")

    def test_legacy_collection_and_offset_conflict_are_quarantined(self):
        item = self.items[0]
        item["collection"] = gate.LEGACY_COLLECTION
        item["properties"]["earthsearch:boa_offset_applied"] = True
        report = self.assertBlocked("item_contract")
        self.assertIn("offset_conflict", {f["code"] for f in report["findings"]})

    def test_v2_does_not_silently_use_v1_contract(self):
        self.collection["stac_version"] = "1.1.0"
        self.assertBlocked("collection_contract")

    def test_pilot_excludes_baseline_0509_without_universal_invalidity_claim(self):
        self.items[0]["properties"]["s2:processing_baseline"] = "05.09"
        report = self.assertBlocked("excluded_baseline")
        finding = next(
            f for f in report["findings"] if f["code"] == "excluded_baseline"
        )
        self.assertIn("Pilot policy", finding["message"])

    def test_license_literal_is_not_assumed_closed_or_permission_approval(self):
        report = self.report()
        self.assertEqual(report["metadataStatus"], "passed")
        self.assertIn("permission_review", {f["code"] for f in report["findings"]})
        self.collection["links"] = [
            link for link in self.collection["links"] if link["rel"] != "license"
        ]
        self.assertBlocked("license_evidence")

    def test_acquisition_outside_explicit_window(self):
        self.items[0]["properties"]["datetime"] = "2026-10-01T00:00:00Z"
        self.assertBlocked("outside_time_window")

    def test_future_acquisition_and_retrieval(self):
        self.items[0]["properties"]["datetime"] = "2026-11-28T00:00:00Z"
        self.assertBlocked("acquisition_after_retrieval")
        self.assertEqual(
            self.report(retrieved_at="2026-11-28T00:00:00Z")["metadataStatus"],
            "blocked",
        )

    def test_invalid_or_naive_dates_rejected(self):
        for value in [
            "2026-02-30T00:00:00Z",
            "2026-11-26",
            "2026-11-26T10:00:00",
            "2026-11-26T10:00:00+9999",
            None,
            42,
        ]:
            with self.subTest(value=value):
                self.items[0]["properties"]["datetime"] = value
                self.assertBlocked("acquisition_time")
        with self.assertRaises(gate.InvalidInput):
            self.report(start=END, end=START)

    def test_metadata_freshness_does_not_relabel_historical_acquisition(self):
        self.assertEqual(
            self.report(retrieved_at="2026-10-01T00:00:00Z")["metadataStatus"],
            "blocked",
        )
        for item in self.items:
            item["properties"]["datetime"] = "2024-01-01T00:00:00Z"
        self.assertBlocked("outside_time_window")

    def test_nonfinite_and_oversized_numeric_metadata_are_blocked(self):
        for value in [float("nan"), float("inf"), 10**400, True, -1, 101, "0"]:
            with self.subTest(value_type=type(value).__name__):
                self.items[0]["properties"]["eo:cloud_cover"] = value
                self.assertBlocked("scene_cloud_range")

    def test_malformed_platform_is_blocked_without_traceback(self):
        for value in [[], {}, None, 123]:
            with self.subTest(value=value):
                self.items[0]["properties"]["platform"] = value
                self.assertBlocked("sensor_product")

    def test_exact_asset_https_allowlist(self):
        original = self.items[0]["assets"]["red"]["href"]
        invalid = [
            original.replace("https:", "http:"),
            original + "?token=private",
            original + "#fragment",
            original.replace("https://", "https://secret@"),
            original.replace(".amazonaws.com", ".amazonaws.com.evil.example"),
            original.replace("/30/N/", "/30/N/../"),
            original.replace("/30/N/", "/30/N/%2e%2e/"),
            original.replace("/30/N/", "/30/N/%252e%252e/"),
            original.replace("/2026/11/", "/2025/11/"),
            original.replace("B04.tif", "B08.tif"),
            None,
            {},
        ]
        for value in invalid:
            with self.subTest(value_type=type(value).__name__):
                self.items[0]["assets"]["red"]["href"] = value
                self.assertBlocked("asset_url")

    def test_grid_crs_and_mask_alignment(self):
        for key, mutate, expected in [
            (
                "nir",
                lambda a: a["proj:transform"].__setitem__(2, 600010),
                "red_nir_grid_mismatch",
            ),
            (
                "scl",
                lambda a: a["proj:transform"].__setitem__(2, 600020),
                "scl_grid_mismatch",
            ),
            ("red", lambda a: a.update({"proj:epsg": 4326}), "asset_crs_conflict"),
            ("red", lambda a: a["proj:shape"].__setitem__(0, True), "native_grid"),
        ]:
            with self.subTest(expected=expected):
                self.collection, self.items = fixture()
                mutate(self.items[0]["assets"][key])
                self.assertBlocked(expected)

    def test_calibration_and_scl_categorical_semantics(self):
        for key, field, value, code in [
            ("red", "scale", None, "calibration_metadata"),
            ("nir", "offset", 0, "calibration_metadata"),
            ("scl", "offset", -0.1, "scl_categorical"),
            ("red", "nodata", True, "raster_contract"),
        ]:
            with self.subTest(field=field):
                self.collection, self.items = fixture()
                self.items[0]["assets"][key]["raster:bands"][0][field] = value
                self.assertBlocked(code)

    def test_band_identity_and_provider_checksum(self):
        self.items[0]["assets"]["red"]["eo:bands"][0]["name"] = "B08"
        self.assertBlocked("band_identity")
        del self.items[0]["assets"]["nir"]["file:checksum"]
        self.assertBlocked("provider_checksum")

    def test_invalid_footprint_rings_axis_order_and_envelopes(self):
        for coordinates in [
            [],
            [[[-2.25, 5.25]] * 3],
            [[[-200, 5], [-1, 5], [-1, 6], [-200, 5]]],
            [[[-2, 5], [-1, 5], [-1, 6], [-2, 6]]],
            [[[True, 5], [-1, 5], [-1, 6], [True, 5]]],
        ]:
            with self.subTest(coordinates=coordinates):
                self.collection, self.items = fixture()
                self.items[0]["geometry"]["coordinates"] = coordinates
                self.assertBlocked("footprint_structure")
        self.collection, self.items = fixture()
        self.items[0]["bbox"] = [-3, 4, -1, 6]
        self.assertBlocked("footprint_bbox")

    def test_unknown_aoi_needs_policy_review(self):
        with self.assertRaises(gate.InvalidInput):
            self.report(aoi=[-3, 4, -1, 6])

    def test_input_item_budget(self):
        with self.assertRaises(gate.InvalidInput):
            gate.check_metadata(
                self.collection,
                [self.items[0]] * (gate.MAX_ITEMS + 1),
                retrieved_at=RETRIEVED,
                checked_at=NOW,
                start=START,
                end=END,
            )

    def test_unreviewed_baseline_requires_policy_review(self):
        self.items[0]["properties"]["s2:processing_baseline"] = "99.99"
        self.assertBlocked("unreviewed_baseline")

    def test_coherently_wrong_grids_do_not_pass_retained_pilot_contract(self):
        for asset in self.items[0]["assets"].values():
            asset["proj:transform"][2] = 12345
        self.assertBlocked("pilot_grid_contract")

    def test_offset_zero_requires_review_for_raw_c1_contract(self):
        for key in ["red", "nir"]:
            self.items[0]["assets"][key]["raster:bands"][0]["offset"] = 0
        self.assertBlocked("calibration_metadata")

    def test_url_controls_and_timestamp_overflow_fail_closed(self):
        for character in ["\0", "\x1b", "\n", "\t"]:
            self.assertFalse(
                gate.safe_https(
                    "https://sentinels.copernicus.eu/a" + character, gate.LICENSE_HOSTS
                )
            )
        for value in [
            "0001-01-01T00:00:00+23:59",
            "9999-12-31T23:59:59-23:59",
            "2026-11-26T00:00:00+01:99",
        ]:
            with self.assertRaises(gate.InvalidInput):
                gate.timestamp(value)

    def test_declared_units_and_malformed_media_type_require_review(self):
        for value in ["kelvin", [], {}, None, 42]:
            with self.subTest(value=value):
                self.items[0]["assets"]["red"]["raster:bands"][0]["unit"] = value
                self.assertBlocked("raster_unit")
        self.items[0]["assets"]["nir"]["type"] += "evil"
        self.assertBlocked("asset_type")

    def test_item_identifier_must_agree_with_tile_and_date(self):
        self.items[0]["properties"]["grid:code"] = "MGRS-30NXM"
        self.assertBlocked("item_identity_conflict")

    def test_malformed_geometry_type_is_blocked(self):
        for value in [[], {}, None]:
            self.items[0]["geometry"]["type"] = value
            self.assertBlocked("footprint_structure")


class LocalCliTests(unittest.TestCase):
    def test_safe_json_rejects_duplicate_keys_and_nonfinite_values(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.json"
            for content in [
                '{"type":"Feature","type":"Collection"}',
                '{"x":NaN}',
                '{"x":Infinity}',
                "[]",
                "{",
            ]:
                with self.subTest(content=content):
                    path.write_text(content, encoding="utf-8")
                    with self.assertRaises(gate.InvalidInput):
                        gate.load_json(path)

    def test_file_and_feature_budgets(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "large.json"
            path.write_bytes(b" " * 100)
            with (
                patch.object(gate, "MAX_FILE_BYTES", 99),
                self.assertRaises(gate.InvalidInput),
            ):
                gate.load_json(path)
        with self.assertRaises(gate.InvalidInput):
            gate.unpack_items(
                [{"type": "FeatureCollection", "features": [{}] * (gate.MAX_ITEMS + 1)}]
            )

    def test_local_metadata_checksum_and_cli_pass_is_preflight_only(self):
        collection, items = fixture()
        with tempfile.TemporaryDirectory() as directory:
            collection_path = Path(directory) / "collection.json"
            item_path = Path(directory) / "search.json"
            collection_path.write_text(json.dumps(collection), encoding="utf-8")
            item_path.write_text(
                json.dumps({"type": "FeatureCollection", "features": items}),
                encoding="utf-8",
            )
            stdout = io.StringIO()
            args = [
                "--collection",
                str(collection_path),
                "--items",
                str(item_path),
                "--retrieved-at",
                RETRIEVED,
                "--start",
                START,
                "--end",
                END,
            ]
            with contextlib.redirect_stdout(stdout):
                result = gate.main(args)
            report = json.loads(stdout.getvalue())
            self.assertEqual(result, 0)
            self.assertEqual(report["analysisStatus"], "blocked")
            self.assertEqual(len(report["retainedMetadata"]), 2)
            self.assertTrue(
                all(len(e["sha256"]) == 64 for e in report["retainedMetadata"])
            )
            collection_path.write_text("{", encoding="utf-8")
            stdout = io.StringIO()
            with contextlib.redirect_stdout(stdout):
                result = gate.main(args)
            self.assertEqual(result, 2)
            self.assertEqual(json.loads(stdout.getvalue())["error"], "invalid_json")

    def test_cli_cannot_overwrite_source_or_write_outside_local(self):
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            result = gate.main(
                [
                    "--collection",
                    "unused",
                    "--items",
                    "unused",
                    "--retrieved-at",
                    RETRIEVED,
                    "--start",
                    START,
                    "--end",
                    END,
                    "--output",
                    str(Path(__file__).resolve()),
                ]
            )
        self.assertEqual(result, 2)
        self.assertEqual(
            json.loads(stdout.getvalue())["error"], "output_must_be_local_json"
        )


if __name__ == "__main__":
    unittest.main()
