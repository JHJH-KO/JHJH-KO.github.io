// 진행, 손놀림, 화면
const $ = i => document.getElementById(i), cv = $('cv'), hud = $('hud'), hx = hud.getContext('2d'), KEY = 'mech.7';
let S = { i: 0, t: 0, b: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) { } if (S.snd === 0) SN.on = 0; if (S.v !== 3) { if (S.v !== 2) S.i -= [3, 8, 12, 20, 44].filter(k => k < S.i).length; S.i -= [12, 23, 38, 41, 42].filter(k => k < S.i).length; S.v = 3 } // 뺀 단계만큼 번호를 당긴다
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
let W = 1, H = 1, PR = 1, now = 0, w = 0, wg = 0, act = null, ST2 = null, shake = 0, free = false, ui = true, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

// ---------- 시점
const C = { a: .5, e: .2, r: 9, y: 0 }, CG = { a: .8, e: .25, r: 12, y: 0 };
const look = (c, snap) => { const f = W / H < 1 ? Math.min(1.75, 1.12 / (W / H)) : 1; let a = c[0]; while (a - CG.a > PI) a -= TAU; while (a - CG.a < -PI) a += TAU; CG.a = a; CG.e = c[1]; CG.r = Math.min(22.5, c[2] * f); CG.y = c[3]; CG.wide = c[2] * f > 22.5 ? Math.min(1.7, c[2] * f / 22.5) : 1; if (snap) Object.assign(C, CG) };
function camera(dt) {
  for (const k of ['a', 'e', 'r', 'y']) C[k] = damp(C[k], CG[k], 3.6, dt); C.f = damp(C.f || 38, 38 * (CG.wide || 1), 3, dt); shake = damp(shake, 0, 7, dt);
  const s = calm ? 0 : shake, y = Math.max(FY + .35, C.y + Math.sin(C.e) * C.r); cam.position.set(Math.cos(C.a) * Math.cos(C.e) * C.r + Math.sin(now * 61) * s, y + Math.sin(now * 53) * s, -Math.sin(C.a) * Math.cos(C.e) * C.r); cam.fov = C.f; cam.setViewOffset(W, H, 0, ui && act ? H * (W < H ? .075 : .055) : 0, W, H); cam.lookAt(0, C.y, 0); cam.updateMatrixWorld();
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
const bolts = n => { const m = n.match(/^(claw|head|hinge)(\d)$/); return m ? [{ claw: 'cb', head: 'hb', hinge: 'fb' }[m[1]] + m[2]] : n === 'ringgear' ? n3('gb') : n === 'carrier' ? n3('pb') : [] }; // 부품과 함께 저절로 물리는 볼트
const inst = names => names.forEach(n => { P[n].on = P[n].g.visible = true; P[n].g.position.copy(P[n].base); bolts(n).forEach(b => P[b].on = P[b].g.visible = true); SEAM[n] && seam(n) });

// ---------- 부품 그림
const TS = new T.Scene(), TC = new T.PerspectiveCamera(26, 1, .1, 200); TS.environment = sc.environment; TS.background = new T.Color(.012, .013, .015); { const a = new T.DirectionalLight(0xfff0dd, 3.2), b = new T.DirectionalLight(0x9cc0ff, 1.8); a.position.set(-2, 4, 5); b.position.set(4, 1, -3); TS.add(a, b, new T.HemisphereLight(0x99aabb, 0x443322, .4)) }
const jobs = []; function thumb(c, names) { jobs.push(() => { const u = unit(names); u.g.position.set(0, 0, 0); TS.add(u.g); const d = u.R / Math.sin(13 * PI / 180) * 1.02, n = V(.75, .5, .85).normalize(); if (/cyl|pis|head|claw|yoke|pipe|strut|rib|petal/.test(names[0])) { const a = Math.atan2(-u.c.z, u.c.x) + 1.1; n.set(Math.cos(a), .45, -Math.sin(a)).normalize() } TC.position.copy(n.multiplyScalar(d)); TC.lookAt(0, 0, 0); TC.near = d - u.R * 1.5; TC.far = d + u.R * 1.5; TC.aspect = cv.width / cv.height; TC.fov = 26; TC.updateProjectionMatrix(); TC.updateMatrixWorld(); const k = PP.hq; PP.hq = 0; PP.draw(.1, TS, TC); PP.hq = k; TS.remove(u.g); const s = cv.height, x = c.getContext('2d'); c.width = c.height = 200; x.drawImage(cv, (cv.width - s) / 2, 0, s, s, 0, 0, 200, 200) }) }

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
function card() { const z = zone(); $('ct').textContent = ZONE[z][0]; $('cn').textContent = `${z + 1} / ${ZONE.length}`; $('cp').textContent = ZONE[z][1]; $('card').className = 'on'; clearTimeout(card.t); card.t = setTimeout(() => $('card').className = '', 5200) }
function line(t, h) { $('task').textContent = t || ''; $('hint').textContent = h || ''; $('bar').hidden = !t }

// ---------- 손놀림별 처리기. down이 참을 돌려주면 시점 돌리기를 막는다
const K = {};
const buzz = v => { try { S.snd !== 0 && navigator.vibrate && navigator.vibrate(v) } catch (e) { } };
// 끼우기는 하나뿐이다. 가까이 가면 끌려와 닿고, 자리를 찾아 내려앉아, 딸깍 물린다
K.place = st => {
  const box = $('tray'), U0 = st.lift ? [Object.keys(P).filter(n => P[n].on)] : st.u; if (st.lift) { inst(st.u); jig.visible = false; U0[0].forEach(n => P[n].g.visible = false) }
  const left = U0.map((n, i) => ({ n, i })), one1 = st.same || st.order, tiles = one1 ? [left[0]] : left; let ghosts = [], hold = null, done = 0, T1 = 0; box.innerHTML = '';
  const reG = () => { ghosts.forEach(g => sc.remove(g.g)); ghosts = (st.order ? left.slice(0, 1) : left).map(l => { const u = unit(l.n, 1); u.l = l; sc.add(u.g); return u }) }, free1 = () => !hold && !done;
  tiles.forEach(l => { const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'); c.width = c.height = 200; s.textContent = st.name || NAME[l.n[0]]; b.append(c, s); b.setAttribute('aria-label', s.textContent); l.b = b; thumb(c, l.n); box.append(b); const me = () => one1 ? left[0] : l;
    b.onpointerdown = e => { if (!free1() || !me()) return; e.preventDefault(); grab(me(), e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId) } catch (x) { } };
    b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && free1() && me()) { e.preventDefault(); const g = ghosts.find(q => q.l === me()), p = pj(g.c); grab(me(), ...p); hold.lock = g.l; hold.g.position.copy(g.c).addScaledVector(dirW(g.l.n[0]), 1) } } });
  const btn = l => (one1 ? tiles[0] : l).b, cnt = l => { if (one1) { const b = tiles[0].b; b.dataset.n = left.length; b.hidden = !left.length } else if (l) l.b.hidden = true }; cnt();
  const lift = () => touch ? 56 : 0, T0 = touch ? 42 : 34;
  function grab(l, x, y) { const u = unit(l.n); Object.assign(u, { l, x, y, px: x, py: y, pr: 0, st: 0, wt: clamp(u.R / 4, .1, 1), at: l, q: new T.Quaternion() }); hold = u; sc.add(u.g); btn(l).classList.add('up'); $('card').className = ''; const q = onPlane(x, y - lift(), cam.getWorldDirection(V()), V(0, C.y, 0)); if (q) u.g.position.copy(q); SN.wake(); SN.tick(900) }
  const near = h => { let g = null, m = 1e9; for (const q of ghosts) { if (h.lock ? q.l !== h.lock : !one1 && q.l !== h.l) continue; const p = pj(q.c), d = Math.min(Math.hypot(p[0] - h.x, p[1] - h.y + lift()), Math.hypot(p[0] - h.x, p[1] - h.y)); if (d < m) m = d, g = q } return [g, h.lock ? 0 : m] };
  const face = (h, l) => { if (h.at === l && !w) return; h.at = l; const k = unit(l.n); h.g.children.forEach((m, i) => { m.quaternion.copy(k.g.children[i].quaternion); m.position.copy(k.g.children[i].position) }) };
  function carry(h, dt) {
    let [g, m] = near(h); if (h.st && !h.lock) { g = ghosts.find(q => q.l === h.at) || g; m = Math.hypot(h.x - h.cx, h.y - h.cy) } const pos = onPlane(h.x, h.y - lift(), cam.getWorldDirection(V()), g ? g.c : V(0, C.y, 0)) || h.g.position.clone(), mv = Math.hypot(h.x - h.px, h.y - h.py); h.px = h.x; h.py = h.y; let a = 0;
    if (g && m < T0 * 3.4) {
      face(h, g.l); const d = dirW(g.l.n[0]), L = clamp(Math.max(P[g.l.n[0]].off, g.R * .3), .5, 1.6) * .6;
      if (m < T0 * (h.st ? 1.7 : 1)) {
        if (!h.st) { h.st = 1; h.pr = 0; h.cx = h.x; h.cy = h.y; if (w) { w = 0; reG(); face(h, g.l); g = ghosts.find(q => q.l === g.l) } SN.tap(h.wt); buzz(5) }
        h.pr = Math.min(1, h.pr + (dt * 1.2 + (h.lock ? 0 : Math.min(mv, 12) * .0025)) / (1 + h.wt * .4)); const s = h.pr; if (s > .55 && h.st < 2) { h.st = 2; SN.grip(h.wt); buzz(7) }
        T1 += dt; a = Math.sin(T1 * 21) * (1 - s) * (st.m || .1) * .07; pos.copy(g.c).addScaledVector(d, L * (s < .55 ? 1 - s * .7 : .615 * (1 - (s - .55) / .45) ** 1.6 + .02)); if (s >= 1) return click(h, g, d);
      } else { h.st = 0; const u = clamp(1 - (m - T0) / (T0 * 2.4), 0, 1), z = L * (1 + (1 - ease(u)) * .8); pos.lerp(g.c, u ** .7 * .9).addScaledVector(d, z) }
      const q = h.q.setFromAxisAngle(d, a), o = Math.abs(d.y) > .9 && Math.hypot(g.c.x, g.c.z) < g.R * .35 ? V(g.c.x, 0, g.c.z) : V(); h.g.quaternion.copy(q); pos.add(o.clone().applyQuaternion(q)).sub(o);
    } else h.st = 0;
    h.g.position.lerp(pos, 1 - Math.exp(-dt * (h.st ? 30 : 22)));
  }
  function click(h, g, d) {
    const l = g.l, n = l.n, a = h.g.position.clone(), q0 = h.g.quaternion.clone(), I = new T.Quaternion(); done = 1; left.splice(left.indexOf(l), 1); btn(h.l).classList.remove('up'); cnt(l); ghosts.forEach(q => sc.remove(q.g)); ghosts = [];
    anim(.06, t => { h.g.position.lerpVectors(a, g.c, t); h.g.quaternion.slerpQuaternions ? h.g.quaternion.slerpQuaternions(q0, I, t) : h.g.quaternion.copy(q0).slerp(I, t) }, () => {
      sc.remove(h.g); hold = null; inst(n); SN.fit(h.wt); buzz(16); shake = .006 + h.wt * .03; FX.spark(g.c.clone().addScaledVector(d, -.1), 5, .4); if (st.g) w = 1.1;
      const pb = n.length < 4 ? n : []; anim(.2, t => { const e = Math.exp(-t * 5.2) * Math.abs(Math.sin(t * 11.6)) * (1 - t) * .035; pb.forEach(k => P[k].g.position.copy(P[k].base).addScaledVector(P[k].dir, e)) }, () => { pb.forEach(k => P[k].g.position.copy(P[k].base)) });
      if (left.length) { done = 0; reG() } else setTimeout(next, 420);
    });
  }
  reG();
  return { get _() { return { ghosts, left, tiles, st, hold, done } }, down() { }, move(x, y) { if (hold && !hold.lock) { hold.x = x; hold.y = y } },
    up() { const h = hold; if (!h || h.lock || done) return; const [g, m] = near(h); if (h.st) h.lock = h.at; else if (g && m < T0 * 2.4) h.lock = g.l; else { sc.remove(h.g); hold = null; btn(h.l).classList.remove('up') } },
    tick(dt) { if (w && left.length && !done) reG(); if (hold && !done) carry(hold, dt); ghosts.forEach(q => q.g.visible = !hold || !hold.st); box.style.visibility = hold && hold.st ? 'hidden' : '' },
    hud() { }, quit() { ghosts.forEach(g => sc.remove(g.g)); hold && sc.remove(hold.g); box.innerHTML = ''; box.style.visibility = '' } };
};

