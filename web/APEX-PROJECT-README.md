# APEX — Race Intelligence

Independent experimental Formula 1 forecasting application. APEX turns historical race results into accessible race and championship projections.

## Product

Season overview, interactive race predictor, driver and constructor standings, and transparent model methodology.

## Architecture

Historical data → Python feature engineering → Random Forest regression → deterministic race rankings and GP points → JSON/CSV exports → Next.js frontend. No live inference or backend required.

## Model evaluation

The original 2026 backtest selected Random Forest (regression MAE 3.3773 versus historical baseline 3.5564, about 5% lower). Full-grid finishing-order MAE 4.395; winner accuracy 14.29%; podium overlap 46.03%. These are development backtest results, not independent validation or guarantees. The final model was refit on 802 labeled observations.

## Run locally

From web: `npm ci`, `node scripts/validate-forecasts.mjs`, `npm run dev`. Forecast exports must be present in public/data. See README-SPRINT-5.md for release checks.

## Limitations

Original forecast covers 21 provisional races and 22 provisional drivers. Incomplete 2026 coverage, no qualifying, no explicit retirement simulation, no calibrated probabilities, GP-only scoring and simplified tie-breaking. Independent educational project, not affiliated with Formula 1, FIA or racing teams.
