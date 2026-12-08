"""Resolve per-membership climate setbacks with an explicit opt-in shared pool."""
from copy import deepcopy


def setback(model, member):
    setting = model["entity_settings"][member["entity_key"]]
    # Frozen one-off runs from older versions have no per-membership field.
    if member.get("setback_shared", False) or "setback" not in member:
        return setting["setback"]
    return member["setback"]


def prepare_members(old_model, section, settings):
    """Preserve omitted fields on edits; new memberships default to independent."""
    previous_section = next((s for s in old_model["schedules"] if s["id"] == section["id"]), None)
    previous_members = {m["entity_key"]: m for m in previous_section["entities"]} if previous_section else {}
    for member in section["entities"]:
        key = member["entity_key"]
        old_setting = old_model["entity_settings"].get(key, {})
        incoming = settings.get(key, {})
        if not isinstance(incoming, dict):
            continue  # The ordinary settings validator reports the malformed input.
        entity_id = incoming.get("entity_id", old_setting.get("entity_id", ""))
        if not isinstance(entity_id, str) or not entity_id.startswith("climate."):
            continue
        previous = previous_members.get(key)
        member.setdefault("setback_shared", previous.get("setback_shared", False) if previous else False)
        if "setback" not in member:
            value = incoming.get("setback")
            if previous and (value is None or value == old_setting.get("setback")):
                value = setback(old_model, previous)
            member["setback"] = deepcopy(value if value is not None else old_setting.get("setback"))


def initialise_pools(old_model, model, section, settings):
    """The first opt-in seeds its pool from its current independent value."""
    old_section = next((s for s in old_model["schedules"] if s["id"] == section["id"]), None)
    previous = {m["entity_key"]: m for m in old_section["entities"]} if old_section else {}
    for member in section["entities"]:
        key = member["entity_key"]
        if not member.get("setback_shared") or previous.get(key, {}).get("setback_shared"):
            continue
        setting = model["entity_settings"].get(key, {})
        if not setting.get("entity_id", "").startswith("climate."):
            continue
        if any(m["entity_key"] == key and m.get("setback_shared") for s in old_model["schedules"]
               if s["id"] != section["id"] for m in s["entities"]):
            continue
        incoming = settings.get(key, {}).get("setback")
        old_value = old_model["entity_settings"].get(key, {}).get("setback")
        value = incoming if incoming is not None and incoming != old_value else member.get("setback", setting.get("setback"))
        setting["setback"] = deepcopy(value)
