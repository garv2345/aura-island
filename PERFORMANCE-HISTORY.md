# Motion and idle-resource update — 0.2.0

Reference: user-supplied `robo-demo.mp4`, 19.3 seconds at 720 × 900. Twelve sampled frames established the white capsule/visor character, changing eye shapes, compact island and expressive movement. No reference video or original app artwork is bundled.

## Visual changes

- Original SVG character with ready, happy, focused, wink, love, dizzy, sleepy, curious, thinking and error expressions.
- Cursor-following gaze, occasional blinks, short squash/stretch reactions, rapid-poke dizziness and automatic sleep after inactivity.
- Utilities → Meet Robo provides an expression gallery for the showcase.
- A damped spring integrates width, height and corner radius, preserves velocity when interrupted and stops scheduling frames on settling. Closing is critically damped; opening has a small overshoot.
- Compact idle island narrows to 304 logical pixels; active work can use 400. Expanded width remains 836. Native window bounds shrink after the visible spring settles.
- Reduced-motion preference disables animation. Hidden windows stop character animations.

## Background work removed

CPU sampling now occurs only when the visible Overview requests it. No continuous CPU-sampling interval runs in the main process. The clock updates at minute boundaries unless a focus session needs seconds. Clipboard polling exists only while the user enables history. Focus completion uses one timeout. Interaction heartbeats run only while relevant. The collapsed page's DOM is released after eight seconds and rebuilt on opening. Recent message text is bounded to 32 entries; user drafts are retained when releasing the page. Character artwork has no sprite sheets, video loops, blur filters or permanent compositor layers. Its spring has no idle animation loop.

## Local before/after measurement

Electron 45.3.1, Windows x64, same machine. `scripts/profile.cjs` uses isolated temporary user data, opens the overview for 1.8 seconds, collapses, then samples after 20 seconds. The baseline is the unmodified 0.1 source snapshot; the after run includes the new SVG character. No AI account is used. These are single-run comparisons, not statistical benchmarks.

| Sum across Aura processes | Before | After |
|---|---:|---:|
| Expanded working set | 364.5 MiB | 365.5 MiB |
| Collapsed working set after 20 s | 389.7 MiB | 365.6 MiB |
| Collapsed private committed bytes | 317.6 MiB | 194.4 MiB |
| Renderer interval CPU metric | 0.592% | 0.085% |
| GPU interval CPU metric | 0.881% | 0.156% |

The collapsed aggregate working-set reduction was about 24 MiB (6%). Private committed bytes fell about 123 MiB (39%); committed bytes are not physical RAM. Summing process working sets can double-count shared pages and is not the application's unique physical footprint. CPU values use Electron's process metrics and its sampling interval. Results vary with OS, graphics drivers, display scaling and interaction.

The updated profile reports zero active springs, zero active character animations, no system polling, no interaction heartbeat and a released page at the idle sample. The character still occasionally blinks until its inactivity timer reaches sleep. Electron's Chromium/browser/GPU process floor remains substantial. Achieving dramatically lower total RAM would call for a separate native Windows shell, with feature and packaging work beyond this optimization.

## Reproduce

```powershell
node_modules\.bin\electron.cmd scripts\profile.cjs src\main.cjs test-output\profile-after.json
```

`test-output/profile-before.json` and `profile-after.json` record raw per-process observations from this run. They are local test artifacts, excluded from Git and the installer.

## 0.3.1 compact hub check

The current island uses a 760 by 240 logical-pixel hub. Full settings are created on demand in a separate window. An isolated 20-second collapsed run confirmed: spring active=0, pageReleased=true, systemPolling=false, interactionHeartbeat=false. Electron-reported summed private bytes were about 166 MiB collapsed versus 228 MiB expanded. Summed working sets were about 438 MiB collapsed; shared Chromium pages can be counted repeatedly, so this is not Task Manager private RAM and is not a low-memory guarantee. The baseline numbers above describe older builds, not a controlled comparison with this run. Native media/guard helpers, Codex while answering and an open settings window add memory.
