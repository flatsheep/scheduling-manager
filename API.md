# Authenticated WebSocket API · version 1

Visual Scheduler uses the `scheduling_manager` integration, action, WebSocket and storage namespace. See [migration](docs/MIGRATION.md) when upgrading from 1.x.

Since 1.8.0, get/subscribe/mutation replies additionally include `active_schedules`
(section UUID → current running boolean) and `locations` (authorized entity-setting
UUID → `area_id`, `area_name`, `floor_id`, `floor_name`, each nullable). Location
metadata uses entity Area override → device Area inheritance → Area Floor. These
fields are computed, permission-filtered and never persisted in the schedule model.
Activity uses actual resolved UTC band instants, enabled state and effective Away
suspension. Registry changes publish metadata without changing the model revision.

Every command uses the existing HA authenticated WebSocket and includes an increasing `id` and `type`. There are no public HTTP mutation endpoints or card tokens. HA standard result/error/event envelopes apply.

## Read-only schedule entities

Each saved section is also exposed as a standard HA `binary_sensor` with a UUID-based unique ID. Its state is on only when the section is enabled, has a currently resolved active band and is not suspended by Away. Its attributes include the schedule ID, name/category, enabled/Away state, members and their start/end values, weekday/band configuration (including dynamic solar endpoints), and the next endpoint. Creating, updating or deleting a section adds, updates or removes its entity. These entities are read-only; schedule mutation remains available only through the authenticated WebSocket commands below.

## `scheduling_manager/get`

No extra fields. Result:
```json
{
  "model": {"revision": 12, "away": false, "entity_settings": {}, "schedules": []},
  "timezone": "Europe/London",
  "card_version": "2.2.4",
  "editable": true,
  "status": {},
  "storage_error": null
}
```
Schedule/entity shape is described below. `editable` reflects administrator status. Entity settings, memberships, sections without visible members and status are filtered using the user's entity read permissions. The global revision is unchanged by filtering.

WebSocket state payloads include `card_version`, the version served by the backend.
The dashboard uses it to detect when an already-open page needs a reload. Older
servers may omit it; it is not persisted and does not affect the model revision.

Since integration 1.6.0, results also include `solar_times`: eight HA-local ISO calendar date keys (today through today+7), each mapping `sunrise`, `sunset`, `dawn`, `dusk`, `noon`, `midnight` to an integer local minute or null if that event does not occur. This is computed display data, not part of the persisted model or revision. Location/elevation/timezone changes invalidate calculation caches; ordinary scheduler notifications refresh the table at least daily.

## `scheduling_manager.get_schedule` (read-only HA action)

No fields; requires response data. Returns the same public schedule document as
`scheduling_manager/get`, including timezone and eight days of resolved solar times.
The action omits the WebSocket `card_version` field.
Signed-in callers receive the same entity-read permission filtering as WebSocket
readers; HA-internal callers can read the complete document. `editable` is always
false. The handler resolves the currently loaded manager on each call and fails
while it is unloaded. Reads never run schedules, persist data or change targets.
This is the supported credential-free interface for local planning integrations.

## `scheduling_manager/subscribe`

No extra fields. Acknowledges with a result, immediately sends an event with the same shape as `get`, then pushes configuration/Away/error updates. Standard HA `unsubscribe_events` with the `subscription` ID removes the subscription; closing the connection also unsubscribes. Subscriptions do not execute schedules.

## `scheduling_manager/capabilities`

Result is an entity-authorized array. Entries include:
```json
{
  "entity_id": "climate.kitchen", "registry_id": null,
  "name": "Kitchen", "kind": "climate", "unit": "°C", "min": 7, "max": 35,
  "step": 0.5, "current": 20, "supported": true,
  "available": true, "reason": null
}
```
Unavailable saved/cached entities can have `available: false`. Unsupported currently available entities include an explanatory `reason`.

