
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    User,
    SpendRequest,
    RequestVersion,
    ApprovalTask,
)

from app.modules.spend import repository

from app.modules.spend.schemas import (
    SpendRequestCreate,
    SpendRequestResponse,
    ApprovalTaskResponse,
    ApprovalPreviewResponse,
    ApprovalPreviewItem,
)

from app.modules.approvals.engine import (
    calculate_approval_plan,
    ApprovalRuleError,
)

from app.modules.audit.service import record_event


# ---------------------------------------
# Calculate approval plan
# ---------------------------------------

def get_approval_plan(
    db: Session,
    user: User,
    payload: SpendRequestCreate,
):

    try:

        return calculate_approval_plan(
            db=db,
            requester_id=user.id,
            request=payload,
        )

    except ApprovalRuleError as exc:

        raise HTTPException(
            status_code=422,
            detail=str(exc)
        ) from exc


# ---------------------------------------
# Preview required approvals
# ---------------------------------------

def preview_request(
    db: Session,
    user: User,
    payload: SpendRequestCreate,
):

    plan = get_approval_plan(db, user, payload)

    return ApprovalPreviewResponse(
        amount_usd=plan.amount_usd,
        usd_rate=plan.usd_rate,
        threshold_usd=Decimal(
            plan.policy_snapshot["threshold_usd"]
        ),
        approvers=[
            ApprovalPreviewItem(
                approver_id=approver.user_id,
                approver_name=approver.name,
                approval_role=approver.approval_role,
                sequence=approver.sequence,
            )
            for approver in plan.approvers
        ],
    )


# ---------------------------------------
# Convert database entities to API response
# ---------------------------------------

def build_request_response(
    db: Session,
    request: SpendRequest,
    version_number: int | None = None,
):

    version_number = (
        version_number
        if version_number is not None
        else request.current_version
    )

    version = repository.get_request_version(
        db, request.id, version_number
    )

    requester = repository.get_requester(
        db, request.requester_id
    )

    tasks = repository.get_approval_tasks(
        db, request.id, version_number
    )

    if version is None or requester is None:
        raise HTTPException(
            status_code=500,
            detail="Inconsistent request data"
        )

    return SpendRequestResponse(

        id=request.id,
        version=version.version,

        requester_id=request.requester_id,
        requester_name=requester.name,
        department=request.department,

        title=version.title,
        amount=version.amount,
        currency_code=version.currency_code,

        amount_usd=version.amount_usd,
        usd_rate=version.usd_rate,

        category_id=version.category_id,
        category_name=version.category_name,

        supplier=version.supplier,

        project_id=version.project_id,
        project_name=version.project_name,

        trip_id=version.trip_id,
        trip_name=version.trip_name,

        justification=version.justification,
        quote_name=version.quote_name,
        no_quote_reason=version.no_quote_reason,

        status=request.status,

        created_at=request.created_at,
        updated_at=request.updated_at,

        approval_tasks=[
            ApprovalTaskResponse.model_validate(task)
            for task in tasks
        ],
    )


# ---------------------------------------
# Submit a new spend request
# ---------------------------------------

def submit_request(
    db: Session,
    user: User,
    payload: SpendRequestCreate,
):

    # Recalculate the approval chain.
    # Never trust the previous frontend preview.

    plan = get_approval_plan(
        db, user, payload
    )

    request = SpendRequest(

        requester_id=user.id,

        department=plan.requester_department,

        status="PENDING_APPROVAL",

        current_version=1,
    )

    db.add(request)

    # Generate the request ID.
    db.flush()

    version = RequestVersion(

        request_id=request.id,
        version=1,

        title=payload.title,

        amount=payload.amount,
        currency_code=payload.currency_code,

        usd_rate=plan.usd_rate,
        amount_usd=plan.amount_usd,

        category_id=payload.category_id,
        category_name=plan.category_name,

        supplier=payload.supplier,

        project_id=payload.project_id,
        project_name=plan.project_name,

        trip_id=payload.trip_id,
        trip_name=plan.trip_name,

        justification=payload.justification,
        quote_name=payload.quote_name,
        no_quote_reason=payload.no_quote_reason,

        policy_id=plan.policy_id,
        policy_snapshot=plan.policy_snapshot,

        created_by=user.id,
    )

    db.add(version)

    db.flush()

    for approver in plan.approvers:

        task = ApprovalTask(

            request_id=request.id,
            request_version=1,

            approver_id=approver.user_id,
            approver_name=approver.name,
            approval_role=approver.approval_role,

            sequence=approver.sequence,

            status=(
                "PENDING"
                if approver.sequence == 1
                else "WAITING"
            ),
        )

        db.add(task)

    record_event(
        db=db,
        request_id=request.id,
        request_version=1,
        actor_id=user.id,
        action="REQUEST_SUBMITTED",
        details={
            "title": payload.title,
            "amount": str(payload.amount),
            "currency": payload.currency_code,
            "amount_usd": str(plan.amount_usd),
            "policy": plan.policy_snapshot,
            "approver_ids": [
                item.user_id
                for item in plan.approvers
            ],
        },
    )

    db.flush()

    response = build_request_response(
        db, request
    )

    # Commit request, version, tasks and audit
    # as a single database transaction.

    db.commit()

    return response


# ---------------------------------------
# Request-level authorization
# ---------------------------------------

def get_visible_request(
    db: Session,
    user: User,
    request_id: str,
):

    request = repository.get_request(
        db, request_id
    )

    if request is None:

        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    is_owner = (
        request.requester_id == user.id
    )

    is_finance = (
        user.role == "FINANCE"
        and request.status == "APPROVED"
    )

    is_approver = (
        user.role in ("MANAGER", "APPROVER")
        and repository.is_assigned_approver(
            db,
            request.id,
            request.current_version,
            user.id,
        )
    )

    if not (
        is_owner or is_finance or is_approver
    ):

        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    return request


def get_request_details(
    db: Session,
    user: User,
    request_id: str,
):

    request = get_visible_request(
        db, user, request_id
    )

    return build_request_response(
        db, request
    )


def get_my_requests(
    db: Session,
    user: User,
    offset: int = 0,
    limit: int = 100,
):

    requests = repository.get_employee_requests(
        db, user.id, offset, limit
    )

    return [
        build_request_response(db, request)
        for request in requests
    ]
