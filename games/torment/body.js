// 괴물의 몸. 근육 덩어리를 부드럽게 이어 붙인 거리장에서 살갗을 뽑는다. 모든 뼈는 쉬는 자세에서 회전이 0이다
const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0, w = 1) => new T.Quaternion(x, y, z, w);
const LOW = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const HY = .08;
// 뼈. j 관절 자리, e 끝, p 부모, c 충돌 캡슐, lo/hi 관절이 꺾이는 한계(부모 기준 회전벡터), m 무게
const BN = [], id = {};
const bone = (n, p, j, e, c, m, lo, hi) => { id[n] = BN.length; BN.push({ n, p: p === null ? -1 : id[p], j: V(...j), e: V(...e), c: [V(...c[0]), V(...c[1]), c[2]], m, lo, hi }) };
bone('pel', null, [0, 1.95, 0], [0, 2.18, 0], [[-.14, 1.95, 0], [.14, 1.95, 0], .25], 80, [-9, -9, -9], [9, 9, 9]);
bone('abd', 'pel', [0, 2.18, 0], [0, 2.55, -.02], [[0, 2.24, .03], [0, 2.48, .03], .25], 60, [-.5, -.45, -.4], [.7, .45, .4]);
bone('che', 'abd', [0, 2.55, -.02], [0, 3.28, -.02], [[-.2, 2.92, 0], [.2, 2.92, 0], .34], 130, [-.4, -.4, -.3], [.55, .4, .3]);
bone('nek', 'che', [0, 3.28, -.02], [0, 3.56, .04], [[0, 3.32, 0], [0, 3.5, .03], .15], 14, [-.4, -.5, -.35], [.5, .5, .35]);
bone('hed', 'nek', [0, 3.56, .04], [0, 4.05, .1], [[0, 3.74, .1], [0, 3.9, .08], .2], 26, [-.45, -.7, -.35], [.5, .7, .35]);
for (const [S, s] of [['L', 1], ['R', -1]]) {
  const X = a => [a[0] * s, a[1], a[2]], zz = (a, b) => s > 0 ? [a, b] : [-b, -a], B = (n, p, j, e, c, m, x, y, z) => { const Y = zz(...y), Z = zz(...z); bone(n + S, p === 'che' || p === 'pel' ? p : p + S, X(j), X(e), [X(c[0]), X(c[1]), c[2]], m, [x[0], Y[0], Z[0]], [x[1], Y[1], Z[1]]) };
  B('ua', 'che', [.56, 3.12, -.03], [.98, 2.42, -.05], [[.62, 3.02, -.03], [.92, 2.52, -.04], .13], 26, [-2.7, 1], [-1, 1], [-.55, 1.7]);
  B('fa', 'ua', [.98, 2.42, -.05], [1.33, 1.78, .06], [[1.02, 2.35, -.04], [1.28, 1.87, .04], .1], 18, [-2.3, .05], [-.5, .5], [-.2, .2]);
  B('ha', 'fa', [1.33, 1.78, .06], [1.53, 1.28, .1], [[1.39, 1.66, .08], [1.5, 1.4, .1], .095], 9, [-.7, .7], [-.4, .4], [-.7, .7]);
  B('th', 'pel', [.24, 1.88, 0], [.34, 1.02, .05], [[.26, 1.74, .01], [.33, 1.14, .04], .165], 48, [-2, .5], [-.5, .5], [-.25, .8]);
  B('sh', 'th', [.34, 1.02, .05], [.4, .22, -.04], [[.35, .92, .02], [.39, .32, -.03], .11], 26, [0, 2.4], [-.1, .1], [-.08, .08]);
  B('fo', 'sh', [.4, .22, -.04], [.47, .06, .46], [[.4, .1, -.07], [.46, .085, .34], .085], 9, [-.7, .6], [-.3, .3], [-.3, .3]);
}
const NP = BN.length, LONG = ['abd', 'uaL', 'faL', 'thL', 'shL', 'uaR', 'faR', 'thR', 'shR', 'nek'], SPL = {};
LONG.forEach((n, i) => { SPL[id[n]] = NP + i }); const VB = NP + LONG.length, vis = {}; ['jaw', 'brL', 'brR', 'coL', 'coR', 'f1L', 'f2L', 'tbL', 'f1R', 'f2R', 'tbR'].forEach((n, i) => vis[n] = VB + i); const NB = VB + 11;
BN.forEach((b, i) => { b.i = i; b.k = b.c[0].clone().lerp(b.c[1], .5); b.len = b.j.distanceTo(b.e); b.d = b.e.clone().sub(b.j).normalize(); b.L = b.p < 0 ? 0 : BN[b.p].L + BN[b.p].j.distanceTo(b.j); b.kids = [] }); BN.forEach(b => b.p >= 0 && BN[b.p].kids.push(b.i));
const under = (() => { const c = BN.map(b => { const s = new Set([b.i]); const f = i => BN[i].kids.forEach(k => { s.add(k); f(k) }); f(b.i); return s }); return (b, i) => c[b].has(i) })();

