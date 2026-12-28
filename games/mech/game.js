// 진행, 손놀림, 화면
const $ = i => document.getElementById(i), cv = $('cv'), hud = $('hud'), hx = hud.getContext('2d'), KEY = 'mech.7', VER = 7, OLD = STEPS.filter(s => !s.body);
let S = { i: 0, t: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) { } VOL.old(S.snd === 0); delete S.snd; SN.on = VOL.v ? 1 : 0; if (S.v === 6) S.i = S.i > 0 ? STEPS.indexOf(OLD[Math.min(S.i, OLD.length) - 1]) + 1 : 0, S.v = VER; if (S.v !== VER) S = { i: 0, t: 0, v: VER }; if (S.i >= STEPS.length - 1 && S.e !== 12) S.i = STEPS.length - 1, S.done = 0; // 엔딩이 바뀌었으니 다 짠 사람도 새 엔딩을 본다
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
let W = 1, H = 1, PR = 1, now = 0, act = null, shake = 0, free = false, ui = true, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

// ---------- 시점. 평소엔 돌려 보고, cine 이 있으면 정해진 길을 따라간다
const C = { a: F, e: .2, r: 9, y: 0, x: 0, z: 0 }, CG = { a: F, e: .25, r: 12, y: 0, x: 0, z: 0 }; let cine = null;
const look = (c, snap) => { const f = W / H < 1 ? Math.min(1.75, 1.12 / (W / H)) : 1; let a = c[0]; while (a - CG.a > PI) a -= TAU; while (a - CG.a < -PI) a += TAU; Object.assign(CG, { a, e: c[1], r: c[2] * f, y: c[3], x: c[4] || 0, z: c[5] || 0 }); if (snap) Object.assign(C, CG) };
const cp = V(), cl = V();
function camera(dt) {
  shake = damp(shake, 0, 5, dt); const s = calm ? 0 : shake, W2 = W, vo = ui && !cine ? H * (W < H ? .075 : .055) : 0; let f = 38;
  if (cine) { const q = cine(); cp.set(...q.p); cl.set(...q.l); f = q.f || 40; if (W < H) f = Math.min(88, f * (q.w || 1.35)) }
  else { for (const k of ['a', 'e', 'r', 'y', 'x', 'z']) C[k] = damp(C[k], CG[k], free ? 3 : 2.6, dt); cp.set(C.x + Math.cos(C.a) * Math.cos(C.e) * C.r, Math.max(WY + 1.2, C.y + Math.sin(C.e) * C.r), C.z - Math.sin(C.a) * Math.cos(C.e) * C.r); cl.set(C.x, C.y, C.z); if (free) f = W < H ? mach ? 70 : 58 : mach ? 62 : 44 }
  cam.position.copy(cp); cam.position.x += Math.sin(now * 61) * s; cam.position.y += Math.sin(now * 53) * s; cam.fov = f; const ho = free && !cine && W > 900 && !document.body.classList.contains('photo') ? -W * .07 : 0; if (vo || ho) cam.setViewOffset(W, H, ho, vo, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(cl); cam.updateMatrixWorld();
}
const ray = new T.Raycaster(), pj = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z] };
const onPlane = (x, y, n, p) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); return ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n, p), V()) };

// ---------- 부품 묶음과 들어갈 자리
const bx = new T.Box3(), b1 = new T.Box3(), secN = k => Object.keys(P).filter(n => P[n].sec === k), IQ = new T.Quaternion(), UP = V(0, 1, 0), qA = (v, a) => new T.Quaternion().setFromAxisAngle(v, a);
const I0 = STEPS.findIndex(s => s.lift && !s.body);
const isB = n => ORD.some(a => a.includes(n));
function unit(n) { if (isB(n)) return MC.unit(n); // 장치 안 좌표 그대로 복제한다. 통짜면 장치 전체
  const g = new T.Group(), m = /^asm/.test(n) ? secN(+n[3]) : [n]; bx.makeEmpty(); m.forEach(k => { const s = P[k].g; s.updateMatrix(); const c = s.clone(); c.visible = true; c.children.forEach(o => { o.updateMatrix(); o.geometry.boundingBox || o.geometry.computeBoundingBox(); bx.union(b1.copy(o.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(s.matrix, o.matrix))) }); g.add(c) });
  const c = bx.getCenter(V()), s = bx.getSize(V()); g.children.forEach(o => o.position.sub(c)); return { g, c, s, R: s.length() / 2 };
}
const tgt = n => { const u = unit(n); if (isB(n)) return { n, u, c: u.c.clone().add(MC.position), q: IQ, s: 1, d: /^(leg|horn|tail|rib)/.test(n) ? V(u.c.x, 0, u.c.z < -4 ? 0 : 4).normalize() : /^(pel|spi|neck)/.test(n) ? V(0, 1, 0) : V(0, 0, 1), R: u.R }; if (!/^asm/.test(n)) return { n, u, c: u.c.clone().setY(u.c.y + OY[P[n].sec]), q: IQ, s: 1, d: P[n].dir, R: u.R }; const k = SOCK[+n[3]]; k.updateWorldMatrix(true, false); const p = V(), q = new T.Quaternion(), s = V(), I = +n[3]; k.matrixWorld.decompose(p, q, s); return { n, u, c: u.c.clone().applyMatrix4(k.matrixWorld), q, s: s.x, d: I === 5 || I === 4 ? V(0, 1, 0).applyQuaternion(q) : V(0, 0, 1), R: u.R * s.x } };
const OY = [.42, 0, 0, 0, 1.3, .36, .3]; AS.forEach((g, i) => g.position.y = OY[i]);
const inst = n => { P[n].on = P[n].g.visible = true };
function attach(k) { const g = AS[k]; SOCK[k].add(g); g.position.set(0, 0, 0); g.traverse(o => { if (o.isMesh) o.castShadow = false }) }