const SEAM = { deck: [1.115, -1.9], collar: [1.385, 5.27] }, seamM = new T.MeshStandardMaterial({ color: 0x55565a, metalness: .9, roughness: .45 });
function seam(k) { if (root.getObjectByName('seam_' + k)) return; const [r, y] = SEAM[k], m = new T.Mesh(new T.TorusGeometry(r, .026, 8, 200).rotateX(PI / 2), seamM); m.position.y = y; m.name = 'seam_' + k; root.add(m) }

K.hose = st => {
  let i = 0, drag = 0, x = 0, y = 0, m = null, done = 0; const mat = M.black, ends = k => { const q = hoseP(k); return [q[0], q[4]] }, cur = V(); const start = () => { const [a, b] = ends(i); cur.copy(a).add(V(a.x * .16, .22, a.z * .16)); CG.a = Math.atan2(-(a.z + b.z), a.x + b.x) + .25 }; start();
  const re = () => { const [a] = ends(i), b = cur, q = a.clone().lerp(b, .5); q.multiplyScalar(1 + .12); q.y -= .3 * Math.min(1, a.distanceTo(b)); const g = tube([a, a.clone().add(V(a.x * .08, .18, a.z * .08)), q, b], .055, 26, 9); if (m) { m.geometry.dispose(); m.geometry = g } else { m = new T.Mesh(g, mat); m.add(new T.Mesh(new T.SphereGeometry(.1, 20, 14), M.rose)); m.castShadow = true; sc.add(m) } m.children[0].position.copy(b) };
  return { get _() { return { i, cur, b: ends(Math.min(i, 2))[1] } }, down(px, py) { const p = pj(cur); if (!done && Math.hypot(p[0] - px, p[1] - py) < 60) { drag = 1; x = px; y = py; SN.tick(900); return true } }, move(px, py) { x = px; y = py }, up() { drag = 0 }, plug() { drag = 0; const [, b] = ends(i); { inst(['hose' + i]); SN.fit(.25); buzz(14); FX.spark(b, 5, .4); shake = .012; if (++i > 2) { done = 1; sc.remove(m); setTimeout(next, 500) } else start() } },
    tick(dt) { if (done) return; if (drag) { const [, b] = ends(i), p = pj(b), n = cam.getWorldDirection(V()); let q = onPlane(x, y - (touch ? 40 : 0), n, b) || cur; if (Math.hypot(p[0] - x, p[1] - y + (touch ? 40 : 0)) < 46) q = b; cur.lerp(q, 1 - Math.exp(-(q === b ? 9 : 20) * dt)); if (q === b && cur.distanceTo(b) < .02) { this.plug(); if (done) return } } re() }, hud() { if (done) return; const [, b] = ends(i), p = pj(b), q = pj(cur); circle(p[0], p[1], 24 + 3 * Math.sin(now * 5), '#dcffa0', 2.5); if (!drag) { circle(q[0], q[1], 20, '#fff', 2.5) } }, quit() { m && sc.remove(m) } };
};

