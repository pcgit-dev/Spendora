
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.database import get_db
from app.auth import get_current_user

from app.auth_routes import router as auth_router
from app.modules.master_data.routes import router as master_data_router
from app.modules.spend.routes import router as spend_router
from app.modules.approvals.routes import router as approvals_router
from app.modules.finance.routes import router as finance_router


# ==========================================
# FastAPI Application Configuration
# ==========================================

app = FastAPI(
    title=settings.app_name,
    description="Spendora - Corporate Spend Management Platform",
    version="0.1.0",

    docs_url=(
        "/docs"
        if settings.enable_api_docs
        else None
    ),

    redoc_url=(
        "/redoc"
        if settings.enable_api_docs
        else None
    ),

    openapi_url=(
        "/openapi.json"
        if settings.enable_api_docs
        else None
    ),
)


# ==========================================
# CORS Middleware
# ==========================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=settings.cors_origins,

    allow_credentials=False,

    allow_methods=[
        "GET",
        "POST",
        "OPTIONS",
    ],

    allow_headers=[
        "Authorization",
        "Content-Type",
    ],
)


# ==========================================
# Application Health Check
# ==========================================

@app.get("/health", tags=["Health"])
def health():

    return {
        "status": "UP",
        "service": "spendora-api",
    }


# ==========================================
# Database Readiness Check
# ==========================================

@app.get("/ready", tags=["Health"])
def readiness(db: Session = Depends(get_db)):

    try:

        db.execute(text("SELECT 1"))

        return {
            "status": "READY",
            "database": "CONNECTED",
        }

    except SQLAlchemyError:

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        )


# ==========================================
# Authentication Router
# ==========================================

app.include_router(
    auth_router,
    prefix=settings.api_prefix,
)


# ==========================================
# Master Data Router
# ==========================================

app.include_router(
    master_data_router,
    prefix=settings.api_prefix,
    dependencies=[
        Depends(get_current_user)
    ],
)


# ==========================================
# Spend Request Router
# ==========================================

app.include_router(
    spend_router,
    prefix=settings.api_prefix,
)


# ==========================================
# Approvals Router
# ==========================================

app.include_router(
    approvals_router,
    prefix=settings.api_prefix,
)


# ==========================================
# Finance Router
# ==========================================

app.include_router(
    finance_router,
    prefix=settings.api_prefix,
)
