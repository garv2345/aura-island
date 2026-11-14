using System;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Animation;

namespace Aura.Native;
// Retained native vector drawing: no browser, sprite/video loop or bitmap cache.
public sealed class RobotView : FrameworkElement
{
    public static readonly DependencyProperty PhaseProperty = DependencyProperty.Register(nameof(Phase), typeof(double), typeof(RobotView), new FrameworkPropertyMetadata(0d, PhaseChanged));
    public static readonly DependencyProperty LidProperty = DependencyProperty.Register(nameof(Lid), typeof(double), typeof(RobotView), new FrameworkPropertyMetadata(1d, FrameworkPropertyMetadataOptions.AffectsRender));
    public double Phase { get => (double)GetValue(PhaseProperty); set => SetValue(PhaseProperty, value); }
    public double Lid { get => (double)GetValue(LidProperty); set => SetValue(LidProperty, value); }
    public bool EyesOnly { get; set; }
    private string mood = "idle";
    public string Mood { get => mood; set { mood = value; UpdateTransform(); InvalidateVisual(); } }
    private bool dancing;
    public bool Dancing { get => dancing; set { if (dancing == value) return; dancing = value; UpdateTransform(); } }
    private readonly RotateTransform rotation = new();
    private readonly TranslateTransform lift = new();
    public RobotView()
    {
        var group = new TransformGroup(); group.Children.Add(rotation); group.Children.Add(lift);
        RenderTransform = group; RenderTransformOrigin = new Point(.5, .55);
    }
    private static void PhaseChanged(DependencyObject value, DependencyPropertyChangedEventArgs e) => ((RobotView)value).UpdateTransform();
    private void UpdateTransform()
    {
        bool moving = Dancing && mood is not ("working" or "waiting" or "error");
        rotation.Angle = moving ? Math.Sin(Phase * 3.8) * 9 : 0;
        lift.Y = moving ? -Math.Abs(Math.Sin(Phase * 3.8)) * 7 * ActualHeight / 160 : 0;
    }
    private static readonly Brush White = Freeze(new SolidColorBrush(Color.FromRgb(246, 246, 240)));
    private static readonly Brush Purple = Freeze(new SolidColorBrush(Color.FromRgb(187, 139, 225)));
    private static readonly Brush Dark = Freeze(new SolidColorBrush(Color.FromRgb(12, 21, 24)));
    private static T Freeze<T>(T value) where T : Freezable { value.Freeze(); return value; }
    public void Blink()
    {
        if (!SystemParameters.ClientAreaAnimation) return;
        var animation = new DoubleAnimationUsingKeyFrames { Duration = TimeSpan.FromMilliseconds(170) };
        animation.KeyFrames.Add(new LinearDoubleKeyFrame(1, KeyTime.FromPercent(0)));
        animation.KeyFrames.Add(new LinearDoubleKeyFrame(.08, KeyTime.FromPercent(.45)));
        animation.KeyFrames.Add(new LinearDoubleKeyFrame(1, KeyTime.FromPercent(1)));
        BeginAnimation(LidProperty, animation);
    }
    protected override void OnRender(DrawingContext dc)
    {
        base.OnRender(dc);
        dc.PushTransform(EyesOnly
            ? new MatrixTransform(ActualWidth / 110, 0, 0, ActualHeight / 60, -45 * ActualWidth / 110, -57 * ActualHeight / 60)
            : new ScaleTransform(ActualWidth / 200, ActualHeight / 160));
        if (!EyesOnly)
        {
            dc.DrawRoundedRectangle(White, null, new Rect(20, 65, 18, 35), 8, 8);
            dc.DrawRoundedRectangle(White, null, new Rect(162, 65, 18, 35), 8, 8);
            dc.DrawRoundedRectangle(White, null, new Rect(30, 48, 140, 88), 40, 40);
            dc.DrawRoundedRectangle(Dark, null, new Rect(44, 63, 112, 56), 28, 28);
            var hat = new StreamGeometry();
            using (var ctx = hat.Open()) { ctx.BeginFigure(new Point(65, 51), true, true); ctx.LineTo(new Point(100, 0), true, false); ctx.LineTo(new Point(136, 51), true, false); }
            hat.Freeze(); dc.DrawGeometry(Purple, null, hat);
            dc.DrawEllipse(Brushes.Khaki, null, new Point(100, 0), 6, 6);
            dc.DrawEllipse(White, null, new Point(92, 25), 3, 3);
            dc.DrawEllipse(Brushes.Khaki, null, new Point(110, 39), 3, 3);
        }
        Brush eye = mood switch { "working" => Brushes.Orange, "waiting" => Brushes.Goldenrod, "done" => Brushes.PaleGreen, "error" => Brushes.LightCoral, _ => White };
        foreach (double x in new[] { 80d, 120d })
        {
            if (mood == "done" && !EyesOnly)
            {
                var curve = new StreamGeometry(); using (var ctx = curve.Open()) { ctx.BeginFigure(new Point(x - 7, 92), false, false); ctx.QuadraticBezierTo(new Point(x, 76), new Point(x + 7, 92), true, false); } curve.Freeze();
                dc.DrawGeometry(null, new Pen(eye, 5), curve);
            }
            else
            {
                double height = (mood == "working" ? 12 : mood == "waiting" ? 25 : 24) * Lid;
                dc.DrawRoundedRectangle(eye, null, new Rect(x - 7, 87 - height / 2, 14, height), 7, 7);
            }
        }
        dc.Pop();
    }
}