// 살덩이: 뼈, 시작, 끝, 굵기 둘, 섞임. 오른쪽(x>0)만 적고 반대쪽은 거울로 읽는다
const PB = [], PH = [], pr = (L, b, a, c, r0, r1, k = .08) => { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; L.push({ b, a, d, dd: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, r0, r1, k }) }, s1 = (L, b, a, r, k) => pr(L, b, a, a, r, r, k);
{
  const p = (b, ...a) => pr(PB, id[b], ...a), s = (b, ...a) => s1(PB, id[b], ...a);
  p('pel', [0, 1.95, 0], [.16, 1.95, 0], .26, .25, .1); s('pel', [.17, 1.88, -.15], .2, .08); p('pel', [.02, 2.1, .1], [.2, 2.02, .1], .16, .13);
  p('abd', [0, 2.12, .01], [0, 2.52, .01], .27, .3, .12); s('abd', [0, 2.3, .14], .2, .12); for (const y of [2.2, 2.36, 2.52]) s('abd', [.085, y, .275 + (y - 2.2) * .06], .075, .045); p('abd', [.26, 2.2, .06], [.32, 2.5, .06], .09, .08, .07); p('abd', [.1, 2.2, -.2], [.1, 2.6, -.2], .11, .12, .08);
  p('che', [0, 2.85, 0], [.25, 2.85, 0], .37, .34, .12); p('che', [0, 3.08, -.03], [.34, 3.1, -.03], .27, .25, .1); p('che', [.09, 2.88, .25], [.36, 3, .18], .165, .14, .05); p('che', [.44, 2.82, -.08], [.3, 2.42, -.06], .17, .08, .09); p('che', [.17, 3.27, -.1], [.52, 3.17, -.06], .125, .12, .09); s('che', [.27, 2.98, -.26], .17, .08); for (let i = 0; i < 3; i++) p('che', [.33, 2.68 - i * .09, .16], [.24, 2.62 - i * .09, .25], .05, .035, .04);
  p('nek', [0, 3.2, -.03], [0, 3.6, .05], .215, .185, .08); p('nek', [.05, 3.26, .13], [.15, 3.56, .04], .045, .05, .05);
  p('uaL', [.56, 3.13, -.02], [.74, 2.88, -.03], .235, .185, .12); p('uaL', [.6, 3.05, -.03], [.98, 2.42, -.05], .165, .135, .1); p('uaL', [.7, 2.9, .06], [.9, 2.54, .05], .165, .12, .09); p('uaL', [.68, 2.94, -.12], [.89, 2.54, -.13], .16, .11, .09);
  p('faL', [.96, 2.46, -.05], [1.12, 2.14, .01], .14, .165, .1); p('faL', [1.12, 2.14, .01], [1.33, 1.78, .06], .16, .095, .09); p('faL', [.97, 2.5, .03], [1.2, 2.06, .09], .1, .075, .08); s('faL', [1.0, 2.41, -.13], .07, .07);
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .078, l = [.88, 1, .97, .8][i], k = [1.45 + .008 * (i % 3), 1.56 - (i === 1 ? .01 : 0), .09 + z], m = [k[0] + .085 * l, k[1] - .15 * l, k[2] + z * .12], t = [m[0] + .015, m[1] - .13 * l, m[2]]; p('haL', [1.345, 1.76, .06 + z * .5], k, .07, .062, .045); pr(PB, vis.f1L, k, m, .052, .044, .025); pr(PB, vis.f2L, m, t, .044, .034, .02); s1(PB, vis.f1L, k, .055, .03) }
  pr(PB, vis.tbL, [1.37, 1.72, .14], [1.42, 1.56, .25], .06, .046, .04); pr(PB, vis.tbL, [1.42, 1.56, .25], [1.46, 1.43, .27], .046, .036, .02);
  p('thL', [.24, 1.88, 0], [.34, 1.04, .04], .25, .155, .1); p('thL', [.31, 1.78, .1], [.37, 1.18, .12], .18, .11, .1); p('thL', [.24, 1.62, .11], [.28, 1.14, .12], .13, .095, .08); p('thL', [.29, 1.74, -.11], [.35, 1.1, -.07], .175, .11, .1); p('thL', [.17, 1.76, .01], [.27, 1.24, 0], .13, .09, .09);
  s('shL', [.34, 1.03, .11], .1, .08); p('shL', [.34, 1.02, .02], [.4, .2, -.04], .14, .092, .1); p('shL', [.31, .92, -.06], [.38, .52, -.09], .13, .085, .1); p('shL', [.41, .9, -.05], [.42, .5, -.08], .115, .07, .08);
  p('foL', [.4, .13, -.12], [.4, .16, 0], .1, .115, .06); p('foL', [.4, .17, -.01], [.46, .085, .3], .11, .07, .06); for (let i = 0; i < 4; i++) p('foL', [.38 + i * .055, .07, .29], [.39 + i * .065, .052, .47 - Math.abs(i - .7) * .035], .052, .045 - i * .004, .03);
  const h = (b, a, c, ...r) => pr(PH, b, [a[0], a[1] + HY, a[2]], [c[0], c[1] + HY, c[2]], ...r), H = id.hed, J = vis.jaw;
  h(id.nek, [0, 3.36, .02], [0, 3.55, .04], .185, .18, .08); h(H, [0, 3.8, .02], [0, 3.8, .02], .212, .212, .08); h(H, [0, 3.86, -.05], [0, 3.74, .1], .18, .185, .08); h(H, [.13, 3.6, -.02], [.1, 3.7, 0], .12, .13, .07);
  h(J, [0, 3.5, .18], [.1, 3.5, .15], .098, .085, .05); h(J, [.175, 3.65, .04], [.135, 3.5, .13], .07, .075, .05); s1(PH, J, [.035, 3.47 + HY, .26], .05, .035);
  h(H, [.12, 3.67, .19], [.19, 3.7, .1], .055, .05, .045); h(H, [.03, 3.815, .235], [.155, 3.8, .185], .045, .05, .035); h(H, [0, 3.62, .2], [.07, 3.61, .2], .078, .068, .04); h(H, [0, 3.76, .25], [0, 3.665, .295], .026, .044, .035); h(H, [.03, 3.655, .275], [.034, 3.655, .275], .027, .027, .02);
  h(H, [.215, 3.68, 0], [.31, 3.83, -.09], .042, .012, .025); h(H, [.1, 3.99, .06], [.13, 4.06, .06], .045, .03, .03);
}
function dPr(p, x, y, z) { const a = p.a, d = p.d, X = x - a[0], Y = y - a[1], Z = z - a[2], h = clamp((X * d[0] + Y * d[1] + Z * d[2]) / p.dd), e = X - d[0] * h, f = Y - d[1] * h, g = Z - d[2] * h; return Math.sqrt(e * e + f * f + g * g) - (p.r0 + (p.r1 - p.r0) * h) }
let oB = 0; const MY = x => 3.578 + HY + x * x * 1.2;
function sdL(L, x, y, z, head) { x = Math.abs(x); let d = 9, m = 9; for (let i = 0; i < L.length; i++) { const p = L[i], q = dPr(p, x, y, z); if (q < m) { m = q; oB = p.b } const k = p.k, h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * .25 }
  if (head) { const c = (q, k) => { const h = Math.max(k - Math.abs(-d - q), 0) / k; d = -(Math.min(-d, q) - h * h * k * .25) }; let a = x - .09, b = y - 3.735 - HY, e = z - .272; c(Math.sqrt(a * a + b * b * 1.5 + e * e) - .05, .02); a = x - .026; b = y - 3.643 - HY; e = z - .318; c(Math.sqrt(a * a + b * b + e * e) - .013, .01); a = Math.max(x - .1, 0); b = Math.max(Math.abs(y - MY(x)) - .003, 0); e = Math.max(Math.abs(z - .25) - .11, 0); c(Math.sqrt(a * a + b * b + e * e) - .013, .012) } return d }