Non-climate entries use `kind: state | number | text | date | time | datetime`. State entries expose advertised `options`; numbers expose min/max/step/unit, texts expose length/pattern limits. `current` is a live suggestion and is not persisted with the capability cache. Actions are reconstructed from current server metadata, never accepted as arbitrary client service names. The card lists supported writable choices; read-only domains and this manager's own control are excluded.

## `scheduling_manager/save_section` (administrator)

Fields:
- `expected_revision`: nonnegative integer; must match canonical global revision.
- `operation`: explicitly `upsert` or `delete`.
- `section_id`: stable UUID.
- `section`: required for upsert; full section draft, with matching ID.
- `settings`: optional UUID-keyed shared settings updates; may reference only memberships in this draft. Deletes must not send settings updates. Existing entity identity cannot be replaced. New registry identity is resolved by the backend, never trusted from the client.
- `display_position` (2.1): optional nonnegative category-local position for this
  row. Oversized positions append. Omission retains its old position within the
  same category; new/category-changed schedules append. Save and placement commit
  atomically under the existing revision guard.

An upsert section has:
```text
{
  id: UUID, name: nonempty trimmed string, category: string | null,
  enabled: boolean, away_enabled: boolean, display_order: nonnegative integer,
  entities: [
    {entity_key: UUID, target: {value: finite number, unit: "°C" | "°F"},
     setback?: {value: finite number, unit: "°C" | "°F"}, setback_shared?: boolean},
    {entity_key: UUID, start_state: string | finite number, end_state: string | finite number}
  ],
  sub_schedules: [{
    id: UUID, name?: trimmed string, days: [0..6], enabled?: boolean,
    disabled_until?: ISO_date_time_string,
    bands: [{id: UUID, start_minute: integer, end_minute: integer,
             start_dynamic?: {event: solar_event, offset: integer},
              end_dynamic?: {event: solar_event, offset: integer},
               enabled?: boolean, disabled_until?: ISO_date_time_string,
               one_off?: boolean}]
  }]
}
```
Shared settings values:
```text
UUID: {entity_id: "climate.…", registry_id: optional registry UUID/null,
       setback: {value: finite number, unit: "°C" | "°F"}}
UUID: {entity_id: "light.…" | other supported entity ID, registry_id: optional registry UUID/null}
```
Days are Monday=0. Enforce 1–7 disjoint nonempty weekday sets, 0–10 bands per sub-schedule, five-minute fixed endpoints, `0 <= start < end <= 1440` for fixed-only bands, and at least one unique writable membership. Empty sub-schedules are valid and inactive. Fixed-only bands cannot overlap each other. `1440` displays as 23:59. All UUIDs within each relevant identity collection must be unique. Sections may share entities and overlapping times. Unused shared settings are cleaned only on successful commit.

Dynamic endpoints (1.6.0): each optional definition contains exactly `event` and `offset`. Events are `sunrise | sunset | dawn | dusk | noon | midnight`; offsets are integer minutes from −300 through +300. Absent/null definitions canonicalize to fixed time. The required minute fields remain five-minute fixed anchors for switching back to fixed mode, not cached solar results, and may match/cross when a dynamic definition is present. Runtime resolution uses HA's local date/location and whole-minute solar events, adds offsets, then clamps to 0–1440. **Since 1.6.3, Start always anchors crossing: if Start exceeds End, End becomes Start**, irrespective of which endpoint is dynamic; endpoints never swap. A collapsed band produces only an end occurrence at the common Start instant and is never active. Missing solar events skip the whole band for that date. Solar-driven overlaps follow normal endpoint order/last-command semantics; dynamic configuration is not silently reordered. Save, startup recovery, Enable and Away exit use the same resolver. Schema/storage version 1 is retained as an optional-field extension.

Climate members require temperature targets and effective setbacks. Since 2.1,
`setback_shared` defaults to false for new memberships and `member.setback` stores
their independent Stop value. Missing membership fields are retained from the
saved membership on edits; legacy new-member input can seed the value through
`settings[key].setback`. That settings field now represents the opt-in shared pool.
Checked memberships resolve Stop from the pool and return its current value in
their membership `setback` field; unchecked memberships remain independent.

