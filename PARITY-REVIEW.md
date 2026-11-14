> Historical 0.3.x review. The implemented 0.4.0 changes are documented in [SITE-PARITY.md](SITE-PARITY.md).

# Aura feature audit and remaining work

Reviewed 13 November 2026 against Aura 0.3.2/0.3.3, the supplied 19.3-second video and the hook screenshot. This is a comparison of observable behavior and Aura source, not a claim about TwoCode's internal implementation.

## Confirmed from the references

| Reference | What is visible | Aura's current behavior | Remaining work |
| --- | --- | --- | --- |
| Hook screenshot | Enabled TwoCode entries under SessionStart and SessionEnd | Installer registers UserPromptSubmit, PreToolUse, PostToolUse, PermissionRequest and Stop only | Add agent-specific session lifecycle handling; start should register an idle session, end should retire it |
| Video, 6.75 s | Compact permission prompt for git push with Allow and Deny | PermissionRequest becomes an orange waiting event; responses are completed in the source agent | Authenticated request/response bridge, request IDs, expiry, exactly-once replies and truthful handling when approval is unsupported |
| Video, 14.8 s | Project label, Claude Code, a 2/2 indicator, completion summary | Hub shows the latest activity and a history list | Session selector, project/workspace label, stable concurrent-session ordering; the precise meaning of 2/2 cannot be proven from the video alone |
| Video, 11.58 s | Concise Claude · Done strip with green robot/glow | Aura shows the agent and full task title, with eye state colours | Short status labels, brief completion emphasis, configurable state perimeter and expiry back to idle |
| Video, 1.65 s | Spotify, focus, clock/date and settings tiles | Spotify/music, focus, chat and settings tiles | Optional clock/date tile and configurable hub order; retain chat as a user choice |
| Video, 1.65 s and 14.8 s | Home, add, speaker, settings and collapse controls | Home, chat, tools, settings and collapse controls | Quick-add menu and direct compact volume control |
| Video, character section | Coordinated happy, focused, wink, love, dizzy and sleep reactions | SVG moods, blinks, gaze, sleep and short reactions exist | Fine-tune state-change timing, motion continuity and choreography rather than claiming exact animation parity |

## Important gaps found in the implementation

1. **Lifecycle completeness.** SessionStart is not parsed; SessionEnd is parsed as done but is not installed. Session cleanup must not award a completed-task badge. Interrupt is parsed but not installed. SubagentStart/SubagentStop and compaction states are absent. Hook capabilities differ by agent and should not be installed from one undifferentiated event list.
2. **Failure and cancellation fidelity.** PostToolUse currently always becomes working. Tool failures, user cancellation, an offline source and a disconnected session need distinct handling. Ordinary task completion should follow Stop, not session closure.
3. **Return to the originating agent.** Store an explicit source identity and offer an action that focuses its window or opens its supported deep link. A title-only event is insufficient to identify the correct terminal/editor reliably. This is a suggested workflow improvement; the video does not establish its exact behavior.
4. **Collapsed music state.** Metadata is requested while the music page is open, unless another enabled feature also needs media. The default hub can retain old metadata after visiting music. For continuously current collapsed information, use Windows media events and release unused subscriptions. Album artwork, a timeline and a chosen-player selector are not implemented.
5. **Real volume overlay and radio events.** Volume toast currently follows Aura's own key commands; it is not an actual system-volume value and does not follow changes made elsewhere. Radio widgets show state and open Windows settings; they are not direct radio toggles.
6. **Robo Buddy.** Dragging the mascot onto another application's content is absent. Screen attachment is explicit whole-screen capture; region capture, OCR selection and drag-to-ask need a separate workflow.
7. **Quota and optional integrations.** Account quota warnings, passive browser answer detection and Google account/calendar connections are absent. Languages are partial; word-level lyrics use estimated timing; glass is tinted transparency rather than native desktop blur.
8. **Demonstration reliability.** Still validate live signed-in Codex, actual Spotify playback controls, real full-screen hiding, physical shortcut presses, Windows login startup and installation on the professor's laptop. These cannot be claimed from synthetic tests.
9. **Background cost.** A persistent PowerShell helper is heavier than an event-driven native bridge. Multiple hook processes also have a cost. Profile the real settings combination used during the demonstration, with Codex and Spotify active, before promising a RAM target.

## Hook interpretation

Official OpenAI documentation distinguishes turn hooks from session hooks. SessionEnd is not emitted immediately on merely switching chats, and always executes synchronously. It is therefore unsuitable as the sole completion signal. Background hooks cannot deliver an interactive approval decision. Aura's status-only asynchronous hooks should remain informational; in-island Allow/Deny requires a separate synchronous request/response design that the source agent actually supports.

Source: [OpenAI Docs — Hooks](https://learn.chatgpt.com/docs/hooks).

## Recommended order

1. Correct session/turn/subagent lifecycle and stale-session recovery.
2. Add a truthful session selector and return-to-agent action.
3. Implement the real approval bridge with timeouts and source-agent support.
4. Add compact completion states, live media/volume updates and hub layout controls.
5. Polish character transitions and profile native bridge memory.
6. Validate the installer and live AI/media workflow on the professor's laptop.

The hook screenshot proves those two registered entries, not all of TwoCode's hooks or any permission it might possess. Icons likewise do not establish OAuth integration.
