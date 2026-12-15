from datetime import date
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class DDInterReleaseResponse(BaseModel):
    source_version: str
    release_date: date
    retrieved_at: date
    license: str
    attribution: str
    download_page: str
    included_categories: list[str]
    is_complete: bool
    exported_row_count: int
    unique_interaction_count: int
    unique_drug_count: int


class DDInterDrugResponse(BaseModel):
    ddinter_id: str
    generic_name: str


class DDInterInteractionResponse(BaseModel):
    ddinter_id_a: str
    ddinter_id_b: str
    drug_a_name: str
    drug_b_name: str
    severity: Literal["Major", "Moderate", "Minor", "Unknown"]
    description: str | None
    mechanism_category: str | None
    mechanism_description: str | None
    management_recommendation: str | None
    source_references: list[Any]
    source_url: str | None


class DDInterCheckRequest(BaseModel):
    ddinter_ids: list[str] = Field(min_length=2, max_length=5)

    @field_validator("ddinter_ids")
    @classmethod
    def unique_drug_ids(cls, value: list[str]) -> list[str]:
        cleaned = [item.strip() for item in value]
        if any(not item for item in cleaned):
            raise ValueError("Choose valid DDInter drug entries.")
        if len(set(cleaned)) != len(cleaned):
            raise ValueError("Each DDInter drug can only be selected once.")
        return cleaned


class DDInterMedicationMatch(BaseModel):
    medication_id: UUID
    medication_name: str
    ddinter_id: str
    matched_name: str


class DDInterUnmatchedMedication(BaseModel):
    medication_id: UUID
    medication_name: str
    reason: Literal["no_exact_name_match", "ambiguous_name"]


class DDInterMedicationCheckResponse(BaseModel):
    release: DDInterReleaseResponse
    matched_medications: list[DDInterMedicationMatch]
    unmatched_medications: list[DDInterUnmatchedMedication]
    interactions: list[DDInterInteractionResponse]


class DDInterCheckResponse(BaseModel):
    release: DDInterReleaseResponse
    selected_drugs: list[DDInterDrugResponse]
    interactions: list[DDInterInteractionResponse]
