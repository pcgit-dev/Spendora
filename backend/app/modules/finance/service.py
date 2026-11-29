
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models import (
    User,
    Currency,
    Invoice,
    Payment,
)

from app.modules.finance import repository

from app.modules.spend import (
    repository as spend_repository
)

from app.modules.finance.schemas import (
    InvoiceCreate,
    InvoiceResponse,
    PaymentCreate,
    PaymentResponse,
    FinanceSummaryResponse,
)

from app.modules.audit.service import record_event


ZERO = Decimal("0.00")


def normalize(value: str) -> str:

    return value.strip().casefold()


def get_approved_context(
    db: Session,
    request_id: str,
    lock: bool = False,
):

    if lock:

        request = spend_repository.get_request_for_update(
            db, request_id
        )

    else:

        request = spend_repository.get_request(
            db, request_id
        )

    if request is None:

        raise HTTPException(
            status_code=404,
            detail="Spend request not found"
        )

    if request.status != "APPROVED":

        raise HTTPException(
            status_code=409,
            detail="Spend request is not approved"
        )

    version = spend_repository.get_request_version(
        db,
        request.id,
        request.current_version
    )

    if version is None:

        raise HTTPException(
            status_code=500,
            detail="Request version not found"
        )

    return request, version


def calculate_payment_status(
    amount: Decimal,
    paid: Decimal,
) -> str:

    if paid == ZERO:

        return "UNPAID"

    if paid >= amount:

        return "PAID"

    return "PARTIALLY_PAID"


def build_invoice_response(
    db: Session,
    invoice: Invoice,
):

    paid = repository.get_total_paid(
        db, invoice.id
    )

    matched = invoice.status == "MATCHED"

    outstanding = (
        invoice.amount - paid
        if matched
        else ZERO
    )

    status = (
        calculate_payment_status(invoice.amount, paid)
        if matched
        else "BLOCKED"
    )

    return InvoiceResponse(

        id=invoice.id,

        request_id=invoice.request_id,
        request_version=invoice.request_version,

        invoice_number=invoice.invoice_number,
        supplier=invoice.supplier,
        invoice_date=invoice.invoice_date,

        amount=invoice.amount,
        currency_code=invoice.currency_code,

        file_name=invoice.file_name,

        status=invoice.status,
        exception_reason=invoice.exception_reason,

        paid_amount=paid,
        outstanding_amount=outstanding,
        payment_status=status,

        created_by=invoice.created_by,
        created_at=invoice.created_at,
    )


def flush_finance_record(
    db: Session,
    constraint_name: str,
    duplicate_message: str,
):

    try:

        db.flush()

    except IntegrityError as exc:

        actual_constraint = getattr(
            getattr(exc.orig, "diag", None),
            "constraint_name",
            None
        )

        db.rollback()

        if actual_constraint == constraint_name:

            raise HTTPException(
                status_code=409,
                detail=duplicate_message
            ) from exc

        raise


# ---------------------------------------
# Register supplier invoice
# ---------------------------------------

def register_invoice(
    db: Session,
    user: User,
    request_id: str,
    payload: InvoiceCreate,
):

    # Lock the parent spend request.
    # Prevent concurrent invoices from exceeding
    # the approved commitment.

    request, version = get_approved_context(
        db,
        request_id,
        lock=True
    )

    if payload.request_version != request.current_version:

        raise HTTPException(
            status_code=409,
            detail="Request version has changed"
        )

    currency = db.get(
        Currency,
        payload.currency_code
    )

    if currency is None:

        raise HTTPException(
            status_code=422,
            detail="Unsupported invoice currency"
        )

    supplier_key = normalize(
        payload.supplier
    )

    invoice_number_key = normalize(
        payload.invoice_number
    )

    duplicate = repository.find_duplicate_invoice(
        db,
        supplier_key,
        invoice_number_key
    )

    if duplicate is not None:

        raise HTTPException(
            status_code=409,
            detail="Supplier invoice already exists"
        )

    total_invoiced = repository.get_total_matched_amount(
        db,
        request.id,
        request.current_version
    )

    remaining_commitment = (
        version.amount - total_invoiced
    )

    # -----------------------------------
    # Invoice matching rules
    # -----------------------------------

    exceptions = []

    if payload.currency_code != version.currency_code:

        exceptions.append(
            "Invoice currency does not match "
            "approved request currency"
        )

    if version.supplier.strip():

        if supplier_key != normalize(version.supplier):

            exceptions.append(
                "Invoice supplier does not match "
                "approved supplier"
            )

    if payload.currency_code == version.currency_code:

        if payload.amount > remaining_commitment:

            exceptions.append(
                "Invoice exceeds remaining "
                "approved commitment"
            )

    status = (
        "EXCEPTION"
        if exceptions
        else "MATCHED"
    )

    invoice = Invoice(

        request_id=request.id,
        request_version=request.current_version,

        invoice_number=payload.invoice_number,
        invoice_number_key=invoice_number_key,

        supplier=payload.supplier,
        supplier_key=supplier_key,

        invoice_date=payload.invoice_date,

        amount=payload.amount,
        currency_code=payload.currency_code,

        file_name=payload.file_name,

        status=status,

        exception_reason=(
            "; ".join(exceptions)
            if exceptions
            else None
        ),

        created_by=user.id,
    )

    db.add(invoice)

    flush_finance_record(
        db,
        "uq_supplier_invoice",
        "Supplier invoice already exists"
    )

    record_event(
        db=db,
        request_id=request.id,
        request_version=request.current_version,
        actor_id=user.id,
        action="INVOICE_REGISTERED",
        details={
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "supplier": invoice.supplier,
            "amount": str(invoice.amount),
            "currency": invoice.currency_code,
            "matching_status": invoice.status,
            "exception_reason": invoice.exception_reason,
        },
    )

    db.flush()

    response = build_invoice_response(
        db, invoice
    )

    db.commit()

    return response


