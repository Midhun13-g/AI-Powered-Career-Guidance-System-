"""Minimal .env loading for the AI service.

The AI service is normally started with `uvicorn app:app` from the `ai-service`
folder, so nothing exports `.env` for it. Variables already present in the host
environment always win; values are only filled in when missing.
"""

import logging
import os
from pathlib import Path

logger = logging.getLogger(__name__)

try:  # python-dotenv is optional so the service still starts without it
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - fallback parser below is used instead
    load_dotenv = None

AI_SERVICE_ROOT = Path(__file__).resolve().parent
APP_ROOT = AI_SERVICE_ROOT.parent

CANDIDATE_ENV_FILES = (
    AI_SERVICE_ROOT / ".env",
    APP_ROOT / ".env",
)


def _parse_env_file(path: Path) -> dict:
    values = {}
    try:
        content = path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return values
    for raw_line in content.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        if line.lower().startswith("export "):
            line = line[7:].strip()
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            values[key] = value
    return values


def load_env_files() -> list:
    """Load the candidate .env files and return the ones that were used."""
    loaded = []
    for path in CANDIDATE_ENV_FILES:
        if not path.is_file():
            continue
        if load_dotenv is not None:
            load_dotenv(dotenv_path=path, override=False)
        else:
            for key, value in _parse_env_file(path).items():
                if value and not os.environ.get(key):
                    os.environ[key] = value
        loaded.append(str(path))
    return loaded
