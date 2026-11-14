# Native prototype measurements

Local Windows x64 run, 15 November 2026. Standalone WPF prototype 0.1.0 on .NET 10.0.15. The real Windows media manager was initialized before every sample and remained active throughout the run. The whole native process is measured; there are no Node, browser or PowerShell child processes.

| State | Private committed MiB | Working set MiB | Frame timer running | Retained lyric rows |
| --- | ---: | ---: | --- | ---: |
| collapsed-start | 60.5 | 127.3 | False | 0 |
| home | 177.3 | 144.8 | False | 0 |
| music-demo-playing | 221.3 | 159.5 | True | 8 |
| collapsed-20s | 140.5 | 154.4 | False | 0 |

These are single-run observations, not a hard RAM limit or a statistically controlled framework comparison. Private committed bytes are not physical RAM, and Windows paging affects working set. No forced garbage collection or working-set trimming was used. Music uses eight original demo lines and a simulated timeline; Windows media availability was tested separately in the same process without changing actual playback.

Aura Electron 0.4.9 previously measured 172.4 MiB of private committed memory for its Electron process group after 20 seconds collapsed, excluding Windows helpers. Its Windows monitor and media-key helper added roughly 93 MiB in an earlier measurement. The native result has fewer features than the complete Electron app. A full WPF migration must be measured again after those features are ported. Startup memory alone is not a fair steady-state comparison.

The native audit passed LRC parsing, pause and forward/backward seeking, robot motion, reduced effects, twelve lyric-page navigation cycles, token/origin/status/JSON validation, external face changes, single-use Allow/Deny, expired/disconnected approval cleanup, idle/hidden frame-timer stopping and real WinRT initialization. No screenshots or recordings were taken. The machine-readable local result is ../test-output/native-audit.json.