// ---------- 불꽃과 김
const FX = (() => {
  const N = 700, p = new Float32Array(N * 3), c = new Float32Array(N * 4), z = new Float32Array(N), v = [], g = new T.BufferGeometry(); let k = 0; for (let i = 0; i < N; i++) v.push({ l: 0 });
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('c', new T.BufferAttribute(c, 4)); g.setAttribute('z', new T.BufferAttribute(z, 1));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 c; attribute float z; uniform float h; varying vec4 k; void main(){ k=c; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.5,z*h/-q.z); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec4 k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d); gl_FragColor=vec4(k.rgb*a,k.a*a); }' })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m);
  return { m, spark(q, n, s = 1, col = [5, 2.6, .8]) { for (let i = 0; i < n; i++) { const o = v[k], a = Math.random() * TAU, b = Math.random() * 2 - .4; Object.assign(o, { l: 1, f: 1.4 + Math.random() * 2.4, g: 7 * s, k: 0, c: col, s: (.012 + Math.random() * .016) * (.6 + s * .5), v: V(Math.cos(a), b, Math.sin(a)).multiplyScalar((.6 + Math.random() * 2.6) * s) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N } },
    steam(q, d, s = 1) { const o = v[k]; Object.assign(o, { l: 1, f: 1.3, g: -.6, k: 1, c: [.5, .54, .5], s: .08 * s, v: d.clone().multiplyScalar(2.2 * s).add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.5 * s)) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N },
    mote(q) { Object.assign(v[k], { l: 1, f: .22, g: -.12, k: 0, c: [.9, 1.3, .6], s: .03 + Math.random() * .03, v: V(Math.random() - .5, .35, Math.random() - .5).multiplyScalar(.5) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N },
    tick(dt) { m.material.uniforms.h.value = cv.height * 1.3; for (let i = 0; i < N; i++) { const o = v[i]; if (o.l <= 0) { z[i] = 0; continue } o.l -= dt * o.f; o.v.y -= o.g * dt; if (o.k) o.v.multiplyScalar(1 - 2.6 * dt); for (let j = 0; j < 3; j++) p[i * 3 + j] += o.v.getComponent(j) * dt; if (p[i * 3 + 1] < 0.02 && !o.k) { p[i * 3 + 1] = 0.02; o.v.y *= -.35 } const e = Math.max(0, o.l); if (o.k) { const a = e * .16; z[i] = o.s * (3.4 - 2.4 * e); c.set([o.c[0] * a, o.c[1] * a, o.c[2] * a, a * .8], i * 4) } else { z[i] = o.s; c.set([o.c[0] * e, o.c[1] * e * e, o.c[2] * e * e, 0], i * 4) } } for (const a in g.attributes) g.attributes[a].needsUpdate = true } };
})();

// ---------- 글과 단추
let tipT = 0; const say = (s, bad) => { const e = $('say'); e.textContent = s; e.className = bad ? 'on bad' : 'on'; tipT = 2.4 };
const zone = () => STEPS[Math.min(S.i, STEPS.length - 1)].z;
// 엔딩 뒤: 장치 하나를 떼어 와 다시 짠다. 짤수록 내 기계가 커진다
const PAR = AS[0].parent, z0 = z => STEPS.findIndex(s => s.z === z), asmI = z => STEPS.findIndex(s => s.z === z && s.lift && !s.body), pickZ = () => { let z; do z = Math.random() * CH.length | 0; while (z === S.z); S.z = z; S.i = z0(z) }, big = () => Math.min(2.2, 1 + (S.cnt || 0) * .1);
function detach(z) { const g = AS[z]; PAR.add(g); g.position.set(0, OY[z], 0); g.traverse(o => { if (o.isMesh) o.castShadow = true }); secN(z).forEach(n => P[n].on = P[n].g.visible = false); LT[z].on.value = 0 }
const more = on => { if (on) { S.inf = 1; if (S.q !== undefined) { S.i = S.q; delete S.q } else pickZ() } else { S.q = S.i; S.inf = 0; S.i = STEPS.length } save(); S.stop = 1; location.reload() };
function head() { const z = zone(), n = STEPS.filter(s => s.z === z), k = S.i - STEPS.indexOf(n[0]); $('zn').textContent = CH[z].n + (S.inf ? ` · ${(S.cnt || 0) + 1}번째` : ''); $('zi').innerHTML = CH.map((_, i) => `<i class="${i === z ? 'c' : i < z || S.inf ? 'd' : ''}">${i === z ? `<b style="width:${k / n.length * 100}%"></b>` : ''}</i>`).join('') }
function line(t, h) { $('task').textContent = t || ''; $('hint').textContent = h || ''; $('bar').hidden = !t }
const buzz = v => { try { S.snd !== 0 && navigator.vibrate && navigator.vibrate(v) } catch (e) { } };

// ---------- 작업판에 부품 늘어놓기
const zv = z => ({ y: 0, r: CH[z].r, top: CH[z].top, c: CH[z].c }), tall = z => CH[z].top > 3;
const SVW = [[0, .04, 15, -1.4], [0, .1, 15, 2.4], [-.1, .06, 22, 4.4], [.06, .04, 12.5, -1.1], [.04, .03, 9, -.8], [.12, .1, 9, -.6], [0, -.02, 19, -2]], sview = z => { MC.updateMatrixWorld(true); const p = SOCK[z].getWorldPosition(V()), v = SVW[z]; return [F + v[0], v[1], v[2], p.y + v[3], p.x, p.z] };
const upv = sview, bview = n => { const u = MC.unit(n), x = u.c.x, lo = u.c.y < 5; return [F + clamp(x * .03, -.4, .4), lo ? .3 : .1, clamp(u.R * 2.1 + 8, 14, 42), u.c.y - u.R * (lo ? .1 : .3), x * .7, MZ + u.c.z * .5] }, viewOf = s => s.k === 'place' ? s.body ? bview(s.u[0]) : s.lift ? upv(s.z) : W < H && tall(s.z) ? [CH[s.z].c[0], .62, CH[s.z].c[2] * 1.05, CH[s.z].c[3] - 1.4] : CH[s.z].c : s.c;
const BN = { z: -1, it: [], clear() { this.it.forEach(i => sc.remove(i.g)); this.it = []; this.z = -1 } };
function laid(it) {
  const u = unit(it.n), b = new T.Box3(), t = CH[it.z].top; let q = new T.Quaternion(); const f = () => { b.makeEmpty(); u.g.children.forEach(g => g.children.forEach(m => { m.updateMatrix(); b.union(b1.copy(m.geometry.boundingBox).applyMatrix4(new T.Matrix4().compose(V(), q, V(1, 1, 1)).multiply(new T.Matrix4().compose(g.position, g.quaternion, g.scale)).multiply(m.matrix))) })) }; f();
  let s = b.getSize(V()); if (s.y > 1.5 * Math.max(s.x, s.z)) { q = qA(V(0, 0, 1), PI / 2).multiply(q); f(); s = b.getSize(V()) } if (s.z > s.x * 1.2) { q = qA(UP, PI / 2).multiply(q); f(); s = b.getSize(V()) }
  const yaw = CH[it.z].c[0] + PI / 2, c = b.getCenter(V()); it.q = qA(UP, yaw).multiply(q); it.b = { w: s.x, d: s.z, h: s.y, c: V(c.x, b.min.y, c.z).applyQuaternion(qA(UP, yaw)) }; it.R = u.R;
}
function goalCam(f) { const o = { ...C }, k = shake; shake = 0; Object.assign(C, CG); camera(0); f(); Object.assign(C, o); shake = k; camera(0) }
function layout(snap) { // 화면에서 비어 있는 자리를 찾아 놓는다. 지금 끼울 것부터
  const Z = zv(BN.z), todo = BN.it.filter(i => !i.home); if (!todo.length) return;
  goalCam(() => {
    const top = W < H ? 74 : 70, bot = H - (W < H ? 100 : 104), bx0 = [], e = Math.min(1.3, CG.e), pt = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 32; i++) for (const y of [Z.y, Z.top]) { const p = pj(az(i / 32 * TAU, y === Z.y ? Z.r : Z.r * .8, y)); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
    const cx = W / 2, cy = (y0 + y1) / 2, foot = (p, i, s) => { const k = p.k, w = i.b.w * s * k / 2 + 6, d = i.b.d * s * k / 2 * Math.sin(e); return [p.x - w, p.y - d - i.b.h * s * k * Math.cos(e) - 5, p.x + w, p.y + d + 5] }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const tw = []; if (tall(BN.z)) { const a = pj(V(0, Z.y, 0)), b = pj(V(0, Z.top + .1, 0)), c = pj(V(0, 3, 0).add(V(-Math.sin(CG.a), 0, -Math.cos(CG.a)).multiplyScalar(2))), k = Math.max(Math.abs(c[0] - W / 2) * .3, pj(V(Z.r, 1, 0))[0] - W / 2); tw.push([W / 2 - k, b[1], W / 2 + k, a[1]]) } let nn = 0; const el = r => { const X = clamp(cx, r[0], r[2]), Y = clamp((y0 + y1) / 2, r[1], r[3]); return ((X - cx) / ((x1 - x0) / 2)) ** 2 + ((Y - cy) / ((y1 - y0) / 2)) ** 2 < 1 - Math.max(0, nn - 3) * .07 }, head = [W - 250, 0, W, 78];
    const st = W < H ? 9 : 14; for (let x = 10; x < W; x += st) for (let y = top; y < bot; y += st) { const w = onPlane(x, y, UP, V(0, Z.y, 0)); if (!w || w.length() > 8.5) continue; const a = pj(w), b = pj(w.clone().add(V(-Math.sin(CG.a), 0, -Math.cos(CG.a)).multiplyScalar(.2))); pt.push({ x, y, w, k: Math.hypot(a[0] - b[0], a[1] - b[1]) * 5, o: Math.hypot((x - cx) * (W < H ? 1.6 : 1), (y - cy) * (W < H ? 1 : 1.5)) }) } pt.sort((a, b) => a.o - b.o);
    const old = BN.it.filter(i => i.home && !i.gone).map(i => i.rect); let best = null; for (let mr = CG.r * .125, n = 0; n < 11; n++, mr *= .86) { nn = n; const used = [...old, ...tw], r = []; let ok = 0; for (const i of todo) { const s = Math.min(1, mr / (Math.max(i.b.w, i.b.d) / 2), mr * 2.2 / i.b.h); for (const p of pt) { const f = foot(p, i, s); if (f[0] < 8 || f[2] > W - 8 || f[1] < top || f[3] > bot || el(f) || used.some(q => hit(f, q))) continue; used.push(f); r.push([i, p, s, f]); ok++; break } } const cur = todo.filter(i => i.i === S.i), all = cur.every(i => r.some(q => q[0] === i)); if (!best || all && !best.all || all === best.all && ok > best.ok) best = { r, ok, all }; if (ok === todo.length || all && n > 5) break }
    for (const [i, p, s, f] of best.r) { i.s = s; i.rect = f; i.home = p.w.clone().sub(i.b.c.clone().multiplyScalar(s)); i.g.visible = true; if (snap || !i.on) rest(i); i.on = 1; i.T = null }
  });
}
const rest = i => { i.pc = null; i.g.position.copy(i.home); i.g.quaternion.copy(i.q); i.g.scale.setScalar(i.s) };
function setBench(z) {
  BN.clear(); BN.z = z; STEPS.forEach((s, i) => { if (s.z !== z || s.k !== 'place' || s.lift || i < S.i) return; s.u.forEach(n => { const g = unit(n).g, it = { i, n, z, g, nm: s.name }; g.visible = false; g.traverse(m => m.it = it); sc.add(g); BN.it.push(it); laid(it) }) });
}
const ghostG = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x6a4a10, transparent: true, opacity: .3, depthWrite: false, metalness: 0, roughness: 1, fog: false });