K.test = st => {
  let t = 0, big = st.z === 0; wg = st.spin; ZONE[st.z][2].forEach(k => lit[k] = 1); big ? SN.wakeup() : SN.wake(); const a0 = CG.a, len = big ? 3.6 : 5;
  return { tick(dt) { t += dt; if (!st.usr) CG.a += dt * .13; if (t > len - 1.8) wg = 0; if (t > len) next() }, hud() { }, quit() { wg = 0; ZONE[st.z][2].forEach(k => lit[k] = .3) } };
};

// ---------- 시동. 단추 하나
const pan = () => { const r = clamp(Math.min(W * .2, H * .1), 58, 84); return [W / 2, H - r - (W < H ? 150 : 128), r] };
K.start = () => {
  let on = 0, p = 0; const go = () => { if (on) return; on = 1; SN.wake(); anim(.12, t => p = t, () => { SN.fit(.5); SN.clunk(.7); buzz(20); shake = .05; Object.keys(L).forEach(k => lit[k] = 1); wg = 2; setTimeout(next, 900) }) };
  return { down(x, y) { const [cx, cy, r] = pan(); if (Math.hypot(x - cx, y - cy) < r * 1.25) { go(); return true } }, key(d) { d && go() }, tick() { }, quit() { },
    hud() { const [x, y, r] = pan(), d = (o, c, k) => { hx.fillStyle = c; hx.beginPath(); hx.arc(x, y + o, k, 0, TAU); hx.fill() }; d(0, 'rgba(12,13,15,.8)', r * 1.18); d(4, '#7a2412', r * .92); d(-6 + p * 9, on && p >= 1 ? '#c8ff6a' : '#e2532d', r * .9); hx.fillStyle = on && p >= 1 ? '#14161a' : '#fff'; hx.font = `600 ${r * .4 | 0}px "IBM Plex Sans KR"`; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText('시동', x, y - 6 + p * 9) } };
};
K.finale = () => {
  let t = 0; S.done = 1; save(); SN.bloom(); document.body.classList.add('show'); wg = 5; mood.g = 1; Object.keys(L).forEach(k => lit[k] = 1.15); look([C.a, .06, 21, .2]);
  return { tick(dt) { t += dt; ST.og = 1; CG.a += dt * (.16 + .1 * Math.min(1, t / 4)); if (t > 4) { const k = ease(clamp((t - 4) / 6, 0, 1)), q = ease(clamp((t - 11) / 6, 0, 1)); CG.r = lerp(lerp(21, 9.5, k), 21.5, q); CG.y = lerp(lerp(.2, .9, k), 1, q); CG.e = lerp(lerp(.06, .16, k), .2, q) } if (t > 17.5) next() }, hud() { }, quit() { document.body.classList.remove('show'); ending() } };
};

