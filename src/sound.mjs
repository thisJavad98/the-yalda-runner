// بیات اصفهان (متعلق همایون) — فضای لطیف و فاخری که برای شب یلدا
// هم خوانده می‌شود (مثلاً قطعهٔ «پرسه»). پایه روی دو؛ لا کرن ≈ نیم‌پردهٔ میانی.
const ESFAHAN = {
  G4: 392.0,
  Ak4: 427.47,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  F5: 698.46,
  G5: 783.99,
  Ak5: 854.94,
  B5: 987.77,
  C6: 1046.5,
};

// جملهٔ کوتاه به حال درآمد اصفهان؛ با هر انار یک نت جلو می‌رود.
const collectPhrase = [
  ESFAHAN.C5,
  ESFAHAN.Eb5,
  ESFAHAN.F5,
  ESFAHAN.G5,
  ESFAHAN.Ak5,
  ESFAHAN.C6,
  ESFAHAN.Ak5,
  ESFAHAN.G5,
  ESFAHAN.F5,
  ESFAHAN.Eb5,
  ESFAHAN.C5,
  ESFAHAN.G4,
];

const jumpNotes = [
  { freq: ESFAHAN.G4, duration: 0.06, gain: 0.05 },
  { freq: ESFAHAN.C5, delay: 0.04, duration: 0.09, gain: 0.055 },
];

const endNotes = [
  { freq: ESFAHAN.Ak4, duration: 0.14, gain: 0.065 },
  { freq: ESFAHAN.G4, delay: 0.1, duration: 0.16, gain: 0.055 },
  { freq: ESFAHAN.C5 * 0.5, delay: 0.2, duration: 0.28, gain: 0.07 },
];

export function createSound() {
  let context;

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    try {
      context ??= new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {
      // The game can keep running if the device has no audio output.
    }
  }

  function tone(freq, { delay = 0, duration = 0.14, gain = 0.08, type = 'triangle' } = {}) {
    const start = context.currentTime + delay;
    const stop = start + duration;
    const voice = context.createOscillator();
    const overtone = context.createOscillator();
    const envelope = context.createGain();

    voice.type = type;
    overtone.type = 'sine';
    voice.frequency.setValueAtTime(freq, start);
    overtone.frequency.setValueAtTime(freq * 2.01, start);

    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    envelope.gain.exponentialRampToValueAtTime(gain * 0.4, start + duration * 0.28);
    envelope.gain.exponentialRampToValueAtTime(0.001, stop);

    const blend = context.createGain();
    blend.gain.value = 0.42;
    voice.connect(envelope);
    overtone.connect(blend).connect(envelope);
    envelope.connect(context.destination);

    voice.start(start);
    overtone.start(start);
    voice.stop(stop);
    overtone.stop(stop);
  }

  function play(name, step = 0) {
    if (context?.state !== 'running') return;

    if (name === 'collect') {
      const index = Math.max(0, Math.floor(step) - 1) % collectPhrase.length;
      const freq = collectPhrase[index];
      const sparkle = collectPhrase[(index + 2) % collectPhrase.length];
      // زخمهٔ اصلی + هارمونیک درخشان
      tone(freq, { duration: 0.13, gain: 0.095 });
      tone(freq * 2, { delay: 0.018, duration: 0.11, gain: 0.035, type: 'sine' });
      tone(sparkle, { delay: 0.055, duration: 0.16, gain: 0.055 });
      // هر چهار انار یک فرود کوتاه اصفهان
      if (step > 0 && step % 4 === 0) {
        tone(ESFAHAN.Ak5, { delay: 0.11, duration: 0.12, gain: 0.05 });
        tone(ESFAHAN.C6, { delay: 0.17, duration: 0.18, gain: 0.045 });
      }
      return;
    }

    const sequence = name === 'jump' ? jumpNotes : name === 'end' ? endNotes : null;
    if (!sequence) return;
    for (const note of sequence) {
      tone(note.freq, note);
    }
  }

  return { unlock, play, destroy: () => context?.close().catch(() => {}) };
}
