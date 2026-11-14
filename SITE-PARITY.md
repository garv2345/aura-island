# Aura 0.4.0: site feature review

Reference: [TwoCode's public site](https://twocode.nl/), reviewed 13 November 2026, plus the supplied video and screenshots. The site describes a small Windows companion with connected-agent activity, approval decisions, completion alerts, screen questions and a reactive character. Aura implements these behaviors with its own code and artwork.

| Capability | Aura implementation | Verification |
| --- | --- | --- |
| Claude Code / Codex activity | Agent-specific session, turn, tool, interruption and subagent hooks; project labels and session selector | Real hook process and authenticated local receiver tested in disposable configurations |
| In-island decisions | Allow once / Deny in compact and expanded views; exact request IDs; two-minute expiry, disconnect handling and fallback to the source prompt | Real synchronous hook process returned a user-clicked decision; concurrent requests and stale replies tested |
| Completion alerts | Status text, configurable eye colours, perimeter glow, chimes, Windows notifications and activity history | State transitions and WebAudio lifecycle tested; perceived sound and Windows toast presentation remain manual checks |
| Screen questions | Drag the bot onto a window, crop its context and attach it to chat; Send explicitly shares it with the selected provider | Real pointer drag, Windows target lookup and screenshot crop tested against a separate fixture process |
| Character interaction | Each poke wiggles, repeated pokes become dizzy, temporary moods restore the task expression; gaze, blink, sleep, music reactions and wardrobe remain available | Repeated clicks verified active animations, dizzy state and return to the base expression without collapsing the panel |
| AI chat | Bundled Codex sign-in, native Claude Messages API and optional OpenAI-compatible endpoint; separate encrypted API keys | Real Codex startup/login URL/cancel flow and local provider transport fixtures tested; live paid/signed-in replies require the user's own account |

## Layout

The desktop hub now has a 740-pixel logical width, a 36-pixel toolbar and a 158-pixel workspace. It uses the reference hierarchy: home/add controls at left, volume/settings/collapse at right, an AI card and four small music/focus/clock/settings tiles. Attached mode joins the top edge; floating mode retains rounded corners. Expansion widens before unfolding. Full settings remain a separate window. This reproduces the observed layout and interactions; it is not a claim that every raster pixel or proprietary asset is identical.

## Setup and limits

Existing Aura users must use **Connections → Update hooks** and review/trust the changed hooks in their source agent to enable synchronous permission decisions. The app does not rewrite the user's real agent settings during development tests. It does not bypass another hook's denial or approval policy. If the source does not invoke a supported permission hook, its normal permission UI remains authoritative.

Screen images remain local until Send. Claude API use requires an API key, model ID and a workspace ID when the key requires one; it is separate from Claude Code monitoring. Codex credentials are isolated to Aura's profile. No TwoCode credentials, private services, payment flow or licensed assets are bundled.

Manual acceptance still covers live Claude/Codex inference, actual Spotify playback, physical multiple-monitor dragging, Windows login startup, perceived sound/notifications and installation on another laptop. Optional Google integration, native desktop blur, word-level lyric timing and phone transfer are outside the site's core feature comparison and remain incomplete as recorded in the earlier review.
