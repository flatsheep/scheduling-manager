"""Category-local presentation metadata, independent of execution array order."""
from typing import Any


def category(section):
    return section.get("category") or None


def normalise(model):
    """Give legacy rows their existing visual position and stabilise stored ranks."""
    groups: dict[str | None, list[dict[str, Any]]] = {}
    for section in model["schedules"]:
        peers = groups.setdefault(category(section), [])
        section.setdefault("display_order", len(peers))
        peers.append(section)
    for peers in groups.values():
        for rank, section in enumerate(sorted(peers, key=lambda s: s["display_order"])):
            section["display_order"] = rank


def place(old_model, model, section_id, position):
    """Move only the edited row within its category; never reorder execution."""
    section = next((s for s in model["schedules"] if s["id"] == section_id), None)
    if section is None:
        normalise(model)
        return
    previous = next((s for s in old_model["schedules"] if s["id"] == section_id), None)
    peers = sorted((s for s in model["schedules"] if category(s) == category(section) and s["id"] != section_id),
                   key=lambda s: s["display_order"])
    if position is None:
        position = previous["display_order"] if previous and category(previous) == category(section) else len(peers)
    peers.insert(min(position, len(peers)), section)
    for rank, peer in enumerate(peers):
        peer["display_order"] = rank
    normalise(model)
