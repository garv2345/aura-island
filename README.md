# Aura Island

A compact Windows desktop companion for music, AI activity, focus, and everyday tools.

Aura keeps useful information close at hand in a movable island with an expressive robot, spring animations, and quick controls.

**[Download Aura for Windows](https://github.com/garv2345/aura-island-releases/releases/latest)** · [Changelog](CHANGELOG.md) · [Release guide](GITHUB.md)

![Aura Island: music controls, focus timers, lyrics, and flexible placement](docs/media/aura-demo.gif)

*A 20-second app-only demo using illustrative music and activity data.*

## What you can do

| Feature | How it works |
| --- | --- |
| Music at a glance | See the current song and artist. Hover for previous, play/pause, and next controls; open the full player for lyrics. |
| Two activities together | Keep music and a running focus timer visible as separate pills. Hover either one for its controls. |
| AI activity and chat | Follow connected Codex and Claude Code sessions, review permission requests, and chat using Aura's bundled Codex integration or configured API provider. |
| Everyday tools | Open clipboard history, an autosaved note, a file shelf, a focus timer, a local agenda, and weather. |
| Your own companion | Choose the character, eye and body colours, expressions, outfits, sounds, and voice options. |
| Flexible placement | Choose among nine docks, adjust X/Y offsets, select a display, or use the Below browser tabs preset. |
| In-app updates | Check for a release, download it, and choose when to restart and install. |

## Install

1. Open the [latest release](https://github.com/garv2345/aura-island-releases/releases/latest).
2. Download and run **Aura-Island-Setup-VERSION.exe**.
3. Launch **Aura Island** from the Start menu or desktop shortcut.

The installer targets **Windows 10/11 x64**. Node.js and npm are needed only for development. Current builds are unsigned, so Windows may display an unknown-publisher notice.

## Get started

- **Open Aura:** hover over the island, click its character when click-through is off, or press **Ctrl+Alt+Space**.
- **Try the music preview:** play a song in a Windows media-compatible app, then hover over the song summary. Choose **Open player** for the full music view.
- **Show two activities:** start a timer from **Home → Focus** while music plays, then collapse Aura.
- **Keep browser tabs accessible:** enable **General → Behaviour → Collapsed click-through**. Hold over Aura for about **0.6 seconds** to open it; quick clicks pass through.
- **Move the island:** open **Settings → Island → Position**. The **Below browser tabs** preset provides space beneath the browser toolbar.
- **Connect an agent:** open **Connections**, enable the desired adapter, and review its hooks in the source agent. Pending permission buttons remain available without hover expansion.
- **Start chatting:** open **AI & Chat** to configure sign-in or an API provider, then open **Chat**. See [CODEX.md](CODEX.md) for details.

### Useful shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+Alt+Space | Open Aura |
| Ctrl+Alt+H | Hide or show Aura |
| Ctrl+Alt+Shift+4 | Open Focus |
| Ctrl+Alt+Shift+5 | Open Clipboard |
| Esc | Collapse the island |

Change shortcuts in **General → Keyboard shortcuts**. The system tray also provides quick access to settings, notes, clipboard, updates, and Quit.

## Updates

Open **Settings → General → Updates**:

**Check for updates → Download update → Restart and install**

Startup checks are optional. Downloads and installation wait for your choice, and downloaded installers are verified before installation. Versions older than **0.4.18** need a one-time installation of an updater-enabled release. Portable copies link to the Windows installer for this update flow.

Send friends the [public downloads page](https://github.com/garv2345/aura-island-releases/releases/latest). Each person uses their own local settings and account sign-in.

## Development

Use Windows x64 with **Node.js 22 or newer** and npm. Run these commands from the project folder:

```powershell
npm ci
npm start
```

The start and build commands compile the native media helper automatically. **Start-Aura.cmd** launches the installed app, or the development copy when Aura is not installed.

### Check and build

```powershell
npm run check
npm test
npm run dist -- --publish never
```

Build output goes to **release/** and includes the Windows installer, portable executable, and update metadata. See [GITHUB.md](GITHUB.md) for versioning and the command that publishes verified update assets to the public downloads repository.

### Tech stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron and Node.js |
| Interface | JavaScript, HTML, CSS, and SVG |
| Windows integration | C# media-key helper and PowerShell/WinRT bridge |
| Updates and packaging | electron-updater, electron-builder, and NSIS |
| AI integration | Bundled Codex app-server and optional API providers |

An experimental **C# / WPF / .NET 10** comparison prototype is available in [native-wpf](native-wpf/README.md).

## Privacy and resource use

**General → Background RAM → Memory Saver** releases the Windows monitoring helper while Aura is collapsed or hidden. Open Aura to refresh music and system information. Automatic battery alerts, Focus guard, game detection and account-usage polling pause while collapsed; agent alerts and focus timers remain available. Choose **Live** for continuous automatic updates. Electron retains a resident baseline in both modes.

- Notes, agenda, and settings are stored locally under **%APPDATA%\Aura-Island**. Clipboard history is opt-in and held in memory.
- Account credentials are managed locally; API keys use Electron safeStorage. Aura maintains a separate Codex home.
- Submitted chat context goes to the selected AI service. When enabled, lyrics requests send track metadata to LRCLIB; weather uses Open-Meteo. Update checks contact the public GitHub release feed.
- Window context is attached through an explicit capture or drag action. Review attachments before submitting them to chat.
- Spring animations stop when settled. Light performance mode and reduced-motion support limit visual effects; detailed measurements are in [PERFORMANCE.md](PERFORMANCE.md).

Media support depends on the active Windows player. Synced lyrics are available only for supported tracks, and word highlighting is estimated from line timestamps. Agent attention states take priority over music and robot dancing.

## Feedback and contributions

Found a problem or have an idea? [Open an issue](https://github.com/garv2345/aura-island/issues) with what you expected, what happened, and your Aura and Windows versions. See [Contributing](CONTRIBUTING.md) for development guidance.

If Aura is useful to you, a GitHub star helps other people discover the project.

## More information

- [Release history](CHANGELOG.md)
- [Agent setup and Codex integration](CODEX.md)
- [Settings and customization](CUSTOMIZATION.md)
- [Feature availability](FEATURES.md)
- [Performance and memory](PERFORMANCE.md)
- [Publishing releases](GITHUB.md)

## License

[MIT](LICENSE).
