// 진행, 손놀림, 화면
const $ = i => document.getElementById(i), cv = $('cv'), hud = $('hud'), hx = hud.getContext('2d'), KEY = 'mech.7';
let S = { i: 0, t: 0, b: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) { } if (S.snd === 0) SN.on = 0; if (S.v !== 5) { S.i = S.done || S.v < 3 ? 0 : Math.min(S.i, 11); S.done = 0; S.v = 5 } // 열한 번째 단계까지는 예전 판과 같다
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
let W = 1, H = 1, PR = 1, now = 0, w = 0, wg = 0, act = null, ST2 = null, shake = 0, free = false, ui = true, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

// ---------- 시점
const C = { a: .5, e: .2, r: 9, y: 0, x: 0, z: 0 }, CG = { a: .8, e: .25, r: 12, y: 0, x: 0, z: 0 };
const look = (c, snap) => { const f = W / H < 1 ? Math.min(1.75, 1.12 / (W / H)) : 1; let a = c[0]; while (a - CG.a > PI) a -= TAU; while (a - CG.a < -PI) a += TAU; CG.a = a; CG.e = c[1]; CG.r = Math.min(22.5, c[2] * f); CG.y = c[3]; CG.x = c[4] || 0; CG.z = c[5] || 0; CG.wide = c[2] * f > 22.5 ? Math.min(1.7, c[2] * f / 22.5) : 1; if (snap) Object.assign(C, CG) };
function camera(dt) {
  for (const k of ['a', 'e', 'r', 'y', 'x', 'z']) C[k] = damp(C[k], CG[k], 3.6, dt); C.f = damp(C.f || 38, 38 * (CG.wide || 1), 3, dt); shake = damp(shake, 0, 7, dt);
  const s = calm ? 0 : shake, y = Math.max(FY + .35, C.y + Math.sin(C.e) * C.r); cam.position.set(C.x + Math.cos(C.a) * Math.cos(C.e) * C.r + Math.sin(now * 61) * s, y + Math.sin(now * 53) * s, C.z - Math.sin(C.a) * Math.cos(C.e) * C.r); cam.fov = C.f; cam.setViewOffset(W, H, 0, ui ? H * (W < H ? .075 : .055) : 0, W, H); cam.lookAt(C.x, C.y, C.z); cam.updateMatrixWorld();
}
const ray = new T.Raycaster(), pj = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z] };
const onPlane = (x, y, n, p) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); return ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n, p), V()) };

// ---------- 부품 묶음
const ghostM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.t, k: { value: 1 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float t,k; varying vec3 n,v; void main(){ float f=pow(1.-abs(dot(n,v)),1.7); gl_FragColor=vec4(vec3(.62,.95,.36)*(.035+f*.42)*(.72+.28*sin(t*4.))*k,1.); }' });
const bx = new T.Box3(), b1 = new T.Box3();
function unit(names, ghost) {
  root.updateMatrixWorld(true); const g = new T.Group(); bx.makeEmpty(); names.forEach(n => { const s = P[n].g, c = s.clone(); s.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.visible = true; c.traverse(m => { if (m.isMesh) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); bx.union(b1.copy(m.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(s.matrixWorld, m.parent === c ? m.matrix : new T.Matrix4()))); if (ghost) { m.material = ghostM; m.castShadow = m.receiveShadow = false; m.renderOrder = 3 } } }); g.add(c) });
  const ct = bx.getCenter(V()), sz = bx.getSize(V()); g.children.forEach(c => c.position.sub(ct)); g.position.copy(ct); return { g, c: ct, s: sz, R: sz.length() / 2, names };
}
const dirW = n => P[n].dir.clone().transformDirection(P[n].g.parent.matrixWorld);
const bolts = n => { const m = n.match(/^(claw|head|hinge|cyl)(\d)$/); return m ? [{ claw: 'cb', head: 'hb', hinge: 'fb', cyl: 'tap' }[m[1]] + m[2]] : n === 'ringgear' ? n3('gb') : n === 'carrier' ? n3('pb') : [] }; // 부품과 함께 저절로 물리는 볼트
const inst = names => names.forEach(n => { P[n].on = P[n].g.visible = true; P[n].g.position.copy(P[n].base); bolts(n).forEach(b => P[b].on = P[b].g.visible = true); SEAM[n] && seam(n) });

