# XERSXES project guidance

## Map engineering delegation

Delegate map-related audits, fixes, geographic/source checks, imagery, overlays,
map controls, viewport loading and rendering/performance work to the project
custom agent **`xersxes_map_engineer`**, defined in
`.codex/agents/xersxes_map_engineer.toml`. Ask it to read that configuration and
`docs/map/MAP_PROGRESS.md` before continuing an existing assignment. The lead
developer owns scope, integration, independent review and final acceptance.

Keep the specialist's work limited to the map and necessary supporting code.
Preserve UI System V2, current providers, authenticated moderation/publication,
coverage semantics and public/private evidence boundaries. Do not fabricate
geographic data, source freshness, legal accuracy, concessions or analysis.

Current clients discover standalone agent TOML files in `.codex/agents/`.
If a session's delegation tool exposes only a task name rather than a custom-role
selector, launch a task named `xersxes_map_engineer` and explicitly instruct it
to read/apply the committed agent file. Report which invocation was actually
used; do not claim the client loaded a role it could not select.

## Data engineering delegation

Delegate source discovery/assessment, ingestion, provenance, data contracts,
freshness, licensing evidence and data quality work to **`xersxes_data_engineer`**,
defined in `.codex/agents/xersxes_data_engineer.toml`. It must read that agent
file and `docs/data/DATA_PROGRESS.md` when continuing work. If the client only
exposes task names, launch a task named `xersxes_data_engineer` and explicitly
load its instructions, as with the map specialist above.

The data engineer owns source evidence and quality; the map engineer owns
rendering and interaction. They must agree on geographic/imagery contracts,
dates, quality states and unavailable-data behavior before integration. The
lead independently reviews both. Inspect and test sources before promoting
them to analysis or public display; unresolved calibration, coverage, legal
permission or provenance must remain explicit. Technical quality and human
review/publication are separate gates. Do not claim satellite disturbance is
proof of illegal mining.

Maintain the four documents in `docs/data/`: `DATA_INVENTORY.md`,
`DATA_CONTRACTS.md`, `DATA_QUALITY_REPORT.md` and `DATA_PROGRESS.md`.
Use bounded read-only audits by default; preserve raw source geometry and
private/public evidence boundaries. Do not silently repair data or relax
quality thresholds to make a demonstration pass. Current satellite priority
is the user-selected Tarkwa–Prestea pilot, not an assumed nationwide dataset.
Map assignments must consult `docs/data/DATA_PROGRESS.md` for source-quality
decisions before adding or interpreting new data layers.

## Verification and handoff

- Use `npm.cmd --prefix apps/web run test`, `run typecheck` and `run build` on
  Windows. Backend checks use `apps/api/.venv/Scripts/python.exe` with
  `scripts/run_api.py test` (a separate real PostGIS `*_test` database).
- Coordinate backend suites, dependency installs, server restarts and shared
  generated build files; do not run competing mutations or tests on one database.
- Keep source data, credentials, private media and QA captures in ignored local
  storage. Never commit `.env`, upload/session tokens or private evidence.
- Maintain the five documents in `docs/map/`; distinguish measured results from
  historical evidence, source limitations and unverified conditions.
- Work on a `feature/*` branch. Preserve unrelated work and project structure;
  the lead owns commits and reviews. Do not automatically merge or deploy.

These instructions add project-level delegation guidance; more specific nested
instructions and explicit user instructions continue to apply.
