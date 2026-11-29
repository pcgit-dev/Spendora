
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

from app.modules.approvals import service

from app.modules.approvals.schemas import (
    ApprovalDecisionRequest,
    ApprovalQueueItem,
)

from app.modules.spend.schemas import (
    SpendRequestResponse,
)


router = APIRouter(
    prefix="/approvals",
    tags=["Approvals"]
)


DBSession = Annotated[
    Session,
    Depends(get_db)
]


ApproverUser = Annotated[
    User,
    Depends(require_roles("MANAGER", "APPROVER"))
]


# ---------------------------------------
# Get Pending Approvals
# ---------------------------------------

@router.get(
    "/pending",
    response_model=list[ApprovalQueueItem],
)
def get_pending_approvals(
    db: DBSession,
    user: ApproverUser,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
):

    return service.get_approval_queue(
        db,
        user,
        completed=False,
        offset=offset,
        limit=limit,
    )


# ---------------------------------------
# Get Completed Approvals
# ---------------------------------------

@router.get(
    "/completed",
    response_model=list[ApprovalQueueItem],
)
def get_completed_approvals(
    db: DBSession,
    user: ApproverUser,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
):

    return service.get_approval_queue(
        db,
        user,
        completed=True,
        offset=offset,
        limit=limit,
    )


# ---------------------------------------
# Approve or Reject Request
# ---------------------------------------

@router.post(
    "/{task_id}/decision",
    response_model=SpendRequestResponse,
)
def process_approval(
    task_id: str,
    payload: ApprovalDecisionRequest,
    db: DBSession,
    user: ApproverUser,
):

    return service.process_decision(
        db,
        user,
        task_id,
        payload,
    )
