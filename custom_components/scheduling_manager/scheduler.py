"""Serialized, journalled transition scheduler. No thermostat ownership loop."""
import asyncio
from collections import deque
from collections.abc import Callable
from copy import deepcopy
from datetime import date, timedelta, tzinfo
import logging
from typing import Any

from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_point_in_utc_time
from homeassistant.helpers.importlib import async_import_module
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .capabilities import read_capabilities, cache_valid
from .actions import state_action
from .const import DOMAIN, SIGNAL, VERSION
from .events import band_active, compile_events, section_active, wall_instant
from .bands import band_disabled
from .controls import control_states, matches_path
from .dynamic import SOLAR_EVENTS, SolarTimes
from .storage import inspect_store
from . import one_off
from .setbacks import setback, prepare_members, initialise_pools
from .ordering import place as place_display
from .validation import Invalid, activation_minutes, away_time, identifier, require, temperature, validate

_LOGGER = logging.getLogger(__name__)
UNTIL_UNSET = object()
ALREADY_ACTIVE = "Schedule active already, this feature is to activate a schedule that is not active"
CAPABILITY_FIELDS = ("options", "supported_features", "min", "max", "step", "min_temp", "max_temp",
                     "target_temp_step", "operation_list", "unit_of_measurement", "pattern",
                     "has_date", "has_time", "code_arm_required", "code_format")


def climate(model, key):
    return model["entity_settings"][key]["entity_id"].startswith("climate.")


def away_for(model, section):
    return model["away"] and section.get("away_enabled", True)


def member_value(model, member, endpoint):
    key = member["entity_key"]
    if climate(model, key):
        return member["target"] if endpoint == "start" else setback(model, member)
    return member["start_state" if endpoint == "start" else "end_state"]


def record_value(record):
    return record.get("temperature", record.get("state"))


def member_unit(member, endpoint):
    return member.get(endpoint + "_unit")


def execution_section(section):
    """Display metadata must never invalidate desired actions or Away history."""
    # Canonical member.setback mirrors the effective Stop, including shared pools.
    # Changing only the sharing preference must not discard an undelivered Stop.
    return {"entities": [{key: value for key, value in member.items() if key != "setback_shared"}
                         for member in section["entities"]],
            "enabled": section.get("enabled", True),
            "away_enabled": section.get("away_enabled", True),
            "sub_schedules": [{**{field: sub[field] for field in ("id", "days", "bands")},
                               "enabled": sub.get("enabled", True), "disabled_until": sub.get("disabled_until")}
                               for sub in section["sub_schedules"]]}


def execution_setting(model, key):
    return {field: value for field, value in model["entity_settings"].get(key, {}).items() if field != "setback"}


def initial(now, zone):
    return {
        "schema_version": VERSION,
        "model": {"revision": 0, "away": False, "entity_settings": {}, "schedules": []},
        "runtime": {"cursor": now.isoformat(), "zone": zone, "sequence": 0,
                    "normal": {}, "pre_away": {}, "away_logical": {}, "pending": {}, "errors": {}, "away_targets": {}},
        "capabilities": {},
    }


