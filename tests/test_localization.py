"""Check the actual HA catalogues, placeholder contracts and control identities."""
import json
from pathlib import Path
import re
import unittest

from custom_components.scheduling_manager.switch import DisabledSwitch


ROOT = Path(__file__).resolve().parents[1] / 'custom_components' / 'scheduling_manager'


def flatten(obj, prefix=''):
    for key, value in obj.items():
        path = f'{prefix}.{key}' if prefix else key
        if isinstance(value, dict):
            yield from flatten(value, path)
        else:
            yield path, value


class LocalizationTests(unittest.TestCase):
    def test_all_ha_messages_and_placeholders(self):
        source = dict(flatten(json.loads((ROOT / 'strings.json').read_text())))
        for locale in ('en', 'fr', 'de', 'es', 'nl'):
            translated = dict(flatten(json.loads((ROOT / 'translations' / f'{locale}.json').read_text())))
            with self.subTest(locale=locale):
                self.assertEqual(source.keys(), translated.keys())
                if locale == 'en':
                    self.assertEqual(source, translated)
                for key, text in translated.items():
                    self.assertTrue(text.strip(), key)
                    self.assertEqual(sorted(re.findall(r'{\w+}', text)), sorted(re.findall(r'{\w+}', source[key])), key)
                    if locale != 'en' and text not in ('Visual Scheduler', 'Start', 'Stop'):
                        self.assertNotEqual(source[key], text, key)
                self.assertIn('.storage/scheduling_manager', translated['issues.invalid_storage.description'])
                self.assertIn('schedule_manager', translated['services.set_disabled.fields.path.description'])

    def test_translated_band_name_keeps_machine_ids_and_updates_placeholders(self):
        target = {'path': 'schedule_manager.test.band-start-sunrise-plus-15-stop-1700.disabled',
                  'kind': 'band', 'start': 'sunrise-plus-15', 'stop': '1700'}
        entity = DisabledSwitch(None, 'key', target, {'sunrise': 'Sonnenaufgang'})
        before = entity.entity_id, entity.unique_id
        self.assertEqual(entity.translation_key, 'disabled_band')
        self.assertEqual(entity.translation_placeholders, {'start': 'Sonnenaufgang +15', 'stop': '17:00'})
        entity.update_target({**target, 'stop': '1800'})
        self.assertEqual(entity.translation_placeholders['stop'], '18:00')
        self.assertEqual((entity.entity_id, entity.unique_id), before)
        self.assertEqual(entity.extra_state_attributes['start'], 'sunrise-plus-15')
