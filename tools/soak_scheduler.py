"""Isolated audit companion: real config entry/Store, synthetic states and local service echoes."""

import argparse
import asyncio
from datetime import timedelta
import gc
from pathlib import Path
import sys
import time
import tracemalloc
from types import SimpleNamespace
from unittest.mock import patch
import weakref

import orjson

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'tests')]

from homeassistant.config_entries import ConfigEntry, SOURCE_USER
from homeassistant.const import __version__
from homeassistant.setup import async_setup_component
from homeassistant.util import dt
from test_backend import fixture, NOW, uid
from test_lifecycle import LifecycleTests
from custom_components.scheduling_manager import scheduler, websocket_api
from custom_components.scheduling_manager.const import DOMAIN


async def soak(size, cycles):
    case = LifecycleTests()
    await case.asyncSetUp()
    hass = case.hass
    await async_setup_component(hass, 'climate', {})
    await async_setup_component(hass, 'websocket_api', {'http': {'server_host': '127.0.0.1'}})
    clock = NOW + timedelta(days=700)
    fake_dt = SimpleNamespace(UTC=dt.UTC, utcnow=lambda: clock, parse_datetime=dt.parse_datetime,
                              async_get_time_zone=dt.async_get_time_zone)
    attrs = dict(supported_features=1, min_temp=7, max_temp=35, target_temp_step=.5)
    for i in range(100):
        hass.states.async_set(f'climate.audit_{i}', 'heat', dict(attrs, temperature=17))
    calls = active = peak = frames = sent = 0

    async def command(call):
        nonlocal calls, active, peak
        calls += 1
        active += 1
        peak = max(peak, active)
        await asyncio.sleep(.05)
        active -= 1
        hass.states.async_set(call.data['entity_id'], 'heat', dict(attrs, temperature=call.data['temperature']),
                              context=call.context)

    def send(message_id, data):
        nonlocal frames, sent
        frames += 1
        sent += len(orjson.dumps(data))
        for setting in data['model']['entity_settings'].values():
            assert (int(setting['entity_id'].split('_')[-1]) + message_id) % 3 != 0

    async def settle():
        for _ in range(3):
            await asyncio.sleep(0)
            await hass.async_block_till_done()

    def subscribe(i):
        def allowed(eid, policy):
            return (int(eid.split('_')[-1]) + i) % 3 != 0
        user = SimpleNamespace(is_admin=False, permissions=SimpleNamespace(check_entity=allowed))
        client = SimpleNamespace(user=user, subscriptions={}, send_event=send, send_result=lambda *_: None)
        websocket_api.subscribe(hass, client, {'id': i})
        return client.subscriptions[i]

    hass.services.async_register('climate', 'set_temperature', command)
    entry = ConfigEntry(domain=DOMAIN, title='Audit', data={}, options={}, source=SOURCE_USER, unique_id=DOMAIN,
                        version=1, minor_version=1, discovery_keys={}, subentries_data=[])
    refs = []
    with patch.object(scheduler, 'dt_util', fake_dt):
        try:
            await hass.config_entries.async_add(entry)
            await settle()
            for i in range(size):
                section, settings = fixture(days=list(range(7)))
                section.update(name=f'Audit {i}', enforcement='strict')
                section['sub_schedules'][0]['bands'].append(dict(id=uid(), start_minute=1080, end_minute=1320))
                next(iter(settings.values()))['entity_id'] = f'climate.audit_{i}'
                await entry.runtime_data.save_section(i, 'upsert', section['id'], section, settings)
                await settle()
            clients = [subscribe(i) for i in range(20)]
            frames = sent = 0
            clock = clock.replace(hour=12)
            start = time.monotonic()
            await entry.runtime_data.tick()
            await settle()
            print(__version__, size, 'slow_start_ms', round((time.monotonic() - start) * 1000, 1),
                  'calls/peak/frames/bytes', calls, peak, frames, sent, flush=True)
            assert calls == size and peak <= 4 and frames >= 20
            assert not entry.runtime_data.snapshot['runtime']['pending']
            for unsubscribe in clients:
                unsubscribe()
            clients.clear()
            await hass.config_entries.async_reload(entry.entry_id)
            await settle()
            tracemalloc.start()
            for iteration in range(cycles + 1):
                if iteration:
                    for i in range(20):
                        subscribe(i)()
                    refs.append(weakref.ref(entry.runtime_data))
                    assert await hass.config_entries.async_reload(entry.entry_id)
                    await settle()
                if iteration % 5 == 0 or iteration == cycles:
                    gc.collect()
                    total = tracemalloc.get_traced_memory()[0]
                    managed = sum(stat.size for stat in tracemalloc.take_snapshot().statistics('filename')
                                  if 'scheduling_manager/' in stat.traceback[0].filename)
                    alive = sum(ref() is not None for ref in refs)
                    print('cycle/integration_B/total_B/old/tasks/listeners', iteration, managed, total, alive,
                          len(asyncio.all_tasks()), sum(hass.bus.async_listeners().values()), flush=True)
                    assert not alive and calls == size
        finally:
            tracemalloc.stop()
            await case.asyncTearDown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('size', type=int, choices=(11, 50, 100))
    parser.add_argument('--cycles', type=int, default=30)
    args = parser.parse_args()
    asyncio.run(soak(args.size, args.cycles))
    gc.collect()
