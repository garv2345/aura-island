# Aura Native — WPF prototype 0.1.0

A separate Windows x64 prototype of Aura's core island, built with C#, XAML, WPF and .NET 10 LTS. No Electron, WebView, Node.js or PowerShell process runs with the published application. Windows media is accessed directly through WinRT events. PowerShell is used only by the optional build script.

## Launch

Double-click **Start-Aura-Native.cmd**, or run **publish/Aura.Native.exe**. The launcher opens the home view; launching the EXE directly starts collapsed. Ctrl+Alt+N opens the prototype, Escape collapses it, and the tray menu can open or quit it. If the shortcut is already in use, use the tray icon. Click the robot/header to expand; there is no hover expansion to move permission controls unexpectedly.

The prototype starts 104 logical pixels below the work-area edge so it can be compared with the existing Electron island. Controls → Attach to the screen edge moves it to the top. It uses per-monitor DPI awareness and bounds its expanded size to the primary work area. Explicit selection of another monitor is not implemented in this prototype.

The published EXE includes the .NET runtime. It does not need Node, npm, PowerShell or an installed .NET runtime to run. It is unsigned. Share the EXE from `publish`, rather than the source or profile directory.

## Working prototype features

- Transparent, borderless, topmost native window, click-through transparent padding, tray icon and a separate global shortcut.
- Original vector robot, blinking, agent-state expressions and interruptible spring expansion. The native backing surface is resized once per transition instead of on every animation frame.
- Live Windows media metadata and direct play/pause/previous/next session commands, using media-session change events rather than a persistent polling helper. Supported music apps must expose a Windows media session.
- Rising ambient gradient, scrolling lyrics, estimated word highlights and robot movement following estimated lyric words. It is not audio beat detection. LRCLIB receives the song title, artist and duration when looking up lyrics. Missing metadata, unavailable lyrics and service backoff are handled.
- A clearly labelled original demo with a simulated playback timeline and no audio. The same button returns to live music.
- Authenticated local agent events and one-time permission decisions with expiry and disconnection cleanup. No commands are executed by the receiver.
- Manual clipboard text preview, read only when clicked, without history polling.
- Collapsed/hidden lyric controls are released; idle and hidden render timers stop. Static graphics use native WPF brushes and retained transforms. Windows reduced-motion preference and a local effects toggle are respected.

## Separate agent connection

This prototype does **not** change Codex or Claude hooks or write the installed Aura registry. Its own transient connection file is:

`%APPDATA%\Aura-Island-Native\agent-connection.json`

Controls → Copy event example supplies an authenticated PowerShell sample. Keep its token private. POST JSON to `/event` with status `idle`, `working`, `waiting`, `done`, `error` or `closed`. Reuse `sessionId` or `id` to update a session. `/status` requires the same Bearer token and returns only a version and count.

To test the real permission protocol, POST a `waiting` event to `/approval` using the same authentication; the request waits up to 120 seconds for a decision and returns `{"decision":"allow"}` or `{"decision":"deny"}`. Timeout/disconnection supplies no approval. The source agent must retain its own normal approval prompt if the receiver is unavailable. The receiver does not execute the requested action or grant general OS privileges.

## Scope

This is a working comparison prototype, not the full Electron feature set. AI chat/account sign-in, automatic agent-hook installation, wardrobe, saved notes, focus guard, Bluetooth battery warnings, startup/update integration and the full settings sidebar remain in Aura 0.4.9. There is no migration of existing settings or credentials. The prototype never captures or records the screen.

## Build and verify

Install the .NET 10 SDK, or use the project-local SDK already provisioned under `../.tools/dotnet`. From this folder:

```powershell
powershell -File Build.ps1 -Audit
```

The audit opens the app in an isolated test mode without a tray icon, global shortcut, credential registry or lyrics network requests. It checks real WPF layout/motion, original lyric fixtures, navigation cleanup, pause/seek, authenticated events, allow/deny/expiry/disconnect behavior, and real WinRT initialization. No screenshots are taken. Only one native instance can run at a time; quit the live prototype before running an audit.

The report is `../test-output/native-audit.json`. It measures private committed bytes and working set for the **whole native process**, including a live WinRT media manager. Electron's corresponding profile omits its separate Windows helpers, so compare totals carefully. A prototype's memory result is not a guarantee for a future full feature port.
