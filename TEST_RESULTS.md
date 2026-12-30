# Verification results

## 2026-12-30 — stable release 2.3.0

The stable runtime matches the audited 2.3.0-dev.14 candidate below; only
release-version metadata and generated card/loader fingerprints changed.
The final release additionally passed:

- All 340 backend tests (19 suites) on the isolated HA 2026.8.1 development
  image, with 95.22% combined line/branch coverage.
- Ruff, selected formatter checks, mypy (26 files) and pinned official hassfest
  (one valid integration, zero invalid).
- TypeScript and reproducible frontend build, 37 unit tests, and 34 targeted
  Chromium regressions covering entity selection, settings policies and reconnects.
- Extracted release ZIP upgrade/rollback test on HA 2026.12.2 against the
  publicly released v2.2.4 using synthetic persisted schedules and pending Stops.
- Clean tracked-source/package checks and deterministic ZIP byte/CRC validation.

The full multi-version and browser matrix for the equivalent audited candidate
is documented below. All release rechecks used isolated fixtures, not a running
Home Assistant configuration. Remote CI runs separately.

## 2026-12-29 — audit remediation, private candidate `2.3.0-dev.14`

Base `e3c35c1a73188ffc3cfe2a680fb9925ab71adeef` plus unpublished work. This
entry supersedes the local.13 assessment below: real HA Store write failures,
registry replacement and Strict contention were reproducible. Source only.
Card `b1f3792b8692`, outer loader `c61afce84276`. The 42 integration files have
aggregate SHA-256 `04d3ed9bffbe74feb3c39ee853548ca675b33b43e57c179dd7a7904954609dba`
(hash the UTF-8 concatenation of sorted `sha256sum` lines with repository-relative
paths, two spaces and LF). The ZIP additionally includes this document.

### Gates

| Isolated Home Assistant | Runner | Passed |
| --- | --- | ---: |
| 2026.8.1 dev image | `python tools/check_backend.py --coverage` | 340 |
| 2026.11.0 official | `python tools/check_backend.py --fork` | 340 |
| 2026.12.1 official | same | 340 |
| 2026.12.2 official | same | 340 |
| 2026.12.2 local runtime (installed image ID `714eb31c9a21`) | same, candidate source | 340 |

19 suites per row, zero skips/failures. Single-worker children, network disabled,
temporary configs, mocked devices, no production mounts. Combined line/branch
coverage **95.22%** (gate 95.10%); Ruff, selected 10-file formatter gate, gradual
mypy (26 files), cold async safety check, pinned hassfest (1 valid, 0 invalid),
and `git diff --check` passed. Uncached 2026.7.0, 9.4, 10.1 not executed. No remote
CI or quality-tier certification. HA emitted normal custom-component/network,
aiohttp key and fixture timing/deprecated mock climate notices.

Frontend `npm run build` including TypeScript, 37 Vitest, 155 Chromium, 152 WebKit
passed; three CDP touch/scroll tests Chromium only. Two further browser regressions
(rebind confirmation and same-revision stale activation) passed in both engines
in a 9-case reconnect rerun: **157 / 154 distinct passes** respectively. Initial
WebKit screenshot writes failed on the read-only bind; reran with a disposable
artifacts tmpfs. Isolated build with only selected sources and existing dependencies
matched all five generated files. No fresh dependency install, standalone frontend
lint target or Vitest coverage provider. Chromium V8 smoke reached 256/498 reported
bundle functions during load/settings/editor; not a suite-wide coverage percentage.

The local ZIP passed CRC and byte comparison, extracted-only config entry, loader,
card HTTP serving, reload and identity checks. SemVer/AwesomeVersion and Python
version ordering checked between 2.2.4 and 2.3.0. `tools/check_rollback.py` tested
the Git-base scheduler → candidate → Git-base → candidate on a synthetic Store:
mock calls 21, 13 (failure), 13 (failure), 13 (success); no duplicate Start or
remaining Stop. This demonstrates the tested schema-1 subset only. Dirty/untracked
source and mismatched version checks rejected as intended. A clean tracked release
build still requires incorporating the intended unpublished files separately.

### Audit reproductions and performance

HA 2026.12.2, one CPU, 640 MiB, original `vs-run` protocol (100 synthetic states,
two fixed daily bands, real entry/Store and mock context echoes). Prior numbers from
the independent local.13 review. Single samples, not percentiles or latency guarantees.

| Schedules | Start wall ms before→after | Store calls | 1k Strict CPU ms | 20 subscriptions wall ms | Start / Strict / signal max lag after, ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 11 | 72.8→24.21 | 12→2 | 891→23.41 | 47.6→2.25 | 8.98 / 1.75 / 0.26 |
| 50 | 462→74.06 | 51→2 | 3036→40.34 | 138.6→8.13 | 29.63 / 4.04 / 6.12 |
| 100 | 1586→118.14 | 101→2 | 5975→50.01 | 379.7→17.04 | 70.55 / 4.87 / 15.02 |

Exactly N Starts; one correction/two writes per burst. No calls/writes for unrelated
events. Eleven 50 ms Stops took 210.45 ms vs 609 ms. Store calls are not fsyncs.
Injected swallowed WriteError: zero sends, cursor unchanged in memory and disk,
one command on reload. Both migration receipt fault boundaries tested. Replacement
remained 17; old Stop stayed pending after admin rebind. Disabled Active sensors
raised no write errors. Held 300-event queue: 2 tasks including harness vs 301;
the attribute-only follow-up finished at 21. Flapping retained pending/error when
the mock kept failing. Feedback: 1 correction in 0.6 s vs 8, plus circuit tests.
Re-entrant `set_disabled` completed within the 100 ms fixture guard. Twice repeated
browser detach/reattach (30 cycles each): 1/2/4/1 subscriptions/listeners/observers/
intervals → 0/0/0/0 at final removal; no stale user marker.

`tools/soak_scheduler.py` with 20 independently filtered callback sinks and 50 ms
services: 11/50/100 Starts in 181.6/787.0/1500.7 ms, peak 4 concurrent calls.
60/30/30 traced reloads and 2,400 additional subscribe/unsubscribe pairs. Zero old
managers alive after GC; 1 task / 34 bus listeners at each post-reload checkpoint.
Integration-attributed bytes cycle 5→last: 160707→177287 / 552600→567906 /
1074294→1086354. Includes cache warming. Not native or browser heap measurements,
slow network consumers, or proof of indefinite stability. Remaining risks include
large-model loop lag, external at-least-once replay and retained orphan obligations.
See `API.md` for retry, identity, privacy and removal impacts.

## 2026-12-29 — local.13 regression and stability validation

**Decision: continue local testing.** Tested the uncommitted `2.3.0-local.13`
working tree based on `e3c35c1`, including untracked sources. No confirmed
scheduler defect. This is not a release build. Production received no changes.

### Isolated backend

Read-only code mounts, temporary HA environments, mocked entities and services,
no external network. All 19 suites ran on each row, with zero failures or skips.

| HA | Python | Payload / runner | Passed |
| --- | --- | --- | ---: |
| 2026.8.1 | 3.14.6 | Checkout, development image, `check_backend.py --coverage` | 325 |
| 2026.11.0 | 3.14.10 | Checkout, official image, isolated selections | 325 |
| 2026.12.1 | 3.14.10 | Checkout, official image, isolated selections | 325 |
| 2026.12.2 | 3.14.10 | Checkout, official image, `check_backend.py` | 325 |
| 2026.12.2 | 3.14.10 | Installed integration bytes, separate copy using the local runtime image, isolated selections | 325 |

For the supplemental runs, a temporary single-worker harness reused imports,
forking a child for each repository `run_suite.py` selection (including individual
migration, lifecycle and standards cases). The cold async audit used a fresh
interpreter. HA 2026.11.0 initially resolved an unrelated `tools` package before
running any tests; pointing the harness at the project tools fixed discovery.
HA 2026.7.0, 2026.9.4 and 2026.10.1 images were unavailable. Coverage.py 7.10.7
on 2026.8.1 reported **95.14%** including branches; minimum 95.10%.

All rows passed the same counts: activation 9, admission 34, async safety 1,
backend 56, bands 33, controls 12, domain migration 16, dynamic 7, frontend 2,
lifecycle 18, localization 2, one-off 33, policy 19, schedule read 2, setbacks/order
21, standards 11, states 24, sub-schedules 16 and timed Away 9.

### Additional stress checks on 2026.12.2

- Seven temporary probes passed. Twenty concurrent Saves against one revision
  produced one commit and 19 conflicts. Thirty-two simultaneous ticks preserved
  midnight Stop-before-Start and the saved order of three shared targets.
  Restart across a one-off Stop and a recurring midnight Start kept the final
  target, cleaned the one-off and did not replay it. Two Strict cases verified
  different ownership and correction outcomes for missed Starts with recovery
  enabled versus disabled, followed by the midnight Stop.
- Two calendar probes checked five explicit instants (including Lord Howe's
  half-hour DST change) and compared continuous compilation against six-hour
  slices across five time zones and six dates, including year-end. Single fixed
  overnight bands remain invalid; day-spanning coverage uses adjacent bands.