const sdf = (x, y, z) => Math.min(sdL(PB, x, y, z), y > 3.3 ? sdL(PH, x, y, z, 1) : 9);
const grad = (() => { const e = .004; return (x, y, z, f = sdf, o = V()) => o.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize() })();

// 표면 뽑기(surface nets). 빈 칸은 덩어리째 건너뛴다
function nets(L, head, lo, hi, h, P, O, I) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), K = 6, R = K * h * .87 * 1.05;
  for (let c = 0; c < nz; c += K) for (let b = 0; b < ny; b += K) for (let a = 0; a < nx; a += K) { const x = lo[0] + (a + K / 2) * h, y = lo[1] + (b + K / 2) * h, z = lo[2] + (c + K / 2) * h, d = sdL(L, x, y, z, head); if (Math.abs(d) > R + .03) { if (d < 0) for (let k = c; k < Math.min(nz, c + K); k++) for (let j = b; j < Math.min(ny, b + K); j++) for (let i = a; i < Math.min(nx, a + K); i++) F[at(i, j, k)] = -1; continue } const ax = Math.abs(x), M = L.filter(p => dPr(p, ax, y, z) < d + 2 * R + p.k + .06); for (let k = c; k < Math.min(nz, c + K); k++) for (let j = b; j < Math.min(ny, b + K); j++) for (let i = a; i < Math.min(nx, a + K); i++) F[at(i, j, k)] = sdL(M, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, head) }
  const id2 = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], g = V(), f = (x, y, z) => sdL(L, x, y, z, head), base = P.length / 3;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let s = 0; const v = []; for (let q = 0; q < 8; q++) { const w = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(w); if (w < 0) s |= 1 << q } if (s === 0 || s === 255) continue; let X = 0, Y = 0, Z = 0, c = 0; for (const [a, b] of E) if ((s >> a & 1) !== (s >> b & 1)) { const t = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++ }
    X = lo[0] + (i + X / c) * h; Y = lo[1] + (j + Y / c) * h; Z = lo[2] + (k + Z / c) * h; grad(X, Y, Z, f, g); const d = clamp(f(X, Y, Z), -h * .5, h * .5); id2[at(i, j, k)] = P.length / 3; P.push(X - g.x * d, Y - g.y * d, Z - g.z * d); O.push(X < 0 ? mirB(oB) : oB) }
  const q4 = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c) };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[at(i, j, k)] < 0; if (a !== F[at(i + 1, j, k)] < 0) q4(id2[at(i, j - 1, k - 1)], id2[at(i, j, k - 1)], id2[at(i, j, k)], id2[at(i, j - 1, k)], a); if (a !== F[at(i, j + 1, k)] < 0) q4(id2[at(i - 1, j, k - 1)], id2[at(i - 1, j, k)], id2[at(i, j, k)], id2[at(i, j, k - 1)], a); if (a !== F[at(i, j, k + 1)] < 0) q4(id2[at(i - 1, j - 1, k)], id2[at(i, j - 1, k)], id2[at(i, j, k)], id2[at(i - 1, j, k)], a) }
}
const mirB = b => b < NP ? (b >= 5 ? b < 11 ? b + 6 : b - 6 : b) : b === vis.f1L ? vis.f1R : b === vis.f2L ? vis.f2R : b === vis.tbL ? vis.tbR : b;
const phys = b => b < NP ? b : b < VB ? id[LONG[b - NP]] : b === vis.f1L || b === vis.f2L || b === vis.tbL ? id.haL : b === vis.f1R || b === vis.f2R || b === vis.tbR ? id.haR : id.hed;

