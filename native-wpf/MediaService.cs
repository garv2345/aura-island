using System;
using System.Net.Http;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Windows.Media.Control;

namespace Aura.Native;
public sealed record Track(string Title = "", string Artist = "", string Source = "", bool Playing = false, double Position = 0, double Duration = 0, long SampledAt = 0)
{
    public string Key => Artist + "|" + Title;
    public double CurrentPosition => Math.Clamp(Position + (Playing ? Math.Max(0, (Environment.TickCount64 - SampledAt) / 1000d) : 0), 0, Duration > 0 ? Duration : double.MaxValue);
}
public sealed class MediaService : IDisposable
{
    private GlobalSystemMediaTransportControlsSessionManager? manager;
    private GlobalSystemMediaTransportControlsSession? session;
    private readonly SemaphoreSlim refresh = new(1, 1);
    private readonly CancellationTokenSource lifetime = new();
    private bool disposed;
    public bool Available => manager != null;
    public event Action<Track>? Changed;
    public event Action<string>? Failed;
    public async Task StartAsync()
    {
        try
        {
            var created = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync().AsTask(lifetime.Token);
            if (disposed) return;
            manager = created;
            manager.CurrentSessionChanged += SessionChanged;
            Attach();
        }
        catch (Exception e) when (e is not OutOfMemoryException) { if (!disposed) Failed?.Invoke("Windows media access is unavailable."); }
    }
    private void SessionChanged(GlobalSystemMediaTransportControlsSessionManager sender, CurrentSessionChangedEventArgs args) => Attach();
    private void Attach()
    {
        if (disposed) return;
        if (session != null) { session.MediaPropertiesChanged -= Metadata; session.PlaybackInfoChanged -= Playback; session.TimelinePropertiesChanged -= Timeline; }
        session = manager?.GetCurrentSession();
        if (session != null) { session.MediaPropertiesChanged += Metadata; session.PlaybackInfoChanged += Playback; session.TimelinePropertiesChanged += Timeline; }
        _ = ReadAsync();
    }
    private void Metadata(GlobalSystemMediaTransportControlsSession sender, MediaPropertiesChangedEventArgs args) => _ = ReadAsync();
    private void Playback(GlobalSystemMediaTransportControlsSession sender, PlaybackInfoChangedEventArgs args) => _ = ReadAsync();
    private void Timeline(GlobalSystemMediaTransportControlsSession sender, TimelinePropertiesChangedEventArgs args) => _ = ReadAsync();
    public void Refresh() => _ = ReadAsync();
    private async Task ReadAsync()
    {
        try
        {
            await refresh.WaitAsync(lifetime.Token);
            try
            {
                var current = session;
                if (current == null) { Changed?.Invoke(new Track()); return; }
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token);
                timeout.CancelAfter(TimeSpan.FromSeconds(4));
                var props = await current.TryGetMediaPropertiesAsync().AsTask(timeout.Token);
                if (disposed || current != session) return;
                var info = current.GetPlaybackInfo(); var timeline = current.GetTimelineProperties();
                Changed?.Invoke(new Track(props.Title, props.Artist, current.SourceAppUserModelId, info.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing, timeline.Position.TotalSeconds, timeline.EndTime.TotalSeconds, Environment.TickCount64));
            }
            finally { refresh.Release(); }
        }
        catch (OperationCanceledException) { }
        catch { if (!disposed) Failed?.Invoke("Media session changed. Waiting for its next update."); }
    }
    public async Task<bool> CommandAsync(string command)
    {
        var current = session; if (current == null || disposed) return false;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token); timeout.CancelAfter(3000);
        try
        {
            return command switch
            {
                "play" => await current.TryTogglePlayPauseAsync().AsTask(timeout.Token),
                "next" => await current.TrySkipNextAsync().AsTask(timeout.Token),
                "previous" => await current.TrySkipPreviousAsync().AsTask(timeout.Token),
                _ => false
            };
        }
        catch { return false; }
    }
    public void Dispose()
    {
        disposed = true; lifetime.Cancel();
        if (manager != null) manager.CurrentSessionChanged -= SessionChanged;
        if (session != null) { session.MediaPropertiesChanged -= Metadata; session.PlaybackInfoChanged -= Playback; session.TimelinePropertiesChanged -= Timeline; }
        session = null; manager = null;
    }
}
public sealed class LyricsService : IDisposable
{
    private readonly HttpClient client = new() { Timeout = TimeSpan.FromSeconds(8), MaxResponseContentBufferSize = 1048576 };
    private DateTimeOffset retryAt;
    public LyricsService() => client.DefaultRequestHeaders.UserAgent.ParseAdd("Aura-Native/0.1.0");
    public async Task<LyricsResult> GetAsync(Track track, CancellationToken cancellation)
    {
        if (string.IsNullOrWhiteSpace(track.Title) || string.IsNullOrWhiteSpace(track.Artist)) return new([], "Play a song with title and artist information.");
        if (DateTimeOffset.UtcNow < retryAt) return new([], "Lyrics service asked Aura to wait. Music can keep playing.");
        try
        {
            string url = "https://lrclib.net/api/get?track_name=" + Uri.EscapeDataString(track.Title[..Math.Min(track.Title.Length, 200)]) + "&artist_name=" + Uri.EscapeDataString(track.Artist[..Math.Min(track.Artist.Length, 200)]);
            if (track.Duration > 0) url += "&duration=" + Math.Round(track.Duration);
            using var response = await client.GetAsync(url, cancellation);
            if ((int)response.StatusCode is 429 or 503)
            {
                retryAt = response.Headers.RetryAfter?.Date ?? DateTimeOffset.UtcNow + (response.Headers.RetryAfter?.Delta ?? TimeSpan.FromSeconds(30));
                return new([], "Lyrics service is busy. Try another track later.");
            }
            if (!response.IsSuccessStatusCode) return new([], "Lyrics are unavailable for this track.");
            using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellation));
            string synced = body.RootElement.TryGetProperty("syncedLyrics", out var s) ? s.GetString() ?? "" : "";
            string plain = body.RootElement.TryGetProperty("plainLyrics", out var p) ? p.GetString() ?? "" : "";
            var lines = Lyric.Parse(synced); return new(lines, lines.Count > 0 ? "" : plain.Length > 0 ? plain[..Math.Min(plain.Length, 12000)] : "No lyrics found for this track.");
        }
        catch (OperationCanceledException) when (cancellation.IsCancellationRequested) { throw; }
        catch { return new([], "Lyrics are unavailable right now. Your music can keep playing."); }
    }
    public void Dispose() => client.Dispose();
}
