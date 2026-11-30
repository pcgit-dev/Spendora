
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

from app.modules.finance import service

from app.modules.finance.schemas import (
    InvoiceCreate,
    InvoiceResponse,
    PaymentCreate,
    PaymentResponse,
    FinanceSummaryResponse,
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


# ---------------------------------------
# Approved spend requests
# ---------------------------------------

@router.get(
    "/approved-requests",
    response_model=list[SpendRequestResponse]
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


# ---------------------------------------
# Finance summary
# ---------------------------------------

@router.get(
    "/requests/{request_id}/summary",
    response_model=FinanceSummaryResponse
)
def get_finance_summary(
    request_id: str,
    db: DBSession,
    user: FinanceUser,
):

    return service.get_finance_summary(
        db, request_id
    )


# ---------------------------------------
# Register supplier invoice
# ---------------------------------------

@router.post(
    "/requests/{request_id}/invoices",
    response_model=InvoiceResponse,
    status_code=201
)
def register_invoice(
    request_id: str,
    payload: InvoiceCreate,
    db: DBSession,
    user: FinanceUser,
):

    return service.register_invoice(
        db,
        user,
        request_id,
        payload
    )


# ---------------------------------------
# Retrieve request invoices
# ---------------------------------------

@router.get(
    "/requests/{request_id}/invoices",
    response_model=list[InvoiceResponse]
)
def get_request_invoices(
    request_id: str,
    db: DBSession,
    user: FinanceUser,
):

    return service.get_request_invoices(
        db, request_id
    )


# ---------------------------------------
# Record invoice payment
# ---------------------------------------

@router.post(
    "/invoices/{invoice_id}/payments",
    response_model=PaymentResponse,
    status_code=201
)
def record_payment(
    invoice_id: str,
    payload: PaymentCreate,
    db: DBSession,
    user: FinanceUser,
):

    return service.record_payment(
        db,
        user,
        invoice_id,
        payload
    )


# ---------------------------------------
# Retrieve invoice payments
# ---------------------------------------

@router.get(
    "/invoices/{invoice_id}/payments",
    response_model=list[PaymentResponse]
)
def get_invoice_payments(
    invoice_id: str,
    db: DBSession,
    user: FinanceUser,
):

    return service.get_invoice_payments(
        db, invoice_id
    )
