## Upgrading

Existing schedules, dashboard cards and entity IDs are retained. By default, recurring schedules use **Flexible enforcement** and **Recovery enabled**, preserving the existing approach to manual changes and missed events. Back up your Home Assistant configuration before updating. Install through Marketplace or HACS, follow the restart prompt, and refresh the dashboard.

## What's new

- **Schedule enforcement:** Choose Flexible or Strict behaviour globally, per schedule or per time band. Child settings can inherit their parent.
- **Recovery:** Independently choose whether to recover missed scheduled actions after interruptions. Flexible manual overrides are respected.
- **Language support:** English, French, German, Spanish and Dutch, with automatic detection or manual selection.
- **Improved entity selection:** Native Home Assistant entity picker with area and type filters.
- **Improved schedule creation:** Streamlined workflow, automatic entity selection prompt and refined interface.
- **Reliability and performance:** Improved durable command handling, restart recovery, entity identity validation and reduced demand on Home Assistant.
- **Updated documentation:** Revised README and user guide.

Read the [README](https://github.com/flatsheep/scheduling-manager/blob/v2.3.0/README.md) and [user guide](https://github.com/flatsheep/scheduling-manager/blob/v2.3.0/docs/USER_GUIDE.md) for the new options and [test results](https://github.com/flatsheep/scheduling-manager/blob/v2.3.0/TEST_RESULTS.md) for verification details.