// ---------- 불꽃과 김
const FX = (() => {
  const N = 700, p = new Float32Array(N * 3), c = new Float32Array(N * 4), z = new Float32Array(N), v = [], g = new T.BufferGeometry(); let k = 0; for (let i = 0; i < N; i++) v.push({ l: 0 });
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('c', new T.BufferAttribute(c, 4)); g.setAttribute('z', new T.BufferAttribute(z, 1));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 c; attribute float z; uniform float h; varying vec4 k; void main(){ k=c; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.5,z*h/-q.z); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec4 k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d); gl_FragColor=vec4(k.rgb*a,k.a*a); }' })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m);
  return { m, spark(q, n, s = 1, col = [5, 2.6, .8]) { for (let i = 0; i < n; i++) { const o = v[k], a = Math.random() * TAU, b = Math.random() * 2 - .4; Object.assign(o, { l: 1, f: 1.4 + Math.random() * 2.4, g: 7 * s, k: 0, c: col, s: (.012 + Math.random() * .016) * (.6 + s * .5), v: V(Math.cos(a), b, Math.sin(a)).multiplyScalar((.6 + Math.random() * 2.6) * s) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N } },
    steam(q, d, s = 1) { const o = v[k]; Object.assign(o, { l: 1, f: 1.3, g: -.6, k: 1, c: [.5, .54, .5], s: .08 * s, v: d.clone().multiplyScalar(2.2 * s).add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.5 * s)) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N },
    mote(q) { Object.assign(v[k], { l: 1, f: .22, g: -.12, k: 0, c: [.9, 1.3, .6], s: .03 + Math.random() * .03, v: V(Math.random() - .5, .35, Math.random() - .5).multiplyScalar(.5) }); p.set([q.x, q.y, q.z], k * 3); k = (k + 1) % N },
    tick(dt) { m.material.uniforms.h.value = cv.height * 1.3; for (let i = 0; i < N; i++) { const o = v[i]; if (o.l <= 0) { z[i] = 0; continue } o.l -= dt * o.f; o.v.y -= o.g * dt; if (o.k) o.v.multiplyScalar(1 - 2.6 * dt); for (let j = 0; j < 3; j++) p[i * 3 + j] += o.v.getComponent(j) * dt; if (p[i * 3 + 1] < FY + .02 && !o.k) { p[i * 3 + 1] = FY + .02; o.v.y *= -.35 } const e = Math.max(0, o.l); if (o.k) { const a = e * .16; z[i] = o.s * (3.4 - 2.4 * e); c.set([o.c[0] * a, o.c[1] * a, o.c[2] * a, a * .8], i * 4) } else { z[i] = o.s; c.set([o.c[0] * e, o.c[1] * e * e, o.c[2] * e * e, 0], i * 4) } } for (const a in g.attributes) g.attributes[a].needsUpdate = true } };
})();
const beam = new T.Mesh(new T.CylinderGeometry(1.5, .1, 9, 40, 1, true).translate(0, 11.6, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float k; varying vec2 u; varying vec3 n,v; void main(){ float f=pow(abs(dot(n,v)),2.5)*pow(1.-u.y,1.6); gl_FragColor=vec4(vec3(.62,1.,.5)*f*k*.5,1.); }' })); sc.add(beam);
const arc = new T.PointLight(0xbfd8ff, 0, 7, 1.6); sc.add(arc);

// ---------- 글과 단추
let tipT = 0; const say = (s, bad) => { const e = $('say'); e.textContent = s; e.className = bad ? 'on bad' : 'on'; tipT = 2.4 };
const zone = () => STEPS[Math.min(S.i, STEPS.length - 1)].z;
function head() { const z = zone(), n = STEPS.filter(s => s.z === z), k = S.i - STEPS.indexOf(n[0]); $('zn').textContent = ZONE[z][0]; $('zi').innerHTML = ZONE.map((_, i) => `<i class="${i < z ? 'd' : i === z ? 'c' : ''}">${i === z ? `<b style="width:${k / n.length * 100}%"></b>` : ''}</i>`).join('') }
function card() { const z = zone(); $('ct').textContent = ZONE[z][0]; $('cn').textContent = `${z + 1} / ${ZONE.length}`; $('cp').textContent = ZONE[z][1]; $('card').className = 'on'; clearTimeout(card.t); card.t = setTimeout(() => $('card').className = '', 2800) }
function line(t, h) { $('task').textContent = t || ''; $('hint').textContent = h || ''; $('bar').hidden = !t }

const buzz = v => { try { S.snd !== 0 && navigator.vibrate && navigator.vibrate(v) } catch (e) { } };
// 끼우기는 하나뿐이다. 가까이 가면 끌려와 닿고, 자리를 찾아 내려앉아, 딸깍 물린다
// ---------- 작업대. 시계방처럼 부품을 늘어놓고 직접 집는다
// 구역마다 y 판 높이, r 가운데 구멍, top 기계 윗높이, c 시점
const ZV = { 0: { y: -1.2, r: 1.2, top: 1, c: [.5, .66, 7, -.2] }, 1: { y: .62, r: 2.1, top: 2.4, c: [.6, .74, 11, 1.1] }, 2: { y: -2.75, r: 3.1, top: .6, c: [.6, .66, 14.5, -1.6] }, 3: { y: -2.75, r: 3.1, top: .6, c: [.6, .62, 14.5, -1.2] }, 4: { y: 1.65, r: 2.45, top: 5, c: [.6, .4, 15.5, 3] }, 5: { y: FY + .03, r: 7, top: 1, c: [.7, .42, 22.5, -.4] }, 6: { y: FY + .03, r: 7, top: 4, c: [.7, .36, 22.5, .6] } };
const ZO = { y: -.02, r: 1.15, h: 0, top: 2.5, c: [.5, .44, 8.4, .85] }, zv = v => v >= 70 ? { y: FY + .03, r: 7, top: 4, c: [OA(v - 70) + .42, .3, 21, .3] } : v >= 10 ? ZO : ZV[v], tall = v => v > 3 && v < 10 || v >= 70, bare = v => v > 4 && v < 10 || v >= 70;
const viewOf = s => { if (s.k === 'cloth') { const [x, z] = HORROR.cl[s.org].p; return [Math.atan2(z, -x), .1, 5.4, FY + 1.2, x, z] } if (s.k === 'wind') return [.42, .16, 6.4, 1.3]; if (s.k !== 'place') return s.c; const c = [...zv(s.v).c]; if (W < H && bare(s.v)) c[1] = s.v > 5 ? .46 : .56, c[3] = s.v > 5 ? -3 : -4.2; return c }, nameOf = (s, n) => s.name || (/^hose/.test(n) ? '호스' : NAME[n]);
const matT = cnv(1024, 1024, (x, w) => { x.scale(2, 2); w = 512; x.fillStyle = '#1d4437'; x.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.05)'; x.fillRect(Math.random() * w, Math.random() * w, 2, 2) } x.strokeStyle = 'rgba(170,220,195,.28)'; for (let i = 0; i <= 8; i++) { x.lineWidth = i % 4 ? 1 : 2.5; x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, w); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke() }
  for (let i = 0; i < 46; i++) { const a = Math.random() * w, b = Math.random() * w, c = Math.random() * 7, l = 10 + Math.random() * 60; x.strokeStyle = Math.random() < .6 ? 'rgba(6,16,12,.6)' : 'rgba(170,190,175,.2)'; x.lineWidth = .4 + Math.random(); x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(c) * l, b + Math.sin(c) * l); x.stroke() } }); matT.wrapS = matT.wrapT = T.RepeatWrapping;