const MESH = (() => {
  const P = [], O = [], I = []; nets(PB, 0, [-1.75, -.06, -.5], [1.75, 3.72, .62], LOW ? .031 : .0235, P, O, I); const nBody = P.length / 3; nets(PH, 1, [-.36, 3.34, -.34], [.36, 4.2, .4], LOW ? .0135 : .0105, P, O, I);
  const n = P.length / 3, nt = I.length / 3;
  // 조각 펼치기: 비슷한 쪽을 보는 면끼리 묶어 한 장씩 편다
  const FN = new Float32Array(nt * 3), a = V(), b = V(), c = V(); for (let t = 0; t < nt; t++) { a.fromArray(P, I[t * 3] * 3); b.fromArray(P, I[t * 3 + 1] * 3).sub(a); c.fromArray(P, I[t * 3 + 2] * 3).sub(a); b.cross(c).normalize().toArray(FN, t * 3) }
  const em = new Map(), adj = new Int32Array(nt * 3).fill(-1); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const x = I[t * 3 + k], y = I[t * 3 + (k + 1) % 3], key = x < y ? x * n + y : y * n + x, o = em.get(key); if (o === undefined) em.set(key, t * 3 + k); else { adj[t * 3 + k] = o / 3 | 0; adj[o] = t } }
  const ch = new Int32Array(nt).fill(-1), CH = []; for (let s = 0; s < nt; s++) { if (ch[s] >= 0) continue; const N = V().fromArray(FN, s * 3), S = N.clone(), q = [s], id3 = CH.length, hd = I[s * 3] >= nBody; ch[s] = id3; for (let h = 0; h < q.length; h++) for (let k = 0; k < 3; k++) { const u = adj[q[h] * 3 + k]; if (u < 0 || ch[u] >= 0) continue; a.fromArray(FN, u * 3); if (a.dot(N) < .52) continue; ch[u] = id3; q.push(u); S.add(a); if (q.length < 400) N.copy(S).normalize() } CH.push({ q, N: S.normalize(), hd }) }
  const VM = [], UVs = [], NI = new Uint32Array(nt * 3), mapv = new Map(); for (const C of CH) { const X = Math.abs(C.N.y) < .9 ? V(0, 1, 0).cross(C.N).normalize() : V(1, 0, 0).cross(C.N).normalize(), Y = C.N.clone().cross(X); C.vs = VM.length; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; mapv.clear(); const s = C.hd ? 1.9 : 1; for (const t of C.q) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; let w = mapv.get(v); if (w === undefined) { w = VM.length; mapv.set(v, w); VM.push(v); a.fromArray(P, v * 3); const u = a.dot(X) * s, r = a.dot(Y) * s; UVs.push(u, r); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, r); y1 = Math.max(y1, r) } NI[t * 3 + k] = w } C.ve = VM.length; Object.assign(C, { x0, y0, w: x1 - x0, h: y1 - y0 }) }
  const so = [...CH].sort((p, q) => q.h - p.h), pack = (W, pad, put) => { let x = 0, y = 0, h = 0; for (const C of so) { if (x + C.w + pad > W) { x = 0; y += h; h = 0 } if (put) C.px = x + pad / 2, C.py = y + pad / 2; x += C.w + pad; h = Math.max(h, C.h + pad) } return y + h }; let lo = .5, hi = 40; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; pack(m, m * 6 / 1024) > m ? lo = m : hi = m } pack(hi, hi * 6 / 1024, 1);
  for (const C of CH) for (let v = C.vs; v < C.ve; v++) { UVs[v * 2] = (UVs[v * 2] - C.x0 + C.px) / hi; UVs[v * 2 + 1] = (UVs[v * 2 + 1] - C.y0 + C.py) / hi }
  // 뼈 무게
  const AI = new Uint8Array(n * 4), AW = new Float32Array(n * 4), AL = new Float32Array(n), OW = new Uint8Array(n), jn = (i, v) => { const B = BN[i]; return v.clone().sub(B.j).dot(i === id.fo ? B.d : jd[i]) };
  const jd = BN.map(B => B.p < 0 ? B.d : B.d.clone().add(BN[B.p].d.clone().multiplyScalar(['thL', 'thR', 'uaL', 'uaR'].includes(B.n) ? 0 : 1)).normalize()), jr = { abd: .14, che: .14, nek: .09, hed: .09, ua: .2, fa: .13, ha: .06, th: .2, sh: .13, fo: .08 }, sg = (B, v) => { const h = clamp(v.clone().sub(B.j).dot(B.d) / B.len); return v.distanceTo(B.j.clone().addScaledVector(B.d, h * B.len)) }, v = V();
  for (let i = 0; i < n; i++) { v.fromArray(P, i * 3); const ob = O[i], o = phys(ob), w = {}; OW[i] = o; let rest = 1; const pick = B => { // 뿌리에서 끝으로 내려가며 나눈다
      for (const k of B.kids) { const C = BN[k], inn = under(k, o), R = jr[C.n.replace(/[LR]$/, '')]; let s = sst(-R, R, jn(k, v)); if (inn && o !== k) s = 1; if (!inn) s *= sst(R * 1.9 + .1, R * .9 + .06, sg(C, v)) * (under(B.i, o) ? 1 : 0); if ((C.n.startsWith('th') || C.n.startsWith('ua')) && v.x * C.j.x < 0) s = 0; if (s > .002) { const z = rest * s; w[B.i] = rest - z; rest = z; return pick(C) } } w[B.i] = rest }; pick(BN[0]);
    for (const b in SPL) if (w[b] && +b !== id.nek) { const B = BN[b], s = sst(-.05, .05, v.clone().sub(B.j).dot(B.d) - B.len * .5); if (s > 0) { w[SPL[b]] = w[b] * s; w[b] *= 1 - s } }
    if (i >= nBody && w[id.hed]) { const h = w[id.hed], x = Math.abs(v.x), S = v.x > 0 ? 'L' : 'R', y = v.y - MY(v.x); let J = y < 0 ? sst(.17, .1, x) * sst(-.02, .12, v.z) : 0; J = Math.max(J, y < -.01 ? sst(3.68 + HY, 3.56 + HY, v.y) * sst(-.04, .06, v.z) : 0); if (y > 0 && v.z > .1 && y < .02 && x < .13) J = 0; const br = Math.exp(-(((x - .1) / .06) ** 2 + ((v.y - 3.815 - HY) / .035) ** 2)) * sst(.12, .2, v.z) * .95, co = Math.exp(-(((x - .125) / .045) ** 2 + (y / .05) ** 2)) * sst(.08, .16, v.z) * .85; w[vis.jaw] = h * J * (1 - co * .6); w[vis['br' + S]] = h * (1 - J) * br; w[vis['co' + S]] = h * co * (1 - J * .5) * (1 - br); w[id.hed] = Math.max(0, h - w[vis.jaw] - w[vis['br' + S]] - w[vis['co' + S]]) }
    if (ob >= VB && o !== id.hed) { const S = o === id.haL ? 'L' : 'R', h = w[o] || 0, tb = ob === vis['tb' + S]; if (tb) { const s = sst(1.76, 1.62, v.y); w[vis['tb' + S]] = h * s; w[o] = h * (1 - s) } else { const s = sst(1.6, 1.52, v.y), u = sst(1.44, 1.37, v.y); w[vis['f1' + S]] = h * s * (1 - u); w[vis['f2' + S]] = h * u; w[o] = h * (1 - s) } }
    const e = Object.entries(w).filter(x => x[1] > .003).sort((x, y) => y[1] - x[1]).slice(0, 4), t = e.reduce((s, x) => s + x[1], 0); e.forEach(([b, x], k) => { AI[i * 4 + k] = +b; AW[i * 4 + k] = x / t }); AL[i] = BN[o].L + v.clone().sub(BN[o].j).dot(BN[o].d) }
  return { P: new Float32Array(P), I: Uint32Array.from(I), NI, VM: Uint32Array.from(VM), UV: UVs, AI, AW, AL, OW, n, nt, nBody, ch: CH.length };
})();
