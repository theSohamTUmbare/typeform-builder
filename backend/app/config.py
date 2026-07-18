"""Application configuration.

Settings are read from environment variables (or a local .env file) so the same
codebase runs unchanged in local development and on a cloud host.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # SQLite by default; can be overridden (e.g. a mounted disk path on Render).
    database_url: str = "sqlite:///./typeform.db"

    # Comma-separated list of origins allowed to call the API from the browser.
    # "*" is convenient for the assignment demo; tighten for real deployments.
    cors_origins: str = "*"

    # Public base URL of the frontend, used to build shareable form links.
    frontend_url: str = "http://localhost:3000"

    # When true, seed sample data on startup if the database is empty. Enabled
    # in deployment so the hosted demo is immediately usable.
    auto_seed: bool = False

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
