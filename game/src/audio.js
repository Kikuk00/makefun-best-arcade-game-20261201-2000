// Wispkeeper — Ember Harvest: synthesised WebAudio sounds.
// No audio files anywhere: every effect is a few oscillators and a
// noise buffer shaped by envelopes. The context is created lazily
// on the first user gesture so browsers never block it.

export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    const length = Math.floor(context.sampleRate * 0.5);
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return true;
  }

  function tone(options) {
    if (muted || !ensureContext()) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = options.type || 'sine';
    osc.frequency.setValueAtTime(options.from, now);
    if (options.to && options.to !== options.from) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(1, options.to),
        now + (options.duration || 0.15),
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      options.volume || 0.25,
      now + (options.attack || 0.008),
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + (options.duration || 0.15),
    );
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + (options.duration || 0.15) + 0.05);
  }

  function noise(options) {
    if (muted || !ensureContext()) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = options.filterType || 'bandpass';
    filter.frequency.setValueAtTime(options.from || 1200, now);
    if (options.to) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(10, options.to),
        now + (options.duration || 0.2),
      );
    }
    filter.Q.value = options.q || 1.1;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      options.volume || 0.2,
      now + (options.attack || 0.01),
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + (options.duration || 0.2),
    );
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + (options.duration || 0.2) + 0.05);
  }

  // A bright two-note chime, pitched up as the combo climbs.
  function playCollect(comboMultiplier) {
    const lift = Math.min(5, Math.max(1, comboMultiplier || 1));
    const base = 620 * Math.pow(1.059463, lift - 1);
    tone({ from: base, to: base * 1.5, duration: 0.16, volume: 0.22 });
    tone({ from: base * 2, to: base * 2.4, duration: 0.12, volume: 0.1 });
  }

  // Airy sweep for the dash burst.
  function playDash() {
    noise({ from: 2600, to: 300, duration: 0.22, volume: 0.28, q: 0.8 });
    tone({ from: 180, to: 420, duration: 0.18, type: 'triangle', volume: 0.12 });
  }

  // Crunchy impact when a mote is smashed through.
  function playSmash() {
    noise({ from: 900, to: 120, duration: 0.18, volume: 0.32, filterType: 'lowpass' });
    tone({ from: 220, to: 55, duration: 0.2, type: 'square', volume: 0.16 });
    tone({ from: 880, to: 1320, duration: 0.1, volume: 0.1 });
  }

  // Low thud plus a falling tone when a life is lost.
  function playHit() {
    tone({ from: 160, to: 40, duration: 0.35, type: 'sawtooth', volume: 0.3 });
    noise({ from: 500, to: 90, duration: 0.3, volume: 0.25, filterType: 'lowpass' });
  }

  // Rising four-note fanfare when a wave is cleared.
  function playWaveClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => {
        tone({ from: frequency, duration: 0.22, volume: 0.2 });
      }, index * 90);
    });
  }

  // Short descending phrase for the game-over screen.
  function playGameOver() {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => {
        tone({ from: frequency, duration: 0.3, type: 'triangle', volume: 0.2 });
      }, index * 140);
    });
  }

  function playStart() {
    tone({ from: 440, to: 880, duration: 0.18, volume: 0.18 });
    tone({ from: 660, to: 990, duration: 0.14, volume: 0.1 });
  }

  function unlock() {
    ensureContext();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock,
    playCollect,
    playDash,
    playSmash,
    playHit,
    playWaveClear,
    playGameOver,
    playStart,
    toggleMute,
    isMuted,
  };
}