The first opt-in seeds from its current local value unless a different pool value
is explicitly submitted. Joining an existing pool adopts its value; editing that
pool affects only opted-in memberships. Leaving copies its current value locally.
Existing pre-2.1 memberships are converted into independent copies at their old
temperature, with one revision increment to invalidate old drafts. Selected
one-off snapshots and pending commands are preserved. Storage schema remains 1.

State members require both `start_state` and `end_state`, validated against current capabilities. Numeric state members additionally retain `start_unit` / `end_unit`; missing units on first assignment default to current metadata, while omitted units on updates retain saved units. A unit change requires explicit correction. Non-climate end states are never stored as shared setbacks.

Only this explicit section operation applies. Omitted unrelated sections are never deleted. Proposed shared setback updates are included in the same atomic snapshot. Config revisions, Away state and runtime journal are backend-owned.

New sections are enabled by default. Existing sections missing `enabled` are interpreted as enabled. Section Save preserves the saved enable state; attempts to change it through Save are rejected. Use the explicit immediate action below.

Sub-schedules and bands accept optional `enabled` (boolean, default `true`) and
`disabled_until` (ISO date/time string, only valid with `enabled: false`). These
are ordinary draft edits committed through section Save. Omitting the deadline
disables that object permanently. New or changed deadlines must be in the future;
local inputs use HA's timezone and the same DST-gap/fold rules as timed Away.
Saved deadlines are canonical UTC timestamps. Unchanged expired deadlines remain
valid when saving unrelated edits. Storage/schema version 1 is retained.

The card changes band status through section Save. Re-enabling an existing
disabled band applies the newly saved start settings if that particular band is
active at commit time, unless schedule disable or applicable Away suspends it.
New recurring bands, ordinary edits to enabled recurring bands and inactive-band enables do not
synthesize starts. A scheduled boundary start or an already processed timed
expiry is not duplicated. Apply and Cancel perform no configuration mutation;
only Save commits the band-status change and journals any required start.

### One-off bands (1.12.0)

`one_off` is an optional boolean, default false, chosen only when creating a new
band ID. Existing bands cannot change type. One-offs reject individual disabling
and are excluded from native Disabled switches, control discovery and
`enable_band`. Parent controls and Away still apply.

Server-owned `one_off_after`, `one_off_partial` and `one_off_run` fields retain
activation/occurrence state. Client attempts to supply or rewrite that state are
ignored; existing values are preserved from the canonical model. A selected run
captures its originating date, resolved UTC endpoints, display minutes, entity
memberships and action settings, plus endpoint progress. Captured memberships
and settings in public replies are filtered by entity read permissions.

The next eligible weekday supplies one cycle, not one cycle per selected day.
Saving inside an enabled selected interval starts immediately; saving after Stop
waits for the next selected day. Creation under a disabled/Away gate does not
invent a partial resume when enabled later. During downtime, a partially missed
interval recovers Start; an entirely missed interval recovers final Stop only.

Time edits remain allowed after selection. Start is not replayed; Stop moves on
the selected occurrence's date and is journalled immediately if overdue. Obsolete
pending commands are cancelled atomically. Captured actions and selected weekdays
remain fixed. Manual deletion of the band, containing sub-schedule or schedule
cancels pending work without device commands. Failed persistence preserves the
previous durable obligation.

Selected cycles retain Stop cleanup through parent disabling/Away. Stop failures
keep pending work without another Start. Successful or superseded Stop intent
retires the band from every shared weekday, increments revision and notifies
subscribers. Empty containers remain; stale drafts cannot resurrect completed IDs.

Get/subscribe replies include `one_off_status`, keyed by visible band UUID, with
`status` (`Waiting`, `Running`, `Stop pending`) and nullable UTC `start`/`end`.
These are read-only derived status, not automation control paths. Runtime failures
continue to use the existing per-entity `status` map. See
[one-off behaviour](docs/ONE_OFF_BANDS.md) for delivery and crash-window limitations.

