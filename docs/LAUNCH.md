# Aura Island launch kit

These are drafts to copy and share yourself. Adjust each post to the community's rules; ask for feedback and avoid repeated promotional posts.

## Windows community post

**Title: I built Aura Island: music controls and a focus timer in a movable Windows island**

I've been building Aura Island, a Windows 10/11 desktop companion inspired by Dynamic Island. It shows your current music, opens playback controls on hover, and can keep a focus timer beside the song. The expanded player adds synced lyrics when available, ambient colour, and an animated robot.

You can move it between nine docking positions or place it below browser tabs. It also includes clipboard history, notes, and optional AI-agent activity.

Here's a short demo: https://github.com/garv2345/aura-island#readme

Download: https://github.com/garv2345/aura-island-releases/releases/latest

I'd love feedback on the hover interaction and placement on different screens. The current Windows installer is unsigned. If you find it useful, a star on the source repo is appreciated.

## Developer community post

**Title: Aura Island — a Windows desktop companion built with Electron and native media integration**

Aura Island brings music controls, focus timers, and optional Codex/Claude Code activity into a movable desktop island. The interface uses JavaScript, HTML, CSS, and SVG, with a C# helper and PowerShell/WinRT bridge for Windows integration.

The project includes spring transitions, separate music and timer pills, placement controls, and opt-in clipboard history. Memory Saver releases the Windows monitoring helper while collapsed; Electron still has a resident memory baseline.

Source and demo: https://github.com/garv2345/aura-island

Feedback, reproducible bug reports, and small contributions are welcome. I'd especially like to hear about media-player compatibility and behaviour across display scales.

## Short caption

I built Aura Island for Windows: hover for music controls, keep a focus timer beside your song, and customise a little robot companion. Here's the demo and download: https://github.com/garv2345/aura-island

## Assets

- [20-second animated demo](media/aura-demo.gif)
- [1280 × 640 preview image](media/aura-preview.png)
- [Demo opening frame](media/demo-poster.png)

For GitHub link previews, open **Repository Settings → General → Social preview → Edit → Upload an image** and upload `aura-preview.png`. Adding an image to the README does not configure this field automatically.

## A practical first week

1. Upload the social preview and share the demo in one relevant community that allows project posts.
2. Invite 5–10 Windows users to try the installer and report their Windows version, display scale, and media player when reporting issues.
3. Respond to feedback and publish a focused fix release when needed.
4. Check **GitHub Insights → Traffic** for visitors and referral sources. GitHub's traffic view covers the past 14 days. Compare downloads and useful feedback alongside stars.

## Regenerate the demo

From the source checkout on Windows, after `npm ci`:

```powershell
.\node_modules\.bin\electron.cmd scripts\capture-promo.cjs
python scripts\compose-promo.py
```

The composition step requires Pillow (`python -m pip install Pillow`). The capture script uses an isolated temporary Aura profile, dummy music and activity, and original sample lyrics. It captures Aura's own render surface, not the desktop, and does not connect a real account. Intermediate frames go to ignored `test-output/promo/`; publishable files go to `docs/media/`.

The preview uses actual Aura interface captures composed on a presentation background. It is illustrative, not a recording of a user's desktop.
