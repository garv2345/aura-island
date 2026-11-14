# Professor showcase checklist

## On your laptop

Build with `npm run dist`. Copy `release\Aura Island Setup 0.4.0.exe` or `release\Aura-Island-0.4.0-portable.exe` to a USB drive. The installer is easier for repeated use; the portable app is easier for a one-off demonstration.

Do not copy `%APPDATA%\Aura-Island` or your API key. Use a fresh profile on the other laptop.

## On the professor's laptop

1. Use Windows 10/11 on x64. Run the installer or portable executable. The build is unsigned, so Windows may ask about the publisher.
2. Aura appears at the top of the main display. Hover over it to expand. If hidden, use Ctrl+Alt+Space or its tray icon.
3. Click the gear to open the full settings window. There, adjust the display, island size and weather city.
4. For a live AI demonstration, open AI & Chat → Sign in to Codex and finish signing in with the professor's own account. Codex is included; no Node.js or separate API key is needed for that route. Alternatively configure an API provider. The other utilities do not require an AI account.

## What to say

“Aura is my original Electron implementation of a Windows AI island. The compact surface becomes a small workspace. The main process handles native integrations, while an isolated renderer communicates through a specific preload API. A local authenticated HTTP endpoint accepts agent status events.”

Run AI activity → Demo and explicitly explain: “These are simulated events for the presentation. A real adapter can send the same event contract.”

Show a note, clipboard history with a harmless sentence, file shelf, focus timer, system metrics and local agenda. For project context, choose a public or non-sensitive code folder and read a file. Explain that file preview is read-only and sending it to AI requires pressing Send.

## Current limitations to disclose

This first release does not match every TwoCode utility. Automatic Claude/Codex hook installation, in-island approvals, local Whisper transcription, Google sync, phone transfer, autonomous file editing and music track metadata are not implemented. Windows voice typing can be used with Win+H. Weather and live AI need internet. Keep the demonstration focused on tested, working features.

## If something goes wrong

- Nothing visible: press Ctrl+Alt+Space. Quit any other Aura instance before trying another build.
- Media control has no effect: start a media player first; Windows chooses the active media session.
- AI request fails: check the endpoint, model name, API key and provider balance.
- Weather unavailable: verify internet and the city in Settings.
- End the demonstration: Settings → Quit, or right-click the tray icon → Quit Aura.

## 0.4.0 interactions

Click the bot repeatedly for a wiggle and dizzy reaction. Drag it onto a window, edit the question, then press Send to share its cropped screenshot. The plus button opens chat and utilities; the gear opens full settings. For terminal agent monitoring and permission controls, install/update the appropriate adapter in Connections, review/trust it in the agent, and avoid running two competing island adapters during the demonstration.