- Ten seeded shuffles (1300–1309) of 88 existing edge cases and the five new
  scheduler probes passed **930/930 executions**. These are repeats, not new
  distinct tests. Included strict overrides, collision ordering, recovery,
  pending retries, one-off cleanup, expired gates, timezone and stale callbacks.
- Existing synthetic benchmark, 1,301 states: 2, 20 and 100 simultaneous schedules
  produced exactly 2, 20 and 100 mock calls, no full capability scans and 3, 21
  and 101 journal writes. Memory-store dispatch took 2.7, 60.3 and 1,326.3 ms
  respectively on a CPU-limited container. Large coincident batches merit monitoring;
  these figures do not estimate real hardware latency.

### Browser, integration and release checks

- Node 22.20.0, npm 10.9.3, existing installed dependencies: Vitest 4.1.11
  **37/37** in eight files. Two disposable TypeScript 5.9.3 / esbuild 0.25.11
  builds matched both checked-out card copies, loader, `card_build.py` and notices
  byte-for-byte. No dependency reinstall from the registry.
- Playwright 1.56.0, one worker per run: Chromium 141.0.7390.37 **154/154**.
  WebKit 26.0 **150 passed, 1 timed out, 3 skipped** on the first full run.
  `localization.spec.ts:208` (live language switching) exceeded 30 seconds during
  high host load. Five isolated repeats with the unchanged timeout passed in
  3.1–6.4 seconds. Root cause unconfirmed. The three Chromium-only CDP gestures
  (hold cancellation, held drag, bounded entity scrolling) passed in Chromium.
- Isolated installed-runtime Hall Screen: Chromium and touch WebKit loaded the
  actual `local.13` loader `b6b22c42199d` and card `7c306b77a93f`. Both passed
  native and forced-fallback selection/filtering, Cancel/focus, native ID search,
  draft Add, Save, reload, duplicate exclusion and edit cancellation. One schedule
  write per flow only at Save; zero device service calls. Recorder was omitted
  from the fixture (`recorder/info` unknown). WebKit reported 16px through the
  fallback pseudo-element style API even with forced sizes. The original input
  screenshot matched the 17px reference byte-for-byte and differed from 16px
  and 22px controls. No physical phone, tablet or live-device testing.
- Ruff 0.14.0 lint and all ten CI formatting targets passed; mypy 1.18.2 passed
  26 source files on the 2026.8.1 dev image. Pinned hassfest `c79061c27ff0`
  reported one valid integration, zero invalid. Hosted HACS/GitHub checks not run.
  Two temporary ZIPs were identical: 96 entries, 42 integration files, 37 PNGs,
  matching source bytes and valid CRCs. All 25 README and six guide local PNG
  references resolved. No deployment or publication.
- Before any release, align the integration manifest, frontend and release version,
  include the currently untracked dependencies and assets, and verify a clean
  checkout on the remaining matrix. The checkout manifest is `2.2.4`, installed
  manifest `2.1.0`, and card/package `2.3.0-local.13`. The only other difference
  in the installed component was formatting in `services.py` (identical Python AST).

## Add entity styling — 2.3.0-local.11

- Build, 37 unit tests, 26 focused Chromium and 18 mobile WebKit tests passed.
  All five languages fit at 320px with long area names. Isolated HA 2026.12.2
  Hall Screen on Chromium and touch WebKit: checked the native picker’s accessible
  label, transparent type field, Cancel focus, Study + Lights intersection, ID
  search and draft Add. Only Save sent a schedule write; no service calls.
  Refreshed native, selected, search, mobile and fallback images. The isolated
  fixture omitted Recorder (`recorder/info` unknown at startup).

## Stacked entity filters — source build 2.3.0-local.10

- Build and 37 unit tests passed. Focused browser checks: 38 Chromium, 18 touch
  WebKit and nine desktop WebKit cases passed across runs. One desktop test
  needed a writable temporary screenshot directory. A long area name caused
  horizontal overflow in WebKit; after the fix, all five languages passed at
  320px in both engines, including the final spacing and dropdown styling.
- Isolated HA 2026.12.2, `/hall-screen/heating-schedule`, desktop Chromium and
  touch WebKit: expanded a collapsed category, confirmed Add opened the native
  picker with All areas / All types, cancelled back to ＋ Entity and reopened.
  Study + Lights returned just Desk lamp and Reading lamp. Searched by entity
  ID, selected Desk lamp and added it with Start ON. Each run sent one schedule
  write at Save and no service calls. The minimal fixture omitted Recorder
  (`recorder/info` unknown at startup). English screenshots captured from HA.
- Loader `d23bdbf132ef`, card `2bc411b419fb`. No physical phone or live HA test.

## New schedule → Add entity — source build 2.3.0-local.9

- Build, 37 unit tests, 24 focused Chromium and 13 mobile WebKit cases passed
  across runs and focused reruns. Initial parallel timeouts cleared with one worker.
  Covered invalid/cancelled names, hidden and filtered rows, native and fallback
  pickers, empty results, delayed capabilities, focus, draft cancellation and Save.
  A padded WebKit container hid 48px of the editor until the sticky-header
  correction. Both page and nested scroll tests passed after the fix.
- Isolated HA 2026.12.2, `/hall-screen/heating-schedule`: fictional rows and
  input booleans, actual integration loader and native entity and area pickers.
  Chromium (1200×780) and touch WebKit (375×812) showed All/All and the editor
  189px and 75px below the sticky header respectively. Cancel focused ＋ Entity;
  reopened, selected Desk lamp, applied and saved. Each trace showed one
  `save_section` only at Save and zero `call_service` messages. The minimal HA
  fixture omitted Recorder, accounting for a Chromium startup `recorder/info`
  unknown-command message. No physical phone or live HA testing.

## Entity type and Area — source build 2.3.0-local.8

- Build, 37 unit tests and two HA frontend asset tests passed. Chromium: 143/144
  on the full run; the unrelated named chooser timeout passed on focused rerun.
  33 focused WebKit picker/localisation tests passed. After refining the native
  area field layout and All label, all eight Chromium picker cases passed again.
- The installed HA 2026.12.2 image ran separately with loopback only, temporary
  config and fictional registry entries on `/hall-screen/heating-schedule`.
  Desktop Chromium and 375×812 touch WebKit loaded both HA pickers. Study +
  Lights returned Desk lamp and Reading lamp via device inheritance. Loft lamp
  used its entity override. Switching to Loft cleared the Study selection;
  Loft + Switches offered no picker. Area Clear restored all three lights.
- Verified ID search, retained Start value, Apply, Cancel, duplicate exclusion,
  new and edited schedule Save and reload. WebSocket traces showed only deliberate
  outer Saves wrote schedules and no service calls. WebKit edit verification
  finished in a fresh browser session after a Playwright interaction timeout.
  This was browser emulation, not a physical iPhone test.
- Loader `fe51f4658430`, card `72872c9c54b0`. English screenshots taken in the
  isolated dashboard. Production still served local.7 at verification time.

## Native entity picker — source build 2.3.0-local.7

- An isolated instance of the installed HA 2026.12.2 image (frontend 20261125.5)
  served the candidate through `/hall-screen/heating-schedule` with fictional
  helpers and no external network. A cold load registered `ha-entity-picker`
  before the card. The HA 2026.8.1 image's frontend (20260729.6) also has the
  context-based picker and `includeEntities` interface; that check was static.
- Actual native desktop and touch Chromium and touch WebKit: search by name and
  ID, Escape, selection, Clear, switching entity types, duplicate exclusion,
  draft removal and Cancel passed. Only the two deliberate outer Saves wrote
  schedules in the separate Chromium new/edit/reload check. No device service
  calls. Verified German scheduler labels alongside native English HA prompts.
- Build, 36 unit tests, all 142 Chromium fixture tests, 14 focused WebKit fixture
  tests and two backend frontend/asset tests passed. Fixture tests simulate
  delayed/failed/stalled editor imports and missing context. Real mobile browser
  behaviour was simulated; physical phones and the production session were not tested.

## Strict mid-window admission — source build 2.3.0-local.6

- Reproduced the missing owner on the prior backend with a Monday 18:00–21:00
  lamp band saved at 19:19:44. Tested the rebuilt card's actual `save_section`
  payload with the handler in isolated HA using a mock lamp. With the lamp on,
  no command on Save; with it off, one `turn_on`. In both cases manual OFF at
  19:20:31 produced one correction and the scheduled Stop ran once at 21:00.
- 322 backend tests in 19 suites passed on network-isolated HA 2026.12.2,
  including 31 admission regressions. Updated two previously incompatible
  policy expectations to require immediate action on a change to Strict.
- TypeScript/build, 34 frontend unit tests, 38 targeted Chromium and 20 WebKit
  checks passed, as did Ruff and mypy. The two card copies match. Three English
  settings screenshots were refreshed. No live schedule or device tests.

## Multilingual card and integration — source build 2.3.0-local.2

