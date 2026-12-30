"""Bundled frontend versioning and idempotent, narrowly owned registration."""

from hashlib import sha256
import json
from pathlib import Path
import tempfile
import unittest

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, UrlManager
from homeassistant.core import HomeAssistant

from custom_components.scheduling_manager.frontend import CARD_URL, CARD_VERSION, register_card, unregister_card


class FrontendTests(unittest.IsolatedAsyncioTestCase):
    async def test_registration_is_idempotent_and_never_removes_other_modules(self):
        with tempfile.TemporaryDirectory() as temporary:
            hass = HomeAssistant(temporary)
            changes = []
            modules = UrlManager(lambda change, url: changes.append((change, url)), ['/other-card.js'])
            hass.data[DATA_EXTRA_MODULE_URL] = modules
            try:
                register_card(hass)
                register_card(hass)
                self.assertEqual(changes, [('added', CARD_URL)])
                unregister_card(hass)
                unregister_card(hass)
                self.assertEqual(changes, [('added', CARD_URL), ('removed', CARD_URL)])
                self.assertEqual(modules.urls, frozenset(['/other-card.js']))
            finally:
                await hass.async_stop(force=True)

    def test_hacs_payload_matches_built_card_and_license_notices(self):
        root = Path(__file__).resolve().parents[1]
        component = root / 'custom_components/scheduling_manager'
        self.assertEqual(CARD_VERSION, json.loads((root / 'frontend/package.json').read_text())['version'])
        card = (component / 'www/scheduling-manager-card.js').read_bytes()
        loader = (component / 'www/scheduling-manager-loader.js').read_bytes()
        self.assertEqual(card, (root / 'dist/scheduling-manager-card.js').read_bytes())
        self.assertIn(f"./scheduling-manager-card.js?v={CARD_VERSION}-{sha256(card).hexdigest()[:12]}'", loader.decode())
        self.assertEqual(CARD_URL, f'/scheduling_manager/scheduling-manager-loader.js?v={CARD_VERSION}-{sha256(loader).hexdigest()[:12]}')
        for name in ('LICENSE', 'THIRD_PARTY_NOTICES.md'):
            self.assertEqual((root / name).read_bytes(), (component / name).read_bytes())
