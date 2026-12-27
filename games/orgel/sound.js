// 빗살 소리: 한쪽이 물린 쇠막대의 배음을 직접 더해 만든다
const SN = (() => {
  let ac, out, dry, on = 1, vol; const buf = [], live = [];
  const init = () => {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const sr = ac.sampleRate; vol = ac.createGain(); vol.gain.value = on; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -12; cp.ratio.value = 4; vol.connect(cp); cp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = .42; out.connect(vol); dry = ac.createGain(); dry.connect(vol); // 나무 상자와 방의 울림
    const n = sr * 1.7 | 0, b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += ((Math.random() * 2 - 1) - y) * .45; d[i] = y * (t < .05 ? 1.1 * Math.exp(-t * 38) : 0) + y * .3 * Math.exp(-t * 3.6) } } const cv = ac.createConvolver(), g = ac.createGain(); cv.buffer = b; g.gain.value = .55; out.connect(cv); cv.connect(g); g.connect(vol);
  };
  const tone = i => {
    if (buf[i]) return buf[i]; const sr = ac.sampleRate, m = midi(NM[i]) + 12, f = 440 * 2 ** ((m - 69) / 12), k = i / 29, T = 1.15 - .72 * k, n = sr * Math.min(4, T * 5) | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), W = 2 * Math.PI / sr, amp = .5 - .2 * k;
    for (const [r, a, t] of [[1, 1, T], [1.0016, .22, T * 1.3], [2.003, .07 * (1 - k), T * .4], [6.267, .2 * (1 - .75 * k), .085], [17.55, .07 * (1 - k), .022]]) { if (f * r > sr * .45) continue; const w = W * f * r; for (let j = 0, e = 1, q = Math.exp(-1 / (sr * t)); j < n && e > .0004; j++, e *= q) d[j] += Math.sin(w * j) * a * e * amp }
    for (let j = 0; j < sr * .004; j++) d[j] = d[j] * Math.min(1, j / (sr * .0006)) + (Math.random() - .5) * .1 * (1 - j / (sr * .004)); return buf[i] = b };
  const play = (b, to, g, when = 0, rate = 1) => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(to); s.start(ac.currentTime + when); return { s, v } };
  let hit; const nz = (len, lp, g, when = 0) => { if (!ac) return; if (!hit) { hit = ac.createBuffer(1, ac.sampleRate * .2 | 0, ac.sampleRate); const d = hit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + when; s.buffer = hit; f.type = 'bandpass'; f.frequency.value = lp; f.Q.value = 1.1; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(f); f.connect(v); v.connect(dry); s.start(t, Math.random() * .08); s.stop(t + len + .02) };
  return {
    wake() { init(); ac.state !== 'running' && ac.resume() }, get ok() { return ac && ac.state === 'running' }, get ac() { return ac },
    warm(H) { if (!ac) return; let m = 0; H.forEach(x => m |= x); let i = 0; const f = () => { while (i < 30 && (buf[i] || !(m >> i & 1))) i++; if (i < 30) { tone(i++); setTimeout(f, 0) } }; f() },
    note(i, g = 1, when = 0) { if (!ac) return; const o = live[i], t = ac.currentTime + when; if (o) { o.v.gain.setTargetAtTime(0, t, .006); try { o.s.stop(t + .05) } catch (e) { } } live[i] = play(tone(i), out, g, when) },
    punch() { nz(.05, 900, .5); nz(.03, 3200, .22, .006) }, tape() { nz(.09, 2600, .12) }, tick(w) { nz(.012, 3400, .02, w) }, slide(k) { nz(.1, 1500, .02 * k) },
    set(v) { on = v; vol && vol.gain.setTargetAtTime(v, ac.currentTime, .02) } };
})();
addEventListener('visibilitychange', () => { const a = SN.ac; a && (document.hidden ? a.suspend() : a.resume()) });