const stT = cnv(1024, 1024, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < 13; i++) { const a = Math.random() * 7, r = (.2 + Math.random() * .28) * w; blot(x, w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, 24 + Math.random() * 60, '26,13,8', .15) } });
const BN = { z: -1, it: [], m: null, clear() { this.it.forEach(i => sc.remove(i.g)); this.it = []; this.z = -1; if (this.m) { sc.remove(this.m); this.m = null } } };
const IQ = new T.Quaternion(), UP = V(0, 1, 0), qA = (v, a) => new T.Quaternion().setFromAxisAngle(v, a);
function laid(it) { // 눕힌 자세와 그때의 크기
  const u = unit(it.slot.n), h = Math.hypot(u.c.x, u.c.z), az0 = h > .3 && !it.lift ? Math.atan2(-u.c.z, u.c.x) : 0, b = new T.Box3(), Z = zv(BN.z); let q = qA(UP, -az0); const f = () => { b.makeEmpty(); u.g.children.forEach(g => g.children.forEach(m => { m.updateMatrix(); b.union(b1.copy(m.geometry.boundingBox).applyMatrix4(new T.Matrix4().compose(u.g.position.clone().set(0, 0, 0), q, V(1, 1, 1)).multiply(new T.Matrix4().compose(g.position, g.quaternion, g.scale)).multiply(m.matrix))) })) }; f();
  let s = b.getSize(V()); if (!it.lift && s.y > 1.5 * Math.max(s.x, s.z)) { q = qA(V(0, 0, 1), PI / 2).multiply(q); f(); s = b.getSize(V()) } if (s.z > s.x * 1.2) { q = qA(UP, PI / 2).multiply(q); f(); s = b.getSize(V()) }
  const yaw = Z.c[0] + PI / 2, c = b.getCenter(V()); it.q = qA(UP, yaw).multiply(q); it.b = { w: s.x, d: s.z, h: s.y, c: V(c.x, b.min.y, c.z).applyQuaternion(qA(UP, yaw)) }; it.R = u.R;
}
function goalCam(f) { const o = { ...C }, k = shake; shake = 0; Object.assign(C, CG); C.f = 38 * (CG.wide || 1); camera(0); f(); Object.assign(C, o); shake = k; camera(0) }
function layout(snap) { // 화면에서 비어 있는 자리를 찾아 놓는다. 지금 끼울 것부터
  const Z = zv(BN.z), todo = BN.it.filter(i => !i.home); if (!todo.length) return;
  goalCam(() => {
    const top = W < H ? 74 : 70, bot = H - (W < H ? 100 : 104), bx0 = [], e = Math.min(1.3, CG.e), pt = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 32; i++) for (const y of [Z.y, Z.top]) { const p = pj(az(i / 32 * TAU, y === Z.y ? Z.r : Z.r * .8, y)); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
    const cx = W / 2, cy = (y0 + y1) / 2, foot = (p, i, s) => { const k = p.k, w = i.b.w * s * k / 2 + 6, d = i.b.d * s * k / 2 * Math.sin(e); return [p.x - w, p.y - d - i.b.h * s * k * Math.cos(e) - 5, p.x + w, p.y + d + 5] }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const tw = []; if (tall(BN.z)) { const a = pj(V(0, Z.y, 0)), b = pj(V(0, 7.4, 0)), c = pj(V(0, 3, 0).add(V(-Math.sin(CG.a), 0, -Math.cos(CG.a)).multiplyScalar(2))), k = Math.abs(c[0] - W / 2); tw.push([W / 2 - k, b[1], W / 2 + k, a[1]]) } let nn = 0; const el = r => { const X = clamp(cx, r[0], r[2]), Y = clamp((y0 + y1) / 2, r[1], r[3]); return ((X - cx) / ((x1 - x0) / 2)) ** 2 + ((Y - cy) / ((y1 - y0) / 2)) ** 2 < 1 - Math.max(0, nn - 3) * .07 }, head = [W - 250, 0, W, 78];
    const st = W < H ? 9 : 14; for (let x = 10; x < W; x += st) for (let y = top; y < bot; y += st) { const w = onPlane(x, y, UP, V(0, Z.y, 0)); if (!w || w.length() > 30) continue; const a = pj(w), b = pj(w.clone().add(V(-Math.sin(CG.a), 0, -Math.cos(CG.a)).multiplyScalar(.2))); pt.push({ x, y, w, k: Math.hypot(a[0] - b[0], a[1] - b[1]) * 5, o: Math.hypot((x - cx) * (W < H ? 1.6 : 1), (y - cy) * (W < H ? 1 : 1.5)) }) } pt.sort((a, b) => a.o - b.o);
    const old = BN.it.filter(i => i.home && !i.gone).map(i => i.rect); let best = null; for (let mr = CG.r * (CG.wide || 1) * .125, n = 0; n < 11; n++, mr *= .86) { nn = n; const used = [...old, ...tw], r = []; let ok = 0; for (const i of todo) { const s = Math.min(1, mr / (Math.max(i.b.w, i.b.d) / 2), mr * 2.2 / i.b.h); for (const p of pt) { const f = foot(p, i, s); if (f[0] < 8 || f[2] > W - 8 || f[1] < top || f[3] > bot || el(f) || used.some(q => hit(f, q))) continue; used.push(f); r.push([i, p, s, f]); ok++; break } } const cur = todo.filter(i => i.i === S.i), all = cur.every(i => r.some(q => q[0] === i)); if (!best || all && !best.all || all === best.all && ok > best.ok) best = { r, ok, all }; if (ok === todo.length || all && n > 5) break }
    for (const [i, p, s, f] of best.r) { i.s = s; i.rect = f; i.home = p.w.clone().sub(i.b.c.clone().multiplyScalar(s)); i.g.visible = true; if (snap || !i.on) rest(i); i.on = 1 }
  });
}
const rest = i => { i.pc = null; i.g.position.copy(i.home); i.g.quaternion.copy(i.q); i.g.scale.setScalar(i.s) };
function setBench(z) {
  BN.clear(); BN.z = z; const Z = zv(z), o = bare(z) ? 0 : Z.c[2] * 1.05; if (o) { const g = new T.RingGeometry(Z.h === 0 ? .001 : Z.r, o, 96, 1).rotateX(-PI / 2), u = g.attributes.uv, p = g.attributes.position, k = Z.c[2] / 5.5; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: matT, roughness: .92, metalness: 0, envMapIntensity: .5 })); m.receiveShadow = true; m.position.y = Z.y; const e = new T.Mesh(ring(Z.r - .04, Z.r + .05, -.12, .02, { seg: 96, b: .01 }), M.black); Z.h === 0 || m.add(e); const sg = g.clone(), su = sg.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, p.getX(i) / o / 2 + .5, p.getZ(i) / o / 2 + .5); const sm = new T.Mesh(sg, new T.MeshStandardMaterial({ map: stT, transparent: true, roughness: .95, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.receiveShadow = true; sm.position.y = .004; m.add(sm); BN.m = m; sc.add(m) }
  STEPS.forEach((s, i) => { if (s.v !== z || s.k !== 'place' || i < S.i) return; const us = s.lift === 1 ? [Object.keys(P).filter(n => P[n].on && !P[n].org)] : s.u; s.slots = us.map(n => ({ n })); s.slots.forEach((l, j) => { const g = unit(l.n).g, it = { i, j, slot: l, g, lift: s.lift, nm: nameOf(s, l.n[0]) }; g.visible = false; g.traverse(m => m.it = it); sc.add(g); BN.it.push(it); laid(it) }) });
}
const ghostG = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x6a4a10, transparent: true, opacity: .3, depthWrite: false, metalness: 0, roughness: 1 });

