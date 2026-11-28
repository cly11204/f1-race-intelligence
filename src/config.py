from pathlib import Path

# Project root
ROOT_DIR = Path(__file__).resolve().parents[1]

# Data directories
DATA_DIR = ROOT_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
CACHE_DIR = DATA_DIR / "cache"

# Other directories
REPORTS_DIR = ROOT_DIR / "reports"
MODELS_DIR = ROOT_DIR / "models"

# Historical data configuration
DEFAULT_SEASONS = [2022, 2023, 2024, 2025]

# Initial development race
DEFAULT_YEAR = 2024
DEFAULT_ROUND = 1

# Ensure directories exist
for directory in [
    RAW_DIR,
    PROCESSED_DIR,
    CACHE_DIR,
    REPORTS_DIR,
    MODELS_DIR,
]:
    directory.mkdir(parents=True, exist_ok=True)
