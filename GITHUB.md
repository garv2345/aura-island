# Versions on GitHub

Repository: https://github.com/garv2345/aura-island

## Save your changes

Open this project in GitHub Desktop. Review the changed files, enter a short summary, choose **Commit to main**, then **Push origin**. Each commit records a version of the source you can return to from History.

Generated installers, node_modules, test screenshots, logs, API keys and local runtime profiles do not belong in source control. The project's ignore rules exclude the generated folders and local secret-file formats. Run the commands below from the `ai-island` project folder.

## Release a new app version

1. Commit and push your changes in GitHub Desktop.
2. Update `CHANGELOG.md` with the new version's changes, commit and push it.
3. Run:

   ```powershell
   npm run check
   npm test
   npm version patch -m "Release %s"
   git push origin main --follow-tags
   ```

`patch` changes 0.4.7 to 0.4.8. Use `minor` for 0.5.0 or `major` for 1.0.0. `npm version` updates package.json and package-lock.json, commits the version change, and creates an annotated tag. The worktree must be clean first.

The tag must match the app version, for example `v0.4.8`. GitHub Actions checks the source and builds a Windows installer and portable executable. Open **Actions** to follow the build, then **Releases** to review its draft, download the EXEs, and publish when ready. SHA256SUMS.txt records the downloads' checksums. Builds are unsigned.

## Recover an older version

Download an older installer from Releases if it was published. Use **History** in GitHub Desktop to inspect earlier commits; create a branch from a selected commit to try an older source version without deleting the newer history. The first uploaded source snapshot is 0.4.7; earlier local installers are not reconstructed as historical source commits.

## New computer

Clone the repository in GitHub Desktop, install Node.js 22 or newer, open a terminal in the repository, and run `npm ci` then `npm start`. `npm start` rebuilds the small Windows media helper automatically. Account sign-in and local settings are configured separately on that computer.


## In-app updates (0.4.18 and later)

Friends install the Windows setup program once from https://github.com/garv2345/aura-island-releases/releases/latest. Later, **Settings → General → Updates** offers Check, Download, and Restart and install. The startup check can be disabled. Portable and development copies link to the installer instead.

The source repository remains private. The separate public downloads repository contains the installer, its blockmap, latest.yml, and SHA256SUMS.txt. Electron application code is extractable from the installer. No GitHub publishing credential is packaged in Aura.

To distribute a new version from this source checkout:

1. Update the version in package.json/package-lock.json and the changelog; run npm run check and npm test.
2. Build with npm run dist -- --publish never (or pass --config.directories.output=release-VERSION).
3. Run npm run release:publish -- release (or the release-VERSION directory).
4. Commit/tag/push the source version as usual.

The publishing command uses your existing Git credential helper in memory. It checks installer size/SHA-512 against latest.yml before making remote changes, uploads only the four allowlisted update assets to a draft, and publishes the draft last. A published version is immutable: increment the version to ship a correction. Source pushes and private draft releases alone do not distribute an app update. Publish the public release to make it available to installed copies.

The existing private-repository Actions workflow also builds update metadata and includes it in the private draft release. Its built-in GitHub token cannot publish to another repository; the local publishing command handles the public release without requiring a new cross-repository CI secret.