// ---------- 손놀림별 처리기. down이 참을 돌려주면 시점 돌리기를 막는다
const K = {};
// 자리 가까이에서 끌림이 생기고, 쥔 채로 대고 있으면 미세하게 흔들리며 자리를 찾고, 찾으면 짧게 내려앉아 물린다. 시계방과 같은 값이다. 중간에 놓으면 걸쳐 있다
K.place = st => {
  if (BN.z !== st.v) setBench(st.v); if (st.lift === 1) { inst(st.u); jig.visible = false; st.slots[0].n.forEach(n => P[n].g.visible = false) } layout();
  const mine = () => BN.it.filter(i => i.i === S.i && !i.gone), left = [...st.slots]; let h = null, gh = [], end = 0; const swap = st.same && (() => { const q = st.slots.map(l => P[l.n[0]].g.getWorldQuaternion(new T.Quaternion())); return q.length > 1 && q[0].angleTo(q[1]) > .01 })();
  const ghost = on => { gh.forEach(g => sc.remove(g)); gh = []; if (on) (swap ? left : [h.it.slot]).forEach(l => { const g = unit(l.n, 1).g; g.traverse(m => { if (m.isMesh) m.material = ghostG }); g.slot = l; sc.add(g); gh.push(g) }) };
  const cen = l => { const u = unit(l.n); return { l, c: u.c, d: st.graft === undefined ? dirW(l.n[0]) : az(OA(st.graft), 1), R: u.R, u } };
  const lift = () => touch ? 48 : 0, dist = c => { const p = pj(c), x = h.x - h.ox, y = h.y - h.oy; return Math.min(Math.hypot(p[0] - x, p[1] - y + lift()), Math.hypot(p[0] - x, p[1] - y)) }, pxR = (c, R) => { const a = pj(c), b = pj(c.clone().add(V(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(R))); return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  function face(it, t) { if (it.fc === t.l) return; const a = it.g.children[0].quaternion.clone(), b = t.u.g.children[0].quaternion; it.g.children.forEach((m, i) => { m.quaternion.copy(t.u.g.children[i].quaternion); m.position.copy(t.u.g.children[i].position) }); it.g.quaternion.multiply(a).multiply(b.clone().invert()); it.fc = t.l }
  function pick(x, y) { const L0 = BN.it.filter(i => i.on && !i.gone); ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); const r = ray.intersectObjects(L0.map(i => i.g), true)[0]; if (r) return r.object.it; let b = null, m = touch ? 40 : 22; for (const i of L0) { const p = pj(i.g.position), d = Math.hypot(p[0] - x, p[1] - y) - pxR(i.g.position, i.R * i.s) * .7 - (i.i === S.i ? 6 : 0); if (d < m) m = d, b = i } return b }
  function grab(it, x, y, lock) { w = 0; ORG.forEach(o => { if (o.tw) { o.tw = 0; o.tick(o, 0, o.t); o.g.updateMatrixWorld(true) } }); it.mv = (it.mv || 0) + 1; const f = BN.it.find(i => !i.gone && i.i === S.i); let no = ''; if (it.i !== S.i) no = f.nm + ' 먼저 들어가야 합니다'; else if (st.order && it.slot !== left[0]) no = '더 큰 날개판이 먼저 들어가야 합니다'; h = { it, x, y, px: x, py: y, pr: 0, st: 0, no, lock, ts: (swap ? left.filter(l => !mine().some(i => i !== it && i.pc && i.pc.l === l)) : [it.slot]).map(cen), ox: 0, oy: 0 }; if (it.pc) { const t = h.ts.find(q => q.l === it.pc.l), p = pj(t.c); Object.assign(h, { t, st: 1, pr: it.pc.pr, ox: x - p[0], oy: y - p[1] }); if (h.pr > .55) h.st = 2; it.pc = null } if (it.fc === undefined) it.fc = it.slot; if (no) say(no, 1); else ghost(1); $('card').className = ''; SN.wake(); SN.pick() }
  function home(it) { it.pc = null; const n = it.mv = (it.mv || 0) + 1, a = it.g.position.clone(), q = it.g.quaternion.clone(), s = it.g.scale.x, k = CG.r * .05; laid(it); if (it.fc !== it.slot) { const o = it.fc; it.fc = o; face(it, cen(it.slot)); q.copy(it.g.quaternion) } anim(.4, t => { if (it.mv !== n) return; const e = ease(t); it.g.position.lerpVectors(a, it.home, e); it.g.position.y += Math.sin(e * PI) * k; it.g.quaternion.copy(q).slerp(it.q, e); it.g.scale.setScalar(lerp(s, it.s, e)) }) }
  function put(t) {
    const it = h.it, a = it.g.position.clone(), q = it.g.quaternion.clone(), s = it.g.scale.x; h = null; ghost(0); left.splice(left.indexOf(t.l), 1); it.gone = 1; const o = it.slot; if (o !== t.l) { const j = BN.it.find(i => i !== it && i.i === S.i && i.slot === t.l); if (j) { if (j.fc === undefined) j.fc = j.slot; j.slot = o; face(j, cen(o)); laid(j); rest(j) } }
    SN.pick(); anim(a.distanceTo(t.c) < t.R * .3 ? .07 : .2, k => { const e = ease(k); it.g.position.lerpVectors(a, t.c, e); it.g.quaternion.copy(q).slerp(IQ, e); it.g.scale.setScalar(lerp(s, 1, e)) }, () => {
      sc.remove(it.g); inst(t.l.n); BN.it.some(i => !i.home && !i.gone) && layout(); SN.seat(clamp(t.R * 9, 3, 40)); buzz(14); const m = t.l.n.length < 4 ? t.l.n : [], A = clamp(t.R * .025, .006, .04);
      anim(.22, k => { const u = k * .22, e = k < 1 ? Math.exp(-u * 26) * Math.abs(Math.sin(u * 58)) * A : 0; m.forEach(n => P[n].g.position.copy(P[n].base).addScaledVector(P[n].dir, e)) }); if (st.org > 1 && left.length + 1) ORG[st.org].tw = 1; if (st.rest && left.length && st.slots.length - left.length >= st.rest && !end) return crawl(); if (!left.length && !end) { end = 1; setTimeout(next, 260) }
    });
  }
  function crawl() { // 정한 만큼 끼우면 나머지는 스스로 기어 들어간다
    end = 1; const its = mine(); left.length = 0; say('나머지가 스스로 움직입니다'); const go = n => {
      const it = its[n]; if (!it) return setTimeout(next, 500); it.gone = 1; if (it.fc === undefined) it.fc = it.slot; const t = cen(it.slot); face(it, t); it.g.visible = true; if (!it.on) { it.g.position.copy(onPlane(W * (n % 2 ? .2 : .8), H * .92, UP, V(0, zv(BN.z).y, 0)) || t.c); it.g.scale.setScalar(.5) }
      const a = it.g.position.clone(), q = it.g.quaternion.clone(), s = it.g.scale.x, b = t.c.clone().addScaledVector(t.d, clamp(t.R * .5, .2, 1)), v = V(); let ph = 0; anim(Math.max(its.length > 12 ? .3 : .55, .95 - n * .1), k => { const e = Math.min(1, k / .82), u = ease(e), f = e < 1 ? 0 : ease((k - .82) / .18); if (Math.floor(e * 6) > ph) { ph++; SN.tick(500 + ph * 90) } v.lerpVectors(a, b, u); v.y += Math.abs(Math.sin(e * PI * 6)) * t.R * .16 * (1 - e) + Math.sin(e * PI) * t.R * .5; it.g.position.lerpVectors(v, t.c, f); it.g.quaternion.copy(q).slerp(IQ, u).multiply(qA(UP, Math.sin(e * PI * 6) * .22 * (1 - e))); it.g.scale.setScalar(lerp(s, 1, u)) }, () => { sc.remove(it.g); inst(it.slot.n); SN.seat(clamp(t.R * 9, 3, 40)); buzz(8); go(n + 1) }) }; setTimeout(() => go(0), 350);
  }
  function carry(dt) {
    const it = h.it, g = it.g, mv = Math.hypot(h.x - h.px, h.y - h.py); h.px = h.x; h.py = h.y; let t = null, m = 1e9; if (!h.no) for (const q of h.ts) { const d = h.lock ? 0 : dist(q.c); if (h.st && q === h.t) { t = q; m = d; break } if (d < m) m = d, t = q }
    const pr = t ? clamp(pxR(t.c, t.R) * .3, 20, 46) * (touch ? 1.5 : 1) : 1, n = cam.getWorldDirection(V()), w0 = onPlane(h.x - h.ox, h.y - h.oy - lift(), n, t ? t.c : it.home) || g.position.clone(), u = t ? clamp(1 - (m - pr) / (pr * 2 + 60), 0, 1) : 0, L = t ? clamp(t.R * .2, .06, .4) : 0; let p = w0, qt = IQ;
    if (t) {
      face(it, t); const pull = clamp(1 - m / (pr * 2.2), 0, 1) ** .7 * .9; p = w0.clone().lerp(t.c, pull).addScaledVector(t.d, L + (1 - ease(u)) * clamp(t.R * .7, .3, 1.5));
      if (m < pr * (h.st ? 1.25 : 1)) {
        if (!h.st) { h.st = 1; h.t = t; SN.touch(); buzz(6) } h.pr = Math.min(1, h.pr + dt * 1.15 + (h.lock ? 0 : mv * .0045)); const s = h.pr; if (s > .55 && h.st < 2) { h.st = 2; SN.find(); buzz(8) }
        const j = (1 - s) * clamp(t.R * .032, .01, .07), T1 = h.T1 = (h.T1 || 0) + dt, X = V(1, 0, 0).applyQuaternion(cam.quaternion), Y = V(0, 1, 0).applyQuaternion(cam.quaternion), o = X.multiplyScalar(Math.sin(T1 * 23) * j).addScaledVector(Y, Math.cos(T1 * 19) * j).addScaledVector(w0.clone().sub(t.c), h.lock ? 0 : .1 * (1 - s)); o.addScaledVector(t.d, -o.dot(t.d));
        p = t.c.clone().addScaledVector(t.d, L * (s < .55 ? 1 - s * .7 : .62 * (1 - (s - .55) / .45) ** 1.6 + .02)).add(o); qt = qA(V(Math.sin(T1 * 11), 0, Math.cos(T1 * 13)).normalize(), (1 - s) * .05); if (s >= 1) return put(t);
      } else if (h.st) { h.st = 0; h.pr = 0; SN.pick() }
    }
    g.position.lerp(p, 1 - Math.exp(-dt * (h.st ? 30 : 20))); g.quaternion.slerp(t ? qt : it.q, 1 - Math.exp(-dt * (h.st ? 22 : 14))); g.scale.setScalar(damp(g.scale.x, t ? 1 : it.s, 9, dt));
    ghostG.opacity = h.st ? .12 : .24 + .08 * Math.sin(now * 5);
  }
  return { get _() { return { h, left, mine, st, pick, end } }, down(x, y) { if (h || end) return true; const i = pick(x, y); if (i) { grab(i, x, y); return true } }, move(x, y) { if (h && !h.lock) { h.x = x; h.y = y } else if (!h && !touch) { const t = performance.now(); if (t - (pick.t || 0) > 90) { pick.t = t; cv.style.cursor = pick(x, y) ? 'grab' : '' } } },
    up() { if (!h || h.lock) return; const i = h.it; if (h.st && !h.no) { i.pc = { l: h.t.l, pr: h.pr }; SN.touch(); h = null; ghost(0); return } h = null; ghost(0); home(i) }, key(d) { if (d && !h && !end) { const i = st.order ? mine().find(i => i.slot === left[0]) : mine().find(i => i.pc) || mine()[0]; i && i.home && grab(i, 0, 0, 1) } },
    tick(dt) { if (h) carry(dt) }, hud() { if (h || end) return; const i = st.order ? mine().find(i => i.slot === left[0]) : (mine().find(i => i.pc) || mine().find(i => i.home)); if (!i || !i.home) return; const u = i.uc || (i.uc = {}); if (u.s !== i.slot || u.th !== ST.th) { const c = cen(i.slot); Object.assign(u, { s: i.slot, th: ST.th, c: c.c, R: c.R }) } for (const [c, r] of [[i.g.position, i.R * i.s], [u.c, u.R]]) { const p = pj(c); circle(p[0], p[1], clamp(pxR(c, r) * .9, 20, Math.min(W, H) * .13), '#ffe08a', 3) } },
    quit() { ghost(0); if (h) home(h.it); h = null; cv.style.cursor = '' } };
};

const SEAM = { deck: [1.115, -1.9], collar: [1.385, 5.27] }, seamM = new T.MeshStandardMaterial({ color: 0x55565a, metalness: .9, roughness: .45 });
function seam(k) { if (root.getObjectByName('seam_' + k)) return; const [r, y] = SEAM[k], m = new T.Mesh(new T.TorusGeometry(r, .026, 8, 200).rotateX(PI / 2), seamM); m.position.y = y; m.name = 'seam_' + k; root.add(m) }

// 천을 당겨 걷는다
K.cloth = st => {
  BN.clear(); const c = HORROR.cl[st.org]; let p = 0, d = null, on = 0, t = 0, sd = 1, mvd = 0; c.m.act = 1; const at = () => pj(V(c.p[0], FY + 1.2, c.p[1])), rr = () => { const a = pj(V(c.p[0], FY + 2.4, c.p[1])), b = at(); return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  const go = () => { if (on) return; on = 1; d = null; SN.cloth(1); const a = p; anim(.75, k => c.pull(lerp(a, 1, ease(k)), sd), () => setTimeout(next, 900)) };
  return { down(x, y) { const q = at(); if (!on && Math.hypot(x - q[0], y - q[1]) < rr() * 1.5) { d = [x, y]; mvd = 0; SN.wake(); SN.cloth(.4); return true } }, move(x, y) { if (!d) return; const l = Math.hypot(x - d[0], y - d[1]); if (Math.abs(x - d[0]) > 1) sd = Math.sign(x - d[0]) * (Math.sin(CG.a) > -2 ? 1 : 1); mvd += l; p = Math.min(1, p + l / (H * .4)); d = [x, y]; if (p > .55) go() }, up() { if (d && mvd < 6) { p += .3; p > .55 && go() } d = null }, key(k) { k && go() },
    tick(dt) { t += dt; if (!on) c.pull(p, sd, (st.org > 2 ? .012 * st.org : .008) * Math.sin(t * (st.org === 5 ? 5.4 : 1.6))) }, hud() { if (!on && !d) { const q = at(); circle(q[0], q[1], rr() * 1.1, '#ffe08a', 3) } }, quit() { c.m.act = 0 } };
};
// 꾹 눌러 태엽을 감으면 깨어난다
K.wind = st => {
  BN.clear(); const O = ORG[st.org]; let rdy = !O.up; if (O.up) { poseUp(O, 1); SN.clunk(.3); anim(1.1, k => poseUp(O, 1 - ease(k)), () => { rdy = 1; SN.clunk(.4) }) } let t = 0, dn = 0, on = 0, s = 0, tk = 0; const m = new T.Mesh(new T.CircleGeometry(5, 80).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: matT, roughness: .92, metalness: 0, envMapIntensity: .5 })); m.position.y = -.02; m.receiveShadow = true; sc.add(m);
  return { down(x, y) { const [cx, cy, r] = pan(); if (rdy && !on && Math.hypot(x - cx, y - cy) < r * 1.3) { dn = 1; SN.wake(); return true } }, up() { dn = 0 }, key(k) { dn = on || !rdy ? 0 : k },
    tick(dt) { if (on) { s += dt; if (!st.usr) CG.a += dt * .1 * Math.cos(s * .6); if (s > on) { on = 1e9; next() } return } if (dn) { t += dt; O.w += dt * 5; if ((tk -= dt) < 0) { tk = .13; SN.tick(900 + t * 260); buzz(4) } if (rdy) O.g.rotation.z = Math.sin(t * 50) * .003 * t; if (t > 3.2) { on = 6.5; dn = 0; O.g.rotation.z = 0; O.on = 1; O.t = 0; lit['o' + O.k] = 1; SN.lock(); SN.org(O.k); buzz(30); line(O.wake) } } },
    hud() { if (on || !rdy) return; const [x, y, r] = pan(), d = (o, c, k) => { hx.fillStyle = c; hx.beginPath(); hx.arc(x, y + o, k, 0, TAU); hx.fill() }; d(0, 'rgba(12,13,15,.8)', r * 1.14); d(3, '#6b4a12', r * .9); d(dn ? 2 : -5, dn ? '#b98a2c' : '#d8a63c', r * .88); hx.fillStyle = '#17120a'; hx.font = `600 ${r * .3 | 0}px "IBM Plex Sans KR"`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText('꾹 눌러', x, y - r * .2 + (dn ? 2 : -5)); hx.fillText('감기', x, y + r * .2 + (dn ? 2 : -5)) }, quit() { sc.remove(m); O.g.rotation.z = 0; lit['o' + O.k] = .6 } };
};
K.test = st => {
  BN.clear();  let t = 0, big = st.z === 0; wg = st.spin; ZONE[st.z][2].forEach(k => lit[k] = 1); big ? SN.wakeup() : SN.wake(); const a0 = CG.a, len = big ? 3.6 : 5;
  return { tick(dt) { t += dt; if (!st.usr) CG.a += dt * .13; if (t > len - 1.8) wg = 0; if (t > len) next() }, hud() { }, quit() { wg = 0; ZONE[st.z][2].forEach(k => lit[k] = .3) } };
};

