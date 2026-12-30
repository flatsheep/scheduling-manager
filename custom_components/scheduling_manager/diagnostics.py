"""Allowlisted aggregate diagnostics."""

from typing import Any

from homeassistant.core import HomeAssistant

from .runtime import ScheduleConfigEntry


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ScheduleConfigEntry) -> dict[str, Any]:
    """Never include a copy of the model, journal or exceptions."""
    manager = entry.runtime_data
    runtime = manager.snapshot["runtime"]
    return {
        "capabilities": {"cached_entities": len(manager.snapshot["capabilities"])},
        "schedules": len(manager.model["schedules"]),
        "pending": len(runtime["pending"]),
        "orphaned": sum("removed_setting" in cmd for cmd in runtime["pending"].values()),
        "errors": len(runtime["errors"]),
        "storage_error": bool(manager.storage_error),
    }
