"""Validate and normalize the publicly downloadable DDInter 2.0 category CSVs."""

import csv
from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any


DDINTER_VERSION = "DDInter 2.0 (2024-05-14)"
DDINTER_RELEASE_DATE = "2024-05-14"
DDINTER_CATEGORIES = ("A", "B", "D", "H", "L", "P", "R", "V")
DDINTER_LICENSE = "CC BY-NC-SA 4.0"
DDINTER_DOWNLOAD_PAGE = "https://ddinter2.scbdd.com/download/"
DDINTER_ATTRIBUTION = (
    "DDInter 2.0, Computational Biology & Drug Design group and collaborators; "
    "CC BY-NC-SA 4.0; https://ddinter2.scbdd.com/download/"
)
SEVERITY_LEVELS = frozenset({"Major", "Moderate", "Minor", "Unknown"})
REQUIRED_COLUMNS = frozenset(
    {"DDInterID_A", "Drug_A", "DDInterID_B", "Drug_B", "Level"}
)


@dataclass(frozen=True)
class DDInterBatch:
    drugs: list[dict[str, Any]]
    interactions: list[dict[str, Any]]
    exported_row_count: int
    duplicate_pair_rows: int


def load_ddinter_exports(data_dir: Path) -> DDInterBatch:
    """Load all eight currently published category files and validate their overlap."""
    drugs: dict[str, dict[str, Any]] = {}
    interactions: dict[tuple[str, str], dict[str, Any]] = {}
    exported_row_count = 0

    for category in DDINTER_CATEGORIES:
        source_name = f"ddinter_downloads_code_{category}.csv"
        source_path = data_dir / source_name
        if not source_path.is_file():
            raise FileNotFoundError(f"Required DDInter category file is missing: {source_name}")

        with source_path.open("r", encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream)
            if not reader.fieldnames or not REQUIRED_COLUMNS.issubset(reader.fieldnames):
                raise ValueError(f"Unexpected columns in {source_name}: {reader.fieldnames}")

            for line_number, row in enumerate(reader, start=2):
                exported_row_count += 1
                drug_a_id = row["DDInterID_A"].strip()
                drug_b_id = row["DDInterID_B"].strip()
                drug_a_name = row["Drug_A"].strip()
                drug_b_name = row["Drug_B"].strip()
                severity = row["Level"].strip()

                if not all((drug_a_id, drug_b_id, drug_a_name, drug_b_name)):
                    raise ValueError(f"Blank drug identifier or name in {source_name}:{line_number}")
                if drug_a_id == drug_b_id:
                    raise ValueError(f"Self-interaction row in {source_name}:{line_number}")
                if severity not in SEVERITY_LEVELS:
                    raise ValueError(f"Unknown severity {severity!r} in {source_name}:{line_number}")

                for drug_id, name in ((drug_a_id, drug_a_name), (drug_b_id, drug_b_name)):
                    existing = drugs.get(drug_id)
                    if existing and existing["generic_name"] != name:
                        raise ValueError(
                            f"DDInter ID {drug_id} has conflicting names: "
                            f"{existing['generic_name']!r} and {name!r}"
                        )
                    if existing is None:
                        existing = {
                            "ddinter_id": drug_id,
                            "generic_name": name,
                            "source_categories": set(),
                        }
                        drugs[drug_id] = existing
                    existing["source_categories"].add(category)

                pair = tuple(sorted((drug_a_id, drug_b_id)))
                names_by_id = {drug_a_id: drug_a_name, drug_b_id: drug_b_name}
                first_id, second_id = pair
                current = interactions.get(pair)
                if current is None:
                    current = {
                        "source_record_id": f"{first_id}:{second_id}",
                        "ddinter_id_a": first_id,
                        "ddinter_id_b": second_id,
                        "drug_a_name": names_by_id[first_id],
                        "drug_b_name": names_by_id[second_id],
                        "severity": severity,
                        "source_categories": set(),
                        "source_records": [],
                    }
                    interactions[pair] = current
                elif current["severity"] != severity:
                    raise ValueError(
                        f"Conflicting severity for DDInter pair {first_id}/{second_id}: "
                        f"{current['severity']} and {severity}"
                    )

                current["source_categories"].add(category)
                current["source_records"].append(
                    {
                        "category": category,
                        "source_file": source_name,
                        "DDInterID_A": drug_a_id,
                        "Drug_A": drug_a_name,
                        "DDInterID_B": drug_b_id,
                        "Drug_B": drug_b_name,
                        "Level": severity,
                    }
                )

    normalized_drugs = []
    for item in drugs.values():
        normalized_drugs.append(
            {
                "ddinter_id": item["ddinter_id"],
                "generic_name": item["generic_name"],
                "raw_record": json.dumps(
                    {
                        "source_categories": sorted(item["source_categories"]),
                        "download_page": DDINTER_DOWNLOAD_PAGE,
                    },
                    ensure_ascii=False,
                ),
            }
        )

    normalized_interactions = []
    for item in interactions.values():
        normalized_interactions.append(
            {
                **item,
                "raw_record": json.dumps(
                    {
                        "source_categories": sorted(item["source_categories"]),
                        "source_records": item["source_records"],
                        "download_page": DDINTER_DOWNLOAD_PAGE,
                    },
                    ensure_ascii=False,
                ),
            }
        )

    return DDInterBatch(
        drugs=normalized_drugs,
        interactions=normalized_interactions,
        exported_row_count=exported_row_count,
        duplicate_pair_rows=exported_row_count - len(normalized_interactions),
    )
