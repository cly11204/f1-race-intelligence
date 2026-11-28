# APEX — Sprint 5 launch guide

From the web directory, back up src, then extract the ZIP. No new dependencies. If the starter `src/app/favicon.ico` exists, remove it to avoid conflicting with the new icon.svg.

## Release gate

Run `node scripts/validate-forecasts.mjs`, `npx tsc --noEmit`, `npx eslint src`, and `npm run build`. Stop the development server before building. Run `npm run start` and test all four routes, race deep links, driver selection, standings tabs, mobile layout and an unknown URL. Validation checks internal consistency, not accuracy or official calendar status.

## Deploy

Review git status and ignored files; do not commit secrets, raw caches, large model binaries, node_modules, .next or backups. Ensure web/public/data contains the eight required exports and they are permitted for public redistribution. Commit the reviewed frontend and data to your GitHub repository. In Vercel import the repository, choose Next.js and set Root Directory to web (if the repo root is f1-race-intelligence). Set build command to `node scripts/validate-forecasts.mjs && npm run build`. Deploy, then repeat the smoke tests on the public URL. No API keys required. Add the URL to your portfolio.

## Release limitations

The 2027 calendar and lineup are provisional, 2026 coverage is incomplete, and the model was selected using the 2026 backtest, not an independent final test. Forecasts are deterministic, GP points only, and not calibrated probabilities. Verify data source terms and branding before public release. Update the forecast exports when official inputs and remaining results are available. Do not describe the product as live or official.
