
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)

from app.modules.spend.schemas import (
    SpendRequestResponse,
    ApprovalTaskResponse,
)


class ApprovalDecisionRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    decision: Literal["APPROVED", "REJECTED"]

    request_version: int = Field(ge=1)

    reason: str | None = Field(
        default=None,
        max_length=2000
    )

    @model_validator(mode="after")
    def validate_reason(self):

        if self.decision == "REJECTED":
            if not self.reason:
                raise ValueError(
                    "Rejection reason is mandatory"
                )

        return self


class ApprovalQueueItem(BaseModel):

    task: ApprovalTaskResponse

    request: SpendRequestResponse
