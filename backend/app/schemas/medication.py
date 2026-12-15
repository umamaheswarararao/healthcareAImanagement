from datetime import date, datetime, time
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator


class MedicationCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    strength: str | None = Field(default=None, max_length=100)
    dosage_amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=3)
    dosage_unit: str | None = Field(default=None, max_length=40)
    route: str | None = Field(default=None, max_length=80)
    instructions: str | None = Field(default=None, max_length=2000)
    prescriber: str | None = Field(default=None, max_length=160)
    start_date: date | None = None
    end_date: date | None = None
    schedule_details: str | None = Field(default=None, max_length=500)
    local_times: list[time] = Field(default_factory=list, max_length=8)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Medication name is required.")
        return cleaned

    @model_validator(mode="after")
    def validate_dates(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date must be on or after the start date.")
        return self


class MedicationResponse(BaseModel):
    id: UUID
    name: str
    strength: str | None
    dosage_amount: Decimal | None
    dosage_unit: str | None
    route: str | None
    instructions: str | None
    prescriber: str | None
    start_date: date | None
    end_date: date | None
    is_active: bool
    created_at: datetime
    schedule_id: UUID | None = None
    schedule_details: str | None = None
    local_times: list[time] = Field(default_factory=list)


class MedicationStatusUpdate(BaseModel):
    is_active: bool


class DoseLogCreate(BaseModel):
    scheduled_for: datetime
    status: Literal["taken", "missed", "skipped"]
    schedule_id: UUID | None = None
    notes: str | None = Field(default=None, max_length=1000)


class DoseLogResponse(BaseModel):
    id: UUID
    medication_id: UUID
    schedule_id: UUID | None
    medication_name: str
    scheduled_for: datetime
    status: Literal["taken", "missed", "skipped"]
    responded_at: datetime | None
    notes: str | None
