// All sound is synthesised with WebAudio — no audio files, no network.
// Short blips and filtered noise: a cast whoosh, a bobber plip, the bite ding,
// reel clicks while winding, a splash and a little catch fanfare.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure() || muted) return;
    const t = context.currentTime;
    const osc = context.createOscillator();
    const g = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, filterFreq, gain) {
    if (!ensure() || muted) return;
    const t = context.currentTime;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = context.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    cast() { noise(0.35, 900, 0.5); tone(320, 0.25, 'sine', 0.25, 140); },
    plip() { tone(620, 0.12, 'sine', 0.4, 240); },
    nibble() { tone(500, 0.08, 'sine', 0.3, 380); },
    bite() { tone(880, 0.16, 'square', 0.3); tone(1320, 0.2, 'square', 0.22); },
    reel() { tone(1400 + Math.random() * 500, 0.03, 'square', 0.08); },
    splash() { noise(0.4, 1400, 0.6); },
    snap() { noise(0.18, 3000, 0.7); tone(180, 0.2, 'sawtooth', 0.35, 60); },
    escape() { tone(420, 0.35, 'sine', 0.3, 160); },
    coin() { tone(990, 0.1, 'sine', 0.3); setTimeout(() => tone(1480, 0.16, 'sine', 0.3), 90); },
    catchFanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.32), i * 110));
    },
  };
}