- All 291 backend tests across 18 suites passed with isolated HA 2026.12.2,
  networking disabled and mocked devices. The French solar-band switch name and
  retiming test also passed on HA 2026.8.1. Hassfest found no invalid integrations.
  Ruff checks, formatting of changed integration Python, and mypy (24 modules) passed.
- TypeScript/build and all 34 Vitest tests passed, including completeness and
  placeholder agreement for 324 keys in five languages. Both built card copies
  match (SHA-256 `76d467efd750b949f083d30c56baedb11a90095b1986f439b17b25f7ba0d6378`).
- All 127 Chromium tests and 20 focused WebKit localisation tests passed with
  one worker per run. Repeat runs resolved resource timeouts during parallel
  execution. Layout checks and review screenshots cover 320×568, 768×1024 and
  1440×1100 in all five languages. These are browser fixtures, not physical devices
  or pixel comparisons against approved reference images.
- Coverage includes changing HA language, explicit preference/Auto, reload,
  same-browser tab updates, user isolation, blocked storage, regular/admin controls,
  open drafts, translated validation, preserving custom names and protocol values,
  and the earlier enforcement/recovery regressions. No live installation was used.

## Local 2.1.0 candidate: selectable setbacks, category ordering and Marketplace

- Climate memberships now have independent `setback` values by default and a
  per-schedule `setback_shared` opt-in. Existing legacy values become independent
  copies at the same temperature. A one-time revision increment invalidates old
  drafts; selected one-off snapshots and pending work retain their captured values.
- Shared pools affect only opted-in memberships. The first opt-in seeds from its
  local value; leaving copies the current shared value. Preference-only changes
  with an unchanged effective temperature preserve failed pending Stops and cursor.
- Away captures the active participant's effective setback, using execution-order
  ties/fallback. Targets persist across calendar changes/restarts. Selected-value
  edits update the target; unrelated independent edits and source deletion do not
  introduce commands. Failed one-off cleanup journals its original Stop even when
  Away overrides physical delivery, so later non-Away recovery uses the right value.
- Category-local `display_order` is independent of the execution array. Editor
  arrows preview a move at the edit box's right edge/title level; Save commits,
  Cancel/storage failures retain saved placement. New rows, category changes,
  hidden/filter rows, boundary disabling and simultaneous-command priority are covered.
- **258 backend tests / 14 suites** passed on isolated HA **2026.8.1**, with combined
  line/branch coverage **96.38%** (existing 95.1% gate retained). HA **2026.11.0**
  regressions passed across the full run and resumed/focused checks after correcting
  optional WebSocket forwarding. All **21 new backend cases** also passed on
  **2026.7.0**, **2026.9.4**, **2026.10.1** and **2026.11.0**.
- Production build and **30 frontend unit tests** passed. All **97 Chromium tests**
  passed; the **8 new interaction/geometry cases** also passed in the supported
  Playwright WebKit container. This is automated coverage, not physical-iPad testing.
  An initial test caught a stale numeric input on sharing opt-in; fixed its Lit
  live-value binding without relaxing the expected adopted pool temperature.
- Ruff, mypy (24 modules) and official hassfest passed. CI's matrix now includes
  HA 2026.11.0. Existing uncommitted compatibility/portability work was preserved.
- README installation/update/removal guidance now leads with built-in
  **Settings → Marketplace** for HA 2026.11+, retains HACS for older versions,
  and explains direct setup on fresh Marketplace installs versus restart on updates.
- Manifest/card/outer-loader versions are aligned at **2.1.0**. Production
  deployment is recorded below; no live-device tests or GitHub publication were
  performed for this feature request.
- Final package preflight: relative documentation links resolve; two package builds
  produced the same **71-file** ZIP, with safe unique paths, byte-identical bundled
  card assets and both new backend modules.
  `git diff --check` passed. The archive is a local unpublished candidate.
- Read-only production preflight on 2026-11-17: HA **2026.11.0** is RUNNING,
  Scheduling Manager **2.0.2** is loaded, saved revision **160** has **8 schedules,
  9 sub-schedules and 13 bands**, and all **39 native entities** are available
  across **18 devices**. Away is off and no commands are applying. All four
  card/loader/legacy-forwarder HTTP routes returned 200. Installed-file comparison
  found only the documented `2.0.2-local-oneoff-22799084` loader outside the known
  release file contents. The candidate differs in 10 installed files and adds
  3 files. The existing custom HA image/config mount were verified; activation
  was subsequently approved and completed as recorded below.

### Approved production deployment — 2026-11-17

- User explicitly approved local deployment and one restart. Installed only the
  10 differing integration files, 3 new files and both legacy `/local/` forwarders.
  All installed integration files now match the 2.1.0 candidate byte-for-byte.
  Preserved the existing custom HA image and config bind mount.
- HA's supported configuration check returned valid with no errors or warnings.
  Submitted one `homeassistant.restart` request at **22:17:36 UTC**. The WebSocket
  closed before the service response; observed connection refusal during shutdown
  and subsequent RUNNING recovery with the integration loaded. No second restart
  request was sent.
- Revision advanced **160 → 161** for the independent-copy migration. All **11
  climate memberships** retain their previous effective setback with sharing off.
  Removing only the new membership/display metadata and revision increment yields
  the exact pre-deployment model SHA-256. Thus schedule content, execution-array
  order, original category display placement and captured one-off data are retained:
  **8 schedules, 9 sub-schedules, 13 bands**.
- All **39 native entities** are available and all **18 device records** remain
  pre-existing (registry creation timestamps predate the restart). No commands are
  applying; command status is empty and no storage error is reported.
- Root HTML registers the outer loader as **`?v=2.1.0`**. Card, loader and both
  updated legacy forwarders return HTTP 200. Served card and loader hashes match
  the candidate; card SHA-256:
  `a8125cc47c69ed327c8d2fb7d76e2bf3f13b73a42cbb9bdded3eb925dd92348d`.
- Logs since the restart request contain only HA's standard custom-integration
  warning for Scheduling Manager; no scheduler errors, blocking-call reports or
  unhandled-task warnings were found. Next: refresh the dashboard and confirm the
  sharing controls and ordering arrows in normal use, including the iPad.

## HA 2026.11.0 compatibility verification — 2026-11-06

- All **237 tests across 13 backend suites passed** against the real
  `ghcr.io/home-assistant/home-assistant:2026.11.0` image, with networking disabled,
  a read-only repository mount, temporary HA configurations and mocked devices.
- Includes config-entry setup/unload/reload, migration and registry identity,
  scheduled climate/state actions, one-off execution and recovery, timed Away,
  timezone/DST/solar behaviour, API permissions and persistence failures.
- The suite includes both frontend registration/payload checks and the HACS-only
  installation test, which serves the bundled loader/card through HA's HTTP API
  without manual resources or `/config/www` files.
- Only test infrastructure needed adjustment: initialize config entries before
  entity-registry loading, initialize HA's frame helper in lifecycle fixtures,
  and expect HA 2026.11's device-prefixed legacy `friendly_name`. The migration
  regression still verifies the exact stored custom name, icon and entity ID.
  No integration runtime code or production files were changed.
- Cold timezone/Astral loading and runtime audit passed without integration loop
  I/O, integration warnings or blocking-call reports. The separate real-climate
  service fixture emits deprecation notices for its mock's old temperature
  attributes; these attributes belong to the test device, not the scheduler.
- Focused HA 2026.10.1 cold-start and registry-migration regressions also passed
  after the fixture changes. This was a local compatibility run, not a new CI
  matrix run, coverage measurement or release. Subsequent frontend verification
  is recorded next.

### Browser and tablet follow-up — 2026-11-06

- Production build and all **26 frontend unit tests** passed. The complete mocked
  dashboard suite passed **89/89 in Chromium**.
- Ran the complete suite in WebKit using the supported Playwright **v1.56.0-noble**
  Docker image: **86 passed, 3 explicitly skipped**. The three native swipe/drag
  tests require Chromium's CDP touch injection, unavailable in Playwright WebKit;
  all three passed in Chromium. WebKit touch taps, popup editing, previews,
  reconnect recovery and one-off badge geometry all passed.
- A WebKit protocol issue reported SVG text's bounding box at the enclosing SVG
  origin. Confirmed that in-page `getBoundingClientRect()` and screenshots show
  the correct location, then used that API for both rectangles in the existing
  label/badge geometry assertion. The relative-position requirement is unchanged.
  All five affected native-touch/styling cases passed again in Chromium.
- Also loaded the actual HA **2026.11.0 frontend** and automatically registered
  **v2.0.5** card in a disposable HA container, onboarded through supported APIs.
  Used an emulated iPad with mock schedule/API data mounted in an isolated DOM
  container after real HA frontend bootstrap. Both Chromium and WebKit passed
  active/preview badge geometry, touch editing, popup containment, Cancel without
  writes and no page-wide overflow at **768×1024** and **1024×768**. No page errors;
  maximum measured icon-centre offset was **0.0000153 CSS pixels**. Portrait and
  landscape WebKit preview/popup screenshots were visually reviewed.
