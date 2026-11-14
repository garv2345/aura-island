# Aura implementation notes

## Problem and interaction

Desktop AI work is usually hidden inside terminals or large chat windows. Aura gives work a small, persistent status surface and lets the user expand it when detail is useful. The prototype combines that surface with common desktop utilities.

The native transparent window has two sizes. The page's damped spring animates the visible island from 304 idle pixels (400 during activity) to 836 expanded pixels, then shrinks the native window after settling. Width, height and radius keep velocity across reversals. No requestAnimationFrame callbacks run after settling. The native area ignores mouse input except while the pointer or an input interaction belongs to Aura. A heartbeat releases interception if the renderer stops reporting.

## Process boundaries

- `src/main.cjs`: Electron lifecycle, native window, persistence, event receiver, system information, project reads, provider requests and Windows media keys.
- `src/preload.cjs`: explicit IPC methods, with context isolation and renderer Node integration disabled.
- `src/renderer.js`: view rendering, interaction state, drafts and utility screens. Untrusted content is escaped before HTML interpolation; AI text is shown as text, not executable markup.
- `src/core.cjs`: event validation, constant-time token comparison and project path containment.

The main process accepts IPC from the exact local application frame. Navigation and new windows are denied. The renderer Content Security Policy disallows network access and external scripts. API requests occur in the main process, so the renderer never receives the stored API key.

## State

The application uses its own `%APPDATA%\Aura-Island` profile. Notes, agenda and preferences persist in JSON. API credentials are encrypted using Electron safeStorage. Clipboard, chat, activity, file shelf and selected project are memory-only. The event token and port change on each launch. No inspected TwoCode profile is imported.

## Integration choices

AI chat uses a configurable Chat Completions endpoint. The model cannot call tools or execute generated instructions. Project reading is bounded and read-only. Screenshot context needs an explicit capture followed by Send. The generic local event contract decouples agent adapters from the renderer.

Media transport uses Windows media-key events, allowing existing players to own playback. This avoids requiring a Spotify account, but does not provide track metadata. Weather comes directly from Open-Meteo. Agenda is local rather than synchronized with Google.

## Verification and next milestones

Unit tests cover authentication, event validation, path traversal and spring overshoot/reversal/stability. An isolated Electron smoke run visits fourteen views and exercises note persistence, focus state, authenticated events, rejection of invalid tokens, interrupted animation and idle spring shutdown. Captured screenshots support visual inspection. Live API responses, media-player compatibility, installer UI and a second physical laptop require separate acceptance testing. `src/robo.js` handles the SVG character, while `src/motion.js` owns the tested integrator. See `PERFORMANCE.md` for measurement scope.

Next milestones are agent-specific adapters with explicit approval round trips; reviewable project edits with backups and undo; local transcription; native media metadata; and optional account-based services. Keep these integrations modular so the island remains useful offline and without credentials.
