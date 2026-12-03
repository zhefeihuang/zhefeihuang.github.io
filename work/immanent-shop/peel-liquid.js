import { createPeelLiquidSurface } from './assets/model-viewer.min.js?v=21';

// Four authored free-surface modes; the oil base, vial and assembly stay fixed.
export function createSloshSpring() {
  const state = { x: 0, z: 0, r1: 0, r2: 0, vx: 0, vz: 0, vr1: 0, vr2: 0 };
  let chirality = 1;
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  return {
    state,
    kick(x, z, r1 = 0, r2 = 0) {
      if (![x, z, r1, r2].every(Number.isFinite)) return;
      state.vx = clamp(state.vx + x, 30);
      state.vz = clamp(state.vz + z, 30);
      state.vr1 = clamp(state.vr1 + r1, 20);
      state.vr2 = clamp(state.vr2 + r2, 20);
      if (Math.abs(z) > 0.001) chirality = Math.sign(z);
    },
    step(elapsed) {
      let remaining = Math.max(0, Math.min(0.05, elapsed));
      while (remaining > 0) {
        const dt = Math.min(remaining, 1 / 120);
        // Calculate both main accelerations from the same old velocity pair.
        const vx = state.vx, vz = state.vz, coupling = 3 * chirality;
        const ax = -196 * state.x - 7.6 * vx + coupling * vz;
        const az = -256 * state.z - 7.6 * vz - coupling * vx;
        const ar1 = -900 * state.r1 - 12 * state.vr1;
        const ar2 = -1600 * state.r2 - 16 * state.vr2;
        state.vx = clamp(vx + ax * dt, 30);
        state.vz = clamp(vz + az * dt, 30);
        state.vr1 = clamp(state.vr1 + ar1 * dt, 20);
        state.vr2 = clamp(state.vr2 + ar2 * dt, 20);
        state.x += state.vx * dt;
        state.z += state.vz * dt;
        state.r1 += state.vr1 * dt;
        state.r2 += state.vr2 * dt;
        const radius = Math.hypot(state.x, state.z, state.r1, state.r2);
        if (radius > 1) {
          state.x /= radius; state.z /= radius;
          state.r1 /= radius; state.r2 /= radius;
          const outward = state.vx * state.x + state.vz * state.z +
            state.vr1 * state.r1 + state.vr2 * state.r2;
          if (outward > 0) {
            state.vx -= outward * state.x; state.vz -= outward * state.z;
            state.vr1 -= outward * state.r1; state.vr2 -= outward * state.r2;
          }
        }
        remaining -= dt;
      }
      if (Math.hypot(state.x, state.z, state.r1, state.r2) < 0.001 &&
          Math.hypot(state.vx, state.vz, state.vr1, state.vr2) < 0.01) {
        this.reset();
        return false;
      }
      return true;
    },
    reset() {
      state.x = state.z = state.r1 = state.r2 = 0;
      state.vx = state.vz = state.vr1 = state.vr2 = 0;
      chirality = 1;
    }
  };
}

export function attachPeelLiquid(viewer) {
  const surface = createPeelLiquidSurface(viewer);
  if (!surface) return null;
  const spring = createSloshSpring();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, previousTime = 0, disposed = false, inView = true, deferredPulse = null;
  let previousOrbit = viewer.getCameraOrbit();
  const canPulse = () => !disposed && viewer.isConnected && !document.hidden && !motion.matches;
  const enabled = () => canPulse() && inView;
  const reset = () => {
    if (!canPulse()) deferredPulse = null;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    spring.reset();
    surface.setTilt(0, 0, 0, 0);
  };
  const tick = now => {
    frame = 0;
    if (!enabled()) { reset(); return; }
    const active = spring.step(previousTime ? (now - previousTime) / 1000 : 1 / 60);
    previousTime = now;
    surface.setTilt(spring.state.x, spring.state.z, spring.state.r1, spring.state.r2);
    if (active) frame = requestAnimationFrame(tick);
    else previousTime = 0;
  };
  const kick = (x, z, r1 = 0, r2 = 0) => {
    if (!enabled()) return;
    spring.kick(x, z, r1, r2);
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const cameraChanged = event => {
    const orbit = viewer.getCameraOrbit(), old = previousOrbit;
    previousOrbit = orbit;
    if (!old || event.detail?.source !== 'user-interaction') return;
    const theta = Math.atan2(Math.sin(orbit.theta - old.theta), Math.cos(orbit.theta - old.theta));
    const phi = orbit.phi - old.phi;
    const horizontal = Math.max(-0.15, Math.min(0.15, theta)) * 64;
    const vertical = Math.max(-0.12, Math.min(0.12, phi)) * 56;
    kick(-horizontal * Math.cos(orbit.theta) + vertical * Math.sin(orbit.theta),
      horizontal * Math.sin(orbit.theta) + vertical * Math.cos(orbit.theta),
      1.4 * (horizontal + vertical), -0.9 * horizontal + 0.8 * vertical);
  };
  const playPulse = (opening, stopping) => {
    const direction = opening ? 1 : -1;
    kick(stopping ? -4 : 6, direction * (stopping ? -13 : 18),
      stopping ? -8 : 12, direction * (stopping ? 6 : -10));
  };
  const visibilityChanged = () => { if (!enabled()) reset(); };
  viewer.addEventListener('camera-change', cameraChanged);
  document.addEventListener('visibilitychange', visibilityChanged);
  motion.addEventListener?.('change', visibilityChanged);
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    inView = entries.some(entry => entry.isIntersecting);
    if (!inView) reset();
    else if (deferredPulse) {
      const pending = deferredPulse;
      deferredPulse = null;
      if (enabled()) playPulse(pending.opening, pending.stopping);
    }
  }) : null;
  observer?.observe(viewer);
  return {
    pulse(opening, stopping = false) {
      if (!canPulse()) { deferredPulse = null; return; }
      if (!inView) {
        // Explicit demonstrations wait for visibility without a timer or RAF.
        // Keep a full start pulse when an animation-end pulse follows it.
        if (!deferredPulse || !stopping) deferredPulse = {opening, stopping};
        return;
      }
      deferredPulse = null;
      playPulse(opening, stopping);
    },
    dispose() {
      if (disposed) return;
      deferredPulse = null;
      reset();
      disposed = true;
      observer?.disconnect();
      viewer.removeEventListener('camera-change', cameraChanged);
      document.removeEventListener('visibilitychange', visibilityChanged);
      motion.removeEventListener?.('change', visibilityChanged);
      surface.dispose();
    }
  };
}
