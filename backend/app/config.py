import secrets
from pathlib import Path
from pydantic_settings import BaseSettings

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DATA_DIR = ROOT_DIR / "data"


def _load_or_create_secret(data_dir: Path) -> str:
    data_dir.mkdir(parents=True, exist_ok=True)
    secret_file = data_dir / ".nexus_secret"
    if secret_file.exists():
        val = secret_file.read_text(encoding="utf-8").strip()
        if val:
            return val
    val = secrets.token_hex(32)
    secret_file.write_text(val, encoding="utf-8")
    return val


class Settings(BaseSettings):
    app_name: str = "NEXUS — Personal Command Center"
    data_dir: Path = DEFAULT_DATA_DIR
    allow_registration: bool = True
    secret_key: str = ""
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    @property
    def db_path(self) -> Path:
        return self.data_dir / "nexus.db"

    @property
    def vault_dir(self) -> Path:
        return self.data_dir / "vault"

    @property
    def backups_dir(self) -> Path:
        return self.data_dir / "backups"

    @property
    def signing_secret(self) -> str:
        return self.secret_key or _load_or_create_secret(self.data_dir)

    class Config:
        env_prefix = "NEXUS_"


settings = Settings()
settings.data_dir.mkdir(parents=True, exist_ok=True)
settings.vault_dir.mkdir(parents=True, exist_ok=True)
settings.backups_dir.mkdir(parents=True, exist_ok=True)
