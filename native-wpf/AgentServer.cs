using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace Aura.Native;
public sealed record AgentEvent(string Id, string Agent, string Status, string Title, string Detail);
public sealed class PermissionRequest
{
    public string Id { get; } = Guid.NewGuid().ToString("N");
    public AgentEvent Event { get; }
    public TaskCompletionSource<string> Decision { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
    public PermissionRequest(AgentEvent value) => Event = value;
    public bool Decide(string value) => value is "allow" or "deny" && Decision.TrySetResult(value);
}
// Literal-loopback HTTP only, bounded bodies/concurrency, no command execution.
// A separate registry leaves the installed Electron application's hooks untouched.
public sealed class AgentServer : IDisposable
{
    private readonly TcpListener listener = new(IPAddress.Loopback, 0);
    private readonly CancellationTokenSource lifetime = new();
    private readonly SemaphoreSlim slots = new(8, 8);
    private readonly byte[] secret = RandomNumberGenerator.GetBytes(32);
    private readonly bool writeRegistry;
    private readonly string registry;
    private int eventCount;
    private readonly int approvalTimeoutMs;
    public string Token => Convert.ToHexString(secret);
    public string Endpoint { get; private set; } = "";
    public int EventCount => Volatile.Read(ref eventCount);
    public event Action<AgentEvent>? Received;
    public event Action<PermissionRequest>? Permission;
    public event Action<PermissionRequest>? PermissionClosed;
    public AgentServer(bool writeRegistry = true, int approvalTimeoutMs = 120000)
    {
        this.writeRegistry = writeRegistry;
        this.approvalTimeoutMs = Math.Clamp(approvalTimeoutMs, 100, 120000);
        registry = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Aura-Island-Native", "agent-connection.json");
    }
    public void Start()
    {
        listener.Start(8);
        Endpoint = $"http://127.0.0.1:{((IPEndPoint)listener.LocalEndpoint).Port}/event";
        if (writeRegistry)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(registry)!);
            File.WriteAllText(registry, JsonSerializer.Serialize(new { endpoint = Endpoint, token = Token, approvals = true, owner = Environment.ProcessId }));
        }
        _ = AcceptAsync();
    }
    private async Task AcceptAsync()
    {
        try
        {
            while (!lifetime.IsCancellationRequested)
            {
                var client = await listener.AcceptTcpClientAsync(lifetime.Token);
                if (!await slots.WaitAsync(0, lifetime.Token)) { client.Dispose(); continue; }
                _ = ServeAsync(client);
            }
        }
        catch (OperationCanceledException) { }
        catch (SocketException) when (lifetime.IsCancellationRequested) { }
    }
    private async Task ServeAsync(TcpClient client)
    {
        using (client)
        using (var timeout = CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token))
        {
            try
            {
                timeout.CancelAfter(5000); var stream = client.GetStream();
                byte[] buffer = new byte[8192]; int length = 0, end = -1;
                while (end < 0)
                {
                    if (length == buffer.Length) { await Reply(stream, 413, new { error = "Headers too large" }, timeout.Token); return; }
                    int read = await stream.ReadAsync(buffer.AsMemory(length), timeout.Token); if (read == 0) return;
                    length += read;
                    for (int i = 0; i <= length - 4; i++) if (buffer[i] == 13 && buffer[i + 1] == 10 && buffer[i + 2] == 13 && buffer[i + 3] == 10) { end = i + 4; break; }
                }
                string[] headerLines = Encoding.ASCII.GetString(buffer, 0, end).Split("\r\n");
                string[] first = headerLines[0].Split(' ');
                if (first.Length != 3 || first[2] is not ("HTTP/1.1" or "HTTP/1.0")) { await Reply(stream, 400, new { error = "Invalid request" }, timeout.Token); return; }
                var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                foreach (string line in headerLines[1..]) { int colon = line.IndexOf(':'); if (colon > 0 && !headers.TryAdd(line[..colon].Trim(), line[(colon + 1)..].Trim())) throw new InvalidDataException(); }
                byte[] auth = Encoding.ASCII.GetBytes(headers.GetValueOrDefault("Authorization", ""));
                byte[] expected = Encoding.ASCII.GetBytes("Bearer " + Token);
                if (headers.ContainsKey("Origin") || !CryptographicOperations.FixedTimeEquals(auth, expected)) { await Reply(stream, 401, new { error = "Unauthorized" }, timeout.Token); return; }
                if (first[0] == "GET" && first[1] == "/status") { await Reply(stream, 200, new { version = "0.1.0", events = EventCount }, timeout.Token); return; }
                if (first[0] != "POST" || first[1] is not ("/event" or "/approval")) { await Reply(stream, 404, new { error = "Not found" }, timeout.Token); return; }
                if (headers.ContainsKey("Transfer-Encoding") || !int.TryParse(headers.GetValueOrDefault("Content-Length"), out int size) || size <= 0 || size > 65536 || !headers.GetValueOrDefault("Content-Type", "").StartsWith("application/json", StringComparison.OrdinalIgnoreCase)) { await Reply(stream, 400, new { error = "Invalid JSON body framing" }, timeout.Token); return; }
                byte[] body = new byte[size]; int offset = Math.Min(size, length - end); Array.Copy(buffer, end, body, 0, offset);
                while (offset < size) { int read = await stream.ReadAsync(body.AsMemory(offset), timeout.Token); if (read == 0) return; offset += read; }
                using var document = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 12 });
                var root = document.RootElement;
                string Field(string key, int max) { var text = root.TryGetProperty(key, out var value) ? value.GetString() ?? "" : ""; return text[..Math.Min(text.Length, max)]; }
                string status = Field("status", 16);
                if (status is not ("idle" or "working" or "waiting" or "done" or "error" or "closed")) { await Reply(stream, 400, new { error = "Unknown status" }, timeout.Token); return; }
                var activity = new AgentEvent(Field("sessionId", 150) is { Length: > 0 } session ? session : Field("id", 150), Field("agent", 80), status, Field("title", 180), Field("detail", 5000));
                Interlocked.Increment(ref eventCount);
                if (first[1] == "/event") { Received?.Invoke(activity); await Reply(stream, 200, new { ok = true }, timeout.Token); return; }
                if (status != "waiting") { await Reply(stream, 400, new { error = "Approvals require waiting status" }, timeout.Token); return; }
                timeout.CancelAfter(approvalTimeoutMs);
                var request = new PermissionRequest(activity);
                Permission?.Invoke(request);
                Task<int>? disconnected = null;
                try
                {
                    // Any further byte/FIN means the originating request is gone or pipelined.
                    byte[] probe = new byte[1]; disconnected = stream.ReadAsync(probe.AsMemory(), timeout.Token).AsTask();
                    var winner = await Task.WhenAny(request.Decision.Task, disconnected);
                    if (winner != request.Decision.Task || !client.Connected) { request.Decision.TrySetResult("defer"); return; }
                    string decision = await request.Decision.Task;
                    await Reply(stream, 200, new { decision }, timeout.Token);
                }
                finally
                {
                    request.Decision.TrySetResult("defer"); PermissionClosed?.Invoke(request); timeout.Cancel();
                    if (disconnected != null) { try { await disconnected; } catch (Exception e) when (e is OperationCanceledException or IOException or SocketException) { } }
                }
            }
            catch (OperationCanceledException) { }
            catch (Exception e) when (e is JsonException or InvalidOperationException or ArgumentException or InvalidDataException)
            {
                try { using var errorTimeout = new CancellationTokenSource(1000); await Reply(client.GetStream(), 400, new { error = "Invalid request" }, errorTimeout.Token); } catch { }
            }
            catch (Exception e) when (e is IOException or SocketException) { }
            finally { slots.Release(); }
        }
    }
    private static async Task Reply(NetworkStream stream, int status, object body, CancellationToken cancellation)
    {
        byte[] payload = JsonSerializer.SerializeToUtf8Bytes(body);
        byte[] header = Encoding.ASCII.GetBytes($"HTTP/1.1 {status} {(status == 200 ? "OK" : "Error")}\r\nContent-Type: application/json\r\nContent-Length: {payload.Length}\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n");
        await stream.WriteAsync(header, cancellation); await stream.WriteAsync(payload, cancellation);
    }
    public void Dispose()
    {
        lifetime.Cancel(); listener.Stop();
        if (writeRegistry)
        {
            try { if (File.Exists(registry) && File.ReadAllText(registry).Contains(Token, StringComparison.Ordinal)) File.Delete(registry); } catch (IOException) { }
        }
    }
}
