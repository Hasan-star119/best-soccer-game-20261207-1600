// Synthesised sounds (WebAudio, no audio files): a kick thump, a referee
// whistle, a goal cheer and a small UI click. Everything is built from
// oscillators and filtered noise, so the game loads no sound files at all.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, when = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, filterFreq, when = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(m) {
      muted = m;
    },
    click() {
      tone(660, 0.07, 'sine', 0.12);
    },
    kick(power = 1) {
      noise(0.09, 0.25 * power, 320);
      tone(120, 0.1, 'sine', 0.3 * power);
    },
    bounce() {
      noise(0.05, 0.1, 500);
    },
    whistle(long = false) {
      // A pea whistle: two close tones beating against each other.
      tone(2350, long ? 0.55 : 0.22, 'square', 0.05);
      tone(2480, long ? 0.55 : 0.22, 'square', 0.05);
      if (long) {
        tone(2350, 0.5, 'square', 0.05, 0.6);
        tone(2480, 0.5, 'square', 0.05, 0.6);
      }
    },
    goalCheer() {
      noise(1.4, 0.22, 900);
      tone(523, 0.16, 'triangle', 0.14, 0.05);
      tone(659, 0.16, 'triangle', 0.14, 0.2);
      tone(784, 0.3, 'triangle', 0.16, 0.35);
      tone(1047, 0.4, 'triangle', 0.12, 0.55);
    },
  };
}