- The HA test configuration omitted discovery/default_config and contained no
  real devices or production credentials. Removed the disposable HA container,
  its memory-backed configuration and temporary test credentials afterward.
  Production was not restarted or changed.
- These checks cover automated WebKit rendering, not a physical iPad's particular
  iPadOS/app version or cached bundle. Actual-device confirmation remains: open
  Scheduling Manager in the iPad HA app, check the one-off badge in both
  orientations, open/cancel a time-band popup and verify touch scrolling/dragging
  on a disposable schedule before relying on those gestures. No product code
  changes, commit/push or release were required for this follow-up.

## Release 2.0.5: centred one-off badge artwork on iPad

- Replaced the badge's HTML `ha-icon`/SVG `foreignObject` and CSS scaling with
  a native calendar-clock SVG path. The artwork's actual bounds are centred in
  the circle for both active and preview one-off bands.
- Production frontend build, all **26 unit tests** and all **89 browser tests**
  passed, including artwork geometry at 768px and 1024px viewport widths.
- Both frontend registration/payload checks and the HACS-only installation/
  served-card lifecycle test passed in an isolated HA 2026.10.1 container with
  networking disabled and no production configuration or physical devices.
- Integration/card versions and both loader cache keys are **2.0.5**. The SVG
  asset attribution/license is included in root and installed third-party notices.
- Local HTTP deployment of the fix was verified in the actual HA frontend using
  Chromium: zero horizontal/vertical offset. Direct iPad/WebKit visual confirmation
  remains a user-device check; WebKit automation is unavailable on this host.
- See [release and update instructions](docs/RELEASE_2.0.5.md).

## Release 2.0.4: trimmed normal and HiDPI brand icons

- Regenerated the original calendar/timeline icon without empty outer rows or
  columns and added `brand/icon@2x.png`. Normal/HiDPI sizes are exactly 256×256 and
  512×512, with transparent backgrounds and lossless Adam7-interlaced PNG encoding.
- Independent Pillow verification checks PNG integrity, dimensions, transparency,
  full-canvas alpha bounds, matching normal/HiDPI artwork and deterministic
  generation. File sizes are 1,700 and 4,217 bytes respectively.
- Icons are shipped through the custom integration's local `brand/` directory.
  The release does not submit a new legacy central-brand entry or change scheduler
  behaviour. Integration/card version and loader cache keys are **2.0.4**.
- Local production frontend build, all **26 unit tests**, both focused HA frontend
  registration/payload checks and generator lint passed. Full release CI covers
  the supported four-version HA matrix, frontend, HACS and hassfest.

## Release 2.0.3: HACS installation and README presentation

- Packages the README changes already on main: search in HACS's default catalogue
  first, custom-repository fallback instructions, a 20% smaller right-aligned
  coffee button, and the Open in HACS shortcut below the main installation steps.
- HACS loads the README from the installed/latest release rather than necessarily
  from main. Publishing this patch makes those changes available in release-specific
  documentation without changing the existing v2.0.2 tag.
- Integration/card versions and loader cache keys are aligned at **2.0.3**.
  Scheduler logic and the built card payload are unchanged from **2.0.2**.
- Production frontend build and all **26 unit tests** passed. The two focused HA
  frontend registration/payload checks and the HACS-only installation/served-card
  check passed in an isolated HA 2026.10.1 container with networking disabled.
  The release's full GitHub CI matrix runs before publication.

## Release 2.0.2: async timezone loading and durable timeout failures (2026-10-24)

- Addressed the review finding by resolving HA's configured timezone with
  `await dt_util.async_get_time_zone(...)`, retaining the object and passing it
  through scheduling, one-off, activity, solar and local-deadline helpers. No
  integration module constructs `ZoneInfo` directly. Timezone cutover retains
  serialized persistence; superseded resolutions and failed writes cannot replace
  the active resolved timezone with inconsistent state.
- Astral is loaded through HA's async import helper before first-use solar work.
  A fresh-process audit checks actual native file-open/directory events, including
  cold timezone files and Astral modules. Startup, Save, reads, local deadlines and
  timezone changes produced no integration loop I/O, integration warnings/errors
  or HA blocking-call reports in this audit on all four supported HA versions.
- Empty exception messages now remain failures with fallback text. A timed-out
  one-off Stop stays pending across restart and completes on service recovery
  without repeating Start. Empty-message storage failures remain visible too.
- **237 backend tests across 13 suites passed** in isolated network-disabled
  containers on HA **2026.7.0**, **2026.8.1**, **2026.9.4** and **2026.10.1**.
  Combined line/branch coverage on HA 2026.8.1 is **96.29%**, above the unchanged
  **95.1%** gate. The subprocess-only cold-cache test runs outside the parent
  coverage wrapper, avoiding misleading no-data warnings.
- Ruff, all ten selected formatting checks, mypy across all 22 integration modules
  and pinned official hassfest passed (one integration, zero invalid integrations).
  Updated stale standards/device-checklist documentation and the benchmark's
  timezone inputs.
- Integration/card versions are aligned at **2.0.2**. The release also includes
  the dashboard reconnect/startup recovery and touch-popup fixes already on main.
  Both the registered outer-loader URL and its inner import use the new version
  so clients can pick up the release without retaining the old loader URL.
- The 2.0.2 production frontend build, **26 unit tests**, all **88 Chromium tests**
  and the isolated HACS-only installation/served-card check passed. Ruff, selected
  formatting, mypy and pinned hassfest were rechecked after the version bump.
- Publication and renewed review were subsequently authorised. No production
  installation or HA restart is part of this release preparation.

## Release 2.0.1: native activity/Away device visibility

- Read-only inspection found eight enabled activity sensors and the enabled Away
  switch without device associations. Schedule devices therefore showed only
  their Disabled control.
- Activity sensors now attach to their schedule device as **Active**, retaining
  their existing entity IDs and unique IDs. Away attaches to a separate
  **Scheduling Manager** service device. User entity names/icons/labels are retained.
- Seven focused HA checks passed, covering existing-entity attachment, activity
  state, translated Away naming, hierarchy upgrades, cleanup, domain migration and
  HA 2026.7 compatibility. Ruff, selected formatting, mypy and hassfest passed.
- Installed four targeted backend/translation files and performed one explicitly
  authorised restart. HA 2026.10.1 loaded cleanly at saved revision **134**.
  The model and all **43 entity-registry identities/customisations** were preserved.
  All eight activity sensors now share their schedule's device with Disabled;
  Away is on the new manager device, for **19 devices** total. Existing device
  identities/customisations were retained, native states match scheduler state,
  and no scheduler errors were reported. No physical-device tests were performed.

## Release 2.0.0: canonical naming and 1.x migration

- Canonical integration folder, domain, actions, WebSocket namespace, Store and
  entity unique-ID prefix now use `scheduling_manager`. Away uses
  `switch.scheduling_manager_away`. The old card tag, alias file and static route
  are removed; old-name handling is isolated to migration code/tests/upgrade docs.
- **230 backend tests across 12 suites** passed in isolated network-disabled
  containers on HA **2026.7.0**, **2026.8.1**, **2026.9.4** and **2026.10.1**.
  This includes **16 real HA migration cases**: live unload, native child-device
  recreation, identity/customisation preservation, pending/unavailable work,
  selected one-off progress, collisions, missing old package, orphaned data,
  interrupted Store/registry/cleanup writes, and restart-gated retirement.
- Combined line/branch coverage on HA 2026.8.1: **96.26%**, retaining the existing
  95.1% gate. The migration leaves a small completion receipt for idempotent cleanup.
- Frontend production build, **26 unit tests** and **84 Chromium tests** passed,
  including canonical-only registration and inherited disabled-band styling.
  Ruff lint, selected formatting, mypy and official hassfest passed.
- The handover keeps the old entry stopped and retains its Store until a
  verification restart commits HA's delayed entity/device registry writes.
  Native device IDs are recreated using supported APIs; schedule UUIDs and
  HA entity-registry identities are retained. User metadata added after initial
  handover is preserved across verification.
- Deployed locally with exactly **two explicitly authorised restarts**. HA
  **2026.10.1** is RUNNING with only `scheduling_manager` loaded. Saved model and
  revision **132** were preserved. All **43 entity-registry identities**, entity
  customisations and **18 devices' customisations** transferred; device hierarchy
  IDs were recreated as documented. All **34 Disabled controls** remain available.
- Away is now `switch.scheduling_manager_away`. The old config entry and verified
  obsolete integration folder were retired; its frontend route returns 404 and
  only the new action namespace is registered. Served frontend bytes match the
  build, production configuration validation is valid, migration notices cleared,
  and scheduler storage/device/log errors are zero.
- All four storage dashboards were inspected through supported APIs; none needed
  a legacy card-type rewrite, and no dashboard/resources were changed. Verification
  did not test physical devices. No direct HA storage/database edits, deployment
   backups or HACS-submission changes were made for this migration.

## Release 1.12.0: one-offs, sub-schedule controls and documentation

