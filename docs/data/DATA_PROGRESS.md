# Data engineering progress / resume

Updated 2026-11-27 on `feature/data-quality-foundation`. User priority: improve
data quality through a permanent dedicated data engineer. First satellite pilot
remains the user-selected **Tarkwa–Prestea** corridor; nationwide ingestion or a
demonstration result is not the priority.

## Ownership and actual invocation

Lead appointed task `xersxes_data_engineer`, explicitly instructed it to read/apply
`.codex/agents/xersxes_data_engineer.toml`, AGENTS, map progress and imagery
contracts. The available delegation client exposed a task name, not a custom-role
selector. No claim is made that the client selected/loaded a role automatically.
Read this file and that configuration before resuming. Lead owns integration,
independent review, commits and acceptance; no automatic merge/deploy.

Data engineer owns the four `docs/data/` records and
`scripts/check_satellite_metadata.py` / `scripts/tests/test_satellite_metadata.py`.
Lead owns agent config, AGENTS, README, Git ignore exceptions and CI integration.
Map/source specialist supplied bounded public STAC/COG research; source/data
contracts and rendering stay separate. No shared runtime/API/map contract changed.

## Completed in this assignment

- Inspected repository source/import/coverage/intake/media/publication contracts
  without auditing/exporting private intake rows. Created
  [inventory](DATA_INVENTORY.md), [contracts](DATA_CONTRACTS.md) and
  [quality report](DATA_QUALITY_REPORT.md) with use-specific suitability and gaps.
- Coordinated fresh reference-only audit: 2026-11-27T10:08:57.248578Z,
  `.local/data-quality/geography-audit.json`; 261 districts / 16 regions, all stored
  individually valid EPSG:4326; 69 source-resolution shared-edge flags versus
  261 after independent simplification; 18.4813 km² summed area minus union UTM30N.
  No geography repair or eligibility change.
- Recorded official provider/version/calibration/legal references and exact
  bounded public-source evidence. Recent catalogue items exist 2026-11-26 across
  all four tiles; this is separate from historical 2023/24 access proof and
  unassessed AOI pixel quality. No accepted pair or analytical output.
- Implemented stdlib local-only metadata preflight with fail-closed provenance,
  calibration/grid/baseline/time/input-budget checks, retained-byte hashes and
  explicit analysis/publication separation. No network fetches, raster writes,
  database access, source changes or new dependencies in the gate.
- Added meaningful synthetic unit/CLI regression cases and addressed independent
  review reproductions: huge integer/platform/geometry-type failures, timestamp
  UTC overflow, control-character URLs, exact asset paths, unknown baseline,
  coherently wrong native-grid metadata, declared units and C1 offset semantics.

## Verification and retained evidence

Final specialist verification completed around 2026-11-27 10:19 UTC:
**34 stdlib tests passed**, Ruff format/check passed. Independent reviewer also
ran 34 tests and retained real C1 metadata, then exercised the reproduced malformed
input/calibration/grid/unit cases; no unresolved source-code blocker was reported.
Lead's three real-input CLI cases passed their expected outcomes: recent 8-item C1
metadata exited 0; legacy offset conflict exited 1; historical single-tile PB05.09
exited 1. All three retained analysis blocked/publication unapproved. Evidence is
`.local/data-quality/lead-verification.json` and `lead-*-101647.json`.

These checks concern the standalone metadata gate. No fresh application/web or
PostGIS suite was run by the data specialist for this change; lead owns broader
regression scheduling and acceptance. Historical map results retain their dates.

Reproduce from repository root (no database required):

```powershell
apps/api/.venv/Scripts/python.exe -m unittest discover -s scripts/tests -p "test_satellite_metadata.py" -v
apps/api/.venv/Scripts/python.exe -m ruff check scripts/check_satellite_metadata.py scripts/tests/test_satellite_metadata.py
```

Existing ignored evidence to preserve:

- `.local/satellite-pilot/research/source-handoff.json`: exact URLs/IDs, source
  citations, fixture checksums, retrieval times, calibration and masks proposal.
- `c1-corridor-last90days-20261127-search.json` and
  `c1-corridor-freshness-20261127.json`: one bounded current page, no pixels.
- `cog-window-verification.json`: six historical 32×32 native-window responses;
  retained-range hashes only. Metadata/COG files are not committed.
- `.local/data-quality/current-stac-preflight.json`: lead's first real 8-item run;
  preserve rather than overwrite. New verified revisions use new output names.

## Blocking conditions before analysis/publication

No independently resolved item calibration, exact full AOI footprint proof,
AOI cloud/shadow/nodata/saturation or joint-valid pixel measurement, approved
seasonal comparison/quality thresholds, validated reference method or accepted
pair. Legacy offset conflict quarantined; PB05.09 excluded by narrow pilot policy.
GSS redistribution/current-reference and coverage topology remain unresolved.
Missing concessions/rivers/ground-truth/models are not substituted with mocks.

Do not relax gates or represent source accessibility, a passing preflight, a
32×32 sample, all four tile names or a low scene cloud percentage as scientific
acceptance. Do not describe spectral change/citizen claims as proof of illegal mining.

## Next bounded assignment

1. Lead independently reviews/finalizes this foundation and records final checks.
2. Data engineer prepares a versioned operational AOI, candidate seasonal windows,
   quality thresholds and bounded native calibration/coverage verification plan
   with exact source evidence. No nationwide archive or arbitrary public URLs.
3. Data/map engineers agree geometry/raster CRS/grid, acquisition periods,
   provenance/quality/unavailable states before proposing a shared endpoint or
   display change. Lead accepts the reviewed contract and method.
4. Only then process one small reproducible pilot with masks, uncertainty and
   reference evidence; a public product requires separate human publication.

Keep raw data, credentials, private evidence and captures ignored. Coordinate
dependency installs/backend tests/server restarts with lead. Preserve unrelated
work; no independent commits, push, merge or deployment.
