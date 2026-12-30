"""Exercise an extracted ZIP and historical scheduler on synthetic schema-1 data only.

Run in a disposable offline HA container with the ZIP extracted in the working
directory and a read-only historical source tree exposed as legacy/.
"""

import asyncio
from copy import deepcopy
from datetime import timedelta
import gc
import json
from pathlib import Path
from unittest.mock import patch

from awesomeversion import AwesomeVersion
from homeassistant.helpers.storage import Store
from packaging.version import Version

from custom_components.scheduling_manager import scheduler as candidate
from legacy.custom_components.scheduling_manager import scheduler as previous
from test_backend import IntegrationTests, NOW, fixture


async def check():
    manifest = json.loads(Path(candidate.__file__).with_name('manifest.json').read_text())
    version = manifest['version']
    assert AwesomeVersion('2.2.4') < AwesomeVersion(version) <= AwesomeVersion('2.3.0')
    assert Version('2.2.4') < Version(version) <= Version('2.3.0')
    harness = IntegrationTests()
    await harness.asyncSetUp()
    try:
        await harness.manager.stop()
        harness.clock = NOW + timedelta(days=700)
        section, settings = fixture()
        section['sub_schedules'][0]['bands'][0]['one_off'] = True
        key = next(iter(settings))
        with patch.object(previous.dt_util, 'utcnow', side_effect=lambda: harness.clock):
            harness.manager = previous.Manager(harness.hass)
            await harness.manager.start()
            await harness.save(section, settings)
            await harness.at(12, day=700)
            harness.fail_entity = 'climate.kitchen'
            await harness.at(16, day=700)
            await harness.manager.stop()
            original = deepcopy(harness.manager.snapshot)
            assert original['runtime']['pending'][key]['endpoint'] == 'end'
            assert 'commit_id' not in original
            harness.manager = candidate.Manager(harness.hass)
            await harness.manager.start()
            await harness.manager.stop()
            disk = await Store(harness.hass, 1, 'scheduling_manager').async_load()
            assert disk['commit_id'] == harness.manager.snapshot['commit_id']
            assert disk['model']['revision'] == original['model']['revision']
            assert disk['runtime']['pending'][key]['sequence'] == original['runtime']['pending'][key]['sequence']
            harness.fail_entity = None
            harness.manager = previous.Manager(harness.hass)
            await harness.manager.start()
            assert not harness.manager.snapshot['runtime']['pending']
            assert not harness.manager.model['schedules'][0]['sub_schedules'][0]['bands']
            await harness.manager.stop()
            harness.manager = candidate.Manager(harness.hass)
            await harness.manager.start()
            calls = [call['temperature'] for call in harness.calls]
            assert calls == [21, 13, 13, 13], calls
            assert not harness.manager.snapshot['runtime']['pending']
            print('Schema 1 old ->', version, '-> old -> candidate; mock commands:', calls)
    finally:
        await harness.asyncTearDown()


if __name__ == '__main__':
    asyncio.run(check())
    gc.collect()
