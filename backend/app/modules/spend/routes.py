
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    Query,
)

from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.database import get_db

from app.modules.spend import service, repository

from app.modules.spend.schemas import (
    SpendRequestCreate,
    SpendRequestResponse,
    ApprovalPreviewResponse,
    AuditEventResponse,
)


router = APIRouter(
    prefix="/requests",
    tags=["Spend Requests"]
)


DBSession = Annotated[
    Session,
    Depends(get_db)
]


@router.post(
    "/preview",
    response_model=ApprovalPreviewResponse,
)
def preview_request(
    payload: SpendRequestCreate,
    db: DBSession,
    user: CurrentUser,
):

    return service.preview_request(
        db, user, payload
    )


@router.post(
    "",
    response_model=SpendRequestResponse,
    status_code=201,
)
def submit_request(
    payload: SpendRequestCreate,
    db: DBSession,
    user: CurrentUser,
):

    return service.submit_request(
        db, user, payload
    )


@router.get(
    "",
    response_model=list[SpendRequestResponse],
)
def get_my_requests(
    db: DBSession,
    user: CurrentUser,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
):

    return service.get_my_requests(
        db, user, offset, limit
    )


@router.get(
    "/{request_id}",
    response_model=SpendRequestResponse,
)
def get_request_details(
    request_id: str,
    db: DBSession,
    user: CurrentUser,
):

    return service.get_request_details(
        db, user, request_id
    )


@router.get(
    "/{request_id}/history",
    response_model=list[AuditEventResponse],
)
def get_request_history(
    request_id: str,
    db: DBSession,
    user: CurrentUser,
):

    service.get_visible_request(
        db, user, request_id
    )

    return repository.get_audit_history(
        db, request_id
    )
