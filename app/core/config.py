from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Admission Management API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    DATABASE_URL: str
    COOKIE_SECURE: bool = True
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    RESEND_API_KEY: str | None = None
    EMAIL_FROM: str | None = None
    CRON_SECRET: str | None = None
    UPSTASH_REDIS_REST_URL: str | None = None
    UPSTASH_REDIS_REST_TOKEN: str | None = None
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_security_settings(self):
        if not self.DEBUG and (
            len(self.SECRET_KEY) < 32 or "CHANGE_ME" in self.SECRET_KEY
        ):
            raise ValueError(
                "Production SECRET_KEY must be a unique random value of at least 32 characters"
            )
        if not self.DEBUG and not self.COOKIE_SECURE:
            raise ValueError("COOKIE_SECURE must be true outside development")
        if self.COOKIE_SAMESITE == "none" and not self.COOKIE_SECURE:
            raise ValueError("SameSite=None cookies require COOKIE_SECURE=true")
        if bool(self.UPSTASH_REDIS_REST_URL) != bool(self.UPSTASH_REDIS_REST_TOKEN):
            raise ValueError(
                "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured together"
            )
        if self.UPSTASH_REDIS_REST_URL and not self.UPSTASH_REDIS_REST_URL.startswith("https://"):
            raise ValueError("UPSTASH_REDIS_REST_URL must use HTTPS")
        return self


settings = Settings()
