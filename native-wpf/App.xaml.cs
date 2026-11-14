using System;
using System.Linq;
using System.Threading;
using System.Windows;

namespace Aura.Native;
public partial class App : Application
{
    private Mutex? instance;
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        instance = new Mutex(true, "Local\\AuraIslandNativePrototype", out bool first);
        if (!first) { Shutdown(); return; }
        var window = new MainWindow(e.Args.Contains("--audit"));
        MainWindow = window;
        window.Show();
    }
    protected override void OnExit(ExitEventArgs e) { instance?.Dispose(); base.OnExit(e); }
}