// ---------- 화면 위 그림
const circle = (x, y, r, c, l = 2) => { hx.strokeStyle = c; hx.lineWidth = l; hx.beginPath(); hx.arc(x, y, r, 0, TAU); hx.stroke() }, poly = (p, c, l, d) => { hx.strokeStyle = c; hx.lineWidth = l; hx.setLineDash(d || []); hx.beginPath(); p.forEach(q => hx.lineTo(q[0], q[1])); hx.stroke(); hx.setLineDash([]) };
const panel = (x, y, w, h, r = 8) => { hx.fillStyle = 'rgba(12,13,15,.72)'; hx.beginPath(); hx.moveTo(x + r, y); hx.arcTo(x + w, y, x + w, y + h, r); hx.arcTo(x + w, y + h, x, y + h, r); hx.arcTo(x, y + h, x, y, r); hx.arcTo(x, y, x + w, y, r); hx.fill() };
// ---------- 흐름
const AN = []; const anim = (d, f, e) => AN.push({ t: 0, d, f, e }), lit = Object.fromEntries(Object.keys(L).map(k => [k, 0])), mood = { v: 0, g: 0 };
function begin(first) {
  const st = STEPS[S.i]; if (!st) return ending(); if (first || !STEPS[S.i - 1] || STEPS[S.i - 1].z !== st.z) card(); head(); line(st.t, st.h); $('tray').innerHTML = ''; if (st.c) look(st.c, first); ui = true;
  const go = () => { if (act === null) act = K[st.k](st) }; if (Math.abs(w) > .02 && st.k !== 'test' && st.z < 7) { wg = 0; wait = go } else go();
}
let wait = null; function next() { act && act.quit(); act = null; const st = STEPS[S.i]; if (!st) return; S.i++; save(); if (S.i < STEPS.length) begin() }
function restore() { for (let i = 0; i < S.i; i++) { const s = STEPS[i]; if (s.u) s.u.forEach(n => inst([].concat(n))); if (s.k === 'test') ZONE[s.z][2].forEach(k => lit[k] = .3) } if (P.deck.on) jig.visible = false; hook.visible = trolley.visible = false }
function ending() { S.i = STEPS.length; save(); act = null; free = true; ui = false; inst(Object.keys(P)); jig.visible = hook.visible = false; Object.keys(L).forEach(k => lit[k] = 1.1); mood.g = 1; wg = 5; ST.og = 1; $('bar').hidden = true; $('tray').innerHTML = ''; $('hd').hidden = true; $('end').hidden = false; const m = Math.max(1, Math.round(S.t / 60)); $('es').textContent = `부품 ${Object.values(P).filter(o => !o.bolt).length}개, ${m >= 60 ? (m / 60 | 0) + '시간 ' : ''}${m % 60}분`; look([C.a, .2, 21.5, 1]) }
$('sp').oninput = e => wg = +e.target.value; $('xp').oninput = e => ST.xg = +e.target.value; $('op').oninput = e => ST.og = +e.target.value; $('lt').onclick = () => { mood.g = mood.g ? 0 : 1; $('lt').textContent = mood.g ? '격납고 불 켜기' : '격납고 불 끄기' }; $('ph').onclick = () => { document.body.classList.add('photo'); say('화면을 누르면 돌아옵니다') };
$('rs').onclick = () => { if ($('rs').dataset.q) { localStorage.setItem(KEY, JSON.stringify({ i: 0, t: 0, b: 0, snd: SN.on })); location.reload() } else { $('rs').dataset.q = 1; $('rs').textContent = '정말 처음부터'; setTimeout(() => { delete $('rs').dataset.q; $('rs').textContent = '처음부터 다시 짜기' }, 3000) } };
$('snd').onclick = () => { SN.on = 1 - SN.on; S.snd = SN.on; save(); sui() }; const sui = () => { $('snd').textContent = SN.on ? '소리 켬' : '소리 끔'; $('snd').setAttribute('aria-pressed', !!SN.on) }; sui();
$('vw').onclick = () => { const s = STEPS[S.i]; free ? look([C.a, .2, 21.5, 1]) : s && s.c && look(s.c) };

