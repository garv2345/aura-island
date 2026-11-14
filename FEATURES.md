# Reference settings checked in 0.4.8

| Reference feature | Aura implementation |
| --- | --- |
| App sound volume | General and Notifications; controls Aura sounds separately from Windows master volume. |
| Traffic-light sounds | Completion, waiting and error tones; opt-in switch. |
| Warn at usage limit | 70%, 80%, 90% or Never. Uses the actual five-hour rate-limit window for the ChatGPT account signed into Aura's AI & Chat. Requires account data; unavailable windows are not shown as zero usage. Refresh manually or poll every five minutes while enabled. |
| Sound packs | Classic, 8-bit, Soft and Bells, with a Listen control. |
| Laptop battery warning | Native Windows battery data; warns at 15% when not charging. |
| Bluetooth battery warning | Connected classic/BLE device enumeration, only where Windows supplies System.Devices.BatteryLife. Warns at 10%. Unsupported devices do not get invented percentages. |
| Robot reads answers | Windows voice, When I use Mic / Always / Never. Mic uses Windows voice typing. |
| Start with Windows | Available in the installed app. |
| Restart, quit, reset | Implemented in General. Reset preserves notes, agenda, progress and sign-in. |
| Anonymous statistics | Aura sends no usage telemetry; shown as off. |

These are Aura implementations, not shared TwoCode code or assets. Sounds and alert controls are available in General as well as Notifications.

## Agent face reactions

The outer face now follows live agent state instead of a stale result from an older Aura chat. Pending approvals and waiting agents take precedence, followed by active work and then the latest state. Closed sessions and labelled demos do not hide real work.

Connections reports the number of actual agent events received during this Aura launch and the latest event time. An installed adapter alone does not prove a connection. Codex must review and trust its exact hook definitions in **Settings → Hooks** (or `/hooks` in the CLI); Aura does not alter hook trust or bypass approvals.

No screen recording is used for agent activity. It arrives through the authenticated local hook receiver. This update's verification uses state, DOM geometry, protocol fixtures and OS battery capability checks, without taking screenshots.
