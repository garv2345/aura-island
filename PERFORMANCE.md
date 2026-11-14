# Stack and resource use

## Technology stack

| Area | Technology |
| --- | --- |
| Desktop runtime | Electron 45.3.1: Chromium renderer and Node.js main process |
| Interface | Plain JavaScript, HTML and CSS, inline SVG icons/robot, CSS and Web Animations, custom spring transitions |
| Main process | JavaScript/CommonJS, Electron IPC with a sandboxed renderer and narrow preload API |
| Windows integration | Persistent Windows PowerShell 5.1/.NET helper; WinRT media sessions, device battery/radio APIs and Win32 window/power APIs |
| Fast media commands | Compiled C#/.NET Framework x64 helper using a private stdin/stdout protocol |
| AI | Bundled official Codex 0.167.2 app-server with its own account home; optional OpenAI-compatible and Anthropic HTTP clients |
| Lyrics and weather | LRCLIB and Open-Meteo HTTP services |
| Storage | Local JSON settings, Electron safeStorage for API keys; bounded in-memory clipboard history |
| Agent integration | Authenticated loopback HTTP receiver and agent lifecycle/permission hooks |
| Packaging | electron-builder 26.18.0, NSIS installer and portable Windows executable |
| Verification/versioning | Node built-in test runner, isolated Electron integration audits, Git and GitHub Actions |

There is no React, Vue or large UI framework. Node.js/npm are development/build dependencies; friends run the packaged application without installing them.

## Changes in 0.4.9

- Drop lyric row references and disconnect ResizeObservers when leaving the lyrics page, collapsing/releasing it or hiding the window. Recreate the view when needed while preserving lyric text and playback position.
- Reuse the existing media icons. Timeline samples skip unrelated navigation and agent-face processing; native IPC sends only the sections present in an update.
- Build the settings sidebar only in the settings window, where it is displayed.
- Avoid starting the bundled Codex runtime for automatic quota checks when Aura has no local credential file. Manual refresh and sign-in remain available. The runtime still exits after its existing idle timeout.
- Reuse/dispose Windows process objects rather than leaving native handles for finalizers.
- Correct a visibility handler that referenced out-of-scope lyric variables.

Ambient light, timed lyric highlights, robot dance, spring animations and native media command responsiveness remain enabled. Automatic performance mode remains the default. Light mode is optional and suppresses effects, so it is not forced as a memory optimization.

## Measurements and limits

Measured locally on 15 November 2026 in separate isolated profiles using the same `scripts/profile.cjs` sequence: open the island, collapse it, wait 20 seconds. No screenshots, recordings or account credentials were used.

| Electron private memory (MiB) | 0.4.8 baseline | 0.4.9 |
| --- | ---: | ---: |
| Expanded | 212.7 | 208.5 |
| Collapsed after 20 seconds | 171.6 | 172.4 |

The idle difference is within normal run-to-run variation: this is **not evidence of a substantial idle RAM reduction**. The lifecycle audit provides the stronger evidence for this patch: after twelve music/home navigation cycles, zero lyric rows or lyric observers remain retained by the client off the music page; thirty timeline updates produce zero media-icon replacements. Pausing, backward seeking, robot dance and hidden-window cleanup pass in the real Electron renderer.

The table sums private committed memory for Electron processes only. It is not Task Manager's working-set measurement, nor a total including helpers, shared pages or dedicated GPU memory. During the baseline, the Windows monitor and media-key helper had about 81 and 12 MiB of private committed memory respectively. Music, settings windows, AI requests and drivers change the total. Working-set results varied substantially under Windows paging, so a working-set reduction is not claimed. No hard RAM ceiling is enforced; one could cause crashes or disrupt active features.

The native command benchmark completed fifty no-op pings: warm median 0.07 ms, P95 0.65 ms, helper startup 62 ms. This measures the helper IPC path, not Spotify's end-to-end response.

Electron/Chromium and the Windows PowerShell host account for much of the remaining baseline. A substantially smaller baseline would require evaluating a native Windows monitor and possibly a different desktop runtime, with feature-parity testing. This patch does not claim that architectural change.

## Recheck

```powershell
npm run check
npm test
npm run build:media
npm run test:memory
node scripts/benchmark-media.cjs
.\node_modules\electron\dist\electron.exe scripts/profile.cjs src/main.cjs test-output/profile.json
```

Run one isolated Electron audit at a time. The memory audit and profile script do not capture the screen. Older visual audit scripts have separate screenshot behavior and are not part of these commands.
