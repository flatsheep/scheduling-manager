# Visual Scheduler

<p align="right"><a href="https://www.buymeacoffee.com/flatsheep"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="32" width="116"></a></p>

**A visual way to manage your Home Assistant schedules.**

See your heating, hot water and lighting routines together on a 24-hour timeline.
Choose when each schedule starts and stops, and what each entity should do.
For example, warm the kitchen before breakfast and turn on the outside lights
15 minutes before sunset.

<img src="docs/images/overview.png" alt="Two heating schedules and outside lights aligned on the same timeline" width="640">

- **One schedule, several entities.** Set different temperatures or actions for each.
- **Named day groups.** Give weekdays and weekends different routines. Check another day without changing anything.
- **Recurring or one-off time bands.** Use fixed times or solar events. A one-off removes itself after its cycle finishes.
- **Activate Now.** Start an idle schedule immediately and see the time remaining beside its name.
- **Visual editing.** Drag markers or enter precise times on a phone, tablet or computer.
- **Pauses and Away.** Pause a schedule, a day group or a recurring band. Choose which schedules to pause when you go away.
- **Categories and filters.** Find schedules by area, floor or activity, and use Home Assistant automations to control them.

[Install](#install) · [Quick start](#quick-start) · [Language](#language) · [Enforcement and recovery](#schedule-enforcement-and-recovery) · [Solar times](#fixed-and-solar-time-bands) · [One-offs](#one-off-time-bands) · [Activate Now](#activate-now) · [Pausing](#pause-schedules-or-bands) · [Away](#away-mode) · [Filters and day previews](#categories-filters-and-day-previews) · [Automations](#automation-controls) · [User guide](docs/USER_GUIDE.md)

## Install

Visual Scheduler includes the integration and its dashboard card. You do not
need to add a separate card resource or edit any configuration files.

### Home Assistant 2026.11 or newer: Marketplace

1. Open **Settings → Marketplace** and search for **Visual Scheduler**.
2. Select **Install** and follow the setup instructions. A new installation takes you straight to setup.
3. [Add the dashboard card](#add-the-dashboard-card).

Marketplace is built into Home Assistant. If you used HACS before upgrading,
Home Assistant carries over your installations, custom repositories and updates.
See the [Marketplace guide](https://www.home-assistant.io/integrations/marketplace/).

### Earlier supported versions: HACS

1. Open **HACS**, search for **Visual Scheduler** and download it.
2. Restart Home Assistant.
3. Open **Settings → Devices & services → Add integration** and add **Visual Scheduler**.

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=flatsheep&repository=scheduling-manager&category=integration)

### Add the dashboard card

1. Create a dashboard view. Choose **Panel (single card)** to give the timelines and entity settings more room. Other layouts also work.
2. Choose **Add card → By card**, search for **Visual Scheduler** and select it. Save and leave dashboard editing.

If the card is missing, refresh the browser or reopen the Home Assistant app.

> [!TIP]
> The dashboard view’s title becomes the card heading. Name the view *Visual Scheduler*, for example, or leave the title blank for no heading.

### Updates

Use **Settings → Updates**, Marketplace or HACS. Follow any restart instructions,
then refresh the dashboard. Your saved schedules and cards stay in place.
If **Reload dashboard** appears, save or cancel any open edits before selecting it.

<details>
<summary>Can’t find Visual Scheduler in the catalogue?</summary>

In Marketplace, choose **Add from link** and enter
`https://github.com/flatsheep/scheduling-manager`. Connect to GitHub if prompted.
In HACS, use **HACS → ⋮ → Custom repositories**, enter the same address and
choose **Integration**. New entries can take up to eight hours to appear in HACS.
Keep any existing installation; there is no need to add it again.

</details>

<details>
<summary>Manual installation and YAML dashboards</summary>

Download the integration ZIP from [Releases](https://github.com/flatsheep/scheduling-manager/releases/latest).
Copy `custom_components/scheduling_manager/` into your Home Assistant configuration’s
`custom_components/` folder. Create the folder if necessary. Restart Home Assistant,
then add the integration and card. To update, replace the integration folder,
restart and refresh the dashboard. For a YAML dashboard, use:

```yaml
type: custom:scheduling-manager-card
```

</details>

## Quick start

### 1. Add a new schedule and give it a name

Click **＋ Schedule** in the header, enter a name and choose **Add**. The dashboard
opens the category if necessary, scrolls to your new schedule and automatically
opens **Add entity**.

| 1. Start a schedule | 2. Name it and choose Add | 3. Choose an entity |
| :---: | :---: | :---: |
| <img src="docs/images/add-schedule-button.png" alt="＋ Schedule in the header" width="126"> | <img src="docs/images/new-schedule-name.png" alt="New schedule named Downstairs lighting" width="210"> | <img src="docs/images/new-schedule-picker.png" alt="Add entity opens with All areas and All types" width="224"> |

Open **Select an entity** and choose from the list or search by name or entity ID.
To narrow the list first, use **Area**, **Entity type** or both. Each time the
dialog opens, the filters start at **All areas** and **All types**.

Prefer to set up the schedule’s days and time bands first? Choose **Cancel** in
**Add entity**. Your draft stays open. Choose **＋ Entity** to return to the list.

<img src="docs/images/new-schedule.png" alt="The empty Downstairs lighting draft with day buttons, timeline and ＋ Entity" width="520">

To edit an existing schedule, choose the **pencil** beside its name. Once the
editor opens, click the name to rename it.

### 2. Add entities and choose their actions

Set the **Start** and **Stop** values for the selected entity, then choose **Add**.
To add more entities, click **＋ Entity** again. Each can have different actions
at the same times.

| Light | Thermostat |
| :---: | :---: |
| <img src="docs/images/entity-picker-selected.png" alt="Desk lamp with Start state ON and Stop state OFF" width="206"> | <img src="docs/images/entity-target-setback.png" alt="Lounge with a 21°C target and 13°C setback" width="206"><br>**Lounge** changes to 21°C at Start and 13°C at Stop.<br><br>Temperatures are independent by default. Tick **Share setback across schedules** for the same thermostat in each schedule that should share its Stop value. [How sharing works](docs/USER_GUIDE.md#thermostats). |

Here, **Desk lamp** switches on at Start and off at Stop. In the editor, tap
the **orange** Start value or **blue** Stop value to change it. The bin beside
an entity removes it from the draft.

### 3. Group days into named sub-schedules

A **sub-schedule** is a group of days that share the same time bands. Select the
days you want; they turn green. Give the group a name such as *Weekdays*,
*Weekends* or any name you feel is suitable. Names are optional.

<img src="docs/images/sub-schedule-days.png" alt="Monday to Friday selected in the Weekdays group" width="430">

For example, to use different times at weekends:

1. Select Monday to Friday and name the group *Weekdays*.
2. Choose **＋** beside the sub-schedule list to add a second group.
3. Select Saturday and Sunday and name it *Weekends*.
4. Switch between the two groups to add their time bands.

You can have up to seven groups. A day can belong to only one group in a schedule.
Deselect it in its current group before moving it to another.

> [!TIP]
> Select at least one day in **each** sub-schedule before saving. A group with days but no time bands is valid and does nothing until you add a band.

### 4. Add time bands

A **time band** is a period during which the scheduled actions apply. Each group
can have up to ten bands. Start and Stop can each use a fixed time or a
[solar event](#fixed-and-solar-time-bands).

- Choose **＋ Add time band**, set **Start** and **Stop**, then choose **Apply**. Under **Recurrence**, keep **Recurring** or choose [**One-off**](#one-off-time-bands). You can only choose the type when creating the band.
- For a one-hour recurring band, double-click a blank gap where it fits. On a touchscreen, press and hold a blank gap, or double-tap if your browser supports it.
- Click or tap a marker once to edit the band. Drag a fixed marker to the time you want in five-minute steps. Orange marks Start and blue marks Stop. Edit solar markers (\*) in the dialog.

For an overnight routine, use two bands: one ending at **23:59** and another
starting at **00:00** the next day. A Stop of **23:59** means midnight.

### 5. Choose a category and Away participation

Choose **Category** to group schedules, for example by *Heating* or *Lighting*.
Leave **Away included** selected to pause this schedule when you go away, or
switch to **Away excluded** to keep it running. **Manual Activation** lets you
set up [Activate Now](#activate-now).

<img src="docs/images/edit-actions.png" alt="Editor controls including Category, Away included, Manual Activation, Cancel and Save" width="340">

### 6. Save your schedule

Choose **Save** in the main editor to keep the schedule and its actions. You need
a name, at least one supported entity with valid values and a day in every group.
Choose **Cancel** and confirm to discard your unsaved changes.

> [!TIP]
> Use **↑** and **↓** at the right of the edit box, level with the schedule title, to move it within its category, including **Unassigned**. **Save** keeps the order; **Cancel** restores it. Moving a row changes only its position, never the category order or which action takes priority.

> [!NOTE]
> Home Assistant runs saved schedules even when the dashboard is closed. Saving a **Flexible** recurring band after its Start time leaves the entity as it is. A new **Strict** band can take effect as soon as you save it. [One-offs](#one-off-time-bands) have separate timing rules.

## Language

Open the **cog** beside **Away** and choose **Language**. **Auto** follows your
Home Assistant profile and uses UK English if your language is unsupported.
You can also choose **English**, **Français**, **Deutsch**, **Español** or **Nederlands**.

<img src="docs/images/language-options.png" alt="Language menu with Auto and the five supported languages" width="350">

The change is immediate and personal to your account in this browser or app.
**Cancel** does not undo it. Home Assistant’s own menus and search prompts
follow your profile. Your schedules and time zone stay the same.

## Schedule enforcement and recovery

**Schedule enforcement** decides what happens when you change an entity manually
during a band. **Recovery** decides whether Home Assistant catches up on scheduled
actions it missed while offline. A manual change after a successful Start is not
a missed action.

### Where to set them

The order is **global → schedule → time band**. The most specific choice wins.
Choose **Inherit** to follow the level above, including later changes. The two
settings are independent: a schedule can enforce **Strict** and inherit **Recovery**.

| Level | How to change it as an administrator |
| --- | --- |
| Global | Close the schedule editor. Open the cog beside **Away**, choose the defaults and select **Save**. |
| Schedule | Choose the **pencil**, then the **sliders** beside **Manual Activation**. Choose **Apply**, then **Save** in the editor. |
| Time band | Open the band, choose its settings, select **Apply**, then **Save** the schedule. |

| Global defaults | One schedule’s choices |
| :---: | :---: |
| <img src="docs/images/global-settings.png" alt="Global Settings: Flexible and Recovery Enabled" width="318"> | <img src="docs/images/schedule-settings.png" alt="Schedule settings: Strict with Recovery set to Inherit" width="318"> |

### How the options work

- **Flexible** (default) leaves your manual changes in place until the next relevant action.
- **Strict** restores the scheduled value if you change it while the band is in control. Creating or enabling an active band, switching to Strict or changing its Start value can apply it immediately. If the value already matches, no extra command is needed.
- **Recovery → Enabled** (default) applies the latest relevant missed action for each entity. It does not run through every missed change.
- **Recovery → Disabled** skips missed actions. It does not cancel an action already waiting for delivery or the required Stop of a one-off that started.

For example, a lamp is scheduled from **18:00 to 21:00**. If it came on at 18:00
and you turned it off at 18:30, restarting at 19:00 leaves it off in **Flexible**
mode. If Home Assistant was offline at 18:00, **Enabled** recovery turns it on
when Home Assistant returns at 19:00.

Switch that active band to **Strict** and save: the light comes on even if
recovery is disabled. If two schedules control the same entity, a later action
can take over. See [execution and recovery](docs/USER_GUIDE.md#execution-and-recovery).

## Fixed and solar time bands

To switch outside lights on **15 minutes before sunset** and off at **23:00**:

1. Open **Time band** and tick **Solar event** under **Start**.
2. Choose **Sunset** and enter **−15** in **Offset (minutes)**.
3. Leave **Stop** fixed at **23:00**. Choose **Apply**, then **Save** the schedule.

<img src="docs/images/solar-time-band.png" alt="Sunset minus 15 minutes gives 20:45 on the example date, with Stop at 23:00" width="350">

Either time can use **Sunrise**, **Sunset**, **Dawn**, **Dusk**, **Solar noon** or
**Solar midnight**. Enter a negative offset for earlier or a positive one for
later, from −300 to +300 minutes. Solar midnight is the sun’s lowest point.

The calculated time changes with the date, location and time zone set in Home
Assistant. No sun entity is needed. If an event does not occur that day, the
band is skipped. [How times are kept within the day](docs/USER_GUIDE.md#fixed-and-solar-times).

## One-off time bands

For a temporary routine, choose **＋ Add time band**, then **Recurrence → One-off**.
Choose **Apply**, then **Save** the schedule. Red marker borders and a calendar-clock
symbol identify the band. To change between recurring and one-off, create a new band.

| Creating a one-off | On the timeline |
| :---: | :---: |
| <img src="docs/images/time-band-creation.png" alt="A one-off from 14:00 to 16:00 with inherited enforcement and recovery disabled" width="358"> | <img src="docs/images/one-off-time-band.png" alt="Example of the red borders and calendar-clock symbol" width="150"> |

Even with several days selected, a one-off runs **once in total**, on the next
eligible day. Here is what happens if today is selected, the schedule
and group are enabled, and Away is not pausing them:

| Save a 14:00–16:00 one-off | Result |
| --- | --- |
| Before 14:00 | It starts at 14:00 and stops at 16:00. |
| At 15:00 | It starts straight away and stops at 16:00. |
| At or after 16:00 | It waits for the next selected day, next week if only today’s weekday is selected. |

Changing the times during a run keeps the same cycle without repeating Start.
If the new Stop is already due, it runs on **Save**. Deleting the band and saving
cancels its remaining actions without sending a Stop.

One-offs have no separate **Disable** control. Pausing a group or entering Away
does not cancel a Stop that is already required. A failed Stop stays pending.
Once the cycle finishes, the band disappears from all its days and the group
remains available. [One-off timing and recovery](docs/ONE_OFF_BANDS.md).

## Activate Now

**Activate Now** is a manual override for times when you want to start an idle
schedule straight away. It sends the configured Start action to every entity
in the schedule without changing the time bands. An unavailable entity may
have to wait until it reconnects.

### Set up the lightning button

1. In the schedule editor, choose **Manual Activation**. It starts at **Off**.
2. Under **Default duration**, choose 15 minutes to 6 hours in 15-minute steps, or **Selectable on activation** to decide each time.
3. Choose **Apply**, then **Save**. The lightning bolt appears beside **Disable**.

| Set a duration | Check the countdown | Phone editor |
| :---: | :---: | :---: |
| <img src="docs/images/manual-activation-editor.png" alt="Default duration set to 60m" width="190"> | <img src="docs/images/manual-activation-countdown.png" alt="Green button with 1h remaining" width="210"> | <img src="docs/images/editor-mobile.png" alt="Phone editor showing Manual Activation (360m)" width="214"> |

### Start or stop a run

Click the lightning bolt. If asked, choose a duration and select **Activate**.
The button turns green and shows the time remaining. Click it again to run
the Stop actions early. Otherwise they run when the countdown ends.

- A schedule that is already active, disabled or paused by Away cannot start a manual run.
- The next scheduled Start or Stop for that schedule takes over. The countdown survives a Home Assistant restart.
- Disabling the schedule, entering Away for an included schedule, turning off **Manual Activation** or saving changes to its entities or their Start or Stop values ends the run. Changing the default duration affects future runs only.

From version 2.2.4, regular users can start and stop a manual run if they can
read and control **every entity** in the schedule. Only administrators can
configure schedules or use **Enable** and **Disable** on the card.

## Pause schedules or bands

### Pause a whole schedule

Choose **Disable** beside the schedule name. This takes effect immediately for
everyone. Thermostats use their setbacks. Other entities stay as they are unless
a manual run ends and its Stop actions apply.

**Enable** restores the Start values of an active recurring band. Outside a band,
thermostats use their setbacks and other entities stay unchanged. Groups and
bands you disabled separately stay disabled.

### Pause a sub-schedule or recurring band

Open the schedule editor and choose what to pause:

| To pause | Choose |
| --- | --- |
| A day group | **Disable** beside the group list, then **Disabled permanently** or **Disabled until…** under **Sub-schedule status**. |
| One recurring band | Open the band and set **Band status** to **Disabled**. Under **Disable for**, choose **Permanent** or **Until…**. |

For a timed pause, enter **Re-enable date and time**. Choose **Apply**, then **Save**.

| Until you enable it | Until a date and time |
| :---: | :---: |
| <img src="docs/images/sub-schedule-disabled.png" alt="Disabled permanently selected" width="215"> | <img src="docs/images/sub-schedule-disabled-until.png" alt="Disabled until with a return date and time field" width="215"> |

Pausing a group or band leaves entities as they are. Disabled days turn black
with a red ×. The group’s bands turn grey but keep their individual settings.

<img src="docs/images/disabled-weekdays.png" alt="Disabled days marked with red crosses" width="310">

Use **Enable** for a group or **Band status → Enabled** for a band, then save.
Timed pauses survive a restart. Resuming during an eligible recurring band
applies Start once; otherwise the schedule waits for its next action.

## Away mode

Use **Away** for a holiday or a temporary absence. Schedules marked **Away included**
participate by default. Those marked **Away excluded** continue as usual.

1. Choose **Away** in the header.
2. Choose **Now** to stay away until you turn it off, or **Until…** and enter **Return date and time** in Home Assistant’s time zone.
3. Choose **Enable Away**. Reopen the dialog to **Update Away** or **Turn Away off**.

Away applies participating thermostats’ setbacks. Other entities keep their
states unless Away ends a manual run. On return, active recurring bands resume
without replaying one-off Starts. A one-off that started still needs its Stop.

If a thermostat has several setbacks, Away uses the active schedule’s setback.
If several participating schedules are active, the last in the order they run
wins. If none is active, the last participant wins. That choice survives a restart.
Editing the chosen setback updates
the Away value; rearranging the display does not.

> [!NOTE]
> The header button and the **Away** switch control the same setting. It takes effect immediately. Cancelling a schedule edit does not undo it.

## Categories, filters and day previews

In the editor, choose **Category**, pick a name, select **Create new category…**
or leave the schedule **Unassigned**. Choose **Apply**, then **Save**.

<img src="docs/images/schedule-category.png" alt="Heating selected in Schedule category" width="218">

Open or close each category separately, or use **Hide all** and **Show all**.
The active count shows which schedules are in a time band, not which thermostats
are heating.

Use **Filter** to combine categories, areas, floors and **Running now**. For
example, choose *Heating*, *Downstairs* and **Active now**. Selecting two areas
shows either area. Leave other groups on **Select all**. Choose **Apply** to
filter the view or the red **×** beside the green **Filter** button to clear it.

<img src="docs/images/weekday-preview.png" alt="Today’s group in light green, other scheduled days in grey" width="305">

Tap a grey day to see its bands as a dotted outline. The numbered badge beside
the days also lets you choose a group. Tap the same day, today’s group or the
background, or press **Escape** to return. The preview closes after ten seconds.
It never changes the schedule or runs an action.

## Automation controls

Find the scheduler’s entities under **Settings → Devices & services → Entities**.
Each schedule device groups its read-only **Active** sensor with a **Disabled**
switch. Sub-schedules and recurring bands have their own **Disabled** switches.
A separate **Visual Scheduler** device contains the **Away** switch.

<img src="docs/images/schedule-device-groups.png" alt="Bedroom and Guest Bedroom schedule devices with their Everyday sub-schedules" width="450">

Home Assistant 2026.9 and later can group sub-schedules under their schedule
devices. Earlier versions list them separately. Existing entity IDs and your
custom names are retained.

### Use a switch

For a **Disabled** switch, **on** means disabled. To pause a schedule from an
automation, replace this example with the actual entity ID:

```yaml
action: switch.turn_on
target:
  entity_id: switch.schedule_manager_schedule1_disabled
```

Use `switch.turn_off` to enable it again. The separate
`switch.scheduling_manager_away` works the usual way: on enters Away and off returns.

### Use an action

To find the available controls, ask Home Assistant for their paths:

```yaml
action: scheduling_manager.get_disabled
data: {}
response_variable: schedule_controls
```

Use a returned path in place of this example:

```yaml
action: scheduling_manager.set_disabled
data:
  path: schedule_manager.schedule1.weekdays.disabled
  disabled: true
```

`disabled: false` clears a timed pause too. The schedule, group and Away settings
still apply. Use `immutable_path` if the reference must survive a rename. One-offs
have no individual switch or path. For schedule details and the next scheduled
change, see the **Active** sensor and the [API reference](API.md#programmatic-disabled-controls-added-in-1110).

## Good to know

- If schedules share an entity, the last action wins. A later Stop can override another band’s Start.
- A thermostat must accept a single target temperature. Visual Scheduler changes the target only, leaving modes and presets alone.
- **No Schedule** and groups without bands send no actions. Midnight alone does not trigger a Stop.
- Times follow Home Assistant’s time zone. [The user guide](docs/USER_GUIDE.md#execution-and-recovery) covers clock changes, manual adjustments and failed actions.

### Supported entities

| What you can set | Examples |
| --- | --- |
| On or off | Lights, switches, input booleans, supported fans and humidifiers |
| Open, close, lock or arm | Covers, valves, locks and supported alarm settings |
| Options and modes | Selects, input selects and water heaters |
| Numbers, text, dates and times | Number, text and date/time helpers |
| Playback and activity | Supported media players, vacuums, lawn mowers and timers |

The choices depend on the actions Home Assistant offers for each entity.
Read-only sensors and the scheduler’s own controls are excluded.
[Full list of supported actions](docs/USER_GUIDE.md#other-writable-entities).

## Troubleshooting and recovery

**Card missing or out of date?** Follow the update’s restart instructions, then
refresh the browser or reopen the app. Check for obsolete scheduler card resources
under `/local/` if you previously installed the card manually.

**Can’t save?** Check the message in the editor, including the name, entity values
and days in every group. If someone else saved a change or a one-off expired,
your draft stays open. Note your edits, cancel and reopen the latest schedule.

**An entity didn’t change?** Check the schedule, group, band and Away settings.
Check availability and the integration diagnostics. An action waiting for an
unavailable entity can be retried when it returns. Home Assistant accepting an
action does not guarantee the physical result.

**Removing Visual Scheduler?** Delete the integration entry under **Settings →
Devices & services**, remove the dashboard card and uninstall via Marketplace or
HACS. Scheduling stops without changing the controlled entities. Saved schedules
are retained if you add the integration again. See [removal and recovery](HA_STANDARDS.md#removal-and-recovery).

## Guides and project information

[User guide](docs/USER_GUIDE.md) · [One-off bands](docs/ONE_OFF_BANDS.md) · [API reference](API.md) · [Home Assistant standards](HA_STANDARDS.md) · [Development](docs/DEVELOPMENT.md) · [Test results](TEST_RESULTS.md) · [Releases](https://github.com/flatsheep/scheduling-manager/releases)

Visual Scheduler was developed using AI-assisted software engineering with **OpenCode**.
The maintainer defined the design, functionality and intended behaviour, and directed
its testing and refinement.

Requires **Home Assistant 2026.7 or newer**. See [verified Home Assistant versions](TEST_RESULTS.md).

Licensed under **GNU GPL v3.0**. See [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md).
