// 소리는 모두 그때그때 합성한다
const SN = (() => {
  let ac, out, nb, fan; const o = { on: 1 };
  const go = () => { if (!o.on) return 0; if (ac) { ac.state === 'suspended' && ac.resume(); return 1 } try { ac = new (window.AudioContext || webkitAudioContext)() } catch (e) { return 0 } out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .85; out.connect(g).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return 1 };
  const tone = (f, d, v, at = 0, to, type = 'sine') => { const s = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; s.type = type; s.frequency.setValueAtTime(f, t); to && s.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .0015); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(out); s.start(t); s.stop(t + d + .03) };
  const nz = (d, v, f, at = 0, q = 1, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + d + .03) };
  o.wake = go;
  // 딸깍: 이끝이 스치는 '딸'과 바닥에 앉는 '깍'. w는 무게, n은 이어서 맞춘 횟수라 뒤로 갈수록 맑아진다
  o.fit = (w = .4, n = 0) => { if (!go()) return; const k = 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, n)] / 12) * (1.25 - .5 * w); nz(.012, .5, 5200, 0, .8); tone(3400 * k, .03, .1); const a = .034; nz(.02, .9, 3000 - 1200 * w, a, .7); nz(.05, .4, 700, a, .8); tone(250 - 90 * w, .09, .6, a, 95); [2093, 3322, 5274, 7040].forEach((f, i) => tone(f * k, .22 - i * .04, .11 / (i + 1), a)) };
  o.tap = (w = .3) => { if (!go()) return; nz(.016, .35, 2600, 0, .8); tone(330 - 120 * w, .05, .3, 0, 130); tone(2700, .05, .05) };
  o.slip = p => { if (!go()) return; nz(.007, .16, 4200 + p * 1500, 0, 2); tone(2300 + p * 500, .014, .05) };
  o.pick = () => { if (!go()) return; nz(.01, .16, 5200); tone(1900, .04, .05) };
  o.turn = p => { if (!go()) return; nz(.022, .1 + p * .14, 1300 + p * 1700, 0, 3) };
  o.lock = () => { if (!go()) return; nz(.018, .7, 2400); tone(170, .08, .5, 0, 80); tone(1480, .16, .1); tone(2220, .12, .05) };
  o.num = i => { if (!go()) return; nz(.009, .32, 3000 + i * 260, 0, 1.4); tone(720 + i * 60, .03, .13); tone(2650 + i * 210, .035, .04) };
  o.carry = i => { if (!go()) return; nz(.02, .5, 1900, 0, 1.2); tone(1046 * 2 ** ([0, 4, 7, 12, 16][i] / 12), .28, .15); tone(180, .06, .3, 0, 90) };
  o.ratchet = p => { if (!go()) return; nz(.012, .45, 2100 + p * 900, 0, 1.6); tone(500 + p * 260, .03, .16) };
  o.stop = () => { if (!go()) return; nz(.03, .8, 1500, 0, .8); tone(140, .13, .6, 0, 65); [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 1.1 - i * .15, .09, .1 + i * .075)) };
  o.done = () => { if (!go()) return; [523, 659, 784].forEach((f, i) => { tone(f, .5, .1, i * .07); tone(f * 2, .35, .04, i * .07) }) };
  o.fan = s => { if (!ac) return; if (!fan) { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = nb; b.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; g.gain.value = 0; b.connect(f).connect(g).connect(out); b.start(); fan = { f, g } } const t = ac.currentTime; fan.g.gain.setTargetAtTime(o.on ? Math.min(1, s) * .085 : 0, t, .06); fan.f.frequency.setTargetAtTime(260 + 900 * Math.min(1.4, s), t, .06) };
  return o;
})();
