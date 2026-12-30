# Visual Scheduler user guide

A schedule tells Home Assistant **what to change and when**. For example, one
schedule can warm two rooms to different temperatures at the same time, with
a later start at weekends. Home Assistant runs it even when the dashboard is closed.

[Installation and quick start](../README.md#install) · [Choosing an entity](#choosing-an-entity) · [Editing](#editing-and-saving) · [Solar times](#fixed-and-solar-times) · [One-offs](#one-off-time-bands) · [Enforcement and recovery](#execution-and-recovery) · [Activate Now](#activate-now) · [Pausing and Away](#pausing-and-away) · [Filters](#categories-filters-and-previews) · [Language](#card-language) · [Troubleshooting](#troubleshooting-and-removal)

## How a schedule fits together

| Part | What you choose | Example |
| --- | --- | --- |
| Entity | What Home Assistant controls and its Start and Stop values | Lounge thermostat: 21°C and 13°C |
| Sub-schedule | A group of days that share the same times | Monday to Friday, named *Weekdays* |
| Time band | A period with a Start and a Stop | 06:30–09:00 and another band at 16:00–21:30 |

Every band in a schedule uses the same set of entities. To give one room
different times, put it in a separate schedule. An entity can belong to more
than one schedule, but only once in each.

### Start or edit a schedule

Choose **＋ Schedule**, enter a **Name** and choose **Add**. The card opens the
category if needed, scrolls to the draft and opens **Add entity**.

| Name the schedule | Choose the first entity |
| :---: | :---: |
| <img src="images/new-schedule-name.png" alt="New schedule named Downstairs lighting" width="224"> | <img src="images/new-schedule-picker.png" alt="Add entity with Select an entity, All areas and All types" width="238"> |

> [!TIP]
> **Cancel** in **New schedule** creates nothing. **Cancel** in **Add entity** keeps the new schedule open and returns you to **＋ Entity**. You can set up the days and time bands first.

To edit a saved schedule, choose the **pencil** beside its name. Tap the name
in the editor to rename it. Only **Save** in the schedule editor stores your
changes. Administrators can edit schedules; other users can view them and
[start permitted manual runs](#activate-now).

## Choosing an entity

Choose **＋ Entity** to add another entity. Open **Select an entity** and search
by name or entity ID. Choose one result, set its Start and Stop values and
choose **Add**. Repeat for any others.

### Narrow the list

Under **Filter by**, choose **Area**, **Entity type** or both. For example,
**Study** and **Lights** show only the lights assigned to the Study.

| Filters on a phone | Matching entities | Alternative search list |
| :---: | :---: | :---: |
| <img src="images/entity-picker-mobile.png" alt="Phone showing Study and Lights selected" width="168"> | <img src="images/entity-picker.png" alt="Desk lamp and Reading lamp with their entity IDs" width="212"> | <img src="images/entity-picker-fallback.png" alt="Searchable list when the Home Assistant picker is unavailable" width="198"> |

- An entity’s own area takes priority over its device’s area in Home Assistant. Entities without an area appear under **All areas**.
- Both filters reset to **All areas** and **All types** each time you open the dialog. Changing a filter keeps your choice and values only while the entity still matches.
- Use **×** to clear the current choice. To remove an entity you have already added, use the bin on its row and confirm. Removing it from an ordinary schedule does not send a Stop. [Manual runs](#activate-now) have a separate rule.
- Filters affect the list only. Moving an entity to another area later does not remove it from a schedule.

> [!TIP]
> No results? Try **All areas** and **All types**, then search by entity ID. Check whether the entity is already in the schedule. You cannot add an unavailable entity.

If Home Assistant’s selector cannot load, the card provides a searchable list
with the same filters and actions.

## Start and Stop actions

The **orange** value is applied at Start and the **blue** value at Stop. Tap either
one in the editor to change it. **Stop** uses the value you choose; it does not
restore whatever the entity was doing beforehand.

### Thermostats

<img src="images/entity-target-setback.png" alt="Lounge: orange target 21°C and blue setback 13°C" width="214">

Each schedule has its own **Target** and **Setback**. The target can be lower
than the setback. The thermostat must accept a single temperature, not just a
range. Visual Scheduler uses `climate.set_temperature` without changing the mode,
preset or on/off state.

### Share a setback

Tick **Share setback across schedules** when adding the thermostat or editing
its blue value. The choice is off by default and applies only to that thermostat.

1. The first schedule to opt in supplies its current setback.
2. Other schedules that opt in adopt that shared value. Editing it affects all participants, but never their Start targets.
3. Untick the box to keep an independent copy of the current shared value.

On upgrade, older shared setbacks become independent copies at the same temperature.
Reopen older drafts. This change sends no commands and neither restarts nor
changes a one-off cycle already chosen.

If a thermostat goes offline, its last known settings remain editable. Before
sending an action the scheduler checks the range, step and unit. A change of
unit may require new values.

### Other writable entities

For a light, **Start state** can be **ON** and **Stop state** **OFF**, or the reverse.
Home Assistant determines which choices are available.

| Entity | Supported actions or values |
| --- | --- |
| Light, switch, input boolean, automation, script, remote, humidifier | On and off |
| Fan, siren | Supported on/off actions |
| Cover, valve, lock | Open or close; lock or unlock |
| Select, input select, water heater | Available options or operating modes |
| Number, input number | Values within the range and step size |
| Text, input text | Text meeting length and format rules |
| Date, time, datetime, input datetime | Date, time or both |
| Media player | Play, pause, stop or off |
| Vacuum, lawn mower | Clean or mow, dock, pause or stop |
| Timer | Active, paused or idle |
| Classic Home Assistant group | On/off if all members support it |
| Alarm control panel | Arm or disarm where no extra code is required |

The list excludes read-only sensors, buttons that only support a press, the
scheduler’s own controls and groups mixing unsupported or climate entities.

## Editing and saving

### Choose the days

Select the days for the first sub-schedule. They turn green. Under **Sub-schedule
name (optional)**, enter a name such as *Weekdays*. Use **＋** beside the list to
add another group, for example *Weekends*. Choose a group from the list before
editing its bands.

<img src="images/sub-schedule-days.png" alt="Weekdays group with Monday to Friday selected" width="430">

You can have one to seven groups, each with up to ten bands. A day can appear
in different schedules but in only one group per schedule. To move it, deselect
it in the original group first. Days are locked while a one-off cycle is in progress.

> [!TIP]
> Select at least one day in every group before saving. A group can have no bands, for example after its last one-off finishes. Keep it for reuse or remove it if you no longer need it.

### Which button should I use?

| Button | Effect |
| --- | --- |
| **Add** in **New schedule** | Opens a new, unsaved schedule. |
| **Add** in **Add entity** | Includes the selected entity and its actions in the draft. |
| **Apply** in an edit dialog | Returns the changes to the schedule editor. |
| **Cancel** in a dialog | Closes that dialog without adding or applying its changes. |
| **Save** in the main editor | Stores the whole schedule, including additions, removals and its display position. |
| **Cancel** in the main editor | Asks you to confirm before discarding the unsaved changes. |

> [!NOTE]
> **Enable**, **Disable** beside a schedule name and **Away** in the header take effect immediately. Cancelling a draft does not undo them. Pausing a group or band in the editor requires **Save**.

If another change is saved while you edit, Home Assistant keeps your draft open
but rejects an out-of-date save. A timed return or automatic one-off removal
can also cause this. Note your changes, cancel, reopen and check the current
schedule before editing again.

## Fixed and solar times

Choose **＋ Add time band**. Set **Start** and **Stop**, choose **Recurring** or
**One-off** under **Recurrence**, then **Apply**. Save the schedule when finished.
The dashed line joins the orange Start marker to the blue Stop marker.

### Timeline gestures

- Double-click an empty gap for a one-hour recurring band where it fits. On a touchscreen, press and hold a blank gap for about 0.6 seconds, or double-tap if your browser supports it. Moving or scrolling cancels the hold.
- Tap a marker once or press **Enter** to edit the band. Drag a fixed marker or use the left and right arrow keys to move it in five-minute steps. Fixed bands may touch but cannot overlap in a group.
- Tap overlapping markers to bring each to the front. Use **Edit times** on the selected marker. Short bands stagger the markers so you can see both times.
- Use **Delete band…** or the **Delete** key to remove a band. A quick double-tap on a fixed marker can also open the removal question. Confirm, then save the schedule.

> [!TIP]
> For 22:00 to 06:00, use **22:00–23:59** on the first day and **00:00–06:00** on the next. The two bands meet at midnight. On a phone, scroll the timeline sideways or enter the times in the dialog.

### Follow the sun

Tick **Solar event** under either time. Choose **Sunrise**, **Sunset**, **Dawn**,
**Dusk**, **Solar noon** or **Solar midnight**. Solar midnight is the sun’s lowest
point, which may differ from clock midnight.

<img src="images/solar-time-band.png" alt="Sunset with an offset of minus 15 minutes and a fixed 23:00 Stop" width="342">

**Offset (minutes)** accepts whole minutes from −300 to +300. For example, **−15**
means 15 minutes earlier. Home Assistant uses its location, elevation and time
zone. No sun entity is needed. The dialog shows the time for the displayed date;
a day preview uses the next occurrence of that weekday.

Solar markers carry a `*`. Edit them in the dialog; a fixed marker at the other
end can still be dragged. Times stay within the day. If Stop would fall before
Start, it moves to Start. **Band time** shows the adjusted time. A recurring band
of zero length runs Stop only; a one-off skips that occurrence. If a solar event
is missing, the band skips that date.

## One-off time bands

Choose **One-off** when you create the band. Look for red marker borders and
a calendar-clock symbol. You can edit the times but cannot change the type.

| One-off settings | Timeline symbol |
| :---: | :---: |
| <img src="images/time-band-creation.png" alt="One-off selected with Recovery disabled and enforcement inherited" width="348"> | <img src="images/one-off-time-band.png" alt="Calendar-clock symbol above the red-bordered markers" width="150"> |

### Which day will it run?

Selecting Monday, Wednesday and Friday gives one band three possible days,
not three runs. For a 14:00–16:00 band saved on Monday, with the schedule and
group enabled and Away off:

| When you save | What happens |
| --- | --- |
| Monday morning | It starts at 14:00 on Monday. |
| Monday at 15:00 | It starts immediately and stops at 16:00. |
| Monday at 16:00 or later | It waits for Wednesday. |

### Once a cycle has been chosen

The day, entities and actions stay fixed. Editing times does not repeat Start.
If the new Stop is overdue, it runs when you save. Deleting the band and saving
cancels any remaining work, even a failed Stop, without changing the entity.

> [!NOTE]
> A one-off has no individual **Disable** switch. If Start was sent or is waiting for delivery, the scheduler still has to handle Stop, even if you pause the group, enter Away or disable recovery. A failed Stop stays pending without repeating Start.

Once Stop succeeds or a newer action takes its place, the band disappears from
all its selected days. The group remains. See [one-off timing and recovery](ONE_OFF_BANDS.md)
for blocked and skipped cycles.

## Execution and recovery

**Schedule enforcement** decides how the scheduler responds to a manual change.
**Recovery** decides what to do about actions missed while Home Assistant was
offline. Closing the dashboard does not stop scheduling.

### Which setting takes priority?

The order is **global → schedule → time band**. The most specific choice wins.
Each option works independently. **Inherit** follows the level above, including
later changes. For example, one schedule can use **Strict** while its recovery
still follows the global setting.

| Global settings | Schedule settings |
| :---: | :---: |
| <img src="images/global-settings.png" alt="Settings showing Flexible and Enabled" width="315"> | <img src="images/schedule-settings.png" alt="Schedule settings showing Strict and Inherit" width="315"> |

- **Global:** close the schedule editor, open the cog beside **Away**, choose the defaults and select **Save**.
- **Schedule:** choose the pencil, then the sliders beside **Manual Activation**. Select **Apply**, then **Save** in the editor.
- **Time band:** open a band, set either option and select **Apply**, then **Save** the schedule.

### Flexible and Strict

**Flexible** is the default. If a light turns on at 18:00 and you turn it off
at 18:30, it stays off until the next relevant action. Saving a recurring band
partway through its hours does not repeat an earlier Start.

**Strict** restores the scheduled value while that band is in control. For a
thermostat it checks the target, not the room temperature. It responds to
reported changes rather than continually sending commands. It ignores unknown,
unavailable and intermediate states. A completed script or timer is not
automatically restarted.

### When Strict takes effect

During an eligible band, creating or enabling it, moving it into the current
time, adding an entity, changing its Start value or switching to **Strict** can
apply the target immediately. Only affected entities are checked. An entity
already at its target receives no extra command, but later changes are corrected.

Changing only the name, position, category or recovery setting does not give
the band control. Restarting or reconnecting does not create a new Start.
An existing Strict band that already had control can correct a different value
when the entity becomes available again.

### Shared entities and overlapping times

The last applicable action wins. If two bands start together, Home Assistant
uses the saved order in which the schedules run. Display arrows do not change
this order. Stops at a shared time come before Starts.

For example, one schedule turns a lamp on at 18:00 and off at 21:00. A second
one turns it on at 20:00. The first schedule’s Stop at 21:00 still turns it off,
even if the second band runs until 22:00. Strict control ends when the band
stops, is paused or another action wins. A new Strict setting does not displace
a manual run or an Away setback.

### What happens after downtime?

| Situation | Recovery Enabled (default) | Recovery Disabled |
| --- | --- | --- |
| Start was missed, band still open | Apply the missed Start once. | Skip Start. A recurring band’s later Stop can still run. |
| A whole band was missed | Apply the latest relevant action, usually Stop. | Skip the missed actions. |
| Start ran and you changed a Flexible entity | Keep your change. | Keep your change. |
| A one-off Start was missed | Start if still in time. If the whole band was missed, send only Stop. | Skip the cycle and remove it at Stop without either action. |

An explicit edit that gives a recurring band Strict control can still take
effect after a missed Start. A skipped one-off cannot be revived this way or
by turning recovery back on.

> [!NOTE]
> A pending action is different from a missed one. If Home Assistant was running but an entity was unavailable, the latest action may already be waiting for delivery. Disabling recovery does not cancel it.

**Replacing a device.** A registry rename follows the same device. If you remove a registered entity and reuse its name, delivery is blocked. An administrator can confirm **Bind replacement** on the card. Check every schedule using the entity first: this updates all of them for future actions. Finish an active one-off, boost or participating Away period first. The original entity still owes any pending Stop. The replacement will not receive that old command. Check the old device independently. An entity with no registry record is identified only by name.

**Delivery and privacy.** A service call can be repeated after an interruption before its acknowledgement is saved. Use idempotent targets and independent safeguards. Repeated competing changes can pause Strict corrections; check other automations before resuming. Removing and re-adding the integration can resume old work. Active sensors no longer include members, targets or full timetables; use `scheduling_manager.get_schedule` for permission-filtered details. Avoid scheduling secrets in text values.

Home Assistant keeps the latest required action for each entity across restarts.
Reconnection, startup or a newer scheduled action can trigger another attempt.
If Home Assistant stops after accepting a command but before recording success,
the command may be retried. Acceptance does not guarantee the physical result.

### Clock changes

All schedules use Home Assistant’s time zone. A time skipped when clocks go
forward moves to the first valid minute. A repeated time uses its first occurrence.
A one-off whose cycle has already been chosen keeps its actual Start and Stop
times unless you edit them. Midnight alone never adds a Stop.

## Activate Now

Use this manual override to start an idle schedule straight away without
changing its bands. It sends each entity its configured Start action. An
unavailable entity may have to wait until it reconnects.

### Set a duration

1. In the editor, choose **Manual Activation**. Under **Default duration**, choose 15 minutes to 6 hours in 15-minute steps, or **Selectable on activation**.
2. Choose **Apply**, then **Save**. The lightning bolt appears beside **Disable**.
3. Click the bolt to start. If prompted, choose the duration and press **Activate**. The green button shows the time remaining.

| Choose a fixed duration | One hour remaining |
| :---: | :---: |
| <img src="images/manual-activation-editor.png" alt="Default duration set to 60m" width="205"> | <img src="images/manual-activation-countdown.png" alt="Green 1h button beside Disable" width="237"> |

From version 2.2.4, regular users can start and stop a manual run if they can
read and control **every entity** in the schedule. Home Assistant checks the whole
schedule, including hidden entities. Only administrators can configure this feature.

If you save a new **Strict** one-off during its active hours, an entity already
controlled by a manual run is left out of both Start and Stop. If no entity can
take part, that cycle ends without sending any actions.

> [!TIP]
> If the bolt is missing, check that **Manual Activation** is not **Off**. You cannot start a manual run while the schedule is already active, disabled or paused by Away.

### How a manual run ends

- Click the countdown to stop early, or let it expire. Both apply the Stop values. The deadline survives a restart.
- A scheduled Start or Stop for that schedule takes over without an extra Stop.
- Disabling the schedule, entering Away for an included schedule or turning off the feature ends the run.
- If you change the entity list or Start or Stop values during a run, saving ends it using the previous Stop values. Changing only the default duration affects future runs.

## Pausing and Away

### Whole schedule

Use **Disable** beside the schedule name outside the editor. Thermostats use
their setbacks. Other entities stay as they are unless a manual run ends.
**Enable** applies the Start settings of an active recurring band; otherwise it
applies thermostat setbacks and leaves other entities alone. Thermostats already
at the right target do not receive another command.

### Sub-schedules and recurring bands

In the editor, select the group or open the band you want to pause.

| What to pause | How to pause it | How to restore it |
| --- | --- | --- |
| All bands in a group | Choose **Disable** beside the group list. Under **Sub-schedule status**, choose **Disabled permanently** or **Disabled until…**. | Choose **Enable** beside the group list. |
| One recurring band on all its days | Set **Band status** to **Disabled**. Under **Disable for**, choose **Permanent** or **Until…**. | Set **Band status** to **Enabled**. |

For a timed pause, enter **Re-enable date and time** in Home Assistant’s time
zone. Choose **Apply** in the dialog, then **Save** in the editor.

<img src="images/disabled-weekdays.png" alt="Disabled days shown in black with a red cross" width="320">

Pausing a group or band does not send Stop. Disabled groups grey out their
bands, including in day previews. Each band keeps its own setting. Enabling a
band never enables its group or schedule, and enabling a group does not undo
a separate band pause.

> [!NOTE]
> A timed pause survives a restart. If it ends during an active recurring band and the schedule, group and Away settings allow it, Start runs once. Otherwise the next scheduled action applies. A one-off does not restart partway through its cycle.

### Away

Choose **Away included** (the default) or **Away excluded** in each schedule and
save. Excluded schedules continue normally. In the header, open **Away**:

- Choose **Now** for an indefinite absence or **Until…** and enter **Return date and time**. Press **Enable Away**.
- Reopen the dialog to **Update Away** or **Turn Away off**. Changing only the return time sends no entity actions.
- Use a future time in Home Assistant’s time zone. A local time that does not exist because the clocks go forward is rejected.

Away applies setbacks to participating thermostats. Other entities keep their
states unless a manual run ends. On return, currently active recurring routines
resume. Earlier settings are not restored and one-off Starts are not replayed.
A one-off already started still needs its Stop.

### Which setback does Away use?

If several participating schedules share a thermostat, Away takes the setback
of the last active one in the order they run. If none is active, it uses the
last participating schedule. Moving a row on screen does not affect this choice.

The chosen value survives time changes and restarts. Editing that setback,
including a shared value it uses, updates the Away target. An independent change
elsewhere does not. If you delete the chosen schedule while others still
participate, Away keeps the value until you return without issuing a new command.

The header and `switch.scheduling_manager_away` control the same setting. Turning
the switch off clears a timed return. Turning it on again while Away is already
active keeps the deadline. If Home Assistant was offline when the deadline passed,
it uses the planned return time when working out which actions it missed.

## Categories, filters and previews

### Arrange the dashboard

Choose **Category** in the editor. Pick a saved category, choose **Create new
category…** or leave the schedule **Unassigned**. Choose **Apply**. Moving a
schedule to a different category places it at the end of that group.

<img src="images/editor-mobile.png" alt="Phone editor with order arrows at the top right and Category below the entity controls" width="272">

> [!TIP]
> Use **↑** and **↓** at the right of the edit box beside the title. They move the schedule within its category, including **Unassigned**. Hidden rows count too. **Save** keeps the order and **Cancel** restores it. This never changes category order or which action wins.

Expand or collapse an individual category, or choose **Hide all** or **Show all**.
The active count reflects scheduled bands, not manual runs or whether a thermostat
reports that it is heating.

### Find a schedule

Open **Filter** to narrow the view by **Categories**, **Areas**, **Floors** or
**Running now**. Selecting two areas includes either one. Adding **Active now**
shows only active schedules in those areas. Leave the other groups on **Select all**.
Choose **Apply** or **Cancel**. A green **Filter** button shows that a filter is in
use. The red **×** clears it. Filtering and collapsing affect your view only.

### Check another day

<img src="images/weekday-preview.png" alt="Today’s group in light green, other scheduled days in grey and the group badge" width="320">

Today’s group is light green. Tap a grey weekday for a dotted view of its bands,
or open the badge beside the days to choose another group. An unassigned day
does nothing. Tap the same day, today’s group or the background, or press
**Escape** to dismiss. The preview also closes after ten seconds. It sends no
actions and does not change the active count.

## Card language

Open the **cog** beside **Away**. Everyone can choose **Auto**, **English**,
**Français**, **Deutsch**, **Español** or **Nederlands** under **Language**. Auto
follows your Home Assistant profile, including regional variants. Unsupported
languages use UK English.

<img src="images/language-options.png" alt="Language list showing Auto and the five language choices" width="350">

Changes take effect immediately for your account in other open cards and tabs
in this browser at the same Home Assistant address. The choice survives a refresh.
Another browser, another address or clearing site data gives you the default.
If the browser blocks storage or your account is not yet available, the choice
is temporary.

> [!TIP]
> Select **Auto** to follow your profile again. Changing language needs no **Save**. **Cancel** discards changes to shared settings, not your language choice. While editing a schedule, the cog offers language only.

The card translates its labels, days, dates and number formats. Names, custom
options and free text stay as entered. Home Assistant controls its own screens
and search prompts. Your browser controls built-in date and time fields. Entity
IDs and error details can appear in their original language. Your schedule’s
time zone and permissions do not change.

## Home Assistant controls

Under **Settings → Devices & services → Visual Scheduler**, each schedule device
groups a read-only **Active** sensor with a **Disabled** switch. Sub-schedule
devices group their own **Disabled** switches and those of recurring bands.
The separate **Visual Scheduler** device contains **Away**.

Find the entity IDs under **Settings → Devices & services → Entities**. For a
**Disabled** switch, on means disabled. The **Away** switch works the usual way:
on enters Away. The **Active** sensor shows scheduled activity and the next
change. See [automation examples](../README.md#automation-controls) for switch
actions and references that survive renaming.

## Troubleshooting and removal

### The card is missing or looks out of date

Follow any restart instructions after installing an update. Refresh the browser
or reopen the app. If **Reload dashboard** appears, save or cancel open edits
before using it. A previous manual installation may have left an obsolete
scheduler card under `/local/`. Remove only that old resource; the integration
loads its own card.

### Save is unavailable or a change was rejected

Read the message in the editor. Check the name, at least one supported entity,
valid Start and Stop values and at least one selected day in every group. Check
that fixed bands do not overlap. If another change has already been saved,
follow [Editing and saving](#editing-and-saving) to reopen the latest version.

### An entity did not change

1. Check the selected day, time zone, band times and whether today’s solar event exists.
2. Check that the schedule, group and band are enabled and that Away allows them to run.
3. Check the entity is available and supports the action. For a thermostat, compare the target temperature, not the current room temperature.
4. Check for a later action from another schedule, a manual change in **Flexible** mode or an action still waiting for delivery. Read the card’s error message and the integration diagnostics.

### Remove Visual Scheduler

Delete the integration entry under **Settings → Devices & services**, remove its
dashboard card and uninstall it in Marketplace or HACS. Scheduling stops and
the integration’s own entities are removed. Controlled entities keep their
current settings. Saved schedules remain if you add the integration again.
See [permanent removal and recovery](../HA_STANDARDS.md#removal-and-recovery).

## Further reading

[Installation and quick start](../README.md) · [One-off bands](ONE_OFF_BANDS.md) · [API reference](../API.md) · [Test results](../TEST_RESULTS.md)