A band is suspended when `enabled` is false and its deadline is absent or still
in the future. Each endpoint is checked at its actual UTC occurrence, including
downtime recovery. Expiry inside an active occurrence produces one start action
at the deadline; expiry outside its active interval sends no command. At exactly
the band's start, only its ordinary start runs; at its end, only its end runs.
Expiry starts use the ordinary durable event stream and coalesce with later
transitions during downtime recovery. Suspended bands do not count
towards section activity. Changes clear obsolete pending work using the existing
section-save cutover. Section disable and applicable Away mode remain independent
gates. Read-only schedule entity band attributes include the saved `enabled` and
`disabled_until` fields; a past deadline overrides the saved false flag.

`away_enabled` defaults to true for existing/new sections and is a normal section edit committed on Save. Away-disabled sections continue ordinary transitions during global Away. Participating climate entities receive a captured effective setback; participating state entities are suspended without state commands. Saving state memberships during Away never changes them immediately.

On Away entry, each climate entity selects the last active participating section
in execution order, or the last participant if none is active, and captures its
effective Stop value. Backend-owned `runtime.away_targets` persists this source
and temperature. Calendar changes/restarts do not reselect it. Explicit changes
to the selected effective setback update the target; independent edits elsewhere
do not. Source deletion cancels its work without commands and retains the captured
value for any remaining participants. Exit clears captures. One-off pending Stops
retain their frozen value in the journal even when delivery is overridden by Away.

`category` (added in 1.3.0) is a trimmed, case-sensitive name or null; an omitted/empty value defaults to unassigned. Categories are derived from saved section assignments, so there is no orphan registry to clean up. A category-only or name-only update retains runtime cursor/history and pending commands; it does not issue temperature/state commands or alter the execution definition. Filtering/sorting are frontend presentation operations and never reorder this API's saved `schedules` array.

`display_order` (2.1) is normalised per-category presentation metadata. Use the
Save `display_position` argument to move a row, rather than changing execution
array positions. Legacy rows initially keep their existing category order.
Display changes do not alter event tie ordering or Away selection precedence and
do not create execution cutovers or new device commands. Normal due-event recovery
and automatic expiry can still be processed before a revision-guarded Save.

Optional sub-schedule `name` is validated as a string, trimmed, and omitted when blank. Unnamed legacy records remain valid. Sub-schedule name-only updates preserve runtime/Away history and pending commands. Execution-changing saves retain unrelated overdue occurrences atomically rather than skipping them when advancing the global cursor.

Success returns canonical `get` state after persistence. Physical-device failures are runtime status, not rollback of an accepted configuration. A storage failure **before** commit leaves configuration/event generations unchanged. A command acknowledgement storage failure after commit is separately reported in `storage_error`.

## `scheduling_manager/enable_band` (administrator)

Fields: `expected_revision`, `section_id` (UUID), and `band_id` (UUID).
This immediate operation enables the saved band and removes its disabled-until
deadline. If this particular band is active on its assigned HA-local weekday,
it journals and delivers the saved section's start settings. Outside that band's
active interval, no start action is sent. Enabling is permitted while the section
is disabled or suspended by applicable Away, but those gates suppress its start
action. An already enabled band is an idempotent no-op. There is no `fire_start`
option.

Old-model progress is advanced before the change to avoid replaying a scheduled
start at the enable boundary. A simultaneous automatic expiry is not duplicated
by manual Enable. Success increments the global revision, invalidates
old callbacks and acknowledges durable state before queued device delivery, using
the existing `applying` status. Revision conflicts retain the caller's draft.
This programmatic immediate operation remains available, but the card's dropdown
uses ordinary section Save instead. Cancel cannot undo this API operation.

## `scheduling_manager/set_away` (administrator)

