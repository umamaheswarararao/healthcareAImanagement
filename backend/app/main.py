from fastapi import FastAPI

from app.api.routes.health import health_check
from app.api.router import api_router
from app.core.config import get_settings

settings = get_settings()
app = FastAPI(title=settings.app_name, version=settings.app_version)
app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/health", tags=["health"], include_in_schema=False)
def legacy_health_check() -> dict[str, str]:
    """Keep the original health URL working for existing local setup notes."""
    return health_check()
