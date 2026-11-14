using System;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading;

// Private stdin/stdout protocol. No network, arbitrary keys or command execution.
internal static class MediaKeys {
  [DllImport("user32.dll")] private static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  private static int Main(string[] args) {
    int owner;
    if(args.Length != 1 || !int.TryParse(args[0], out owner)) return 2;
    using(var guard=new Timer(delegate(object unused) {
      try { using(var process=Process.GetProcessById(owner)) { if(process.HasExited) Environment.Exit(0); } }
      catch { Environment.Exit(0); }
    }, null, 1000, 1000)) {
      Console.WriteLine("{\"ready\":true}"); Console.Out.Flush();
      string line;
      while((line=Console.ReadLine()) != null) {
        long id; int separator=line.IndexOf(' ');
        if(line.Length > 100 || separator < 1 || !long.TryParse(line.Substring(0,separator), NumberStyles.None, CultureInfo.InvariantCulture, out id)) continue;
        byte code=0; string action=line.Substring(separator+1);
        switch(action) {
          case "play": code=179; break; case "next": code=176; break;
          case "previous": code=177; break; case "louder": code=175; break;
          case "quieter": code=174; break; case "mute": code=173; break;
        }
        bool ok=action=="ping" || code!=0;
        if(code!=0) { keybd_event(code,0,0,UIntPtr.Zero); keybd_event(code,0,2,UIntPtr.Zero); }
        Console.WriteLine("{\"id\":"+id.ToString(CultureInfo.InvariantCulture)+",\"ok\":"+(ok?"true":"false")+"}");Console.Out.Flush();
      }
    }
    return 0;
  }
}