const pts = new Map(); let orb = false, pin2 = 0;
addEventListener('pointerdown', () => SN.on && SN.wake(), { capture: true });
cv.onpointerdown = e => { if (document.body.classList.contains('photo')) document.body.classList.remove('photo'); $('card').className = ''; pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId) } catch (x) { } if (pts.size === 2) { orb = false; act && act.up && act.up(); const [a, b] = [...pts.values()]; pin2 = Math.hypot(a[0] - b[0], a[1] - b[1]); return } orb = !(act && act.down && act.down(e.clientX, e.clientY)) };
addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (p) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin2) CG.r = clamp(CG.r * pin2 / d, 2.4, 22.5); pin2 = d; return } if (orb) { CG.a -= dx * .0062; CG.e = clamp(CG.e + dy * .0045, -.32, 1.3); if (STEPS[S.i]) STEPS[S.i].usr = 1; return } } act && act.move && act.move(e.clientX, e.clientY) });
const pup = e => { pts.delete(e.pointerId); if (pts.size < 2) pin2 = 0; orb = false; act && act.up && act.up() }; addEventListener('pointerup', pup); addEventListener('pointercancel', pup);
cv.addEventListener('wheel', e => { e.preventDefault(); CG.r = clamp(CG.r * Math.exp(e.deltaY * .0011), 2.4, 22.5) }, { passive: false });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (e.target.type !== 'range') CG.a += e.key === 'ArrowLeft' ? .12 : -.12 } else if (e.key === ' ' && act && act.key && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); act.key(1) } }); addEventListener('keyup', e => { if (e.key === ' ' && act && act.key) act.key(0) });