Fields: `away` (boolean), `expected_revision` (nonnegative integer), optional `until` (ISO date/time string or null, added in 1.9.0). Offset-free date/time is interpreted in HA's timezone; aware ISO values are absolute. Return times must be future and accompany Away on. The canonical model stores optional `away_until` as UTC ISO. Null makes Away indefinite; omitting until preserves an existing timer when already on. Away off clears it. Updating only the deadline changes revision/timer without device actions or history reset. Stale requests are rejected before the requested mutation; an already-due automatic expiry is processed first. Section Save never carries or overwrites Away.

Expiry disables Away using its real cutover instant and coalesces normal progress after that instant, including downtime. It survives dashboard closure and restarts. Manual off/replacement invalidates stale callbacks. The Away switch exposes `away_until` when timed; external switch on is indefinite when starting and otherwise idempotent.

## `scheduling_manager/set_section_enabled` (administrator, added in 1.1.0)

Fields: `section_id` (UUID), `enabled` (boolean), `expected_revision` (nonnegative integer matching the global revision).

Disable persists `enabled: false`, invalidates old callbacks/pending work from the section, applies climate setback and leaves non-climate states unchanged. Disabled sections produce no normal transitions, including catch-up after restart. Enable applies climate targets and state start-values in an active band; outside a band it applies climate setback and leaves state entities unchanged. Band activity uses HA timezone and the same actual DST instants as compilation. The ordinary automatic No Schedule display still sends nothing.

Since backend 1.9.2, explicit Enable/Disable skips already-correct climate targets and rechecks equality at delivery. The WebSocket reply acknowledges persistence before serialized background delivery; `applying` exposes authorized pending work. The journal remains write-before-dispatch and acknowledgements remain durable.

Global Away affects only sections with `away_enabled: true`. Entry queues only needed climate setback changes; included normal endpoints are suspended without repeating setbacks. Exit resumes only active participating schedules in saved order, skipping already-correct climate targets. Inactive/disabled schedules are not commanded. The card's Away API acknowledges after durable commit and delivers pending work asynchronously under the serialized lock; `applying` indicates authorized pending work still being delivered. Errors remain in runtime status. Success returns canonical state with a new revision. Repeating the flag is idempotent. Save/Cancel cannot undo the toggle; stale Saves conflict. Storage failure before commit leaves the flag unchanged.

## `scheduling_manager/set_activation`

Fields: `section_id` (UUID), `expected_revision` (current model revision), `active`
(boolean), and `minutes` (required to start when the saved mode is `"prompt"`;
omit for a fixed duration). Durations must be integers from 15 to 360, in 15-minute
steps. Schedule Save accepts optional `activate_now` as one of those integers or
`"prompt"`; omit the field to disable the feature.

Administrators can configure the feature. Other users can start or stop a manual
run only if they have Home Assistant read and control permission for every entity
in the schedule. WebSocket state replies include `activation_allowed`, a list of
visible schedule IDs the caller is permitted to control through this command.

Mutation replies, get and subscribe include `activation_until`, a map of visible
schedule IDs to UTC deadlines. Manual activity is separate from `active_schedules`
and does not change the model revision. Starting inside a scheduled window fails
with `schedule_active`. A scheduled endpoint supersedes the manual run without
issuing a second End. Manual starts and stops are journalled before device dispatch.

## Programmatic Disabled controls (added in 1.11.0)

The integration exposes native Disabled switches for schedules, sub-schedules and bands, and
two HA actions through the standard action/REST/WebSocket service APIs:

- `scheduling_manager.get_disabled`: optional `path`; response required.
  One path returns its record. Omitting it returns `{"controls": [records...]}`.
- `scheduling_manager.set_disabled`: required `path` and strict boolean
  `disabled`; response optional. When requested, the response is the updated record.

Records include `path`, `kind`, `schedule_id`, schedule name, `disabled`,
`own_disabled`, `parent_disabled`, `disabled_until` and `suspended_by_away`.
`kind` is `schedule`, `sub_schedule` or `band`; `id` and `immutable_path` are stable.
Band records additionally include stable `sub_schedule_id`, `band_id` and the
sub-schedule's display name. Native switches publish the same record as state
attributes, and map their `on` state to effective `disabled: true`.

