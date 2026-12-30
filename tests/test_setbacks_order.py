"""Independent/shared Stop values, captured Away targets and visual-only order."""
from copy import deepcopy
import unittest

import test_backend
import test_timed_away
from test_backend import NOW, fixture
from custom_components.scheduling_manager.scheduler import member_value
from custom_components.scheduling_manager.binary_sensor import section_attributes
from custom_components.scheduling_manager.validation import Invalid, validate


def temp(value, unit='°C'):
    return {'value': value, 'unit': unit}


class SetbackOrderTests(unittest.IsolatedAsyncioTestCase):
    asyncSetUp = test_timed_away.TimedAwayTests.asyncSetUp
    asyncTearDown = test_timed_away.TimedAwayTests.asyncTearDown
    set_state = test_backend.IntegrationTests.set_state
    save = test_backend.IntegrationTests.save
    at = test_backend.IntegrationTests.at
    restart = test_backend.IntegrationTests.restart

    async def add(self, stop=10, *, key=None, start=720, end=960, shared=False, target=21, category='Heating', one_off=False):
        section, settings = fixture(start=start, end=end, key=key, target=target, shared=shared)
        section['category'] = category
        section['entities'][0]['setback'] = temp(stop)
        if one_off:
            section['sub_schedules'][0]['bands'][0]['one_off'] = True
        if shared:
            next(iter(settings.values()))['setback'] = temp(stop)
        await self.save(section, settings)
        return section['id'], next(iter(settings))

    def section(self, section_id):
        return deepcopy(next(section for section in self.manager.model['schedules'] if section['id'] == section_id))

    async def update(self, section_id, *, stop=None, shared=None, position=None, category=None):
        section = self.section(section_id)
        member = section['entities'][0]
        if stop is not None:
            member['setback'] = temp(stop)
        if shared is not None:
            member['setback_shared'] = shared
        if category is not None:
            section['category'] = category
        settings = deepcopy(self.manager.model['entity_settings'])
        key = member['entity_key']
        if member['setback_shared'] and stop is not None:
            settings[key]['setback'] = temp(stop)
        return await self.manager.save_section(self.manager.model['revision'], 'upsert', section_id,
                                               section, {key: settings[key]}, display_position=position)

    def stop(self, section_id):
        return member_value(self.manager.model, self.section(section_id)['entities'][0], 'end')

    async def test_independent_stops_for_same_entity_dispatch_different_values(self):
        first, key = await self.add(10, end=780)
        second, _ = await self.add(16, key=key, end=840)
        await self.at(12)
        self.calls.clear()
        await self.at(13)
        await self.at(14)
        self.assertEqual([call['temperature'] for call in self.calls], [10, 16])
        self.assertEqual(self.stop(first), temp(10))
        self.assertEqual(self.stop(second), temp(16))
        attrs = section_attributes(self.manager, self.section(first), self.manager.schedule_activity()[first])
        self.assertNotIn('members', attrs)
        self.assertEqual(self.section(first)['entities'][0]['setback'], temp(10))
        self.assertFalse(self.section(first)['entities'][0]['setback_shared'])

    async def test_omitted_sharing_defaults_to_independent_and_existing_edits_stay_local(self):
        section, settings = fixture()
        section['entities'][0].pop('setback_shared')
        await self.save(section, settings)
        key = next(iter(settings))
        other, _ = await self.add(15, key=key)
        self.assertFalse(self.section(section['id'])['entities'][0]['setback_shared'])
        await self.update(section['id'], stop=11)
        self.assertEqual(self.stop(other), temp(15))
        self.assertEqual(self.manager.model['entity_settings'][key]['setback'], temp(13))
        await self.restart()
        self.assertEqual(self.stop(section['id']), temp(11))

    async def test_only_opted_in_members_share_and_unsharing_copies_current_value(self):
        first, key = await self.add(10, shared=True)
        second, _ = await self.add(10, key=key, shared=True)
        independent, _ = await self.add(15, key=key)
        await self.update(first, stop=12)
        self.assertEqual([self.stop(s) for s in (first, second, independent)], [temp(12), temp(12), temp(15)])
        await self.update(second, shared=False)
        await self.update(first, stop=11)
        self.assertEqual([self.stop(s) for s in (first, second, independent)], [temp(11), temp(12), temp(15)])
        await self.update(independent, shared=True)
        self.assertEqual(self.stop(independent), temp(11))

    async def test_legacy_values_become_persistent_independent_copies(self):
        first, key = await self.add(10)
        second, _ = await self.add(15, key=key)
        legacy = deepcopy(self.store.data)
        for section in legacy['model']['schedules']:
            section.pop('display_order', None)
            section['entities'][0].pop('setback')
            section['entities'][0].pop('setback_shared')
        legacy['runtime'].pop('away_targets')
        self.store.data = legacy
        await self.restart()
        self.assertEqual([self.stop(s) for s in (first, second)], [temp(13), temp(13)])
        self.assertEqual(self.manager.model['revision'], legacy['model']['revision'] + 1)
        self.assertTrue(all(not s['entities'][0]['setback_shared'] for s in self.manager.model['schedules']))
        self.assertEqual(self.store.data['model'], self.manager.model)
        self.assertEqual(self.calls, [])
        with self.assertRaises(Invalid):
            await self.manager.save_section(legacy['model']['revision'], 'upsert', first, legacy['model']['schedules'][0])
        await self.update(first, stop=10)
        self.assertEqual(self.stop(second), temp(13))

    async def test_first_opt_in_seeds_pool_from_independent_value(self):
        first, key = await self.add(10)
        other, _ = await self.add(15, key=key)
        await self.update(first, shared=True)
        self.assertEqual(self.stop(first), temp(10))
        self.assertEqual(self.manager.model['entity_settings'][key]['setback'], temp(10))
        self.assertEqual(self.stop(other), temp(15))

    async def test_sharing_only_edits_keep_failed_stop_and_progress(self):
        first, key = await self.add(10, end=780)
        await self.at(12)
        self.fail_entity = 'climate.kitchen'
        await self.at(13)
        before = deepcopy(self.manager.snapshot['runtime'])
        for shared in (True, False):
            await self.update(first, shared=shared)
            self.assertEqual(self.manager.snapshot['runtime'], before)
            self.assertEqual(self.manager.snapshot['runtime']['pending'][key]['temperature'], temp(10))
        self.fail_entity = None
        await self.restart()
        self.assertEqual([c['temperature'] for c in self.calls], [21, 10, 10])

    async def test_independent_units_are_converted_at_dispatch(self):
        first, key = await self.add(10, end=780)
        section = self.section(first)
        section['entities'][0]['setback'] = temp(50, '°F')
        await self.save(section, {key: deepcopy(self.manager.model['entity_settings'][key])})
        await self.at(12)
        await self.at(13)
        self.assertEqual(self.calls[-1]['temperature'], 10)

    async def test_unused_pool_does_not_reject_valid_independent_units(self):
        first, _ = await self.add(10)
        model = deepcopy(self.manager.model)
        model['schedules'][0]['entities'][0].update(target=temp(68, '°F'), setback=temp(50, '°F'))
        fahrenheit = {**test_backend.CAP, 'unit': '°F', 'min': 45, 'max': 95, 'step': 1}
        validate(model, {'climate.kitchen': fahrenheit})
        model['schedules'][0]['entities'][0]['setback_shared'] = True
        with self.assertRaises(Invalid):
            validate(model, {'climate.kitchen': fahrenheit})

    async def test_explicit_schedule_disable_uses_its_own_setback(self):
        first, key = await self.add(10)
        await self.add(15, key=key)
        await self.at(12)
        await self.manager.set_section_enabled(self.manager.model['revision'], first, False)
        self.assertEqual(self.calls[-1]['temperature'], 10)

    async def test_away_captures_active_source_and_does_not_follow_calendar(self):
        first, key = await self.add(10)
        await self.add(16, key=key, start=1080, end=1200)
        await self.at(13)
        await self.manager.set_away(True)
        self.assertEqual(self.calls[-1]['temperature'], 10)
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'][key]['section_id'], first)
        self.calls.clear()
        await self.at(18, 30)
        await self.restart()
        self.assertEqual(self.calls, [])
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'][key]['temperature'], temp(10))
        await self.manager.set_away(False)
        self.assertEqual(self.calls[-1]['temperature'], 21)
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'], {})

    async def test_away_tie_and_inactive_fallback_use_execution_not_display_order(self):
        first, key = await self.add(10)
        second, _ = await self.add(16, key=key)
        await self.update(second, position=0)
        self.assertEqual([s['id'] for s in self.manager.model['schedules']], [first, second])
        await self.manager.set_away(True)
        self.assertEqual(self.calls[-1]['temperature'], 16)
        await self.manager.set_away(False)
        await self.at(13)
        await self.manager.set_away(True)
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'][key]['section_id'], second)
        self.calls.clear()
        await self.update(first, position=0)
        self.assertEqual(self.calls, [])

    async def test_only_selected_setback_edits_update_away_and_deletion_is_quiet(self):
        first, key = await self.add(10)
        second, _ = await self.add(16, key=key, start=1080, end=1200)
        await self.at(13)
        await self.manager.set_away(True)
        self.calls.clear()
        await self.update(second, stop=15)
        self.assertEqual(self.calls, [])
        await self.update(first, stop=11)
        self.assertEqual([c['temperature'] for c in self.calls], [11])
        self.calls.clear()
        await self.manager.save_section(self.manager.model['revision'], 'delete', first)
        self.assertEqual(self.calls, [])
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'][key]['temperature'], temp(11))
        await self.restart()
        self.assertEqual(self.calls, [])

    async def test_legacy_away_upgrade_does_not_issue_new_temperature_commands(self):
        await self.add(10)
        legacy = deepcopy(self.store.data)
        legacy['model']['away'] = True
        legacy['runtime'].pop('away_targets')
        for section in legacy['model']['schedules']:
            section['entities'][0].pop('setback')
            section['entities'][0].pop('setback_shared')
        self.store.data = legacy
        self.clock = NOW.replace(hour=13)
        await self.restart()
        self.assertEqual(self.calls, [])
        self.assertEqual(next(iter(self.manager.snapshot['runtime']['away_targets'].values()))['temperature'], temp(13))

    async def test_shared_edit_updates_captured_away_even_from_another_participant(self):
        first, key = await self.add(13, shared=True)
        second, _ = await self.add(13, key=key, shared=True)
        await self.at(13)
        await self.manager.set_away(True)
        self.calls.clear()
        await self.update(first, stop=14)
        self.assertEqual([c['temperature'] for c in self.calls], [14])
        self.assertEqual(self.manager.snapshot['runtime']['away_targets'][key]['section_id'], second)

    async def test_selected_independent_one_off_keeps_captured_stop_after_edits(self):
        first, _ = await self.add(10, one_off=True)
        await self.at(12)
        await self.update(first, stop=15)
        await self.restart()
        await self.at(16)
        self.assertEqual([c['temperature'] for c in self.calls], [21, 10])
        self.assertEqual(self.section(first)['sub_schedules'][0]['bands'], [])

    async def test_legacy_one_off_snapshot_keeps_its_old_frozen_setback(self):
        first, _ = await self.add(13, one_off=True)
        await self.at(12)
        legacy = deepcopy(self.store.data)
        member = legacy['model']['schedules'][0]['entities'][0]
        frozen = legacy['model']['schedules'][0]['sub_schedules'][0]['bands'][0]['one_off_run']['entities'][0]
        for item in (member, frozen):
            item.pop('setback_shared', None)
            item.pop('setback', None)
        self.store.data = legacy
        await self.restart()
        await self.update(first, stop=10)
        await self.at(16)
        self.assertEqual([c['temperature'] for c in self.calls], [21, 13])

    async def test_failed_one_off_stop_recovers_original_value_after_away_ends(self):
        first, key = await self.add(10, one_off=True)
        await self.add(15, key=key, start=750, end=900, target=19)
        await self.at(12)
        await self.at(12, 30)
        await self.manager.set_away(True)
        self.fail_entity = 'climate.kitchen'
        await self.at(16)
        self.assertEqual(self.calls[-1]['temperature'], 15)
        self.assertEqual(self.manager.snapshot['runtime']['pending'][key]['temperature'], temp(10))
        self.fail_entity = None
        self.clock = NOW.replace(hour=16, minute=30)
        await self.manager.set_away(False)
        await self.restart()
        self.assertEqual([c['temperature'] for c in self.calls], [21, 19, 15, 15, 10])
        self.assertEqual(self.section(first)['sub_schedules'][0]['bands'], [])

    async def test_visual_order_is_category_local_and_keeps_simultaneous_commands(self):
        first, key = await self.add(10, target=21)
        lighting, _ = await self.add(11, key=key, target=19, category='Lighting')
        last, _ = await self.add(12, key=key, target=17)
        cursor = self.manager.snapshot['runtime']['cursor']
        await self.update(last, position=0)
        self.assertEqual(self.manager.snapshot['runtime']['cursor'], cursor)
        self.assertEqual([s['id'] for s in self.manager.model['schedules']], [first, lighting, last])
        self.assertEqual([self.section(s)['display_order'] for s in (last, first, lighting)], [0, 1, 0])
        await self.restart()
        self.assertEqual(self.calls, [])
        await self.at(12)
        self.assertEqual([c['temperature'] for c in self.calls], [21, 19, 17])

    async def test_category_change_and_new_schedule_position_are_display_only(self):
        first, key = await self.add(10)
        other, _ = await self.add(11, key=key, category='Lighting')
        await self.update(first, category='Lighting')
        self.assertEqual([self.section(s)['display_order'] for s in (other, first)], [0, 1])
        section, settings = fixture(key=key, shared=False)
        section['category'] = 'Lighting'
        await self.manager.save_section(self.manager.model['revision'], 'upsert', section['id'], section, settings,
                                        display_position=0)
        self.assertEqual([s['id'] for s in self.manager.model['schedules']], [first, other, section['id']])
        self.assertEqual([self.section(s)['display_order'] for s in (section['id'], other, first)], [0, 1, 2])
        self.assertEqual(self.calls, [])

    async def test_order_save_failure_and_stale_revision_do_not_commit(self):
        first, key = await self.add(10)
        await self.add(15, key=key)
        before = deepcopy(self.manager.model)
        self.store.fail = True
        with self.assertRaises(OSError):
            await self.update(first, position=1)
        self.store.fail = False
        self.assertEqual(self.manager.model, before)
        await self.restart()
        self.assertEqual(self.manager.model, before)
        with self.assertRaises(Invalid):
            await self.manager.save_section(before['revision'] - 1, 'upsert', first, self.section(first), {}, display_position=1)

    async def test_new_fields_are_validated(self):
        first, _ = await self.add(10)
        for invalid in (True, -1, 1.5, '1'):
            with self.assertRaises(Invalid):
                await self.update(first, position=invalid)
        for field, invalid in (('setback_shared', 'yes'), ('setback', temp(100))):
            model = deepcopy(self.manager.model)
            model['schedules'][0]['entities'][0][field] = invalid
            with self.assertRaises(Invalid):
                validate(model, {'climate.kitchen': test_backend.CAP})
