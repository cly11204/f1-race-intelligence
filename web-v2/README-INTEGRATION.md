# APEX 2.0 — integration

Install alongside your working frontend, not over it. Requires Python 3 and Node 20+.

```bash
cd ~/f1-race-intelligence
unzip ~/Downloads/APEX-2.0-Integrated.zip -d .
cd web-v2
python3 scripts/connect-forecasts.py ..
npm ci
npm run dev -- --port 3001
```

The generator reads Notebook 11 JSON and Notebook 10 CSV from the original repository (or existing web/public/data), validates grid and championship point totals, and creates src/data/forecast.generated.ts. It never modifies the source data. Rerun after forecast updates. No demo fallback. Then run `npx tsc --noEmit` and `npm run build`.

Old URLs /predictor and /standings are retained as aliases. The old web directory remains unchanged. Missing driver numbers, nationalities, historical season totals and feature importances are not fabricated. Team colors are presentation choices. Unmatched circuit outlines are explicitly unavailable. The 3D car and helmet illustrations are placeholders from the uploaded prototype. Review asset licensing before deployment. Standings are recomputed from race points; tied ranks may differ from notebook tie-breaking. The adapter expects a fixed grid and two drivers per team, matching the current forecast. The prototype's fonts require network access during build. Full local build and actual data integration have not been tested here.
