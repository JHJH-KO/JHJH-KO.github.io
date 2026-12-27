// 소리는 모두 그때그때 합성한다
const SN = (() => {
  let ac, out, nb, hum; const o = { on: 1 };
  const init = () => { if (ac) { ac.state === 'suspended' && ac.resume(); return 1 } try { ac = new (window.AudioContext || webkitAudioContext)() } catch (e) { return 0 } out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .8; out.connect(g).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return 1 };
  const go = () => o.on && init(), t0 = () => ac.currentTime;
  const tone = (f, d, v, { type = 'sine', to, at = 0 } = {}) => { const s = ac.createOscillator(), g = ac.createGain(), t = t0() + at; s.type = type; s.frequency.setValueAtTime(f, t); to && s.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(out); s.start(t); s.stop(t + d + .05) };
  const noise = (d, v, f, { q = 1, type = 'bandpass', to, at = 0 } = {}) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = t0() + at; s.buffer = nb; b.type = type; b.frequency.setValueAtTime(f, t); to && b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .05) };
  o.wake = go;
  // 쇳덩이가 맞물리는 소리. w가 클수록 무겁다
  o.clunk = (w = .4) => { if (!go()) return; const f = 190 - 130 * w; tone(f, .22 + w * .5, .5, { to: f * .5 }); noise(.05 + .05 * w, .55, 2400 - 1500 * w, { q: .8 }); [2.76, 5.4, 8.93, 13.3].forEach((k, i) => tone(f * k * 1.7, (.5 + w * .9) / (i + 1), .075 / (i + 1))); if (w > .6) noise(.9, .22, 160, { type: 'lowpass' }) };
  // 끼우기: 걸침, 이끝 스침, 골에 걸림, 마디, 물림(n은 연달아 끼운 수)
  o.tap = (w = .4) => { if (!go()) return; noise(.03, .3, 1900 - 900 * w); tone(330 - 160 * w, .1, .22, { to: 150 }) };
  o.slip = p => { if (!go()) return; noise(.012, .2, 3600 + p * 1600, { q: 2 }); tone(1900 + p * 600, .02, .06) };
  o.grip = w => { if (!go()) return; noise(.025, .5, 2600 - 1000 * w); tone(420 - 200 * w, .11, .38, { to: 140 }); tone(1660, .09, .05) };
  o.notch = (k, w) => { if (!go()) return; noise(.035, .34, 1300 + 1500 * k - 500 * w, { q: 1.6 }); tone(135 + 150 * k - 50 * w, .08, .34, { to: 80 }); tone(1100 + 900 * k, .035, .05) };
  o.fit = (w = .4, n = 0) => { if (!go()) return; const k = 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, n)] / 12) * (1.15 - .5 * w), a = .045; noise(.015, .5, 4600, { q: .8 }); noise(.03, .8, 2700 - 1300 * w, { q: .7, at: a }); noise(.09, .45, 520, { q: .8, at: a }); tone(210 - 110 * w, .16 + .3 * w, .65, { to: 62, at: a }); [1046, 1568, 2637, 3951].forEach((f, i) => tone(f * k, .5 - i * .09, .1 / (i + 1), { at: a })) };
  o.tick = (f = 1800) => { if (!go()) return; tone(f, .05, .09, { type: 'triangle' }); noise(.02, .12, f * 2) };
  o.lock = () => { if (!go()) return; noise(.03, .5, 3200); tone(1240, .28, .14); tone(1866, .2, .07); tone(150, .14, .4, { to: 80 }) };
  o.hit = p => { if (!go()) return; noise(.035, .28, 900 + p * 2600, { q: 2 }); tone(120 + p * 130, .05, .2, { type: 'square', to: 90 }) };
  o.bad = () => { if (!go()) return; tone(170, .28, .16, { type: 'sawtooth', to: 92 }); noise(.2, .25, 700) };
  o.spark = () => { if (!go()) return; noise(.05 + Math.random() * .05, .13, 3800 + Math.random() * 3500, { q: .7 }) };
  o.chain = () => { if (!go()) return; for (let i = 0; i < 3; i++) noise(.03, .09, 2600 + Math.random() * 2000, { q: 4, at: i * .05 + Math.random() * .02 }); tone(70, .15, .12, { type: 'triangle' }) };
  o.hiss = (v = .05) => { if (!go()) return; noise(.22, v, 5200, { q: .5 }) };
  o.wakeup = () => { if (!go()) return; [55, 82.4, 110, 164.8, 246.9].forEach((f, i) => tone(f, 3.4 - i * .3, .17 / (1 + i * .5), { at: i * .13, to: f * 1.01 })); noise(1.8, .1, 300, { to: 2400, q: .6 }) };
  o.bloom = () => { if (!go()) return; [55, 110, 138.6, 164.8, 220, 277.2, 329.6, 440].forEach((f, i) => tone(f, 6, .11 / (1 + i * .22), { at: i * .24, type: i < 2 ? 'triangle' : 'sine' })); noise(3, .2, 120, { to: 900, q: .4 }) };
  // 기관 소리. s 회전 속도(0~1), n 달린 구역 수
  o.run = (s, n) => { if (!ac) return; if (!hum) { const g = ac.createGain(); g.gain.value = 0; g.connect(out); const os = [1, 1.5, 2.02, 4.03].map((k, i) => { const x = ac.createOscillator(), v = ac.createGain(); x.type = i ? 'sine' : 'triangle'; v.gain.value = [.5, .2, .16, .05][i]; x.connect(v).connect(g); x.start(); return [x, k] }), w = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), am = ac.createOscillator(), ag = ac.createGain(); w.buffer = nb; w.loop = true; f.type = 'bandpass'; f.Q.value = .8; ag.gain.value = .5; v.gain.value = .5; am.connect(ag).connect(v.gain); w.connect(f).connect(v).connect(g); w.start(); am.start(); hum = { g, os, f, am } }
    const t = t0(); hum.g.gain.setTargetAtTime(o.on ? Math.min(1, s * 1.5) * (.08 + .018 * n) : 0, t, .12); hum.os.forEach(([x, k]) => x.frequency.setTargetAtTime((34 + 40 * s) * k, t, .1)); hum.f.frequency.setTargetAtTime(260 + 1500 * s, t, .1); hum.am.frequency.setTargetAtTime(1 + 13 * s, t, .1) };
  return o;
})();
