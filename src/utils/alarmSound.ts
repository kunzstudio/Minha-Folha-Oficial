let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockAlarmAudio(): void {
  try {
    const c = getCtx();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    g.gain.value = 0.0001;
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.01);
  } catch {
    // ignore audio unlock errors
  }
}

function playBell(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol: number,
  dest: AudioNode,
): void {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.1);
  g.gain.setValueAtTime(vol, start + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(dest);
  o.start(start);
  o.stop(start + dur + 0.1);

  const ot = c.createOscillator();
  const gt = c.createGain();
  ot.type = 'triangle';
  ot.frequency.value = freq;
  gt.gain.setValueAtTime(0.0001, start);
  gt.gain.linearRampToValueAtTime(vol * 0.55, start + 0.1);
  gt.gain.setValueAtTime(vol * 0.55, start + 0.3);
  gt.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.85);
  ot.connect(gt);
  gt.connect(dest);
  ot.start(start);
  ot.stop(start + dur * 0.85 + 0.1);

  const o2 = c.createOscillator();
  const g2 = c.createGain();
  o2.type = 'sine';
  o2.frequency.value = freq * 2;
  g2.gain.setValueAtTime(0.0001, start);
  g2.gain.linearRampToValueAtTime(vol * 0.42, start + 0.08);
  g2.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.7);
  o2.connect(g2);
  g2.connect(dest);
  o2.start(start);
  o2.stop(start + dur * 0.7 + 0.1);

  const o3 = c.createOscillator();
  const g3 = c.createGain();
  o3.type = 'sine';
  o3.frequency.value = freq * 3.01;
  g3.gain.setValueAtTime(0.0001, start);
  g3.gain.linearRampToValueAtTime(vol * 0.18, start + 0.07);
  g3.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.5);
  o3.connect(g3);
  g3.connect(dest);
  o3.start(start);
  o3.stop(start + dur * 0.5 + 0.1);

  const o4 = c.createOscillator();
  const g4 = c.createGain();
  o4.type = 'triangle';
  o4.frequency.value = freq / 2;
  g4.gain.setValueAtTime(0.0001, start);
  g4.gain.linearRampToValueAtTime(vol * 0.5, start + 0.15);
  g4.gain.setValueAtTime(vol * 0.5, start + 0.4);
  g4.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.9);
  o4.connect(g4);
  g4.connect(dest);
  o4.start(start);
  o4.stop(start + dur * 0.9 + 0.1);
}

export function playAlarmSound(): boolean {
  const c = getCtx();
  if (!c) return false;
  try {
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    comp.connect(c.destination);

    const master = c.createGain();
    master.gain.value = 1;
    master.connect(comp);

    const delay = c.createDelay(1.0);
    delay.delayTime.value = 0.32;
    const fb = c.createGain();
    fb.gain.value = 0.26;
    const wet = c.createGain();
    wet.gain.value = 0.22;
    master.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(comp);

    const t = c.currentTime + 0.08;

    const d1 = c.createOscillator();
    const dg1 = c.createGain();
    d1.type = 'sine';
    d1.frequency.value = 130.81;
    dg1.gain.setValueAtTime(0.0001, t);
    dg1.gain.linearRampToValueAtTime(0.09, t + 0.6);
    dg1.gain.setValueAtTime(0.09, t + 7.8);
    dg1.gain.exponentialRampToValueAtTime(0.0001, t + 9.4);
    d1.connect(dg1);
    dg1.connect(master);
    d1.start(t);
    d1.stop(t + 9.6);

    const d2 = c.createOscillator();
    const dg2 = c.createGain();
    d2.type = 'sine';
    d2.frequency.value = 196.0;
    dg2.gain.setValueAtTime(0.0001, t);
    dg2.gain.linearRampToValueAtTime(0.07, t + 0.6);
    dg2.gain.setValueAtTime(0.07, t + 7.8);
    dg2.gain.exponentialRampToValueAtTime(0.0001, t + 9.4);
    d2.connect(dg2);
    dg2.connect(master);
    d2.start(t);
    d2.stop(t + 9.6);

    [523.25, 659.25, 783.99].forEach((f) => {
      const po = c.createOscillator();
      const pg = c.createGain();
      po.type = 'triangle';
      po.frequency.value = f / 2;
      pg.gain.setValueAtTime(0.0001, t);
      pg.gain.linearRampToValueAtTime(0.045, t + 1.2);
      pg.gain.setValueAtTime(0.045, t + 7.5);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 9.2);
      po.connect(pg);
      pg.connect(master);
      po.start(t);
      po.stop(t + 9.4);
    });

    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      playBell(c, f, t + i * 0.7, 3.8, 0.32, master);
    });

    playBell(c, 523.25, t + 5.6, 5.0, 0.35, master);
    playBell(c, 1046.5, t + 5.6, 4.6, 0.22, master);
    playBell(c, 783.99, t + 5.6, 4.6, 0.18, master);

    return true;
  } catch {
    return false;
  }
}

export function testAlarmSound(): void {
  unlockAlarmAudio();
  window.setTimeout(playAlarmSound, 80);
}

export function initAlarmAudio(): () => void {
  if (typeof window === 'undefined') return () => {};
  const events = ['pointerdown', 'keydown', 'touchstart'] as const;
  events.forEach((ev) => window.addEventListener(ev, unlockAlarmAudio, { passive: true }));
  return () => {
    events.forEach((ev) => window.removeEventListener(ev, unlockAlarmAudio));
  };
}
