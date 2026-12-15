"""Import the currently published DDInter category CSVs, preserving provenance."""

import argparse
from datetime import date
from pathlib import Path
import sys
from typing import Any

from sqlalchemy import create_engine, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.services.ddinter import (  # noqa: E402
    DDINTER_ATTRIBUTION,
    DDINTER_CATEGORIES,
    DDINTER_DOWNLOAD_PAGE,
    DDINTER_LICENSE,
    DDINTER_RELEASE_DATE,
    DDINTER_VERSION,
    load_ddinter_exports,
)


DRUG_UPSERT = text(
    """
    INSERT INTO central.ddinter_drugs
      (source_version, ddinter_id, generic_name, raw_record)
    VALUES
      (:source_version, :ddinter_id, :generic_name, CAST(:raw_record AS jsonb))
    ON CONFLICT (source_version, ddinter_id) DO UPDATE SET
      generic_name = EXCLUDED.generic_name,
      raw_record = EXCLUDED.raw_record,
      imported_at = statement_timestamp()
    """
)

INTERACTION_UPSERT = text(
    """
    INSERT INTO central.ddinter_interactions
      (source_record_id, source_version, drug_a_name, drug_b_name, severity,
       description, raw_record, ddinter_id_a, ddinter_id_b, source_references)
    VALUES
      (:source_record_id, :source_version, :drug_a_name, :drug_b_name, :severity,
       NULL, CAST(:raw_record AS jsonb), :ddinter_id_a, :ddinter_id_b, '[]'::jsonb)
    ON CONFLICT (source_version, source_record_id) DO UPDATE SET
      drug_a_name = EXCLUDED.drug_a_name,
      drug_b_name = EXCLUDED.drug_b_name,
      severity = EXCLUDED.severity,
      raw_record = EXCLUDED.raw_record,
      ddinter_id_a = EXCLUDED.ddinter_id_a,
      ddinter_id_b = EXCLUDED.ddinter_id_b,
      imported_at = statement_timestamp()
    """
)

RELEASE_UPSERT = text(
    """
    INSERT INTO central.ddinter_dataset_releases
      (source_version, release_date, retrieved_at, license, attribution, download_page,
       included_categories, is_complete, exported_row_count,
       unique_interaction_count, unique_drug_count)
    VALUES
      (:source_version, :release_date, :retrieved_at, :license, :attribution,
       :download_page, :included_categories, false, :exported_row_count,
       :unique_interaction_count, :unique_drug_count)
    ON CONFLICT (source_version) DO UPDATE SET
      retrieved_at = EXCLUDED.retrieved_at,
      license = EXCLUDED.license,
      attribution = EXCLUDED.attribution,
      download_page = EXCLUDED.download_page,
      included_categories = EXCLUDED.included_categories,
      is_complete = false,
      exported_row_count = EXCLUDED.exported_row_count,
      unique_interaction_count = EXCLUDED.unique_interaction_count,
      unique_drug_count = EXCLUDED.unique_drug_count,
      imported_at = statement_timestamp()
    """
)


def in_batches(rows: list[dict[str, Any]], size: int = 1000):
    for start in range(0, len(rows), size):
        yield rows[start : start + size]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path("../data/ddinter/raw"),
        help="Directory containing all eight official DDInter category CSVs.",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Write the validated, idempotent import to the configured PostgreSQL database.",
    )
    args = parser.parse_args()

    batch = load_ddinter_exports(args.data_dir)
    print(f"source_version={DDINTER_VERSION}")
    print(f"included_categories={','.join(DDINTER_CATEGORIES)}; complete=false")
    print(
        "validated_rows="
        f"{batch.exported_row_count}; duplicate_pair_rows={batch.duplicate_pair_rows}; "
        f"unique_interactions={len(batch.interactions)}; unique_drugs={len(batch.drugs)}"
    )
    if not args.apply:
        print("dry_run=true; pass --apply to import")
        return 0

    database_url = get_settings().database_url
    if not database_url:
        raise RuntimeError("DATABASE_URL is not configured in backend/.env")

    retrieved_at = date.today()
    drug_rows = [
        {"source_version": DDINTER_VERSION, **item} for item in batch.drugs
    ]
    interaction_rows = [
        {"source_version": DDINTER_VERSION, **item} for item in batch.interactions
    ]

    engine = create_engine(database_url, pool_pre_ping=True)
    try:
        with engine.begin() as connection:
            for rows in in_batches(drug_rows):
                connection.execute(DRUG_UPSERT, rows)
            for rows in in_batches(interaction_rows):
                connection.execute(INTERACTION_UPSERT, rows)
            connection.execute(
                RELEASE_UPSERT,
                {
                    "source_version": DDINTER_VERSION,
                    "release_date": DDINTER_RELEASE_DATE,
                    "retrieved_at": retrieved_at,
                    "license": DDINTER_LICENSE,
                    "attribution": DDINTER_ATTRIBUTION,
                    "download_page": DDINTER_DOWNLOAD_PAGE,
                    "included_categories": list(DDINTER_CATEGORIES),
                    "exported_row_count": batch.exported_row_count,
                    "unique_interaction_count": len(batch.interactions),
                    "unique_drug_count": len(batch.drugs),
                },
            )
    finally:
        engine.dispose()

    print("import=complete")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
