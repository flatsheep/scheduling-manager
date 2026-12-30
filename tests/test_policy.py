"""Policy resolution, ownership and missed actions using the real HA event bus."""
from copy import deepcopy
from itertools import product
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import test_backend
from test_backend import NOW, fixture, uid

from custom_components.scheduling_manager import websocket_api as api
from custom_components.scheduling_manager.validation import Invalid, policy


class PolicyTests(unittest.IsolatedAsyncioTestCase):
    asyncSetUp = test_backend.IntegrationTests.asyncSetUp
    asyncTearDown = test_backend.IntegrationTests.asyncTearDown
    set_state = test_backend.IntegrationTests.set_state
    save = test_backend.IntegrationTests.save
    at = test_backend.IntegrationTests.at
    restart = test_backend.IntegrationTests.restart

    @property
    def revision(self):
        return self.manager.model['revision']

    @property
    def section(self):
        return self.manager.model['schedules'][0]

    @property
    def bands(self):
        return self.section['sub_schedules'][0]['bands']

    @property
    def temperatures(self):
        return [call['temperature'] for call in self.calls]

    async def manual(self, value):
        self.set_state('climate.kitchen', temperature_value=value)
        await self.hass.async_block_till_done()

    async def configure(self, *, once=False, recovery='disabled', enforcement='strict', start=720):
        section, settings = fixture(start=start)
        section.update(enforcement=enforcement, recovery=recovery)
        if once:
            section['sub_schedules'][0]['bands'][0]['one_off'] = True
        await self.save(section, settings)

    def test_independent_resolution(self):
        modes = ('inherit', 'strict', 'flexible')
        recovery = ('inherit', 'disabled', 'enabled')
        for a, b, c, d in product(modes, modes, recovery, recovery):
            section = dict(enforcement=a, recovery=c)
            band = dict(enforcement=b, recovery=d)
            for model in (dict(enforcement='strict', recovery='disabled'), dict(enforcement='flexible', recovery='enabled')):
                for field in model:
                    expected = next(obj[field] for obj in (band, section, model) if obj[field] != 'inherit')
                    self.assertEqual(policy(field, model, section, band), expected)

    async def test_legacy_defaults_preserve_revision_ids_and_cursor(self):
        await self.save(*fixture())
        await self.at(12)
        original = deepcopy(self.manager.model)
        legacy = self.store.data['model']
        section = legacy['schedules'][0]
        for obj in (legacy, section, section['sub_schedules'][0]['bands'][0]):
            del obj['enforcement'], obj['recovery']
        self.store.data['runtime'].pop('owners')
        self.calls.clear()
        await self.restart()
        self.assertEqual(self.store.data['model'], original)
        self.assertEqual(self.manager.model['enforcement'], 'flexible')
        self.assertEqual(self.manager.model['recovery'], 'enabled')
        self.assertEqual(self.section['enforcement'], 'inherit')
        self.assertEqual(self.bands[0]['recovery'], 'inherit')
        self.assertFalse(self.calls)

    async def test_fresh_context_feedback_is_bounded_until_next_transition(self):
        await self.configure()
        await self.at(12)

        async def compete(call):
            self.calls.append(dict(call.data))
            self.set_state('climate.kitchen', temperature_value=16 + len(self.calls) % 2)

        self.hass.services.async_register('climate', 'set_temperature', compete)
        await self.manual(15)
        for _ in range(4):
            # Simulate passage of the short cooldown without advancing the calendar.
            for history in self.manager._feedback.values():
                if history:
                    history[-1] -= 1
            for key, handle in list(self.manager._retries.items()):
                handle.cancel()
                self.manager._retry(key, self.manager.snapshot['runtime']['pending'][key]['sequence'])
            await self.hass.async_block_till_done()
        self.assertLessEqual(len(self.calls), 5)
        self.assertEqual(next(iter(self.manager.public()['status'].values()))['message'], 'feedback_paused')
        self.assertFalse(self.manager._retries)
        await self.at(16)
        self.assertEqual(self.temperatures[-1], 13)

    async def test_admin_revision_validation_atomicity_and_subscription(self):
        await self.save(*fixture())
        connection = SimpleNamespace(user=SimpleNamespace(is_admin=False, permissions=Mock()),
                                     send_error=Mock(), send_result=Mock(), send_event=Mock(), subscriptions={})
        msg = dict(id=5, expected_revision=self.revision, enforcement='strict', recovery='disabled')
        with patch.object(api, 'get_manager', return_value=self.manager):
            await api.settings.__wrapped__(self.hass, connection, msg)
            self.assertEqual(connection.send_error.call_args.args[1], 'unauthorized')
            connection.user.is_admin = True
            api.subscribe(self.hass, connection, {'id': 3})
            await api.settings.__wrapped__(self.hass, connection, msg)
            await self.hass.async_block_till_done()
            self.assertEqual(connection.send_event.call_args.args[1]['model']['enforcement'], 'strict')
            connection.subscriptions[3]()
            await api.settings.__wrapped__(self.hass, connection, msg)
            self.assertEqual(connection.send_error.call_args.args[1], 'conflict')
        before = deepcopy(self.manager.model)
        with self.assertRaises(Invalid):
            await self.manager.set_settings(self.revision, 'inherit', 'enabled')
        for value in (False, 'on', None, []):
            draft = deepcopy(self.section)
            draft['sub_schedules'][0]['bands'][0]['recovery'] = value
            with self.assertRaises(Invalid):
                await self.save(draft, {})
        self.store.fail = True
        with self.assertRaises(OSError):
            await self.manager.set_settings(self.revision, 'flexible', 'enabled')
        self.store.fail = False
        await self.restart()
        self.assertEqual(self.manager.model, before)

    async def test_completed_switch_start_then_manual_off_is_not_missed(self):
        commands = []

        async def switch(call):
            commands.append(call.service)
            self.hass.states.async_set('switch.test', 'on' if call.service == 'turn_on' else 'off', context=call.context)

        for service in ('turn_on', 'turn_off'):
            self.hass.services.async_register('switch', service, switch)
        self.hass.states.async_set('switch.test', 'off')
        section, settings = fixture(start=1080, end=1200)
        key = uid()
        section['entities'] = [dict(entity_key=key, start_state='on', end_state='off')]
        await self.save(section, {key: {'entity_id': 'switch.test'}})
        await self.at(18)
        await self.at(18, 30)
        self.hass.states.async_set('switch.test', 'off')
        await self.hass.async_block_till_done()
        self.clock = NOW.replace(hour=19)
        await self.restart()
        self.assertEqual(commands, ['turn_on'])
        # Changing policy is an explicit current cutover, unlike recovery.
        await self.manager.set_settings(self.revision, 'strict', 'enabled')
        self.assertEqual(commands, ['turn_on', 'turn_on'])
        self.hass.states.async_set('switch.test', 'on')
        await self.hass.async_block_till_done()
        self.hass.states.async_set('switch.test', 'off')
        await self.hass.async_block_till_done()
        self.assertEqual(commands, ['turn_on', 'turn_on', 'turn_on'])

    async def test_missed_start_catches_up_once(self):
        await self.save(*fixture(start=1080, end=1200))
        self.clock = NOW.replace(hour=19)
        await self.restart()
        await self.restart()
        self.assertEqual(self.temperatures, [21])

    async def test_missed_whole_band_coalesces_to_stop(self):
        await self.configure(recovery='enabled')
        self.clock = NOW.replace(hour=17)
        await self.restart()
        self.assertEqual(self.temperatures, [13])

    async def test_skipped_start_never_owns_and_stop_runs_normally(self):
        await self.configure()
        self.clock = NOW.replace(hour=13)
        await self.restart()
        await self.manual(19)
        await self.restart()
        self.assertFalse(self.calls)
        await self.at(16)
        self.assertEqual(self.temperatures, [13])

    async def test_dynamic_policy_admits_on_strict_change_only_and_never_after_stop(self):
        await self.save(*fixture())
        await self.at(12)
        await self.manual(19)
        await self.manager.set_settings(self.revision, 'strict', 'disabled')
        self.assertEqual(self.temperatures, [21, 21])
        await self.manual(18)
        await self.manual(21)
        self.assertEqual(self.temperatures, [21, 21, 21])
        section = deepcopy(self.section)
        section['sub_schedules'][0]['bands'][0]['enforcement'] = 'flexible'
        await self.save(section, {})
        await self.manual(20)
        self.assertEqual(self.temperatures, [21, 21, 21])
        section['sub_schedules'][0]['bands'][0]['enforcement'] = 'inherit'
        await self.save(section, {})
        self.assertEqual(self.temperatures, [21, 21, 21, 21])
        await self.manual(19)
        self.assertEqual(self.temperatures, [21, 21, 21, 21, 21])
        await self.at(16)
        await self.manual(22)
        self.assertEqual(self.temperatures, [21, 21, 21, 21, 21, 13])

    async def test_last_winner_only_and_no_reassert_after_stop(self):
        await self.configure()
        key = self.section['entities'][0]['entity_key']
        second, settings = fixture(start=780, end=840, key=key, target=23)
        second['enforcement'] = 'strict'
        await self.save(second, settings)
        await self.at(12)
        await self.at(13)
        await self.manual(22)
        await self.at(14)
        await self.manual(20)
        self.assertEqual(self.temperatures, [21, 23, 23, 13])

    async def test_manual_activation_wins_over_shared_strict(self):
        await self.configure()
        key = self.section['entities'][0]['entity_key']
        second, settings = fixture(start=1080, end=1200, key=key, target=23)
        second['activate_now'] = 60
        await self.save(second, settings)
        await self.at(12)
        await self.manager.set_activation(self.revision, second['id'], True)
        await self.manual(18)
        await self.at(13)
        await self.manual(19)
        self.assertEqual(self.temperatures, [21, 23, 13])

    async def test_away_and_disable_suspend_enforcement_until_explicit_resume(self):
        await self.configure()
        await self.at(12)
        await self.manager.set_away(True)
        await self.manual(17)
        await self.manager.set_away(False)
        await self.manual(19)
        await self.manager.set_section_enabled(self.revision, self.section['id'], False)
        await self.manual(18)
        self.assertEqual(self.temperatures, [21, 13, 21, 21, 13])

    async def test_pending_start_survives_disabled_recovery_without_duplicate(self):
        await self.configure()
        self.set_state('climate.kitchen', 'unavailable')
        await self.at(12)
        self.clock = NOW.replace(hour=13)
        await self.restart()
        await self.manual(18)
        self.assertEqual(self.temperatures, [21])
        self.assertFalse(self.manager.snapshot['runtime']['pending'])

    async def test_skipped_once_expires_without_commands(self):
        await self.configure(once=True)
        self.clock = NOW.replace(hour=13)
        await self.restart()
        self.assertFalse(self.manager.public()['active_schedules'][self.section['id']])
        self.assertTrue(self.bands[0]['one_off_run']['skipped'])
        await self.restart()
        await self.at(16)
        self.assertFalse(self.bands)
        self.assertFalse(self.calls)

    async def test_reconnect_and_restart_only_correct_a_delivered_strict_start(self):
        await self.configure()
        await self.at(12)
        self.set_state('climate.kitchen', 'unavailable', 18)
        await self.hass.async_block_till_done()
        await self.manual(18)
        self.assertEqual(self.temperatures, [21, 21])
        await self.restart()
        self.assertEqual(self.temperatures, [21, 21, 21])
        await self.manual(21)
        await self.restart()
        self.assertEqual(self.temperatures, [21, 21, 21])

    async def test_failed_correction_is_cancelled_on_flexible_save(self):
        await self.configure()
        await self.at(12)
        self.fail_entity = 'climate.kitchen'
        await self.manual(19)
        self.assertTrue(self.manager.snapshot['runtime']['errors'])
        await self.save({**self.section, 'enforcement': 'flexible'}, {})
        self.assertFalse(self.manager.snapshot['runtime']['pending'])
        await self.restart()
        self.assertEqual(self.temperatures, [21, 21])

    async def test_sub_and_band_gates_do_not_reassert_on_manual_changes(self):
        await self.configure()
        await self.at(12)
        for kind in ('band', 'sub_schedule'):
            obj = self.bands[0] if kind == 'band' else self.section['sub_schedules'][0]
            path = self.manager.control_states()[obj['id']]['path']
            await self.manager.set_disabled(path, True)
            await self.manual(18)
            before = len(self.calls)
            await self.manager.set_disabled(path, False)
            await self.hass.async_block_till_done()
            await self.manual(19)
            self.assertEqual(len(self.calls), before + 2)
        self.assertEqual(self.temperatures, [21] * 5)

    async def test_one_off_stop_edit_retains_original_strict_owner(self):
        await self.configure(once=True)
        await self.at(12)
        draft = deepcopy(self.section)
        draft['sub_schedules'][0]['bands'][0]['end_minute'] = 900
        await self.save(draft, {})
        await self.manual(19)
        await self.at(15)
        await self.manual(20)
        self.assertEqual(self.temperatures, [21, 21, 13])
        self.assertFalse(self.bands)

    async def test_skipped_whole_one_off_is_removed_at_restart(self):
        await self.configure(once=True)
        self.clock = NOW.replace(hour=17)
        await self.restart()
        self.assertFalse(self.calls)
        self.assertFalse(self.bands)

    async def test_partial_one_off_still_requires_stop_even_with_recovery_disabled(self):
        await self.configure(once=True, start=540)
        await self.manager.tick()
        self.assertEqual(self.temperatures, [21])
        self.clock = NOW.replace(hour=17)
        self.fail_entity = 'climate.kitchen'
        await self.restart()
        self.assertTrue(self.bands[0]['one_off_run']['end_recorded'])
        self.fail_entity = None
        await self.restart()
        self.assertEqual(self.temperatures, [21, 13, 13])
        self.assertFalse(self.bands)
