
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class InvoiceCreate(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    request_version: int = Field(ge=1)

    invoice_number: str = Field(
        min_length=1,
        max_length=100
    )

    supplier: str = Field(
        min_length=1,
        max_length=150
    )

    invoice_date: date

    amount: Decimal = Field(
        gt=0,
        le=Decimal("100000000"),
        max_digits=12,
        decimal_places=2
    )

    currency_code: str = Field(
        pattern=r"^[A-Z]{3}$"
    )

    file_name: str | None = Field(
        default=None,
        max_length=255
    )


class PaymentCreate(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    amount: Decimal = Field(
        gt=0,
        le=Decimal("100000000"),
        max_digits=12,
        decimal_places=2
    )

    payment_date: date

    payment_reference: str = Field(
        min_length=1,
        max_length=150
    )


class InvoiceResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: str
    request_id: str
    request_version: int

    invoice_number: str
    supplier: str
    invoice_date: date

    amount: Decimal
    currency_code: str

    file_name: str | None

    status: str
    exception_reason: str | None

    paid_amount: Decimal
    outstanding_amount: Decimal
    payment_status: str

    created_by: str
    created_at: datetime


class PaymentResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: str
    invoice_id: str

    amount: Decimal
    currency_code: str

    payment_date: date
    payment_reference: str

    recorded_by: str
    recorded_at: datetime


class FinanceSummaryResponse(BaseModel):

    request_id: str
    request_version: int

    currency_code: str

    approved_amount: Decimal
    invoiced_amount: Decimal
    paid_amount: Decimal
    outstanding_amount: Decimal
    remaining_commitment: Decimal

    invoice_count: int
    matched_invoice_count: int
    exception_count: int

    payment_status: str
