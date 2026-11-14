# Validation record — 0.3.1

Windows x64, 13 November 2026.

- All application JavaScript syntax checks passed.
- 17 unit tests passed: event authentication/validation, project containment, spring reversal/stability, Codex lifecycle, adapter command/configuration safety, lyrics caching/timing, preference validation and task-based outfits.
- Source Electron smoke test passed: 22 navigation targets; settings route into a separate window; notes/focus/events; invalid-token rejection; preference persistence; simulations do not award real progress; spring reversal and idle shutdown.
- Compact hub assertions passed: four tiles, no sidebar and workspace below 200 logical pixels.
- Real bundled Codex initialized with an isolated signed-out profile and returned a model catalog.
- Read-only Windows media/system helper successfully returned system state.
- Opening reference reviewed at 150 ms intervals, plus samples across the full supplied video. Compact hub screenshot inspected for clipping and readable hierarchy.

Not yet verified: live signed-in inference, installation on a second physical laptop, all media players, physical multiple monitors, startup login, foreground focus-guard behavior across third-party apps and native speech output. These are acceptance checks, not claims of success.

Smoke tests isolate user data and do not import existing credentials, clipboard or notes.

Packaged 0.3.1 smoke test: exit code 0. Windows installer and portable executable built successfully; SHA-256 hashes saved in release/SHA256SUMS-0.3.1.txt.

Version 0.3.2: JavaScript and PowerShell syntax checks passed. Source and packaged desktop smoke tests passed (23 views), including three vector player-control icons and accessible playback labels. Hub, utilities, music controls and settings navigation screenshots visually inspected. Installer and portable executable built; checksums saved in release/SHA256SUMS-0.3.2.txt. Live Spotify playback/source identification remains a manual acceptance check.

Version 0.3.3: comprehensive packaged integration audit passed 28 checks, separate packaged smoke test passed, 17 unit tests passed. Clipboard async-read/copy and cross-window clearing bugs fixed and verified. See TEST-RESULTS.md for live-versus-fixture evidence and remaining manual checks; PARITY-REVIEW.md for reference-video omissions.

0.4.0: 34 packaged feature checks, 24 unit tests and independent packaged smoke test passed. Actual poke gestures, cropped-window drag, synchronous permission hook replies, source-session cleanup and Claude transport fixtures passed. See TEST-RESULTS.md and SITE-PARITY.md for evidence and limitations.
