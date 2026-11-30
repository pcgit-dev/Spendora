
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    User,
    SpendRequest,
    RequestVersion,
    ApprovalTask,
    AuditEvent,
)


def get_request(
    db: Session,
    request_id: str,
):

    return db.get(SpendRequest, request_id)


def get_request_for_update(
    db: Session,
    request_id: str,
):

    return db.get(
        SpendRequest,
        request_id,
        with_for_update=True,
        populate_existing=True,
    )


def get_request_version(
    db: Session,
    request_id: str,
    version: int,
):

    return db.get(
        RequestVersion,
        (request_id, version)
    )


def get_approval_tasks(
    db: Session,
    request_id: str,
    version: int,
):

    return db.scalars(
        select(ApprovalTask)
        .where(
            ApprovalTask.request_id == request_id,
            ApprovalTask.request_version == version,
        )
        .order_by(ApprovalTask.sequence)
    ).all()


def get_employee_requests(
    db: Session,
    employee_id: str,
    offset: int = 0,
    limit: int = 100,
):

    return db.scalars(
        select(SpendRequest)
        .where(
            SpendRequest.requester_id == employee_id
        )
        .order_by(
            SpendRequest.created_at.desc(),
            SpendRequest.id
        )
        .offset(offset)
        .limit(limit)
    ).all()


def get_approved_requests(
    db: Session,
    offset: int = 0,
    limit: int = 100,
):

    return db.scalars(
        select(SpendRequest)
        .where(
            SpendRequest.status == "APPROVED"
        )
        .order_by(
            SpendRequest.updated_at.desc(),
            SpendRequest.id
        )
        .offset(offset)
        .limit(limit)
    ).all()


def get_audit_history(
    db: Session,
    request_id: str,
):

    return db.scalars(
        select(AuditEvent)
        .where(
            AuditEvent.request_id == request_id
        )
        .order_by(
            AuditEvent.created_at,
            AuditEvent.id
        )
    ).all()


def get_requester(
    db: Session,
    requester_id: str,
):

    return db.get(User, requester_id)


def is_assigned_approver(
    db: Session,
    request_id: str,
    version: int,
    employee_id: str,
):

    task_id = db.scalar(
        select(ApprovalTask.id)
        .where(
            ApprovalTask.request_id == request_id,
            ApprovalTask.request_version == version,
            ApprovalTask.approver_id == employee_id,
        )
        .limit(1)
    )

    return task_id is not None
