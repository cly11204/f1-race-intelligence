# APEX — Phase 1 interactive prototype

> **Intelligence at the limit.** A design prototype for the APEX Formula 1 prediction platform.
> **All teams, drivers and numbers are fictional demo data.** Circuit outlines are real (MIT-licensed).

This is a standalone app, kept separate from the production APEX application. Nothing in the ML pipeline is touched.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production check
```

Requires Node 20+. Tip: to replay the intro, open a new tab or run `sessionStorage.clear()` in the console.

## Routes

| Route | Direction | What it shows |
|---|---|---|
| `/` | A · Editorial | 4s cinematic intro, interactive 3D car, scroll-driven engineering story, season overview |
| `/race-control?round=&driver=` | B · Command center | Race forecast, circuit map, driver panel, linked charts, data-dependency slots |
| `/championship` | C · Sports | Podium cards, driver/constructor standings, cumulative progression chart |
| `/drivers`, `/drivers/[id]` | C · Sports | Gallery with filters/sort, editorial driver profiles |
| `/drivers/compare?a=&b=` | C · Sports | Head-to-head comparison |
| `/constructors` | A + C | Team features, livery illustrations, constructor comparison |
| `/methodology` | A + B | 7-stage pipeline story, model card, limitations |

## Structure

```
src/
  data/            ← the ONLY place data comes from
    types.ts         data contract the real pipeline must satisfy
    index.ts         accessors + derived standings (swap point)
    demo.ts          seeded fictional dataset
    circuits.generated.ts  real outlines (scripts/build-circuits.py)
  components/
    three/         CarModel (placeholder asset) · CarScene (studio, camera rig) · CarStage (lazy load, drag, fallback)
    home/ race/ championship/ driver/ constructor/ methodology/
    charts/        LineChart, BarList (custom SVG, hover + sr-only tables)
    ui/            design-system primitives, DemoRibbon
  app/             routes (Next.js App Router)
docs/
  PHASE0_AUDIT.md  audit + what is blocked on the real repo
  ASSETS.md        asset and licensing requirements
```

## Connecting real data (Phase 4+)

Replace `DEMO_DATASET` in `src/data/index.ts` with an adapter that maps the APEX model outputs to `SeasonDataset`
(`src/data/types.ts`). Standings, cumulative points and constructor totals are derived automatically from race forecasts.
Set `provenance` to `'forecast'` and the demo labels disappear.

## Design system

| Token | Value | Use |
|---|---|---|
| carbon | `#050505` | page background |
| graphite | `#14171C` | panels |
| red | `#E10600` | brand, active state, P1 |
| ivory | `#F2EFE8` | body text |
| steel | `#8A9099` | secondary text, labels |
| line | `#292D33` | borders, grids |
| amber | `#FFB000` | demo / "to confirm" flags only |

Type: **Barlow Condensed** 800 italic (`display`), **Space Grotesk** (UI), **IBM Plex Mono** (`label`, `num`).
Shapes: `cut` (diagonal corners), `skew-btn`, `tech-grid`, `carbon`, `hatch` (= missing data). See `src/app/globals.css`.

Provenance tags are part of the system: **Forecast** (red diamond), **Historical** (steel), **Demo data** (amber), **Not connected** (hatched).
