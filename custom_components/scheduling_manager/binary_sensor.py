"""Read-only Home Assistant entities for saved schedule sections."""

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import slugify

from .const import DOMAIN, SIGNAL_ACTIVITY
from .runtime import ScheduleConfigEntry
from .scheduler import Manager, away_for

PARALLEL_UPDATES = 0


def section_attributes(manager: Manager, section: dict[str, Any], activity: dict[str, Any]) -> dict[str, Any]:
    """Return the documented, read-only representation of a schedule section."""
    return {
        "schedule_id": section["id"],
        "name": section["name"],
        "category": section.get("category"),
        "enabled": section.get("enabled", True),
        "away_enabled": section.get("away_enabled", True),
        "suspended_by_away": away_for(manager.model, section),
        "next_transition": activity["next_transition"],
    }


class ScheduleBinarySensor(BinarySensorEntity):
    """Expose a schedule's effective active state without controlling it."""

    _attr_should_poll = False
    _attr_has_entity_name = True
    _attr_translation_key = "active"

    def __init__(self, manager: Manager, section_id: str, activity: dict[str, Any]) -> None:
        self.manager = manager
        self.section_id = section_id
        self._activity = activity
        self._last = (self.available, self.extra_state_attributes)
        section = self._section
        self._attr_unique_id = f"{DOMAIN}_{section_id}"
        self.entity_id = "binary_sensor.schedule_" + slugify(section["name"])

    @property
    def device_info(self) -> dr.DeviceInfo:
        return dr.DeviceInfo(
            identifiers={(DOMAIN, "schedule_" + self.section_id)},
            name=self._section["name"],
            entry_type=dr.DeviceEntryType.SERVICE,
        )

    @property
    def _section(self) -> dict[str, Any]:
        return self.manager.sections[self.section_id]

    @property
    def available(self) -> bool:
        return not self.manager.closed and self.manager.storage_error is None

    @property
    def is_on(self) -> bool:
        return self._activity["active"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return section_attributes(self.manager, self._section, self._activity)

    @callback
    def update_activity(self, activity: dict[str, Any]) -> None:
        """Push a shared manager refresh into this entity."""
        changed = self._activity != activity
        self._activity = activity
        current = (self.available, self.extra_state_attributes)
        if self.hass is not None and (changed or current != self._last):
            self._last = current
            self.async_write_ha_state()


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ScheduleConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Create and reconcile entities as schedule sections are saved or deleted."""
    manager = entry.runtime_data
    entities: dict[str, ScheduleBinarySensor] = {}

    @callback
    def sync() -> None:
        activity = manager.schedule_activity()
        section_ids = set(activity)
        existing_ids = set(entities)
        for section_id in existing_ids & section_ids:
            entities[section_id].update_activity(activity[section_id])
        for section_id in existing_ids - section_ids:
            sensor = entities.pop(section_id)
            if sensor.hass is not None:
                hass.async_create_task(sensor.async_remove(force_remove=True))
            else:
                registry = er.async_get(hass)
                if eid := registry.async_get_entity_id("binary_sensor", DOMAIN, sensor.unique_id):
                    registry.async_remove(eid)
        new_entities = []
        for section_id in section_ids - existing_ids:
            sensor = ScheduleBinarySensor(manager, section_id, activity[section_id])
            entities[section_id] = sensor
            new_entities.append(sensor)
        if new_entities:
            async_add_entities(new_entities)

    activity = manager.schedule_activity()
    for section_id, state in activity.items():
        entities[section_id] = ScheduleBinarySensor(manager, section_id, state)
    if entities:
        async_add_entities(entities.values())
    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_ACTIVITY, sync))