// ---------- 손놀림. down이 참을 돌려주면 시점 돌리기를 막는다
const K = {};
// 가까이 가면 끌려와 닿고, 쥔 채로 대고 있으면 자리를 찾아 내려앉아 물린다. 시계방과 같은 값이다
const hl = new T.PointLight(0xfff0dc, 0, 60, 1.4); sc.add(hl);
const fogB = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.92)'); g.addColorStop(.55, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), color: 0x6f978c, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.renderOrder = 2; sc.add(s); return s })();
// 다리나 팔처럼 여럿인 덩어리는 처음 하나만 조각부터 짠다. 나머지는 같은 것을 받아 단다
const mk1 = s => s.body && MC.parts(s.u[0]).length > 1 && STEPS.find(q => q.body && q.name === s.name) === s;
K.place = st => {
  const big = st.lift; let asm = mk1(st) && !(S.p > MC.parts(st.u[0]).length) ? { it: [] } : null; const bigIt = () => { BN.clear(); BN.z = -2; const n = st.u[0], u = unit(n), it = { i: S.i, n, z: st.z, g: u.g, nm: st.name, R: u.R, on: 1, big: 1 }; if (!st.body) AS[st.z].visible = false; u.g.traverse(m => m.it = it); sc.add(u.g); BN.it.push(it); float(it, 1); return it }; if (asm) BN.clear(), BN.z = -2; else if (big) bigIt(); else { if (BN.z !== st.z) setBench(st.z); layout() }
  // 큰 덩어리는 화면 아래에 떠 있다
  function float(it, snap) { const t = tgt(it.n); it.T = t; goalCam(() => { const p = pj(t.c), y = Math.min(H * .74, H - 150), n = cam.getWorldDirection(V()), c = cam.position.clone().lerp(t.c, .5), w = onPlane(W * (W < H ? .5 : .3), y, n, c); it.home = w; it.s = t.s * (W < H ? .2 : .29); it.q = t.q }); if (snap) rest(it) }
  // 덩어리도 조각부터 하나씩 짠다. 다 짜면 그대로 들어서 몸체에 단다
  const nm0 = s => s.split('#')[0], say2 = () => { const s = nm0(asm.it[S.p].nm); line(`${s}${JO(s)} 끼우세요`, '') };
  function spread(snap) {
    const n = st.u[0], L = MC.parts(n), first = !asm.u; if (first) { MC.visible = false; asm.q = /^arm/.test(n) ? qA(UP, .9) : IQ; asm.u = MC.unit(n); L.forEach((k, j) => { const u = MC.unit(n, k), it = { i: S.i, j, n, nm: k, pn: k, z: st.z, g: u.g, u, R: u.R, q: asm.q, on: 1 }; sc.add(u.g); asm.it.push(it); BN.it.push(it) }) }
    Object.assign(C, CG); goalCam(() => {
      const T1 = tgt(n), nv = cam.getWorldDirection(V()), D = Math.max(4, cam.position.distanceTo(T1.c) * .35), c0 = cam.position.clone().addScaledVector(nv, D), P = W < H, at = (x, y) => onPlane(x, y, nv, c0), px = pxR(c0, 1), top = P ? 84 : 78, bot = H - 104;
      asm.c = at(W / 2, P ? top + (bot - top) * .3 : (top + bot) / 2); asm.s = Math.min(P ? W * .46 : W * .25, (bot - top) * (P ? .3 : .52)) / px / asm.u.R; asm.R = asm.u.R * asm.s; asm.d = nv.clone().negate();
      const N = L.length, col = P ? 4 : 2, row = Math.ceil(N / col), cw1 = P ? W / 4 : Math.min(W * .24, 230), ch1 = P ? Math.min(W / 4, (bot - top) * .38 / row) : (bot - top) / row;
      asm.it.forEach((it, j) => { const r = P ? j / col | 0 : j / 2 | 0, x = P ? cw1 * (j % 4 + .5) : j % 2 ? W - cw1 * .55 : cw1 * .55, y = P ? bot - (row - r - .5) * ch1 : top + (r + .5) * ch1, rp = Math.min(cw1, ch1) * .44; it.T = { n, u: it.u, c: it.u.c.clone().sub(asm.u.c).multiplyScalar(asm.s).applyQuaternion(asm.q).add(asm.c), q: asm.q, s: asm.s, d: asm.d, R: it.R * asm.s }; it.px = Math.max(rp, 34); it.home = at(x, y); it.s = Math.min(rp / px / it.R, asm.s * 2.2); if (j < (S.p || 0)) { it.gone = 1; it.g.position.copy(it.T.c); it.g.scale.setScalar(asm.s); it.g.quaternion.copy(asm.q) } else if (snap || first) rest(it) })
    }); say2()
  }
  function joined() { const u = asm.u, it = { i: S.i, n: st.u[0], z: st.z, g: new T.Group(), nm: st.name, R: u.R, on: 1, big: 1 }; it.g.position.copy(asm.c); it.g.scale.setScalar(asm.s); it.g.quaternion.copy(asm.q); MC.visible = true; sc.add(it.g); asm.it.forEach(p => { it.g.add(p.g); p.g.position.copy(p.u.c).sub(u.c); p.g.scale.setScalar(1); p.g.quaternion.copy(IQ) }); BN.it = [it]; asm = null; SN.clunk(.9); SN.find(); buzz(24); float(it); end = 1; const c = it.g.position, aq = it.g.quaternion.clone(), r = u.R * it.g.scale.x; for (let i = 0; i < 5; i++) FX.spark(c.clone().add(V(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(r)), 16, .8); anim(1, k => it.g.quaternion.copy(qA(UP, ease(k) * TAU)).multiply(aq), () => { end = 0; home(it); line(st.t, '') }); line('', '') }
  const mine = () => asm ? asm.it.slice(S.p || 0, (S.p || 0) + 1) : BN.it.filter(i => i.i === S.i && !i.gone); let left = st.u.length, h = null, gh = null, end = 0;
  const T0 = it => it.T || (it.T = tgt(it.n)), ghost = it => { if (gh) sc.remove(gh); gh = null; if (it) { ghostG.depthTest = !big; const t = T0(it); gh = (it.pn ? MC.unit(it.n, it.pn) : unit(it.n)).g; gh.traverse(m => { if (m.isMesh) { m.material = ghostG; m.castShadow = false; m.renderOrder = 3 } }); gh.position.copy(t.c); gh.quaternion.copy(t.q); gh.scale.setScalar(t.s); sc.add(gh) } };
  const lift = () => touch ? 48 : 0, dist = c => { const p = pj(c), x = h.x - h.ox, y = h.y - h.oy; return Math.min(Math.hypot(p[0] - x, p[1] - y + lift()), Math.hypot(p[0] - x, p[1] - y)) }, pxR = (c, R) => { const a = pj(c), b = pj(c.clone().add(V(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(R))); return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  function pick(x, y) { if (asm) { let b = null, m = 1e9; for (const i of asm.it) if (!i.gone) { const p = pj(i.g.position), d = Math.hypot(p[0] - x, p[1] - y); if (d < Math.max(i.px, touch ? 46 : 0) && d < m) m = d, b = i } return b } if (big) { const i = mine()[0]; if (!i) return null; const p = pj(i.g.position); return Math.hypot(p[0] - x, p[1] - y) < Math.max(touch ? 60 : 40, pxR(i.g.position, i.R * i.s) * .95) ? i : null } const L0 = BN.it.filter(i => i.on && !i.gone); ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); const r = ray.intersectObjects(L0.map(i => i.g), true)[0]; if (r && r.object.it.i === S.i) return r.object.it; const c0 = L0.find(i => { if (i.i !== S.i) return 0; const p = pj(i.g.position); return Math.hypot(p[0] - x, p[1] - y) < Math.max(16, pxR(i.g.position, i.R * i.s) * .5) }); if (c0) return c0; if (r) return r.object.it; let b = null, m = touch ? 40 : 22; for (const i of L0) { const p = pj(i.g.position), d = Math.hypot(p[0] - x, p[1] - y) - pxR(i.g.position, i.R * i.s) * .7 - (i.i === S.i ? 6 : 0); if (d < m) m = d, b = i } return b }
  function grab(it, x, y, lock) { it.mv = (it.mv || 0) + 1; const wn = asm ? nm0(mine()[0].nm) : st.name, no = it.i !== S.i || asm && it !== mine()[0] ? wn + (JO(wn) === '을' ? '이' : '가') + ' 먼저 들어가야 합니다' : ''; h = { it, x, y, px: x, py: y, pr: 0, st: 0, no, lock, t: T0(it), ox: 0, oy: 0 }; if (it.pc) { const p = pj(h.t.c); Object.assign(h, { st: it.pc > .55 ? 2 : 1, pr: it.pc, ox: x - p[0], oy: y - p[1] }); it.pc = 0 } if (no) say(no, 1); else ghost(it); SN.wake(); SN.pick() }
  function home(it) { it.pc = 0; const n = it.mv = (it.mv || 0) + 1, a = it.g.position.clone(), q = it.g.quaternion.clone(), s = it.g.scale.x; anim(.4, t => { if (it.mv !== n) return; const e = ease(t); it.g.position.lerpVectors(a, it.home, e); it.g.position.y += Math.sin(e * PI) * .4; it.g.quaternion.copy(q).slerp(it.q, e); it.g.scale.setScalar(lerp(s, it.s, e)) }) }
  function put() {
    const it = h.it, t = h.t, a = it.g.position.clone(), q = it.g.quaternion.clone(), s = it.g.scale.x; h = null; ghost(0); it.gone = 1; SN.pick(); if (asm) { S.p = (S.p || 0) + 1; save(); const last = S.p >= asm.it.length; if (last) end = 1; else say2(); anim(.07, k => { const e = ease(k); it.g.position.lerpVectors(a, t.c, e); it.g.quaternion.copy(q).slerp(t.q, e); it.g.scale.setScalar(lerp(s, t.s, e)) }, () => { SN.seat(clamp(t.R / asm.R * 34, 4, 40)); buzz(14); const A = t.R * .03; anim(.22, k => { const u = k * .22; it.g.position.copy(t.c).addScaledVector(t.d, k < 1 ? Math.exp(-u * 26) * Math.abs(Math.sin(u * 58)) * A : 0) }, () => { if (last) after(.3, () => { end = 0; joined() }) }) }); return } left--;
    anim(.07, k => { const e = ease(k); it.g.position.lerpVectors(a, t.c, e); it.g.quaternion.copy(q).slerp(t.q, e); it.g.scale.setScalar(lerp(s, t.s, e)) }, () => {
      sc.remove(it.g); if (st.body) { MC.show(it.n); SN.clunk(.8); SN.foot(clamp(t.R * .05, .2, .8)); shake = clamp(t.R * .005, .015, .07); buzz(30) } else if (big) { attach(st.z); AS[st.z].visible = true; SN.clunk(1); SN.foot(.8); shake = .06; buzz(40) } else {
        inst(it.n); BN.it.some(i => !i.home && !i.gone) && layout(); SN.seat(clamp(t.R * 14, 3, 40)); buzz(14); const m = it.n.match(/^o_f(\d)/); m && SN.pipe(+m[1]); const p = P[it.n], b = p.g.position.clone(), A = clamp(t.R * .025, .006, .04); anim(.22, k => { const u = k * .22; p.g.position.copy(b).addScaledVector(p.dir, k < 1 ? Math.exp(-u * 26) * Math.abs(Math.sin(u * 58)) * A : 0) }) }
      if (!left && !end) { end = 1; after(st.body ? .4 : big ? .7 : .24, next) } });
  }
  function carry(dt) {
    const it = h.it, g = it.g, t = h.no ? null : h.t, mv = Math.hypot(h.x - h.px, h.y - h.py); h.px = h.x; h.py = h.y; const m = !t ? 1e9 : h.lock ? 0 : dist(t.c);
    const pr = t ? clamp(pxR(t.c, t.R) * .3, 20, 46) * (touch ? 1.5 : 1) : 1, n = cam.getWorldDirection(V()), w0 = onPlane(h.x - h.ox, h.y - h.oy - lift(), n, t ? t.c : it.home) || g.position.clone(), u = t ? clamp(1 - (m - pr) / (pr * 2 + 60), 0, 1) : 0, L = t ? clamp(t.R * .2, .06, 1.2) : 0; let p = w0, qt = t ? t.q : it.q;
    if (t) {
      const pull = clamp(1 - m / (pr * 2.2), 0, 1) ** .7 * .9; p = w0.clone().lerp(t.c, pull).addScaledVector(t.d, L + (1 - ease(u)) * clamp(t.R * .7, .2, 3));
      if (m < pr * (h.st ? 1.25 : 1)) {
        if (!h.st) { h.st = 1; SN.touch(); buzz(6) } h.pr = Math.min(1, h.pr + dt * (big && !asm ? .7 : 1.15) + (h.lock ? 0 : mv * .0045)); const s = h.pr; if (s > .55 && h.st < 2) { h.st = 2; SN.find(); buzz(8) }
        const j = (1 - s) * clamp(t.R * .032, .006, .12), T1 = h.T1 = (h.T1 || 0) + dt, X1 = V(1, 0, 0).applyQuaternion(cam.quaternion), Y = V(0, 1, 0).applyQuaternion(cam.quaternion), o = X1.multiplyScalar(Math.sin(T1 * 23) * j).addScaledVector(Y, Math.cos(T1 * 19) * j).addScaledVector(w0.clone().sub(t.c), h.lock ? 0 : .1 * (1 - s)); o.addScaledVector(t.d, -o.dot(t.d));
        p = t.c.clone().addScaledVector(t.d, L * (s < .55 ? 1 - s * .7 : .62 * (1 - (s - .55) / .45) ** 1.6 + .02)).add(o); qt = qA(V(Math.sin(T1 * 11), 0, Math.cos(T1 * 13)).normalize(), (1 - s) * .05).multiply(t.q); if (s >= 1) return put();
      } else if (h.st) { h.st = 0; h.pr = 0; SN.pick() }
    }
    g.position.lerp(p, 1 - Math.exp(-dt * (h.st ? 30 : 20))); g.quaternion.slerp(qt, 1 - Math.exp(-dt * (h.st ? 22 : 14))); g.scale.setScalar(damp(g.scale.x, t ? t.s : it.s, 9, dt)); ghostG.opacity = h.st ? .12 : .24 + .08 * Math.sin(now * 5);
  }
  if (asm) spread(1);
  return { big, get fix() { return !!asm }, get _() { return { h, mine, st, T0, T: asm ? asm : big && BN.it[0] && BN.it[0].T } }, down(x, y) { if (h || end) return true; const i = pick(x, y); if (i) { grab(i, x, y); return true } return !!asm }, move(x, y) { if (h && !h.lock) { h.x = x; h.y = y } else if (!h && !touch) { const t = performance.now(); if (t - (pick.t || 0) > 90) { pick.t = t; cv.style.cursor = pick(x, y) ? 'grab' : '' } } },
    up() { if (!h || h.lock) return; const i = h.it; if (h.st && !h.no) { i.pc = h.pr || .01; SN.touch(); h = null; ghost(0); return } h = null; ghost(0); home(i) }, key(d) { if (d && !h && !end) { const i = mine().find(i => i.pc) || mine()[0]; i && i.home && grab(i, 0, 0, 1) } },
    fit() { if (asm) return h || spread(1); big && mine().forEach(i => float(i, 1)) }, tick(dt) { if (asm) { hl.position.copy(cam.position).lerp(asm.c, .35).add(V(-1.2, 1.8, 0)); hl.intensity = 4.5; fogB.material.color.setHex(0x2f4a44); fogB.visible = true; fogB.position.copy(asm.c).addScaledVector(asm.d, -asm.R * 1.6); fogB.scale.setScalar(asm.R * 9); fogB.material.opacity = damp(fogB.material.opacity, .9, 5, dt) } else if (big) { fogB.material.color.setHex(0x6f978c); const i = BN.it[0]; hl.position.copy(cam.position).lerp(i.g.position, .45).add(V(-1.2, 2.2, 0)); hl.intensity = 2.6; const d = i.g.position.clone().sub(cam.position).normalize(), R1 = i.R * i.g.scale.x; fogB.visible = !end && !(h && h.st); fogB.position.copy(i.g.position).addScaledVector(d, R1); fogB.scale.setScalar(R1 * 3.3); fogB.material.opacity = damp(fogB.material.opacity, h ? 0 : .6, 5, dt) } if (h) carry(dt); else if (big && !asm && !end) { const i = mine()[0]; if (i && !i.pc && i.mv !== i.sw) i.g.position.y += Math.sin(now * 1.3) * .0008 } }, hud() { if (h || end) return; const i = mine().find(i => i.pc) || mine().find(i => i.home); if (!i || !i.home) return; const t = T0(i); for (const [c, r] of [[i.g.position, i.R * i.s], [t.c, t.R]]) { const p = pj(c); circle(p[0], p[1], clamp(pxR(c, r) * .9, 20, Math.min(W, H) * .16), '#ffe08a', 3) } },
    quit() { MC.visible = true; hl.intensity = 0; fogB.visible = false; ghost(0); if (h) home(h.it); h = null; cv.style.cursor = '' } };
};
// 짠 것이 혼자 돈다
K.test = st => {
  BN.clear(); let t = 0; const z = st.z, L = [3.6, 5.4, 4, 5.6, 4.6, 4, 3.4][z]; mood.run = 1; LT[z].on.value = 0; SN.sect(z); buzz(20); const a0 = CG.a;
  return { tick(dt) { t += dt; if (!st.usr) CG.a += dt * .14; LT[z].on.value = Math.min(1, t); if (z === 4) mood.lid = t > .5 && t < 3.6 ? -.25 : .9; if (t > L - .9) mood.run = 0; if (z === 4 && t < .5) look([F + .08, .9, 6.2, 1]); if (t > L) next() }, hud() { }, quit() { mood.run = 0; mood.lid = .9 } };
};
// 단 뒤: 기계의 그 부위가 처음 움직인다. 왜 이런 기계인지는 말하지 않는다
const atS = z => SOCK[z].getWorldPosition(V()), RX = {
  heart: { L: 5.2, s() { SN.beat(3); mood.pulse = 1; mood.vein = .5 }, c: k => ({ p: [2.5 - k * 2, 10 + k * 1.5, -9 + k * 9], l: [0, 11.5 - k, MZ], f: 46 }) },
  organ: { L: 8, s() { SN.organ(4.4, 0); shake = .02; after(5, () => { SN.groan(3, 38); shake = .05 }) }, c: k => ({ p: [-3 - k * 5, 9 + k * 4, -4 + k * 5], l: [-3 - k * 3, 6 + k * 9, MZ], f: 50 }) },
  tent: { L: 5.4, s() { SN.sect(2); mood.spin = .3 }, c: k => ({ p: [-17 + k * 7, 5 + k * 6, 0 + k * 6], l: [-6 + k * 2, 11, MZ], f: 48 }) },
  clock: { L: 6.6, s() { mood.spin = .9; SN.sect(3) }, c: k => ({ p: [12 - k * 10, 14 - k * 3, -8 + k * 10], l: [7 - k * 6, 13, MZ], f: 48 }) },
  eye: { L: 5.6, s() { SN.sect(4); mood.lens = 1; after(2.4, () => { SN.stare(); buzz(30) }) }, c: k => { const p = atS(4); return { p: [p.x - 3 + k * 2, p.y - 1.4, p.z + 6 + k * 5], l: [p.x - k * 1.5, p.y - .2, p.z], f: 40 } } },
  hand: { L: 7, s() { mood.hand = .42; SN.groan(4, 52); after(2, () => SN.sect(5)); after(4.6, () => mood.hand = .12) }, c: k => ({ p: [4 - k * 4, 9 + k * 3, -3 + k * 6], l: [0, 13 + k * 4, MZ + 3], f: 58 }) },
  door: { L: 8, s() { SN.organ(6.4, 2); mood.halo = 1; mood.spin = 1; fogTo(.0085) }, c: k => ({ p: [0, 24 - k * 13, 0 + k * 19], l: [0, 26 - k * 12, MZ], f: 48 }) },
};
K.react = st => {
  const x = RX[st.up2]; let t = 0, on = 0; ui = false; document.body.classList.add('show'); return { tick(dt) { t += dt; if (!on && t > .1) { on = 1; cine = () => { const q = x.c(ease(clamp(t / x.L, 0, 1))); return q }; x.s() } if (t > x.L && on < 2) { on = 2; cine = null; Object.assign(C, CG); next() } }, hud() { }, quit() { cine = null; mood.live = Math.min(mood.live, .35); document.body.classList.remove('show'); ui = true; const n = STEPS[S.i + 1]; if (n && viewOf(n)) look(viewOf(n), 1) } };
};

// ---------- 시동
const pan = () => { const r = clamp(Math.min(W * .2, H * .1), 58, 84); return [W / 2, H - r - (W < H ? 150 : 128), r] };
K.start = () => {
  BN.clear(); let on = 0, p = 0; const go = () => { if (on) return; on = 1; SN.wake(); anim(.12, t => p = t, () => { SN.lock(); SN.clunk(.7); buzz(20); shake = .05; after(.7, next) }) };
  return { down(x, y) { const [cx, cy, r] = pan(); if (Math.hypot(x - cx, y - cy) < r * 1.25) { go(); return true } }, key(d) { d && go() }, tick() { }, quit() { },
    hud() { const [x, y, r] = pan(), d = (o, c, k) => { hx.fillStyle = c; hx.beginPath(); hx.arc(x, y + o, k, 0, TAU); hx.fill() }; d(0, 'rgba(6,12,11,.85)', r * 1.18); d(4, '#5c1608', r * .92); d(-6 + p * 9, on && p >= 1 ? '#ff7a3c' : '#c8401c', r * .9); hx.fillStyle = '#fff'; hx.font = `600 ${r * .4 | 0}px "IBM Plex Sans KR"`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText('시동', x, y - 6 + p * 9) } };
};
// 다 맞추고 시동을 걸면: 기계가 부르고, 하늘이 붉어지고, 불려 온 것이 도시를 쥐고, 지구가 눈을 뜬다
let stage = sc; const goStage = n => { stage = n; const g = n === sc; U.rev.value = g ? -99 : 999; U.rp.value.w = 0; RPK = 0; PP.fin.uniforms.tn.value.set(...(g ? [.84, 1.04, .94] : [1.06, .97, .97])); PP.fin.uniforms.ds.value = g ? .6 : .95; bmC.visible = n === cw; bmM.visible = g; LG.halo.on.value = n === cw ? .9 : 0 };
const seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1)), l3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), flash = () => anim(.7, k => PP.fin.uniforms.fl.value = (1 - k) ** 2 * 5);
K.finale = () => {
  let t = 0, i = 0; S.done = 1; save(); document.body.classList.add('show'); ui = false; BN.clear(); CT.y = -78; const red = () => { mood.lx = .22; mood.dk = .95; mood.red = 1 }; const Q = W < H; let lx = 0;
  const EV = [[.2, () => { SN.wakeup(); Object.assign(mood, { spin: 2.2, halo: 1, vein: .6, dk: 1.1, m: .9, hand: .1, lens: 1 }); fogTo(.0075) }], [1.2, () => SN.organ(7, 3)],
    [8.6, () => { SN.dead(); SN.hush(); mood.spin = .15; mood.lampN = 0; shake = .05 }], [9.4, () => { red(); SN.beat(9); mood.pulse = 1 }], [10.6, () => { mood.tilt = 1; mood.spin = 3.4; SN.groan(6, 40); SN.sect(6) }], [11.6, () => { mood.hand = 1; SN.sect(5) }], [13.6, () => { SN.organ(7, 5); mood.vein = 1.6; mood.open = 1 }], [15.8, () => { SN.beam(4); shake = .1 }], [16.6, () => { mood.beam = 1; flash(); shake = .22; buzz(150) }],
    [20.4, () => { SN.hush(); goStage(cw); CT.on = 1; CT.red = CT.rt = CT.rf = CT.rft = 0; CU.bm.value = 0; mood.beam = 0 }], [23.4, () => { mood.beam = 1; SN.beam(3); shake = .06; flash() }], [25, () => { CT.rt = 1; CT.rft = 1; SN.thunder(1); CT.fl = 1; SN.siren(4) }], [28.6, () => { CT.rain = 1; SN.thunder(.8); CT.fl = 1; SN.organ(9, 5) }],
    [31.6, () => { CT.spt = 1; SN.splash(2); SN.groan(7, 34); shake = .08 }], [34.4, () => { CT.fl = 1; SN.thunder(1); mood.beam = .5 }], [36.6, () => { mood.beam = 0; SN.foot(1); shake = .14 }], [38, () => { SN.crash(.8); shake = .16; buzz(80) }], [41, () => { EYES.forEach((e, k) => e.big || after((k % 3) * .55, () => { e.to = 1; SN.relay(.9 - (k % 3) * .15) })) }], [43.6, () => { EYEC.to = 1; mood.gaze = 1; SN.stare(); shake = .1; CT.spt = .25; CT.fl = 1 }], [45, () => { SN.roar(6); shake = .3; mood.raise = 1; buzz(200) }],
    [50.6, () => { mood.curl = 1; SN.groan(5, 40) }], [52, () => { CT.kill = 1; CU.kt.value = 0; SN.crash(1); shake = .3; CT.fl = 1 }], [54.2, () => { SN.crash(.8); SN.thunder(1); shake = .2 }], [57, () => { SN.roar(5); mood.raise = .6 }], [60, () => { SN.siren(1); SN.crash(.5); CT.fl = 1 }],
    [63.4, () => { SN.hush(); goStage(ew); EU.s.value = 0; EU.g.value = 0; SN.organ(11, 1) }], [72.6, () => { EU.to = 1; SN.roar(5); SN.stare(); shake = .1; buzz(200) }], [77.6, () => { SN.hush(); mood.ex = 0 }], [79.4, () => next()]];
  const pt = (T1, a) => { for (let j = 1; j < a.length; j++) if (T1 <= a[j][0] || j === a.length - 1) { const u = a[j - 1], v = a[j], k = clamp((T1 - u[0]) / (v[0] - u[0]), 0, 1), e = v[4] ? k : ease(k); return { p: l3(u[1], v[1], e), l: l3(u[2], v[2], e), f: lerp(u[3], v[3], e), w: 1.3 } } };
  const P1 = [[0, [6, 4, 3], [0, 13, MZ], 52], [8.4, [-6, 12, 20], [0, 17, MZ], 58], [11, [-2, 7, 10], [0, 20, MZ], 58], [16.2, [0, 3, 4], [0, 29, MZ], 62], [20.4, [0, 2.2, 1], [0, 62, MZ - 4], 70]],
    P2 = [[20.4, [15, -5, 72], [2, -7, 0], 42], [25, [11, -5.4, 68], [1, -4, 0], 44], [29.6, [7, -7.5, 64], [4, 40, -60], 60], [32.4, [2, -8, 62], [0, 4, -34], 52], [41, [8, -9, 66], [0, 13, -32], 48], [50, [6, -10, 62], [0, 19, -30], 44], [50.01, [30, 8, 40], [0, 3, -4], 48], [57, [22, 12, 48], [0, 7, -10], 50], [63.4, [4, 14, 96], [0, 15, -30], 52, 1]], P3 = [[63.4, [8, 3, 30], [0, 0, 0], 40], [72, [0, 0, 36], [0, 0, 0], 40], [79, [0, 0, 25], [0, 0, 0], 40]];
  cine = () => pt(t, stage === sc ? P1 : stage === cw ? P2 : P3); goStage(sc);
  return { tick(dt) { t += dt; while (EV[i] && t >= EV[i][0]) EV[i++][1](); if (stage === cw) CT.y = lerp(-78, 0, clamp((t - 31.4) / 13, 0, 1) ** .8); if (stage === ew) { EU.s.value = Math.max(0, t - 65) ** 1.35 * .24; EU.g.value = seg(t, 66.5, 75) * 1.02 } }, hud() { }, quit() { document.body.classList.remove('show'); cine = null } };
};