// ---------- 시동. 단추 하나
const pan = () => { const r = clamp(Math.min(W * .2, H * .1), 58, 84); return [W / 2, H - r - (W < H ? 150 : 128), r] };
K.start = () => {
  BN.clear();  let on = 0, p = 0; const go = () => { if (on) return; on = 1; SN.wake(); anim(.12, t => p = t, () => { SN.lock(); SN.clunk(.7); buzz(20); shake = .05; Object.keys(L).forEach(k => lit[k] = 1); wg = 2; setTimeout(next, 900) }) };
  return { down(x, y) { const [cx, cy, r] = pan(); if (Math.hypot(x - cx, y - cy) < r * 1.25) { go(); return true } }, key(d) { d && go() }, tick() { }, quit() { },
    hud() { const [x, y, r] = pan(), d = (o, c, k) => { hx.fillStyle = c; hx.beginPath(); hx.arc(x, y + o, k, 0, TAU); hx.fill() }; d(0, 'rgba(12,13,15,.8)', r * 1.18); d(4, '#7a2412', r * .92); d(-6 + p * 9, on && p >= 1 ? '#c8ff6a' : '#e2532d', r * .9); hx.fillStyle = on && p >= 1 ? '#14161a' : '#fff'; hx.font = `600 ${r * .4 | 0}px "IBM Plex Sans KR"`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText('시동', x, y - 6 + p * 9) } };
};
// 시동을 걸면: 잘 돌다가 죽고, 어둠 속에서 눈을 뜨고, 다리로 일어서고, 일곱 개가 모두 이쪽을 본다
const aE = a => W < H ? OA(0) + .22 : a; // 세로 화면이면 렌즈가 정면에 온다
K.finale = () => {
  let t = 0, i = 0; S.done = 1; save(); document.body.classList.add('show'); wg = 5; SN.wakeup(); Object.keys(L).forEach(k => lit[k] = 1.15); look([C.a, .06, 21, .2]); ORG.forEach(O => { O.on = 0; O.a = 0 }); let a0 = C.a, a1 = a0; const off = () => Object.keys(L).forEach(k => lit[k] = 0), hide = v => { root.visible = orgs.visible = !v };
  // 눈을 뜰 때 앞을 가리지 않게 고리와 집게를 비켜 놓는다
  const clearView = () => { a1 = (Math.round(CG.a / (TAU / 3) - .5) + .5) * TAU / 3; a0 = a1; let best = -1, bt = ST.th; for (let k = 0; k < 900; k++) { ST.th = bt0 + k * .11; pose(); let m = 9; RG.forEach(([r, tl], i) => { for (const d of [-.22, 0, .22]) m = Math.min(m, Math.abs(RY + r * Math.sin(tl) * Math.cos(a1 + d - hoops[i].rotation.y) - .06)) }); if (m > best) { best = m; bt = ST.th } } ST.th = bt; mood.clr = best }; const bt0 = ST.th;
  const EV = [
    [4.6, () => { wg = 0; SN.dead(); shake = .04; mood.lx = .18; off() }], [5.3, () => mood.lx = .55], [5.8, () => { mood.lx = 0; mood.ex = 0 }],
    [7.6, () => { clearView(); mood.ex = 1; mood.red = 1; mood.lx = .02; GLOW.copy(GR); look([a1, .1, 13, .4], 1) }],
    ...ORG.map((O, k) => [8.2 + k * .55, () => { lit['o' + k] = 1.5; SN.relay(1 + hz(k) * .12); buzz(12) }]),
    [12.6, () => { look([a1, .03, 6, .05]); lit.core = 1; heart0 = 1; SN.groan(2.6, 50) }], [14.2, () => { mood.eye = 1; SN.stare() }],
    [18.6, () => { mood.lx = .4; look([aE(a0 + .5), .0, 25, 1.2]); Object.keys(L).forEach(k => lit[k] = lit[k] || .8) }], [19.6, () => { ST.og = 1; SN.groan(4.6, 62) }], ...[0, 1, 2, 3, 4, 5, 6].map(k => [20.6 + k * .42, () => { SN.foot(.9); shake = .05; buzz(16) }]),
    [24.6, () => { ORG.forEach(O => O.on = 1); mood.live = 1; SN.groan(3, 88); mood.lx = .6 }], [25.4, () => look([aE(a0 + .5), .0, 24, 3])],
    [31.4, () => { SN.relay(.6); mood.lx = 0; mood.ex = 0 }], [32.6, () => { hide(1); mood.ex = 1; mood.lx = 1; mood.eye = 0; look([aE(a0 + .5), .16, 20, 0], 1); SN.relay(1.3) }], [34.4, () => SN.foot(.35)], [35.2, () => SN.foot(.5)], [35.9, () => SN.foot(.7)], [36.5, () => SN.foot(1)],
    [36.9, () => { SN.relay(.5); mood.lx = 0; mood.ex = 0 }], [38.6, () => { hide(0); mood.eye = 1; mood.ex = 1; mood.lx = .6; mood.near = 1; SN.relay(.8); SN.stare(); shake = .06; buzz(60) }], [45, () => { mood.near = 0; mood.lx = .85; look([aE(a0 + .5), .03, 26, 2.8]) }], [50, () => next()]];
  return { tick(dt) { t += dt; while (EV[i] && t >= EV[i][0]) EV[i++][1](); if (t < 4.6) CG.a += dt * .16; else if (t > 25.4 && t < 31) { CG.a += W < H ? 0 : dt * .07; CG.r = Math.max(18, CG.r - dt * .9) } else if (t > 32.6 && t < 36.9) CG.a += W < H ? 0 : dt * .03; if (S.i !== STEPS.length - 1) return }, hud() { }, quit() { document.body.classList.remove('show'); hide(0) } };
};
let heart0 = 0; const BN0 = M.bone.color.clone(); const GG = GLOW.clone(), GR = new T.Color(1, .085, .03);

