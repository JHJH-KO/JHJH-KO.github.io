// 시계 기구 설계와 동역학. 화면의 부품 모양과 움직임이 모두 여기 치수에서 나온다. 길이 mm, 각 rad, 힘은 SI
const MECH = (() => {
  const PI = Math.PI, TAU = PI * 2, D = PI / 180, rot = (p, a, c = [0, 0]) => { const x = p[0] - c[0], y = p[1] - c[1], C = Math.cos(a), S = Math.sin(a); return [c[0] + x * C - y * S, c[1] + x * S + y * C] };
  // 사이클로이드 이. 피치원 안쪽은 방사선, 바깥쪽은 상대 피치원의 절반인 원을 굴린 에피사이클로이드
  function gear(z, m, zm, o = {}) {
    const R = z * m / 2, r = zm * m / 4, h = (o.th || 1.5) / z, ra = R + (o.add || 1.3) * m, ri = R - (o.ded || 1.55) * m, F = [], s = TAU / z, p = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60 * 1.2 * PI * r / R, x = (R + r) * Math.cos(t) - r * Math.cos((R + r) / r * t), y = (R + r) * Math.sin(t) - r * Math.sin((R + r) / r * t), q = Math.hypot(x, y), a = Math.atan2(y, x); if (q > ra || h - a < .035 / z) break; F.push([q, h - a]) }
    const n = o.n || 6, f = []; for (let i = 0; i <= n; i++) f.push(F[Math.round(i / n * (F.length - 1))]); const e = f[f.length - 1], g = m * .3;
    for (let i = 0; i < z; i++) {
      const a = i * s, q = (d, b) => p.push([Math.cos(a + b) * d, Math.sin(a + b) * d]); if (o.cut && i > 3 && i < 4 + o.cut) { q(ri, -s * .3); q(ri + m * .35 * (i % 2 + .3), 0); q(ri, s * .3); continue }
      q(ri, -h - g / ri); q(ri + g, -h); for (const [d, b] of f) q(d, -b); q(e[0] + e[0] * e[1] * .45, 0); for (const [d, b] of [...f].reverse()) q(d, b); q(ri + g, h); q(ri, h + g / ri);
    }
    return p;
  }
  // 원점 둘레로 도는 점이 선분에 닿는 각
  function hitA(v, a, b, sg) {
    const R2 = v[0] * v[0] + v[1] * v[1], dx = b[0] - a[0], dy = b[1] - a[1], A = dx * dx + dy * dy, B = a[0] * dx + a[1] * dy, C = a[0] * a[0] + a[1] * a[1] - R2, q = B * B - A * C, o = []; if (q < 0 || !A) return o;
    for (const s of [-1, 1]) { const t = (-B + s * Math.sqrt(q)) / A; if (t >= -1e-9 && t <= 1 + 1e-9) { let d = sg * (Math.atan2(a[1] + dy * t, a[0] + dx * t) - Math.atan2(v[1], v[0])); d = ((d + PI) % TAU + TAU) % TAU - PI; o.push(d) } } return o;
  }
  // 다각형 M을 원점 둘레 sg 방향으로 돌릴 때 S에 처음 닿는 각. lo보다 큰 것만
  function first(M, S, sg, lo, hi) {
    let b = Infinity; const go = (P, Q, s) => { for (const v of P) for (let i = 0; i < Q.length; i++) for (const d of hitA(v, Q[i], Q[(i + 1) % Q.length], s)) if (d > lo && d < b && d < hi) b = d }; go(M, S, sg); go(S, M, -sg); return b;
  }
  const inside = (p, P) => { let c = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c ^= 1; return c };
  const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0 };
  const hits = (P, Q) => { for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) if (cross(P[i], P[(i + 1) % P.length], Q[j], Q[(j + 1) % Q.length])) return 1; return inside(P[0], Q) || inside(Q[0], P) };

  // ---------- 스위스 레버 탈진기. 이스케이프 휠 축이 원점, 앙크 축이 (0, d), 휠은 시계 방향
  const E = { z: 15, R: 2.1, lk: 3.5 * D, end: 5 * D, bank: 5.6 * D, tooth: 3.5 * D, stone: 6 * D, heel: 3 * D, draw: .13, lam: 26 * D };
  E.d = E.R / Math.cos(30 * D); E.arm = E.R * Math.tan(30 * D); E.Rh = E.R + E.heel * E.arm; const C0 = [0, E.d], pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  // 클럽 투스: 앞 모서리에서 잠기고, 뒤로 갈수록 높아지는 윗면이 앙크를 민다. 각 0이 앞 모서리
  const w1 = (a, r) => pol(r, a); E.club = [w1(3.2 * D, E.R - .3), w1(0, E.R), w1(E.tooth, E.Rh), w1(4.3 * D, E.Rh - .05), w1(6.4 * D, E.R - .2), w1(9.4 * D, E.R - .44), w1(14 * D, E.R - .62), w1(5.2 * D, E.R - .62)];
  function stone(sd, tilt) {
    const c = 90 * D + sd * 30 * D, L = rot(pol(E.R, c + E.stone / 2), -sd * E.lk, C0), O = rot(pol(E.Rh, c - E.stone / 2), sd * E.end, C0), dir = c + tilt, u = pol(.95, dir); return [L, O, [O[0] + u[0], O[1] + u[1]], [L[0] + u[0], L[1] + u[1]]];
  }
  const touch = (S, f) => first([E.club.find((v, i) => i === 1), ...E.club.filter((v, i) => i !== 1)], S.map(p => rot(p, f, C0)), -1, -.35, .5);
  // 잠금면 기울기를 드로 값에 맞춘다
  const base = sd => -(90 * D + sd * 30 * D); const at = (S, sd, f) => { const M = E.club.map(p => rot(p, -base(sd) + .2)); return first(M, S.map(p => rot(p, f, C0)), -1, 0, .9) };
  E.st = {}; for (const sd of [1, -1]) { let a = -.7, b = .7; const g = t => { const S = stone(sd, t), f = sd * (E.lk + E.bank) / 2; return (at(S, sd, f + sd * .004) - at(S, sd, f - sd * .004)) / .008 }; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; g(c) > E.draw ? a = c : b = c } E.st[sd] = stone(sd, (a + b) / 2) }
  // 앙크 각마다 휠이 갈 수 있는 한계각
  const N = 480, F0 = -7 * D, F1 = 7 * D; E.map = {}; for (const sd of [1, -1]) { const t = new Float64Array(N + 1); for (let i = 0; i <= N; i++) t[i] = at(E.st[sd], sd, F0 + (F1 - F0) * i / N); E.map[sd] = t }
  const lim = (sd, f) => { const x = Math.min(N - .001, Math.max(0, (f - F0) / (F1 - F0) * N)), i = x | 0, t = E.map[sd], a = t[i], b = t[i + 1]; return a === Infinity || b === Infinity ? Infinity : a + (b - a) * (x - i) };
  const slope = (sd, f) => { const e = .0006, a = lim(sd, f - e), b = lim(sd, f + e), c = lim(sd, f); return a < Infinity && b < Infinity ? (b - a) / (2 * e) : a < Infinity ? (c - a) / e : b < Infinity ? (b - c) / e : 0 };
  // ---------- 포크와 롤러
  E.pb = 3.845; { let lo = .1, hi = 1.5; for (let i = 0; i < 60; i++) { const r = (lo + hi) / 2, L = Math.hypot(E.pb - r * Math.cos(E.lam), r * Math.sin(E.lam)), a = Math.asin(r * Math.sin(E.lam) / L); a > E.end - .2 * D ? hi = r : lo = r } E.rp = (lo + hi) / 2 }
  E.pin = .13; E.play = .012; E.horn = Math.hypot(E.pb - E.rp * Math.cos(E.lam), E.rp * Math.sin(E.lam)); E.roll = E.rp - E.pin - .1; E.gd = 4.6 * D; { let a = 3, b = E.pb; for (let i = 0; i < 50; i++) { const G = (a + b) / 2; Math.hypot(G * Math.sin(E.gd), E.pb - G * Math.cos(E.gd)) > E.roll ? a = G : b = G } E.dart = a }
  // 화면과 검사에 같이 쓰는 외곽선. 앙크는 자기 축이 원점이고 포크가 +y
  E.lever = (() => { const s = E.pin + E.play, h = E.horn, side = (sd, o) => { const [L, O, , T] = E.st[sd].map(p => [p[0] - C0[0], p[1] - C0[1]]), u = [(T[0] - L[0]), (T[1] - L[1])], l = Math.hypot(O[0] - L[0], O[1] - L[1]), n = [(O[0] - L[0]) / l, (O[1] - L[1]) / l], q = (P, k, m) => [P[0] + u[0] * k + n[0] * m, P[1] + u[1] * k + n[1] * m]; return o.map(([p, k, m]) => q(p ? O : L, k, m)) }; return [[.13, .42], [.11, 2.3], [.4, 2.72], [.42, h - .06], [s + .07, h - .02], [s, h - .1], [s, 2.98], [-s, 2.98], [-s, h - .1], [-s - .07, h - .02], [-.42, h - .06], [-.4, 2.72], [-.11, 2.3], [-.13, .42], ...side(1, [[1, 1.06, .15], [0, 1.06, -.15], [0, .5, -.15], [1, .5, .15]]), [-.55, -.06], [-.25, -.16], [0, -.19], [.25, -.16], [.55, -.06], ...side(-1, [[0, .5, -.15], [1, .5, .15], [1, 1.06, .15], [0, 1.06, -.15]])] })();
  E.dartP = [[.1, 2.2], [.08, E.dart - .2], [0, E.dart], [-.08, E.dart - .2], [-.1, 2.2]];
  E.rollP = (() => { const p = [], c = E.roll + .06, b = .27; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; let x = E.roll * Math.cos(a), y = E.roll * Math.sin(a); const d = Math.hypot(x, y + c); if (d < b) { x = x * b / d; y = -c + (y + c) * b / d } p.push([x, y]) } return p })();
  E.wheel = (() => { const p = []; for (let i = 0; i < 15; i++) for (const k of [7, 0, 1, 2, 3, 4, 5, 6]) p.push(rot(E.club[k], i * 24 * D)); return p })();
  const pinA = q => [Math.atan2(E.rp * Math.sin(-q), E.pb - E.rp * Math.cos(q)), Math.hypot(E.rp * Math.sin(q), E.pb - E.rp * Math.cos(q))];

  const WH = { th: 1.5, add: 1.35, ded: 1.55 }, PN = { th: 1.25, add: .7, ded: 1.75 }; E.a0 = [120 * D + .2, 60 * D + .2];
  // ---------- 움직임
  const I = 1.4e-9, K = I * (5 * PI) ** 2 * (1 + 52 / 86400), Je = 2.8e-11, Jl = 1.1e-11, NTR = 4800, MU = .11;
  class Sim {
    constructor() { this.q = 0; this.v = 0; this.f = E.bank; this.g = 0; this.t = 0; this.w = 0; this.amp = 0; this.pk = 0; this.ev = []; this.T = 0; this.Q = 260; this.rk = 1; this.off = 0; this.idle = 0; this.t = this.lim()[0]; }
    lim() { let b = Infinity, s = 1; const pit = 24 * D; for (const sd of [1, -1]) { const L = lim(sd, this.f); if (L === Infinity) continue; const o = L + (sd < 0 ? 12 * D : 0), n = Math.ceil((this.t - 1.2 * D - o) / pit), x = o + n * pit; if (x < b) { b = x; s = sd } } return [b, s] }
    zone() { return Math.abs(this.q) < E.lam + 5 * D }
    step(dt) {
      let t = dt; while (t > 0) {
        if (!this.zone() && Math.abs(this.f) >= E.gd && Math.abs(this.w) < 1 && this.set) { const h = Math.min(t, 2e-4); this.bal(h, 0); t -= h } else { const h = Math.min(t, 5e-6); this.fine(h); t -= h }
      }
    }
    bal(h, M) {
      const c = Math.sqrt(K * I) / this.Q; this.v += h * (-K * this.rk * (this.q - this.off) - c * this.v + M - (this.br || 0) * Math.tanh(this.v * 4)) / I; const p = this.q; this.q += h * this.v;
      if (this.v * this.pv < 0) { this.amp = Math.abs(this.q - this.off); this.nb = (this.nb || 0) + 1 } this.pv = this.v; this.idle = Math.abs(this.v) < .4 && Math.abs(this.q) < .6 ? this.idle + h : 0; void p;
    }
    fine(h) {
      const [L, sd] = this.lim(); let Me = this.T, Ml = 0, Mb = 0; const pe = this.t - L;
      if (pe > 0) { const kc = 9e-3, l = Math.max(0, kc * pe + 6e-7 * (this.w - slope(sd, this.f) * this.g)), s = slope(sd, this.f); Me -= l; Ml += l * s; const ar = E.arm / E.R; Ml -= MU * l * ar * Math.tanh(this.g * 3); if (!this.set && l > this.T * .5) { this.set = 1; this.ev.push([2, sd]) } } else if (pe < -1.2 * D * .5) this.set = 0;
      if (Math.abs(this.f) > E.bank) Ml -= 4e-2 * (this.f - Math.sign(this.f) * E.bank) + 2e-7 * this.g;
      const [a, r] = pinA(this.q); if (Math.abs(this.q) < E.lam + 14 * D && r > E.pb - E.rp - .1 && r < E.horn + .02) { const d = (a - this.f) * r, e = Math.abs(d) - E.play; if (e > 0 && Math.abs(d) < .4) { const s = Math.sign(d), da = (pinA(this.q + 1e-4)[0] - pinA(this.q - 1e-4)[0]) / 2e-4, n = Math.max(0, 2.6e-2 * e / r + 4e-7 * s * (da * this.v - this.g)); Ml += s * n; Mb -= s * n * da + MU * n * .12 * Math.tanh(this.v); if (!this.un && Math.abs(this.f) > E.lk) { this.un = 1; this.ev.push([1, sd]) } } } else this.un = 0;
      if (!this.zone() && Math.abs(this.f) < E.gd && this.q * this.f !== 0) { const s = Math.sign(this.q) * -1; Ml += 4e-2 * (s * E.gd - this.f) }
      this.w += h * Me / Je; if (this.w < 0) this.w *= .5; this.t += h * this.w; this.g += h * Ml / Jl; this.f += h * this.g; this.bal(h, Mb);
    }
  }
  return { gear, first, hits, inside, rot, E, lim, slope, pinA, Sim, D, K, I, NTR, WH, PN, C0 };
})();
if (typeof module !== 'undefined') module.exports = MECH;
