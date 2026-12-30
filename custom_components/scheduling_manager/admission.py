"""Plan explicit Strict cutovers. The clock alone never creates an admission."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta

from . import one_off
from .dynamic import resolve_band
from .events import band_active, wall_instant
from .validation import policy


@dataclass(frozen=True)
class Start:
    section: dict
    band: dict
    member: dict
    rank: tuple


def _enabled(model, section):
    return section.get("enabled", True) and not (model["away"] and section.get("away_enabled", True))


def _bands(model):
    for si, section in enumerate(model["schedules"]):
        for sub in section["sub_schedules"]:
            for bi, band in enumerate(sub["bands"]):
                yield section, sub, band, si, bi


def select_partials(previous, model, section_id, now, zone, solar):
    """Freeze new Strict one-offs at Save, before the ordinary event compiler.

    They compete with the other Starts in this commit. Do not select a waiting
    occurrence on a later policy edit or reselect an already journalled cycle.
    """
    old = {b["id"]: b for _, _, b in one_off.bands(previous)}
    selected = {}
    for section, sub, band in one_off.bands(model):
        if section["id"] != section_id or band.get("one_off_run") or not band.get("one_off_partial"):
            continue
        if policy("enforcement", model, section, band) != "strict":
            continue
        prior = old.get(band["id"])
        if (
            prior
            and prior.get("one_off_after") == band["one_off_after"]
            and all(prior.get(k) == band.get(k) for k in one_off.TIME_FIELDS)
        ):
            continue
        after = datetime.fromisoformat(band["one_off_after"]) - timedelta(microseconds=1)
        run = one_off.occurrence(model, section, sub, band, zone, after, now, solar, wall_instant)
        if run and datetime.fromisoformat(run["start"]) <= now < datetime.fromisoformat(run["end"]):
            run["start_recorded"] = True
            band["one_off_run"] = run
            selected[band["id"]] = run
            model["revision"] += 1
    return selected


def _position(band, day, zone, solar, si, bi, endpoint="start"):
    """Match compile_events' UTC, logical wall, endpoint and persisted order.

    A partial one-off runs from Save, but competes at its selected wall Start,
    not at the later time someone pressed Save.
    """
    run = band.get("one_off_run", {})
    minutes = run.get("minutes") or resolve_band(band, day, solar)
    if not minutes:
        return None
    minute = minutes[0 if endpoint == "start" else 1]
    wall = datetime.combine(day, datetime.min.time()) + timedelta(minutes=minute)
    instant = wall_instant(day, minute, zone)
    return (instant, wall, int(endpoint == "start"), si, bi)


def without_admissions(events, starts):
    """An exact-boundary Save must not also issue a calendar Start for that key."""
    for event in events:
        if event.endpoint == "start" and not event.one_off:
            remaining = [
                m
                for m in event.section["entities"]
                if m["entity_key"] not in starts or starts[m["entity_key"]].band["id"] != event.band_id
            ]
            if not remaining:
                continue
            event = replace(event, section={**event.section, "entities": remaining})
        yield event


def _target(member):
    return member.get("target", member.get("start_state")), member.get("start_unit")


def calendar_metadata(event, zone):
    """Retain enough ordering information even after a one-off Stop retires."""
    if event.endpoint == "end":
        return {"stopped_at": event.instant.isoformat(), "stop_wall": event.order[0].isoformat()}
    result = {"band_id": event.band_id, "day": str(event.instant.astimezone(zone).date())}
    if ":resume:" in event.occurrence or ":sub_resume:" in event.occurrence:
        result["resumed_at"] = event.instant.isoformat()
    return result


def latest_recurring(section, now, zone, solar):
    """For mixed solar overlaps, a schedule enable uses the latest active Start."""
    day = now.astimezone(zone).date()
    active = [
        (_position(b, day, zone, solar, 0, bi), b)
        for sub in section["sub_schedules"]
        for bi, b in enumerate(sub["bands"])
        if not b.get("one_off") and band_active(sub, b, zone, now, solar)
    ]
    return max(active, key=lambda pair: pair[0])[1] if active else None


def changes(previous, model, now, zone, solar, section_id=None, partials=(), resume_id=None):
    """Return only members made eligible, switched to Strict or given a new target."""
    old = {b["id"]: (s, sub, b) for s, sub, b, _, _ in _bands(previous)}
    day = now.astimezone(zone).date()
    starts: dict[str, Start] = {}
    for section, sub, band, si, bi in _bands(model):
        if section_id is not None and section["id"] != section_id:
            continue
        if not _enabled(model, section) or policy("enforcement", model, section, band) != "strict":
            continue
        if not band_active(sub, band, zone, now, solar):
            continue
        run = band.get("one_off_run")
        if run and (not run.get("start_recorded") or run.get("end_recorded")):
            continue
        prior = old.get(band["id"])
        old_members = {}
        if prior and band["id"] not in partials and band["id"] != resume_id:
            parent, group, before = prior
            was_strict = policy("enforcement", previous, parent, before) == "strict"
            if run:
                # Retiming, editing membership or re-enabling the parent never
                # starts a selected one-off again. Policy uses its frozen values.
                if was_strict or before.get("one_off_run", {}).get("end_recorded"):
                    continue
            elif (
                was_strict
                and _enabled(previous, parent)
                and band_active(group, before, zone, now, solar)
                and (before.get("start_dynamic") or before["start_minute"])
                == (band.get("start_dynamic") or band["start_minute"])
            ):
                old_members = {m["entity_key"]: _target(m) for m in parent["entities"]}
        rank = _position(band, day, zone, solar, si, bi)
        for member in (run or section)["entities"]:
            key = member["entity_key"]
            if old_members.get(key) == _target(member):
                continue
            if model["entity_settings"][key]["entity_id"].startswith(("script.", "timer.")):
                continue
            if rank and (key not in starts or rank > starts[key].rank):
                starts[key] = Start(section, band, member, rank)
    return starts


def _incumbent(record, bands, day, zone, solar):
    """Compare only recorded transitions, never hypothetical calendar history."""
    if not record or record.get("suppressed"):
        return None
    if at := record.get("stopped_at"):
        return (datetime.fromisoformat(at), datetime.fromisoformat(record["stop_wall"]), 0, 0, 0)
    if band_id := record.get("band_id"):
        if record.get("day") != str(day) or band_id not in bands:
            return None
        band, si, bi = bands[band_id]
        if at := record.get("resumed_at"):
            instant = datetime.fromisoformat(at)
            return (instant, instant.astimezone(zone).replace(tzinfo=None), 1, si, bi)
        return _position(band, day, zone, solar, si, bi)
    # Older journals include the band and local date in the occurrence ID.
    parts = record.get("occurrence", "").split(":")
    if len(parts) >= 3 and parts[-2:] == ["end", str(day)] and parts[-3] in bands:
        band, si, bi = bands[parts[-3]]
        return _position(band, day, zone, solar, si, bi, "end")
    return None


def winners(starts, snapshot, previous, now, zone, solar):
    """At most one current intent per key; a later Stop also defeats an older Start."""
    model, runtime = snapshot["model"], snapshot["runtime"]
    bands = {b["id"]: (b, si, bi) for _, _, b, si, bi in _bands(model)}
    protected = {
        m["entity_key"] for s in model["schedules"] if s["id"] in runtime.get("activations", {}) for m in s["entities"]
    }
    if model["away"]:
        protected.update(runtime["away_targets"])
    day = now.astimezone(zone).date()
    for key, start in starts.items():
        pending = runtime["pending"].get(key, {})
        if key in protected or pending.get("removed_setting") or pending.get("activation_away_end"):
            continue
        if pending.get("one_off_id") and pending.get("endpoint") == "end":
            continue
        owner = runtime["owners"].get(key)
        if not owner or owner["band_id"] != start.band["id"]:
            record = owner or runtime["normal"].get(key) or previous["runtime"]["normal"].get(key)
            rank = _incumbent(record, bands, day, zone, solar)
            if rank and rank > start.rank:
                continue
        yield key, start


def limit_partials(partials, admitted):
    """Only members admitted to a new one-off acquire a Stop obligation."""
    for band_id, run in partials.items():
        keys = {key for key, start in admitted.items() if start.band["id"] == band_id}
        run["entities"] = [m for m in run["entities"] if m["entity_key"] in keys]
        run["settings"] = {key: setting for key, setting in run["settings"].items() if key in keys}
        if not keys:
            run["skipped"] = True
