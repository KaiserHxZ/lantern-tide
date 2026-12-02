// Every sound in Lantern Tide is synthesised here with the Web Audio API:
// no audio files, no network. Short oscillators and filtered noise make the
// pulse zap, the shatter chime (which climbs with the combo), the core hit,
// the wave horn and a low tide drone. Audio starts only after a first key
// press or click, as browsers require, and M mutes it.

/** Build the sound board. Calling any play method before unlock() is silent. */
export function createAudio() {
  let context = null;
  let master = null;
  let drone = null;
  let muted = false;
  let unlocked = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (!context || muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, filterFrequency) {
    if (!context || muted) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    get muted() {
      return muted;
    },
    /** Start audio after the player's first gesture; safe to call often. */
    unlock() {
      if (unlocked) return;
      unlocked = true;
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (drone) return;
      try {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = 55;
        gain.gain.value = 0.05;
        oscillator.connect(gain);
        gain.connect(master);
        oscillator.start();
        drone = oscillator;
      } catch {
        // The drone is ambience only; the game plays fine without it.
      }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    pulse() {
      tone(880, 0.14, 'square', 0.16, 180);
      noise(0.1, 0.1, 3200);
    },
    /** The shatter chime climbs a pentatonic ladder as the combo grows. */
    shatter(combo) {
      const ladder = [523, 587, 659, 784, 880, 988, 1047, 1175, 1319];
      const base = ladder[Math.min(combo - 1, ladder.length - 1)];
      tone(base, 0.22, 'triangle', 0.22);
      tone(base * 1.5, 0.3, 'sine', 0.14);
    },
    stun() {
      tone(1320, 0.07, 'sine', 0.07, 990);
    },
    coreHit() {
      tone(140, 0.4, 'sawtooth', 0.3, 55);
      noise(0.3, 0.25, 500);
    },
    powerup() {
      tone(660, 0.12, 'triangle', 0.18);
      setTimeout(() => tone(990, 0.16, 'triangle', 0.18), 90);
    },
    waveHorn() {
      tone(196, 0.5, 'triangle', 0.2, 196);
      tone(294, 0.5, 'triangle', 0.14, 294);
    },
    gameOver() {
      tone(392, 0.35, 'triangle', 0.2, 392);
      setTimeout(() => tone(311, 0.35, 'triangle', 0.2, 311), 300);
      setTimeout(() => tone(233, 0.7, 'triangle', 0.2, 233), 600);
    },
  };
}
