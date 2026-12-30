# Changelog

## 2.3.0

- **Schedule enforcement:** Choose Flexible or Strict behaviour globally, per schedule or per time band. Child settings can inherit their parent.
- **Recovery:** Independently choose whether to recover missed scheduled actions after interruptions. Flexible manual overrides are respected.
- **Language support:** English, French, German, Spanish and Dutch, with automatic detection or manual selection.
- **Improved entity selection:** Native Home Assistant entity picker with area and type filters.
- **Improved schedule creation:** Streamlined workflow, automatic entity selection prompt and refined interface.
- **Reliability and performance:** Improved durable command handling, restart recovery, entity identity validation and reduced demand on Home Assistant.
- **Updated documentation:** Revised README and user guide.

See the [v2.3.0 release notes](RELEASE_2.3.0.md) for update instructions.

## 2.1.0

- **Visual Scheduler** (formerly Scheduling Manager) is the new display name in
  Home Assistant, HACS and the dashboard card picker.
- Climate schedules can use independent setbacks or opt into a shared setback
  for the same thermostat. Existing temperatures are retained.
- Schedules can be reordered within a category without changing execution order.
- The `scheduling_manager.get_schedule` action provides read-only schedule access.

See the [v2.1.0 release notes](RELEASE_2.1.0.md) for update instructions.
