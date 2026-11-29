
from sqlalchemy import create_engine
from sqlalchemy.orm import (
    DeclarativeBase,
    sessionmaker,
)

from app.config import settings


# ==========================================
# Database Engine and Connection Pool
# ==========================================

engine = create_engine(
    settings.database_url,

    pool_pre_ping=True,
    pool_size=3,
    max_overflow=2,
    pool_timeout=30,
    pool_recycle=300,
)


# ==========================================
# Database Session Factory
# ==========================================

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


# ==========================================
# SQLAlchemy Declarative Base
# ==========================================

class Base(DeclarativeBase):
    pass


# ==========================================
# Database Dependency
# ==========================================

def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()
