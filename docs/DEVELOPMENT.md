# Development and verification

Sources: `custom_components/scheduling_manager/`, `frontend/src/`, `tests/`.
The Lit card uses HA's authenticated connection. Scheduling runs in Python using
the existing serialized event stream, atomic Store snapshots and desired-command
journal. See [API contracts](../API.md), [HA standards](../HA_STANDARDS.md),
[one-off lifecycle](ONE_OFF_BANDS.md) and [test results](../TEST_RESULTS.md).

## Frontend

Node.js 20.19+ and npm:

```bash
cd frontend
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

The build copies the bundle to `dist/` and the integration's `www/` folder,
together with license notices. The loader waits for HA frontend bootstrap.
Only `custom:scheduling-manager-card` is registered. No runtime CDN is required.

For a changed dashboard build, bump the frontend package and lockfile version
so already-open tabs can detect the update. Build and ship the generated
`card_build.py`, loader and card together. The loader imports a URL containing
the card hash; HA registers a URL containing the loader hash. Both URLs therefore
change even for a rebuild with different bytes at the same package version.
Restart HA to load changed Python registration metadata. Check the dashboard HTML
for a single scheduler import and follow that exact URL to verify both hashes.
Do not patch only the inner import or add a second Lovelace resource.

Browser tests use a loopback-only mocked dashboard, not a live HA installation.
For native picker changes also check a cold isolated HA dashboard with fictional
registry entries. Include a device area and a different explicit entity area.
Derive both filters from eligible capabilities before applying the intersection;
never pass an empty allowlist to HA. Test the area selector and entity picker
independently, including the fallback when context providers are missing.
Generated local screenshots go in ignored `artifacts/`. Maintainer-supplied
documentation screenshots are kept separately in `docs/images/`.

For WebKit on hosts without supported native dependencies, run from the repository
root using Playwright's matching supported image:

```bash
docker run --rm --network none --tmpfs /work/artifacts \
  -v "$PWD:/work:ro" -w /work/frontend \
  mcr.microsoft.com/playwright:v1.56.0-noble \
  npx playwright test --browser=webkit --workers=2 --output=/tmp/playwright-results
```

Three native swipe/drag cases use Chromium-only CDP and explicitly skip other
engines. WebKit still exercises touch taps, editors, previews and tablet badge
geometry. This is automated WebKit coverage, not physical-iPad certification.

### Localisation

`frontend/src/i18n.ts` resolves Auto from `hass.language`, formats messages and
keeps presentation separate from schedule values. Use typed keys and named
placeholders in `messages.ts`, `time-messages.ts` and `validation-messages.ts`.
Each row has five required entries in `en, fr, de, es, nl` order. Interpolate the
user's text as data; never look up a name as a translation key. Use the same
key for a message across views and a separate key when grammatical context
differs. Use `Intl.PluralRules` for counts. Native HA translations live under
`custom_components/scheduling_manager/translations/` and mirror `strings.json`.

The client stores only an explicit language code at
`scheduling-manager:language:<HA user ID>` on the current origin. Auto removes
that entry. Storage events update other tabs; a same-document event refreshes
other card instances. No language field belongs in the schedule model or API.

After `npm run build`, `npm test` checks frontend catalogues and
`npx playwright test localization.spec.ts --workers=1` exercises each language
at 320, 768 and 1440 px. The browser suite records review images in
`artifacts/i18n-*.png` and checks dialog geometry. Native keys and placeholders
are checked by `tests/test_localization.py`; `tests/test_lifecycle.py` exercises
HA entity translation and retiming with a real isolated HA registry.

## Backend

Run the existing suites inside real HA release images with isolated temporary
configuration, mocked devices and networking disabled:

```bash
docker run --rm --network none --entrypoint python \
  -v "$PWD:/work:ro" -w /work \
  ghcr.io/home-assistant/home-assistant:2026.10.1 \
  tools/check_backend.py
```

CI checks HA 2026.7.0, 2026.8.1, 2026.9.4, 2026.10.1 and 2026.11.0, including lifecycle,
coverage, Ruff, selected formatting, mypy, hassfest, HACS and frontend regressions.
HA 2026.11.0 is also tested locally; substitute
`2026.11.0` in the command above to reproduce that compatibility run. See
`TEST_RESULTS.md` for its scope and fixture adjustments.
`tools/Dockerfile.dev` adds development tools to the selected HA image.
`tools/benchmark_scheduler.py` measures isolated scheduler overhead without
physical devices.

`tools/check_async_safety.py` runs in a fresh process as part of the backend
suite. It audits native file-open/directory events during cold timezone and
Astral loading, Save, public/activity reads, local deadlines and timezone changes;
timezone and solar module files must be loaded off the event loop. It also rejects
integration warnings/errors and HA blocking-call reports for those operations.
Fixture setup/cleanup and HA's source-context linecache inspection are excluded.
Service-failure regressions separately cover empty exception messages and timed-out
one-off Stops remaining pending across restart until recovery.

## Packaging

Use `python3 tools/package.py --local` for an unpublished `-dev.N` working
tree. This is the only mode that allows a dirty checkout. `--check` checks a
clean build without creating a ZIP. Ordinary packaging requires a clean,
tracked tree and a stable numeric version. All modes verify manifest, package,
lockfile, generated metadata and card/loader links. Add new runtime files to
the explicit inclusion list. The local checkpoint is never a package input.

For supplemental Linux image tests, `python tools/check_backend.py --fork`
reuses imports in a single-threaded parent, then executes each normal selection
in its own checked child. Use the standard fresh-interpreter `--coverage` gate
for coverage and CI. For Playwright using a read-only `/work` bind, mount a
temporary writable `/work/artifacts` for screenshots and use `--output=/tmp/results`.

```bash
python3 tools/package.py
```

This produces a deterministic versioned ZIP in `artifacts/`, containing the
integration, bundled card, notices and public documentation. It excludes HA
configuration/storage, caches and local installation records. HACS installs the
integration directory directly; the ZIP is a manual-install fallback.

Keep frontend package/lockfile, Python frontend registration and manifest versions
aligned. Build before committing so the bundled payload matches the sources.
Publish only after reviewing intended changes and checking the release workflow.
HACS default-catalogue submission is separate from normal custom-repository releases.
