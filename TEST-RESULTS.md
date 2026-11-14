# Aura 0.4.0 validation

Windows x64, 13 November 2026. Final packaged application: **34 feature checks passed, 0 failed; 24 unit tests passed.** The independent packaged UI smoke test passed, including 23 views, interrupted spring reversal, preferences, event authentication and real bundled Codex signed-out startup.

## Verified behavior

| Check | Result | Evidence |
| --- | --- | --- |
| All island and full-settings views render | pass | isolated integration |
| Toolbar click routing, separate settings, collapsed controls | pass | isolated integration |
| Spotify source, metadata and play/pause icons follow media updates | pass | Real renderer update path with synthetic Windows media events; no playback claim |
| Preference options persist, validate and reach the UI | pass | isolated integration |
| Search filters settings rows | pass | isolated integration |
| Expressions, palettes, wardrobe and activity colour | pass | isolated integration |
| Repeated bot clicks visibly wiggle, become dizzy and keep island open | pass | isolated integration |
| Synchronous permission hook returns only an explicit user decision | pass | Real hook process, authenticated HTTP, renderer click and returned decision; no real action executed |
| Concurrent approval requests are independent and token-protected | pass | isolated integration |
| Session start/end and subagent events do not award completed tasks | pass | isolated integration |
| Dragging the bot onto a fixture window attaches its cropped screenshot | pass | Real pointer gesture, Windows target lookup and cropped capture of a separate local fixture process |
| Note autosave, bounded content and disk persistence | pass | isolated integration |
| Agenda add, invalid input, delete and persistence | pass | isolated integration |
| Focus start, clamp, renderer countdown and stop | pass | isolated integration |
| Clipboard capture, deduplication, eight-item cap and disabling clears | pass | isolated integration |
| File shelf choose/add/remove and open/reveal dispatch | pass | Real IPC/filesystem; chooser and external launch fixtures |
| Project selection, filtering, read, traversal and size bound | pass | Real IPC/filesystem; directory chooser fixture |
| Custom websites/programs, limit, launch dispatch and removal | pass | Real persistence/validation; external launch and chooser fixtures |
| Focus guard wait, go-back, cooldown and custom launch interception | pass | Real wait/interception/counters; external launch fixture |
| System metrics are bounded | pass | Live local system |
| Status receiver lifecycle, invalid token, duplicate done count and demos | pass | isolated integration |
| Agent adapter install, backups, real status command and removal | pass | Real hook command/receiver; disposable agent configuration |
| API key encryption, request/response, image context and provider errors | pass | Real encryption/IPC/HTTP; local provider fixture, no paid inference |
| Bundled Codex isolated account, models, sign-in URL, cancellation and logout | pass | Real bundled runtime; browser launch intercepted, signed-in inference excluded |
| Claude provider saves a separate encrypted key and sends Messages API context | pass | Real encryption and HTTP transport; isolated Claude API fixture, no paid inference |
| Desktop capture returns PNG without saving screen content | pass | Live desktop capture; image discarded |
| Windows media/system helper reports real state and exits | pass | Live Windows APIs; playback keys are not sent to other applications |
| Native speech engine can synthesize silently | pass | Live SAPI engine, zero volume; perceived output excluded |
| Sound pack produces and releases its AudioContext | pass | Real WebAudio lifecycle; perceived output excluded |
| Live weather service returns temperature or explicit service error | pass | Live external Open-Meteo request |
| Lyrics empty-state and real service integration | pass | Real service wrapper; no active-song lookup claimed |
| Safe graphics selection, performance presets and shortcut persistence | pass | Real preference/shortcut registration; reboot and physical keypress excluded |
| Reset confirmation preserves note and agenda | pass | isolated integration |
| Closed settings releases window and collapsed island stops polling | pass | isolated integration |

## Fixes and new capabilities

- Reference hub proportions, home/add/volume/settings controls and clock/date tile. Settings remain separate.
- Every bot click wiggles; rapid pokes become dizzy without collapsing the panel, and temporary expressions restore the activity state.
- Real synchronous permission hook process returns explicit Allow/Deny choices through an authenticated loopback channel; requests are single-use, bounded and expire to the normal source-agent prompt.
- Agent-specific session, subagent, interruption and error hooks. Session closure does not count as task completion.
- Actual bot pointer drag into a separate local fixture process identified its window, cropped its screenshot and attached it locally. Windows scaling and target-window lifetime were checked during this test.
- Native Claude Messages API support uses a separate encrypted key. Its transport, image payload and workspace header were verified with a local fixture.
- Clipboard history now awaits the current Electron clipboard API, deduplicates, caps history at eight items and clears both windows when disabled. Existing clipboard data was restored after the audit when still owned by the test.

## Acceptance limits

Live signed-in Codex/Claude replies require the user’s account and were not claimed. Provider fixtures do not prove paid inference. Actual Spotify playback, physical multiple-monitor dragging, system startup at login, perceived sound, Windows toast presentation, installer wizard behavior and installation on a second laptop remain manual acceptance checks. Native Windows media/system access, weather, silent speech synthesis, screenshot capture and shortcut registration were exercised locally. File/program launch and chooser calls used fixtures. Idle-only testing disabled hover so a pointer could not reopen the test island.

The agent hook installation tests used disposable configs and preserved unrelated handlers. No real Codex/Claude/TwoCode hook configuration was modified during development. Existing users should use Connections → Update hooks and review/trust the new definitions in their source agent.

Public-site feature comparison: SITE-PARITY.md. Raw report: test-output/feature-audit.json.