let q0 = touch ? 1 : 1.35; function fit() { W = innerWidth; H = innerHeight; const d = devicePixelRatio || 1; PR = Math.min(2, d * q0); while (W * PR * H * PR > 5.2e6) PR *= .93; const a = W * PR | 0, b = H * PR | 0; R.setSize(a, b, false); PP.size(a, b); cam.aspect = W / H; hud.width = W * Math.min(2, d); hud.height = H * Math.min(2, d); hx.setTransform(Math.min(2, d), 0, 0, Math.min(2, d), 0, 0) } addEventListener('resize', () => { fit(); const s = STEPS[S.i]; s && s.c && look(s.c) });
let slow = 0, fc = 0, last = 0;
const stat = Object.values(M).filter(m => m.isMeshStandardMaterial);
function frame(ms) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (ms - last) / 1000 || .016); last = ms; tickAll(Math.min(.05, raw), raw);
}
function tickAll(dt, raw = dt) {
  now += dt; U.t.value = now; if (!free) S.t += dt; if (raw > .034 && raw < .099) slow += raw > .05 ? 2 : 1; else slow = Math.max(0, slow - .6); if (slow > 70 && now > 5) { slow = 0; if (PP.hq) PP.hq = 0; else if (q0 > .62) { q0 *= .8; fit() } }
  for (let i = AN.length; i--;) { const a = AN[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { AN.splice(i, 1); a.e && a.e() } }
  w = damp(w, wg, wg > w ? .9 : 2.6, dt); if (wg === 0 && w < .02) w = 0; if (wait && w === 0) { const f = wait; wait = null; f() }
  ST.th += w * dt; U.flow.value += dt * (.12 + w * .22); ST.open = damp(ST.open, ST.og || 0, .9, dt); ST.ex = damp(ST.ex, ST.xg || 0, 4, dt); if (Math.abs(ST.ex) < .0005) ST.ex = 0;
  for (const k in L) L[k].on.value = damp(L[k].on.value, lit[k], 2.2, dt); mood.v = damp(mood.v, mood.g, 1.4, dt);
  const m = mood.v; key.intensity = 3 * (1 - .8 * m); rim.intensity = .75 + .1 * m; rim.color.setRGB(.33 + .05 * m, .53 - .08 * m, 1); beam.material.uniforms.k.value = m * Math.min(1, w / 3); if (m > .5 && w > 1 && Math.random() < .5) FX.mote(az(Math.random() * TAU, 1 + Math.random() * 5.5, FY + Math.random() * 3)); fill.intensity = .22 * (1 - .6 * m); heart.intensity = L.core.on.value * (.7 + 1.5 * m) * (1 + .08 * Math.sin(now * 3)); stat.forEach(x => x.envMapIntensity = 1 - .5 * m); PP.fin.uniforms.ex.value = 1 + .1 * m;
  act && act.tick && act.tick(dt); pose(); camera(dt); FX.tick(dt); SN.run(w / 5, STEPS[Math.min(S.i, STEPS.length - 1)].z);
  if (jobs.length && !document.hidden) jobs.splice(0, 2).forEach(f => f());
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = fc++ % 2 === 0; PP.draw(clamp(C.r * .045, .18, .8));
  hx.clearRect(0, 0, W, H); if (act && act.hud && !document.body.classList.contains('photo')) act.hud(); if (tipT > 0 && (tipT -= dt) <= 0) $('say').className = '';
}
setInterval(save, 8000); fit(); restore(); if (S.i >= STEPS.length || S.done) { S.i = STEPS.length; C.a = CG.a; look([.62, .2, 23, 1], 1); restore(); ending() } else begin(true);
requestAnimationFrame(frame);
