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
