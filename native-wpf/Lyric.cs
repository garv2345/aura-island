using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace Aura.Native;
public sealed record Lyric(double At, string Text)
{
    public int WordCount { get; } = Math.Max(1, Text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length);
    private static readonly Regex Stamp = new(@"\[(\d{1,3}):(\d{2}(?:\.\d+)?)\]", RegexOptions.Compiled, TimeSpan.FromMilliseconds(100));
    public static List<Lyric> Parse(string text)
    {
        var result = new List<Lyric>();
        foreach (string row in text.Split('\n').Take(2000))
        {
            var tags = Stamp.Matches(row);
            if (tags.Count == 0) continue;
            string words = Stamp.Replace(row, "").Trim(); words = words[..Math.Min(words.Length, 1000)];
            foreach (Match tag in tags) result.Add(new(double.Parse(tag.Groups[1].Value, CultureInfo.InvariantCulture) * 60 + double.Parse(tag.Groups[2].Value, CultureInfo.InvariantCulture), words));
        }
        return result.OrderBy(line => line.At).Take(2000).ToList();
    }
    public static int Index(IReadOnlyList<Lyric> lines, double seconds)
    {
        int low = 0, high = lines.Count - 1, found = -1;
        while (low <= high) { int mid = (low + high) / 2; if (lines[mid].At <= seconds) { found = mid; low = mid + 1; } else high = mid - 1; }
        return found;
    }
    public static string Time(double seconds) => $"{(int)Math.Max(0, seconds) / 60}:{(int)Math.Max(0, seconds) % 60:00}";
}
public sealed record LyricsResult(List<Lyric> Lines, string Message);