// ---------- 화면 위 그림
const circle = (x, y, r, c, l = 2) => { hx.strokeStyle = c; hx.lineWidth = l; hx.beginPath(); hx.arc(x, y, r, 0, TAU); hx.stroke() }, poly = (p, c, l, d) => { hx.strokeStyle = c; hx.lineWidth = l; hx.setLineDash(d || []); hx.beginPath(); p.forEach(q => hx.lineTo(q[0], q[1])); hx.stroke(); hx.setLineDash([]) };
const panel = (x, y, w, h, r = 8) => { hx.fillStyle = 'rgba(12,13,15,.72)'; hx.beginPath(); hx.moveTo(x + r, y); hx.arcTo(x + w, y, x + w, y + h, r); hx.arcTo(x + w, y + h, x, y + h, r); hx.arcTo(x, y + h, x, y, r); hx.arcTo(x, y, x + w, y, r); hx.fill() };
// ---------- 흐름
const AN = []; const anim = (d, f, e) => AN.push({ t: 0, d, f, e }), lit = Object.fromEntries(Object.keys(L).map(k => [k, 0])), mood = { v: 0, g: 0, lx: 1, l: 1, ex: 1, eye: 0, live: 0, near: 0, n: 0 };
const OI = ORG.map((_, k) => [STEPS.findIndex(s => s.org === k), STEPS.findIndex(s => s.org === k && s.k === 'wind'), STEPS.findIndex(s => s.graft === k)]);
function orgState() { // 장기마다 어디에 있는지: 천 아래, 작업대, 상자 위, 뼈대
  let b = 0; OI.forEach(([c, d, g], k) => { const O = ORG[k], n = S.i, w = n >= g ? 'rib' : n > d ? 'box' : n > c ? 'bench' : ''; if (w === 'bench') b = 1; orgAt(O, w, STEPS[n] && STEPS[n].k === 'wind'); O.on = n > d && n !== g; if (n === g) O.a = 0; for (const m in P) if (P[m].org === O) P[m].g.visible = P[m].on && n !== g && !(w === 'rib' && /_(base|key)$/.test(m)); if (n > d) lit['o' + k] = Math.max(lit['o' + k], .6); if (!O.on) O.tick(O, 0, O.t); O.g.updateMatrixWorld(true); HORROR.cl[k].set(n > c, w === 'box' || w === 'rib') }); root.visible = !b; jig.visible = !b && !P.deck.on;
}
function begin(first) {
  const st = STEPS[S.i]; if (!st) return ending(); orgState(); if (first || !STEPS[S.i - 1] || STEPS[S.i - 1].z !== st.z) card(); head(); line(st.t, st.h); if (viewOf(st) && (first || st.k !== 'place' || BN.z !== st.v)) look(viewOf(st), first); ui = true;
  const go = () => { if (act === null) act = K[st.k](st) }; if (Math.abs(w) > .02 && st.k !== 'test' && st.k !== 'start' && st.k !== 'finale') { wg = 0; wait = go } else go();
}
let wait = null; function next() { act && act.quit(); act = null; const st = STEPS[S.i]; if (!st) return; S.i++; save(); if (S.i < STEPS.length) begin() }
function restore() { for (let i = 0; i < S.i; i++) { const s = STEPS[i]; if (s.u) s.u.forEach(n => inst([].concat(n))); if (s.k === 'test' || s.k === 'wind') ZONE[s.z][2].forEach(k => lit[k] = .3) } if (P.deck.on) jig.visible = false; hook.visible = trolley.visible = false }
function ending() { S.i = STEPS.length; save(); act = null; free = true; ui = false; BN.clear(); inst(Object.keys(P)); orgState(); jig.visible = hook.visible = false; Object.keys(L).forEach(k => lit[k] = 1.1); Object.assign(mood, { g: 1, lx: .85, ex: 1, eye: 1, live: 1, near: 0 }); GLOW.copy(GR); heart0 = 1; wg = 2.2; ST.og = 1; $('sp').value = 2.2; $('bar').hidden = true; $('hd').hidden = true; $('end').hidden = false; const m = Math.max(1, Math.round(S.t / 60)); $('es').textContent = `부품 ${Object.values(P).filter(o => !o.bolt).length}개, ${m >= 60 ? (m / 60 | 0) + '시간 ' : ''}${m % 60}분`; look([C.a, .03, 26, 2.8]) }
$('re').onclick = () => { S.i = STEPS.length - 1; S.done = 0; save(); location.reload() }; $('sp').oninput = e => wg = +e.target.value; $('xp').oninput = e => ST.xg = +e.target.value; $('op').oninput = e => ST.og = +e.target.value; $('lt').onclick = () => { mood.g = mood.g ? 0 : 1; $('lt').textContent = mood.g ? '격납고 불 켜기' : '격납고 불 끄기' }; $('ph').onclick = () => { document.body.classList.add('photo'); say('화면을 누르면 돌아옵니다') };
$('rs').onclick = () => { if ($('rs').dataset.q) { localStorage.setItem(KEY, JSON.stringify({ i: 0, t: 0, b: 0, snd: SN.on, v: 5 })); location.reload() } else { $('rs').dataset.q = 1; $('rs').textContent = '정말 처음부터'; setTimeout(() => { delete $('rs').dataset.q; $('rs').textContent = '처음부터 다시 짜기' }, 3000) } };
$('snd').onclick = () => { SN.on = 1 - SN.on; S.snd = SN.on; save(); sui() }; const sui = () => { $('snd').textContent = SN.on ? '소리 켬' : '소리 끔'; $('snd').setAttribute('aria-pressed', !!SN.on) }; sui();
$('vw').onclick = () => { const s = STEPS[S.i]; free ? look([aE(C.a), .03, 26, 2.8]) : s && viewOf(s) && look(viewOf(s)) };

