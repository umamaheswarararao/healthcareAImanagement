from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=120)
    date_of_birth: date | None = None
    timezone: str = Field(default="UTC", min_length=1, max_length=64)

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value

    @field_validator("display_name")
    @classmethod
    def clean_display_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("timezone")
    @classmethod
    def clean_timezone(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Timezone is required.")
        return cleaned


class ProfileResponse(BaseModel):
    id: UUID
    display_name: str | None
    date_of_birth: date | None
    timezone: str
    preferences: dict[str, Any]
    created_at: datetime | None
    updated_at: datetime | None
    profile_exists: bool


class HealthConditionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    status: Literal["active", "resolved", "historical"] = "active"
    diagnosed_on: date | None = None
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Condition name is required.")
        return cleaned

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class HealthConditionResponse(BaseModel):
    id: UUID
    name: str
    status: Literal["active", "resolved", "historical"]
    diagnosed_on: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
