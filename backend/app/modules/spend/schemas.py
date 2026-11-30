#defines the information React will eventually send when creating a spend request.

from decimal import Decimal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)
from datetime import datetime
from typing import Any

class SpendRequestCreate(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    title: str = Field(
        min_length=5,
        max_length=150
    )

    amount: Decimal = Field(
        gt=0,
        le=Decimal("100000000"),
        max_digits=12,
        decimal_places=2
    )

    currency_code: str = Field(
        pattern=r"^[A-Z]{3}$"
    )

    category_id: str = Field(
        min_length=1,
        max_length=50
    )

    supplier: str = Field(
        default="",
        max_length=150
    )

    project_id: str | None = Field(
        default=None,
        max_length=50
    )

    trip_id: str | None = Field(
        default=None,
        max_length=50
    )

    justification: str = Field(
        min_length=10,
        max_length=2000
    )

    quote_name: str | None = Field(
        default=None,
        max_length=255
    )

    no_quote_reason: str | None = Field(
        default=None,
        max_length=1000
    )

    @model_validator(mode="after")
    def validate_quotation(self):

        if not self.quote_name:

            if (
                not self.no_quote_reason
                or len(self.no_quote_reason) < 5
            ):

                raise ValueError(
                    "Provide a quotation or a valid "
                    "reason for not providing one"
                )

        return self

class ApprovalTaskResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: str
    request_version: int

    approver_id: str
    approver_name: str
    approval_role: str

    sequence: int
    status: str

    reason: str | None
    decided_at: datetime | None


class ApprovalPreviewItem(BaseModel):

    approver_id: str
    approver_name: str
    approval_role: str
    sequence: int


class ApprovalPreviewResponse(BaseModel):

    amount_usd: Decimal
    usd_rate: Decimal
    threshold_usd: Decimal

    approvers: list[ApprovalPreviewItem]


class SpendRequestResponse(BaseModel):

    id: str
    version: int

    requester_id: str
    requester_name: str
    department: str

    title: str
    amount: Decimal
    currency_code: str

    amount_usd: Decimal
    usd_rate: Decimal

    category_id: str
    category_name: str

    supplier: str

    project_id: str | None
    project_name: str | None

    trip_id: str | None
    trip_name: str | None

    justification: str
    quote_name: str | None
    no_quote_reason: str | None

    status: str
    created_at: datetime
    updated_at: datetime

    approval_tasks: list[ApprovalTaskResponse]


class AuditEventResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: str
    request_id: str
    request_version: int

    actor_id: str
    action: str
    event_details: dict[str, Any]

    created_at: datetime
