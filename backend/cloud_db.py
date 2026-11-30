
import os
import subprocess
import sys

from pathlib import Path

from dotenv import dotenv_values
from sqlalchemy.engine import make_url


# ==========================================
# Supabase Project Configuration
# ==========================================

PROJECT_REF = "pgojcmnnfjrxolahuvpm"

POOLER_HOST = "aws-1-eu-west-1.pooler.supabase.com"

DATABASE_PORT = 5432

DATABASE_NAME = "postgres"


# ==========================================
# Cloud Database Command Launcher
# ==========================================

def main():

    if len(sys.argv) < 3:
        raise SystemExit(
            "Usage: python cloud_db.py "
            "<env-file> <python arguments>"
        )

    env_file = Path(sys.argv[1])

    if env_file.name not in {
        ".env.cloud",
        ".env.cloud.runtime",
    }:
        raise SystemExit(
            "Invalid cloud environment file."
        )

    if not env_file.is_file():
        raise SystemExit(
            "Cloud environment file not found."
        )

    config = dotenv_values(
        env_file,
        interpolate=False,
    )

    database_url = config.get("DATABASE_URL")

    if not database_url:
        raise SystemExit(
            "DATABASE_URL is missing."
        )

    url = make_url(database_url)

    # Validate connection parameters individually.

    if url.drivername != "postgresql+psycopg":
        raise SystemExit("Invalid database driver.")

    if url.host != POOLER_HOST:
        raise SystemExit("Incorrect Supabase hostname.")

    if (
        not url.username
        or not url.username.endswith(
            f".{PROJECT_REF}"
        )
    ):
        raise SystemExit("Incorrect Supabase project reference.")

    if url.port != DATABASE_PORT:
        raise SystemExit("Incorrect database port.")

    if url.database != DATABASE_NAME:
        raise SystemExit("Incorrect database name.")

    if url.query.get("sslmode") != "verify-full":
        raise SystemExit("Incorrect SSL configuration.")

    if not url.query.get("sslrootcert"):
        raise SystemExit("SSL certificate path missing.")

    certificate = Path(
        str(url.query["sslrootcert"])
    )

    if not certificate.is_file():
        raise SystemExit("SSL certificate file not found.")

    # Override the database URL only for
    # the child Python process.

    environment = os.environ.copy()

    environment["DATABASE_URL"] = database_url

    print(f"Connecting to: {url.host}", flush=True)
    print(f"Database: {url.database}", flush=True)
    print(f"SSL Mode: {url.query.get('sslmode')}", flush=True)

    result = subprocess.run(
        [sys.executable, *sys.argv[2:]],
        env=environment,
    )

    raise SystemExit(result.returncode)


if __name__ == "__main__":
    main()
