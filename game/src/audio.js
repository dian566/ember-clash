// All sound is synthesized with WebAudio — no audio files, no network.
// SFX: punches, blocks, jumps, bells, UI clicks. Music: a small step sequencer
// (bass + plucked lead + hats) that starts on the first user gesture.

const NOTE = {
  A2: 110.0, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0,
  A3: 220.0, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
  G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99,
};

/** A minor-key groove: 16 steps, bass roots and a plucky lead. */
const BASS_LINE = ['A2', 'A2', 'C3', 'A2', 'F3', 'F3', 'G3', 'E3', 'A2', 'A2', 'C3', 'A2', 'D3', 'E3', 'G3', 'E3'];
const LEAD_LINE = ['A4', null, 'C5', null, 'E5', null, 'D5', 'C5', 'A4', null, 'G4', 'A4', 'C5', 'D5', 'E5', null];

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let musicOn = true;
  let step = 0;
  let nextStepTime = 0;
  let timer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.9;
      sfxGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  /** Call from any key or click handler: unlocks audio and starts the music. */
  function unlock() {
    if (!ensure()) return;
    if (timer !== null) return;
    nextStepTime = ctx.currentTime + 0.1;
    timer = window.setInterval(schedule, 40);
  }

  function tone(freq, dur, type, gainValue, when, dest) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(gainValue, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(dest ?? sfxGain);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  function noise(dur, gainValue, when, lowpass) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.value = gainValue;
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(when);
  }

  function schedule() {
    if (!ctx || !musicOn) return;
    const stepDur = 60 / 132 / 4; // 132 BPM, 16th notes.
    while (nextStepTime < ctx.currentTime + 0.15) {
      const i = step % 16;
      const bass = BASS_LINE[i];
      if (bass) tone(NOTE[bass], stepDur * 1.8, 'triangle', 0.5, nextStepTime, musicGain);
      const lead = LEAD_LINE[i];
      if (lead) tone(NOTE[lead], stepDur * 0.9, 'square', 0.07, nextStepTime, musicGain);
      if (i % 4 === 2) noise(0.03, 0.12, nextStepTime, 6000);
      step += 1;
      nextStepTime += stepDur;
    }
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  const sfx = {
    punch(light) {
      if (!ensure()) return;
      const t = now();
      noise(light ? 0.08 : 0.14, light ? 0.5 : 0.8, t, light ? 2500 : 1200);
      tone(light ? 180 : 110, 0.1, 'sine', 0.7, t);
    },
    block() {
      if (!ensure()) return;
      const t = now();
      tone(1244, 0.07, 'square', 0.16, t);
      tone(830, 0.1, 'square', 0.12, t + 0.02);
    },
    whiff() {
      if (!ensure()) return;
      noise(0.09, 0.25, now(), 3200);
    },
    jump() {
      if (!ensure()) return;
      const t = now();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    },
    special() {
      if (!ensure()) return;
      const t = now();
      tone(660, 0.16, 'sawtooth', 0.18, t);
      tone(990, 0.2, 'sawtooth', 0.14, t + 0.05);
      noise(0.2, 0.3, t, 5000);
    },
    bell() {
      if (!ensure()) return;
      const t = now();
      tone(1046, 0.5, 'sine', 0.35, t);
      tone(1568, 0.4, 'sine', 0.2, t + 0.02);
    },
    ko() {
      if (!ensure()) return;
      const t = now();
      noise(0.5, 0.9, t, 700);
      tone(55, 0.5, 'sine', 0.8, t);
      tone(880, 0.3, 'sawtooth', 0.15, t + 0.05);
    },
    click() {
      if (!ensure()) return;
      tone(880, 0.05, 'square', 0.15, now());
    },
    win() {
      if (!ensure()) return;
      const t = now();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.25, t + i * 0.12));
    },
  };

  return {
    unlock,
    sfx,
    toggleMusic() {
      musicOn = !musicOn;
      return musicOn;
    },
    get musicOn() {
      return musicOn;
    },
  };
}
