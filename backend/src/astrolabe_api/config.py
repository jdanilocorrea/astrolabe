from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_repo_root() -> Path:
    return Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Runtime settings for Astrolabe Control Plane."""

    model_config = SettingsConfigDict(env_prefix="ASTROLABE_", extra="ignore")

    service_name: str = "astrolabe-api"
    version: str = "0.1.0"
    host: str = "127.0.0.1"
    port: int = 8081
    log_level: str = "INFO"
    repo_root: Path = Field(default_factory=_default_repo_root)
    live_probes: bool = False
    probe_timeout_seconds: float = 1.5
    live_cache_ttl_seconds: float = Field(default=5.0, ge=0.0)
    vm_url: str | None = None
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://127.0.0.1:5173",
            "http://localhost:5173",
            "http://127.0.0.1:3080",
            "http://localhost:3080",
        ]
    )

    @property
    def topology_file(self) -> Path:
        return self.repo_root / "topology" / "services.yaml"

    @property
    def docs_dir(self) -> Path:
        return self.repo_root / "docs"