const circle = (x, y, r, c, l = 2) => { hx.strokeStyle = c; hx.lineWidth = l; hx.beginPath(); hx.arc(x, y, r, 0, TAU); hx.stroke() };
// ---------- 흐름
const AN = [], anim = (d, f, e) => AN.push({ t: 0, d, f, e }); const after = (s, f) => anim(s, () => { }, f); let fogG = .0165; const fogTo = v => fogG = v, FOGZ = [.0165, .0150, .0125, .0115, .0105, .0098, .0092];
// lx 작업등, dk 몸의 밝기, m 안개 빛, halo 후광 등, spin 후광 회전, live 촉수, raise 촉수 듦, curl 손, lean 숙임, open 이마, gaze 시선, run 작업판 장치
const mood = { hand: 0, hd: 0, tilt: 0, tl: 0, lens: 0, vein: 0, beam: 0, red: 0, lx: 1, l: 1, ex: 1, dk: .3, m: .5, halo: 0, spin: .12, sp: .12, live: .2, lv: .2, raise: 0, rs: 0, part: 0, pt: 0, curl: 0, cu: 0, lean: 0, ln: 0, open: 0, op: 0, gaze: 0, gz: 0, run: 0, rn: 0, lid: .9, pulse: 0, lamp: 1, lampN: 7, revK: 0 };
function begin(first) {
  const st = STEPS[S.i]; if (!st) return ending(); const z = st.z; AS.forEach((g, i) => g.visible = S.inf || i <= z); fogTo(FOGZ[z]); mood.dk = .55 + z * .06; mood.m = .5 + z * .08; mood.spin = z > 3 ? .5 : .08; mood.vein = z ? .25 + z * .05 : 0; mood.lens = z > 4 ? 1 : 0; mood.hand = z > 5 ? .12 : 0;
  head(); line(st.t, st.h); if (viewOf(st) && (first || st.lift || st.k !== 'place' || BN.z !== z)) look(viewOf(st), first); act = K[st.k](st);
}
function next() { act && act.quit(); act = null; const st = STEPS[S.i]; if (!st) return; if (S.inf && st.k === 'test') S.i = asmI(st.z); else if (S.inf && st.k === 'react') { S.cnt = (S.cnt || 0) + 1; pickZ(); detach(S.z) } else S.i++; S.p = 0; save(); begin() }
function restore() { for (let i = 0; i < (S.inf ? STEPS.length : Math.min(S.i, STEPS.length)); i++) { const s = STEPS[i]; if (s.k !== 'place' || S.inf && s.z === S.z && i >= S.i && !s.body) continue; if (s.body) MC.show(s.u[0]); else if (s.lift) attach(s.z), LT[s.z].on.value = .7; else s.u.forEach(inst) } }
const FV = () => mach ? (W < H ? [F, -.1, 21 * big(), -3.5 + (big() - 1) * 12, 0, 26] : [F, -.14, 19.5 * big(), -3.6 + (big() - 1) * 12, 0, 26]) : W < H ? [F, .04, 40, 13, 0, -18] : [F, .03, 65, 16, 0, -18];
const ruin = () => { goStage(cw); Object.assign(CT, { y: 0, on: 1, red: 1, rt: 1, rf: 1, rft: 1, rain: 1, spt: .15, kill: 1 }); CU.kt.value = Math.max(CU.kt.value, 40); CU.am.value = 1; mood.beam = 0; CU.bm.value = 0;
  const s = .3 * big(); cw.add(MC); MC.scale.setScalar(s); MC.position.set(0, WY * (1 - s) + .6, 26); cMk.intensity = 13; cMr.intensity = 9 }; // 다 짠 기계는 외신 발치로 올라온다
