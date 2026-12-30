"""Create a deterministic install ZIP without touching a HA configuration."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
COMPONENT = ROOT / 'custom_components/scheduling_manager'
MODULES = '''__init__ actions admission bands binary_sensor capabilities card_build config_flow const controls
diagnostics dynamic events frontend migration one_off ordering presentation runtime scheduler services setbacks
storage switch validation websocket_api'''.split()
COMPONENT_FILES = [f'{module}.py' for module in MODULES] + [
    'LICENSE', 'THIRD_PARTY_NOTICES.md', 'manifest.json', 'icons.json', 'quality_scale.yaml', 'services.yaml',
    'strings.json', 'brand/icon.png', 'brand/icon@2x.png', 'www/scheduling-manager-loader.js',
    'www/scheduling-manager-card.js', *(f'translations/{lang}.json' for lang in ('en','de','fr','es','nl'))]
IMAGES = '''disabled-switch-entities disabled-time-band disabled-weekdays edit-actions entity-target-setback filters
manual-activation-countdown manual-activation-editor new-schedule one-off-time-band overview schedule-category
schedule-device-hierarchy solar-time-band sub-schedule-days sub-schedule-disabled-until sub-schedule-disabled
time-band-creation time-band-disabled-until time-band-status time-band toolbar weekday-group weekday-preview
weekend-group add-schedule-button editor-mobile entity-picker-fallback entity-picker-mobile entity-picker-selected
entity-picker global-settings language-options new-schedule-name new-schedule-picker schedule-device-groups
schedule-settings'''.split()


def verify(version):
    lock = json.loads((ROOT / 'frontend/package-lock.json').read_text())
    manifest = json.loads((COMPONENT / 'manifest.json').read_text())
    if not version == lock['version'] == lock['packages']['']['version'] == manifest['version']:
        raise SystemExit('Manifest/package/lock version mismatch')
    card = (COMPONENT / 'www/scheduling-manager-card.js').read_bytes()
    loader = (COMPONENT / 'www/scheduling-manager-loader.js').read_bytes()
    metadata = (COMPONENT / 'card_build.py').read_text()
    if (card != (ROOT / 'dist/scheduling-manager-card.js').read_bytes() or version.encode() not in card
            or f'?v={version}-{sha256(card).hexdigest()[:12]}'.encode() not in loader
            or f'CARD_VERSION = "{version}"' not in metadata
            or f'LOADER_HASH = "{sha256(loader).hexdigest()[:12]}"' not in metadata):
        raise SystemExit('Stale generated assets; rebuild frontend')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local', action='store_true', help='Allow unpublished previews only')
    parser.add_argument('--check', action='store_true', help='Check clean source and assets without distributing')
    args = parser.parse_args()
    frontend = json.loads((ROOT / 'frontend/package.json').read_text())
    version = frontend['version']
    verify(version)
    preview = bool(re.fullmatch(r'\d+\.\d+\.\d+-dev\.\d+', version))
    if args.local and not preview:
        raise SystemExit('Local mode requires a dev version')
    if not args.local and subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=all'], cwd=ROOT):
        raise SystemExit('Refusing dirty or untracked source')
    if not (args.check or args.local or re.fullmatch(r'\d+\.\d+\.\d+', version)):
        raise SystemExit('Refusing non-release version')
    output = ROOT / 'artifacts' / f"scheduling-manager-{frontend['version']}.zip"
    files = [(COMPONENT / name, f'custom_components/scheduling_manager/{name}') for name in COMPONENT_FILES]
    # The card is inside custom_components, exactly as downloaded by HACS.
    files += [(ROOT / name, name) for name in ('README.md', 'API.md', 'TEST_RESULTS.md', 'HA_STANDARDS.md', 'HACS_PUBLISHING.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md')]
    # Local artifacts can contain private installation data; never package them.
    files += [(ROOT / f'docs/images/{name}.png', f'docs/images/{name}.png') for name in IMAGES]
    files += [(ROOT / f'docs/{name}.md', f'docs/{name}.md') for name in
              ('CHANGELOG', 'DEVELOPMENT', 'MIGRATION', 'ONE_OFF_BANDS', 'USER_GUIDE')]
    for source, destination in files:
        if not source.is_file() or source.resolve() != source:
            raise SystemExit(f'Unsafe or missing package input: {destination}')
    if not args.local:
        subprocess.run(['git', 'ls-files', '--error-unmatch', '--', *(name for _, name in files)],
                       cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    if args.check:
        return
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
        for source, destination in sorted(files, key=lambda pair: pair[1]):
            info = ZipInfo(destination, date_time=(2026, 10, 6, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes())
    with ZipFile(output) as archive:
        if archive.testzip() or any(archive.read(name) != source.read_bytes() for source, name in files):
            raise SystemExit('Invalid archive')
    print(output)
    print(f'SHA256 {sha256(output.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    main()
