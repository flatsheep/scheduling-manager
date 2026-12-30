"""Explicit Strict cutovers via the HA WebSocket, Store and state event bus."""

from copy import deepcopy
from datetime import datetime, timezone
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import test_backend
from test_backend import NOW, fixture, uid

from custom_components.scheduling_manager import websocket_api as api


class AdmissionTests(unittest.IsolatedAsyncioTestCase):
    asyncSetUp = test_backend.IntegrationTests.asyncSetUp
    asyncTearDown = test_backend.IntegrationTests.asyncTearDown
    set_state = test_backend.IntegrationTests.set_state
    save = test_backend.IntegrationTests.save
    at = test_backend.IntegrationTests.at
    restart = test_backend.IntegrationTests.restart

    # Synthetic identities: replay the timing and policy without a live HA.
    lamp = 'light.study_lamp'

    @property
    def revision(self):
        return self.manager.model['revision']

    @property
    def runtime(self):
        return self.manager.snapshot['runtime']

    def draft(self, index=0):
        return deepcopy(self.manager.model['schedules'][index])

    async def setup_lamp(self, state):
        self.commands = []

        async def command(call):
            self.assertIn(self.key, self.store.data['runtime']['pending'])
            self.commands.append(call.service)
            self.hass.states.async_set(self.lamp, 'on' if call.service == 'turn_on' else 'off', context=call.context)

        for service in ('turn_on', 'turn_off'):
            self.hass.services.async_register('light', service, command)
        self.hass.states.async_set(self.lamp, state)
        await self.hass.async_block_till_done()
        self.clock = NOW.replace(hour=19, minute=19, second=44)
        self.key = uid()
        section, _ = fixture(start=1080, end=1260)
        section.update(name='Test', enforcement='strict', entities=[
            dict(entity_key=self.key, start_state='on', end_state='off')])
        self.section = section
        self.settings = {self.key: {'entity_id': self.lamp}}

    async def api_save(self, admin=True):
        conn = SimpleNamespace(user=SimpleNamespace(is_admin=admin, permissions=Mock()),
                               send_result=Mock(), send_error=Mock())
        msg = dict(id=1, expected_revision=self.revision, operation='upsert', section_id=self.section['id'],
                   section=self.section, settings=self.settings)
        with patch.object(api, 'get_manager', return_value=self.manager):
            await api.save.__wrapped__(self.hass, conn, msg)
        await self.hass.async_block_till_done()
        if admin:
            conn.send_error.assert_not_called()
            self.assertTrue(conn.send_result.call_args.args[1]['active_schedules'][self.section['id']])
        else:
            self.assertEqual(conn.send_error.call_args.args[1], 'unauthorized')

    async def test_monday_191944_already_on_then_manual_off_at_192031(self):
        await self.setup_lamp('on')
        await self.api_save(admin=False)
        self.assertFalse(self.runtime['owners'])
        await self.api_save()
        self.assertEqual(self.commands, [])
        self.assertEqual(self.manager.model['enforcement'], 'flexible')
        self.assertEqual(self.manager.model['recovery'], 'enabled')
        self.assertEqual(self.draft()['sub_schedules'][0]['bands'][0]['enforcement'], 'inherit')
        self.clock = self.clock.replace(minute=20, second=31)
        self.hass.states.async_set(self.lamp, 'off')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_on'])
        self.assertEqual(self.hass.states.get(self.lamp).state, 'on')
        self.assertEqual(self.runtime['owners'][self.key]['source'], self.section['id'])
        self.assertFalse(self.runtime['pending'])
        await self.at(21)
        self.assertEqual(self.commands, ['turn_on', 'turn_off'])
        self.assertFalse(self.runtime['owners'])

    async def test_off_on_creation_then_feedback_restart_and_cosmetic_edits(self):
        await self.setup_lamp('off')
        await self.api_save()
        self.assertEqual(self.commands, ['turn_on'])
        self.assertEqual(self.store.data['runtime']['normal'][self.key], self.runtime['owners'][self.key])
        await self.restart()
        await self.save({**self.draft(), 'name': 'Rename', 'category': 'Lights'}, {})
        await self.manager.tick()
        self.assertEqual(self.commands, ['turn_on'])

    async def test_flexible_then_inherited_strict_via_global(self):
        await self.setup_lamp('off')
        self.section['enforcement'] = 'inherit'
        await self.api_save()
        await self.restart()
        self.assertEqual(self.commands, [])
        self.assertFalse(self.runtime['owners'])
        await self.manager.set_settings(self.revision, 'strict', 'enabled')
        self.assertEqual(self.commands, ['turn_on'])
        await self.manager.set_settings(self.revision, 'strict', 'disabled')
        self.assertEqual(self.commands, ['turn_on'])

    async def test_section_and_band_policy_honour_explicit_override(self):
        await self.setup_lamp('off')
        band = self.section['sub_schedules'][0]['bands'][0]
        band['enforcement'] = 'flexible'
        await self.api_save()
        await self.manager.set_settings(self.revision, 'strict', 'disabled')
        self.assertFalse(self.commands)
        band['enforcement'] = 'strict'
        await self.api_save()
        self.assertEqual(self.commands, ['turn_on'])
        band['enforcement'] = 'inherit'
        self.section['enforcement'] = 'flexible'
        await self.api_save()
        self.hass.states.async_set(self.lamp, 'off')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_on'])
        self.section['enforcement'] = 'strict'
        await self.api_save()
        self.assertEqual(self.commands, ['turn_on', 'turn_on'])

    async def test_reenable_paths_deduplicate_and_establish_ownership(self):
        await self.setup_lamp('on')
        await self.api_save()
        group = self.section['sub_schedules'][0]
        for obj in (self.section, group, group['bands'][0]):
            path = self.manager.control_states()[obj['id']]['path']
            await self.manager.set_disabled(path, True)
            await self.hass.async_block_till_done()
            self.assertNotIn(self.key, self.runtime['owners'])
            await self.manager.set_disabled(path, False)
            await self.hass.async_block_till_done()
            self.assertIn(self.key, self.runtime['owners'])
            self.assertFalse(self.commands)
            await self.manager.set_disabled(path, True)
            self.hass.states.async_set(self.lamp, 'off')
            await self.hass.async_block_till_done()
            self.assertFalse(self.commands)
            await self.manager.set_disabled(path, False)
            await self.hass.async_block_till_done()
            self.assertEqual(self.commands, ['turn_on'])
            self.commands.clear()

    async def test_away_and_band_gate_then_eligible_window_edit(self):
        await self.setup_lamp('off')
        await self.manager.set_away(True)
        await self.save(self.section, self.settings)
        self.assertFalse(self.commands)
        self.assertFalse(self.runtime['owners'])
        draft = self.draft()
        band = draft['sub_schedules'][0]['bands'][0]
        band['start_minute'] = 1200
        await self.save(draft, {})
        await self.manager.set_away(False)
        self.assertFalse(self.commands)
        band.update(start_minute=1140, enabled=False)
        await self.save(draft, {})
        self.assertFalse(self.commands)
        band['enabled'] = True
        await self.save(draft, {})
        self.assertEqual(self.commands, ['turn_on'])

    async def test_retimed_and_added_members_only_apply_their_changed_targets(self):
        await self.setup_lamp('off')
        self.section['sub_schedules'][0]['bands'][0]['start_minute'] = 1200
        await self.save(self.section, self.settings)
        self.assertFalse(self.commands)
        draft = self.draft()
        draft['sub_schedules'][0]['bands'][0]['start_minute'] = 1140
        await self.save(draft, {})
        self.assertEqual(self.commands, ['turn_on'])
        climate, settings = fixture()
        draft['entities'].extend(climate['entities'])
        await self.save(draft, settings)
        self.assertEqual(self.calls, [{'entity_id': 'climate.kitchen', 'temperature': 21}])
        draft = self.draft()
        draft['entities'][1]['target']['value'] = 23
        await self.save(draft, {})
        draft['entities'][0]['start_state'] = 'off'
        await self.save(draft, {})
        self.assertEqual([c['temperature'] for c in self.calls], [21, 23])
        self.assertEqual(self.commands, ['turn_on', 'turn_off'])
        self.hass.states.async_set(self.lamp, 'on')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_on', 'turn_off', 'turn_off'])

    async def test_storage_failure_leaves_neither_owner_nor_command(self):
        await self.setup_lamp('off')
        before = deepcopy(self.manager.snapshot)
        self.store.fail = True
        with self.assertRaises(OSError):
            await self.save(self.section, self.settings)
        self.store.fail = False
        self.assertEqual(self.manager.snapshot, before)
        self.assertFalse(self.commands)

    async def test_rejected_active_strict_save_never_dispatches(self):
        await self.setup_lamp('off')
        stale = self.revision
        await self.manager.set_settings(stale, 'flexible', 'disabled')
        # setup_lamp advances the mock clock from 10:00 to 19:19:44. Settle
        # ordinary clock progress before comparing the entire Store snapshot.
        await self.manager.tick()
        await self.hass.async_block_till_done()
        before = deepcopy(self.manager.snapshot)
        conn = SimpleNamespace(user=SimpleNamespace(is_admin=True, permissions=Mock()),
                               send_result=Mock(), send_error=Mock())
        with patch.object(api, 'get_manager', return_value=self.manager):
            for revision, name, code in [(stale, 'Test', 'conflict'), (self.revision, '', 'validation')]:
                msg = dict(id=1, expected_revision=revision, operation='upsert', section_id=self.section['id'],
                           section={**self.section, 'name': name}, settings=self.settings)
                await api.save.__wrapped__(self.hass, conn, msg)
                await self.hass.async_block_till_done()
                self.assertEqual(conn.send_error.call_args.args[1], code)
                conn.send_error.reset_mock()
                conn.send_result.assert_not_called()
                self.assertEqual(self.manager.snapshot, before)
                self.assertEqual(self.store.data, before)
        await self.restart()
        self.assertFalse(self.commands)
        self.assertFalse(self.runtime['owners'])

    async def test_new_strict_save_at_2100_is_outside_window(self):
        await self.setup_lamp('off')
        self.clock = NOW.replace(hour=21)
        result = await self.save(self.section, self.settings)
        self.assertFalse(result['active_schedules'][self.section['id']])
        self.assertNotIn(self.key, self.runtime['owners'])
        self.assertFalse(self.runtime['pending'])
        # An unprocessed calendar Stop at the boundary is not an admission.
        self.assertEqual(self.commands, ['turn_off'])
        await self.manager.tick()
        await self.restart()
        self.hass.states.async_set(self.lamp, 'on')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_off'])
        self.assertNotIn(self.key, self.runtime['owners'])

    async def test_new_strict_save_at_already_processed_2100_has_no_action(self):
        await self.setup_lamp('off')
        await self.at(21)
        result = await self.save(self.section, self.settings)
        await self.manager.tick()
        self.assertFalse(result['active_schedules'][self.section['id']])
        self.assertNotIn(self.key, self.runtime['owners'])
        self.assertFalse(self.commands)

    async def test_disabled_recovery_skips_until_explicit_change(self):
        await self.setup_lamp('off')
        self.clock = NOW.replace(hour=17)
        self.section['recovery'] = 'disabled'
        await self.save(self.section, self.settings)
        self.clock = NOW.replace(hour=19)
        await self.restart()
        await self.save({**self.draft(), 'name': 'Another name'}, {})
        await self.manager.set_settings(self.revision, 'strict', 'enabled')  # overridden by the schedule
        self.assertFalse(self.runtime['owners'])
        self.assertFalse(self.commands)
        await self.save({**self.draft(), 'enforcement': 'flexible'}, {})
        await self.save({**self.draft(), 'enforcement': 'strict'}, {})
        self.assertEqual(self.commands, ['turn_on'])

    async def test_unavailable_admission_retries_only_if_still_needed(self):
        await self.setup_lamp('off')
        self.section.update(enforcement='flexible', recovery='disabled')
        await self.api_save()
        for state, expected in [('on', []), ('off', ['turn_on'])]:
            self.hass.states.async_set(self.lamp, 'unavailable')
            await self.hass.async_block_till_done()
            await self.save({**self.draft(), 'enforcement': 'strict'}, {})
            self.assertIn(self.key, self.runtime['pending'])
            await self.restart()
            self.hass.states.async_set(self.lamp, state)
            await self.hass.async_block_till_done()
            self.assertFalse(self.runtime['pending'])
            self.assertFalse(self.runtime['errors'])
            self.assertEqual(self.commands, expected)
            await self.save({**self.draft(), 'enforcement': 'flexible'}, {})

    async def test_no_admission_after_restart_of_a_legacy_ownerless_active_band(self):
        await self.setup_lamp('on')
        await self.api_save()
        self.store.data['runtime'].pop('owners')
        self.store.data['runtime']['normal'].clear()
        await self.manager.stop()
        self.hass.states.async_set(self.lamp, 'off')
        await self.restart()
        await self.save({**self.draft(), 'name': 'Metadata'}, {})
        self.assertFalse(self.runtime['owners'])
        self.assertFalse(self.commands)

    async def test_later_owner_and_later_stop_defeat_earlier_edited_start(self):
        a, settings = fixture(start=720, end=1020, target=21)
        key = next(iter(settings))
        b, _ = fixture(start=780, end=840, key=key, target=23)
        await self.save(a, settings)
        await self.save(b, {})
        await self.at(12)
        await self.at(13)
        await self.save({**self.draft(), 'enforcement': 'strict'}, {})
        self.assertEqual(self.runtime['owners'][key]['source'], b['id'])
        await self.at(14)
        draft = self.draft()
        draft['entities'][0]['target']['value'] = 22
        await self.save(draft, {})
        self.assertNotIn(key, self.runtime['owners'])
        self.assertEqual([c['temperature'] for c in self.calls], [21, 23, 13])
        self.clock = NOW.replace(hour=15)
        draft['sub_schedules'][0]['bands'][0]['start_minute'] = 870
        await self.save(draft, {})
        self.assertEqual([c['temperature'] for c in self.calls], [21, 23, 13, 22])

    async def test_global_switch_coalesces_by_calendar_then_persisted_order(self):
        a, settings = fixture(start=480, target=21)
        key = next(iter(settings))
        await self.save(a, settings)
        for start, temp in [(540, 22), (540, 23), (420, 24)]:
            b, _ = fixture(start=start, target=temp, key=key)
            await self.save(b, {})
        await self.manager.set_settings(self.revision, 'strict', 'enabled')
        self.assertEqual([c['temperature'] for c in self.calls], [23])
        self.assertEqual(self.runtime['owners'][key]['source'], self.draft(2)['id'])
        early = self.draft(1)
        early['entities'][0]['target']['value'] = 25
        await self.save(early, {})
        self.assertEqual([c['temperature'] for c in self.calls], [23])

    async def test_shared_away_climate_and_manual_activation_protect_their_keys(self):
        a, settings = fixture()
        a['activate_now'] = 60
        key = next(iter(settings))
        await self.save(a, settings)
        await self.manager.set_activation(self.revision, a['id'], True)
        b, _ = fixture(start=480, key=key, target=24)
        b.update(enforcement='strict', away_enabled=False)
        await self.save(b, {})
        self.assertEqual([c['temperature'] for c in self.calls], [21])
        await self.manager.set_away(True)
        b['entities'][0]['target']['value'] = 25
        await self.save(b, {})
        self.assertNotIn(key, self.runtime['owners'])
        self.assertEqual([c['temperature'] for c in self.calls], [21, 13])

    async def test_same_schedule_boost_survives_explicit_strict_window(self):
        section, settings = fixture()
        section.update(activate_now=60, enforcement='strict')
        await self.save(section, settings)
        await self.manager.set_activation(self.revision, section['id'], True)
        section = self.draft()
        section['sub_schedules'][0]['bands'][0]['start_minute'] = 540
        await self.save(section, {})
        self.assertIn(section['id'], self.manager.public()['activation_until'])
        self.assertFalse(self.runtime['owners'])
        await self.at(11)
        self.assertEqual([c['temperature'] for c in self.calls], [21, 13])

    async def test_partial_one_off_excludes_losing_entity_for_both_endpoints(self):
        await self.setup_lamp('off')
        incumbent, settings = fixture(start=1140, end=1320, target=23)
        incumbent['enforcement'] = 'strict'
        await self.save(incumbent, settings)
        self.section['entities'].extend(incumbent['entities'])
        self.section['sub_schedules'][0]['bands'][0]['one_off'] = True
        await self.api_save()
        run = self.draft(1)['sub_schedules'][0]['bands'][0]['one_off_run']
        self.assertEqual(set(run['settings']), {self.key})
        self.assertEqual(self.commands, ['turn_on'])
        await self.at(21)
        self.assertEqual(self.commands, ['turn_on', 'turn_off'])
        self.assertEqual([c['temperature'] for c in self.calls], [23])
        self.assertFalse(self.draft(1)['sub_schedules'][0]['bands'])

    async def test_entirely_blocked_one_off_consumed_and_never_resurrected(self):
        a, settings = fixture(start=540)
        a['enforcement'] = 'strict'
        await self.save(a, settings)
        b, _ = fixture(start=480, end=720, target=23, key=next(iter(settings)))
        b['enforcement'] = 'strict'
        b['sub_schedules'][0]['bands'][0]['one_off'] = True
        await self.save(b, {})
        self.assertTrue(self.draft(1)['sub_schedules'][0]['bands'][0]['one_off_run']['skipped'])
        await self.save({**self.draft(1), 'enforcement': 'flexible'}, {})
        await self.save({**self.draft(1), 'enforcement': 'strict'}, {})
        await self.at(12)
        self.assertFalse(self.draft(1)['sub_schedules'][0]['bands'])
        self.assertEqual([c['temperature'] for c in self.calls], [21])

    async def test_scripts_and_timers_never_started_by_recurring_cutover(self):
        events = []

        async def record(call):
            events.append(call.service)

        for domain, initial, active, start, end in [('timer', 'idle', 'active', 'start', 'cancel'),
                                                     ('script', 'off', 'on', 'turn_on', 'turn_off')]:
            for service in (start, end):
                self.hass.services.async_register(domain, service, record)
            eid = domain + '.example'
            self.hass.states.async_set(eid, initial)
            section, _ = fixture(start=540)
            key = uid()
            section.update(enforcement='strict', entities=[dict(entity_key=key, start_state=active, end_state=initial)])
            await self.save(section, {key: {'entity_id': eid}})
            self.assertNotIn(key, self.runtime['owners'])
        self.assertFalse(events)

    async def test_dst_fold_and_solar_admission_use_ha_instants(self):
        self.clock = datetime(2026, 10, 25, 1, 15, tzinfo=timezone.utc)  # second 01:15 in London
        self.hass.config.time_zone = 'Europe/London'
        await self.restart()
        self.manager.solar = lambda day, event: 90
        section, settings = fixture(start=90, end=120, days=[6])
        section['enforcement'] = 'strict'
        section['sub_schedules'][0]['bands'][0]['start_dynamic'] = {'event': 'dawn', 'offset': 0}
        await self.save(section, settings)
        self.assertEqual([c['temperature'] for c in self.calls], [21])
        self.clock = self.clock.replace(hour=2)
        await self.manager.tick()
        self.assertEqual([c['temperature'] for c in self.calls], [21, 13])

    async def test_exact_save_at_start_commits_once_even_when_already_matching(self):
        await self.setup_lamp('on')
        self.clock = NOW.replace(hour=18)
        await self.api_save()
        await self.manager.tick()
        self.assertFalse(self.commands)
        self.assertEqual(self.runtime['owners'][self.key]['control'], 'strict_admission')
        await self.at(21)
        self.assertEqual(self.commands, ['turn_off'])

    async def test_exact_overlapping_stop_and_start_do_not_dispatch_an_intermediate_value(self):
        a, settings = fixture(start=540, end=720)
        await self.save(a, settings)
        self.clock = NOW.replace(hour=12)
        b, _ = fixture(start=720, end=840, key=next(iter(settings)), target=24)
        b['enforcement'] = 'strict'
        await self.save(b, {})
        await self.manager.tick()
        self.assertEqual([c['temperature'] for c in self.calls], [24])

    async def test_skipped_one_off_stays_skipped_after_policy_and_target_edits(self):
        await self.setup_lamp('off')
        self.clock = NOW.replace(hour=17)
        self.section.update(enforcement='flexible', recovery='disabled')
        self.section['sub_schedules'][0]['bands'][0]['one_off'] = True
        await self.save(self.section, self.settings)
        self.clock = NOW.replace(hour=19)
        await self.restart()
        draft = self.draft()
        draft.update(enforcement='strict', recovery='enabled')
        draft['entities'][0]['start_state'] = 'off'
        await self.save(draft, {})
        self.hass.states.async_set(self.lamp, 'on')
        await self.hass.async_block_till_done()
        await self.at(21)
        self.assertEqual(self.commands, [])
        self.assertFalse(self.draft()['sub_schedules'][0]['bands'])

    async def test_queued_admission_superseded_by_stop_on_reconnect(self):
        await self.setup_lamp('off')
        self.section.update(enforcement='flexible', recovery='disabled')
        await self.api_save()
        self.hass.states.async_set(self.lamp, 'unavailable')
        await self.hass.async_block_till_done()
        await self.save({**self.draft(), 'enforcement': 'strict'}, {})
        self.assertTrue(self.runtime['pending'][self.key]['admission'])
        await self.at(21)
        self.hass.states.async_set(self.lamp, 'on')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_off'])
        self.assertFalse(self.runtime['pending'])

    async def test_active_partial_one_off_keeps_one_cycle_and_stop_when_unavailable(self):
        await self.setup_lamp('on')
        self.section['sub_schedules'][0]['bands'].clear()
        await self.save(self.section, self.settings)
        self.hass.states.async_set(self.lamp, 'unavailable')
        await self.hass.async_block_till_done()
        draft = self.draft()
        draft['recovery'] = 'disabled'
        draft['sub_schedules'][0]['bands'].append(dict(id=uid(), start_minute=1080, end_minute=1260, one_off=True))
        await self.save(draft, {})
        self.assertEqual(self.runtime['pending'][self.key]['endpoint'], 'start')
        self.clock = NOW.replace(hour=22)
        await self.restart()
        self.assertEqual(self.runtime['pending'][self.key]['endpoint'], 'end')
        self.hass.states.async_set(self.lamp, 'on')
        await self.hass.async_block_till_done()
        self.assertEqual(self.commands, ['turn_off'])
        self.assertFalse(self.draft()['sub_schedules'][0]['bands'])

    async def test_active_one_off_policy_uses_frozen_target_and_never_restarts_on_retime(self):
        a, settings = fixture(start=480)
        a['sub_schedules'][0]['bands'][0]['one_off'] = True
        await self.save(a, settings)
        draft = self.draft()
        draft['enforcement'] = 'strict'
        draft['entities'][0]['target']['value'] = 23
        await self.save(draft, {})
        draft = self.draft()
        draft['sub_schedules'][0]['bands'][0]['end_minute'] = 900
        await self.save(draft, {})
        await self.at(15)
        self.assertEqual([c['temperature'] for c in self.calls], [21, 21, 13])
        self.assertFalse(self.draft()['sub_schedules'][0]['bands'])

    async def test_solar_gap_collapse_and_missing_sun_do_not_create_an_owner(self):
        self.clock = datetime(2027, 3, 28, 1, 0, tzinfo=timezone.utc)
        self.hass.config.time_zone = 'Europe/London'
        await self.restart()
        section, settings = fixture(start=75, end=105, days=[6])
        section['enforcement'] = 'strict'
        await self.save(section, settings)
        self.assertFalse(self.runtime['owners'])
        self.manager.solar = lambda day, event: None
        section['sub_schedules'][0]['bands'][0].update(start_dynamic={'event': 'sunrise', 'offset': 0}, end_minute=180)
        await self.save(section, {})
        self.assertFalse(self.runtime['owners'])
        self.assertFalse(self.calls)

    async def test_lower_priority_reenable_does_not_displace_flexible_owner(self):
        a, settings = fixture(start=480, target=22)
        key = next(iter(settings))
        a['enforcement'] = 'strict'
        a['sub_schedules'][0]['bands'][0]['enabled'] = False
        await self.save(a, settings)
        b, _ = fixture(start=660, end=900, target=23, key=key)
        await self.save(b, {})
        await self.at(11)
        await self.manager.enable_band(self.revision, a['id'], a['sub_schedules'][0]['bands'][0]['id'])
        self.set_state('climate.kitchen', temperature_value=19)
        await self.hass.async_block_till_done()
        self.assertEqual([c['temperature'] for c in self.calls], [23])
        self.assertEqual(self.runtime['owners'][key]['source'], b['id'])

    async def test_unavailable_same_schedule_boost_keeps_queued_delivery(self):
        section, settings = fixture()
        section.update(activate_now=60, enforcement='strict')
        await self.save(section, settings)
        self.set_state('climate.kitchen', 'unavailable')
        await self.hass.async_block_till_done()
        await self.manager.set_activation(self.revision, section['id'], True)
        pending = deepcopy(self.runtime['pending'])
        self.assertTrue(pending)
        draft = self.draft()
        draft['sub_schedules'][0]['bands'][0]['start_minute'] = 540
        await self.save(draft, {})
        self.assertEqual(self.runtime['pending'], pending)
        self.assertFalse(self.runtime['owners'])
        self.set_state('climate.kitchen')
        await self.hass.async_block_till_done()
        self.assertEqual([c['temperature'] for c in self.calls], [21])

    async def test_policy_change_at_unprocessed_boundary_checks_state_once(self):
        await self.setup_lamp('on')
        self.clock = NOW.replace(hour=17)
        self.section['enforcement'] = 'inherit'
        await self.save(self.section, self.settings)
        self.clock = NOW.replace(hour=18)
        await self.manager.set_settings(self.revision, 'strict', 'enabled')
        await self.manager.tick()
        self.assertFalse(self.commands)
        self.assertIn(self.key, self.runtime['owners'])

    async def test_global_strict_on_creation_and_recovery_only_edits(self):
        await self.setup_lamp('off')
        self.section['enforcement'] = 'inherit'
        await self.manager.set_settings(self.revision, 'strict', 'disabled')
        await self.api_save()
        self.assertEqual(self.commands, ['turn_on'])
        owner = deepcopy(self.runtime['owners'][self.key])
        await self.manager.set_settings(self.revision, 'strict', 'enabled')
        await self.save({**self.draft(), 'recovery': 'disabled'}, {})
        self.assertEqual(self.runtime['owners'][self.key], owner)
        self.assertEqual(self.commands, ['turn_on'])

    async def test_mixed_overlapping_solar_enable_uses_latest_start(self):
        section, settings = fixture(start=420, end=720)
        self.manager.solar = lambda day, event: 540
        later = dict(id=uid(), start_dynamic={'event': 'sunrise', 'offset': 0},
                     start_minute=540, end_minute=780, enforcement='strict')
        section['sub_schedules'][0]['bands'].append(later)
        await self.save(section, settings)
        await self.manager.set_section_enabled(self.revision, section['id'], False)
        await self.manager.set_section_enabled(self.revision, section['id'], True)
        self.assertEqual(self.runtime['owners'][next(iter(settings))]['band_id'], later['id'])
        self.assertEqual([c['temperature'] for c in self.calls], [21, 13, 21])
