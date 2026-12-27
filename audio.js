let ctx;
let master;
let reverb;

function init() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  ctx = new AudioContext();
  const comp = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);

  // Enkel etterklang fra støy som dør ut
  reverb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.8);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  }
  reverb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  reverb.connect(wet).connect(master);
}

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function noise(seconds, filterType, freq, peak, decay, when = 0, send = 0.4) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(seconds);
  const f = ctx.createBiquadFilter();
  f.type = filterType;
  f.frequency.value = freq;
  const g = ctx.createGain();
  const t = ctx.currentTime + when;
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + decay);
  src.connect(f).connect(g);
  g.connect(master);
  const s = ctx.createGain();
  s.gain.value = send;
  g.connect(s).connect(reverb);
  src.start(t);
  src.stop(t + seconds);
}

// Riflesmell: skarpt knall, bass-dunk og etterklang
export function shot() {
  init();
  const t = ctx.currentTime;
  const v = 0.9 + Math.random() * 0.2;
  noise(0.12, 'highpass', 1800 * v, 1.0, 0.09, 0, 0.6);
  noise(0.5, 'bandpass', 700 * v, 0.9, 0.35, 0, 0.5);
  noise(1.6, 'lowpass', 500, 0.45, 1.4, 0.05, 1);

  const boom = ctx.createOscillator();
  const bg = ctx.createGain();
  boom.type = 'sine';
  boom.frequency.setValueAtTime(140 * v, t);
  boom.frequency.exponentialRampToValueAtTime(38, t + 0.3);
  bg.gain.setValueAtTime(1.0, t);
  bg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  boom.connect(bg).connect(master);
  boom.start(t);
  boom.stop(t + 0.4);
}

const VOICES = {
  elg: { type: 'sawtooth', f0: 110, f1: 70, dur: 1.2, vib: [6, 8], lp: 900 },
  rev: { type: 'sawtooth', f0: 700, f1: 1500, f2: 800, dur: 0.7, vib: [30, 70], bp: 1500 },
  ulv: { type: 'sawtooth', f0: 300, f1: 650, f2: 420, dur: 1.6, vib: [5, 15], lp: 1500 },
  bjorn: { type: 'sawtooth', f0: 90, f1: 60, dur: 1.1, vib: [4, 4], lp: 600, growl: 0.5 },
  bison: { type: 'sawtooth', f0: 70, f1: 48, dur: 1.0, vib: [3, 3], lp: 400, growl: 0.6 },
  bever: { type: 'square', f0: 1500, f1: 2300, dur: 0.3, vib: [20, 60], bp: 2000 },
  tiur: { type: 'square', f0: 900, f1: 400, dur: 0.45, vib: [25, 50], bp: 1000 },
  ugle: { type: 'sine', f0: 550, f1: 300, dur: 0.55, vib: [8, 10], lp: 1200 },
};

// Dyrelyd når et dyr blir truffet. wounded gir lengre, mer smertefullt hyl.
export function cry(speciesId, { wounded = false, distance = 20 } = {}) {
  init();
  const v = VOICES[speciesId];
  if (!v) return;
  const t = ctx.currentTime + 0.12; // litt etter skuddet
  const dur = v.dur * (wounded ? 1.6 : 1);
  const pitch = wounded ? 1.15 : 1;
  const level = Math.min(1, 1 / (1 + distance / 25)) * 0.8;

  const osc = ctx.createOscillator();
  osc.type = v.type;
  osc.frequency.setValueAtTime(v.f0 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(v.f1 * pitch, t + dur * 0.45);
  if (v.f2) osc.frequency.exponentialRampToValueAtTime(v.f2 * pitch, t + dur);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = v.vib[0] * (wounded ? 1.3 : 1);
  lfoGain.gain.value = v.vib[1] * (wounded ? 1.8 : 1);
  lfo.connect(lfoGain).connect(osc.frequency);

  const filter = ctx.createBiquadFilter();
  filter.type = v.bp ? 'bandpass' : 'lowpass';
  filter.frequency.value = v.bp ?? v.lp;
  filter.Q.value = v.bp ? 2 : 1;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.05);
  gain.gain.setValueAtTime(level, t + dur * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

  osc.connect(filter).connect(gain).connect(master);
  gain.connect(reverb);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + dur);
  lfo.stop(t + dur);

  if (v.growl) noise(dur, 'lowpass', v.lp * 1.5, level * v.growl, dur, 0.12, 0.2);
}

// Julenissens "Ho ho ho"
export function hoho({ distance = 20, delay = 0 } = {}) {
  init();
  const level = Math.min(1, 1 / (1 + distance / 25)) * 0.9;
  for (let i = 0; i < 3; i++) {
    const t = ctx.currentTime + delay + i * 0.5;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.35);
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 9;
    lg.gain.value = 6;
    lfo.connect(lg).connect(osc.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 650;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(f).connect(g).connect(master);
    g.connect(reverb);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.4);
    lfo.stop(t + 0.4);
  }
}