const pts = new Map(); let orb = false, pin2 = 0;
['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(k => addEventListener(k, () => SN.on && SN.wake(), { capture: true })); // 폰은 손을 뗄 때 소리가 켜진다
cv.onpointerdown = e => { if (document.body.classList.contains('photo')) document.body.classList.remove('photo'); $('card').className = ''; pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId) } catch (x) { } if (pts.size === 2) { orb = false; act && act.up && act.up(); const [a, b] = [...pts.values()]; pin2 = Math.hypot(a[0] - b[0], a[1] - b[1]); return } orb = !(act && act.down && act.down(e.clientX, e.clientY)) };
addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (p) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin2) CG.r = clamp(CG.r * pin2 / d, 2.4, 27); pin2 = d; return } if (orb) { CG.a -= dx * .0062; CG.e = clamp(CG.e + dy * .0045, -.32, 1.3); if (STEPS[S.i]) STEPS[S.i].usr = 1; return } } act && act.move && act.move(e.clientX, e.clientY) });
const pup = e => { pts.delete(e.pointerId); if (pts.size < 2) pin2 = 0; orb = false; act && act.up && act.up() }; addEventListener('pointerup', pup); addEventListener('pointercancel', pup);
cv.addEventListener('wheel', e => { e.preventDefault(); CG.r = clamp(CG.r * Math.exp(e.deltaY * .0011), 2.4, 27) }, { passive: false });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (e.target.type !== 'range') CG.a += e.key === 'ArrowLeft' ? .12 : -.12 } else if (e.key === ' ' && act && act.key && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); act.key(1) } }); addEventListener('keyup', e => { if (e.key === ' ' && act && act.key) act.key(0) });