let mach = 1;
function ending() {
  S.i = STEPS.length; S.e = 12; save(); act = null; ruin(); free = true; ui = false; cine = null; BN.clear(); AS.forEach(g => g.visible = true); LT.forEach(m => { m.to = 1 }); Object.assign(mood, { lx: .5, ex: 1, dk: 1.1, m: 1, halo: 1, spin: 1, live: .8, raise: .5, curl: .75, lean: .25, open: 1, gaze: 1, lamp: 1, lampN: 7, hand: 1, tilt: 1, lens: 1, vein: 1, red: 1 }); EYES.forEach(e => e.to = 1); fogTo(.0072);
  $('bar').hidden = true; $('hd').hidden = true; $('end').hidden = false; const m = Math.max(1, Math.round(S.t / 60)); $('es').textContent = `강림 기계, 부품 ${STEPS.filter(s => s.k === 'place' && (!s.lift || s.body)).reduce((a, s) => a + (s.body ? MC.parts(s.u[0]).length : s.u.length), 0)}개, ${m >= 60 ? (m / 60 | 0) + '시간 ' : ''}${m % 60}분${S.cnt ? `, 더 짠 장치 ${S.cnt}개` : ''}`; look(FV(), 1); SN.organ(9, 4);
}
$('mo').onclick = () => more(1); $('qt').onclick = () => more(0); $('qt').hidden = !S.inf; PAUSE.more = () => S.inf ? ['그만두기', () => more(0)] : null;
$('re').onclick = () => { S.i = STEPS.length - 1; S.done = 0; save(); S.stop = 1; location.reload() }; $('ph').onclick = () => { document.body.classList.add('photo'); say('화면을 누르면 돌아옵니다') };
$('dn').onclick = () => { mach ^= 1; look(FV()); $('dn').textContent = mach ? '외신 보기' : '내 기계 보기' };
$('rs').onclick = () => { if ($('rs').dataset.q) { localStorage.setItem(KEY, JSON.stringify({ i: 0, t: 0, v: VER })); S.stop = 1; location.reload() } else { $('rs').dataset.q = 1; $('rs').textContent = '정말 처음부터'; setTimeout(() => { delete $('rs').dataset.q; $('rs').textContent = '처음부터 다시 짜기' }, 3000) } };
VOL.on((v, end) => { SN.on = v ? 1 : 0; if (end && v) { SN.wake(); SN.find() } }); VOL.button($('snd'), '#14181a', '#e8ece8', '#e9c860');
$('vw').onclick = () => { if (cine) return; const s = STEPS[S.i]; free ? look(FV()) : s && viewOf(s) && look(viewOf(s)) };

