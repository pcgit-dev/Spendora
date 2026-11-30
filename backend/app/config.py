
from typing import Literal

from pydantic import Field
from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)


class Settings(BaseSettings):

    # Application Configuration

    app_name: str = "Spendora API"

    app_env: Literal[
        "development",
        "production",
    ] = "development"

    api_prefix: str = "/api/v1"


    # Database Configuration

    database_url: str


    # JWT Authentication Configuration

    jwt_secret: str = Field(min_length=32)

    jwt_algorithm: str = "HS256"

    jwt_issuer: str = "spendora"

    jwt_audience: str = "spendora-api"

    access_token_expire_minutes: int = Field(
        default=60,
        gt=0,
    )


    # CORS Configuration

    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )


    # API Documentation Configuration

    enable_api_docs: bool = True


    # Environment Configuration

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
