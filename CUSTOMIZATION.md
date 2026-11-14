# Aura customization and compact island

Run `Start-Aura.cmd` or install the latest executable from `release`. Open the island with Ctrl+Alt+Space. The gear icon and Settings tile open the separate full settings window; Escape collapses the island. Closing settings destroys that window.

The video reference was sampled across its full 19.3 seconds, then at 150 ms intervals during the first opening. The desktop surface now widens first and unfolds after 90 ms into a shallow 760 by 240 logical-pixel hub. One AI card and four tiles replace the settings sidebar. Utility and chat pages grow only when selected. Spring animation preserves velocity on reversal and stops rendering when settled; reduced-motion preferences skip the spring.

Implemented controls include attached/floating placement, size, black/translucent tint, transparency, glass colours, left/right widgets, clock format, names, eye colours and expressions, blinking, sleep, startup reaction, performance modes, wardrobe, notification sounds, voice responses, keyboard shortcuts, custom launchers, focus guard and full-screen hiding. Preferences persist locally. Some optional Windows features start a separate helper process only when requested.

Codex chat requires your own sign-in through Settings → AI & Chat. Agent adapters require explicit installation in Connections and the source agent's own hook trust. Aura receives status; answer permission requests in the original agent.

Limits: Google account/calendar integration is not configured. Browser chat monitoring, autonomous project editing, phone transfer and account quota warnings are not implemented. Language selection translates navigation/date formatting and requests the chosen AI response language; settings descriptions remain English. Word-by-word lyrics estimate progress from line timing. Music metadata depends on the player's Windows media-session support. Glass uses translucent colour rather than native desktop blur. No anonymous telemetry is collected. Multi-monitor behavior, live signed-in inference and installation on a second laptop still need acceptance testing.

Version 0.3.2 replaces placeholder glyphs with local SVG icons for the island toolbar, utility tiles, settings navigation and media controls. Toolbar controls have visible labels and tooltips. The green Spotify tile opens Windows media controls; the music view identifies Spotify when its Windows session reports that source. It does not claim a Spotify OAuth connection. Play and pause icons follow reported playback state. No icon font or external image service is loaded.

## 0.4.0 changes

The website review is in SITE-PARITY.md. It supersedes earlier notes that permission replies, session lifecycle tracking and drag-to-window context are absent. Current hooks are agent-specific and include session start/end, tool/turn progress, subagents and supported error/interruption events. The island now has synchronous approval controls and a session selector. Full settings still open from the gear. Claude API configuration is separate from Codex and OpenAI-compatible keys. The character click always wiggles, even if already smiling.