- Release-candidate backend validation on isolated HA **2026.8.1** passed all
  **214 tests across 11 suites**, including 32 one-off cases. Combined
  line/branch coverage is **96.47%**, above the unchanged 95.1% gate.
- Production frontend build, **26 unit tests** and all **82 Chromium tests**
  passed with matching integration/card version **1.12.0**.
- Ruff lint, all ten repository-selected formatting checks, gradual mypy and
  official hassfest passed (one valid integration, zero invalid).
- Documentation link checks passed. The manual-install ZIP contains 65 files,
  including all public guides and seven supplied screenshots, with safe paths,
  valid CRCs and byte-identical payloads. Repeated packaging produced identical
  ZIP bytes; no local HA configuration, caches or installation records are included.
- The README is condensed into installation, quick-start and feature essentials.
  Detailed guidance is in `docs/USER_GUIDE.md`, `docs/ONE_OFF_BANDS.md` and
  `docs/DEVELOPMENT.md`. All seven updated documentation images are the
  maintainer-supplied originals, including native parent/child device grouping.
- Existing local deployment checks are recorded below. Publication changes do
  not restart or alter the running production installation.

## One-off manual deletion and time editing (2026-10-23)

- Removed the selected-occurrence deletion and time-edit restrictions. Manual
  deletion cancels remaining work without device commands, including a failed
  Stop. Time edits keep the same cycle, preserve Start history and captured
  actions, and move Stop on the selected date. Overdue edited Stops execute on
  Save. The popup, keyboard and pointer timeline editors support time changes.
- **32 one-off backend tests**, **52 backend regressions**, **33 band tests**
  and **16 sub-schedule tests** passed on isolated HA 2026.10.1. New cases cover
  deleting running/failed bands, containing schedule/sub-schedule deletion,
  extended/overdue Stop edits, stale retry cancellation, failed persistence,
  restart recovery and unrelated same-boundary commands.
- Production frontend build, **26 unit tests**, **5 focused Chromium tests**,
  Ruff and mypy passed. No broad compatibility matrix was repeated for this fix.
- Installed three targeted integration files and performed one explicitly
  authorised restart. HA 2026.10.1 loaded cleanly; revision **125**, the complete
  saved model (including the running one-off), all **43 entities**, **34 controls**,
  user customisations and dashboard resources were preserved. All **50 alias
  reads** passed, served frontend matched the build, and scheduler errors were
  zero. No physical-device test or direct storage edit was performed.

## One-off partial-interval and timeline follow-up (2026-10-23)

- Read-only inspection explained the reported retained band: 21:05–21:15 was
  saved at 21:11:29 and the initial full-interval rule selected the following day.
  The user approved immediate Start when saving inside an eligible interval.
- Implemented immediate partial execution and durable recovery of previously
  waiting partial intervals. Elapsed recovery sends final Stop only, without
  replaying Start. Saving after Stop still waits for the next selected day;
  creation under a disabled/Away gate does not invent a partial resume.
- Replaced visible timeline One-off labels/details with red band and marker
  outlines, including read-only previews. Popup status/details remain available.
- **24 focused backend tests** passed; five focused Chromium cases passed
  (four on the first pass, the preview case after fixing CSS specificity).
  Production build and Ruff lint passed. Broad suites were not repeated.
- Deployed the two changed integration files after explicit permission and one
  restart. HA 2026.10.1 loaded cleanly at revision **120**, with all **43 entities**
  and **34 controls** preserved and no scheduler errors. Served bundle matched.
  The reported waiting band was already absent at deployment preflight; no
  production one-off or physical-device test was created to replace it.

## Local one-off time-band development (2026-10-23)

- All **203 backend tests across 11 suites** passed on HA **2026.7.0**,
  **2026.8.1**, **2026.9.4** and **2026.10.1**, using isolated network-disabled
  containers and mocked devices. This includes 21 dedicated one-off cases and
  native-switch exclusion/reload coverage.
- Covered shared weekdays, after-Start creation, exact boundaries, partial and
  long downtime, failed Start/Stop, multi-entity acknowledgement, stale drafts,
  immutable type, parent/sub-schedule/Away interruption, frozen actions,
  persistence/deletion failures, supersession, solar changes, DST and midnight.
  True overnight definitions remain rejected.
- Combined line/branch coverage on HA 2026.8.1: **96.53%**, retaining the existing
  95.1% gate. Frontend production build and **26 unit tests** passed.
- **81 Chromium tests passed**, including four new one-off popup, frozen editor,
  deletion/conflict and failed-save cases; the four focused cases passed again
  after final frontend adjustments.
- Ruff lint, gradual mypy and official hassfest passed (one valid integration,
  zero invalid).
- Deployed seven targeted integration files locally after explicit restart
  authorisation, with exactly one production restart. HA **2026.10.1** loaded
  successfully. Saved model/revision **117**, all **43 native entities**, their
  identities/customisations, **34 existing controls**, and Lovelace resources
  were preserved. All **50 alias reads** passed; served assets matched the
  installed build. No scheduler storage/device/log errors were reported.
  Verification used read-only production checks; no physical-device tests,
  deployment backups, direct storage edits, commits or publication occurred.
- Functional behaviour and delivery limitations are documented in
  `docs/ONE_OFF_BANDS.md`.

## Local development phase after 1.11.0: sub-schedule controls (2026-10-23)

- **181 backend tests across 10 suites passed** in isolated, network-disabled
  containers on HA **2026.7.0**, **2026.8.1** and **2026.10.1**. Combined
  line/branch coverage on 2026.8.1: **96.23%** (existing 95.1% gate retained).
- **16 focused sub-schedule cases** cover permanent/timed gates, active/inactive
  re-enable, parent/band independence, Away inclusion/exclusion, offline expiry,
  restart idempotence, stale callbacks/revision conflicts, failed persistence,
  metadata-only edits, overlapping schedules/solar bands, midnight and both UK
  DST boundaries. Equivalent ISO timestamps retain an unchanged expired deadline.
- Real HA lifecycle checks verify legacy UUID entity-registry migration with
  unchanged entity IDs and user names/icons, native sub-schedule switch semantics,
  rename/time-edit identity, reload, orphan cleanup and sub-schedule deletion.
  Native child registration also passed on **2026.9.4**; 2026.7/2026.8 flat-device
  fallback and 2026.10 native-child behaviour passed the full lifecycle suites.
- Old On/Off, new Start/Stop and immutable UUID paths are covered for reads and
  writes; administrator restrictions and entity-read filtering cover all levels.
- Frontend production build and **24 unit tests passed**. **75 Chromium browser
  tests passed**, including modal operation, draft isolation, Apply/Save/Cancel,
  disabled-day black/white/red styling in edit/view mode, refresh and timed expiry.
  An initial browser failure exposed a view-mode CSS cascade issue, now fixed.
- Ruff lint, repository-selected formatting, gradual mypy and official hassfest
  passed (one valid integration, zero invalid). Device-free HA configuration
  validation passed on **2026.7.0** and **2026.10.1**. The existing production
  configuration also returned `valid` through HA's supported check-config API.
- Packaging passed: deterministic ZIP bytes on repeated builds, CRC checks,
  safe relative paths, byte-identical bundled card and exclusion of HA storage
  and Python caches. ZIPs were built in disposable container tmpfs; published
  artifacts were not overwritten. `git diff --check` passed.
- Read-only production preflight found **8 schedules, 10 sub-schedules, 16 bands,
  24 existing Disabled controls and 33 native integration entities**, loaded without
  scheduler storage/device errors. In-memory validation with the candidate code
  preserved the production model exactly. The candidate adds exactly 10 switches
  (one per sub-schedule), for 34 Disabled controls, grouped into 18 devices.
- Installed source matched the repository baseline except three version-label
  files still declaring 1.10.0. The running frontend resource matched the installed
  bundle. This agrees with the earlier pre-release-label deployment noted below.
- **Deployed locally following explicit restart authorisation:** installed 13
  changed integration files and performed one restart of `homeassistant`.
  HA **2026.10.1** returned to `RUNNING`, with the integration `loaded`.
  All **8 schedules, 10 sub-schedules and 16 bands** remained identical at revision
  **111**. All **33 existing entity identities and user customisations** were
  preserved; there are now **43 native entities**, including **34 Disabled
  controls**, grouped into **8 schedule devices and 10 native child devices**.
  Every band switch belongs to its corresponding sub-schedule child device.
  All **50 read-only immutable/legacy-path checks** passed, native switch states
  and attributes matched the API, and served card/loader bytes matched the build.
  The frontend module was registered, user Lovelace resources were unchanged,
  pending application was false, and no scheduler storage/device or log errors
  were reported on initial and follow-up checks. Verification did not toggle
  physical devices. No backups, direct HA storage edits, GitHub publication or
  commits were made.
- Existing daily-band semantics are preserved: a fixed band cannot wrap midnight;
  overnight schedules use adjacent daily bands. Persisted `end_*` and WebSocket
  `end` values remain compatible while display labels use Start/Stop.

## Integration/card 1.11.0: programmatic schedule and band controls

