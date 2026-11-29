
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    Query,
)

from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.auth import require_roles

from app.modules.spend import repository

from app.modules.spend.service import (
    build_request_response,
)

from app.modules.spend.schemas import (
    SpendRequestResponse,
)


router = APIRouter(
    prefix="/finance",
    tags=["Finance"]
)


DBSession = Annotated[
    Session,
    Depends(get_db)
]


FinanceUser = Annotated[
    User,
    Depends(require_roles("FINANCE"))
]


@router.get(
    "/approved-requests",
    response_model=list[SpendRequestResponse],
)
def get_approved_requests(
    db: DBSession,
    user: FinanceUser,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
):

    requests = repository.get_approved_requests(
        db, offset, limit
    )

    return [
        build_request_response(db, request)
        for request in requests
    ]
