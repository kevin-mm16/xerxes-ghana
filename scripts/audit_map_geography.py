"""Read-only reference-geometry diagnostics; not a legal/positional accuracy certificate.

Run with apps/api/.venv/Scripts/python.exe from the repository root. Only
administrative source metadata/geometries are queried; no private evidence is read.
"""

import argparse
import json
from datetime import UTC, datetime
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from xerxes_api.db import get_engine

ROOT = Path(__file__).resolve().parents[1]
SOURCE = """SELECT b.* FROM administrative_boundaries b WHERE b.dataset_id=
    (SELECT id FROM boundary_datasets ORDER BY imported_at DESC,id DESC LIMIT 1)"""


def read(query):
    with get_engine().connect() as connection:
        connection.execute(text("SET TRANSACTION READ ONLY"))
        connection.execute(text("SET LOCAL statement_timeout='30s'"))
        return dict(connection.execute(text(query)).mappings().one())


def audit():
    results = {
        "verifiedAt": datetime.now(UTC).isoformat(),
        "scope": "Administrative reference geometry only; no positional or legal certification",
    }
    queries = {
        "source": """SELECT version,source_name,source_date,archive_sha256,license_note
            FROM boundary_datasets ORDER BY imported_at DESC,id DESC LIMIT 1""",
        "geometry": f"""WITH d AS ({SOURCE}) SELECT count(*) districts,
            count(DISTINCT region) regions,count(*) FILTER(WHERE ST_IsValid(geometry)) valid,
            min(ST_SRID(geometry)) min_srid,max(ST_SRID(geometry)) max_srid,
            sum(ST_NPoints(geometry)) vertices,ST_Extent(geometry)::text extent FROM d""",
        "coverage": f"""WITH d AS ({SOURCE}), edges AS (
            SELECT ST_CoverageInvalidEdges(geometry) OVER() edge FROM d)
            SELECT count(*) FILTER(WHERE edge IS NOT NULL AND NOT ST_IsEmpty(edge))
            districts_with_invalid_shared_edges FROM edges""",
        "displayCoverage": f"""WITH d AS ({SOURCE}), edges AS (
            SELECT ST_CoverageInvalidEdges(ST_SimplifyPreserveTopology(geometry,0.0003))
              OVER() edge FROM d)
            SELECT count(*) FILTER(WHERE edge IS NOT NULL AND NOT ST_IsEmpty(edge))
            districts_with_invalid_shared_edges FROM edges""",
        "duplicateArea": f"""WITH d AS ({SOURCE}), metric AS (
            SELECT ST_Transform(geometry,32630) g FROM d)
            SELECT round(((sum(ST_Area(g))-ST_Area(ST_UnaryUnion(ST_Collect(g))))/1000000)
              ::numeric,4) approximate_duplicate_square_km FROM metric""",
    }
    for name, query in queries.items():
        try:
            results[name] = read(query)
        except SQLAlchemyError as error:
            # SQL diagnostics can contain connection details; retain only the class.
            results[name] = {"unavailable": type(error).__name__}
    return results


if __name__ == "__main__":
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    rendered = json.dumps(audit(), default=str, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)
