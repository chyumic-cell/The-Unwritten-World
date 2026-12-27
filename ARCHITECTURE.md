# Architecture

## Implemented foundation

Dependency-free TypeScript modules compiled to browser ES modules using Node 24 `stripTypeScriptTypes`. This is syntax transformation, **not a static type-check pass**. Node's test runner executes the same model modules headlessly. A full strict TypeScript check is a future tooling improvement; do not claim it currently passes.

`core.ts`: dimensions, settings, independent seeded PRNG streams, coherent noise, interpolation and heap. World coordinates are continuous; the 360×240 raster is internal and never displayed as movement cells. Physical extent is 10 or 25 km per sample.

`world.ts`: geography → rainfall/biomes → connected components → settlement allocation and connected irregular footprints → shared edges → independent population fields → drainage/resources/art placements → governments. No pregame chronology. Priority-flood drainage directs channels to coast or enclosed water. A coarse 91×61 field per demographic group is bilinearly interpolated, normalized and used by both the map and inspection. Provincial aggregates integrate fertility-weighted residents; regional aggregates weight provincial counts. Joint cohorts are still to come.

`politics.ts`: pure validated commands copy only mutable politics and membership records. A node has one parent. Regions require two or more direct children, with no fixed depth. Sovereigns can rule directly. Splits may create provisional survivors. Cycles/invalid targets/ordinary one-child reorganizations are rejected before commit. Empty offices archive. Shared edge classification compares full ancestry. Revisions order multiple Year 1 commands without inventing elapsed years.

`models.ts`: original XYZ meshes; triangle rasterization with depth buffer, orthographic camera and directional light. Rebuild on startup or via the art inspector; no external model/texture assets. Anchor (0,0,0), north orientation, one static frame, world-unit footprints, northwest light. Base materials remain independent of political colors.

`renderer.ts`: sampled heightfield projection into a cached raster plus transparent rendered mesh sprites, shared-edge overlays, drainage and illustrative tracks. Same projection drives ground anchors and picking. Coarse terrain scans resolve land relief; model triangles use per-sprite depth buffers. World objects are ground-depth sorted. Labels remain upright and collision filtered. Camera pan uses a cached draw; tilt/overlay rebuild cached content. Automatic tilt reduction and clutter suppression apply when zooming out.

`app.ts`: controls, inspector, comparison ranking, political preview and confirmation. No simulation logic hidden in the UI. `smoke.ts`: reversible browser validation of all modes, projection/picking and persistence. `persistence.ts`: typed-buffer encoding, version validation and IndexedDB storage. Files include world arrays, tree, random-stream descriptors, history, clock, events/orders, camera and UI selection. No migration exists yet: reject unsupported versions clearly.

`tools/build.mjs`: turns src/ into game/, which the page loads. `tools/serve.mjs`: loopback-only static server. `tools/benchmark.mjs`: measured headless report. `tests/world.test.mjs`: deterministic behavioral regressions.

## Future boundaries

Introduce explicit domain schemas and joint cohort records before simulation, a headless scheduler and command/event queue before AI. Isolate demographic, economic, character and political random streams. Event records need causes, witnesses, options, decisions, effects and follow-on IDs. Knowledge belongs to each actor and must filter both AI and player views. Rendering receives read-only snapshots and may not advance random streams.

Keep legal sovereignty, administrative parent, military control, occupation, claims and allegiance separate. Existing fields for the latter concepts are only storage foundations; they are not functioning warfare or opinion systems.

Use sparse relations, staggered reviews, spatial indexing, incremental boundary caches and workers when profiling justifies them. Preserve exact generation settings/version and add explicit save migrations before incompatible releases. Periodic history snapshots plus commands support later territorial replay. Do not infer the past of undiscovered societies on contact.

## Renderer and simulation (session 2)
`src/renderer.ts`: terrain painted per screen pixel into an ImageData with a 12% margin (stale-buffer transform while panning/zooming, debounced rebuild); sprites blitted into the pixel buffer; borders/labels drawn live. `src/sim.ts`: headless deterministic monthly simulation (own seeded RNG stream per month), ledger-conserved population, named people, leaders, chronicle.
