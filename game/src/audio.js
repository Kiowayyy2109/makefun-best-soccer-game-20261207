// audio.js — small synthesized sounds from the WebAudio API: a kick thump,
// the referee's whistle and a crowd swell when the ball crosses the line.
// No audio files: every sound is an oscillator or filtered noise, made here.

export function createAudio() {
  let ctx = null;

  const ensure = () => {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  const tone = (freq, seconds, type, gainPeak, slideTo) => {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
    gain.gain.setValueAtTime(gainPeak, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  };

  const noise = (seconds, gainPeak, filterFreq) => {
    const ac = ensure();
    if (!ac) return;
    const frames = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainPeak, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start();
  };

  return {
    unlock: ensure,
    kick(power) {
      tone(120 + power * 60, 0.09, 'sine', 0.25, 40);
    },
    whistle(long) {
      const seconds = long ? 0.7 : 0.28;
      tone(2350, seconds, 'square', 0.06);
      setTimeout(() => tone(2350, seconds, 'square', 0.05), 40);
    },
    goalCheer() {
      noise(1.6, 0.30, 900);
      tone(523, 0.35, 'triangle', 0.12);
      setTimeout(() => tone(659, 0.35, 'triangle', 0.12), 120);
      setTimeout(() => tone(784, 0.6, 'triangle', 0.14), 240);
    },
    postPing() {
      tone(1560, 0.3, 'sine', 0.16, 1200);
    },
  };
}
