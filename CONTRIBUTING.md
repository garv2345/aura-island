# Contributing to Aura Island

Report bugs, suggest improvements, or submit a pull request.

## Report a problem

[Open an issue](https://github.com/garv2345/aura-island/issues) and include:

- Aura version and Windows version.
- Steps to reproduce, expected behaviour, and actual behaviour.
- Media player, display scale, or monitor arrangement if relevant.

Remove account details, API keys, personal notifications, and private text from screenshots and logs.

## Develop locally

Use Windows x64 and Node.js 22 or newer:

```powershell
npm ci
npm start
```

Before submitting code changes, run:

```powershell
npm run check
npm test
```

Describe the problem and resulting behaviour in the pull request, plus how you checked it. For interface changes, include a screenshot or short demo with dummy content. Keep changes focused; discuss major redesigns in an issue first.

See [README](README.md) for setup and features, and [GITHUB.md](GITHUB.md) for release publishing.
