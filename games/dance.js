// 춤추는 졸라맨. 관절 각도를 박자로 정하고, 다리는 발 자리에서 거꾸로 푼다
(() => {
  const { sin, cos, PI, abs, max, min, sqrt, acos, atan2, floor } = Math, S = t => sin(PI * t), hop = t => abs(S(t)), ez = u => u * u * (3 - 2 * u);
  // 자세: 골반 x·y, 몸통 기울기, 고개, 왼팔 위·아래, 오른팔 위·아래(0 아래, 90 옆, 180 위), 왼발 x·y, 오른발 x·y, 도는 각
  const MV = [
    t => { const a = S(t), h = hop(t); return [a * 5, 42 - h * 5, a * 5, -a * 9, 40 + 25 * a, 125 + 25 * a, 40 - 25 * a, 125 - 25 * a, -13, max(0, a) * 7, 13, max(0, -a) * 7, 0] }, // 까딱까딱
    t => { const w = k => sin(PI * t * .75 - k * .95); return [w(1.6) * 4, 43 - abs(w(1.6)) * 3, w(1.6) * 5, w(1.4) * 10, 90 + 24 * w(.8), 90 + 40 * w(0), 90 - 24 * w(2.4), 90 - 40 * w(3.2), -14, 0, 14, 0, 0] }, // 팔 물결
    t => { const a = S(t), u = max(0, a), v = max(0, -a); return [0, 41 + hop(t) * 5, 5, hop(t) * 8, 30 - 55 * a, 115 - 40 * a, 30 + 55 * a, 115 + 40 * a, -8 + 13 * u, 24 * u, 8 - 13 * v, 24 * v, 0] }, // 제자리 뛰기
    t => { const a = S(t / 2), p = ez((a + 1) / 2), h = hop(t); return [-8 + 16 * p, 42 - 4 * h, -9 + 18 * p, 8 - 20 * p, 45, 135, -25 + 170 * p, -35 + 185 * p, -17, 0, 17, 5 * p * h, 0] }, // 찌르기
    t => { const a = S(t); return [a * 8, 36 + 3 * hop(t + .5), -a * 11, a * 8, 62 + a * 20, 150 + a * 14, 62 - a * 20, 150 - a * 14, -12 + a * 4, 0, 12 + a * 4, 0, 0] }, // 비틀기
    t => { const u = t % 2 / 2, j = u > .3 && u < .85 ? sin((u - .3) / .55 * PI) : 0, c = u < .3 ? sin(u / .3 * PI) : 0; return [0, 43 - 14 * c + 24 * j, 0, 0, 20 + 125 * j - 15 * c, 30 + 125 * j, 20 + 125 * j - 15 * c, 30 + 125 * j, -11 - 17 * j, 25 * j, 11 + 17 * j, 25 * j, 0] }, // 폴짝
    t => { const a = S(t); return [-a * 8, 41 - 3 * hop(t + .5), a * 3, a * 5, 52 * a, 58 * a, -52 * a, -58 * a, -12, 0, 12, 0, 0] }, // 두 팔 흔들기
    t => { const u = t % 4 / 4, r = ez(min(1, u / .6)) * 2 * PI, h = hop(t); return [0, 43 - 3 * h, 0, 0, 100 + 15 * h, 160, 100 + 15 * h, 160, -7, 0, 9, u < .6 ? 9 : 4 * h, r] }]; // 한 바퀴
  const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e };
  const L1 = 22.5, L2 = 23, knee = (hx, hy, fx, fy, s) => { const dx = fx - hx, dy = fy - hy, L = min(sqrt(dx * dx + dy * dy), L1 + L2 - .3), a = acos((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L)), b = atan2(dy, dx) + a * s; return [hx + cos(b) * L1, hy + sin(b) * L1] };
  const mk = (mir, seed) => {
    const g = el('svg', { class: 'dan', viewBox: '-46 -122 92 126', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, document.createDocumentFragment());
    const sh = el('ellipse', { cy: 0, ry: 2.6, fill: 'currentColor', stroke: 'none', opacity: .22 }, g), ln = [0, 1, 2, 3, 4].map(() => el('path', {}, g)), hd = el('circle', { r: 13, fill: 'var(--bg)', 'stroke-width': 5 }, g), ey = [0, 1].map(() => el('circle', { r: 1.9, fill: 'currentColor', stroke: 'none' }, g)), mo = el('path', { 'stroke-width': 2.4 }, g);
    const D = { g, i: seed, from: null, t0: 0, jump: -9 }; g.addEventListener('click', () => { D.jump = now; next(D) });
    const next = D.next = () => { D.from = D.p; D.t0 = now; let n; do n = floor(Math.random() * MV.length); while (n === D.i); D.i = n };
    D.draw = () => {
      const q = MV[D.i](now), k = D.from ? min(1, (now - D.t0) / .9) : 1, p = D.p = q.map((v, i) => k < 1 ? D.from[i] + (v - D.from[i]) * ez(k) : v); if (k >= 1) D.from = null;
      const j = (now - D.jump) / 1.3, up = j < 1 ? sin(j * PI) * 26 : 0, c = cos(p[12]) * mir, f = (x, y) => (x * c).toFixed(1) + ' ' + (-y - up).toFixed(1), R = PI / 180, le = p[2] * R, hx = p[0], hy = p[1], sx = hx + sin(le) * 33, sy = hy + cos(le) * 33;
      ln[0].setAttribute('d', `M${f(hx, hy)}L${f(sx, sy + 3)}`);
      for (const s of [-1, 1]) {
        const a = p[s < 0 ? 4 : 6] * R, b = p[s < 0 ? 5 : 7] * R, ex = sx + s * sin(a) * 16, ey = sy - 1 - cos(a) * 16, X = ex + s * sin(b) * 17, Y = ey - cos(b) * 17; ln[s < 0 ? 1 : 2].setAttribute('d', `M${f(sx, sy - 1)}L${f(ex, ey)}L${f(X, Y)}`);
        const fx = p[s < 0 ? 8 : 10], fy = p[s < 0 ? 9 : 11] + 3, [kx, ky] = knee(hx, hy, fx, fy, s); ln[s < 0 ? 3 : 4].setAttribute('d', `M${f(hx, hy)}L${f(kx, ky)}L${f(fx, fy)}l${(s * 5 * c).toFixed(1)} 0`) }
      const ha = le + p[3] * R, cx = sx + sin(ha) * 18, cy = sy + cos(ha) * 18, bk = cos(p[12]) < .3 ? 0 : 1, at = (x, y) => [(cx + x * cos(ha) + y * sin(ha)) * c, -(cy - x * sin(ha) + y * cos(ha)) - up];
      hd.setAttribute('cx', cx * c); hd.setAttribute('cy', -cy - up); ey.forEach((e, i) => { const [x, y] = at(i ? 4.6 : -4.6, 2.5); e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('opacity', bk) });
      const m = [at(-4.5, -4), at(0, -8), at(4.5, -4)].map(v => v.map(n => n.toFixed(1)).join(' ')); mo.setAttribute('d', `M${m[0]}Q${m[1]} ${m[2]}`); mo.setAttribute('opacity', bk);
      const air = max(0, min(p[9], p[11])) + up; sh.setAttribute('cx', hx * c); sh.setAttribute('rx', max(9, 24 - air * .35)) };
    return D };
  let now = 0; const A = mk(1, 0), B = mk(-1, 0), C = mk(1, 0), DS = [A, B, C], bar = document.querySelector('.hd');
  A.g.style.left = B.g.style.right = 'max(12px, calc((var(--side) - 190px) / 2))'; document.body.append(A.g, B.g); bar && bar.append(C.g);
  const still = matchMedia('(prefers-reduced-motion:reduce)'), wide = matchMedia('(min-width:1000px)'); let last = 0, bt = 0; now = .35; DS.forEach(d => d.draw());
  // 여덟 박마다 다른 춤으로. 양쪽은 같은 춤을 마주 보고 춘다
  const loop = t => { requestAnimationFrame(loop); const dt = min(.05, (t - last) / 1000); last = t; if (still.matches) return; now += dt * 1.95; if (floor(now / 8) !== bt) { bt = floor(now / 8); A.next(); B.from = B.p; B.t0 = now; B.i = A.i; C.next() } if (wide.matches) { A.draw(); B.draw() } else C.draw() };
  requestAnimationFrame(loop); window.DANCE = { MV, DS, set: (n, t) => { now = t; DS.forEach(d => { d.i = n; d.from = null; d.jump = -9; d.draw() }) } }
})();
