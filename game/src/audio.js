// audio.js — every sound is synthesised with WebAudio: no audio files, no
// network. The context is created on the first user gesture, so the page
// stays silent until the player interacts.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return true;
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

  /** Call from any user gesture so later sounds are allowed to play. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume();
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted || !ensure()) return;
    try {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function noise(seconds, volume, lowpass) {
    if (muted || !ensure()) return;
    try {
      const now = context.currentTime;
      const length = Math.max(1, Math.floor(context.sampleRate * seconds));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = context.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(now);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Rising chime; the pitch climbs with the combo multiplier. */
    collect(combo) {
      const base = 520 + combo * 60;
      tone(base, 0.12, 'sine', 0.5);
      tone(base * 1.5, 0.16, 'sine', 0.35, base * 2);
    },
    /** A soft whoosh for the dash. */
    dash() {
      noise(0.18, 0.4, 1800);
      tone(180, 0.14, 'triangle', 0.3, 420);
    },
    /** A heavy thud when a mote hits the wisp. */
    hit() {
      tone(140, 0.3, 'sawtooth', 0.5, 55);
      noise(0.22, 0.45, 700);
    },
    /** A bright pop when a dash smashes a mote. */
    smash() {
      tone(320, 0.1, 'square', 0.35, 90);
      noise(0.12, 0.3, 2400);
    },
    /** A little fanfare when a wave clears. */
    waveClear() {
      tone(523, 0.14, 'triangle', 0.4);
      setTimeout(() => tone(659, 0.14, 'triangle', 0.4), 110);
      setTimeout(() => tone(784, 0.22, 'triangle', 0.45), 220);
    },
    /** A low descending line for game over. */
    gameOver() {
      tone(392, 0.3, 'triangle', 0.4, 370);
      setTimeout(() => tone(311, 0.3, 'triangle', 0.4, 294), 240);
      setTimeout(() => tone(233, 0.55, 'triangle', 0.45, 196), 480);
    },
  };
}
