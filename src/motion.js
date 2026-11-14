(function (root) {
  'use strict';
  const telemetry = { frames: 0, active: 0 };
  function advance(axis, target, seconds, response = .38, damping = .82) {
    const dt = Math.min(.04, Math.max(0, seconds)), steps = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / steps;
    const frequency = 2 * Math.PI / response;
    let { value, velocity } = axis;
    for (let i = 0; i < steps; i++) { velocity += (-frequency * frequency * (value - target) - 2 * damping * frequency * velocity) * h; value += velocity * h; }
    if (Math.abs(value - target) < .08 && Math.abs(velocity) < .5) return { value: target, velocity: 0, settled: true };
    return { value, velocity, settled: false };
  }
  function create(initial, update, rest = () => {}) {
    const axes = Object.fromEntries(Object.entries(initial).map(([key, value]) => [key, { value, velocity: 0 }]));
    let target = { ...initial }, frame = 0, last = 0, damping = .82,response=.38,minInterval=0;
    function tick(now) {
      if(last&&now-last<minInterval){frame=requestAnimationFrame(tick);return;}
      const dt = last ? (now - last) / 1000 : 1 / 60; last = now; telemetry.frames++;
      let settled = true;
      for (const key of Object.keys(axes)) { axes[key] = advance(axes[key], target[key], dt,response, damping); settled &&= axes[key].settled; }
      update(Object.fromEntries(Object.entries(axes).map(([key, axis]) => [key, axis.value])));
      if (settled) { frame = 0; last = 0; telemetry.active--; rest(); } else frame = requestAnimationFrame(tick);
    }
    return {
      set(next, options = {}) {
        target = { ...target, ...next }; damping = options.damping ?? .82;
        response=options.response??.38;minInterval=options.fps?1000/options.fps-2:0;
        if (options.immediate) { if (frame) { cancelAnimationFrame(frame); telemetry.active--; } frame = 0; last = 0; for (const key of Object.keys(axes)) axes[key] = { value: target[key], velocity: 0 }; update(target); rest(); return; }
        if (!frame) { telemetry.active++; frame = requestAnimationFrame(tick); }
      },
      snapshot: () => ({ axes: structuredClone(axes), target: { ...target }, active: !!frame })
    };
  }
  const exports = { advance, create, diagnostics: () => ({ ...telemetry }) };
  if (typeof module !== 'undefined') module.exports = exports; else root.AuraMotion = exports;
})(globalThis);
