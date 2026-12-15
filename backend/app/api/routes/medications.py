from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.security import CurrentUser
from app.db.session import get_user_db_session
from app.schemas.medication import (
    DoseLogCreate,
    DoseLogResponse,
    MedicationCreate,
    MedicationResponse,
    MedicationStatusUpdate,
)

router = APIRouter(tags=["medications and adherence"])
UserSession = Annotated[Session, Depends(get_user_db_session)]


@router.get("/medications", response_model=list[MedicationResponse])
def list_medications(user: CurrentUser, session: UserSession) -> list[MedicationResponse]:
    rows = session.execute(
        text(
            "SELECT m.id, m.name, m.strength, m.dosage_amount, m.dosage_unit, "
            "m.route, m.instructions, m.prescriber, m.start_date, m.end_date, "
            "m.is_active, m.created_at, s.id AS schedule_id, "
            "s.schedule_details, COALESCE(s.local_times, ARRAY[]::time[]) AS local_times "
            "FROM individual.medications AS m "
            "LEFT JOIN LATERAL (SELECT id, schedule_details, local_times "
            "FROM individual.medication_schedules "
            "WHERE medication_id = m.id AND user_id = m.user_id AND is_active "
            "ORDER BY created_at DESC LIMIT 1) AS s ON true "
            "WHERE m.user_id = :user_id ORDER BY m.is_active DESC, m.name"
        ),
        {"user_id": user.id},
    ).mappings().all()
    return [MedicationResponse(**row) for row in rows]


@router.post("/medications", response_model=MedicationResponse, status_code=status.HTTP_201_CREATED)
def add_medication(
    payload: MedicationCreate,
    user: CurrentUser,
    session: UserSession,
) -> MedicationResponse:
    medication = session.execute(
        text(
            "INSERT INTO individual.medications "
            "(user_id, name, strength, dosage_amount, dosage_unit, route, instructions, "
            "prescriber, start_date, end_date) "
            "VALUES (:user_id, :name, :strength, :dosage_amount, :dosage_unit, :route, "
            ":instructions, :prescriber, :start_date, :end_date) "
            "RETURNING id, name, strength, dosage_amount, dosage_unit, route, instructions, "
            "prescriber, start_date, end_date, is_active, created_at"
        ),
        {"user_id": user.id, **payload.model_dump(exclude={"schedule_details", "local_times"})},
    ).mappings().one()

    schedule_id = None
    if payload.schedule_details or payload.local_times:
        details = payload.schedule_details or "Scheduled dose"
        schedule = session.execute(
            text(
                "INSERT INTO individual.medication_schedules "
                "(user_id, medication_id, schedule_details, local_times) "
                "VALUES (:user_id, :medication_id, :schedule_details, CAST(:local_times AS time[])) "
                "RETURNING id"
            ),
            {
                "user_id": user.id,
                "medication_id": medication["id"],
                "schedule_details": details,
                "local_times": [value.isoformat() for value in payload.local_times],
            },
        ).scalar_one()
        schedule_id = schedule
    session.commit()
    return MedicationResponse(
        **medication,
        schedule_id=schedule_id,
        schedule_details=payload.schedule_details or ("Scheduled dose" if schedule_id else None),
        local_times=payload.local_times,
    )


@router.patch("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication_status(
    medication_id: UUID,
    payload: MedicationStatusUpdate,
    user: CurrentUser,
    session: UserSession,
) -> MedicationResponse:
    row = session.execute(
        text(
            "UPDATE individual.medications SET is_active = :is_active "
            "WHERE id = :medication_id AND user_id = :user_id "
            "RETURNING id, name, strength, dosage_amount, dosage_unit, route, instructions, "
            "prescriber, start_date, end_date, is_active, created_at"
        ),
        {"is_active": payload.is_active, "medication_id": medication_id, "user_id": user.id},
    ).mappings().first()
    if row is None:
        raise HTTPException(status_code=404, detail="Medication not found.")
    session.commit()
    return MedicationResponse(**row)


@router.delete("/medications/{medication_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_medication(
    medication_id: UUID,
    user: CurrentUser,
    session: UserSession,
) -> Response:
    deleted_id = session.execute(
        text(
            "DELETE FROM individual.medications "
            "WHERE id = :medication_id AND user_id = :user_id RETURNING id"
        ),
        {"medication_id": medication_id, "user_id": user.id},
    ).scalar_one_or_none()
    if deleted_id is None:
        raise HTTPException(status_code=404, detail="Medication not found.")
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/medication-dose-logs", response_model=list[DoseLogResponse])
def list_dose_logs(user: CurrentUser, session: UserSession) -> list[DoseLogResponse]:
    rows = session.execute(
        text(
            "SELECT l.id, l.medication_id, l.schedule_id, m.name AS medication_name, "
            "l.scheduled_for, l.status, l.responded_at, l.notes "
            "FROM individual.medication_dose_logs AS l "
            "JOIN individual.medications AS m ON m.id = l.medication_id AND m.user_id = l.user_id "
            "WHERE l.user_id = :user_id ORDER BY l.scheduled_for DESC LIMIT 100"
        ),
        {"user_id": user.id},
    ).mappings().all()
    return [DoseLogResponse(**row) for row in rows]


@router.post("/medications/{medication_id}/dose-logs", response_model=DoseLogResponse, status_code=status.HTTP_201_CREATED)
def record_dose(
    medication_id: UUID,
    payload: DoseLogCreate,
    user: CurrentUser,
    session: UserSession,
) -> DoseLogResponse:
    row = session.execute(
        text(
            "INSERT INTO individual.medication_dose_logs "
            "(user_id, medication_id, schedule_id, scheduled_for, status, responded_at, notes) "
            "SELECT :user_id, m.id, s.id, :scheduled_for, :status, statement_timestamp(), :notes "
            "FROM individual.medications AS m "
            "LEFT JOIN individual.medication_schedules AS s "
            "ON s.id = :schedule_id AND s.medication_id = m.id AND s.user_id = m.user_id "
            "WHERE m.id = :medication_id AND m.user_id = :user_id "
            "AND (:schedule_id IS NULL OR s.id IS NOT NULL) "
            "RETURNING id, medication_id, schedule_id, "
            "(SELECT name FROM individual.medications WHERE id = medication_id) AS medication_name, "
            "scheduled_for, status, responded_at, notes"
        ),
        {
            "user_id": user.id,
            "medication_id": medication_id,
            "schedule_id": payload.schedule_id,
            "scheduled_for": payload.scheduled_for,
            "status": payload.status,
            "notes": payload.notes,
        },
    ).mappings().first()
    if row is None:
        raise HTTPException(status_code=404, detail="Medication or schedule not found.")
    session.commit()
    return DoseLogResponse(**row)
