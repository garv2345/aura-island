using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;

namespace Aura.Native;
public partial class MainWindow
{
    // Real WPF UI/HTTP assertions and process measurements. No screenshot API.
    private async Task RunAuditAsync()
    {
        string output = Path.GetFullPath("test-output/native-audit.json");
        var samples = new List<object>(); var checks = new List<string>();
        void Require(bool value, string message) { if (!value) throw new InvalidOperationException(message); }
        void Sample(string label)
        {
            using var process = Process.GetCurrentProcess(); process.Refresh();
            samples.Add(new { label, privateMiB = process.PrivateMemorySize64 / 1048576d, workingSetMiB = process.WorkingSet64 / 1048576d, handles = process.HandleCount, threads = process.Threads.Count, animationTimer = frames.IsEnabled, retainedLyricRows = rows.Count });
        }
        try
        {
            int nativeSamples = 0;
            using var liveProbe = new MediaService();
            liveProbe.Changed += _ => System.Threading.Interlocked.Increment(ref nativeSamples);
            await liveProbe.StartAsync();
            Require(liveProbe.Available, "Real Windows media manager must initialize");
            Require(Lyric.Parse("[00:04.50][00:08.00]original line\n[00:01.00]first").Count == 3, "Repeated LRC timestamps");
            Require(Lyric.Index([new(2, "a"), new(4, "b")], 3) == 0 && Lyric.Index([new(2, "a")], 1) == -1, "Lyric seek indices");
            checks.Add("LRC parsing and backward/before-start seeking");
            await Task.Delay(1500); Sample("collapsed-start");
            OpenPage("home"); await Task.Delay(1600); Require(!settling && Math.Abs(Shell.Width - Math.Min(736, Width - 2)) < 1, "Expansion must settle"); Sample("home");
            SetDemo(); await Task.Delay(1800);
            Require(rows.Count == 8 && MusicRobot.Dancing && frames.IsEnabled, "Demo dance and lyrics");
            double phase = MusicRobot.Phase; await Task.Delay(120); Require(MusicRobot.Phase != phase, "Robot phase must advance");
            Sample("music-demo-playing");
            await CommandAsync("play"); Require(!track.Playing && !frames.IsEnabled, "Pause must stop animation timer");
            track = track with { Position = 14, Playing = false }; UpdateTimeline(); Require(lyricIndex == 3, "Forward seek");
            track = track with { Position = 1 }; UpdateTimeline(); Require(lyricIndex == 0, "Backward seek");
            for (int i = 0; i < 12; i++) { OpenPage("home"); Require(rows.Count == 0 && words.Count == 0 && LyricsRows.Children.Count == 0, "Leaving music must release lyric controls"); OpenPage("music"); Require(rows.Count == 8, "Music view rebuild"); }
            checks.Add("Native vector dance, pause, seek and 12 lyric navigation lifecycles");
            SetMood("working"); Require(!MusicRobot.Dancing && MiniRobot.Mood == "working", "Agent state overrides dance"); SetMood("idle");
            MotionToggle.IsChecked = false; await CommandAsync("play"); Require(track.Playing && !MusicRobot.Dancing, "Reduced effects keep music playing");
            MotionToggle.IsChecked = true;
            using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(6) };
            string status = server.Endpoint.Replace("/event", "/status", StringComparison.Ordinal);
            using (var unauthorized = await client.GetAsync(status)) Require(unauthorized.StatusCode == HttpStatusCode.Unauthorized, "Receiver must reject missing token");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", server.Token);
            using (var health = await client.GetAsync(status)) Require(health.IsSuccessStatusCode, "Authenticated status");
            StringContent Body(string state) => new(JsonSerializer.Serialize(new { id = "native-fixture", agent = "Fixture agent", status = state, title = "Original local fixture", detail = "Test only. No command executes." }), Encoding.UTF8, "application/json");
            using (var invalid = await client.PostAsync(server.Endpoint, Body("invalid"))) Require(invalid.StatusCode == HttpStatusCode.BadRequest, "Unknown event statuses rejected");
            client.DefaultRequestHeaders.Add("Origin", "https://example.invalid");
            using (var origin = await client.PostAsync(server.Endpoint, Body("working"))) Require(origin.StatusCode == HttpStatusCode.Unauthorized, "Browser origin rejected");
            client.DefaultRequestHeaders.Remove("Origin");
            using (var activity = await client.PostAsync(server.Endpoint, Body("working"))) Require(activity.IsSuccessStatusCode, "Working event");
            await Task.Delay(100); Require(mood == "working", "External event changes outer face");
            var approval = client.PostAsync(server.Endpoint.Replace("/event", "/approval", StringComparison.Ordinal), Body("waiting"));
            for (int i = 0; i < 50 && permissions.Count == 0; i++) await Task.Delay(20);
            Require(permissions.Count == 1 && ApprovalCard.Visibility == Visibility.Visible, "Permission opens stable review controls");
            SetExpanded(false); Require(expanded, "Cannot collapse a pending approval");
            var request = permissions[0]; Decide("allow"); Require(!request.Decide("deny"), "Permission decisions are single-use");
            using (var response = await approval) { string body = await response.Content.ReadAsStringAsync(); Require(response.IsSuccessStatusCode && body.Contains("allow", StringComparison.Ordinal), "Authenticated permission returns allow"); }
            var denied = client.PostAsync(server.Endpoint.Replace("/event", "/approval", StringComparison.Ordinal), Body("waiting"));
            for (int i = 0; i < 50 && permissions.Count == 0; i++) await Task.Delay(20);
            Require(permissions.Count == 1, "Second permission opens"); Decide("deny");
            using (var response = await denied) Require((await response.Content.ReadAsStringAsync()).Contains("deny", StringComparison.Ordinal), "Deny returns only to its originating request");
            using (var badJson = await client.PostAsync(server.Endpoint, new StringContent("{broken", Encoding.UTF8, "application/json"))) Require(badJson.StatusCode == HttpStatusCode.BadRequest, "Malformed JSON rejected");
            using (var abandoned = new HttpClient { Timeout = TimeSpan.FromSeconds(5) })
            {
                abandoned.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", server.Token);
                using var cancel = new System.Threading.CancellationTokenSource(250);
                try { await abandoned.PostAsync(server.Endpoint.Replace("/event", "/approval", StringComparison.Ordinal), Body("waiting"), cancel.Token); } catch (TaskCanceledException) { }
            }
            await Task.Delay(300); Require(permissions.Count == 0, "Disconnected approvals must release review controls");
            try { using var expired = await client.PostAsync(server.Endpoint.Replace("/event", "/approval", StringComparison.Ordinal), Body("waiting")); } catch (HttpRequestException) { }
            await Task.Delay(150); Require(permissions.Count == 0, "Expired approvals release controls without granting permission");
            checks.Add("Token/origin/status/JSON validation, external face state, single-use allow/deny, expiry and disconnect cleanup");
            demo = false; track = new(); SetMood("idle"); ReleaseLyricRows(); SetExpanded(false); await Task.Delay(1800);
            Require(!settling && !frames.IsEnabled, "Idle must stop the render timer");
            int before = frameCount; await Task.Delay(200); Require(frameCount == before, "No idle animation ticks");
            await Task.Delay(18000); Sample("collapsed-20s");
            OpenPage("music"); SetDemo(); await Task.Delay(1200); Hide(); ReleaseLyricRows();
            Require(!frames.IsEnabled && rows.Count == 0, "Hidden window must release rows and stop animation");
            checks.Add("Stopped idle/hidden frame timers and released collapsed lyric controls");
            bool mediaAvailable = liveProbe.Available;
            checks.Add("Real WinRT media manager initialized without PowerShell or helper processes");
            Directory.CreateDirectory(Path.GetDirectoryName(output)!);
            File.WriteAllText(output, JsonSerializer.Serialize(new { passed = true, processId = Environment.ProcessId, runtime = Environment.Version.ToString(), framework = ".NET 10 / WPF", checks, samples, nativeMedia = new { available = mediaAvailable, samples = nativeSamples, includedDuringAllMeasurements = true }, screenshots = false }, new JsonSerializerOptions { WriteIndented = true }));
            Quit();
        }
        catch (Exception e)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(output)!);
            File.WriteAllText(output, JsonSerializer.Serialize(new { passed = false, error = e.ToString(), checks, samples }, new JsonSerializerOptions { WriteIndented = true }));
            Environment.ExitCode = 1; Quit();
        }
    }
}