- All **nine backend suites** passed on isolated HA **2026.8.1** and **2026.10.1**.
  Combined line/branch coverage on 2026.8.1: **96.33%**. Ruff, changed-module
  formatting, gradual mypy and official hassfest passed.
- **12 path/control cases** cover exact paths, normalization and collisions,
  solar/unnamed fallbacks, parent-effective versus own disabled flags, unchanged
  band preferences across parent toggles, deadline cancellation, active starts,
  idempotence, invalid paths/values, renamed paths, persistence failure and boolean
  action responses.
- **Four real HA lifecycle cases** verify native switch/action operation,
  permissions and filtered reads, entity identity through rename/time edits,
  registry cleanup on deletion, reload behaviour and exclusion of manager-owned
  controls from writable scheduling targets.
- Tests use temporary configurations, mocked devices and network-disabled
  containers. No physical devices were used to verify write behaviour.
- Local deployment on HA **2026.10.1** passed configuration validation and startup
  checks. The saved scheduler model was unchanged, native Disabled switches
  matched the boolean path API, and no scheduler storage/device errors were
  reported. Production verification used reads rather than toggling real devices.
- The same runtime behaviour was deployed locally before release version labels
  were applied. Release checks and the supported HA-version matrix run through
  the repository's GitHub Actions workflow.
- Release-version checks passed: production frontend build, **23 unit tests**,
  **72 Chromium browser tests**, path/control tests, native control/action and
  HACS-only installation regressions, Ruff, formatting, gradual mypy and official
  hassfest (one valid integration, zero invalid).

## Integration/card 1.10.0: individual band controls

- Frontend production build, **23 unit tests** and **72 Chromium browser tests**
  passed. Band status now uses the dropdown, Apply and Save, with no separate
  Enable button. The band popup has shorter help text and no timezone label.
- All **eight backend suites** passed on isolated HA **2026.8.1** and
  **2026.10.1**, including **33 focused band cases**. Combined line/branch
  coverage on 2026.8.1: **96.33%**.
- Save-time tests verify active-only resumption with the newly saved settings,
  inactive bands, schedule/Away gates, state actions, storage-failure atomicity,
  exact start/expiry boundaries, and no duplicate start after processed expiry.
  Browser cases verify no writes before Save, Cancel, failed/stale Save retention,
  combined time/status edits and absence of the removed button/timezone text.
- Verification uses isolated HA configurations and mocked devices, plus a
  synthetic browser dashboard. Physical devices were not exercised.
- Release-version checks passed: Ruff, configured formatting, gradual mypy,
  official hassfest (one valid integration, zero invalid), and the HACS-only
  bundled-card serving/lifecycle regression. All 47 manual-install ZIP entries
  matched the reviewed source files, with the versioned 1.10.0 loader included.
- Additional band cases cover permanent/timed disable persistence, inactive and
  unassigned weekdays, solar/DST handling, independent schedule/Away gates,
  downtime coalescing and durable delivery. Older schedules default to enabled
  bands without changing storage/schema version 1.
- The same scheduling/UI behaviour was installed in the maintainer's HA
  **2026.10.1** instance before release version labels were applied. Configuration
  validation passed, the integration loaded after restart, the saved model was
  unchanged and the served card matched the tested build. Deployment verification
  did not exercise manual physical-device actions or inspect a live dashboard.

## Card-picker startup fix · backend 1.9.4 / card 1.9.19

- Reproduced the reported missing custom element with HA frontend **20260930.3**:
  its scoped-registry bootstrap replaces the registry after an early card import.
  The card-picker metadata survived but the element definition did not.
- A small loader now waits for `home-assistant` before importing the card and Lit.
  This ensures registration happens in HA's final custom-element registry.
- Production build, **20 unit tests**, **66 browser tests**, targeted frontend
  backend/lifecycle checks, Ruff, formatting, gradual mypy and hassfest passed.
  The new browser regression verifies that the bundle is not requested before
  HA's frontend is defined and becomes available afterwards.

## HACS single-download packaging · backend 1.9.3 / card 1.9.18

- All **seven backend suites** passed on isolated HA **2026.8.1**, with
  **96.11% combined line/branch coverage** and **100%** for the new frontend
  registration module. Ruff, changed-module formatting and gradual mypy passed.
- Production frontend build, **20 unit tests** and **65 browser tests** passed.
  The new browser regression loads the bundle through two URLs and checks
  custom-element stability, the legacy alias and a single card-picker entry.
- The integration-only install test serves the actual bundled JavaScript over
  HTTP without `/config/www` or manual resource configuration. It verifies the
  route alias, unload/reload, deletion, preserved Away state and retention of
  unrelated frontend modules. A real YAML-dashboard test verifies its resources
  are unchanged. Registration/removal is tested for idempotence.
- Official hassfest: **one valid integration, zero invalid**.
- The complete application, icon and notices are inside the integration
  directory. CI checks that rebuilding does not change the committed payload.
