# Aura Island

An original Windows desktop island for AI work and everyday utilities. Inspired by the Dynamic Island interaction pattern and the TwoCode feature concept; no TwoCode code, artwork, mascot, credentials or binaries are included.

Version 0.3 defaults to a black, screen-edge notch with glowing white eyes and a matching sidebar workspace. General → Character switches between white eyes and the capsule robot. **Robo** previews ten expressions; idle behavior, chat and agent events choose expressions automatically. Temporary reactions return to the current work state. Spring transitions preserve velocity across reversals and stop when settled.

**Codex chat is bundled.** Open **AI & Chat → Sign in to Codex**, finish the browser sign-in, then open **Chat**. Aura uses its own Codex home at `%APPDATA%\Aura-Island\codex`; it does not copy credentials from TwoCode or sign you out of the Codex desktop app. ChatGPT/Codex account access and plan limits apply. You can alternatively save an API key in the same screen. See `CODEX.md` for protocol and validation details.

## Source and versions

Source repository: [garv2345/aura-island](https://github.com/garv2345/aura-island). See [GITHUB.md](GITHUB.md) for saving changes, creating version tags and building draft Windows releases.

## Native WPF prototype

A separate C# / WPF / .NET 10 comparison prototype is in [native-wpf](native-wpf/README.md). Double-click **Start-Aura-Native.cmd** to open it. It implements the notch, vector robot, native media and lyrics, plus authenticated events and one-time permission controls. It does not replace the full Electron app or change its hooks/settings. See [native measurements](native-wpf/MEASUREMENTS.md).

## Current update

Version 0.4.18 adds **General → Updates**: Check for updates, Download update, then Restart and install. Startup checks are optional and never download or install automatically. Friends on older versions must install 0.4.18 once; later updates arrive through this screen. Public downloads: https://github.com/garv2345/aura-island-releases/releases/latest.

Version 0.4.17 displays a separate focus countdown beside the collapsed music summary while a timer is running. Hover the song for playback controls or the timer bubble for a small timer panel. Quick clicks continue to pass through when collapsed click-through is enabled.

Version 0.4.16 adds a small music hover preview. Hold over the collapsed song summary to control playback; choose **Open player** for lyrics and the full interface, or **Home** for the dashboard. Moving away closes the preview.

Version 0.4.15 makes hover opening and closing a continuous spring morph, with a coordinated content reveal and stable text layout. It respects reduced motion and keeps existing hover delay, placement and click-through preferences.

Version 0.4.14 adds **Island → Position**: nine docks, horizontal/vertical offsets, 10-pixel arrow nudges, a **Below browser tabs** preset and **Reset position**. Screen selection is directly below. Position is saved automatically; the island stays on-screen and expands relative to its dock. Offsets use Windows logical pixels.

Version 0.4.13 displays the current song and artist in the collapsed island, ahead of completed agent tasks. Active work, chat and permission requests remain higher priority. Pausing shows Paused; ending the media session clears the song. **Island → Now playing** controls this display independently of robot dance and lyrics.

Version 0.4.12 lets **Collapsed click-through** and **Open on hover** work together. Hold over Aura for 0.6 seconds to open it; quick clicks pass through while it is collapsed. Expanded controls and pending permission buttons are clickable. Moving away closes non-editing pages after 0.45 seconds. Both switches are in General → Behaviour.

Version 0.4.11 adds **General → Behaviour → Collapsed click-through**. Enable it to keep Chrome’s middle tabs clickable through the closed notch. Ctrl+Alt+Space or the tray opens Aura; Escape collapses it. Pending Allow/Deny buttons still accept clicks; hover opening is also supported from 0.4.12. Ctrl+Alt+H remains the quick hide/show shortcut.

Version 0.4.10 fixes eye-colour selection. Picking a Wardrobe eye colour selects **My colour**, which stays visible during agent activity. Choose **Agent status** in Wardrobe (or enable Traffic-light eyes in Robo) to use the work/done/error palette. Eye glow follows the displayed colour.

Version 0.4.9 improves resource lifecycles and reduces redundant media DOM/IPC work while retaining the same visuals. See [PERFORMANCE.md](PERFORMANCE.md) for the stack, measurements and limits.

Version 0.4.8 adds a grouped Aura-branded settings sidebar, live hook event diagnostics, and an outer-face state fix so an old chat result cannot override new Codex work. General now exposes the reference sound/voice settings, real five-hour usage warnings for the account signed into Aura, and native laptop/accessory battery alerts. See [FEATURES.md](FEATURES.md) for availability and limits.

## Run

Version 0.4.1 keeps pending permission buttons in place: hovering does not expand the notch, and background updates preserve the compact Allow/Deny buttons. After answering, move off the notch before hovering to open it again. Click the robot to review the full request when needed.

The expanded toolbar has labelled **Clipboard**, **Note**, and **Files** shortcuts. The tray also opens Clipboard and Quick note directly. The default clipboard shortcut is **Ctrl+Alt+Shift+5** (change it in General → Keyboard shortcuts). Clipboard history stays off until you enable it.

Version 0.4.7 adds a single-row feature toolbar, direct Music/Chat navigation, and section shortcuts in Robo settings.

Version 0.4.6 uses a preloaded native media-key helper instead of launching and compiling PowerShell for each click. Commands retain click order and are never automatically replayed after a timeout. Playback status is sampled about every 250 ms; title/artist metadata refreshes about once a second. Windows and the music player determine the actual playback response. Build the native helper with `npm run build:media`; start, pack and dist scripts run this automatically.

Version 0.4.5 removes the Phone Link panel and its notification reader. While music plays, a soft ambient glow rises from the bottom of the notch; the two music-bar clusters have been removed. Its light pulses with estimated lyric timing when synced lyrics are available. The home robot has a larger whole-character dance and floating music notes. The Spotify tile uses a clean circular mark and an explicit Playing/Paused label. Open its music tile for lyrics. The music view has a robot stage, playback progress, large scrolling lyrics, estimated word highlights and a moving ambient background tinted by the current album’s colour. Lyrics follow the Windows media timeline, including pause and seeks. The robot sways while music plays and adds movement on timed lyric words and line changes. This is lyric timing, not audio beat detection. Agent attention states take priority over dancing.

Lyrics and dancing are enabled once when upgrading to 0.4.3. Use the music view’s **Ambient** and **Robot dance** controls to turn effects off; Island settings also controls lyrics and word highlights. Reduced-motion and Light performance mode suppress dancing and ambient movement. Pausing stops dance movement and the background drift. LRCLIB supplies lyrics when available; tracks with only plain lyrics display them without claiming sync. Missing lyrics and track changes clear the previous track’s text. Word timing is estimated from line timestamps and may differ from the singer. LRCLIB receives the current title, artist and duration to find lyrics when lyrics are enabled.

Double-click `Start-Aura.cmd` to launch the installed Aura copy, or the development copy when Aura is not installed. The local 0.4.14 installer and portable executable are in `release-0.4.18`; GitHub release builds use `release`.

Windows 10/11, Node.js 22 or newer, npm and internet for the initial dependency download:

```powershell
npm ci
npm start
```

Hover over the island or click its character to expand it. Press **Ctrl+Alt+Space** to bring it back. Escape collapses it. The tray menu opens or quits Aura. Quit the existing development instance before launching a built copy.

## Build for another laptop

```powershell
npm run check
npm test
npm run dist
```

Build on Windows x64. `release` contains a guided NSIS installer and a portable executable. Copy the installer to the professor's Windows x64 laptop and run it. Node and npm are not required on the destination laptop. The build is unsigned; Windows may show an unknown-publisher warning. Use your own signing certificate for a signed public release. No administrator rights are intended for the per-user installation.

Settings → Start with Windows is available in packaged builds. User data is isolated in `%APPDATA%\Aura-Island`. Keys use Electron safeStorage; do not copy your profile to another person. Enter the professor's own API key there if live AI is required.

## Working features

- Transparent always-on-top shell, spring expansion, hover/click opening, click-through empty space, themes, scale and display selection. Simple views fold away after leaving; text-entry and project views stay open until dismissed.
- Overview with live CPU/RAM; tray and global shortcut.
- AI activity timeline, explicitly labelled simulated presentation sequence, and authenticated loopback event receiver.
- AI chat via the bundled Codex app-server with browser sign-in, streamed text, explicit screenshot attachment and selected-file draft context. A configurable OpenAI-compatible Chat Completions API remains optional.
- Project selection, bounded read-only source preview and filename filtering. Symlinks and common generated directories are skipped; `.env` files are excluded. Review any content before sharing it with AI.
- Clipboard history, off by default, eight text entries held in memory. Disable to clear.
- Autosaved local note, temporary file shelf, native file open/reveal and drop handling.
- Focus timer with desktop notification; local agenda entries.
- Windows media transport and master-volume key commands; the active player determines which media session responds.
- Live Open-Meteo weather; local system metrics.
- Windows voice typing instructions (Win+H) in the chat field.

## Presentation script (3–5 minutes)

1. Start Aura. Hover to expand and show the animated island, themes and overview.
2. Open AI activity → Demo. Explain that this is a simulated sequence, not a real AI job.
3. Save a note, enable clipboard history and copy a sentence. Add a file to the shelf and reveal it in Explorer.
4. Start focus; play music in Spotify or a browser and try media controls.
5. Select this project in Project, read a source file and choose Ask about file. If an API key is configured, press Send to get a live explanation.
6. Show agent setup and explain the preload bridge, main process and authenticated local receiver.

For an offline classroom demo, skip live weather and AI. The shell, utilities and simulated agent activity work without an account.

## Agent event contract

In AI activity → Connect agent, copy the PowerShell example. Each launch generates a new port and private bearer token. POST JSON to the shown loopback `/event` endpoint. Fields: `id`, `agent`, `status` (`working`, `waiting`, `done`, `error`), `title`, optional `detail` and `file`. Reusing an id updates the session. Messages are capped at 64 KB; no remote listening or browser-origin requests are accepted. Tokens are not persisted.

This is a generic event interface. Connections provides opt-in Claude Code/Codex status adapters with backups. Review hook trust in the source agent; answer approvals in its original terminal.

## Parity roadmap

See [CUSTOMIZATION.md](CUSTOMIZATION.md) for current controls and remaining limits. The island is a shallow status hub; the gear opens full settings in a separate window.

## Validation

`npm run check` checks JavaScript syntax. `npm test` checks event validation, token matching, project containment, spring dynamics and mocked Codex protocol lifecycle. `node_modules\.bin\electron.cmd . --smoke-test` runs isolated Electron UI/integration checks, verifies the real bundled Codex signed-out startup and saves screenshots to `test-output`.

## Privacy

Notes and agenda are stored locally. Clipboard history, chat and activity are in memory. Weather queries go to Open-Meteo. Submitted chat context goes to Codex/OpenAI or the selected API endpoint. Never paste secrets into chat. API keys are encrypted locally by Windows; Codex manages its own login credentials in Aura's separate Codex home. Chat threads are ephemeral, shell and app tools are disabled, permission requests are rejected and the read-only policy blocks changes. This app does not execute model-generated actions or edit your project files.

## 0.4.0 reference update

See [SITE-PARITY.md](SITE-PARITY.md) for the current public-site feature matrix. The slim island uses an AI card and music/focus/clock/settings tiles. Click the bot to wiggle; four rapid pokes make it dizzy. Drag it onto a window to attach cropped context for an explicit chat submission. Connections can install or update lifecycle hooks and synchronous Allow/Deny requests; review their trust in the source agent. Claude chat supports its own encrypted API key through AI & Chat.
