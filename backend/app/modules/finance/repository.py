
from decimal import Decimal

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models import Invoice, Payment


def get_invoice(
    db: Session,
    invoice_id: str,
):

    return db.get(
        Invoice,
        invoice_id,
        populate_existing=True
    )


def get_invoices(
    db: Session,
    request_id: str,
    request_version: int,
):

    return db.scalars(
        select(Invoice)
        .where(
            Invoice.request_id == request_id,
            Invoice.request_version == request_version,
        )
        .order_by(
            Invoice.created_at,
            Invoice.id
        )
    ).all()


def find_duplicate_invoice(
    db: Session,
    supplier_key: str,
    invoice_number_key: str,
):

    return db.scalar(
        select(Invoice)
        .where(
            Invoice.supplier_key == supplier_key,
            Invoice.invoice_number_key == invoice_number_key,
        )
    )


def get_total_matched_amount(
    db: Session,
    request_id: str,
    request_version: int,
) -> Decimal:

    total = db.scalar(
        select(func.sum(Invoice.amount))
        .where(
            Invoice.request_id == request_id,
            Invoice.request_version == request_version,
            Invoice.status == "MATCHED",
        )
    )

    return total or Decimal("0.00")


def get_payments(
    db: Session,
    invoice_id: str,
):

    return db.scalars(
        select(Payment)
        .where(Payment.invoice_id == invoice_id)
        .order_by(
            Payment.recorded_at,
            Payment.id
        )
    ).all()


def get_total_paid(
    db: Session,
    invoice_id: str,
) -> Decimal:

    total = db.scalar(
        select(func.sum(Payment.amount))
        .where(Payment.invoice_id == invoice_id)
    )

    return total or Decimal("0.00")


def find_duplicate_payment(
    db: Session,
    invoice_id: str,
    reference_key: str,
):

    return db.scalar(
        select(Payment)
        .where(
            Payment.invoice_id == invoice_id,
            Payment.payment_reference_key == reference_key,
        )
    )
