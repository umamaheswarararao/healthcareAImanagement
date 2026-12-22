from collections.abc import Generator
from functools import lru_cache
import json

from sqlalchemy import create_engine
from sqlalchemy import event, text
from sqlalchemy.engine import Connection, Engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.session import SessionTransaction
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import CurrentUser


@lru_cache
def get_engine() -> Engine:
    """Build the engine on demand; SQLAlchemy connects only when used."""
    database_url = get_settings().database_url
    if not database_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database access is not configured on this server.",
        )
    url = make_url(database_url)
    if url.drivername in {"postgres", "postgresql", "postgresql+psycopg2"}:
        url = url.set(drivername="postgresql+psycopg")
    return create_engine(url, pool_pre_ping=True)


def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(
        bind=get_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


def get_db_session() -> Generator[Session, None, None]:
    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()


def get_user_db_session(user: CurrentUser) -> Generator[Session, None, None]:
    """Provide a transaction-local authenticated role and verified RLS claims.

    Use this dependency for routes that access rows in the individual schema.
    The database connection must be allowed to SET ROLE authenticated.
    """
    session = get_session_factory()()
    session.info["rls_user_id"] = str(user.id)

    def apply_verified_identity(
        active_session: Session,
        _transaction: SessionTransaction,
        connection: Connection,
    ) -> None:
        user_id = active_session.info["rls_user_id"]
        connection.exec_driver_sql("SET LOCAL ROLE authenticated")
        connection.execute(
            text(
                "SELECT set_config('request.jwt.claims', :claims, true), "
                "set_config('request.jwt.claim.sub', :user_id, true), "
                "set_config('request.jwt.claim.role', 'authenticated', true)"
            ),
            {
                "claims": json.dumps({"sub": user_id, "role": "authenticated"}),
                "user_id": user_id,
            },
        )

    event.listen(session, "after_begin", apply_verified_identity)
    try:
        yield session
    finally:
        session.close()