const pts = new Map(); let orb = false, pin2 = 0; const zoom = k => act && act.fix ? 0 : CG.r = free ? clamp(CG.r * k, mach ? 11 : 14, mach ? 30 * big() : W < H ? 74 : 66) : clamp(CG.r * k, 2.6, 24);
['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(k => addEventListener(k, () => SN.on && SN.wake(), { capture: true })); // 폰은 손을 뗄 때 소리가 켜진다
cv.onpointerdown = e => { if (document.body.classList.contains('photo')) document.body.classList.remove('photo'); pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId) } catch (x) { } if (pts.size === 2) { orb = false; act && act.up && act.up(); const [a, b] = [...pts.values()]; pin2 = Math.hypot(a[0] - b[0], a[1] - b[1]); return } orb = !(act && act.down && act.down(e.clientX, e.clientY)) };
addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (p) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin2) zoom(pin2 / d); pin2 = d; return } if (orb) { CG.a -= dx * (free ? .0036 : .0062); if (free) CG.a = clamp(CG.a, F - (mach ? .75 : 1.25), F + (mach ? .75 : 1.25)); CG.e = clamp(CG.e + dy * (free ? .003 : .0045), free ? -.55 : -.1, free ? .7 : 1.3); if (STEPS[S.i]) STEPS[S.i].usr = 1; return } } act && act.move && act.move(e.clientX, e.clientY) });
const pup = e => { pts.delete(e.pointerId); if (pts.size < 2) pin2 = 0; orb = false; act && act.up && act.up() }; addEventListener('pointerup', pup); addEventListener('pointercancel', pup);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)) }, { passive: false });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (e.target.type !== 'range' && !(act && act.fix)) { CG.a += e.key === 'ArrowLeft' ? .12 : -.12; if (free) CG.a = clamp(CG.a, F - (mach ? .75 : 1.25), F + (mach ? .75 : 1.25)) } } else if (e.key === ' ' && act && act.key && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); act.key(1) } }); addEventListener('keyup', e => { if (e.key === ' ' && act && act.key) act.key(0) });

