"""Read-only corruption guard before HA Store load; Store owns all writes."""
import json
from pathlib import Path
from uuid import uuid4

from homeassistant.core import CoreState
from homeassistant.helpers.storage import Store
from .validation import require
from .const import VERSION


def inspect_store(path):
    try:
        content = Path(path).read_text(encoding="utf-8")
    except FileNotFoundError:
        return
    # HA Store normally renames invalid JSON and treats it as empty. The manager
    # instead refuses setup before that recovery path can touch the original.
    envelope = json.loads(content)
    require(isinstance(envelope, dict) and isinstance(envelope.get("data"), dict), "storage", "Malformed schedule storage envelope; restore from backup")
    require(type(envelope.get("version")) is int, "storage", "Missing storage version")
    require(envelope["version"] == VERSION and envelope.get("minor_version", 1) == 1,
            "storage", "Unsupported storage envelope version; original preserved")
    return envelope["data"]


async def commit(hass, store, candidate):
    """HA may swallow write failures. Verify a unique receipt outside Store caches."""
    if hass.state is CoreState.stopping:
        raise OSError("Storage closing")
    receipt = uuid4().hex
    candidate["commit_id"] = receipt
    await store.async_save(candidate)
    if isinstance(store, Store):
        saved = await hass.async_add_executor_job(inspect_store, store.path)
    else:
        saved = await store.async_load()
    if not saved or saved.get("commit_id") != receipt:
        raise OSError("Unverified storage commit")
