using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;
using Forms = System.Windows.Forms;

namespace Aura.Native;
public partial class MainWindow : Window
{
    private readonly bool audit;
    private readonly MediaService media = new();
    private readonly LyricsService lyricService = new();
    private readonly AgentServer server;
    private readonly DispatcherTimer clock = new() { Interval = TimeSpan.FromSeconds(1) };
    private readonly DispatcherTimer frames = new(DispatcherPriority.Render) { Interval = TimeSpan.FromMilliseconds(16) };
    private readonly Dictionary<string, AgentEvent> sessions = new();
    private readonly List<PermissionRequest> permissions = new();
    private readonly Stopwatch elapsed = Stopwatch.StartNew();
    private readonly List<TextBlock> rows = new();
    private readonly List<Run> words = new();
    private RobotView[] robotViews = [];
    private List<Lyric> lines = new();
    private CancellationTokenSource? lyricCancel;
    private Track track = new();
    private Forms.NotifyIcon? tray;
    private HwndSource? source;
    private bool expanded, quitting, demo, reduced, settling;
    private string page = "home", mood = "idle", lyricKey = "";
    private int lyricIndex = -2, currentWord = -1, nextBlink = 6, frameCount;
    private double shellWidth = 360, shellHeight = 72, velocityW, velocityH, lastFrame;
    private static readonly Brush Dim = Frozen("#8D7D9F"), Active = Frozen("#FCF6FF"), Past = Frozen("#C2ABDA"), WordDim = Frozen("#B79DCC");
    private static Brush Frozen(string color) { var b = (SolidColorBrush)new BrushConverter().ConvertFromString(color)!; b.Freeze(); return b; }
    public MainWindow(bool audit = false)
    {
        this.audit = audit; server = new AgentServer(!audit, audit ? 1500 : 120000);
        InitializeComponent();
        robotViews = [MiniRobot, HeroRobot, MusicRobot];
        reduced = !SystemParameters.ClientAreaAnimation;
        MotionToggle.IsChecked = !reduced;
        clock.Tick += ClockTick; frames.Tick += FrameTick;
        Loaded += LoadedWindow; Closing += ClosingWindow;
        IsVisibleChanged += (_, _) => { if (IsLoaded) { if (IsVisible) clock.Start(); else { clock.Stop(); ReleaseLyricRows(); } UpdateFrameLoop(); } };
        SourceInitialized += (_, _) => ConfigureWindow();
        media.Changed += value => Dispatcher.BeginInvoke(() => ReceiveTrack(value));
        media.Failed += message => Dispatcher.BeginInvoke(() => FooterText.Text = message);
        server.Received += value => Dispatcher.BeginInvoke(() => ReceiveActivity(value));
        server.Permission += request => Dispatcher.BeginInvoke(() => { if (!request.Decision.Task.IsCompleted) { permissions.Add(request); RefreshPermission(); } });
        server.PermissionClosed += request => Dispatcher.BeginInvoke(() => { permissions.Remove(request); RefreshPermission(); });
        SizeChanged += (_, _) => PositionWindow();
        LyricsScroll.SizeChanged += (_, _) => CenterLyric();
        SystemParameters.StaticPropertyChanged += SystemChanged;
    }
    private void LoadedWindow(object sender, RoutedEventArgs e)
    {
        PositionWindow(); ClockTick(this, EventArgs.Empty); clock.Start();
        try { server.Start(); ConnectionText.Text = "Private receiver ready · separate from Aura 0.4.9. No agent hooks have been changed."; }
        catch { ConnectionText.Text = "Local receiver unavailable. Media and preview controls still work."; }
        if (!audit) { SetupTray(); _ = media.StartAsync(); if (Environment.GetCommandLineArgs().Contains("--open")) OpenPage("home"); }
        else _ = RunAuditAsync();
    }
    private void SystemChanged(object? sender, PropertyChangedEventArgs e)
    {
        if (e.PropertyName == nameof(SystemParameters.ClientAreaAnimation)) Dispatcher.BeginInvoke(() => { reduced = !SystemParameters.ClientAreaAnimation; UpdateFrameLoop(); });
    }
    private void ConfigureWindow()
    {
        var helper = new WindowInteropHelper(this); source = HwndSource.FromHwnd(helper.Handle); source?.AddHook(WindowProc);
        int style = GetWindowLong(helper.Handle, -20); SetWindowLong(helper.Handle, -20, style | 0x80); // tool window; keep controls clickable
        if (!audit && !RegisterHotKey(helper.Handle, 801, 0x4003, 0x4E)) FooterText.Text = "Ctrl+Alt+N is in use. Open Aura Native from its tray icon.";
    }
    private IntPtr WindowProc(IntPtr hwnd, int message, IntPtr wp, IntPtr lp, ref bool handled)
    {
        if (message == 0x0312 && wp.ToInt32() == 801) { OpenPage(page); handled = true; }
        if (message == 0x0021 && !expanded) { handled = true; return new IntPtr(3); } // no focus theft while collapsed
        if (message == 0x02E0 || message == 0x007E) Dispatcher.BeginInvoke(PositionWindow);
        return IntPtr.Zero;
    }
    private void PositionWindow()
    {
        if (!IsLoaded) return;
        var area = SystemParameters.WorkArea; Width = Math.Min(760, area.Width - 16); Left = area.Left + (area.Width - Width) / 2;
        Top = EdgeToggle.IsChecked == true ? area.Top : area.Top + 104;
    }
    private void SetupTray()
    {
        var menu = new Forms.ContextMenuStrip();
        menu.Items.Add("Open Aura Native", null, (_, _) => Dispatcher.Invoke(() => OpenPage("home")));
        menu.Items.Add("Music & lyrics", null, (_, _) => Dispatcher.Invoke(() => OpenPage("music")));
        menu.Items.Add("Controls", null, (_, _) => Dispatcher.Invoke(() => OpenPage("controls")));
        menu.Items.Add(new Forms.ToolStripSeparator());
        menu.Items.Add("Quit native prototype", null, (_, _) => Dispatcher.Invoke(Quit));
        tray = new Forms.NotifyIcon { Text = "Aura Native · WPF prototype", Icon = System.Drawing.SystemIcons.Application, Visible = true, ContextMenuStrip = menu };
        tray.MouseClick += (_, e) => { if (e.Button == Forms.MouseButtons.Left) Dispatcher.Invoke(() => OpenPage(page)); };
    }
    private void ClockTick(object? sender, EventArgs e)
    {
        ClockText.Text = DateTime.Now.ToString("h:mm");
        if (IsVisible && !reduced && elapsed.Elapsed.TotalSeconds >= nextBlink)
        {
            foreach (var robot in Robots()) if (robot.IsVisible) robot.Blink(); nextBlink = (int)elapsed.Elapsed.TotalSeconds + 6;
        }
        if (expanded && page == "home") { using var process = Process.GetCurrentProcess(); MemoryText.Text = $"{process.PrivateMemorySize64 / 1048576d:F0} MiB private · {process.WorkingSet64 / 1048576d:F0} MiB working set"; }
        if (!frames.IsEnabled) UpdateTimeline();
    }
    private RobotView[] Robots() => robotViews;
    private bool Motion => !reduced && MotionToggle.IsChecked == true;
    private void UpdateFrameLoop()
    {
        if (!IsLoaded) return;
        bool dance = IsVisible && track.Playing && Motion && mood is not ("working" or "waiting" or "error");
        foreach (var robot in Robots()) { robot.Dancing = dance && robot.IsVisible; if (!robot.Dancing && robot.Phase != 0) robot.Phase = 0; }
        bool animate = IsVisible && (settling || track.Playing && (Motion || expanded && page == "music"));
        frames.Interval = TimeSpan.FromMilliseconds(settling || Motion ? 16 : 200);
        if (animate && !frames.IsEnabled) { lastFrame = elapsed.Elapsed.TotalSeconds; frames.Start(); }
        else if (!animate) frames.Stop();
    }
    private double TargetHeight => !expanded ? 72 : Math.Min((page == "music" ? 640 : 518) + (permissions.Count > 0 ? 132 : 0), Math.Max(360, SystemParameters.WorkArea.Height - (EdgeToggle.IsChecked == true ? 0 : 104) - 20));
    private void AnimateShell()
    {
        if (!Motion) { shellWidth = expanded ? Math.Min(736, Width - 2) : Math.Min(360, Width - 2); shellHeight = TargetHeight; velocityW = velocityH = 0; settling = false; ApplySize(); UpdateFrameLoop(); return; }
        // Allocate the native surface once, animate inside it, then shrink once settled.
        // Resizing a layered HWND on every frame repeatedly reallocates backing buffers.
        Height = Math.Max(Height, TargetHeight + 2);
        settling = true; UpdateFrameLoop();
    }
    private void FrameTick(object? sender, EventArgs e)
    {
        frameCount++; double now = elapsed.Elapsed.TotalSeconds, dt = Math.Clamp(now - lastFrame, .001, .05); lastFrame = now;
        if (settling)
        {
            double targetW = expanded ? Math.Min(736, Width - 2) : Math.Min(360, Width - 2), targetH = TargetHeight;
            // Stable substeps preserve velocity when reversing an in-progress expansion.
            for (int i = 0; i < 4; i++)
            {
                double h = dt / 4;
                velocityW += ((targetW - shellWidth) * 230 - velocityW * 29) * h; shellWidth += velocityW * h;
                velocityH += ((targetH - shellHeight) * 230 - velocityH * 29) * h; shellHeight += velocityH * h;
            }
            if (Math.Abs(targetW - shellWidth) < .15 && Math.Abs(targetH - shellHeight) < .15 && Math.Abs(velocityW) + Math.Abs(velocityH) < 1) { shellWidth = targetW; shellHeight = targetH; velocityW = velocityH = 0; settling = false; }
            ApplySize();
        }
        if (track.Playing)
        {
            double position = track.CurrentPosition, dancePhase = position;
            int line = Lyric.Index(lines, position);
            if (line >= 0)
            {
                double end = line + 1 < lines.Count ? lines[line + 1].At : track.Duration > lines[line].At ? track.Duration : lines[line].At + 6;
                double progress = Math.Clamp((position - lines[line].At) / Math.Max(.1, end - lines[line].At), 0, 1);
                dancePhase = (line * 2 + progress * lines[line].WordCount) * Math.PI / 3.8;
            }
            foreach (var robot in Robots()) if (robot.Dancing) robot.Phase = dancePhase;
            if (Motion) { AmbientTransform.Y = -Math.Sin(position * 1.35) * 28; Ambient.Opacity = .55 + .15 * Math.Sin(position * 2.7); }
            UpdateTimeline();
        }
        UpdateFrameLoop();
    }
    private void ApplySize()
    {
        Shell.Width = Math.Max(320, shellWidth); Shell.Height = Math.Max(72, shellHeight);
        if (!settling) Height = Shell.Height + 2;
    }
    private void SetExpanded(bool value)
    {
        if (!value && permissions.Count > 0) return;
        expanded = value; Body.Visibility = value ? Visibility.Visible : Visibility.Collapsed;
        MiniRobot.EyesOnly = !value; MiniRobot.InvalidateVisual(); FoldButton.Content = value ? "⌃" : "⌄";
        if (!value) ReleaseLyricRows(); else if (page == "music") BuildLyricRows();
        AnimateShell();
    }
    private void OpenPage(string value)
    {
        page = value; HomePanel.Visibility = value == "home" ? Visibility.Visible : Visibility.Collapsed;
        MusicPanel.Visibility = value == "music" ? Visibility.Visible : Visibility.Collapsed;
        ControlsPanel.Visibility = value == "controls" ? Visibility.Visible : Visibility.Collapsed;
        if (value != "music") ReleaseLyricRows();
        if (!IsVisible) Show(); SetExpanded(true); Activate();
    }
    private void SetMood(string value, string title = "")
    {
        mood = value is "closed" ? "idle" : value;
        foreach (var robot in Robots()) robot.Mood = mood;
        string label = mood switch { "working" => "Focused on your work", "waiting" => "Needs your attention", "done" => "A little victory", "error" => "Something needs a look", _ => "A lighter little space." };
        HeaderStatus.Text = string.IsNullOrEmpty(title) ? label : title;
        HeroStatus.Text = label; UpdateFrameLoop();
    }
    private void ReceiveActivity(AgentEvent value)
    {
        string id = value.Id.Length > 0 ? value.Id : value.Agent;
        sessions.Remove(id); if (value.Status != "closed") sessions[id] = value;
        while (sessions.Count > 40) sessions.Remove(sessions.Keys.First());
        var ordered = sessions.Values.Reverse();
        var activity = ordered.FirstOrDefault(v => v.Status == "waiting") ?? ordered.FirstOrDefault(v => v.Status == "working") ?? ordered.FirstOrDefault();
        if (permissions.Count == 0) SetMood(activity?.Status ?? "idle", activity == null ? "" : activity.Agent + " · " + activity.Title);
        ConnectionText.Text = $"{server.EventCount} authenticated events received this launch · separate prototype receiver";
    }
    private void RefreshPermission()
    {
        permissions.RemoveAll(request => request.Decision.Task.IsCompleted);
        var request = permissions.FirstOrDefault(); ApprovalCard.Visibility = request == null ? Visibility.Collapsed : Visibility.Visible;
        if (request != null)
        {
            ApprovalAgent.Text = (request.Event.Agent.Length > 0 ? request.Event.Agent : "Agent") + " needs your permission";
            ApprovalDetail.Text = request.Event.Detail.Length > 0 ? request.Event.Detail : request.Event.Title;
            OpenPage(page); SetMood("waiting", "Review the action below · allow once or deny");
        }
        else
        {
            var activity = sessions.Values.Reverse().FirstOrDefault(v => v.Status == "working") ?? sessions.Values.LastOrDefault();
            SetMood(activity?.Status ?? "idle"); AnimateShell();
        }
    }
    private void Decide(string value)
    {
        var request = permissions.FirstOrDefault(); if (request == null) return;
        request.Decide(value); permissions.Remove(request); RefreshPermission();
    }
    private async void ReceiveTrack(Track value)
    {
        if (demo) return;
        bool changed = value.Key != track.Key; track = value;
        TrackTitle.Text = value.Title.Length > 0 ? value.Title : "Your next favourite.";
        TrackArtist.Text = value.Artist.Length > 0 ? value.Artist : "Play music in Spotify or another app.";
        MusicSource.Text = value.Source.Contains("Spotify", StringComparison.OrdinalIgnoreCase) ? "SPOTIFY" : "WINDOWS MEDIA";
        HomeTrack.Text = value.Title.Length > 0 ? value.Title + (value.Playing ? " · playing" : " · paused") : "Open a music app to begin";
        PlayButton.Content = value.Playing ? "Ⅱ" : "▶"; PlayButton.ToolTip = value.Playing ? "Pause" : "Play";
        if (!value.Playing) { AmbientTransform.Y = 0; Ambient.Opacity = .55; }
        UpdateFrameLoop(); UpdateTimeline();
        if (!changed || lyricKey == value.Key) return;
        lyricKey = value.Key; lyricCancel?.Cancel(); lyricCancel?.Dispose(); var request = lyricCancel = new CancellationTokenSource();
        lines = new(); ReleaseLyricRows(); ShowLyricMessage("Finding your lyrics…");
        try
        {
            var result = await lyricService.GetAsync(value, request.Token);
            if (request.IsCancellationRequested || demo || value.Key != track.Key) return;
            lines = result.Lines;
            if (lines.Count == 0) ShowLyricMessage(result.Message); else if (expanded && page == "music") BuildLyricRows();
            LyricsCredit.Text = lines.Count > 0 ? "LRCLIB · word timing estimated from lines" : "LRCLIB · synced lyrics unavailable";
        }
        catch (OperationCanceledException) { }
    }
    private void ShowLyricMessage(string message)
    {
        ReleaseLyricRows(); if (!expanded || page != "music") return;
        LyricsRows.Children.Add(new TextBlock { Text = message, TextWrapping = TextWrapping.Wrap, FontSize = 23, FontWeight = FontWeights.SemiBold, Foreground = Dim });
    }
    private void ReleaseLyricRows() { LyricsRows.Children.Clear(); rows.Clear(); words.Clear(); lyricIndex = -2; currentWord = -1; }
    private void BuildLyricRows()
    {
        if (!expanded || page != "music" || !IsVisible) return;
        ReleaseLyricRows();
        if (lines.Count == 0) { ShowLyricMessage(track.Title.Length > 0 ? "Lyrics are unavailable for this track." : "Play a song to bring this space to life."); return; }
        foreach (var line in lines)
        {
            var row = new TextBlock { Text = line.Text.Length > 0 ? line.Text : "•••", TextWrapping = TextWrapping.Wrap, FontWeight = FontWeights.Bold, FontSize = 27, Foreground = Dim, Margin = new Thickness(0, 0, 0, 22), Opacity = .62 };
            rows.Add(row); LyricsRows.Children.Add(row);
        }
        UpdateTimeline();
    }
    private void UpdateTimeline()
    {
        if (!expanded || page != "music" || !IsVisible) return;
        double position = track.CurrentPosition;
        TrackProgress.Value = track.Duration > 0 ? Math.Clamp(position / track.Duration * 100, 0, 100) : 0;
        ElapsedText.Text = Lyric.Time(position); DurationText.Text = Lyric.Time(track.Duration);
        int active = Lyric.Index(lines, position);
        if (active != lyricIndex)
        {
            if (lyricIndex >= 0 && lyricIndex < rows.Count) rows[lyricIndex].Text = lines[lyricIndex].Text;
            lyricIndex = active; words.Clear(); currentWord = -1;
            for (int i = 0; i < rows.Count; i++) { rows[i].Foreground = i == active ? Active : i < active ? Past : Dim; rows[i].Opacity = i == active ? 1 : i < active ? .82 : .62; }
            if (active >= 0 && active < rows.Count)
            {
                var row = rows[active]; row.Inlines.Clear();
                foreach (string word in lines[active].Text.Split(' ', StringSplitOptions.RemoveEmptyEntries)) { var run = new Run(word + " ") { Foreground = WordDim }; words.Add(run); row.Inlines.Add(run); }
                if (words.Count == 0) row.Text = "•••";
                Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () => { if (active != lyricIndex || !rows.Contains(row)) return; var point = row.TransformToAncestor(LyricsRows).Transform(new Point()); LyricsScroll.ScrollToVerticalOffset(Math.Max(0, point.Y - LyricsScroll.ViewportHeight / 2 + row.ActualHeight / 2)); });
            }
        }
        if (active >= 0 && words.Count > 0)
        {
            double end = active + 1 < lines.Count ? lines[active + 1].At : track.Duration > lines[active].At ? track.Duration : lines[active].At + 6;
            int word = Math.Min(words.Count - 1, (int)(Math.Clamp((position - lines[active].At) / Math.Max(.1, end - lines[active].At), 0, 1) * words.Count));
            if (word != currentWord) { currentWord = word; for (int i = 0; i < words.Count; i++) words[i].Foreground = i <= word ? Active : WordDim; }
        }
    }
    private void CenterLyric()
    {
        if (!expanded || page != "music" || lyricIndex < 0 || lyricIndex >= rows.Count || !IsVisible) return;
        var row = rows[lyricIndex]; var point = row.TransformToAncestor(LyricsRows).Transform(new Point());
        LyricsScroll.ScrollToVerticalOffset(Math.Max(0, point.Y - LyricsScroll.ViewportHeight / 2 + row.ActualHeight / 2));
    }
    private async Task CommandAsync(string command)
    {
        if (demo)
        {
            if (command == "play") track = track with { Position = track.CurrentPosition, SampledAt = Environment.TickCount64, Playing = !track.Playing };
            else track = track with { Position = command == "next" ? Math.Min(track.Duration, track.CurrentPosition + 6) : Math.Max(0, track.CurrentPosition - 6), SampledAt = Environment.TickCount64 };
            PlayButton.Content = track.Playing ? "Ⅱ" : "▶"; UpdateFrameLoop(); UpdateTimeline(); return;
        }
        if (!await media.CommandAsync(command)) FooterText.Text = "The music app did not accept that command. Try its own controls.";
    }
    private void SetDemo()
    {
        demo = true; lyricCancel?.Cancel(); lyricKey = "demo"; DemoButton.Content = "Return to live music";
        track = new Track("A little room to glow", "Aura · original prototype demo", "Demo", true, 0, 36, Environment.TickCount64);
        lines = new[] { "A little light above the noise", "A quiet space for all your thoughts", "The colors rise, the city slows", "We find a rhythm of our own", "Every word a little brighter", "Every moment feeling lighter", "Let your ideas find their way", "One small island in your day" }.Select((text, i) => new Lyric(i * 4.5, text)).ToList();
        TrackTitle.Text = track.Title; TrackArtist.Text = track.Artist; MusicSource.Text = "DEMO · NO AUDIO PLAYING";
        LyricsCredit.Text = "Original demo text · simulated timeline, no audio playback"; HomeTrack.Text = "Original demo · simulated music";
        SetMood("idle"); OpenPage("music"); BuildLyricRows(); UpdateFrameLoop();
    }
    private void HeaderClick(object sender, MouseButtonEventArgs e) { if (e.OriginalSource is DependencyObject obj && FindButton(obj)) return; if (permissions.Count == 0) SetExpanded(!expanded); }
    private static bool FindButton(DependencyObject obj) { while (obj != null) { if (obj is Button) return true; obj = VisualTreeHelper.GetParent(obj); } return false; }
    private void FoldClick(object sender, RoutedEventArgs e) { SetExpanded(!expanded); e.Handled = true; }
    private void HomeClick(object sender, RoutedEventArgs e) => OpenPage("home");
    private void MusicClick(object sender, RoutedEventArgs e) => OpenPage("music");
    private void ControlsClick(object sender, RoutedEventArgs e) => OpenPage("controls");
    private void HideClick(object sender, RoutedEventArgs e) { if (permissions.Count == 0) { Hide(); ReleaseLyricRows(); } }
    private void ReactClick(object sender, RoutedEventArgs e) { SetMood(mood == "done" ? "idle" : "done"); HeroRobot.Blink(); }
    private void WorkingClick(object sender, RoutedEventArgs e) => SetMood("working");
    private void DoneClick(object sender, RoutedEventArgs e) => SetMood("done");
    private void PermissionClick(object sender, RoutedEventArgs e)
    {
        var request = new PermissionRequest(new AgentEvent("preview", "Preview bot", "waiting", "Permission preview", "Demo only: allow this original preview action? No command or file operation will run."));
        permissions.Add(request); RefreshPermission();
    }
    private void AllowClick(object sender, RoutedEventArgs e) => Decide("allow");
    private void DenyClick(object sender, RoutedEventArgs e) => Decide("deny");
    private void DemoClick(object sender, RoutedEventArgs e)
    {
        if (!demo) { SetDemo(); return; }
        demo = false; lyricKey = ""; DemoButton.Content = "Preview original demo lyrics"; media.Refresh();
    }
    private async void PlayClick(object sender, RoutedEventArgs e) => await CommandAsync("play");
    private async void NextClick(object sender, RoutedEventArgs e) => await CommandAsync("next");
    private async void PreviousClick(object sender, RoutedEventArgs e) => await CommandAsync("previous");
    private void MotionChanged(object sender, RoutedEventArgs e) { if (IsLoaded) { AnimateShell(); UpdateFrameLoop(); } }
    private void EdgeChanged(object sender, RoutedEventArgs e) => PositionWindow();
    private void ClipboardClick(object sender, RoutedEventArgs e) { try { string text = Clipboard.ContainsText() ? Clipboard.GetText() : "No text on the clipboard."; ClipboardPreview.Text = text[..Math.Min(text.Length, 4000)]; } catch { ClipboardPreview.Text = "Clipboard is busy. Try again."; } }
    private void CopyConnectionClick(object sender, RoutedEventArgs e)
    {
        try
        {
            string body = JsonSerializer.Serialize(new { id = "my-agent", agent = "My agent", status = "working", title = "Working on a task" });
            Clipboard.SetText("Invoke-RestMethod -Uri '" + server.Endpoint + "' -Method Post -ContentType 'application/json' -Headers @{Authorization='Bearer " + server.Token + "'} -Body '" + body + "'");
            FooterText.Text = "Copied a private local event example. Keep its token private.";
        }
        catch { FooterText.Text = "Clipboard is busy. Try again."; }
    }
    private void OnKeyDown(object sender, KeyEventArgs e) { if (e.Key == Key.Escape) SetExpanded(false); }
    private void ClosingWindow(object? sender, CancelEventArgs e) { if (!quitting) { e.Cancel = true; Hide(); ReleaseLyricRows(); } }
    private void Quit()
    {
        quitting = true; clock.Stop(); frames.Stop(); lyricCancel?.Cancel();
        foreach (var request in permissions) request.Decide("deny"); permissions.Clear();
        server.Dispose(); media.Dispose(); lyricService.Dispose(); tray?.Dispose();
        SystemParameters.StaticPropertyChanged -= SystemChanged;
        var handle = new WindowInteropHelper(this).Handle; UnregisterHotKey(handle, 801); source?.RemoveHook(WindowProc);
        Close();
    }
    [DllImport("user32.dll")] private static extern int GetWindowLong(IntPtr hwnd, int index);
    [DllImport("user32.dll")] private static extern int SetWindowLong(IntPtr hwnd, int index, int value);
    [DllImport("user32.dll")] private static extern bool RegisterHotKey(IntPtr hwnd, int id, uint modifiers, uint key);
    [DllImport("user32.dll")] private static extern bool UnregisterHotKey(IntPtr hwnd, int id);
}
