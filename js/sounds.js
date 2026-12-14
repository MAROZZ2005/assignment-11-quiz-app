let audioContext = null;

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone({ frequency, start = 0, duration = 0.15, type = "sine", volume = 0.2 }) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const startTime = ctx.currentTime + start;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.05);
}

function playCorrectSound() {
  playTone({ frequency: 523.25, start: 0, duration: 0.12 });
  playTone({ frequency: 659.25, start: 0.1, duration: 0.12 });
  playTone({ frequency: 783.99, start: 0.2, duration: 0.25 });
}

function playWrongSound() {
  playTone({ frequency: 220, start: 0, duration: 0.2, type: "sawtooth", volume: 0.15 });
  playTone({ frequency: 165, start: 0.18, duration: 0.35, type: "sawtooth", volume: 0.15 });
}