# ---------------------------------------
# Retrieve invoices for approved request
# ---------------------------------------

def get_request_invoices(
    db: Session,
    request_id: str,
):

    request, version = get_approved_context(
        db, request_id
    )

    invoices = repository.get_invoices(
        db,
        request.id,
        version.version
    )

    return [
        build_invoice_response(db, invoice)
        for invoice in invoices
    ]

# ---------------------------------------
# Record invoice payment
# ---------------------------------------

def record_payment(
    db: Session,
    user: User,
    invoice_id: str,
    payload: PaymentCreate,
):

    invoice = repository.get_invoice(
        db, invoice_id
    )

    if invoice is None:

        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    # Use the same parent request lock
    # for all financial transactions.

    request, version = get_approved_context(
        db,
        invoice.request_id,
        lock=True
    )

    # Refresh after acquiring the lock.

    invoice = repository.get_invoice(
        db, invoice_id
    )

    if invoice is None:

        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    if invoice.request_version != request.current_version:

        raise HTTPException(
            status_code=409,
            detail="Invoice belongs to an old request version"
        )

    if invoice.status != "MATCHED":

        raise HTTPException(
            status_code=409,
            detail="Payment blocked for unmatched invoice"
        )

    reference_key = normalize(
        payload.payment_reference
    )

    duplicate = repository.find_duplicate_payment(
        db,
        invoice.id,
        reference_key
    )

    if duplicate is not None:

        raise HTTPException(
            status_code=409,
            detail="Payment reference already exists"
        )

    paid = repository.get_total_paid(
        db, invoice.id
    )

    outstanding = invoice.amount - paid

    if payload.amount > outstanding:

        raise HTTPException(
            status_code=409,
            detail="Payment exceeds outstanding invoice balance"
        )

    payment = Payment(

        invoice_id=invoice.id,

        amount=payload.amount,

        currency_code=invoice.currency_code,

        payment_date=payload.payment_date,

        payment_reference=payload.payment_reference,

        payment_reference_key=reference_key,

        recorded_by=user.id,
    )

    db.add(payment)

    flush_finance_record(
        db,
        "uq_invoice_payment_reference",
        "Payment reference already exists"
    )

    new_paid = paid + payment.amount

    payment_status = calculate_payment_status(
        invoice.amount,
        new_paid
    )

    record_event(
        db=db,
        request_id=request.id,
        request_version=version.version,
        actor_id=user.id,
        action="PAYMENT_RECORDED",
        details={
            "invoice_id": invoice.id,
            "payment_id": payment.id,
            "payment_reference": payment.payment_reference,
            "amount": str(payment.amount),
            "currency": payment.currency_code,
            "total_paid": str(new_paid),
            "outstanding_amount": str(
                invoice.amount - new_paid
            ),
            "payment_status": payment_status,
        },
    )

    db.flush()

    response = PaymentResponse.model_validate(
        payment
    )

    db.commit()

    return response


# ---------------------------------------
# Retrieve invoice payment history
# ---------------------------------------

def get_invoice_payments(
    db: Session,
    invoice_id: str,
):

    invoice = repository.get_invoice(
        db, invoice_id
    )

    if invoice is None:

        raise HTTPException(
            status_code=404,
            detail="Invoice not found"
        )

    request, version = get_approved_context(
        db,
        invoice.request_id
    )

    if invoice.request_version != version.version:

        raise HTTPException(
            status_code=409,
            detail="Invoice belongs to an old request version"
        )

    return repository.get_payments(
        db, invoice.id
    )


# ---------------------------------------
# Finance summary
# ---------------------------------------

def get_finance_summary(
    db: Session,
    request_id: str,
):

    request, version = get_approved_context(
        db,
        request_id,
        lock=True
    )

    invoices = repository.get_invoices(
        db,
        request.id,
        version.version
    )

    matched = [
        invoice
        for invoice in invoices
        if invoice.status == "MATCHED"
    ]

    invoiced_amount = sum(
        (invoice.amount for invoice in matched),
        ZERO
    )

    paid_amount = sum(
        (
            repository.get_total_paid(db, invoice.id)
            for invoice in matched
        ),
        ZERO
    )

    outstanding_amount = (
        invoiced_amount - paid_amount
    )

    remaining_commitment = (
        version.amount - invoiced_amount
    )

    return FinanceSummaryResponse(

        request_id=request.id,
        request_version=version.version,

        currency_code=version.currency_code,

        approved_amount=version.amount,
        invoiced_amount=invoiced_amount,
        paid_amount=paid_amount,
        outstanding_amount=outstanding_amount,
        remaining_commitment=remaining_commitment,

        invoice_count=len(invoices),

        matched_invoice_count=len(matched),

        exception_count=(
            len(invoices) - len(matched)
        ),

        payment_status=calculate_payment_status(
            version.amount,
            paid_amount
        ),
    )