- After the maintainer made the repository public, **HACS repository validation
  passed** in [the first public validation run](https://github.com/flatsheep/scheduling-manager/actions/runs/39483958924/job/118839451544).
  Actual end-user HACS download and card-picker installation remain an
  acceptance check; repository validation is not a claim of a live deployment
  or inclusion in HACS's default catalogue.

## GitHub preparation · backend 1.9.2 / card 1.9.17

- All six backend suites passed on the isolated `hsm-dev:2026.8.1` image;
  combined line/branch coverage **96.06%**. Ruff and gradual mypy passed.
- Frontend production build, **20 unit tests** and **64 Chromium browser tests**
  passed. Browser data is synthetic and never contacts HA.
- Official hassfest: **one valid integration, zero invalid**.
- The reviewed repository export excludes local installation records, artifact
  images/JSON, backups, caches, crash dumps and HA configuration/history.
- These are local results. The complete HA version matrix and GitHub Actions
  results must be checked separately; no HACS acceptance is claimed.

## Current: backend 1.9.2 / card 1.9.14 · responsive Enable/Disable

Compact verification: **nine focused backend cases**, **one focused Enable/Disable browser test**, production build, Ruff, changed formatter check and gradual mypy passed. New cases verify already-setback no-op toggles, active target application, changed-target setback, durable response before slow delivery and restart preservation. Full matrices/coverage were not rerun.

## Current: integration/card 1.9.1 · Away suspension and responsiveness

Compact verification only: **seven focused timed-Away/suspension tests**, **three focused browser tests**, production build, Ruff and gradual mypy passed. Cases cover no repeated setbacks during Away, already-setback skipping, inactive exit without historical target restoration, active-only target resume, expired restart catch-up, atomic failure, deferred response after persistence/before slow devices, popup feedback and date/time handling. Full matrices/coverage were not rerun at the user's request.

## Previous: persistent timed Away

## Integration/card 1.9.0 · persistent timed Away

At the user's request, verification was kept compact: production build, **three focused browser tests**, **five focused timed-Away backend tests** and **two existing Away regression checks** passed. Backend cases cover restart before/after expiry, late normal climate/state catch-up, timer rescheduling without actions/history reset, manual cancellation, storage-failure atomicity/backoff, future-date validation, HA timezone/DST interpretation and revision conflicts. Browser cases cover Cancel without writes, indefinite Away, immediate off, date/time in a different phone timezone, saved return display/reload and draft retention.

Ruff, changed-module formatter checks and gradual mypy pass. Full browser/backend matrices and coverage were **not rerun** for 1.9.0; historical full-suite results below apply to the versions named. No live Away/device actions were used as tests.

## Historical verification

## Current: integration/card 1.8.0 · organization and filters

- **100 backend tests** pass on HA **2026.7.0**, **2026.8.1** and **2026.9.4**. Combined coverage: **96.80%**, including **100%** of the new location presentation module. Registry lookup tests use representative records; registry notification and activity tests run against isolated HA instances.
- **20 frontend unit tests**, **58 browser tests** and production build pass. New coverage exercises combined category/Area/Floor/activity filters, same-entity Area/Floor matching, empty group removal, stored-order grouping, active counts and tint, header/keyboard/Hide all/Show all toggles, shared-time geometry, draft retention and six-entry scrolling with desktop/phone controls, keyboard and emulated touch.
- Backend tests cover entity override/device inheritance, missing metadata, read-permission filtering, registry-only notification without revision/runtime mutation, Away exclusions, enabled-but-outside-band status, DST folds and collapsed solar bands. Previewing does not affect running counts.
- Ruff, gradual mypy (15 integration modules), formatter checks and official hassfest passed. Source metadata is read-only; mock interaction tests perform no real device actions.

## Historical: standards alignment

## Integration/card 1.7.0 · HA standards alignment

- **96 backend tests passed** on HA **2026.7.0**, exact running **2026.8.1** image and **2026.9.4**, using the checked isolated runner (`tools/check_backend.py`).
- Combined statement/branch coverage on the 2026.8.1 dev image: **96.74%**; statement coverage **97.47%**, branch coverage **94.35%**. Every integration module exceeds 95% combined coverage; config flow, lifecycle, runtime lookup, diagnostics and WebSocket API each measure **100%**. CI enforces a 95.1% combined minimum.
- **18 unit tests / 53 browser tests / production build passed** for frontend 1.7.0, whose scheduling/editor behaviour is unchanged.
- Official **hassfest: 1 valid integration, 0 invalid**. Ruff correctness lint passes; formatter checks pass for six modernized lifecycle/API modules. Gradual mypy checking passes for **14 integration source files**. This is not a strict-typing or official quality-tier claim.
- Added real-HA coverage for typed runtime ownership, no-poll translated entity naming, permanent Repairs failures versus transient retries, setup cancellation/platform rollback, refused unloading, recursive diagnostics redaction, unloaded API handling, permission-aware API handlers, subscriptions across reload and translated Away service exceptions. Completed switch actions publish their committed entity state before returning.
- Test cleanup and process isolation address the native `orjson.Fragment`/CPython 3.14 fixture-finalization fault identified with a debugger. No assertion, failed exit or segfault is bypassed; all 96 cases run. Production HA libraries were not changed. Details and remaining publication work are in [HA_STANDARDS.md](HA_STANDARDS.md).

The GitHub workflow is supplied for future publication; no remote CI execution is claimed without a repository remote.

## Previous: review remediation

## Integration 1.6.4 / card 1.6.25 · 7 October 2026

| Suite | Result |
|---|---|
| Backend, exact live HA 2026.8.1 image, isolated/no network | **84 passed** |
| Backend, HA 2026.7.0 | **84 passed** |
| Backend, HA 2026.9.4 | **84 passed** |
| Frontend unit tests | **18 passed** |
| Full Chromium browser suite, current built module | **53 passed** |
| TypeScript check / production build | Passed |
| Five additional isolated audit probes that reproduced review findings | **5 passed** after fixes |

New coverage verifies metadata-only sub-schedule naming preserves pending commands/Away restoration; unrelated overdue events survive atomic Save/delete cutovers; exact-boundary/shared-entity order is retained; name validation/trim/removal; direct dispatch capability lookups; durable cache pruning; notification coalescing; unavailable states with missing attributes preserve pending work; and automatic registry renames update the entity index/cache.

Browser coverage now targets the current five-minute hour/minute selectors, cog, Away included/excluded labels, section Delete placement, all-day badges and mixed fixed/solar dragging. Added tests cover optional-name Save/Cancel/clear, linked-day highlights, chooser pause/revert, background/current-day dismissal, long-name dropdown bounds at 320/390/1600px, no preview reflow (including named No Schedule), defensive malformed-name rendering and zero redraws for unrelated HA updates.

The reproducible synthetic benchmark is `tools/benchmark_scheduler.py`. With 1,301 synthetic HA states, simultaneous mock dispatch with memory-backed storage measured **2.3 / 48.9 / 915.6 ms** for 2 / 20 / 100 scheduled entities, versus review baselines of about **28 / 255 / 1,950 ms**. Dispatch performed **zero full-HA scans**, using 4 / 40 / 200 direct entity reads. Durable acknowledgements intentionally remain N+1 writes per N-command batch to preserve crash behaviour. Disk timings remained highly variable, including an approximately 18-second outlier; these are temporary-container filesystem timings, not production device latency.

All behaviour tests used mock devices. Live verification was read-only; no schedule/Away/Enable controls were exercised.

## Historical verification records

Card **1.6.6** updates fixed-band drag/keyboard limits to use resolved solar neighbours and inward five-minute snapping. Build, **18 unit tests** and **5 targeted browser tests** passed, covering both solar boundaries, unchanged solar markers, ordinary drag/keyboard limits and solar drag lock. Full browser results below apply to 1.6.5; backend is unchanged.

Scheduling Manager integration **1.6.3** / card **1.6.5**, tested on **7 October 2026**. Card updates are frontend-only; backend results remain applicable.

| Suite | Runtime | Result |
|---|---|---|
| Python validation, events, runtime and integration lifecycle | Home Assistant **2026.7.0**, official release image | **75 tests passed** |
| Same Python suite before live update | Home Assistant **2026.8.1**, exact running instance image in an isolated container | **75 tests passed** |
| Same Python suite | Home Assistant **2026.9.4**, official release image (current stable at implementation start) | **75 tests passed** |
| Frontend draft/time/category/dynamic validation | Vitest **4.1.11**, Node **20.19.4** | **17 tests passed** |
| Built module browser interactions | Playwright **1.56.0**, Chromium **141.0.7390.37** | **46 tests passed** |
| TypeScript check and production module build | TypeScript **5.9.3**, esbuild **0.25.11** | Passed |

## What was verified

- Backend decimal increments 0.1 / 0.5 / 1, limits, finite values, explicit units and unit conversion; unsupported range-only flags; cached unavailable capabilities.
- Nonempty section names/entities/days/bands, shared/set-per-section settings, disjoint weekdays, seven sub-schedules, ten bands, adjacent endpoints and cross-section overlaps.
- Pure DST compilation for Europe/London spring gaps/autumn folds and Asia/Kolkata (no DST); midnight origin-date keys and explicit end-before-start comparator; bounded long-downtime compilation.
- Last command wins between sections; temperature-only action payloads; manual targets persist until next event; repeated scheduler values still issue commands.
- No synthetic midnight command; real 1440 endpoints fire; Save inside a band does not replay a start; exact commit-boundary events run only when unprocessed.
- Dispatch delays that cross a subsequent endpoint rearm overdue work immediately instead of losing that boundary.
- Atomic pre-commit storage failure, optimistic revision rejection and queued stale-generation callback invalidation after deletion.
- Away idempotence, logical history, restart/exit, immediate setback for newly saved entities; unavailable newest-pending recovery without blocking healthy entities; manual changes/removal cancel pending failures.
- Restart preserves manual state with no missed endpoint; missed events coalesce; two successive restarts after unsupported HVAC-mode changes still load; removal can clean unsupported unused settings.
- Registry identity renames; timezone changes establish a cutover without commands; configured °C→°F changes convert safely.
- **Real HA config-entry loading**, platform forwarding, switch setup/turn-on/admin permission checks, WebSocket registration and unload; config-flow creation and single-instance abort.
- **Real HA ClimateEntity/service helper** with a mock thermostat verifies the actual service API and native/service-unit conversions.
- **Real HA Store** persists/reloads Away and rejects malformed JSON/envelopes without replacing/renaming the original.
- Frontend new section remains unsaved/incomplete without writes; draft isolation, retained storage-failure/conflict drafts, Cancel and pending whole-section deletion.
- Actual browser hold, movement cancellation, double-click Yes/No deletion, exact midnight editing, keyboard adjustment, pointer dragging clamps, short-gap explicit duration form, numbered popup and owned/released weekdays.
- Chromium touch-scrolling emulation does not create/drag/delete a band; desktop 1600px and phone 390px screenshots; phone has no page-wide overflow.
- Away preserves the draft and global view state; read-only controls are disabled. Backend independently checks permissions.
- Persistent enable/disable: immediate setbacks on disable, per-entity active targets or setback on enable, disabled event suppression, stale callback cancellation, idempotence, restart, No Schedule enable, failed pending replacement, last-command-wins and Away precedence/exit.
- Enable flag defaults to true for legacy sections and rejects non-booleans. Section Save cannot bypass immediate toggle semantics; storage failures/revision conflicts leave the saved enable flag unchanged.
- Theme-colour inheritance, centred text in the rounded day box, larger entity names, Cancel/Save ordering, removal of explanatory/draft/“now” text, icon-only burger buttons, rounded current-time boxes, 90-degree labels and touch/keyboard interaction with narrow markers. Light and dark mocked-theme screenshots are captured.
- Resize regression checks at 390, 900, 1100, 1600 and 2400px: SVG scales remain 1:1, marker/time-label/box dimensions remain constant, and long-hold hit testing still creates the correct five-minute-snapped band on an extra-wide canvas.
- Real HA light/select/number entity service helpers are exercised with mocked devices. Official setter schemas are validated for date/time/datetime, input helpers, fan, valve, water heater and timer.
- Mixed climate/state sections, inverted ON/OFF endpoints, independent state pairs across sections, feature-filtered actions and enum/range/text/date-time validation. Sensor/read-only entities and the manager's own control are excluded.
- Non-climate Disable and inactive Enable leave state unchanged; Away inclusion is persisted on section Save. Included states suspend without commands and resume active start-states only; excluded sections continue climate and state transitions. Climate pending recovery remains intact in mixed sections.
- Late Disable/Away entry do not replay non-climate missed starts. New state memberships during Away stay unchanged; unavailable state recovery, option/service registration changes and manual-failure cancellation use only current pending work. Invalid unmanaged metadata cannot block healthy entities.
- Numeric unit changes never reinterpret saved state values. Non-finite current suggestions cannot poison storage. Groups use real group-expanding actions; code-protected alarm choices are filtered rather than inventing credentials.
- The heading derives from the raw containing view Title, ignoring card-level titles and generated fallbacks. Untitled views remain blank. State, numeric, text and HA-timezone date/time editors are covered, including spaces and empty text.
- Enlarged orange time labels remain unscaled at 16px in 64×30px rounded boxes; current-time lines are 3.5px thick.
- Mouse and touch overlap cycling promotes the selected marker above others, including view mode; repeated quick taps neither open an unintended editor nor delete a band. Exact-time and deletion controls remain accessible in edit mode, with unchanged gesture/drag/keyboard behaviour.
- Entity rows use orange start/target on the left and blue end/setback on the right, without modifying saved values.
- Category creation/reuse, cancelled assignments, automatic removal of unused names, canonical persistence, invalid payloads, storage failure and optimistic revision conflicts. Category-only commits retain Away history and runtime progress and emit no device action.
- Category filtering/sorting uses copies and keeps persisted execution order intact. Editor retention, light-grey watermark layering, non-intercepting labels, header position and phone layouts are verified.
- Multi-category checkbox selection including Unassigned, Select all/mixed state, clear all, cancelled temporary selections, green applied-filter indication and normal colour after removing the filter. Sorting alone stays unfiltered, with no backend mutations.
- Compact 16px entity names and an inline three-button edit action row at 1600, 390 and 320px widths, without page-wide overflow.
- View badges show current grouped days in light green, other assigned days in grey, and omit unassigned days. Colours switch across midnight; edit mode retains the ordinary selected-day green and sub-schedule 1 default.
- A single current-time box/line spans all strips, with synchronized horizontal scrolling, constant geometry and responsive visibility. Per-row time indicators are absent in the card.
- A red quick-clear button appears left of Filter/Sort only while filtering; clearing retains sort selection and produces no backend mutation.
- Monitor-touchscreen hold/drag tests confirm context-menu cancellation, stable drag capture, five-minute snapping and unchanged saved configuration. Physical OS/browser hardware combinations are not claimed as separately tested.
- Preferred Scheduling Manager card registration and the legacy tag alias both exist; integration/switch registration retains existing storage/domain/entity identities under the renamed display brand.
- Reference-layout test verifies the theme-derived panel is lighter than the source colour, a 354px desktop panel precedes the timeline, six entities form three paired rows, and the day/title are aligned in one toolbar row. Mock desktop/phone screenshots and phone overflow checks pass. Existing gesture, touchscreen, transaction, filtering and shared-line tests pass with the new two-part layout.
- Edit-reference layout verifies top section trash, per-membership inline SVG trash icons, paired rows, footer action/category/Cancel/Save positions, phone overflow, confirmation No/Yes and Cancel restoration of removed memberships without backend writes.
- Native sub-schedule dropdown selection preserves owned-day and deletion-release behaviour. Blank double-click adds an exact one-hour pair without a popup; overlapping/short/out-of-day gaps are refused without creating invalid data.
- Compact 300px band dialog, side-by-side time fields, lower-right SVG trash, help/footer spacing, No retaining the editor, Yes removing only unsaved content, and Add time band clearance above the lower rule are verified.
- Inactive-day ghost previews preserve the active timeline and saved model, issue zero API writes, retain grey badges with blue borders, and dismiss on outside interaction or 10 seconds of inactivity. Pointer interaction resets the timeout; switching days, toggle-off, Escape and entering edit mode are verified. Touch preview on a No Schedule day preserves that status without activation. The timeout boundary test pauses the browser clock before interaction for deterministic timing. Screenshot: `artifacts/ghost-sub-schedule-preview.png`.

- Preview emphasis checks verify full-strength dotted overlays rendered after the active schedule, dimmed active markers/connectors at 25% opacity, restored opacity on dismissal, and very light grey No Schedule text during touch preview. Screenshot: `artifacts/no-schedule-preview-phone.png`.
- No Schedule preview regression verifies that the label's full bounding box and font size stay identical before and during preview; only its colour changes. The production build and all 37 browser tests passed for card 1.5.2.
- Dynamic endpoints: authoritative event/offset validation, day-varying solar recurrences, minute-exact signed offsets, day clipping, pair crossing/collapse with end-only dispatch, missing-event suppression and active-band checks. Real HA solar helpers verify all six events, configured location/timezone changes, DST dates and polar missing sunrise. Mocked runtime tests cover Save without replay, actual dynamic transitions, restart persistence and immediate Enable/Disable resolution.
- Native fixed-time inputs retain exact end-of-day editing. Desktop/touch popup tests verify checkbox visibility, six-event dropdowns, zero/default offsets, popup Cancel isolation, section Save persistence, dynamic ` *` labels, collapsed marker positions, disabled direct adjustment, restoration of fixed times, weekday-specific preview resolution, editable missing-event labels and double-click-create followed by popup configuration. Native platform picker internals are browser/OS supplied; emulated touch is not a physical-device picker test. Screenshots: `artifacts/dynamic-time-band-popup.png`, `artifacts/dynamic-time-band-phone.png`.

- Popup refinement tests verify event dropdown position/width matches the fixed-time picker, resolved-time previews respond to event, offset and paired fixed-time changes, clamp results match the timeline, and the calculation date is visible. Drag attempts on both the solar endpoint and its paired fixed endpoint leave dynamic-band definitions and marker positions unchanged and send no API writes. Screenshot: `artifacts/dynamic-time-band-preview-popup.png`.
- Offset prediction regression: the main output follows event plus offset even when the actual band endpoint must be adjusted. A separate Band time reports that adjustment, and previous/next-day labels cover offset results across midnight. Browser Apply verifies that the timeline uses the same adjusted time as the popup.
- Start-anchor crossing regression: frontend/backend keep resolved Start and move End to match it, including two dynamic endpoints and a dynamic Start with fixed End. Popup End Band time and End matches start appear immediately, while predictions retain event-plus-offset values. Apply renders both markers at Start. End-only dispatch is verified at the new common instant, including next-day midnight; runtime tests confirm no earlier end action.
- Native End field regression: the input's value and minimum follow resolved Start immediately; repeated earlier selections are clamped even when the rendered binding value is unchanged. Later End choices remain available. Off-grid solar minutes remain exact in both input and timeline after Apply, using a valid fixed anchor internally. Fixed-only inputs preserve their five-minute minimum duration and Apply agrees with the displayed value. The two End-field regressions were re-run after final minimum-duration normalization. Screenshot: `artifacts/popup-end-time-limited.png`.

All backend test containers ran with `--network none`, a **read-only project mount**, and temporary configurations. Climate entities/actions were mocked. Browser test API and states were mocked. The automated suites did not deploy to or contact a live HA instance, and no real thermostat action was performed. Private installation records are not part of the repository.

## API verification references

Release-source verification used HA 2026.7.0's `ClimateEntity`, climate constants and service handler, `helpers.temperature.display_temp`, `helpers.storage.Store`, `helpers.event.async_track_point_in_utc_time`, `helpers.entity_registry.EntityRegistry.async_get`, config-entry platform lifecycle, switch service contexts and authenticated WebSocket registration/permissions. The same executable integration tests pass on 2026.9.4. Current stable was identified through the official GitHub releases API.

## Boundaries and limitations

- **Range-only climate devices are unsupported** by design. The manager only changes single target temperature, never mode or presets.
- No-step fallback uses HA's default display precision (0.1°C/1°F). It cannot infer undocumented physical device increments. Device refusal is surfaced as a per-entity error. Converted temperatures that miss the advertised step grid require explicit user correction.
- **No periodic retry loop**: failed work waits for a newer transition, availability recovery, or startup recovery. This avoids repeatedly overwriting manual control. All dispatch is serial; a slow service can delay other commands by up to its 20-second timeout.
- Exactly-once thermostat delivery cannot be guaranteed across a crash between service success and durable acknowledgement. Recovery may repeat the final desired command once.
- Version 1 intentionally uses a **global revision**; an unrelated section Save, Enable/Disable action or Away toggle can conflict with unsaved edits. There is no automatic merge/rebase.
- Phone timelines intentionally scroll horizontally; exact-time forms provide practical five-minute editing. Browser tests emulate touch and screen sizes, **not physical iOS/Android devices**. Styling and captured screenshots cover mocked light and dark themes; the installed dashboard is also checked against its actual HA theme.
- Automated tests cover the listed core scenarios; they are not a claim that every sentence of the full specification was individually tested. No long-running hardware soak test or future-release compatibility claim is made.
- Store/schema version 1 (HA envelope 1.1) remains in use. Optional `enabled` and `away_enabled` flags default to true for existing sections. Climate data/runtime progress are preserved; non-climate memberships add state pairs and numeric units. Unknown schema/envelope versions refuse setup and preserve the original.
- Writable-domain support is explicit and based on real advertised actions (see README table). Unknown custom setters, stateless-only entities, read-only groups and manager controls are not offered. Device output/state achievement is not guaranteed by action acceptance.
- Frontend is manually registered under `/local/`; there is no HACS approval, auto-resource injection or bundled static HTTP endpoint.

See README for reproducible commands and the installation procedure. Browser tests generate local screenshots in `artifacts/` using mocked climate entities. Screenshots are not included in the repository export.
