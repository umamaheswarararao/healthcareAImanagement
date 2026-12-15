from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.security import CurrentUser
from app.db.session import get_user_db_session
from app.schemas.profile import (
    HealthConditionCreate,
    HealthConditionResponse,
    ProfileResponse,
    ProfileUpdate,
)

router = APIRouter(tags=["profile and health information"])
UserSession = Annotated[Session, Depends(get_user_db_session)]


@router.get("/profile/me", response_model=ProfileResponse)
def read_profile(user: CurrentUser, session: UserSession) -> ProfileResponse:
    row = session.execute(
        text(
            "SELECT id, display_name, date_of_birth, timezone, preferences, "
            "created_at, updated_at FROM individual.profiles WHERE id = :user_id"
        ),
        {"user_id": user.id},
    ).mappings().first()
    if row is None:
        return ProfileResponse(
            id=user.id,
            display_name=None,
            date_of_birth=None,
            timezone="UTC",
            preferences={},
            created_at=None,
            updated_at=None,
            profile_exists=False,
        )
    return ProfileResponse(**row, profile_exists=True)


@router.put("/profile/me", response_model=ProfileResponse)
def save_profile(
    payload: ProfileUpdate,
    user: CurrentUser,
    session: UserSession,
) -> ProfileResponse:
    row = session.execute(
        text(
            "INSERT INTO individual.profiles (id, display_name, date_of_birth, timezone) "
            "VALUES (:user_id, :display_name, :date_of_birth, :timezone) "
            "ON CONFLICT (id) DO UPDATE SET "
            "display_name = EXCLUDED.display_name, "
            "date_of_birth = EXCLUDED.date_of_birth, "
            "timezone = EXCLUDED.timezone, "
            "updated_at = statement_timestamp() "
            "RETURNING id, display_name, date_of_birth, timezone, preferences, "
            "created_at, updated_at"
        ),
        {
            "user_id": user.id,
            "display_name": payload.display_name,
            "date_of_birth": payload.date_of_birth,
            "timezone": payload.timezone,
        },
    ).mappings().one()
    session.commit()
    return ProfileResponse(**row, profile_exists=True)


@router.get("/health-conditions", response_model=list[HealthConditionResponse])
def list_health_conditions(session: UserSession) -> list[HealthConditionResponse]:
    rows = session.execute(
        text(
            "SELECT id, name, status, diagnosed_on, notes, created_at, updated_at "
            "FROM individual.health_conditions ORDER BY created_at DESC"
        )
    ).mappings().all()
    return [HealthConditionResponse(**row) for row in rows]


@router.post(
    "/health-conditions",
    response_model=HealthConditionResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_health_condition(
    payload: HealthConditionCreate,
    user: CurrentUser,
    session: UserSession,
) -> HealthConditionResponse:
    row = session.execute(
        text(
            "INSERT INTO individual.health_conditions "
            "(user_id, name, status, diagnosed_on, notes, source) "
            "VALUES (:user_id, :name, :status, :diagnosed_on, :notes, 'user_entered') "
            "RETURNING id, name, status, diagnosed_on, notes, created_at, updated_at"
        ),
        {
            "user_id": user.id,
            "name": payload.name,
            "status": payload.status,
            "diagnosed_on": payload.diagnosed_on,
            "notes": payload.notes,
        },
    ).mappings().one()
    session.commit()
    return HealthConditionResponse(**row)


@router.delete("/health-conditions/{condition_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_health_condition(
    condition_id: UUID,
    user: CurrentUser,
    session: UserSession,
) -> Response:
    deleted_id = session.execute(
        text(
            "DELETE FROM individual.health_conditions "
            "WHERE id = :condition_id AND user_id = :user_id RETURNING id"
        ),
        {"condition_id": condition_id, "user_id": user.id},
    ).scalar_one_or_none()
    if deleted_id is None:
        raise HTTPException(status_code=404, detail="Health condition not found.")
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
