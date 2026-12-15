from uuid import UUID

from pydantic import BaseModel, ConfigDict


class AuthenticatedUser(BaseModel):
    """Small, verified identity object for API authorization decisions."""

    id: UUID
    email: str | None = None

    model_config = ConfigDict(frozen=True)


class CurrentUserResponse(BaseModel):
    id: UUID
    email: str | None = None
