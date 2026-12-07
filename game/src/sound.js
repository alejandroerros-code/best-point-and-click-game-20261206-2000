// Sound, and nothing else: a few short tones from the Web Audio oscillator, no files, no
// network. The context is created on the first user gesture (a browser will not let it start
// before one), and every call after that is a fire-and-forget blip. Muted by default until the
// first gesture wakes it, and a failed context never breaks the game.

let context = null;
let enabled = true;

function ensure() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext === undefined) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

function tone(frequency, seconds, type, gainValue, when = 0) {
  if (!enabled) return;
  const audio = ensure();
  if (audio === null) return;
  try {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audio.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + seconds);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(audio.currentTime + when);
    oscillator.stop(audio.currentTime + when + seconds + 0.05);
  } catch {
    // Sound is garnish: a failure here never stops the game.
  }
}

export function createSound() {
  return {
    /** Wake the context from a user gesture (click or key). Safe to call any time. */
    wake() {
      const audio = ensure();
      if (audio !== null && audio.state === 'suspended') {
        audio.resume().catch(() => {});
      }
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.12);
      tone(880, 0.12, 'sine', 0.12, 0.08);
    },
    unlock() {
      tone(220, 0.08, 'square', 0.06);
      tone(330, 0.1, 'square', 0.06, 0.07);
    },
    fill() {
      tone(180, 0.25, 'sine', 0.1);
      tone(140, 0.3, 'sine', 0.08, 0.12);
    },
    light() {
      tone(523, 0.3, 'sine', 0.1);
      tone(659, 0.3, 'sine', 0.1, 0.12);
      tone(784, 0.5, 'sine', 0.1, 0.24);
    },
    talk() {
      tone(440, 0.06, 'sine', 0.05);
    },
    toggleMute() {
      enabled = !enabled;
      return enabled;
    },
  };
}
