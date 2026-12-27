// 음량 조절 공용 부품. 게임이 만드는 소리는 모두 이 손잡이를 거쳐 나간다. 게임마다 따로 기억한다
const VOL = (() => {
  const key = 'vol.' + location.pathname.split('/').filter(Boolean).pop(), G = [], F = []; let v = 1, had = 0;
  try { const s = localStorage.getItem(key); if (s !== null && isFinite(s)) { v = Math.min(1, Math.max(0, +s)); had = 1 } } catch (e) { }
  const W = s => typeof trs === 'function' ? trs(s) : s;
  const gain = () => v ** 1.6;
  for (const k of ['AudioContext', 'webkitAudioContext']) { const C = window[k]; if (C) window[k] = class extends C { constructor(o) { super(o); const m = this.createGain(); m.gain.value = gain(); m.connect(this.destination); Object.defineProperty(this, 'destination', { value: m }); G.push(m) } } }
  const o = { get v() { return v }, on: f => F.push(f), set(n, end) { v = Math.min(1, Math.max(0, n)); try { localStorage.setItem(key, v) } catch (e) { } G.forEach(m => m.gain.setTargetAtTime(gain(), m.context.currentTime, .015)); F.forEach(f => f(v, end)) },
    // 예전에 소리를 꺼 둔 사람은 꺼진 채로 시작한다
    old(off) { if (off && !had) o.set(0) },
    button(b, bg = '#fff', ink = '#152a3d', acc = '#c23a2b') {
      const p = document.createElement('div'), r = document.createElement('input'), t = document.createElement('span'); p.hidden = true; p.style.cssText = `position:fixed;z-index:60;align-items:center;gap:12px;height:52px;width:230px;padding:0 16px;border-radius:6px;background:${bg};color:${ink};box-shadow:0 4px 16px rgba(0,0,0,.4);font-size:15px`; r.type = 'range'; r.min = 0; r.max = 100; r.step = 5; r.setAttribute('aria-label', W('음량')); r.style.cssText = `flex:1;min-width:0;height:44px;margin:0;accent-color:${acc};cursor:pointer`; t.style.cssText = 'width:2em;text-align:right;font-variant-numeric:tabular-nums'; p.append(r, t); document.body.append(p);
      const ui = () => { r.value = Math.round(v * 100); t.textContent = r.value; b.textContent = v ? W('소리') : W('소리 끔'); b.setAttribute('aria-label', W('음량') + ' ' + r.value) }, open = n => { p.hidden = !n; p.style.display = n ? 'flex' : 'none'; b.setAttribute('aria-expanded', !!n); if (!n) return; const q = b.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(innerWidth - 238, q.left + q.width / 2 - 115)) + 'px'; p.style.top = (q.top > innerHeight / 2 ? q.top - 60 : q.bottom + 8) + 'px'; r.focus({ preventScroll: true }) };
      b.removeAttribute('aria-pressed'); r.oninput = () => o.set(r.value / 100); r.onchange = () => o.set(r.value / 100, 1); b.onclick = () => open(p.hidden); p.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Enter') { open(0); b.focus() } }); addEventListener('pointerdown', e => p.hidden || p.contains(e.target) || b.contains(e.target) || open(0), { capture: true }); addEventListener('resize', () => open(0)); F.push(ui); ui(); open(0) } };
  for (const t of ['input', 'change']) addEventListener(t, e => e.target.matches?.('[data-vol]') && o.set(e.target.value / 100, t === 'change'));
  return o;
})();
