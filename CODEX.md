# Aura 0.3: Codex chat

The official `@openai/codex` Windows x64 runtime is bundled as a production dependency. Aura launches the native executable directly, including from Electron's `app.asar.unpacked` directory, so the professor does not need Node.js or a separately installed Codex CLI.

## Connection

Open AI & Chat and choose Sign in to Codex. The bundled app-server returns the official browser authorization URL and manages its callback. Aura accepts only HTTPS OpenAI/ChatGPT sign-in hosts before opening the URL. Completion updates the connection card. Sign-out affects only Aura's independent CODEX_HOME, not other applications. Login expires locally after three minutes if unfinished.

No login is launched automatically and no existing application's credentials are copied. A separate API-key provider is available but is not required for Codex sign-in. Subscription and model eligibility are determined by OpenAI; a catalog entry alone does not verify access.

## Request lifecycle

`src/codex.cjs` starts `codex app-server --listen stdio://`, performs `initialize`/`initialized`, and uses `account/read`, `account/login/start`, `model/list`, `thread/start`, and `turn/start`. Agent-message deltas stream to the UI. A response is successful only after `turn/completed` reports `completed`; failed or interrupted turns are not shown as successful answers. Requests and turns have timeouts. The app-server process closes after 45 idle seconds and on app shutdown; it is absent during normal idle use before a connection is requested.

Each chat turn creates an ephemeral read-only thread in an empty Aura-owned directory. Shell, app, hook, web-search and multi-agent capabilities are disabled. Tool or approval RPC requests are rejected. Supplied file context is text selected by the user; screenshot context is an explicitly attached image. Codex is used as Aura's answer engine, not as an autonomous project editor.

The UI reports working/done/error events for chat, and the same state drives expressions. Temporary winks return to the work expression rather than incorrectly resetting to idle.

## Evidence

Nine unit tests cover the existing core/spring behavior plus Codex request policy, successful final completion, failed-turn handling, rejection of unsolicited tool requests and idle shutdown. A real signed-out runtime probe verified initialization, account status, model catalog and creation of an ephemeral read-only thread. Desktop smoke checks verify the packaged runtime can start from the installed application layout. **Live signed-in inference and the browser sign-in ceremony still need the user's account interaction.** They are not claimed as completed by the signed-out probe.

Official protocol: [Codex App Server](https://learn.chatgpt.com/docs/app-server). Runtime version: 0.167.2. Aura uses managed Codex login, not extracted bearer tokens or a reverse-engineered inference endpoint.
