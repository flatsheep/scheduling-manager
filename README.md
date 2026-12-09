# Visual Scheduler

<p align="right"><a href="https://www.buymeacoffee.com/flatsheep"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="32" width="116"></a></p>

**A clearer way to manage your Home Assistant schedules.**

Bring heating, hot water, lighting and other supported devices together on
aligned, interactive timelines. See what happens when, which devices each
schedule controls, and how your morning, daytime and evening routines fit together.

Create a schedule, add its devices, choose their Start/Stop settings, then build
its time bands visually. Give each day its own routine, group days that share a
pattern, or mix both. Drag markers for quick adjustments, enter exact times, or
follow sunrise and sunset with offsets.

Scheduling runs inside Home Assistant, even when your dashboard is closed.
Manual device adjustments stay in place until the next relevant transition.

![Visual Scheduler overview with grouped schedules and aligned timelines](docs/images/overview.png)

- **Multiple devices per schedule**, each with its own Start/Stop settings, such
  as different room temperatures or ON/OFF states for lights.
- **Named day groups** for weekday, weekend or individual-day routines. Preview
  another day's timetable without changing saved settings or commanding devices.
- **Recurring or one-off bands**, with fixed times or solar events and offsets.
  Temporary bands remove themselves after their cycle completes.
- **[Activate Now](#activate-now):** start an idle schedule immediately for a set
  time and see the countdown beside its name.
- **Visual editing:** drag markers, enter exact times, and use the same card on
  desktop, tablet or phone.
- **Flexible pauses:** disable schedules, day groups or recurring bands; use Away
  for participating schedules, indefinitely or until a chosen time.
- **HA automation controls**, collapsible categories and area/floor/activity filters.

**Integration and card: 2.2.4 · Home Assistant 2026.7+**
See [test results](TEST_RESULTS.md) for verified HA versions and the current validation scope.

**Upgrading from 1.x?** Version 2.0 completes the integration's rename. Follow the
[one-time migration](docs/MIGRATION.md) to transfer your existing schedules:
update, restart, add the new integration, then perform the verification restart.
Action names and the default Away entity change, and device-based automation
targets need updating. Read the guide before upgrading; do not delete the old entry first.

[Install](#install) · [Quick start](#quick-start) · [Activate Now](#activate-now) · [One-offs](#one-off-time-bands)
· [Solar times](#fixed-and-solar-time-bands) · [Pausing](#pause-schedules-or-bands)
· [Away](#away-mode) · [Filters and previews](#categories-filters-and-day-previews)
· [Automations](#automation-controls) · [User guide](docs/USER_GUIDE.md)

## Install

Visual Scheduler (formerly Scheduling Manager) is in the community catalogue
shared by Home Assistant's **Marketplace** and older **HACS** installations.
One installation includes the
integration and its matching dashboard card. No separate JavaScript resource or
YAML is needed.

### Home Assistant 2026.11 or newer: Marketplace

1. Open **Settings → Marketplace** and search for **Visual Scheduler**.
2. Select **Install** and follow the integration's setup flow. A fresh Marketplace
   installation goes directly to setup without a restart.
3. Add the dashboard card using the steps below.

Marketplace is built into HA 2026.11; do not install standalone HACS on these
versions. Existing HACS installations, downloads, custom repositories and update
entities are carried over automatically when HA upgrades. See the official
[Marketplace guide](https://www.home-assistant.io/integrations/marketplace/).

### Home Assistant 2026.10 or older: HACS

1. Open **HACS** and search for **Visual Scheduler**.
2. Download it, then **restart Home Assistant**.
3. Open **Settings → Devices & services → Add integration**, search for
   **Visual Scheduler**, and add it.

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=flatsheep&repository=scheduling-manager&category=integration)

### Add the dashboard card

1. Create a dedicated dashboard view and choose **Panel (single card)** as its
   view type. Give the view a title, such as *Visual Scheduler*.
2. Choose **Add card → By card**, search for **Visual Scheduler**, then select
   it as the view's single card. Save and leave dashboard editing.
3. Choose **＋ Schedule** to begin your first routine.

Panel layout is recommended because it gives the timelines and device settings
room to sit together. Other dashboard layouts are supported too. The card uses
the **dashboard view's title** as its heading; an untitled view leaves it blank.

Refresh your browser or reopen the companion app if the card is not listed yet.
For updates, use **Settings → Updates** or the installed project in Marketplace;
older HA versions use HACS. Install the update, follow the restart notice, then
refresh the dashboard. Your saved schedules and existing dashboard cards are
retained. Existing integration entries and dashboard views keep their saved titles.

**Already have the dashboard open?** Starting with v2.2.3, an open scheduler card
checks for a different card version when it reconnects to Home Assistant. If it
shows **Reload dashboard**, save or cancel any schedule edits first, then use the
button to load the updated card. When upgrading from v2.2.2 or earlier, refresh
the dashboard once after restarting so it can pick up the new version check.

If an existing card still shows **Scheduling Manager** as its heading, open
**Edit dashboard → Edit view**, change the view title to **Visual Scheduler**,
and save. No restart is needed for a dashboard title change.

<details>
<summary>Not appearing in the catalogue? Add the repository as a fallback</summary>

On HA 2026.11+, select **Add from link** in Marketplace and enter
`https://github.com/flatsheep/scheduling-manager`. Follow the GitHub connection
prompt if needed, then install the integration.

On older HACS, new catalogue entries can take up to **8 hours** to appear. Open
**HACS → ⋮ → Custom repositories**, add the same URL with category **Integration**,
then follow the HACS installation steps above.

If you already installed it as a custom repository, keep your existing installation;
there is no need to remove or re-add the integration.

</details>

<details>
<summary>Manual installation, YAML cards and older installations</summary>

1. Download [scheduling-manager-2.2.4.zip](https://github.com/flatsheep/scheduling-manager/releases/download/v2.2.4/scheduling-manager-2.2.4.zip)
   from the release.
2. Extract `custom_components/scheduling_manager/` into your HA
   configuration's `custom_components/` directory. Create that directory if needed.
3. Restart HA, then add the integration and dashboard card as above.

For manual updates, replace the integration folder with the new release's folder,
restart HA and refresh your dashboard. Keep the existing integration and schedules.

For YAML dashboards:

```yaml
type: custom:scheduling-manager-card
```

The card loads automatically in YAML mode too. The integration folder and domain
are both `scheduling_manager`. When upgrading from 1.x, use the migration procedure
before retiring the old installation. Legacy card types and action names are not
runtime aliases in 2.0.

</details>

## Quick start

### 1. Add and name a schedule

Choose **＋ Schedule** in the header and enter a name such as *Downstairs heating*
or *Outside lights*. The new schedule opens in edit mode with an empty timetable.
Open an existing schedule's **cog** whenever you want to edit it again.

![Header controls for Hide all, Filter, adding a Schedule and Away](docs/images/toolbar.png)

### 2. Add devices and choose their actions

Choose **＋ Entity**, search for a supported writable device, and confirm its
Start/Stop values. Repeat to add other devices that should follow the same times.
Each device can have different values within the same schedule.

<img src="docs/images/entity-target-setback.png" alt="Thermostat row with orange Start target, device name and blue Stop setback" width="430">

For thermostats, **orange is the Start target** and **blue is the Stop setback**.
For example, Lounge could receive 21°C at Start and 13°C at Stop. Tap either
value while editing to change it. Targets and setbacks are **independent per
schedule by default**. In the setback popup, tick **Share setback across schedules**
to use a common value with other schedules that opt in for the same thermostat.

Existing shared values are copied into independent schedule values on upgrade,
without changing their temperatures. The first opt-in seeds the shared value from
its current setback; later opt-ins adopt it. Unticking sharing copies the current
shared value into that schedule. Apply changes the draft; Save commits it.

For other devices, those positions hold Start/Stop states or values, such as
**ON → Hall light → OFF**. The small trash control removes a device from the
draft; the change takes effect on Save.

### 3. Group days into named sub-schedules

Select the weekdays that should share a timetable; selected days turn green.
Optionally give that group a **Sub-schedule name**, such as *Weekdays* or
*Weekends*. All selected days in the group share its bands.

![Named Weekdays sub-schedule with weekday selection and Disable control](docs/images/sub-schedule-days.png)

For a weekday/weekend routine:

1. Select Monday–Friday and name the first group *Weekdays*.
2. Use the **＋ beside the sub-schedule dropdown** to add another group.
3. Select Saturday–Sunday and name it *Weekends*.
4. Switch between the groups using the dropdown and add bands to each.

You can instead give every day its own group. Each weekday belongs to only one
sub-schedule within a schedule; days assigned elsewhere cannot be selected until
released from that group. There are up to seven groups and ten bands per group.

### 4. Add time bands

Choose **＋ Add time band**, set **Start** and **Stop**, then press **Apply**.
Repeat for morning, afternoon or evening periods. You can also double-click/tap
a blank timeline gap to create a recurring one-hour band where there is room.

<img src="docs/images/time-band-creation.png" alt="Time-band creation popup with Start, Stop, solar options, Band status and the One-off checkbox" width="280">

The **orange marker** runs Start settings; the **blue marker** runs Stop settings.
Their dashed line shows the paired interval. While editing, drag fixed-time
markers in five-minute steps or open a band/marker's popup for precise entry.
Solar markers have a `*` and are configured through that popup.

For an overnight routine, use one band to the end of a day and another from the
start of the next. **23:59 as Stop means following midnight**, not a one-minute gap.

### 5. Choose a category and Away participation

Use **Category** to group related schedules, such as *Heating* or *Lights*.
Choose **Away included** if Away should pause this schedule, or **Away excluded**
if it should continue normally. Both choices become active on Save.
To add a manual run button, configure [**Manual Activation**](#activate-now) here too.

![Schedule editor actions for Entity, Away participation, Category, Delete, Cancel and Save](docs/images/edit-actions.png)

### 6. Save your timetable

**Apply edits the draft; Save activates it. Cancel discards unsaved changes.**
Every retained group needs selected weekdays and the schedule needs at least one
supported entity. Empty day groups are allowed and remain inactive.

While adding or editing, **↑ / ↓ at the right edge of the edit box, level with its
title**, move the schedule within its current category. Save keeps the new order;
Cancel restores it. Unassigned schedules can be ordered in the same way. This is
display order only: it does not change same-time command precedence or category order.

After saving, the backend runs the timetable independently of the dashboard.
Ordinary recurring edits affect future transitions; saving during an existing
band does not immediately replay its Start. One-offs have the timing rules below.

## Fixed and solar time bands

Either endpoint can follow the clock or a solar event, independently. For example,
start outside lights at **sunset minus 15 minutes**, then stop them at **23:00**.

1. Open the time-band popup and tick **Solar event** below Start or Stop.
2. Choose Sunrise, Sunset, Dawn, Dusk, Solar noon or Solar midnight.
3. Enter an **Offset (minutes)**, then **Apply** and **Save** the schedule.

A negative offset means before the event; a positive one means after it. Offsets
range from −300 to +300 minutes. The other endpoint can stay at a fixed time.

<img src="docs/images/solar-time-band.png" alt="Time-band popup with a solar Start, offset and predicted time beside a fixed Stop" width="300">

The preview shows the event's resolved time for the displayed date, so a sunrise
shown as 07:40 is not a fixed daily Start. Solar times use HA's configured location
and timezone; no sun entity is required. Solar midnight means the sun's daily low
point, which may differ from clock midnight.

Only fixed endpoints can be dragged. Resolved solar times are kept within the
local day and paired interval. If a solar event is unavailable on a date, the band
skips that occurrence. See the [user guide](docs/USER_GUIDE.md#fixed-and-solar-times)
for clamping and overlap behaviour.

## One-off time bands

For a temporary routine, tick **One-off** when creating a band. Its red marker
borders and calendar-clock badge show that it will expire.

The checkbox starts unchecked, with **Will be removed once complete** underneath.
Apply adds the band to your draft; Save activates it. The One-off choice is only
available during creation, so an existing recurring band cannot be converted.

<img src="docs/images/one-off-time-band.png" alt="One-off band with red-bordered Start and Stop markers and a circled calendar-clock badge" width="195">

- It runs **one cycle across the selected weekdays**, then is removed from every
  associated day after Stop resolves. An empty day group is retained for reuse.
- Times remain editable. Changing a running band's times keeps the same cycle
  without repeating Start; an overdue edited Stop runs on Save.
- Deletion is always available. Save cancels its remaining work without issuing
  device commands, leaving devices as they are.

When it runs depends on when you save it, assuming today is selected and the
schedule/group is enabled with no applicable Away suspension:

| When you save a 14:00–16:00 one-off | What happens |
| --- | --- |
| Before 14:00 | It waits until 14:00, then runs the full interval. |
| At 15:00 | It starts immediately and stops at 16:00. |
| After 16:00 | It waits for the next selected day; if only today's weekday is selected, that is next week. |

Several selected weekdays offer possible dates for **one cycle**, not one run on
every day. Once its cycle is selected, it does not repeat the following week.

One-offs have no individual disable switch or automation path. Parent controls
still apply, but a selected cycle retains its Stop cleanup through disabling or
Away. Failed Stops remain pending rather than silently expiring.
See [one-off behaviour and recovery](docs/ONE_OFF_BANDS.md).

## Activate Now

Use **Activate Now** to run an idle schedule without changing its timetable.
Available in Visual Scheduler 2.2.0 and later.

1. Add or edit a schedule and select **Manual Activation** next to **＋ Entity** and
   **Away included**. The feature is off by default.
2. Choose a fixed duration from **15 minutes to 6 hours** in 15-minute steps, or
   choose **Selectable on activation** to pick a duration each time. A fixed setting
   appears in the editor as, for example, **Manual Activation (60m)**.
3. Select **Apply**, then **Save**. In view mode, a lightning bolt appears just to
   the left of **Disable**. Click it to apply the schedule's Start settings.

During a manual run, the button turns green and shows the time remaining, such as
`30m`, `1h`, or `1h30m`. Click it again to apply the Stop settings early; otherwise
they apply when the timer expires. The lightning bolt returns when the run ends.
A scheduled start or stop takes over immediately and clears the manual run.

Starting with v2.2.4, regular users can use the boost button if they have permission
to control every device in the schedule. Changing a schedule, including turning **Manual Activation**
on or off in the editor, and using **Enable** or **Disable** require an administrator.

| Configure a fixed duration | See the time remaining |
| --- | --- |
| <img src="docs/images/manual-activation-editor.png" alt="Bedroom Evening schedule editor showing Manual Activation (60m)" width="300"> | <img src="docs/images/manual-activation-countdown.png" alt="Bedroom Evening schedule with a green 1h countdown beside Disable" width="300"> |

You cannot start a manual run while the schedule is already active, disabled, or
suspended by Away. The deadline survives a Home Assistant restart. Disabling the
schedule, entering Away for an included schedule, or saving changes to the entity
list or Start/Stop settings ends the run. To remove the button, select **Off** in
the **Manual Activation** dialog, then **Apply** and **Save**.

## Pause schedules or bands

| Control | What it does |
| --- | --- |
| **Schedule Enable/Disable** | Immediate. Disable pauses scheduled transitions and applies climate setback. If a manual run is active, its Stop settings also apply. |
| **Sub-schedule Disable** | Pauses a day group's bands permanently or until a chosen time. Apply, then Save. |
| **Recurring Band status** | Disables only that shared band, permanently or until a chosen time. Apply, then Save. |
| **Away** | Pauses participating schedules now, indefinitely or until an automatic return. Excluded schedules continue. |

### Disable a whole schedule

Use **Disable** beside the schedule name in view mode. This is immediate and
shared across clients. **Enable** resumes active recurring Start settings; outside
an active interval, it applies climate setback and leaves other devices unchanged.

A disabled parent preserves the individual enable/disable choices of its groups
and bands. Re-enabling it does not turn a deliberately disabled child back on.

### Disable a sub-schedule or recurring band

1. Open the schedule editor.
2. For a day group, press **Disable** beside the sub-schedule dropdown. For an
   individual recurring band, open its popup and change **Band status**.
3. Choose permanent disabling or **Until…** and enter a re-enable date/time.
4. Press **Apply**, then **Save** the schedule.

| Permanent day-group pause | Timed day-group pause |
| --- | --- |
| <img src="docs/images/sub-schedule-disabled.png" alt="Sub-schedule popup set to Disabled permanently" width="280"> | <img src="docs/images/sub-schedule-disabled-until.png" alt="Sub-schedule popup with Disabled until and a re-enable date/time" width="280"> |

Disabled day groups show black weekday buttons with a red ×, and their associated
bands are greyed out without changing the bands' own enabled settings. Individually
disabled recurring bands also stay dark grey. Disabling either leaves devices
unchanged. Enabling or timed expiry applies Start only inside an eligible active
recurring interval, respecting parent controls and Away.

![Disabled weekdays with black buttons and red crosses](docs/images/disabled-weekdays.png)

To restore a group or band manually, choose **Enable/Enabled** and Save. A timed
disable survives restarts; if it expires during an eligible recurring interval,
Start settings resume once and the later Stop still runs. Outside the interval,
future transitions simply become available again.

## Away mode

Away is useful for holidays or temporary absences without editing each timetable.
The editor's **Away included/excluded** setting decides which schedules participate;
excluded schedules keep running normally.

1. Press **Away** in the header.
2. Choose **Now** for indefinite Away, or **Until…** for an automatic return.
3. If timed, enter the return date/time in **Home Assistant's timezone**.
4. Press **Enable Away**. Later, reopen the popup to update it or turn Away off.

Away applies setback to participating thermostats. Non-climate devices are left
unchanged unless Away ends an **Activate Now** run and applies its Stop settings.
Returning resumes currently active **recurring** routines, without
replaying one-off Starts. A one-off that already started retains its Stop cleanup.

The Away switch and header control operate the same saved flag. Timed returns
survive restarts. Away is immediate and independent of the editor: cancelling an
open schedule draft does not undo an Away toggle.

If a thermostat has different setbacks in several participating schedules, Away
captures the active schedule's setback when it starts. Ties use the existing
execution order; if none is active, the last participating schedule supplies it.
That value survives calendar changes and restarts. Editing the selected setback
updates the Away target; editing another independent setback does not. Moving
rows with ↑ / ↓ never changes this selection order.

## Categories, filters and day previews

Use **Category** while editing to assign an existing category, create a new one,
or leave the schedule **Unassigned**. Apply and Save it. Categories become
collapsible groups; **Hide all / Show all** controls them together. Their running
counts reflect timetable activity, not whether a thermostat reports heating.

<img src="docs/images/schedule-category.png" alt="Schedule category popup with Heating selected" width="280">

The header's **Filter** popup can narrow the view by category, HA area, floor and
active/inactive status. For example, choose *Heating*, *Downstairs* and *Active now*
to see currently active heating schedules with a matching downstairs device.
Multiple choices within a filter group are combined; different groups narrow the
result together. Leave unrelated groups on **Select all**.

Press **Apply** to change the view or **Cancel** to leave it alone. A green Filter
button and red **×** identify an active filter; × clears it. Filtering and
collapsing only affect your view, not scheduling or device settings.

![Weekday preview badges showing current grouped days and other scheduled days](docs/images/weekday-preview.png)

In view mode, today's group is light green and other scheduled days are grey.
Tap a grey weekday to preview its timetable as a dotted overlay without changing
devices. Tap today's group, the same previewed day, the background or Escape to
return. The preview also closes after ten seconds. The numbered/name badge beside
the days opens a chooser for other sub-schedules.

## Automation controls

Schedules, sub-schedules and recurring bands expose native **Disabled** switches:
**on = disabled; off = enabled**. Find their entity IDs under
**Settings → Devices & services → Entities**.

Each schedule device groups its read-only **Active** sensor with its **Disabled**
switch. A separate **Visual Scheduler** device contains the global **Away**
switch. These native entities work independently of the dashboard card.

Schedules and their sub-schedules are grouped as parent/child devices on HA 2026.9+:

![Home Assistant device hierarchy showing Bedroom and Guest Bedroom schedules with their Everyday sub-schedules](docs/images/schedule-device-hierarchy.png)

Earlier supported HA versions use flat service devices. Existing entity IDs and
user customisations are retained. To disable a schedule from an automation:

```yaml
action: switch.turn_on
target:
  entity_id: switch.schedule_manager_schedule1_disabled
```

Use your actual entity ID; the example name is illustrative. `switch.turn_off`
enables that Disabled control. The separate `switch.scheduling_manager_away` works
normally: on enters Away and off returns.

You can also discover and set boolean control paths through HA actions:

```yaml
action: scheduling_manager.get_disabled
data: {}
response_variable: schedule_controls
```

The response lists current paths. To set one:

```yaml
action: scheduling_manager.set_disabled
data:
  path: schedule_manager.schedule1.weekdays.disabled
  disabled: true
```

Use a discovered path rather than assuming a name. `disabled: false` enables the
control and cancels its timed disable; parent gates and Away still apply. Each
record also provides an immutable UUID path for references that must survive
renaming. One-offs are excluded from individual disable controls.

Schedules additionally expose read-only activity `binary_sensor` entities with
saved timetable attributes and their next transition. For path formats, permissions,
UUID-stable references and more examples, see the
[API reference](API.md#programmatic-disabled-controls-added-in-1110).

## Good to know

- **Manual changes last until the next relevant transition.** There is no
  continuous enforcement loop. If schedules share an entity, the last command wins.
- **Thermostats use temperature commands only.** HVAC modes and presets are not
  changed. Start targets and Stop setbacks are per schedule; setback sharing is opt-in.
- **Other writable entities** use their real HA actions and advertised options:
  switches/lights, covers, selects, numbers, text, date/time values and more.
  Read-only and unsupported devices are excluded.
- **23:59 as Stop means following midnight.** A band cannot wrap midnight; use
  separate daily bands for an overnight routine.
- **Restart recovery keeps the latest required state**, rather than replaying
  every missed transition. Service acceptance is not proof of physical delivery.
- **Stale drafts are retained, not overwritten.** If another save or automatic
  expiry changes the revision, cancel and reopen before saving your edits.

### Supported devices

Alongside single-target thermostats, the picker supports writable entities whose
HA integrations advertise suitable actions and values:

| Device/value type | Examples |
| --- | --- |
| ON/OFF devices | Lights, switches, input booleans, supported fans and humidifiers |
| Position/security states | Covers, valves, locks and supported alarm choices |
| Options and modes | Selects, input selects and water heaters |
| Numeric, text and date/time values | Numbers, helpers and supported value editors |
| Playback, activity and timers | Supported media players, vacuums, mowers and timers |

Available choices depend on the device's actual capabilities. Read-only sensors,
unsupported setters and the manager's own controls are excluded. See the
[full device table](docs/USER_GUIDE.md#other-writable-entities) for details.

## Troubleshooting and recovery

**Card not appearing or showing an older layout?** After updating, restart HA,
then refresh the browser or reopen the companion app. Check for obsolete
scheduler-only `/local/` resources if moving from an older manual installation.

**Save is disabled or rejected?** Check that the schedule has a name, a supported
device and selected weekdays in every retained group. Read the inline validation
message. If saved state changed elsewhere, cancel and reopen the retained draft
before trying again.

**A device did not change?** Check the schedule, sub-schedule, recurring-band and
Away gates, then inspect runtime status and HA integration diagnostics. Devices
can become unavailable or stop advertising a previously supported action/value.
There is no periodic enforcement loop; recovery or a later transition can retry
the latest pending command.

**What happens after a restart?** Saved schedules and pending work are recovered.
If no transition was missed, the manager does not reassert settings. Missed events
are reduced to the latest required state rather than replaying a sequence of old
Starts and Stops. Times use HA's timezone, including its DST handling.

**Removing Visual Scheduler:** delete its entry under **Settings → Devices &
services**, remove the dashboard card and uninstall in Marketplace (or HACS on
older HA versions). Scheduling stops
without changing device settings. Saved schedules are retained if you later add
the integration again; permanent data removal is described in
[removal and recovery](HA_STANDARDS.md#removal-and-recovery).

## Guides and project information

- [User guide](docs/USER_GUIDE.md): editing, supported devices, pausing and troubleshooting.
- [One-off specification](docs/ONE_OFF_BANDS.md): execution, time edits and restart recovery.
- [API reference](API.md): authenticated commands and automation paths.
- [Test results](TEST_RESULTS.md) · [HA standards and removal/recovery](HA_STANDARDS.md).
- [Development](docs/DEVELOPMENT.md) · [Releases](https://github.com/flatsheep/scheduling-manager/releases).

This integration was **vibecoded** with substantial AI assistance using **OpenCode**,
with requirements, design and behaviour directed by the maintainer. Verification
includes automated tests and use in a real Home Assistant installation.

Licensed under **GNU GPL v3.0**. See [LICENSE](LICENSE) and
[third-party notices](THIRD_PARTY_NOTICES.md).
