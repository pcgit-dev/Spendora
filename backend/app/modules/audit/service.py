
from sqlalchemy.orm import Session

from app.models import AuditEvent


def record_event(
    db: Session,
    request_id: str,
    request_version: int,
    actor_id: str,
    action: str,
    details: dict | None = None,
):

    event = AuditEvent(
        request_id=request_id,
        request_version=request_version,
        actor_id=actor_id,
        action=action,
        event_details=details or {},
    )

    db.add(event)

    return event