class Manager:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.store: Store[dict[str, Any]] = Store(hass, VERSION, DOMAIN)
        self.lock = asyncio.Lock()
        self.snapshot: dict[str, Any] = {}
        self.cancel_timer: Callable[[], None] | None = None
        self.unsubscribers: list[Callable[[], None]] = []
        self.closed = False
        self.generation = 0
        self.storage_error: str | None = None
        self.command_contexts: deque[str] = deque(maxlen=512)
        self.zone: tzinfo = dt_util.UTC
        self._zone_name: str | None = None
        self._solar = SolarTimes(hass, self.zone)
        self.solar: Callable[[date, str], int | None] = self._solar
        self.entity_keys: dict[str, set[str]] = {}
        self.entity_domains: set[str] = set()
        self._index_signature: tuple[tuple[str, str], ...] | None = None
        self._notification: asyncio.Handle | None = None
        self._dispatch_task: asyncio.Task | None = None

    @property
    def model(self) -> dict[str, Any]:
        return self.snapshot["model"]

    async def start(self) -> None:
        # HA's solar helper imports Astral lazily. Load it in HA's import executor
        # before the first synchronous calculation on the event loop.
        await async_import_module(self.hass, "astral.sun")
        if isinstance(self.store, Store):
            await self.hass.async_add_executor_job(inspect_store, self.store.path)
        stored = await self.store.async_load()
        self.snapshot = stored if stored is not None else initial(dt_util.utcnow(), self.hass.config.time_zone)
        require(self.snapshot.get("schema_version") == VERSION, "storage", "Unsupported schema version")
        require(isinstance(self.snapshot.get("runtime"), dict), "storage", "Invalid runtime journal")
        cached = self.snapshot.get("capabilities", {})
        entity_ids = {setting["entity_id"] for setting in self.model["entity_settings"].values()}
        current = read_capabilities(self.hass, cached, entity_ids)
        # Saved values may become unsupported after a mode/unit change. Loading
        # still succeeds; current capabilities are authoritative at dispatch.
        canonical = validate(self.model, {**current, **cached})
        legacy_setbacks = any("setback_shared" not in member and "setback" not in member and climate(self.model, member["entity_key"])
                              for section in self.model["schedules"] for member in section["entities"])
        if legacy_setbacks:
            # Opt-out conversion changes configuration ownership even though the
            # temperatures stay equal. Reject drafts opened by the old client.
            canonical["revision"] += 1
        migrated = canonical != self.model or "away_targets" not in self.snapshot["runtime"]
        self.snapshot["model"] = canonical
        self.snapshot["capabilities"] = cache_valid(current, cached, entity_ids)
        runtime = self.snapshot["runtime"]
        runtime.setdefault("away_targets", {})
        activations = runtime.get("activations", {})
        require(isinstance(activations, dict), "storage.activations", "Invalid activation journal")
        for deadline in activations.values():
            away_time(deadline)
        require(dt_util.parse_datetime(runtime.get("cursor", "")) is not None, "storage.cursor", "Invalid progress cursor")
        for field in ("normal", "pre_away", "away_logical", "pending", "errors", "away_targets"):
            require(isinstance(runtime.get(field), dict), f"storage.{field}", "Invalid journal")
        require(type(runtime.get("sequence")) is int, "storage.sequence", "Invalid sequence")
        self._reindex()
        self.unsubscribers.extend([
            self.hass.bus.async_listen("state_changed", self._state_changed),
            self.hass.bus.async_listen("entity_registry_updated", self._registry_changed),
            self.hass.bus.async_listen("core_config_updated", self._timezone_changed),
            self.hass.bus.async_listen("service_registered", self._service_registered),
            self.hass.bus.async_listen("device_registry_updated", self._location_changed),
            self.hass.bus.async_listen("area_registry_updated", self._location_changed),
            self.hass.bus.async_listen("floor_registry_updated", self._location_changed),
        ])
        await self._refresh_environment()
        async with self.lock:
            candidate = deepcopy(self.snapshot)
            self._ensure_away_targets(candidate, dt_util.utcnow())
            if migrated or candidate != self.snapshot:
                await self._persist(candidate)
        await self.tick()
        async with self.lock:
            caps = self.capabilities(set(self.entity_keys))
            available = {key for eid, keys in self.entity_keys.items() if caps.get(eid, {}).get("available") for key in keys}
            await self._drain(available)

    async def stop(self) -> None:
        self.closed = True
        self.generation += 1
        if self._notification:
            self._notification.cancel()
            self._notification = None
        if self.cancel_timer:
            self.cancel_timer()
        for unsub in self.unsubscribers:
            unsub()
        self.unsubscribers.clear()
        # A dispatch already holding the lock completes before unload returns.
        async with self.lock:
            pass

    def public(self) -> dict[str, Any]:
        now = dt_util.utcnow()
        upcoming = compile_events(self.model, self.zone, now, now + timedelta(days=8), self.solar) if any(one_off.bands(self.model)) else []
        one_off_status = {}
        for _, _, band in one_off.bands(self.model):
            run = band.get("one_off_run")
            event = next((e for e in upcoming if e.band_id == band["id"]), None)
            one_off_status[band["id"]] = {"status": ("Stop pending" if run.get("end_recorded") else "Running") if run else "Waiting",
                                         "start": run["start"] if run else event.one_off["start"] if event else None,
                                         "end": run["end"] if run else event.one_off["end"] if event else None}
        today = now.astimezone(self.zone).date()
        solar_times = {str(day): {event: self.solar(day, event) for event in SOLAR_EVENTS}
                       for day in (today + timedelta(days=i) for i in range(8))}
        return {"model": deepcopy(self.model), "timezone": self.snapshot["runtime"]["zone"], "one_off_status": one_off_status,
                  "solar_times": solar_times,
                  "activation_until": dict(self.snapshot["runtime"].get("activations", {})),
                "active_schedules": {section["id"]: not away_for(self.model, section) and
                                      section_active(section, self.zone, now, self.solar)
                                     for section in self.model["schedules"]},
                 "status": deepcopy(self.snapshot["runtime"]["errors"]),
                 "applying": any(key not in self.snapshot["runtime"]["errors"] for key in self.snapshot["runtime"]["pending"]),
                  "storage_error": self.storage_error}

    def schedule_activity(self) -> dict[str, dict[str, Any]]:
        """Return effective activity and the next scheduled endpoint per section."""
        now = dt_util.utcnow()
        events = compile_events(
            self.model, self.zone, now, now + timedelta(days=8), self.solar
        )
        next_events: dict[str, Any] = {}
        for event in events:
            next_events.setdefault(event.section["id"], event)
        return {
            section["id"]: {
                "active": not away_for(self.model, section)
                and section_active(section, self.zone, now, self.solar),
                "next_transition": (
                    {"at": event.instant.isoformat(), "endpoint": event.endpoint}
                    if (event := next_events.get(section["id"]))
                    else None
                ),
            }
            for section in self.model["schedules"]
        }

    def capabilities(self, entity_ids: set[str] | None = None) -> dict[str, Any]:
        return read_capabilities(self.hass, self.snapshot["capabilities"], entity_ids)

    def _reindex(self):
        settings = self.model["entity_settings"]
        orphans = {key: command["removed_setting"] for key, command in self.snapshot["runtime"]["pending"].items()
                   if "removed_setting" in command}
        signature = tuple((key, setting["entity_id"]) for group in (orphans, settings) for key, setting in group.items())
        if signature == self._index_signature:
            return
        self._index_signature = signature
        self.entity_keys = {}
        for key, eid in signature:
            self.entity_keys.setdefault(eid, set()).add(key)
        self.entity_domains = {eid.split(".", 1)[0] for eid in self.entity_keys}

    async def _persist(self, candidate):
        entity_ids = {setting["entity_id"] for setting in candidate["model"]["entity_settings"].values()}
        entity_ids.update(command["removed_setting"]["entity_id"] for command in candidate["runtime"]["pending"].values()
                          if "removed_setting" in command)
        candidate["capabilities"] = cache_valid({}, candidate["capabilities"], entity_ids)
        try:
            await self.store.async_save(candidate)
        except Exception as err:
            self.storage_error = str(err) or type(err).__name__
            self._notify()
            raise
        self.snapshot = candidate
        self._reindex()
        self.storage_error = None

    def _notify(self):
        if self.closed or self._notification:
            return

        @callback
        def publish():
            self._notification = None
            if not self.closed:
                async_dispatcher_send(self.hass, SIGNAL)

        self._notification = self.hass.loop.call_soon(publish)

    def _arm(self):
        if self.cancel_timer:
            self.cancel_timer()
            self.cancel_timer = None
        if self.closed:
            return
        now = dt_util.utcnow()
        cursor = dt_util.parse_datetime(self.snapshot["runtime"]["cursor"])
        overdue = compile_events(self.model, self.zone, cursor, now, self.solar) if cursor < now else []
        events = compile_events(self.model, self.zone, max(now, cursor), max(now, cursor) + timedelta(days=8), self.solar)
        # Refresh the published daily solar table at least daily, even when the
        # next device transition is several days away.
        when = min(events[0].instant, now + timedelta(days=1)) if events else now + timedelta(days=1)
        if overdue:
            when = now
        if deadline := self.model.get("away_until"):
            when = min(when, max(now, away_time(deadline)))
        for deadline in self.snapshot["runtime"].get("activations", {}).values():
            when = min(when, max(now, away_time(deadline)))
        for section in self.model["schedules"]:
            for sub in section["sub_schedules"]:
                for band in [sub, *sub["bands"]]:
                    if not band.get("enabled", True) and band.get("disabled_until"):
                        expiry = away_time(band["disabled_until"])
                        if expiry > now:
                            when = min(when, expiry)
        if self.storage_error and when <= now:
            when = now + timedelta(seconds=60)
        if self.storage_error and any(one_off.bands(self.model)):
            when = min(when, now + timedelta(seconds=60))
        token = self.generation

        @callback
        def due(_):
            self.hass.async_create_task(self.tick(token))

        self.cancel_timer = async_track_point_in_utc_time(self.hass, due, when)

    def _desired(self, candidate, key, value, source, state_unit=None, only_if_changed=False):
        runtime = candidate["runtime"]
        runtime["sequence"] += 1
        command = {"temperature" if climate(candidate["model"], key) else "state": deepcopy(value), "source": source, "sequence": runtime["sequence"]}
        if state_unit is not None:
            command["state_unit"] = state_unit
        if only_if_changed:
            command["only_if_changed"] = True
        runtime["pending"][key] = command
        runtime["errors"].pop(key, None)

    def _normal(self, candidate, key, value, source, **metadata):
        runtime = candidate["runtime"]
        record = {"temperature" if climate(candidate["model"], key) else "state": deepcopy(value),
                  "source": source, "sequence": runtime["sequence"] + 1, **metadata}
        runtime["normal"][key] = record
        if candidate["model"]["away"]:
            runtime["away_logical"][key] = record

    def _cancel_source_pending(self, candidate, source, keys=None):
        runtime = candidate["runtime"]
        removed = {k for k, c in runtime["pending"].items() if c.get("source") == source and (keys is None or k in keys)
                   and not (c.get("one_off_id") and c.get("endpoint") == "end")
                   and not (c.get("removed_setting") or c.get("activation_away_end"))}
        for key in removed:
            runtime["pending"].pop(key, None)
            runtime["errors"].pop(key, None)

    def _away_climate(self, model):
        return {m["entity_key"] for s in model["schedules"] if s.get("away_enabled", True)
                for m in s["entities"] if climate(model, m["entity_key"])}

    def _choose_away_target(self, model, key, at):
        participants = [(section, member) for section in model["schedules"] if section.get("away_enabled", True)
                        for member in section["entities"] if member["entity_key"] == key]
        active = [(section, member) for section, member in participants
                  if section_active(section, self.zone, at, self.solar)]
        section, member = (active or participants)[-1]
        return {"section_id": section["id"], "temperature": deepcopy(setback(model, member))}

    def _ensure_away_targets(self, candidate, at):
        targets = candidate["runtime"].setdefault("away_targets", {})
        if not candidate["model"]["away"]:
            targets.clear()
            return
        included = self._away_climate(candidate["model"])
        for key in set(targets) - included:
            targets.pop(key)
        for key in included - set(targets):
            targets[key] = self._choose_away_target(candidate["model"], key, at)

    def _away_value(self, candidate, key, fallback):
        return candidate["runtime"].get("away_targets", {}).get(key, {}).get("temperature", fallback)

    def _refresh_away_targets(self, candidate, at):
        """Calendar progress never reselects Away; explicit selected-value edits do."""
        self._ensure_away_targets(candidate, at)
        model = candidate["model"]
        for key, record in candidate["runtime"]["away_targets"].items():
            section = next((s for s in model["schedules"] if s["id"] == record.get("section_id") and s.get("away_enabled", True)), None)
            member = next((m for m in section["entities"] if m["entity_key"] == key), None) if section else None
            if member is not None:
                record["temperature"] = deepcopy(setback(model, member))
            else:
                # Deleting a source cancels its work without issuing commands.
                # Retain the captured Away value for any remaining participants.
                record["section_id"] = None

    def _activation_endpoint(self, candidate, section, endpoint, value_model=None, *, entering_away=False):
        model = candidate["model"]
        value_model = value_model or model
        for member in section["entities"]:
            key = member["entity_key"]
            unit = member_unit(member, endpoint)
            value = member_value(value_model, member, endpoint)
            if key in model["entity_settings"]:
                self._normal(candidate, key, value, section["id"], control="activate_now",
                             **({"state_unit": unit} if unit is not None else {}))
                self._desired(candidate, key, value, section["id"], unit)
                if entering_away and not climate(model, key):
                    candidate["runtime"]["pending"][key]["activation_away_end"] = True
            else:
                # The old membership still needs its End after an atomic Save,
                # even if the entity no longer appears in any schedule.
                runtime = candidate["runtime"]
                runtime["sequence"] += 1
                runtime["errors"].pop(key, None)
                command = {"temperature" if climate(value_model, key) else "state": deepcopy(value),
                           "source": section["id"], "sequence": runtime["sequence"],
                           "removed_setting": deepcopy(value_model["entity_settings"][key])}
                if unit is not None:
                    command["state_unit"] = unit
                runtime["pending"][key] = command

    def _drop_activation(self, candidate, section_id):
        runtime = candidate["runtime"]
        if activations := runtime.get("activations"):
            deadline = activations.pop(section_id, None)
            if not activations:
                runtime.pop("activations")
            return deadline
        return None

    def _expire_activations(self, candidate, through, *, inclusive=True):
        activations = candidate["runtime"].get("activations", {})
        for deadline, section_id in sorted((away_time(at), sid) for sid, at in activations.items()):
            if deadline > through or (deadline == through and not inclusive):
                break
            self._drop_activation(candidate, section_id)
            section = next((s for s in candidate["model"]["schedules"] if s["id"] == section_id), None)
            if section is not None:
                self._activation_endpoint(candidate, section, "end")

    def _record_events(self, candidate, events, skip_state_sources=frozenset(), value_model=None, skip_all_sources=frozenset(), through=None):
        """Journal ordered logical progress without writes or physical actions."""
        runtime = candidate["runtime"]
        value_model = value_model or candidate["model"]
        for source in skip_state_sources:
            self._cancel_source_pending(candidate, source, {key for key in runtime["pending"] if key in candidate["model"]["entity_settings"] and not climate(candidate["model"], key)})
        batches = []
        for event in events:
            if runtime.get("activations"):
                self._expire_activations(candidate, event.instant, inclusive=False)
            if event.one_off and event.section["id"] in skip_all_sources and not any(
                    b["id"] == event.band_id and b.get("one_off_run") for _, _, b in one_off.bands(candidate["model"])):
                continue
            if runtime.get("activations") and event.section["id"] not in skip_all_sources:
                self._drop_activation(candidate, event.section["id"])
            one_off.record(candidate, event)
            event_model = {**value_model, "entity_settings": event.one_off["settings"]} if event.one_off else value_model
            cleanup = bool(event.one_off and event.endpoint == "end")
            for member in event.section["entities"]:
                key = member["entity_key"]
                if key not in candidate["model"]["entity_settings"]:
                    continue
                normal = member_value(event_model, member, event.endpoint)
                unit = member_unit(member, event.endpoint)
                self._normal(candidate, key, normal, event.section["id"], occurrence=event.occurrence, **({"state_unit": unit} if unit is not None else {}))
                if not cleanup and (away_for(value_model, event.section) or event.section["id"] in skip_all_sources or (event.section["id"] in skip_state_sources and not climate(candidate["model"], key))):
                    # Away suspends every normal endpoint, retaining logical
                    # progress without repeating climate setback commands.
                    self._cancel_source_pending(candidate, event.section["id"], {key})
                    runtime["sequence"] += 1
                    continue
                desired = normal
                self._desired(candidate, key, desired, event.section["id"], unit)
                if event.one_off:
                    runtime["pending"][key].update(one_off_id=event.band_id, endpoint=event.endpoint)
                batches.append((key, deepcopy(runtime["pending"][key]), event))
        if through is not None:
            self._expire_activations(candidate, through)
        return batches

    async def _advance(self, now, skip_state_sources=frozenset(), skip_all_sources=frozenset(), skip_one_off_ids=frozenset()):
        await self._expire_away(now)
        candidate = deepcopy(self.snapshot)
        self._ensure_away_targets(candidate, now)
        runtime = candidate["runtime"]
        cursor = dt_util.parse_datetime(runtime["cursor"])
        due = any(away_time(at) <= now for at in runtime.get("activations", {}).values())
        if now <= cursor and not due:
            return
        events = compile_events(candidate["model"], self.zone, cursor, now, self.solar)
        events = [event for event in events if event.band_id not in skip_one_off_ids]
        # Ordinary same-instant batches retain each command, except DST collapse.
        # Late timers/downtime coalesce to each entity's final desired command.
        live = events and not due and (now - events[0].instant).total_seconds() < 2
        batches = self._record_events(candidate, events, skip_state_sources, skip_all_sources=skip_all_sources, through=now)
        runtime["cursor"] = max(now, cursor).isoformat()
        await self._persist(candidate)  # desired journal exists before service calls
        if live:
            # A spring gap collapses multiple distinct local times onto one UTC
            # instant: coalesce only those physical effects, retaining logical order.
            collapsed = len({e.order[0] for e in events}) > len({e.instant for e in events})
            if not collapsed:
                for key, command, _ in batches:
                    await self._send(key, command)
                return
        await self._drain(skip_one_off_ids=skip_one_off_ids)

    async def tick(self, token=None):
        async with self.lock:
            if self.closed or (token is not None and token != self.generation):
                return
            try:
                await self._advance(dt_util.utcnow())
                # Also recovers work journalled just before a crash.
                await self._drain()
                await self._finish_one_off()
            except Exception:
                _LOGGER.exception("Scheduler persistence/dispatch failed")
            finally:
                self._arm()
                self._notify()

    async def _send(self, key, command):
        setting = command.get("removed_setting") or self.model["entity_settings"].get(key)
        if not setting or self.closed:
            return
        eid = setting["entity_id"]
        is_climate = eid.startswith("climate.")
        source = next((s for s in self.model["schedules"] if s["id"] == command.get("source")), None)
        cleanup = command.get("one_off_id") and command.get("endpoint") == "end"
        if source and away_for(self.model, source) and not is_climate and not cleanup and not (command.get("activation_away_end") or command.get("removed_setting")):
            candidate = deepcopy(self.snapshot)
            self._cancel_source_pending(candidate, source["id"], {key})
            await self._persist(candidate)
            return
        cap = self.capabilities({eid}).get(eid)
        context = Context()
        self.command_contexts.append(context.id)
        error = None
        try:
            if cap is None or not cap["available"]:
                raise Invalid(eid, "Entity unavailable; newest transition is pending")
            if is_climate:
                requested = self._away_value(self.snapshot, key, command["temperature"]) if source and away_for(self.model, source) else command["temperature"]
                service, data = "set_temperature", {"temperature": temperature(requested, cap, eid)}
            else:
                if cap.get("kind") == "number" and "state_unit" in command:
                    require(command["state_unit"] == (cap.get("unit") or ""), eid, "Entity unit changed; choose the state value again")
                service, data = state_action(command["state"], cap, eid)
            unchanged = command.get("only_if_changed") and is_climate and type(cap.get("current")) in (int, float) and cap["current"] == data["temperature"]
            if not unchanged:
                async with asyncio.timeout(20):
                    await self.hass.services.async_call(cap.get("service_domain", eid.split(".", 1)[0]), service,
                        {"entity_id": eid, **data}, blocking=True, context=context)
        except Exception as err:
            error = str(err) or type(err).__name__
        candidate = deepcopy(self.snapshot)
        candidate["capabilities"] = cache_valid(self.capabilities({eid}), candidate["capabilities"])
        runtime = candidate["runtime"]
        pending = runtime["pending"].get(key)
        if error is not None:
            runtime["errors"][key] = {"entity_id": eid, "message": error, "sequence": command["sequence"]}
            if pending and pending["sequence"] == command["sequence"]:
                pending["attempt_context"] = context.id
        else:
            runtime["errors"].pop(key, None)
            if pending and pending["sequence"] == command["sequence"]:
                runtime["pending"].pop(key)
        await self._persist(candidate)

    async def _drain(self, only=None, skip_one_off_ids=frozenset()):
        for key, command in list(self.snapshot["runtime"]["pending"].items()):
            if command.get("one_off_id") in skip_one_off_ids:
                continue
            if only is None or key in only:
                # Pending errors are retried only on availability recovery or an
                # explicit newer event. No periodic enforcement or retry loop.
                if only is not None or key not in self.snapshot["runtime"]["errors"]:
                    await self._send(key, command)
        await self._finish_one_off()

    async def _finish_one_off(self):
        if not any(one_off.bands(self.model)):
            return
        candidate = deepcopy(self.snapshot)
        if one_off.finish(candidate):
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()

    async def _dispatch_committed(self):
        try:
            await self._drain()
        except Exception:
            # Configuration already committed. Report runtime journal failure
            # separately instead of falsely returning a failed section Save.
            _LOGGER.exception("Post-commit command journal failed")
        self._notify()

    def _queue_dispatch(self):
        """Acknowledge durable Away configuration before slow device delivery."""
        if self.closed or (self._dispatch_task and not self._dispatch_task.done()):
            return
        self._dispatch_task = self.hass.async_create_task(self._deferred_dispatch())

    async def _deferred_dispatch(self):
        async with self.lock:
            if not self.closed:
                # Read current pending work, not a captured stale command batch.
                await self._dispatch_committed()

    def _temperature_matches(self, model, key, value):
        cap = self.capabilities({model["entity_settings"][key]["entity_id"]}).get(model["entity_settings"][key]["entity_id"])
        if not cap or not cap.get("available") or type(cap.get("current")) not in (int, float):
            return False
        try:
            return cap["current"] == temperature(value, cap)
        except Invalid:
            return False

    def _activation_section(self, section_id, can_control):
        model = self.model
        section = next((s for s in model["schedules"] if s["id"] == section_id), None)
        if can_control is not None and (section is None or not all(
            can_control(model["entity_settings"][m["entity_key"]]["entity_id"]) for m in section["entities"]
        )):
            raise Unauthorized()
        if section is None:
            raise Invalid("section_id", "Unknown section")
        return section

    async def set_activation(self, expected_revision, section_id, active, minutes=None, defer_dispatch=False, *, can_control=None):
        """Start or stop a manual run without changing the saved configuration."""
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            identifier(section_id, "section_id")
            require(type(active) is bool, "active", "Expected boolean")
            if can_control is not None:
                self._activation_section(section_id, can_control)
            now = dt_util.utcnow()
            await self._advance(now)
            section = self._activation_section(section_id, can_control)
            require(type(expected_revision) is int and expected_revision == self.model["revision"],
                    "revision", "Conflict: reload saved state")
            candidate = deepcopy(self.snapshot)
            mode = section.get("activate_now")
            require(mode is not None, "activate_now", "Enable Activate Now in the schedule editor first")
            activations = candidate["runtime"].setdefault("activations", {})
            if active:
                require(section.get("enabled", True), "activate_now", "Enable this schedule first")
                require(not away_for(candidate["model"], section), "activate_now", "This schedule is suspended by Away")
                require(not section_active(section, self.zone, now, self.solar), "schedule_active", ALREADY_ACTIVE)
                if section_id in activations:
                    return self.public()
                if mode != "prompt":
                    require(minutes is None, "minutes", "This schedule has a fixed duration")
                duration = activation_minutes(minutes if mode == "prompt" else mode)
                activations[section_id] = (now + timedelta(minutes=duration)).isoformat()
            elif not self._drop_activation(candidate, section_id):
                return self.public()
            self._activation_endpoint(candidate, section, "start" if active else "end")
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()
            if defer_dispatch:
                self._queue_dispatch()
            else:
                await self._dispatch_committed()
            return self.public()

    async def save_section(self, expected_revision, operation, section_id, section=None, settings=None, display_position=None):
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            await self._expire_away(dt_util.utcnow())
            identifier(section_id, "section_id")
            require(type(expected_revision) is int, "revision", "Expected integer revision")
            require(display_position is None or type(display_position) is int and display_position >= 0,
                    "display_position", "Expected a nonnegative integer")
            require(expected_revision == self.model["revision"], "revision", "Conflict: reload saved state; your unsaved changes are retained")
            cancelled_one_off = one_off.edited_ids(self.model, section_id, section if operation == "upsert" else None)
            if any(one_off.bands(self.model)) or self.snapshot["runtime"].get("activations"):
                await self._advance(dt_util.utcnow(), skip_one_off_ids=cancelled_one_off)
                await self._finish_one_off()
                require(expected_revision == self.model["revision"], "revision", "Conflict: reload saved state; your unsaved changes are retained")
            require(operation in ("upsert", "delete"), "operation", "Use upsert or delete")
            candidate = deepcopy(self.snapshot)
            model = candidate["model"]
            index = next((i for i, s in enumerate(model["schedules"]) if s["id"] == section_id), None)
            if operation == "delete":
                require(index is not None, "section_id", "Unknown section")
                model["schedules"].pop(index)
                require(not settings, "settings", "Deletion cannot change shared settings")
            else:
                require(isinstance(section, dict) and section.get("id") == section_id, "section", "Section ID mismatch")
                current_enabled = model["schedules"][index].get("enabled", True) if index is not None else True
                require(type(section.get("enabled", current_enabled)) is bool, "section.enabled", "Expected boolean")
                require(section.get("enabled", current_enabled) == current_enabled, "section.enabled", "Use the Enable/Disable control to change this state")
                section = deepcopy({**section, "enabled": current_enabled})
                old_bands = {b["id"]: b for s in (model["schedules"][index]["sub_schedules"] if index is not None else []) for b in s["bands"]}
                old_subs = {s["id"]: s for s in (model["schedules"][index]["sub_schedules"] if index is not None else [])}
                require(isinstance(section.get("sub_schedules"), list), "section.sub_schedules", "Invalid sub-schedules")
                for sub in section.get("sub_schedules", []):
                    if not isinstance(sub, dict):
                        continue
                    require(isinstance(sub.get("bands"), list), "section.bands", "Invalid bands")
                    for band in [sub, *sub.get("bands", [])]:
                        if not isinstance(band, dict) or band.get("disabled_until") is None:
                            continue
                        identifier(band.get("id"), "band.id")
                        old_deadline = {**old_subs, **old_bands}.get(band.get("id"), {}).get("disabled_until")
                        if band["disabled_until"] != old_deadline:
                            try:
                                deadline = away_time(band["disabled_until"], self.zone)
                                # Equivalent ISO spellings are still the same saved
                                # deadline, including after expiry on metadata edits.
                                if old_deadline is None or deadline != away_time(old_deadline):
                                    deadline = away_time(band["disabled_until"], self.zone, dt_util.utcnow())
                                band["disabled_until"] = deadline.isoformat()
                            except Invalid as err:
                                raise Invalid("band.disabled_until", str(err)) from None
                require(isinstance(section.get("entities"), list) and all(isinstance(m, dict) and isinstance(m.get("entity_key"), str) for m in section["entities"]), "section.entities", "Invalid memberships")
                one_off.prepare(self.model, section, dt_util.utcnow(), self.zone, self.solar, wall_instant)
                prepare_members(self.model, section, settings or {})
                if index is not None:
                    prior = {m["entity_key"]: m for m in model["schedules"][index]["entities"]}
                    for member in section["entities"]:
                        for field in ("start_unit", "end_unit"):
                            if field not in member and field in prior.get(member["entity_key"], {}):
                                member[field] = prior[member["entity_key"]][field]
                allowed = {m["entity_key"] for m in section.get("entities", [])}
                for key, setting in (settings or {}).items():
                    require(key in allowed, "settings", "Shared updates must reference section members")
                    require(isinstance(setting, dict) and isinstance(setting.get("entity_id"), str), "settings", "Expected entity identity")
                    previous = model["entity_settings"].get(key)
                    require(not previous or (previous["entity_id"] == setting.get("entity_id") and previous.get("registry_id") == setting.get("registry_id")), "settings", "Cannot replace entity identity")
                    # Never trust client-supplied registry identity for new entities.
                    actual = self.capabilities({setting["entity_id"]}).get(setting["entity_id"]) if not previous else None
                    require(previous or (actual and actual["available"] and actual["supported"]), "settings", "New entity must be available and supported")
                    model["entity_settings"][key] = {"entity_id": setting["entity_id"],
                        "registry_id": previous.get("registry_id") if previous else (actual or {}).get("registry_id")}
                    if setting["entity_id"].startswith("climate."):
                        member = next(m for m in section["entities"] if m["entity_key"] == key)
                        value = setting.get("setback", member.get("setback"))
                        if previous and not member.get("setback_shared", False):
                            value = previous["setback"]
                        require(value is not None, "settings.setback", "Expected setback")
                        model["entity_settings"][key]["setback"] = deepcopy(value)
                initialise_pools(self.model, model, section, settings or {})
                if index is None:
                    model["schedules"].append(deepcopy(section))
                else:
                    model["schedules"][index] = deepcopy(section)
            entity_ids = {setting["entity_id"] for setting in model["entity_settings"].values()}
            current_capabilities = self.capabilities(entity_ids)
            candidate["model"] = validate(model, current_capabilities)
            place_display(self.model, candidate["model"], section_id, display_position)
            candidate["capabilities"] = cache_valid(current_capabilities, candidate["capabilities"])
            model = candidate["model"]
            now = dt_util.utcnow()
            previous_cursor = dt_util.parse_datetime(self.snapshot["runtime"]["cursor"])
            resume_band = None
            if operation == "upsert" and index is not None:
                old_bands = {b["id"]: b for sub in self.model["schedules"][index]["sub_schedules"] for b in sub["bands"]}
                old_subs = {sub["id"]: sub for sub in self.model["schedules"][index]["sub_schedules"]}
                saved_section = model["schedules"][index]
                if saved_section.get("enabled", True) and not away_for(model, saved_section):
                    resume_band = next((band for sub in saved_section["sub_schedules"] for band in sub["bands"]
                                        if not band.get("one_off") and not band_disabled(band, now) and band["id"] in old_bands
                                        and (band_disabled(old_subs.get(sub["id"], {}), now) or
                                             (not old_subs.get(sub["id"], {}).get("enabled", True)
                                              and old_subs[sub["id"]].get("disabled_until")
                                              and previous_cursor < away_time(old_subs[sub["id"]]["disabled_until"]) <= now) or
                                             band_disabled(old_bands[band["id"]], now) or (
                                            not old_bands[band["id"]].get("enabled", True)
                                            and old_bands[band["id"]].get("disabled_until")
                                            and previous_cursor < away_time(old_bands[band["id"]]["disabled_until"]) <= now))
                                        and band_active(sub, band, self.zone, now, self.solar)), None)
            execution_changed = operation == "delete" or index is None
            if not execution_changed:
                old_section = self.model["schedules"][index]
                new_section = model["schedules"][index]
                execution_changed = execution_section(old_section) != execution_section(new_section) or any(execution_setting(self.model, member["entity_key"]) != execution_setting(model, member["entity_key"]) for member in new_section["entities"])
            if not execution_changed:
                # Metadata edits retain the cursor: the ordinary expiry event
                # still owns any overdue resume and must not get a second one.
                resume_band = None
            model["revision"] += 1
            at_cutover = execution_changed and previous_cursor < now and bool(compile_events(model, self.zone, now - timedelta(microseconds=1), now, self.solar))
            candidate["runtime"]["cursor"] = ((now - timedelta(microseconds=1) if at_cutover else max(now, previous_cursor)) if execution_changed else previous_cursor).isoformat()
            # Deleted/replaced source records may not control Away exit or retry.
            valid_keys = set(model["entity_settings"])
            for field in ("normal", "pre_away", "away_logical", "pending"):
                candidate["runtime"][field] = {
                    k: v for k, v in candidate["runtime"][field].items()
                    if (k in valid_keys or v.get("removed_setting")) and v.get("one_off_id") not in cancelled_one_off
                    and (not execution_changed or v.get("source") != section_id or v.get("one_off_id") or v.get("removed_setting"))
                }
            candidate["runtime"]["errors"] = {k: v for k, v in candidate["runtime"]["errors"].items() if k in candidate["runtime"]["pending"]}
            pending = candidate["runtime"]["pending"]
            restored_keys = {setting["entity_id"]: key for key, setting in model["entity_settings"].items()}
            for key, command in list(pending.items()):
                if (removed := command.get("removed_setting")) and (restored := restored_keys.get(removed["entity_id"])):
                    pending.pop(key)
                    if restored not in pending:
                        pending[restored] = command
                    candidate["runtime"]["errors"].pop(key, None)
            if execution_changed:
                # The edited source has a cutover, not a retroactive start. Other
                # sources must retain overdue progress in the same atomic commit.
                through = now - timedelta(microseconds=1) if at_cutover else now
                if through > previous_cursor:
                    overdue = [event for event in compile_events(self.model, self.zone, previous_cursor, through, self.solar)
                               if event.section["id"] != section_id]
                    self._record_events(candidate, overdue, value_model=self.model)
            activation_ended = False
            if candidate["runtime"].get("activations"):
                by_id = {s["id"]: s for s in model["schedules"]}
                for old_section in self.model["schedules"]:
                    sid = old_section["id"]
                    if sid not in candidate["runtime"].get("activations", {}):
                        continue
                    new_section = by_id.get(sid)
                    if new_section is None:
                        self._drop_activation(candidate, sid)
                        continue
                    members_changed = execution_section(old_section)["entities"] != execution_section(new_section)["entities"]
                    scheduled = section_active(new_section, self.zone, now, self.solar)
                    entering_away = away_for(model, new_section)
                    if members_changed or scheduled or entering_away or "activate_now" not in new_section:
                        self._drop_activation(candidate, sid)
                        if members_changed or entering_away or not scheduled:
                            self._activation_endpoint(candidate, old_section, "end", self.model, entering_away=entering_away)
                            activation_ended = True
            if model["away"]:
                included = self._away_climate(model)
                old_targets = self.snapshot["runtime"].get("away_targets", {})
                self._refresh_away_targets(candidate, now)
                for key, command in list(candidate["runtime"]["pending"].items()):
                    if command.get("source") == "away" and key not in included:
                        candidate["runtime"]["pending"].pop(key)
                        candidate["runtime"]["errors"].pop(key, None)
                for key in included:
                    newly_included = key not in self._away_climate(self.model)
                    value = candidate["runtime"]["away_targets"][key]["temperature"]
                    if newly_included or old_targets.get(key, {}).get("temperature") != value:
                        self._desired(candidate, key, value, "away", only_if_changed=True)
                        candidate["runtime"]["errors"].pop(key, None)
            if resume_band is not None and index is not None:
                # Enabling through the draft commits the start with the new
                # settings. An exact-boundary scheduled start handles itself.
                scheduled_start = at_cutover and any(
                    event.section["id"] == section_id and event.endpoint == "start"
                    for event in compile_events(model, self.zone, now - timedelta(microseconds=1), now, self.solar)
                )
                if not scheduled_start:
                    for member in model["schedules"][index]["entities"]:
                        key = member["entity_key"]
                        value = member_value(model, member, "start")
                        unit = member_unit(member, "start")
                        self._normal(candidate, key, value, section_id, control="band_enable", band_id=resume_band["id"],
                                     **({"state_unit": unit} if unit is not None else {}))
                        self._desired(candidate, key, value, section_id, unit)
            # A retimed Stop may now lie behind the already-advanced cursor.
            # Journal it in this Save, without rewinding unrelated schedules.
            if cancelled_one_off:
                retimed_due = [event for event in compile_events(model, self.zone, now, now, self.solar)
                               if event.band_id in cancelled_one_off]
                self._record_events(candidate, retimed_due)
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()
            if at_cutover:
                try:
                    await self._advance(now)
                except Exception:
                    _LOGGER.exception("Cutover endpoint journal failed")
            if execution_changed or activation_ended:
                await self._dispatch_committed()
            return self.public()

    def control_states(self):
        """Discover current paths without mutating saved per-band preferences."""
        return control_states(self.model, dt_util.utcnow())

    async def set_disabled(self, path, disabled):
        """Resolve a path to stable IDs, then use revision-guarded UI operations."""
        require(isinstance(path, str), "path", "Expected a control path")
        require(type(disabled) is bool, "disabled", "Expected boolean")
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            await self._expire_away(dt_util.utcnow())
            target = next((state for state in self.control_states().values() if matches_path(state, path)), None)
            if target is None:
                raise Invalid("path", "Unknown control path; discover current paths with get_disabled")
            revision = self.model["revision"]
        if target["kind"] == "schedule":
            await self.set_section_enabled(revision, target["schedule_id"], not disabled, defer_dispatch=True)
        elif target["kind"] == "sub_schedule":
            section = deepcopy(next(s for s in self.model["schedules"] if s["id"] == target["schedule_id"]))
            sub = next(s for s in section["sub_schedules"] if s["id"] == target["sub_schedule_id"])
            if sub.get("enabled", True) != (not disabled) or sub.get("disabled_until"):
                sub["enabled"] = not disabled
                sub.pop("disabled_until", None)
                await self.save_section(revision, "upsert", section["id"], section)
        elif not disabled:
            await self.enable_band(revision, target["schedule_id"], target["band_id"], defer_dispatch=True)
        else:
            section = deepcopy(next(s for s in self.model["schedules"] if s["id"] == target["schedule_id"]))
            band = next(b for sub in section["sub_schedules"] for b in sub["bands"] if b["id"] == target["band_id"])
            if band.get("enabled", True) or band.get("disabled_until"):
                band["enabled"] = False
                band.pop("disabled_until", None)
                await self.save_section(revision, "upsert", section["id"], section)

    async def enable_band(self, expected_revision, section_id, band_id, defer_dispatch=False):
        """Enable a saved band, applying start settings only if it is active now."""
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            await self._expire_away(dt_util.utcnow())
            identifier(section_id, "section_id")
            identifier(band_id, "band_id")
            require(type(expected_revision) is int and expected_revision == self.model["revision"], "revision", "Conflict: reload saved state; your unsaved changes are retained")
            section = next((s for s in self.model["schedules"] if s["id"] == section_id), None)
            if section is None:
                raise Invalid("section_id", "Unknown section")
            band = next((b for sub in section["sub_schedules"] for b in sub["bands"] if b["id"] == band_id), None)
            if band is None:
                raise Invalid("band_id", "Unknown band")
            require(not band.get("one_off"), "band_id", "One-off bands have no individual enable/disable control")
            if band.get("enabled", True):
                return self.public()
            now = dt_util.utcnow()
            was_disabled = band_disabled(band, now)
            # Finish old-model progress before enabling. An endpoint at this
            # boundary is not replayed by the newly enabled band.
            await self._advance(now)
            candidate = deepcopy(self.snapshot)
            section = next(s for s in candidate["model"]["schedules"] if s["id"] == section_id)
            sub, band = next((sub, b) for sub in section["sub_schedules"] for b in sub["bands"] if b["id"] == band_id)
            band.pop("enabled", None)
            band.pop("disabled_until", None)
            candidate["model"]["revision"] += 1
            if (was_disabled and section.get("enabled", True) and not away_for(candidate["model"], section)
                    and band_active(sub, band, self.zone, now, self.solar)):
                self._drop_activation(candidate, section_id)
                for member in section["entities"]:
                    key = member["entity_key"]
                    value = member_value(candidate["model"], member, "start")
                    unit = member_unit(member, "start")
                    self._normal(candidate, key, value, section_id, control="band_enable", band_id=band_id,
                                 **({"state_unit": unit} if unit is not None else {}))
                    self._desired(candidate, key, value, section_id, unit)
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()
            if defer_dispatch:
                self._queue_dispatch()
            else:
                await self._dispatch_committed()
            return self.public()

    async def set_section_enabled(self, expected_revision, section_id, enabled, defer_dispatch=False):
        """Explicit immediate command plus a persisted, future-transition toggle."""
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            await self._expire_away(dt_util.utcnow())
            identifier(section_id, "section_id")
            require(type(enabled) is bool, "enabled", "Expected boolean")
            require(type(expected_revision) is int and expected_revision == self.model["revision"], "revision", "Conflict: reload saved state; your unsaved changes are retained")
            section = next((s for s in self.model["schedules"] if s["id"] == section_id), None)
            if section is None:
                raise Invalid("section_id", "Unknown section")
            if section.get("enabled", True) == enabled:
                return self.public()
            # Finish logical progress under the old flag before the toggle. This
            # retains real occurrences in unrelated sections and avoids replay on enable.
            await self._advance(dt_util.utcnow(), skip_all_sources={section_id} if not enabled else frozenset())
            candidate = deepcopy(self.snapshot)
            section = next(s for s in candidate["model"]["schedules"] if s["id"] == section_id)
            section["enabled"] = enabled
            candidate["model"]["revision"] += 1
            runtime = candidate["runtime"]
            manual = not enabled and self._drop_activation(candidate, section_id)
            self._cancel_source_pending(candidate, section_id)
            for field in ("normal", "pre_away", "away_logical"):
                runtime[field] = {k: v for k, v in runtime[field].items() if v.get("source") != section_id}
            active = section_active(section, self.zone, dt_util.utcnow(), self.solar, recurring_only=True)
            if manual:
                self._activation_endpoint(candidate, section, "end")
            for member in ([] if manual else section["entities"]):
                key = member["entity_key"]
                if not climate(candidate["model"], key) and (not enabled or not active):
                    continue
                endpoint = "start" if enabled and active else "end"
                normal = member_value(candidate["model"], member, endpoint)
                unit = member_unit(member, endpoint)
                self._normal(candidate, key, normal, section_id, control="enable" if enabled else "disable", **({"state_unit": unit} if unit is not None else {}))
                if away_for(candidate["model"], section) and not climate(candidate["model"], key):
                    runtime["sequence"] += 1
                    continue
                desired = self._away_value(candidate, key, normal) if away_for(candidate["model"], section) else normal
                if climate(candidate["model"], key) and self._temperature_matches(candidate["model"], key, desired):
                    runtime["sequence"] += 1
                    continue
                self._desired(candidate, key, desired, section_id, unit, only_if_changed=climate(candidate["model"], key))
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()
            if defer_dispatch:
                self._queue_dispatch()
            else:
                await self._dispatch_committed()
            return self.public()

    def _apply_away(self, candidate, enabled, at):
        """Journal Away entry/exit without dispatch, shared by manual and timed paths."""
        runtime = candidate["runtime"]
        if enabled:
            runtime["pre_away"] = deepcopy(runtime["normal"])
            runtime["away_logical"] = {}
        candidate["model"]["away"] = enabled
        runtime["away_targets"] = {}
        self._ensure_away_targets(candidate, at)
        candidate["model"]["revision"] += 1
        candidate["model"].pop("away_until", None)
        for section in candidate["model"]["schedules"]:
            if section.get("away_enabled", True):
                self._cancel_source_pending(candidate, section["id"])
                if enabled and self._drop_activation(candidate, section["id"]):
                    self._activation_endpoint(candidate, section, "end", entering_away=True)
        affected = self._away_climate(candidate["model"])
        self._cancel_source_pending(candidate, "away", affected)
        if enabled:
            for key in affected:
                value = runtime["away_targets"][key]["temperature"]
                if not self._temperature_matches(candidate["model"], key, value):
                    self._desired(candidate, key, value, "away", only_if_changed=True)
        if not enabled:
            resumed = {}
            for section in candidate["model"]["schedules"]:
                if not section.get("away_enabled", True) or not section_active(section, self.zone, at, self.solar, recurring_only=True):
                    continue
                for member in section["entities"]:
                    key = member["entity_key"]
                    unit = member_unit(member, "start")
                    resumed[key] = (member_value(candidate["model"], member, "start"), section["id"], unit)
            for key, (value, source, unit) in resumed.items():
                self._normal(candidate, key, value, source, control="away_exit", **({"state_unit": unit} if unit is not None else {}))
                if climate(candidate["model"], key) and self._temperature_matches(candidate["model"], key, value):
                    runtime["sequence"] += 1
                else:
                    self._desired(candidate, key, value, source, unit, only_if_changed=climate(candidate["model"], key))

    async def _expire_away(self, now):
        """Recover the expiry cutover before normal catch-up, including downtime."""
        deadline = self.model.get("away_until")
        if not self.model["away"] or not deadline or away_time(deadline) > now:
            return
        expiry = away_time(deadline)
        candidate = deepcopy(self.snapshot)
        runtime = candidate["runtime"]
        cursor = dt_util.parse_datetime(runtime["cursor"])
        if expiry > cursor:
            events = compile_events(candidate["model"], self.zone, cursor, expiry, self.solar)
            self._record_events(candidate, events, through=expiry)
            runtime["cursor"] = expiry.isoformat()
        self._apply_away(candidate, False, expiry)
        cursor = dt_util.parse_datetime(runtime["cursor"])
        if now > cursor:
            events = compile_events(candidate["model"], self.zone, cursor, now, self.solar)
            self._record_events(candidate, events, through=now)
            runtime["cursor"] = now.isoformat()
        for key, command in runtime["pending"].items():
            if "temperature" in command:
                command["only_if_changed"] = True
        await self._persist(candidate)
        self.generation += 1
        self._arm()
        self._notify()
        await self._drain()

    async def set_away(self, enabled, expected_revision=None, until=UNTIL_UNSET, defer_dispatch=False):
        async with self.lock:
            require(not self.closed, "manager", "Integration unloaded")
            require(type(enabled) is bool, "away", "Expected boolean")
            now = dt_util.utcnow()
            await self._expire_away(now)
            if expected_revision is not None:
                require(expected_revision == self.model["revision"], "revision", "Conflict: reload saved state")
            require(enabled or until is UNTIL_UNSET or until is None, "away_until", "A return time requires Away to be on")
            deadline = self.model.get("away_until") if enabled and until is UNTIL_UNSET else None
            if enabled and until is not UNTIL_UNSET and until is not None:
                deadline = away_time(until, self.zone, now).isoformat()
            if enabled == self.model["away"]:
                if deadline == self.model.get("away_until"):
                    return self.public()
                candidate = deepcopy(self.snapshot)
                candidate["model"].pop("away_until", None)
                if deadline:
                    candidate["model"]["away_until"] = deadline
                candidate["model"]["revision"] += 1
                await self._persist(candidate)
                self.generation += 1
                self._arm()
                self._notify()
                return self.public()
            # Update logical progress to toggle instant before selecting exit values.
            suspended = {s["id"] for s in self.model["schedules"] if s.get("away_enabled", True)} if enabled else frozenset()
            await self._advance(now, skip_all_sources=suspended)
            candidate = deepcopy(self.snapshot)
            self._apply_away(candidate, enabled, dt_util.utcnow())
            if deadline:
                candidate["model"]["away_until"] = deadline
            await self._persist(candidate)
            self.generation += 1
            self._arm()
            self._notify()
            if defer_dispatch:
                self._queue_dispatch()
            else:
                await self._dispatch_committed()
            return self.public()

    @callback
    def _state_changed(self, event):
        eid = event.data.get("entity_id", "")
        if eid in self.entity_keys:
            old, new = event.data.get("old_state"), event.data.get("new_state")
            pending = self.snapshot["runtime"]["pending"]
            if (any(key in pending for key in self.entity_keys[eid]) or old is None or new is None or
                (old.state in ("unknown", "unavailable")) != (new.state in ("unknown", "unavailable")) or
                any(old.attributes.get(field) != new.attributes.get(field) for field in CAPABILITY_FIELDS)):
                self.hass.async_create_task(self._state_update(event))

    async def _state_update(self, event):
        async with self.lock:
            if self.closed:
                return
            eid = event.data["entity_id"]
            keys = self.entity_keys.get(eid, set())
            if not keys:
                return
            old, new = event.data.get("old_state"), event.data.get("new_state")
            recovered = new and new.state not in ("unknown", "unavailable") and (not old or old.state in ("unknown", "unavailable"))
            notify = False
            if recovered:
                await self._drain(keys)
                notify = True
            elif old and new and old.state not in ("unknown", "unavailable") and new.state not in ("unknown", "unavailable") and new.context.id not in self.command_contexts and (
                old.attributes.get("temperature") != new.attributes.get("temperature") if eid.startswith("climate.") else old.state != new.state
            ):
                candidate = deepcopy(self.snapshot)
                changed = False
                for key in keys:
                    pending = candidate["runtime"]["pending"].get(key)
                    if pending and pending.get("attempt_context") != new.context.id:
                        candidate["runtime"]["pending"].pop(key)
                        candidate["runtime"]["errors"].pop(key, None)
                        changed = True
                if changed:
                    await self._persist(candidate)
                    notify = True
            elif old and new and any(old.attributes.get(field) != new.attributes.get(field) for field in CAPABILITY_FIELDS):
                await self._drain(keys)
                notify = True
            if notify or (old and new and (old.state in ("unknown", "unavailable")) != (new.state in ("unknown", "unavailable"))) or new is None:
                self._notify()

    @callback
    def _service_registered(self, event):
        domain = event.data.get("domain")
        if domain in self.entity_domains:
            self.hass.async_create_task(self._service_recovery(domain))

    async def _service_recovery(self, domain):
        async with self.lock:
            if self.closed:
                return
            caps = self.capabilities({eid for eid in self.entity_keys if eid.split(".", 1)[0] == domain})
            keys = {key for eid, registered in self.entity_keys.items()
                    if eid.split(".", 1)[0] == domain and caps.get(eid, {}).get("available")
                    and caps[eid].get("supported") for key in registered}
            await self._drain(keys)
            self._notify()

    @callback
    def _registry_changed(self, event):
        if event.data.get("entity_id") in self.entity_keys or event.data.get("changes", {}).get("entity_id") in self.entity_keys:
            self.hass.async_create_task(self._refresh_environment())

    @callback
    def _location_changed(self, event):
        """Registry presentation changes do not alter runtime or scheduling order."""
        self._notify()

    @callback
    def _timezone_changed(self, event):
        self.hass.async_create_task(self._refresh_environment())

    async def _refresh_environment(self):
        async with self.lock:
            if self.closed:
                return
            # Resolve outside the event loop's blocking I/O path. A core config
            # update can arrive while loading; never publish a superseded zone.
            while True:
                zone_name = self.hass.config.time_zone
                zone = self.zone if zone_name == self._zone_name else await dt_util.async_get_time_zone(zone_name)
                require(zone is not None, "timezone", "Unknown Home Assistant timezone")
                assert zone is not None
                if zone_name == self.hass.config.time_zone:
                    break
            candidate = deepcopy(self.snapshot)
            changed = False
            registry = er.async_get(self.hass)
            settings = list(candidate["model"]["entity_settings"].values())
            settings.extend(command["removed_setting"] for command in candidate["runtime"]["pending"].values()
                            if "removed_setting" in command)
            for setting in settings:
                entry = registry.async_get(setting["registry_id"]) if setting.get("registry_id") else None
                if entry and setting["entity_id"] != entry.entity_id:
                    old = setting["entity_id"]
                    setting["entity_id"] = entry.entity_id
                    cached = candidate["capabilities"].pop(old, None)
                    if cached:
                        candidate["capabilities"][entry.entity_id] = {**cached, "entity_id": entry.entity_id}
                    changed = True
            if candidate["runtime"]["zone"] != zone_name:
                candidate["runtime"]["zone"] = zone_name
                now = dt_util.utcnow()
                candidate["runtime"]["cursor"] = now.isoformat()
                for section in candidate["model"]["schedules"]:
                    if (section["id"] in candidate["runtime"].get("activations", {})
                            and section_active(section, zone, now, SolarTimes(self.hass, zone))):
                        self._drop_activation(candidate, section["id"])
                        self._cancel_source_pending(candidate, section["id"])
                changed = True
            if changed:
                candidate["model"]["revision"] += 1
                await self._persist(candidate)
                self.generation += 1
            self.zone = zone
            self._zone_name = zone_name
            self._solar.zone = zone
            self._arm()
            self._notify()
