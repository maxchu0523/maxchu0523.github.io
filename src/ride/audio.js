// All sound is synthesised, nothing is downloaded.
let ac,
  out,
  eng = [],
  filt,
  eg,
  wind,
  next = 0,
  step = 0,
  on = true;
const osc = (type, f, dest, g) => {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  a.gain.value = g;
  o.connect(a).connect(dest);
  o.start();
  return o;
};
export function start() {
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new AudioContext();
  } catch {
    return;
  }
  out = ac.createGain();
  out.gain.value = on ? 0.5 : 0;
  const c = ac.createDynamicsCompressor();
  out.connect(c).connect(ac.destination);
  filt = ac.createBiquadFilter();
  filt.type = 'lowpass';
  filt.Q.value = 3;
  eg = ac.createGain();
  eg.gain.value = 0;
  filt.connect(eg).connect(out);
  eng = [
    osc('sawtooth', 50, filt, 0.5),
    osc('sawtooth', 51, filt, 0.35),
    osc('square', 25, filt, 0.4),
  ];
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ac.createBufferSource();
  n.buffer = b;
  n.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 900;
  f.Q.value = 0.4;
  wind = ac.createGain();
  wind.gain.value = 0;
  n.connect(f).connect(wind).connect(out);
  n.start();
  next = ac.currentTime + 0.1;
}
export function mute(m) {
  on = !m;
  if (ac) out.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.05);
}
export function hush() {
  if (ac) {
    eg.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    wind.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    next = 0;
  }
}
function note(type, f, t, len, g, to) {
  const o = ac.createOscillator(),
    a = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.linearRampToValueAtTime(g, t + 0.01);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}
export const fx = {
  tart(k) {
    if (ac) {
      note('triangle', 700 * 2 ** (Math.min(k, 9) / 12), ac.currentTime, 0.16, 0.16);
    }
  },
  near() {
    if (ac) note('sawtooth', 900, ac.currentTime, 0.28, 0.07, 180);
  },
  hit() {
    if (ac) {
      note('square', 120, ac.currentTime, 0.4, 0.4, 30);
      note('sawtooth', 300, ac.currentTime, 0.25, 0.2, 60);
    }
  },
  jump() {
    if (ac) {
      note('sawtooth', 160, ac.currentTime, 0.5, 0.12, 620);
      note('triangle', 520, ac.currentTime, 0.45, 0.12, 1040);
    }
  },
  land() {
    if (ac) note('sine', 120, ac.currentTime, 0.25, 0.4, 38);
  },
  gate() {
    if (ac)
      [392, 494, 587, 784].forEach((f, i) =>
        note('triangle', f, ac.currentTime + i * 0.07, 0.7, 0.14)
      );
  },
};
const BASS = [55, 55, 65.4, 49],
  ARP = [0, 7, 12, 15, 19, 15, 12, 7];
export function tick(speed, boost, gas) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime,
    g = [0, 16, 30, 44, 58, 76, 110],
    k = g.findIndex((v) => speed < v) - 1,
    rpm = 0.45 + 0.55 * ((speed - g[k]) / (g[k + 1] - g[k])),
    f = 46 + rpm * 74 + k * 5;
  eng[0].frequency.setTargetAtTime(f, t, 0.04);
  eng[1].frequency.setTargetAtTime(f * 1.012, t, 0.04);
  eng[2].frequency.setTargetAtTime(f / 2, t, 0.04);
  filt.frequency.setTargetAtTime(260 + rpm * 900 + (boost ? 900 : 0), t, 0.05);
  eg.gain.setTargetAtTime(gas ? 0.13 : 0.07, t, 0.06);
  wind.gain.setTargetAtTime((speed / 92) ** 2 * 0.22, t, 0.1);
  if (!next || next < t - 0.3) next = t + 0.05;
  while (next < t + 0.15) {
    const b = BASS[(step >> 4) % 4];
    if (step % 2 === 0) note('sawtooth', b, next, 0.17, 0.09);
    if (step % 4 === 0) note('sine', 130, next, 0.14, 0.34, 42);
    note('square', b * 4 * 2 ** (ARP[step % 8] / 12), next, 0.12, 0.022);
    step++;
    next += 0.142;
  }
}