let q0 = 1.25; function fit() { W = innerWidth; H = innerHeight; const d = devicePixelRatio || 1; PR = Math.min(2, d * q0); while (W * PR * H * PR > 4.6e6) PR *= .93; const a = W * PR | 0, b = H * PR | 0; R.setSize(a, b, false); PP.size(a, b); cam.aspect = W / H; hud.width = W * Math.min(2, d); hud.height = H * Math.min(2, d); hx.setTransform(Math.min(2, d), 0, 0, Math.min(2, d), 0, 0) } addEventListener('resize', () => { fit(); const s = STEPS[S.i]; if (s && !cine && viewOf(s)) look(viewOf(s)); if (free) look(FV()); if (BN.z >= 0) { BN.it.forEach(i => i.home = null); layout(1) } else act && act.fit && act.fit() });
// 화질 단계: 해상도 배수, 물 비침, 구석 그늘, 그림자 크기, 물 비침을 몇 장마다 그릴지
const LVL = [[1.25, 1, 1, 2048, 1], [1, 1, 1, 2048, 2], [1, 0, 1, 1024, 2], [.9, 0, 0, 1024, 2], [.72, 0, 0, 1024, 2], [.55, 0, 0, 512, 2]], setLv = ([q, w, h, s, n]) => { q0 = q; WA.on = w; WA.nth = n; PP.hq = h; if (key.shadow.mapSize.x !== s) { key.shadow.mapSize.set(s, s); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null } } fit() }, TUNE = FAST.tune('mech_lv', LVL, touch ? FAST.weak ? 4 : 3 : FAST.weak ? 2 : 0, setLv);
let awake = 0; for (const t of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'resize']) addEventListener(t, () => awake = performance.now() + 1500, { capture: true, passive: true });
let fc = 0, last = 0; const stat = [M, B].map(o => Object.values(o).filter(m => m.isMeshStandardMaterial)), LK = V(); let RPK = 0;
// 손을 떼고 가만히 있으면 초당 서른 장만 그린다
function frame(ms) { requestAnimationFrame(frame); const d = ms - last, busy = cine || free || AN.length || pts.size || act && act.big || ms < awake; if (d > 0 && d < (busy ? 10 : 29)) return; const raw = clamp(d / 1000 || .016, 0, .1); last = ms; tickAll(Math.min(.05, raw), raw); busy ? TUNE.frame(d) : TUNE.reset() }
// 불려 온 것의 몸과 얼굴
function godBody(dt) {
  const M0 = mood, br = Math.sin(now * .55) * (.3 + M0.lv); CK.tick(dt, 1); HD.position.set(TC.x + Math.sin(now * .21) * .25 * M0.lv, TC.y + br * .22 - M0.ln * 2.6, TC.z + M0.ln * 8.5); HD.rotation.set(.62 * M0.ln + .015 * br, .05 * Math.sin(now * .17) * M0.lv, .025 * Math.sin(now * .13) * M0.lv);
  for (const f of FG) { if (!f.i) { const th = PI / 2 - f.s * (FA[0] + .3 * M0.ln); f.y.position.set(Math.cos(th) * 13.4, -5.4, -Math.sin(th) * 13.4); f.y.rotation.y = th } FGpose(f, M0.cu + .03 * Math.sin(now * .5 + f.i * .8) * M0.lv) }
}
function godFace(dt) {
  const M0 = mood; EYES.forEach((e, i) => { e.op = damp(e.op, e.to, e.big ? 1.5 : 5, dt); const bl = e.big ? 1 : 1 - Math.max(0, 1 - Math.abs((now + i * 1.7) % 9 - 4) * 9), u = e.m.u; u.op.value = e.op * bl; e.g.updateWorldMatrix(true, false); LK.copy(cam.position); e.g.worldToLocal(LK).normalize(); const j = M0.gz > .5 ? .06 : .35; u.lk.value.set(clamp(lerp(jerk(now, i + 2, 1.9) * .5, LK.x, M0.gz), -.8, .8), clamp(lerp(jerk(now, i + 7, 2.3) * .4, LK.z, M0.gz), -.8, .8)); u.k.value = .5 + .4 * jerk(now, i * 3 + 1, 2.6) });
  if (fc % (touch ? 2 : 1) === 0) { GOD.updateMatrixWorld(true); tentTick(now, M0.lv, 0, M0.rs) }
}
function tickAll(dt, raw = dt) {
  now += dt; U.t.value = now; U.flow.value += dt * .5; if (!free) S.t += dt; const M0 = mood;
  for (let i = AN.length; i--;) { const a = AN[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { AN.splice(i, 1); a.e && a.e() } }
  for (const [a, b, k] of [['l', 'lx', 6], ['sp', 'spin', 1.2], ['lv', 'live', .7], ['rs', 'raise', .42], ['pt', 'part', 1.6], ['cu', 'curl', .8], ['ln', 'lean', .3], ['op', 'open', 1.1], ['gz', 'gaze', 2], ['rn', 'run', 3], ['hd', 'hand', .55], ['tl', 'tilt', .8]]) M0[a] = damp(M0[a], M0[b], k, dt);
  sc.fog.density = damp(sc.fog.density, fogG, .8, dt); U.dk.value = damp(U.dk.value, M0.dk, M0.dk ? 1.5 : 9, dt); MS.m.value = damp(MS.m.value, M0.m, 1.1, dt); MS.a.value = damp(MS.a.value, free || M0.gz > .5 ? .5 : 0, .7, dt); MS.rd.value = damp(MS.rd.value, M0.red, .8, dt); { const k = MS.rd.value; sc.fog.color.setRGB(lerp(.0392, .055, k), lerp(.102, .012, k), lerp(.094, .010, k)) } LGT.on.value = damp(LGT.on.value, M0.halo, 1.5, dt); LM.on.value = damp(LM.on.value, M0.vein * (1 + .5 * M0.pulse), 1.5, dt); CU.bm.value = damp(CU.bm.value, M0.beam, 1.4, dt); EU.ey.value = damp(EU.ey.value, EU.to || 0, 1.5, dt); LT.forEach(m => { if (m.to !== undefined) m.on.value = damp(m.on.value, m.to, 2, dt) });
  const st = STEPS[S.i], z = st ? st.z : 6; TH.t = free || !st || z === 6 && st.k !== 'place' && st.k !== 'test' ? TH.t + dt * M0.sp : M0.rn > .01 ? (TH.t || 0) + dt * M0.rn * 1.6 : TH.t; AST.open = M0.op; AST.lid = damp(AST.lid, st && st.k === 'test' ? M0.lid : M0.lens ? -1.05 : .9, 4, dt);
  CK.v = M0.sp; if (stage === sc) { CK.tick(dt); MC.pose(M0.hd, now, .05 * Math.sin(now * .4)); GT.rotation.x = -1.42 * M0.tl } else if (stage === cw) { godBody(dt); if (free) { const h = CK.th; CK.tick(dt); CK.th = h; MC.pose(M0.hd, now, .05 * Math.sin(now * .4)); GT.rotation.x = -1.42 * M0.tl } }
  camera(dt); root.visible = !(deckG.off = !!(st && st.body && !cine && C.z < -6)); deckG.visible = !deckG.off;
  if (stage === cw) godFace(dt); asmPose(); M0.pulse = Math.max(0, M0.pulse - dt * .2); const hb = Math.max(0, Math.sin(now * 4.2)) ** 8; { const far = cine || free; key.intensity = 7.4 * M0.l * (far ? .28 : 1); DTOP.material.color.setScalar(damp(DTOP.material.color.r, far ? .3 : 1, 4, dt)) } { const on = st && (st.lift || st.k === 'react') ? 1 : 0; if (on) { if (st.body) LK.copy(act && act._ && act._.T ? act._.T.c : LK); else SOCK[z].getWorldPosition(LK); U.rp.value.set(LK.x, LK.y, LK.z, 1); wl.position.copy(cam.position).lerp(LK, .35); wl.position.y += 3.2; wl.position.x += 2.4 } RPK = damp(RPK, on, 1.6, dt); U.rp.value.w = RPK * (st && st.body ? 26 : 14); wl.intensity = RPK * (st && st.body ? 3.4 : 1.5) } rim.intensity = .9 * (.25 + .75 * M0.l); back.intensity = .22 * MS.m.value; fill.intensity = .3 * M0.l + .12 * U.dk.value; S.i > I0 ? heart.position.set(0, 11.5, MZ + 4.4) : heart.position.set(0, 1.4, 0); heart.intensity = LT[0].on.value * (1.2 + 1.5 * hb) * (S.i > I0 ? 2.4 : 1); heart.distance = S.i > I0 ? 26 : 10; HL2.forEach(([m, c, i]) => m.color.copy(c).multiplyScalar(i < M0.lampN && M0.lamp ? 1 : .02));
  stat[0].forEach(x => x.envMapIntensity = .12 + .95 * Math.max(M0.l, free || cine ? .8 : 0)); PP.fin.uniforms.ex.value = damp(PP.fin.uniforms.ex.value, M0.ex, M0.ex ? 2.2 : 14, dt);
  act && act.tick && act.tick(dt); if (stage === sc) FX.tick(dt); else if (stage === cw) CT.tick(dt); SN.amb(z, stage === cw, S.i > I0); SN.run(clamp(M0.rn + (free ? .12 : 0), 0, 1) * .5, z);
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = fc++ % 2 === 0; R.info.reset(); PP.draw(cine || free || act && act.big ? .8 : clamp(C.r * .045, .18, .8), stage);
  hx.clearRect(0, 0, W, H); if (act && act.hud && !cine && !document.body.classList.contains('photo')) act.hud(); if (tipT > 0 && (tipT -= dt) <= 0) $('say').className = '';
}
S.n = STEPS.length; setInterval(() => S.stop || save(), 8000); setLv(LVL[TUNE.lv]); restore(); sc.fog.density = FOGZ[zone()]; if (S.i >= STEPS.length) { S.i = STEPS.length; ending(); Object.assign(mood, { l: .5, lv: .8, ln: .25, op: 1, gz: 1, sp: 1 }); U.dk.value = 1.1; mood.hd = mood.tl = 1; mood.cu = .75; mood.rs = .5; EYES.forEach(e => e.op = 1); sc.fog.density = .0072 } else begin(true);
requestAnimationFrame(frame);
