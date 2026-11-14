param([int]$OwnerId,[int]$WatchWindows=0,[int]$ReadMedia=0,[int]$ReadSystem=0,[int]$ReadBluetoothBattery=0,[switch]$Once)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Runtime.InteropServices;
public class AuraNative {
 [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left,Top,Right,Bottom; }
 [StructLayout(LayoutKind.Sequential)] public struct POWER { public byte AC,Battery,Percent,Reserved;public uint Life,FullLife; }
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out RECT r);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("kernel32.dll")] public static extern bool GetSystemPowerStatus(out POWER p);
}
'@
$manager=$null;$mediaError=$null;$radioType=$null;$radioState=$null
if($ReadMedia -eq 1 -or $ReadSystem -eq 1){
  try{
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
    function Await-WinRT($operation,$type){$task=$script:asTask.MakeGenericMethod($type).Invoke($null,@($operation));if(-not $task.Wait(2500)){throw 'Windows request timed out'};return $task.Result}
    if($ReadMedia -eq 1){
      $managerType=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
      $propertiesType=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
      $manager=Await-WinRT ($managerType::RequestAsync()) $managerType
    }
    if($ReadSystem -eq 1){$radioType=[Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]}
  }catch{$mediaError=$_.Exception.Message.Substring(0,[Math]::Min(160,$_.Exception.Message.Length))}
}
$batteryDevices=@();$batteryTasks=@();$batteryAvailable=$false
$owner=$null;if(-not $Once){try{$owner=[Diagnostics.Process]::GetProcessById($OwnerId)}catch{exit}}
$previous='';$count=0;$albumKey='';$albumColor=$null;$props=$null;$source=''
do{
  if(-not $Once){try{if($owner.HasExited){break}}catch{break}}
  $report=@{}
  if($WatchWindows -eq 1 -and $count%4 -eq 0){
    $hwnd=[AuraNative]::GetForegroundWindow();$windowPid=[uint32]0;[void][AuraNative]::GetWindowThreadProcessId($hwnd,[ref]$windowPid)
    if($windowPid -ne $OwnerId -and $windowPid -ne 0){
      $name='';$frontProcess=$null;try{$frontProcess=[Diagnostics.Process]::GetProcessById($windowPid);$name=$frontProcess.ProcessName}catch{}finally{if($frontProcess){$frontProcess.Dispose()}}
      $text=New-Object Text.StringBuilder 512;[void][AuraNative]::GetWindowText($hwnd,$text,512)
      $rect=New-Object AuraNative+RECT;[void][AuraNative]::GetWindowRect($hwnd,[ref]$rect);$monitor=[Windows.Forms.Screen]::FromHandle($hwnd).Bounds
      $full=$rect.Left -le ($monitor.Left+2) -and $rect.Top -le ($monitor.Top+2) -and $rect.Right -ge ($monitor.Right-2) -and $rect.Bottom -ge ($monitor.Bottom-2)
      if($name -in @('explorer','dwm','ShellExperienceHost','StartMenuExperienceHost')){$full=$false}
      $report.front=@{title=$text.ToString();process=$name;hwnd=$hwnd.ToInt64();fullscreen=$full;screen=@{x=$monitor.X;y=$monitor.Y;width=$monitor.Width;height=$monitor.Height}}
    }
  }
  if($ReadBluetoothBattery -eq 1){
    if($batteryTasks.Count -eq 0 -and $count%240 -eq 0){
      try{
        $deviceInfo=[Windows.Devices.Enumeration.DeviceInformation,Windows.Devices.Enumeration,ContentType=WindowsRuntime]
        $collection=[Windows.Devices.Enumeration.DeviceInformationCollection,Windows.Devices.Enumeration,ContentType=WindowsRuntime]
        $classic=[Windows.Devices.Bluetooth.BluetoothDevice,Windows.Devices.Bluetooth,ContentType=WindowsRuntime]
        $ble=[Windows.Devices.Bluetooth.BluetoothLEDevice,Windows.Devices.Bluetooth,ContentType=WindowsRuntime]
        $connected=[Windows.Devices.Bluetooth.BluetoothConnectionStatus,Windows.Devices.Bluetooth,ContentType=WindowsRuntime]::Connected
        $batteryTasks=@()
        foreach($selector in @($classic::GetDeviceSelectorFromConnectionStatus($connected),$ble::GetDeviceSelectorFromConnectionStatus($connected))){
          $operation=$deviceInfo::FindAllAsync($selector,[string[]]@('System.Devices.BatteryLife'))
          $batteryTasks+= $script:asTask.MakeGenericMethod($collection).Invoke($null,@($operation))
        }
      }catch{$batteryAvailable=$false;$batteryTasks=@()}
    }
    if($batteryTasks.Count -gt 0 -and @($batteryTasks | Where-Object {-not $_.IsCompleted}).Count -eq 0){
      try{
        $batteryDevices=@()
        foreach($task in $batteryTasks){foreach($device in $task.Result){
          $entry=$device.Properties | Where-Object {$_.Key -eq 'System.Devices.BatteryLife'} | Select-Object -First 1
          if($null -ne $entry -and $null -ne $entry.Value){
            $level=[int]$entry.Value
            if($level -ge 0 -and $level -le 100){$name=[string]$device.Name;$batteryDevices+=@{name=$name.Substring(0,[Math]::Min(80,$name.Length));percent=$level}}
          }
        }}
        $batteryAvailable=$true
      }catch{$batteryDevices=@();$batteryAvailable=$false}
      $batteryTasks=@()
    }
  }
  if($ReadSystem -eq 1 -and $count%4 -eq 0){
    $power=New-Object AuraNative+POWER;$ok=[AuraNative]::GetSystemPowerStatus([ref]$power)
    $percent=$null;if($ok -and $power.Percent -ne 255 -and $power.Battery -ne 128){$percent=[int]$power.Percent}
    $wifi=[bool]([Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object {$_.NetworkInterfaceType -eq 'Wireless80211' -and $_.OperationalStatus -eq 'Up'})
    if($count%80 -eq 0 -and $radioType){try{$listType=[System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]];$radios=Await-WinRT ($radioType::GetRadiosAsync()) $listType;$bt=$radios | Where-Object {$_.Kind.ToString() -eq 'Bluetooth'} | Select-Object -First 1;if($bt){$radioState=$bt.State.ToString()}}catch{}}
    $report.system=@{battery=$percent;charging=($power.AC -eq 1);wifi=$wifi;bluetooth=$radioState;batteryDevices=$batteryDevices;accessoryBatteryAvailable=$batteryAvailable}
  }
  if($ReadMedia -eq 1){
    if($manager){try{
      $session=$manager.GetCurrentSession()
      if($session){
        if($null -eq $props -or $count%4 -eq 0 -or $source -ne $session.SourceAppUserModelId){$props=Await-WinRT ($session.TryGetMediaPropertiesAsync()) $propertiesType;$source=$session.SourceAppUserModelId}
        $info=$session.GetPlaybackInfo();$time=$session.GetTimelineProperties();$key=$props.Artist+'|'+$props.Title
        if($key -ne $albumKey){
          $albumKey=$key;$albumColor=$null
          if($props.Thumbnail){try{
            $streamType=[Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
            $stream=Await-WinRT ($props.Thumbnail.OpenReadAsync()) $streamType
            $netStream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
            Add-Type -AssemblyName System.Drawing
            $bitmap=[Drawing.Bitmap]::FromStream($netStream);$rr=0;$gg=0;$bb=0;$nn=0
            for($x=0;$x -lt $bitmap.Width;$x+=[Math]::Max(1,[int]($bitmap.Width/12))){for($y=0;$y -lt $bitmap.Height;$y+=[Math]::Max(1,[int]($bitmap.Height/12))){$pixel=$bitmap.GetPixel($x,$y);$rr+=$pixel.R;$gg+=$pixel.G;$bb+=$pixel.B;$nn++}}
            if($nn -gt 0){$albumColor='#{0:x2}{1:x2}{2:x2}' -f [int]($rr/$nn),[int]($gg/$nn),[int]($bb/$nn)}
            $bitmap.Dispose();$netStream.Dispose();$stream.Dispose()
          }catch{}}
        }
        $report.media=@{available=$true;sourceApp=$session.SourceAppUserModelId;title=$props.Title;artist=$props.Artist;playing=($info.PlaybackStatus.ToString() -eq 'Playing');position=$time.Position.TotalSeconds;duration=$time.EndTime.TotalSeconds;sampledAt=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds();color=$albumColor}
      }else{$props=$null;$source='';$report.media=@{available=$true;sourceApp='';title='';artist='';playing=$false}}
    }catch{$report.media=@{available=$false;error='Windows media session unavailable'}}}
    else{$report.media=@{available=$false;error='Windows media access unavailable'}}
  }
  $json=$report | ConvertTo-Json -Depth 5 -Compress
  if($json -ne $previous){[Console]::Out.WriteLine($json);[Console]::Out.Flush();$previous=$json}
  $count++;if(-not $Once){Start-Sleep -Milliseconds 250}
}while(-not $Once)
if($owner){$owner.Dispose()}
