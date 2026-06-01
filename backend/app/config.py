from functools import lru_cache
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Database
    database_url: str = "postgresql+asyncpg://mars:mars@localhost:5432/mars_ems"

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if v.startswith("postgres://"):
            return "postgresql+asyncpg://" + v[len("postgres://"):]
        if v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
            return "postgresql+asyncpg://" + v[len("postgresql://"):]
        return v

    # Security — must be set via SECRET_KEY env var; generate with: openssl rand -hex 32
    secret_key: str
    access_token_expire_minutes: int = 480
    algorithm: str = "HS256"

    @field_validator("secret_key")
    @classmethod
    def validate_secret_key(cls, v: str) -> str:
        if not v:
            raise ValueError("SECRET_KEY must be set (generate with: openssl rand -hex 32)")
        if len(v) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long")
        for bad in ("change", "secret", "password", "example", "default"):
            if bad in v.lower():
                raise ValueError(f"SECRET_KEY looks like a placeholder — please generate a real key")
        return v

    # Redis
    redis_url: str = "redis://localhost:6379"

    # CORS
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # App
    app_env: str = "development"
    timezone: str = "Africa/Harare"
    log_level: str = "INFO"

    # B2Field GPS (Phase 2)
    b2field_api_url: str = "https://api.navixy.com/v2/fsm"
    b2field_session_hash: str = ""  # Pre-authenticated Navixy session key
    b2field_login: str = ""
    b2field_password: str = ""

    # Infobip SMS
    infobip_api_key: str = ""       # Infobip API key (from portal)
    infobip_base_url: str = ""      # e.g. xxxxx.api.infobip.com (account-specific)
    infobip_sender: str = "MARSEMS" # Sender name shown on recipient's phone

    # Escalation contacts (Zimbabwe)
    escalation_police_phone: str = "+2632427777777"  # Zimbabwe Police: 0242-777-777
    escalation_fire_phone: str = "+263242783981"      # Harare Fire Brigade: 0242-783981
    escalation_supervisor_role: str = "dispatcher"    # Role to find on-duty supervisor

    # Auto-escalation rules
    escalation_critical_delay_minutes: int = 5   # Critical + no dispatch after N min → escalate
    escalation_high_delay_minutes: int = 10       # High priority + no dispatch after N min → escalate

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"


@lru_cache
def get_settings() -> Settings:
    return Settings()
