const notes = {
  jump: [{ from: 270, to: 430, duration: 0.12, gain: 0.075 }],
  collect: [
    { from: 660, to: 660, duration: 0.13, gain: 0.10 },
    { from: 880, to: 880, delay: 0.055, duration: 0.16, gain: 0.08 },
  ],
  end: [{ from: 214, to: 100, duration: 0.27, gain: 0.10 }],
};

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

  function play(name) {
    if (context?.state !== 'running') return;

    for (const note of notes[name]) {
      const start = context.currentTime + (note.delay || 0);
      const stop = start + note.duration;
      const voice = context.createOscillator();
      const envelope = context.createGain();
      voice.type = 'triangle';
      voice.frequency.setValueAtTime(note.from, start);
      voice.frequency.exponentialRampToValueAtTime(note.to, stop);
      envelope.gain.setValueAtTime(0.001, start);
      envelope.gain.exponentialRampToValueAtTime(note.gain, start + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.001, stop);
      voice.connect(envelope).connect(context.destination);
      voice.start(start);
      voice.stop(stop);
    }
  }

  return { unlock, play, destroy: () => context?.close().catch(() => {}) };
}
