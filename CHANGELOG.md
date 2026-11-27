# Changelog

## 0.4.20

- Keep Live mode account-usage polling independent of opening/closing windows. Memory Saver continues to pause idle polling and release the Windows helper.

## 0.4.19

- General → Background RAM offers Live and Memory Saver modes. Live remains the default.
- Memory Saver releases the Windows monitoring helper while collapsed/hidden and resumes it when the island or settings opens. Agent hooks, focus countdowns and explicit media controls remain available.
- Automatic media/system refresh, battery alerts, Focus guard, game detection and quota polling pause while collapsed. Cached songs say Open to refresh rather than claiming live playback.
- Late frames from a stopped Windows helper are ignored. No artificial heap limit or working-set trimming is used.

## 0.4.18

- General → Updates checks public releases, shows download progress, and offers Restart and install after verification.
- Downloads and installation are explicit; an optional startup check runs once and leaves media and agent activity alone.
- Update downloads use SHA-512 verification, reject downgrades and prereleases, and never embed publishing credentials.
- Notes flush before installation. Portable and development copies explain that the Windows installer is required.
- Public update assets are separate from the private source repository; publishing verifies metadata before making a draft release live.

## 0.4.17

- Music and a running focus timer appear together as a main pill and a separate countdown bubble.
- Deliberate hover over each opens its own compact controls; the timer panel links back to music and full timer settings.
- Stopping or finishing the timer removes the secondary bubble. Permissions and active agent work take priority.
- Both activities share the existing native window, clock and media connection; collapsed click-through remains available.

## 0.4.16

- Hovering over the current music summary opens a small player with title, artist and previous/play-pause/next controls.
- Open player reveals the full music and lyrics panel; Home opens the dashboard explicitly.
- The preview receives live media updates, closes on pointer leave, and yields to active work or permissions.
- Existing hover delays, click-through, docking and reduced-motion behavior are retained.

## 0.4.15

- Hover expansion and collapse use one continuous, interruptible spring instead of a delayed width/height sequence.
- Content keeps its full layout width, revealing with the shell instead of wrapping and jumping.
- Closing retains the expanded layout until settled; navigation fades and becomes inert during collapse.
- Reduced motion and disabled app animations settle immediately; docking, hover safety and click-through remain intact.

## 0.4.14

- Island → Position adds nine docking points, X/Y offsets, 10-pixel nudges, Below browser tabs and Reset position.
- Placement persists, respects the selected monitor/work area, and clamps windows to the screen.
- Edge and center docking remain visually anchored during expansion; oversized panels scale to fit small work areas.
- The collapsed native canvas follows the compact content width with safe animation preparation.

## 0.4.13

- Collapsed island shows the current song and artist instead of stale completed agent labels; paused media is labelled correctly.
- Pending permissions, active work and chat remain higher priority; completing work restores the media summary.
- Track, pause and session changes update the summary without rebuilding it for timeline-only samples.
- Now playing can be toggled in Island settings, independently of dancing and lyrics.

## 0.4.12

- Hover opening and collapsed click-through now work together instead of overriding one another.
- A 600 ms deliberate hover opens an interactive island while quick pointer passes and clicks remain transparent when collapsed.
- Leaving non-editing pages closes after 450 ms in combined mode; pending approvals remain stable and clickable.
- Leaving early or disabling hover cancels a queued opening; spring reversals and smooth rendering are preserved.

## 0.4.11

- Optional collapsed click-through keeps browser tabs and underlying apps clickable while Aura remains visible.
- Ctrl+Alt+Space or the tray opens the interactive island; pending permission buttons remain clickable.
- Native mouse policy rejects stale capture requests while collapsed, and collapsing releases capture immediately.
- Enabling click-through turns off hover expansion. The option is in General → Behaviour.

## 0.4.10

- Choosing a Wardrobe eye colour applies fixed-colour mode immediately; explicit My colour / Agent status controls make precedence clear.
- Agent-status colour refreshes even when the robot expression already matches the new activity.
- The eye glow follows the selected colour instead of always glowing white.
- Custom colours and automatic state colours are verified in both island styles and separate settings/preview windows without screen captures.

## 0.4.9

- Release lyric DOM rows and ResizeObservers on navigation, collapse and hide.
- Update media icons only when their content changes; timeline updates skip unrelated robot/navigation work.
- Native events send changed sections instead of the entire cached native state.
- Skip automatic Codex quota startup without an Aura account credential file; manual refresh/sign-in still work.
- Dispose Windows process handles in native monitoring helpers.
- Preserve ambient light, lyric highlighting, robot dance, animations and media command speed.
- Add an isolated memory lifecycle audit with no screenshots or external accounts.

## 0.4.8

- Outer face follows current external agent state instead of a stale Aura chat outcome.
- Connections reports actual hook events received this launch.
- Grouped Workspace / Robo / Settings sidebar with Aura branding and task-progress footer.
- General exposes sound and voice controls; added account-backed five-hour usage warnings.
- Native laptop and supported Bluetooth accessory battery alerts, without guessing unknown percentages.
- State, DOM, protocol and capability verification without taking screenshots.

## 0.4.7

- Clear one-row navigation with Home, Music, Chat, Clipboard, Note and Files, selected-view highlighting and separate utility controls.
- Section shortcuts for Name, Look & expressions, Behaviour and Badges in Robo settings.
- GitHub source versioning, Windows checks and tag-triggered draft release builds.

## 0.4.6

- Preloaded media-key helper replaces per-click PowerShell startup.
- Faster playback-state updates and ordered rapid commands.

## 0.4.5

- Stronger Home robot dance, refined Spotify tile and rising ambient light in place of music bars.

Earlier versions were built locally. Source history starts with the first GitHub snapshot; older source commits have not been reconstructed.
