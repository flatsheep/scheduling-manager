"""Manual runs use the same durable transition journal as calendar runs."""
from copy import deepcopy
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

import test_backend
from test_backend import fixture, NOW, uid

from custom_components.scheduling_manager.validation import Invalid
from custom_components.scheduling_manager import websocket_api as api


class ActivationTests(unittest.IsolatedAsyncioTestCase):
    asyncSetUp = test_backend.IntegrationTests.asyncSetUp
    asyncTearDown = test_backend.IntegrationTests.asyncTearDown
    set_state = test_backend.IntegrationTests.set_state
    save = test_backend.IntegrationTests.save
    at = test_backend.IntegrationTests.at
    restart = test_backend.IntegrationTests.restart

    async def setup_schedule(self, mode=60):
        self.states = []

        async def switch(call):
            self.states.append(call.service)

        self.hass.services.async_register('switch', 'turn_on', switch)
        self.hass.services.async_register('switch', 'turn_off', switch)
        self.hass.states.async_set('switch.test', 'off')
        section, settings = fixture()
        if mode is not None:
            section['activate_now'] = mode
        key = uid()
        settings[key] = {'entity_id': 'switch.test'}
        section['entities'].append({'entity_key': key, 'start_state': 'on', 'end_state': 'off'})
        self.sid = section['id']
        await self.save(section, settings)

    async def activate(self, active=True, minutes=None):
        return await self.manager.set_activation(self.manager.model['revision'], self.sid, active, minutes)

    def temperatures(self):
        return [call['temperature'] for call in self.calls]

    async def test_non_admin_activation_requires_control_of_all_members_and_does_not_allow_edits(self):
        await self.setup_schedule()
        permissions = {'climate.kitchen': {POLICY_READ, POLICY_CONTROL}, 'switch.test': {POLICY_READ}}
        user = SimpleNamespace(is_admin=False, permissions=SimpleNamespace(
            check_entity=lambda eid, policy: policy in permissions.get(eid, set()),
        ))
        connection = SimpleNamespace(user=user, send_error=Mock(), send_result=Mock())
        revision = self.manager.model['revision']
        msg = {'id': 1, 'section_id': self.sid, 'expected_revision': revision, 'active': True}

        with patch.object(api, 'get_manager', return_value=self.manager):
            # A hidden member must still be checked against the original schedule.
            for allowed in ({POLICY_READ}, set()):
                permissions['switch.test'] = allowed
                await api.get.__wrapped__(self.hass, connection, {'id': 2})
                payload = connection.send_result.call_args.args[1]
                self.assertEqual(payload['activation_allowed'], [])
                self.assertFalse(payload['editable'])
                await api.activation.__wrapped__(self.hass, connection, msg)
                self.assertEqual(connection.send_error.call_args.args[1], 'unauthorized')
                self.assertFalse(self.manager.public()['activation_until'])
                self.assertEqual(self.states, [])
                self.assertEqual(self.temperatures(), [])

            permissions['switch.test'] = {POLICY_READ, POLICY_CONTROL}
            await api.activation.__wrapped__(self.hass, connection, msg)
            await self.hass.async_block_till_done()
            payload = connection.send_result.call_args.args[1]
            self.assertEqual(payload['activation_allowed'], [self.sid])
            self.assertFalse(payload['editable'])
            self.assertIn(self.sid, payload['activation_until'])
            self.assertEqual(self.states, ['turn_on'])

            permissions['switch.test'] = {POLICY_READ}
            await api.activation.__wrapped__(self.hass, connection, {**msg, 'active': False})
            self.assertEqual(connection.send_error.call_args.args[1], 'unauthorized')
            self.assertIn(self.sid, self.manager.public()['activation_until'])
            permissions['switch.test'].add(POLICY_CONTROL)
            await api.activation.__wrapped__(self.hass, connection, {**msg, 'active': False})
            await self.hass.async_block_till_done()
            self.assertEqual(self.states, ['turn_on', 'turn_off'])
            self.assertEqual(self.temperatures(), [21, 13])
            self.assertFalse(self.manager.public()['activation_until'])

            await api.save.__wrapped__(self.hass, connection, {**msg, 'operation': 'delete'})
            self.assertEqual(connection.send_error.call_args.args[1], 'unauthorized')
            await api.section_enabled.__wrapped__(self.hass, connection, {**msg, 'enabled': False})
            self.assertEqual(connection.send_error.call_args.args[1], 'unauthorized')
            self.assertTrue(self.manager.model['schedules'][0]['enabled'])
            self.assertEqual(self.manager.model['revision'], revision)

    async def test_fixed_run_survives_restart_and_expires_without_replaying_start(self):
        await self.setup_schedule()
        revision = self.manager.model['revision']
        result = await self.activate()
        self.assertEqual(result['model']['revision'], revision)
        self.assertEqual(result['activation_until'][self.sid], NOW.replace(hour=11).isoformat())
        self.assertFalse(result['active_schedules'][self.sid])
        self.clock = NOW.replace(minute=30)
        await self.restart()
        self.assertEqual(self.temperatures(), [21])
        self.assertEqual(self.states, ['turn_on'])
        await self.at(11)
        self.assertEqual(self.temperatures(), [21, 13])
        self.assertEqual(self.states, ['turn_on', 'turn_off'])
        self.assertFalse(self.manager.public()['activation_until'])

    async def test_calendar_start_wins_at_same_instant_and_blocks_activation(self):
        await self.setup_schedule(120)
        await self.activate()
        await self.at(12)
        self.assertFalse(self.manager.public()['activation_until'])
        self.assertEqual(self.temperatures(), [21, 21])
        self.assertEqual(self.states, ['turn_on', 'turn_on'])
        with self.assertRaisesRegex(Invalid, 'Schedule active already'):
            await self.activate()
        await self.at(16)
        self.assertEqual(self.states, ['turn_on', 'turn_on', 'turn_off'])

    async def test_calendar_takes_over_before_expiry_while_offline(self):
        await self.setup_schedule(180)
        await self.activate()
        self.clock = NOW.replace(hour=14)
        await self.restart()
        self.assertEqual(self.temperatures(), [21, 21])
        self.assertFalse(self.manager.public()['activation_until'])

    async def test_prompt_validates_duration_and_stop_is_idempotent(self):
        await self.setup_schedule('prompt')
        for invalid in (None, True, 0, 14, 16, 375, 60.0):
            with self.assertRaises(Invalid):
                await self.activate(minutes=invalid)
        await self.activate(minutes=360)
        await self.activate(False)
        await self.activate(False)
        self.assertEqual(self.temperatures(), [21, 13])
        self.assertEqual(self.states, ['turn_on', 'turn_off'])

    async def test_disabled_and_away_interrupt_and_block_manual_run(self):
        await self.setup_schedule()
        await self.activate()
        await self.manager.set_section_enabled(self.manager.model['revision'], self.sid, False)
        with self.assertRaisesRegex(Invalid, 'Enable this schedule first'):
            await self.activate()
        await self.manager.set_section_enabled(self.manager.model['revision'], self.sid, True)
        await self.activate()
        await self.manager.set_away(True)
        with self.assertRaisesRegex(Invalid, 'suspended by Away'):
            await self.activate()
        self.assertEqual(self.states, ['turn_on', 'turn_off', 'turn_on', 'turn_off'])
        self.assertFalse(self.manager.public()['activation_until'])

    async def test_edit_duration_keeps_run_but_removing_entity_ends_previous_run(self):
        await self.setup_schedule()
        result = await self.activate()
        section = deepcopy(self.manager.model['schedules'][0])
        section['activate_now'] = 15
        await self.save(section, {})
        self.assertEqual(self.manager.public()['activation_until'], result['activation_until'])
        self.assertEqual(self.temperatures(), [21])
        section['entities'].pop()
        section['entities'][0]['setback_shared'] = False
        section['entities'][0]['setback']['value'] = 15
        await self.save(section, {})
        self.assertEqual(self.temperatures(), [21, 13])
        self.assertEqual(self.states, ['turn_on', 'turn_off'])
        self.assertFalse(self.manager.public()['activation_until'])
        self.assertFalse(self.manager.snapshot['runtime']['pending'])

    async def test_turning_feature_off_ends_run(self):
        await self.setup_schedule()
        await self.activate()
        section = deepcopy(self.manager.model['schedules'][0])
        section.pop('activate_now')
        await self.save(section, {})
        with self.assertRaisesRegex(Invalid, 'Enable Activate Now'):
            await self.activate()
        self.assertEqual(self.states, ['turn_on', 'turn_off'])

    async def test_removed_entity_end_survives_restart_until_entity_recovers(self):
        await self.setup_schedule()
        await self.activate()
        self.hass.states.async_set('switch.test', 'unavailable')
        await self.hass.async_block_till_done()
        section = deepcopy(self.manager.model['schedules'][0])
        removed = section['entities'].pop()['entity_key']
        await self.save(section, {})
        self.assertNotIn(removed, self.manager.model['entity_settings'])
        self.assertIn(removed, self.manager.public()['status'])
        await self.restart()
        self.hass.states.async_set('switch.test', 'on')
        await self.hass.async_block_till_done()
        self.assertEqual(self.states, ['turn_on', 'turn_off'])
        self.assertFalse(self.manager.snapshot['runtime']['pending'])
