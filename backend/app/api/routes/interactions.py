from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.security import CurrentUser
from app.db.session import get_db_session, get_user_db_session
from app.schemas.interactions import (
    DDInterCheckRequest,
    DDInterCheckResponse,
    DDInterDrugResponse,
    DDInterInteractionResponse,
    DDInterMedicationCheckResponse,
    DDInterMedicationMatch,
    DDInterReleaseResponse,
    DDInterUnmatchedMedication,
)

router = APIRouter(prefix="/interactions", tags=["DDInter interactions"])
ReferenceSession = Annotated[Session, Depends(get_db_session)]
UserSession = Annotated[Session, Depends(get_user_db_session)]
DDINTER_DISCLAIMER = (
    "DDInter is incomplete and may contain errors. A missing result does not mean a "
    "combination is safe. This reference is not individualized medical advice; ask a "
    "clinician or pharmacist about medication decisions."
)


def _get_release(session: Session) -> DDInterReleaseResponse:
    row = session.execute(
        text(
            "SELECT source_version, release_date, retrieved_at, license, attribution, "
            "download_page, included_categories, is_complete, exported_row_count, "
            "unique_interaction_count, unique_drug_count "
            "FROM central.ddinter_dataset_releases "
            "ORDER BY imported_at DESC LIMIT 1"
        )
    ).mappings().first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="DDInter data has not been imported yet.",
        )
    return DDInterReleaseResponse(**row)


def _find_interactions(
    session: Session,
    source_version: str,
    ddinter_ids: list[str],
) -> list[DDInterInteractionResponse]:
    if len(ddinter_ids) < 2:
        return []
    rows = session.execute(
        text(
            "SELECT ddinter_id_a, ddinter_id_b, drug_a_name, drug_b_name, severity, "
            "description, mechanism_category, mechanism_description, "
            "management_recommendation, source_references, source_url "
            "FROM central.ddinter_interactions "
            "WHERE source_version = :source_version "
            "AND ddinter_id_a = ANY(CAST(:ddinter_ids AS text[])) "
            "AND ddinter_id_b = ANY(CAST(:ddinter_ids AS text[])) "
            "ORDER BY CASE severity WHEN 'Major' THEN 0 WHEN 'Moderate' THEN 1 "
            "WHEN 'Minor' THEN 2 ELSE 3 END, drug_a_name, drug_b_name"
        ),
        {"source_version": source_version, "ddinter_ids": ddinter_ids},
    ).mappings().all()
    return [DDInterInteractionResponse(**row) for row in rows]


@router.get("/status", response_model=DDInterReleaseResponse)
def get_ddinter_status(session: ReferenceSession) -> DDInterReleaseResponse:
    return _get_release(session)


@router.get("/drugs", response_model=list[DDInterDrugResponse])
def search_ddinter_drugs(
    session: ReferenceSession,
    query: Annotated[str, Query(min_length=2, max_length=100)],
) -> list[DDInterDrugResponse]:
    release = _get_release(session)
    rows = session.execute(
        text(
            "SELECT ddinter_id, generic_name FROM central.ddinter_drugs "
            "WHERE source_version = :source_version "
            "AND lower(generic_name) LIKE '%' || lower(:query) || '%' "
            "ORDER BY generic_name LIMIT 15"
        ),
        {"source_version": release.source_version, "query": query.strip()},
    ).mappings().all()
    return [DDInterDrugResponse(**row) for row in rows]


@router.post("/check", response_model=DDInterCheckResponse)
def check_selected_drugs(
    payload: DDInterCheckRequest,
    user: CurrentUser,
    session: ReferenceSession,
) -> DDInterCheckResponse:
    release = _get_release(session)
    rows = session.execute(
        text(
            "SELECT ddinter_id, generic_name FROM central.ddinter_drugs "
            "WHERE source_version = :source_version "
            "AND ddinter_id = ANY(CAST(:ddinter_ids AS text[])) "
            "ORDER BY generic_name"
        ),
        {"source_version": release.source_version, "ddinter_ids": payload.ddinter_ids},
    ).mappings().all()
    if len(rows) != len(payload.ddinter_ids):
        raise HTTPException(status_code=422, detail="One or more selected DDInter entries were not found.")
    selected_ids = [row["ddinter_id"] for row in rows]
    return DDInterCheckResponse(
        release=release,
        selected_drugs=[DDInterDrugResponse(**row) for row in rows],
        interactions=_find_interactions(session, release.source_version, selected_ids),
    )


@router.get("/my-medications", response_model=DDInterMedicationCheckResponse)
def check_current_medications(
    user: CurrentUser,
    session: UserSession,
) -> DDInterMedicationCheckResponse:
    release = _get_release(session)
    medications = session.execute(
        text(
            "SELECT id, name FROM individual.medications "
            "WHERE user_id = :user_id AND is_active ORDER BY name"
        ),
        {"user_id": user.id},
    ).mappings().all()
    names = sorted({row["name"].strip().lower() for row in medications if row["name"].strip()})
    matches_by_name: dict[str, list[dict[str, str]]] = {}
    if names:
        drug_rows = session.execute(
            text(
                "SELECT ddinter_id, generic_name FROM central.ddinter_drugs "
                "WHERE source_version = :source_version "
                "AND lower(generic_name) = ANY(CAST(:names AS text[])) "
                "ORDER BY generic_name"
            ),
            {"source_version": release.source_version, "names": names},
        ).mappings().all()
        for row in drug_rows:
            matches_by_name.setdefault(row["generic_name"].strip().lower(), []).append(dict(row))

    matched: list[DDInterMedicationMatch] = []
    unmatched: list[DDInterUnmatchedMedication] = []
    matched_ids: set[str] = set()
    for medication in medications:
        key = medication["name"].strip().lower()
        candidates = matches_by_name.get(key, [])
        if len(candidates) == 1:
            candidate = candidates[0]
            matched_ids.add(candidate["ddinter_id"])
            matched.append(
                DDInterMedicationMatch(
                    medication_id=medication["id"],
                    medication_name=medication["name"],
                    ddinter_id=candidate["ddinter_id"],
                    matched_name=candidate["generic_name"],
                )
            )
        else:
            unmatched.append(
                DDInterUnmatchedMedication(
                    medication_id=medication["id"],
                    medication_name=medication["name"],
                    reason="ambiguous_name" if candidates else "no_exact_name_match",
                )
            )

    return DDInterMedicationCheckResponse(
        release=release,
        matched_medications=matched,
        unmatched_medications=unmatched,
        interactions=_find_interactions(session, release.source_version, sorted(matched_ids)),
    )
