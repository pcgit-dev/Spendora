
from collections import deque
from threading import Lock
from time import monotonic

from fastapi import HTTPException


# ==========================================
# Rate Limit Configuration
# ==========================================

WINDOW_SECONDS = 60

MAX_ACCOUNT_ATTEMPTS = 8

MAX_GLOBAL_ATTEMPTS = 30


# ==========================================
# In-Memory Attempt Tracking
# ==========================================

attempts: deque[tuple[float, str]] = deque()

lock = Lock()


# ==========================================
# Login Rate Limit Validation
# ==========================================

def check_login_rate_limit(email: str) -> None:

    account_key = email.strip().casefold()

    with lock:

        now = monotonic()

        # Remove expired attempts.

        while (
            attempts
            and now - attempts[0][0] >= WINDOW_SECONDS
        ):
            attempts.popleft()


        # Count attempts for this account.

        account_attempts = sum(
            1
            for _, account in attempts
            if account == account_key
        )


        # Enforce account and global limits.

        if (
            account_attempts >= MAX_ACCOUNT_ATTEMPTS
            or len(attempts) >= MAX_GLOBAL_ATTEMPTS
        ):

            raise HTTPException(
                status_code=429,
                detail=(
                    "Too many login attempts. "
                    "Please try again later."
                ),
                headers={
                    "Retry-After": "60"
                },
            )


        # Register the current attempt.

        attempts.append(
            (now, account_key)
        )
