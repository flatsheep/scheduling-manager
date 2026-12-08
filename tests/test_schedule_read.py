"""Public read-only service permissions, unload recovery and non-mutation."""
from copy import deepcopy
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch

from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError, Unauthorized

import test_backend
from test_backend import fixture
from custom_components.scheduling_manager.services import async_register


class ScheduleReadTests(unittest.IsolatedAsyncioTestCase):
    set_state = test_backend.IntegrationTests.set_state
    save = test_backend.IntegrationTests.save
    asyncSetUp = test_backend.IntegrationTests.asyncSetUp
    asyncTearDown = test_backend.IntegrationTests.asyncTearDown

    async def read(self, **kwargs):
        return await self.hass.services.async_call("scheduling_manager", "get_schedule", {},
            blocking=True, return_response=True, **kwargs)

    async def test_read_is_independent_non_mutating_and_survives_manager_replacement(self):
        section, settings = fixture()
        await self.save(section, settings)
        await self.hass.async_block_till_done()
        await async_register(self.hass)
        before = deepcopy(self.manager.snapshot)
        calls = deepcopy(self.calls)
        with patch("custom_components.scheduling_manager.services.get_manager", return_value=self.manager):
            result = await self.read()
            self.assertEqual(result["model"], self.manager.model)
            self.assertIn("solar_times", result)
            self.assertFalse(result["editable"])
            result["model"]["schedules"].clear()
            self.assertEqual(self.manager.snapshot, before)
            self.assertEqual(self.calls, calls)
        with patch("custom_components.scheduling_manager.services.get_manager", return_value=None):
            with self.assertRaises(HomeAssistantError):
                await self.read()
        with patch("custom_components.scheduling_manager.services.get_manager", return_value=self.manager):
            self.assertEqual((await self.read())["model"], before["model"])

    async def test_signed_in_read_uses_entity_permissions_and_rejects_missing_user(self):
        section, settings = fixture()
        await self.save(section, settings)
        await async_register(self.hass)
        self.hass.auth = SimpleNamespace(async_get_user=AsyncMock())
        viewer = SimpleNamespace(is_admin=False, permissions=SimpleNamespace(check_entity=lambda *_: False))
        self.hass.auth.async_get_user.return_value = viewer
        with patch("custom_components.scheduling_manager.services.get_manager", return_value=self.manager):
            result = await self.read(context=Context(user_id="restricted"))
            self.assertEqual(result["model"]["entity_settings"], {})
            self.assertEqual(result["model"]["schedules"], [])
            self.assertFalse(result["editable"])
            viewer.permissions.check_entity = lambda *_: True
            result = await self.read(context=Context(user_id="reader"))
            self.assertEqual(len(result["model"]["schedules"]), 1)
            self.hass.auth.async_get_user.return_value = None
            with self.assertRaises(Unauthorized):
                await self.read(context=Context(user_id="removed"))