Paths have the form `schedule_manager.<schedule>.disabled`,
`schedule_manager.<schedule>.<sub>.disabled`, or
`schedule_manager.<schedule>.<sub>.band-start-<start>-stop-<stop>.disabled`.
Schedule/sub-schedule names are slugged to lowercase underscore-separated names.
Collisions within a scope append `__id_<full UUID without hyphens>` to each
colliding component, independently of ordering. Sub-schedule fallbacks use
`sub_schedule_N`; solar endpoints use `event-plus-N` / `event-minus-N`, omitting
the suffix for zero offset. End-of-day 1440 uses `2359`, matching the card.
Descriptive paths change on rename/time edits. Every record also exposes its
immutable UUID as `id` and an `immutable_path` of
`schedule_manager.id.<UUID>.disabled`. Pass this immutable path in the existing
`path` parameter for rename/time-edit-safe reads and writes. Native entity unique
IDs remain unchanged. Band records expose their old `band-on-…-off-…` path in
`legacy_paths`; both old and new endpoint formats are accepted by both actions.
Historical descriptive names are not retained after a rename; use UUID paths
when references must survive edits.

The UI calls time-band endpoints **Start/Stop**. Persisted fields and existing
WebSocket endpoint values retain `end_minute`, `end_dynamic`, `end_state`,
`end_unit` and `end` for backwards compatibility; they mean Stop. No data-field
rename or destructive storage migration is needed.

Setting true makes an object's own disable permanent. Setting false cancels a
child's deadline and enables it. Active bands resume Start settings, respecting
the schedule, sub-schedule, band and applicable Away gates. A child's effective
disabled read is `parent_disabled OR own_disabled`; `parent_disabled` includes
all ancestor disable gates. Band records also expose `schedule_disabled` and
`sub_schedule_disabled`. Parent writes never rewrite descendant preferences.
Away is reported separately and is not part of this boolean.

Disabling a sub-schedule leaves devices unchanged and suppresses every descendant
endpoint. Manual enable inside an eligible active band applies Start settings
once; outside a band it sends no command. Timed expiry uses the same durable
occurrence journal, revision guards, DST policy, solar resolver and downtime
coalescing as band expiry. Expiry survives restart without clearing child flags.
Apply only edits a local draft; Save commits and journals any required resume.

Each schedule has a service device and each sub-schedule groups its own Disabled
switch and band switches. Core 2026.9+ uses native single-level child devices;
2026.7/2026.8 use flat service devices. Device identifiers derive from existing
UUIDs. Entities move by registry association without changing unique/entity IDs
or user names/icons. Deletion removes only this integration's obsolete controls
and devices. There is one new entity per sub-schedule, with no band device added.

Writes use the existing serialized, revision-checked UI operations. A concurrent
configuration change can produce a conflict rather than overwriting newer edits.
User-context writes require an administrator; no-user HA automation contexts are
supported. Reads filter schedules using the requesting user's entity-read access,
as with the card API. Switches owned by this integration are excluded from the
scheduler's writable device catalog to prevent scheduling the controls themselves.
Handlers resolve the live config-entry manager on each call and survive reloads.

## Errors

- `unauthorized`: administrator required.
- `not_loaded`: manager has not been set up (`get`).
- `conflict`: stale expected revision; message directs reload/discard while preserving the frontend draft.
- `validation`: invalid input; message begins with a structured field path such as `schedules[0].sub_schedules[1].bands` or `settings`.
- `operation_failed`: storage or other operation error.
- HA `invalid_format`: payload does not match the registered command schema.

The frontend keeps a failed/stale draft open. Cancel performs no WebSocket mutation. Runtime `status` is keyed by shared entity UUID and reports entity ID, message and sequence; it indicates command errors, not room temperature/heating output.