let q0 = touch ? 1 : 1.35; function fit() { W = innerWidth; H = innerHeight; const d = devicePixelRatio || 1; PR = Math.min(2, d * q0); while (W * PR * H * PR > 5.2e6) PR *= .93; const a = W * PR | 0, b = H * PR | 0; R.setSize(a, b, false); PP.size(a, b); cam.aspect = W / H; hud.width = W * Math.min(2, d); hud.height = H * Math.min(2, d); hx.setTransform(Math.min(2, d), 0, 0, Math.min(2, d), 0, 0) } addEventListener('resize', () => { fit(); const s = STEPS[S.i]; if (s && viewOf(s)) look(viewOf(s)); if (BN.z >= 0) { BN.it.forEach(i => i.home = null); layout(1) } });
let slow = 0, fc = 0, last = 0;
const stat = Object.values(M).filter(m => m.isMeshStandardMaterial);
function frame(ms) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (ms - last) / 1000 || .016); last = ms; tickAll(Math.min(.05, raw), raw);
}
const aC = V(); ST.foot = () => { free || mood.live ? SN.foot(.22) : 0 };
// 불이 켜지면 렌즈가 코앞에 있다
function nearCam() { const O = ORG[0], f = V(1, 0, 0).applyQuaternion(O.g.quaternion), c = O.c.getWorldPosition(V()), d = V(cam.position.x, c.y, cam.position.z).sub(c).setLength(W < H ? 5.2 : 3.1); cam.position.copy(c).add(d); cam.position.y -= .35; cam.clearViewOffset(); cam.lookAt(c.x, c.y + .05, c.z); cam.updateMatrixWorld() }
function tickAll(dt, raw = dt) {
  now += dt; U.t.value = now; const fz = free && orb; if (!fz) ST.t += dt; if (fz !== mood.fz) { mood.fz = fz; fz && SN.relay(.45) } mood.l = damp(mood.l, mood.lx, 9, dt); ST.live = damp(ST.live, mood.live, .9, dt); U.eye.value = damp(U.eye.value, mood.eye, 2.2, dt); HORROR.k = mood.l; M.bone.color.copy(BN0).multiplyScalar(1 - .6 * mood.v); if (!free) S.t += dt; if (raw > .034 && raw < .099) slow += raw > .05 ? 2 : 1; else slow = Math.max(0, slow - .6); if (slow > 70 && now > 5) { slow = 0; if (PP.hq) PP.hq = 0; else if (q0 > .62) { q0 *= .8; fit() } }
  for (let i = AN.length; i--;) { const a = AN[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { AN.splice(i, 1); a.e && a.e() } }
  w = damp(w, wg, wg > w ? .9 : 2.6, dt); if (wg === 0 && w < .02) w = 0; if (wait && w === 0) { const f = wait; wait = null; f() }
  ST.th += fz ? 0 : w * dt; U.flow.value += dt * (.12 + w * .22); ST.open = damp(ST.open, ST.og || 0, .9, dt); ST.ex = damp(ST.ex, ST.xg || 0, 4, dt); if (Math.abs(ST.ex) < .0005) ST.ex = 0;
  for (const k in L) L[k].on.value = damp(L[k].on.value, lit[k], 2.2, dt); mood.v = damp(mood.v, mood.g, 1.4, dt);
  const m = mood.v; key.intensity = 3 * HORROR.dim * (1 - .72 * m) * mood.l; rim.intensity = (.75 + .5 * m) * mood.l; rim.color.setRGB(.33 + .05 * m, .53 - .08 * m, 1); beam.material.uniforms.k.value = 0; if (m > .5 && mood.live && w > 1 && Math.random() < .5) FX.mote(az(Math.random() * TAU, 1 + Math.random() * 5.5, FY + Math.random() * 3)); fill.intensity = .22 * (1 - .4 * m) * mood.l; heart.color.copy(GLOW); heart.position.y = root.position.y; heart.intensity = L.core.on.value * (.7 + 1.5 * m) * (1 + .08 * Math.sin(now * 3)); stat.forEach(x => x.envMapIntensity = (1 - .45 * m) * (.06 + .94 * mood.l)); PP.fin.uniforms.ex.value = (1 + .1 * m) * mood.ex;
  act && act.tick && act.tick(dt); pose(); if (P.sh0.on) { root.updateMatrixWorld(true); const s = ST.live; armTick(dt, s, aC.copy(cam.position).sub(root.position), ST.t, fz) } camera(dt); if (mood.near) nearCam(); FX.tick(dt); orgTick(dt, fz); HORROR.tick(now, m); SN.amb(zone(), ORG[1].on && mood.ex, ORG[5].on || heart0); SN.run(fz ? 0 : w / 5, Math.min(7, zone() / 2)); 
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = fc++ % 2 === 0; PP.draw(clamp(C.r * .045, .18, .8));
  hx.clearRect(0, 0, W, H); if (act && act.hud && !document.body.classList.contains('photo')) act.hud(); if (tipT > 0 && (tipT -= dt) <= 0) $('say').className = '';
}
setInterval(save, 8000); fit(); restore(); if (S.i >= STEPS.length || S.done) { S.i = STEPS.length; C.a = CG.a; look([aE(.62), .2, 23, 1], 1); restore(); ending() } else begin(true);
requestAnimationFrame(frame);
