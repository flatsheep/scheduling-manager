**Visual Scheduler** (formerly Scheduling Manager) is the new name in Home
Assistant, HACS and the dashboard card picker. It is an update to the same
integration and GitHub repository.

### What's new

- **Independent or shared heating setbacks.** Each schedule can have its own
  setback temperature, or you can share one across schedules for the same
  thermostat. Existing setback temperatures are retained as independent values.
- **Reorder schedules within a category.** The new move-up and move-down controls
  in the schedule editor change the display order without changing which action
  takes precedence when schedules run at the same time.
- **Read schedules from automations.** The `scheduling_manager.get_schedule`
  action returns the schedule without modifying it.

### Update an existing installation

Install the update through **Settings → Updates** or **Marketplace** on Home
Assistant 2026.11 or newer, or through **HACS** on older supported versions.
Restart Home Assistant after updating, then refresh the dashboard. Saved
schedules, entity IDs and existing cards carry forward without reconfiguration.
If a dashboard heading still shows the old name, edit the view title in the
dashboard editor. Existing integration entry titles also keep their saved names.
