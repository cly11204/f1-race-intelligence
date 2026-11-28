# Asset requirements & licensing

| Asset | Prototype | Production requirement |
|---|---|---|
| 3D racing car | `CarModel.tsx` — procedural placeholder built from primitives (no licence needed) | Licensed Formula-style GLB/GLTF (e.g. Sketchfab CC-BY or purchased), < 5 MB with Draco/meshopt, PBR materials, original APEX livery. Export a `CarModel` component with the same props; scene/camera need no changes. **Do not** use team- or F1-branded models. |
| Driver portraits | Helmet silhouettes in team colours (`DriverPortrait.tsx`) | Licensed editorial photos (agency licence or team press kit terms). Transparent cut-outs, ~1200 px tall, WebP/AVIF. |
| Constructor car imagery | Livery silhouettes (`LiverySilhouette.tsx`) | Licensed photography or team press assets under their usage terms. |
| Team / F1 logos & names | Fictional teams | Formula 1, team names and logos are trademarks; use only as nominative reference and include a non-affiliation notice (already in footer). |
| Circuit outlines | Real — `bacinger/f1-circuits` (MIT, © Tomislav Bacinger) | Keep attribution (footer + generated file header). |
| Fonts | Google Fonts via `next/font` (OFL) | No action needed. |
