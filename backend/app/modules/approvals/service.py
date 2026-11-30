
from datetime import datetime, timezone

from fastapi import HTTPException

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    User,
    SpendRequest,
    ApprovalTask,
)

from app.modules.spend import repository

from app.modules.spend.service import (
    build_request_response,
)

from app.modules.spend.schemas import (
    ApprovalTaskResponse,
)

from app.modules.approvals.schemas import (
    ApprovalDecisionRequest,
    ApprovalQueueItem,
)

from app.modules.audit.service import record_event


# ---------------------------------------
# Retrieve approval queue
# ---------------------------------------

def get_approval_queue(
    db: Session,
    user: User,
    completed: bool = False,
    offset: int = 0,
    limit: int = 100,
):

    statement = (
        select(ApprovalTask, SpendRequest)
        .join(
            SpendRequest,
            ApprovalTask.request_id == SpendRequest.id
        )
        .where(
            ApprovalTask.approver_id == user.id,
            ApprovalTask.request_version
            == SpendRequest.current_version,
        )
    )

    if completed:

        statement = statement.where(
            ApprovalTask.status.in_(
                ["APPROVED", "REJECTED"]
            )
        )

        statement = statement.order_by(
            ApprovalTask.decided_at.desc(),
            ApprovalTask.id
        )

    else:

        statement = statement.where(
            ApprovalTask.status == "PENDING",
            SpendRequest.status == "PENDING_APPROVAL",
        )

        statement = statement.order_by(
            ApprovalTask.created_at,
            ApprovalTask.id
        )

    rows = db.execute(
        statement.offset(offset).limit(limit)
    ).all()

    return [
        ApprovalQueueItem(
            task=ApprovalTaskResponse.model_validate(
                task
            ),
            request=build_request_response(
                db, request
            ),
        )
        for task, request in rows
    ]


# ---------------------------------------
# Process approval or rejection
# ---------------------------------------

def process_decision(
    db: Session,
    user: User,
    task_id: str,
    payload: ApprovalDecisionRequest,
):

    # Locate the task assigned to the current user.

    request_id = db.scalar(
        select(ApprovalTask.request_id)
        .where(
            ApprovalTask.id == task_id,
            ApprovalTask.approver_id == user.id,
        )
    )

    if request_id is None:

        raise HTTPException(
            status_code=404,
            detail="Approval task not found"
        )

    # Lock the parent request first.
    # Every state-changing operation must
    # follow the same locking convention.

    request = repository.get_request_for_update(
        db, request_id
    )

    if request is None:

        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    if request.requester_id == user.id:

        raise HTTPException(
            status_code=403,
            detail="Self-approval is not permitted"
        )

    if request.status != "PENDING_APPROVAL":

        raise HTTPException(
            status_code=409,
            detail="Request is no longer pending approval"
        )

    if request.current_version != payload.request_version:

        raise HTTPException(
            status_code=409,
            detail="Request version has changed. Refresh the page."
        )

    task = db.get(
        ApprovalTask,
        task_id,
        populate_existing=True
    )

    if (
        task is None
        or task.approver_id != user.id
        or task.request_version != request.current_version
    ):

        raise HTTPException(
            status_code=409,
            detail="Approval task is no longer valid"
        )

    if task.status != "PENDING":

        raise HTTPException(
            status_code=409,
            detail="Approval task is not pending"
        )

    tasks = repository.get_approval_tasks(
        db,
        request.id,
        request.current_version
    )

    # Verify that all previous approvers
    # have successfully approved.

    if any(
        item.sequence < task.sequence
        and item.status != "APPROVED"
        for item in tasks
    ):

        raise HTTPException(
            status_code=409,
            detail="Previous approvals are incomplete"
        )

    now = datetime.now(timezone.utc)

    task.status = payload.decision
    task.reason = payload.reason or None
    task.decided_at = now

    request.updated_at = now

    next_approver_id = None

    # -----------------------------------
    # Rejection
    # -----------------------------------

    if payload.decision == "REJECTED":

        request.status = "REJECTED"

        for item in tasks:

            if item.status in ("WAITING", "PENDING"):

                item.status = "CANCELLED"

        action = "APPROVAL_REJECTED"

    # -----------------------------------
    # Approval
    # -----------------------------------

    else:

        remaining = [
            item
            for item in tasks
            if item.status == "WAITING"
        ]

        if remaining:

            next_task = min(
                remaining,
                key=lambda item: item.sequence
            )

            next_task.status = "PENDING"

            next_approver_id = (
                next_task.approver_id
            )

        elif all(
            item.status == "APPROVED"
            for item in tasks
        ):

            request.status = "APPROVED"

        else:

            raise HTTPException(
                status_code=409,
                detail="Inconsistent approval chain"
            )

        action = "APPROVAL_GRANTED"

    # -----------------------------------
    # Audit event
    # -----------------------------------

    record_event(
        db=db,
        request_id=request.id,
        request_version=request.current_version,
        actor_id=user.id,
        action=action,
        details={
            "approval_task_id": task.id,
            "approver_name": user.name,
            "approval_role": task.approval_role,
            "sequence": task.sequence,
            "decision": payload.decision,
            "reason": payload.reason,
            "resulting_request_status": request.status,
            "next_approver_id": next_approver_id,
        },
    )

    db.flush()

    response = build_request_response(
        db, request
    )

    db.commit()

    return response
