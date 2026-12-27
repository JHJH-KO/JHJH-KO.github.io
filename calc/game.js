// 조립 진행, 손놀림, 계산 동작
(() => {
  const { P, A, SC, root, box, scr, crank, key, wind, slot, V, D, X3, YP, YN, YD, X, G, dims } = CALC, $ = i => document.getElementById(i), can = $('cv'), hud = $('hud'), hx = hud.getContext('2d'), KEY = 'calc.1';
  const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t), touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, buzz = n => { try { navigator.vibrate && navigator.vibrate(n) } catch (e) { } };
  let S = { i: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) { } if (S.snd === 0) SN.on = 0; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } };

  // ---------- 장면
  const R = new T.WebGLRenderer({ canvas: can, antialias: false, powerPreference: 'high-performance' }), sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 900); cam.layers.enable(1);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false; const PP = makePP(R, sc);
  { const e = new T.Scene(), lp = (c, i) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }), pl = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), lp(c, i)); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) }; e.add(new T.Mesh(new T.BoxGeometry(40, 30, 40), new T.MeshBasicMaterial({ color: 0x22282a, side: T.BackSide })));
    pl(-9, 11, 12, 9, 6, '#fff0d8', 5.5); pl(13, 4, 10, 3, 13, '#cfe2ff', 3); pl(0, 13, 1, 16, 3, '#ffffff', 3.4); pl(-15, -2, 7, 3, 12, '#e8efe6', 1.7); pl(5, -10, 13, 14, 2, '#ffd9a8', 1.2); pl(1, 3, 18, 7, 1.2, '#ffffff', 1.6); const g = new T.PMREMGenerator(R); sc.environment = g.fromScene(e, .015).texture; g.dispose() }
  const sun = new T.DirectionalLight(0xffedd2, 1.9); sun.position.set(-46, 66, 92); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 20, far: 240 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .08; sun.shadow.radius = 3; const cool = new T.DirectionalLight(0xaecdff, .5); cool.position.set(70, 20, 60); sc.add(sun, cool, new T.HemisphereLight(0xdfe8ea, 0x4a4238, .35), box, root);
  { // 작업대와 벽
    const wd = cv(1024, 1024, (g, w) => { g.fillStyle = '#5d3a22'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { const v = Math.random(); g.strokeStyle = v < .5 ? `rgba(28,12,4,${.05 + v * .16})` : `rgba(190,128,78,${.03 + (v - .5) * .12})`; g.lineWidth = 1 + Math.random() * 3; const y = Math.random() * w, a = Math.random() * 14; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + a, w / 1.5, y - a, w, y); g.stroke() } for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(15,6,2,.7)'; g.fillRect(0, i * w / 4 - 2, w, 4) } }), t = tex(wd, 3.5, 4.8); t.encoding = T.sRGBEncoding;
    const fl = mesh(new T.PlaneGeometry(900, 1000), std({ map: t, roughness: .5, metalness: 0 }), 0, dims.CB - 3.4, 420); fl.rotation.x = -PI / 2; fl.castShadow = false; const wl = cv(512, 512, (g, w) => { g.fillStyle = '#4b625a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * .018})`; g.fillRect(Math.random() * w, Math.random() * w, 2, 2) } }), q = tex(wl, 3.4); q.encoding = T.sRGBEncoding; const w = mesh(new T.PlaneGeometry(900, 500), std({ map: q, roughness: .92, metalness: 0 }), 0, 70, -70); w.castShadow = false; sc.add(fl, w) }

  let W = 1, H = 1, now = 0, shake = 0; const C = { x: 0, y: 0, d: 200, a: 0, e: .1 }, CG = { x: 0, y: 0, d: 200, a: 0, e: .1 }; let view = [0, -2, 42, 40, .28, .12], orb = [0, 0];
  const fitV = () => { const [x, y, w, h, a, e] = view, s = Math.tan(cam.fov * PI / 360), top = 74, bot = S.i >= STEPS.length ? (W < 600 ? 170 : 118) : W < 600 ? 215 : 226, f = Math.max(.4, (H - top - bot) / H); CG.d = Math.max(h / (s * f), w / (s * W / H * .96)); CG.x = x; CG.y = y; CG.a = a; CG.e = e; CG.o = (bot - top) / 2 }, look = v => { view = v; orb = [0, 0]; fitV() };
  const size = () => { W = innerWidth; H = innerHeight; const dp = devicePixelRatio || 1; let k = Math.min(2, dp * (touch ? 1 : 1.35)); while (W * k * H * k > 5e6) k *= .93; const a = W * k | 0, b = H * k | 0; R.setSize(a, b, false); PP.size(a, b); cam.aspect = W / H; hud.width = W * Math.min(2, dp); hud.height = H * Math.min(2, dp); hx.setTransform(hud.width / W, 0, 0, hud.height / H, 0, 0); fitV() }; addEventListener('resize', size);
  const camera = dt => { for (const k of ['x', 'y', 'd']) C[k] = damp(C[k], CG[k], 4, dt); C.a = damp(C.a, CG.a + orb[0], 6, dt); C.e = damp(C.e, CG.e + orb[1], 6, dt); C.o = damp(C.o ?? CG.o, CG.o, 4, dt); shake = damp(shake, 0, 16, dt); const s = calm ? 0 : shake; cam.position.set(C.x + Math.sin(C.a) * Math.cos(C.e) * C.d + Math.sin(now * 90) * s, C.y + Math.sin(C.e) * C.d + Math.sin(now * 77) * s, 3 + Math.cos(C.a) * Math.cos(C.e) * C.d); cam.near = Math.max(5, C.d * .3); cam.far = C.d + 260; cam.setViewOffset(W, H, 0, C.o, W, H); cam.lookAt(C.x, C.y, 3); cam.updateMatrixWorld() };
  const ray = new T.Raycaster(), pj = (x, y, z = 3) => { const p = V(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H] }, onZ = (x, y, z) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); return ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), -z), V()) || V() };

  // ---------- 계산 기구. 한 바퀴를 스무 칸으로 나누고, 칸마다 어떤 이가 숫자를 미는지만 정한다
  const E = { D: [0, 0, 0, 0, 0], d: [0, 0, 0, 0, 0], sh: [0, 0, 0, 0, 0], u: 0, n: 0, c: 0, cs: 0, e: 0, w: 0, off: {}, man: [0, 0, 0, 0, 0], fan: 0, run: 0, T: 0 };
  const pos = u => { const p = []; for (let i = 0; i < 5; i++) { let v = E.D[i] + clamp(u - 1, 0, E.d[i]); if (i && p[i - 1] >= 9.999 && P['cl' + i].on) v += clamp(u - 10 - i, 0, 1); p.push(v) } return p }; let last = pos(0);
  const total = () => last.reduce((s, v, i) => s + (Math.round(v) % 10) * 10 ** i, 0);
  function turn(du) { // du: 칸 수
    E.T += du / 20; let u = E.u + du; while (u >= 20) { E.D = pos(20).map(v => v % 10); u -= 20; E.n++; if (E.run) { E.c = Math.max(0, E.c - 1); E.cs = E.c } } if (u < 0) { if (E.d.some(v => v)) { E.T -= u / 20; u = 0 } else { u += 20 } } const a = last; E.u = u; last = pos(u);
    for (let i = 0; i < 5; i++) { const x = Math.floor(a[i] % 10 + .5), y = Math.floor(last[i] % 10 + .5); if (Math.abs(x - y) === 1 || Math.abs(x - y) === 9) { if (P['st' + i].on) SN.num(i); if (i && u > 10 && last[i] - E.D[i] > E.d[i] + .4) SN.carry(i), buzz(6) } }
  }
  const load = (n, k = 1) => { for (let i = 0; i < 5; i++) { E.d[i] = Math.floor(n / 10 ** i) % 10 } E.k = k };
  function pose(dt) {
    const u = E.u, m = -TAU * E.T, of = id => (E.off[id] || 0), set = (id, a) => P[id].rot.rotation.z = a + of(id); set('M', m); for (let i = 0; i < 4; i++) set('id' + i, -m); set('barrel', -m / 5); P.barrel.key.rotation.z = E.kr || 0; set('g1', -m * 4); set('fan', m * 16);
    for (let i = 0; i < 5; i++) {
      const b = P['bl' + i], s = E.sh[i] = damp(E.sh[i], E.d[i], 11, dt); set('bl' + i, m); b.teeth.forEach((t, k) => { const o = lerp(-1.35, 0, clamp(s - k, 0, 1)); t.position.set(Math.cos(t.userData.a) * (4 + o), Math.sin(t.userData.a) * (4 + o), 0) }); b.ptr.rotation.z = slot(1 + s);
      const ps = last[i] + E.man[i], a = ps * 36 * D; set('st' + i, a); set('dc' + i, -a);
      if (i) { const c = last[i - 1], on = c >= 9 ? clamp(c - 9, 0, 1) * (1 - clamp((u - 16) / 1.2, 0, 1)) : 0; P['cl' + i].rot.rotation.z = -.26 * ease(on) + of('cl' + i); const t = b.cy, o = lerp(-1.35, 0, clamp(on * 1.6, 0, 1)); t.position.set(Math.cos(t.userData.a) * (4 + o), Math.sin(t.userData.a) * (4 + o), 0) }
    }
    const c = E.run ? E.c - clamp(u - 17, 0, 1) : (E.cs = damp(E.cs, E.c, 9, dt)); set('C', -c * 36 * D); P.lever.rot.rotation.z = .118 * clamp((c - .12) / .3, 0, 1) + of('lever'); wind(E.wv = damp(E.wv || 0, clamp(E.e / 12, 0, 1), 8, dt), (E.kr || 0)); crank.rotation.z = m + (E.ca || 0);
  }
  // 태엽이 풀리며 스스로 도는 동안: 팬이 속도를 잡는다
  function drive(dt) { if (!E.run) { SN.fan(Math.abs(E.w)); return } E.w = damp(E.w, E.c > 1 ? E.sp : Math.min(E.sp, .62), 1.6, dt); let du = E.w * 20 * dt; const left = E.c * 20 - E.u; if (du >= left) { du = left - 1e-6; turn(du); E.D = pos(20).map(v => v % 10); E.u = 0; E.T = Math.round(E.T); last = pos(0); E.run = 0; E.c = E.cs = 0; E.w = 0; shake = .1; SN.stop(); buzz([18, 30, 12]); const f = E.end; E.end = null; f && setTimeout(f, 550) } else turn(du); E.e = Math.max(0, E.e - du / 20 * .33); SN.fan(E.w) }
  function go(k, end, sp = 1.05) { E.D = last.map(v => Math.round(v) % 10); E.u = 0; E.T = Math.round(E.T); last = pos(0); E.c = E.cs = k; E.run = 1; E.w = .05; E.sp = sp; E.end = end; SN.tap(.7) }
  const clear = () => { const a = E.D = last.map(v => Math.round(v) % 10); E.man = a.slice(); E.D = [0, 0, 0, 0, 0]; E.u = 0; last = pos(0); anim(.45, t => { for (let i = 0; i < 5; i++) E.man[i] = a[i] * (1 - ease(t)) }, () => { E.man.fill(0); SN.lock() }) };

  // ---------- 단계
  const ids = (k, n, a = 0) => Array.from({ length: n - a }, (_, i) => k + (i + a)), Z = [['메인보드', '모든 축이 꽂힐 판입니다.'], ['구동 톱니', '주축 하나가 톱니 열 개를 같은 쪽으로 돌립니다.'], ['연산부', '정한 숫자만큼 파란 이가 튀어나와 숫자를 밉니다.'], ['기억부', '더한 값을 숫자판이 기억합니다.'], ['올림', '9에서 0으로 넘어갈 때 옆 칸에 1을 넘깁니다.'], ['전원부', '전기 대신 태엽입니다. 팬이 속도를 잡아 줍니다.'], ['첫 계산', '횟수가 0이 되면 스스로 멈춥니다.']];
  const full = [0, -2, 38, 37, .3, .1], up = (y, h, w = 33) => [0, y, w, h, .16, .2];
  const STEPS = [
    { z: 0, k: 'fit', u: ['plate'], t: '메인보드를 본체 안에 넣으세요', h: '아래 부품을 끌어다 빛나는 자리에 놓습니다', c: full },
    { z: 1, k: 'fit', u: ['M'], t: '주축을 꽂으세요', h: '붉은 보석 구멍이 축 자리입니다', c: [6, -8, 13, 13, .2, .3] },
    { z: 1, k: 'fit', u: ['id1'], t: '주축에 전달 톱니를 물리세요', h: '자리에 올린 채 좌우로 살살 움직이면 이가 맞는 순간 떨어집니다', c: [5, -4, 13, 13, .2, .3] },
    { z: 1, k: 'fit', u: ['bl1', 'bl2', 'id0', 'id2', 'bl0', 'bl3', 'id3', 'bl4'], o: 1, t: '톱니를 양옆으로 이어 물리세요', h: '안쪽부터 한 칸씩 번져 나갑니다', c: up(2, 13) },
    { z: 2, k: 'fit', u: ['cpub'], t: '다리를 덮어 축을 잡으세요', c: up(3, 13) },
    { z: 2, k: 'crank', n: 2, t: '손잡이를 돌려 보세요', h: '오른쪽으로 두 바퀴. 다섯 블록이 함께 돕니다', c: up(-3, 17), d: 53142 },
    { z: 3, k: 'fit', u: ids('dc', 5), same: 1, t: '숫자판 다섯 장을 꽂으세요', c: up(16, 12) },
    { z: 3, k: 'fit', u: ids('st', 5), same: 1, t: '기억 톱니를 숫자판에 물리세요', h: '맞물린 뒤에도 계속 움직이면 숫자가 돌아갑니다', c: up(15, 12.5) },
    { z: 3, k: 'fit', u: ['memb'], t: '기억부 다리를 덮으세요', c: up(15, 13) },
    { z: 3, k: 'fit', u: ['bezel'], t: '화면 틀을 씌우세요', c: up(16, 13) },
    { z: 3, k: 'crank', n: 2, t: '손잡이를 돌려 12321을 두 번 더하세요', h: '돌리는 만큼 숫자가 올라갑니다', c: up(4, 24), d: 12321, r: 1 },
    { z: 4, k: 'fit', u: ids('cl', 5, 1), same: 1, t: '올림 쇠 네 개를 칸 사이에 끼우세요', h: '이게 없으면 9 다음에 옆 칸이 넘어가지 않습니다', c: up(11, 11) },
    { z: 4, k: 'crank', n: 1, t: '99999에 1을 더해 보세요', h: '한 바퀴. 올림이 끝까지 번집니다', c: up(9, 19), d: 1, D: 99999, slow: 1 },
    { z: 5, k: 'fit', u: ['barrel'], t: '태엽통을 주축에 물리세요', c: [-3, -16, 19, 16, .15, .22] },
    { z: 5, k: 'fit', u: ['g1'], t: '가속 톱니를 물리세요', h: '주축보다 네 배 빨리 돕니다', c: [9, -13, 13, 12, .2, .3] },
    { z: 5, k: 'fit', u: ['fan'], t: '냉각 팬을 물리세요', h: '열여섯 배로 돌며 바람으로 속도를 잡습니다', c: [11, -15, 13, 12, .2, .3] },
    { z: 6, k: 'fit', u: ['C'], t: '횟수판을 물리세요', h: '주축이 한 바퀴 돌 때마다 하나씩 줄어듭니다', c: [9, -9, 13, 12, .2, .3] },
    { z: 6, k: 'fit', u: ['lever'], t: '멈춤쇠를 거세요', h: '0이 되면 홈에 떨어져 주축을 붙잡습니다', c: [6, -8, 13, 12, .2, .3] },
    { z: 6, k: 'fit', u: ['lowb'], t: '전원부 다리를 덮으세요', c: [1, -17, 28, 16, .15, .2] },
    { z: 6, k: 'wind', t: '태엽을 감으세요', h: '열쇠를 잡고 오른쪽으로 돌립니다', c: [-4, -17, 20, 17, .15, .15] },
    { z: 6, k: 'fit', u: ['glass'], t: '유리 옆판을 닫으세요', c: full },
    { z: 6, k: 'boot', t: '12345를 여덟 번 더합니다', h: '이제 손대지 않아도 스스로 계산합니다', c: [0, -1, 38, 37, 0, .04] }
  ];

  // ---------- 부품 그림과 유령
  const gM = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float t; varying vec3 n,v; void main(){ float f=1.-abs(dot(n,v)); gl_FragColor=vec4(vec3(1.,.72,.22),(.1+f*.5)*(.75+.25*sin(t*4.))); }' });
  const copy = (id, gh) => { const g = P[id].g.clone(); g.visible = true; g.traverse(o => { if (o.isMesh && gh) { o.material = gM; o.castShadow = o.receiveShadow = false; o.renderOrder = 4 } }); return g };
  const TS = new T.Scene(), TC = new T.PerspectiveCamera(24, 1.18, 1, 900); TC.layers.enable(1); TS.environment = sc.environment; TS.background = new T.Color(.035, .05, .047); { const l = new T.DirectionalLight(0xffedd2, 2); l.position.set(-3, 5, 7); TS.add(l) } const jobs = [], bb = new T.Box3();
  const thumb = (c, id) => jobs.push(() => { const g = copy(id); g.position.set(0, 0, 0); g.updateMatrixWorld(true); bb.setFromObject(g); const o = bb.getCenter(V()), s = bb.getSize(V()), r = Math.max(s.x / 1.18, s.y * .92 + s.z * .3) / 2; TS.add(g); const d = r / Math.tan(12 * D) * 1.12 + s.z / 2; TC.position.set(o.x + d * .16, o.y - d * .36, o.z + d * .93); TC.lookAt(o); TC.near = Math.max(1, d * .3); TC.far = d * 3; TC.aspect = can.width / can.height; TC.fov = 2 / D * Math.atan(Math.tan(12 * D) * Math.max(1, can.height * 1.18 / can.width)); TC.updateProjectionMatrix(); TC.updateMatrixWorld(); const h = PP.hq; PP.hq = 0; PP.draw(.5, TS, TC); PP.hq = h; TS.remove(g); const q = can.height, w = Math.min(can.width, q * 1.18); c.width = 236; c.height = 200; c.getContext('2d').drawImage(can, (can.width - w) / 2, (q - w / 1.18) / 2, w, w / 1.18, 0, 0, 236, 200) });

  // ---------- 움직임과 그림
  const AN = [], anim = (d, f, e) => AN.push({ t: 0, d, f, e }), circle = (x, y, r, c, w = 2) => { hx.strokeStyle = c; hx.lineWidth = w; hx.beginPath(); hx.arc(x, y, r, 0, 7); hx.stroke() }, arcR = (x, y, r, a, b, c, w) => { hx.strokeStyle = c; hx.lineWidth = w; hx.beginPath(); hx.arc(x, y, r, a, b); hx.stroke() };
  const FX = []; const pop = (x, y, z, r) => FX.push({ x, y, z, r, t: 0 }); let tip = 0; const say = s => { $('say').textContent = s; $('say').className = 'on'; tip = 2.2 }, line = (t, h) => { $('task').textContent = t || ''; $('hint').textContent = h || ''; $('bar').hidden = !t };
  const SCM = {}; for (const k in SC) SCM[k] = SC[k].map(([x, y, z]) => { const s = scr(); s.position.set(x, y, z); s.visible = false; s.rotation.z = x * 3 + y; root.add(s); return s });
  let act = null, chain = 0; const K = {}, done = id => { P[id].on = P[id].g.visible = true; P[id].g.position.z = 0; if (SCM[id]) SCM[id].forEach(s => s.visible = true) };

  // 끼우기: 끌어온 부품이 축에 얹히고, 이끝끼리 닿은 채 돌리다가 골을 만나면 떨어진다
  K.fit = st => {
    let left = st.u.filter(i => !P[i].on), h = null, dg = null, gh = [], fin = 0; const box = $('tray'), avail = () => st.o ? left.filter(i => P[i].nb.some(n => P[n] && P[n].on)) : left, kind = i => st.same ? 'x' : i.slice(0, 2);
    const reG = () => { gh.forEach(g => root.remove(g)); gh = []; const v = h ? avail().filter(i => kind(i) === kind(h.id)) : avail(); for (const i of v) { if (h && h.m) break; const g = copy(i, 1); g.userData.id = i; root.add(g); gh.push(g) } };
    const tray = () => { box.innerHTML = ''; const seen = {}; for (const i of left) { const q = kind(i); if (seen[q]) { seen[q].dataset.n = +(seen[q].dataset.n || 1) + 1; continue } const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'); s.textContent = P[i].name; b.append(c, s); seen[q] = b; b.dataset.k = q; const old = tray.c[q]; if (old) { c.width = 236; c.height = 200; c.getContext('2d').drawImage(old, 0, 0) } else thumb(c, i); tray.c[q] = c; b.onpointerdown = e => { if (h || fin) return; e.preventDefault(); grab(q, e.clientX, e.clientY); b.classList.add('up'); try { can.setPointerCapture(e.pointerId) } catch (x) { } }; b.onclick = e => { if (e.detail || h || fin) return; grab(q, W / 2, H / 2); const g = avail().find(i => kind(i) === q); if (g) seat(g), h.eps = 0, sink() }; box.append(b) } }; tray.c = {};
    const grab = (q, x, y) => { const id = avail().find(i => kind(i) === q) || left.find(i => kind(i) === q); h = { id, x, y, m: 0, g: copy(id), z: 26, v: 0, held: 1 }; const p = onZ(x, y, 12); h.g.position.set(p.x, p.y, 16); root.add(h.g); SN.wake(); SN.pick(); reG() };
    const near = () => { let b = null, m = 1e9; for (const i of avail()) { if (kind(i) !== kind(h.id)) continue; const c = A[i] || [0, 0], p = pj(c[0], c[1], 3), ly = touch ? 56 : 0, d = Math.min(Math.hypot(p[0] - h.x, p[1] - h.y), Math.hypot(p[0] - h.x, p[1] - h.y + ly)); if (d < m) m = d, b = i } return [b, m] };
    // 축에 얹기
    const seat = id => { const p = P[id], ms = p.z ? p.nb.filter(n => P[n] && P[n].on) : []; root.remove(h.g); h.id = id; h.g = p.g; p.g.visible = true; p.on = 0; h.m = 1; h.zz = p.g.position.z = p.drop || 7; h.mesh = ms; h.vz = 0; h.x0 = h.x; h.y0 = h.y; h.pit = p.z ? TAU / p.z : 0; if (ms.length) { h.eps = (Math.random() < .5 ? -1 : 1) * (.32 + Math.random() * .16); h.tk = Math.floor(h.eps * 8) } else h.eps = 0; E.off[id] = h.eps * h.pit; reG(); SN.tap(p.w); if (!ms.length) sink() };
    const sink = () => { h.m = 3; h.vz = 0 };
    const land = () => { const id = h.id, p = P[id]; done(id); E.off[id] = 0; h.m = 4; left = left.filter(i => i !== id); SN.fit(p.w, h.mesh.length ? chain++ : 0); buzz(h.mesh.length ? [8, 24, 16] : 12); shake = .06 + p.w * .22; const c = A[id]; if (c) { pop(...c, 4, p.r); for (const n of h.mesh) { const q = A[n], d = Math.hypot(q[0] - c[0], q[1] - c[1]), t = p.r / (p.r + P[n].r); pop(c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t, 4, 1.6); anim(.28, k => E.off[n] = Math.sin(k * 16) * .035 * (1 - k) * (P[n].z ? 1 : .6), () => E.off[n] = 0) } } if (SCM[id]) { SN.lock(); SC[id].forEach(q => pop(...q, 1.8)) } tray(); if (!h.held) rel(); else { h.x0 = h.x; reG() } };
    const rel = () => { const id = h.id, i = +id.slice(-1); let whirl = 0; if (/^(st|dc)/.test(id)) { const v = E.man[i], g = Math.round(v) + (h.mesh.length ? 10 : 0); whirl = h.mesh.length; anim(whirl ? .75 : .16, t => { const b = E.man[i]; E.man[i] = lerp(v, g, 1 - (1 - t) ** 3); if (Math.floor(b) !== Math.floor(E.man[i])) SN.num(i) }, () => { E.D[i] = ((E.D[i] + Math.round(v)) % 10 + 10) % 10; E.man[i] = 0; last = pos(E.u) }) } else if (!E.d.some(v => v) && (h.mesh.length || E.T % 1)) { whirl = 1; const a = E.T, b = Math.ceil(a + (h.mesh.length ? .55 : 0)); let o = 0; anim(.8, t => { turn((lerp(a, b, 1 - (1 - t) ** 3) - E.T) * 20); if (Math.floor(E.T * 11) !== o) { o = Math.floor(E.T * 11); SN.turn(.25 * (1 - t)) } SN.fan(P.fan.on ? 1 - t : 0) }, () => { E.T = b; E.u = 0; last = pos(0) }) } h = null; reG(); if (!left.length && !fin) { fin = 1; setTimeout(next, whirl ? 950 : 420) } };
    tray(); reG();
    return {
      st, get _() { return { h, left, avail, kind } },
      down(x, y) { if (h && h.m === 1) { h.x0 = x; h.x = x; h.held = 1; return true } }, up() { if (!h) return; h.held = 0; if (h.m === 0) { const [i, m] = near(); if (i && m < Math.max(80, Math.min(W, H) * .13)) seat(i); else { root.remove(h.g); h = null; tray(); reG() } } else if (h.m === 4) rel(); else if (h.m === 1) line(st.t, '화면을 좌우로 살살 끌어 이를 맞추세요') },
      move(x, y) { if (!h || !h.held) return; const dx = x - h.x; h.x = x; h.y = y; if (h.m === 0) { const [i, m] = near(); if (i && m < Math.max(26, P[i].r * 1.1)) seat(i) } else if (h.m === 1) { const a = h.eps; h.eps = clamp(a + dx / 58, -.72, .72); const k = Math.floor(h.eps * 8); if (k !== h.tk) { h.tk = k; SN.slip(1 - Math.abs(h.eps)) } E.off[h.id] = h.eps * h.pit; if (a * h.eps <= 0 || Math.abs(h.eps) < .06) { h.eps = 0; E.off[h.id] = 0; sink() } } else if (h.m === 4) { const id = h.id, i = +id.slice(-1); if (/^(st|dc)/.test(id)) { const b = E.man[i]; E.man[i] += dx * .016; if (Math.round(b) !== Math.round(E.man[i])) SN.num(i) } else if (!E.d.some(v => v)) { turn(dx * .05); if (Math.abs((h.ac = (h.ac || 0) + dx)) > 22) { h.ac = 0; SN.turn(.3) } } } },
      tick(dt) { gh.forEach(g => g.visible = !h || h.m === 0); if (!h) return; const p = h.g.position; if (h.m === 0) { const [i, m] = near(), q = onZ(h.x, h.y - (touch ? 56 : 0), 12); if (!A[h.id]) { q.x -= 0; q.y -= 0 } p.x = damp(p.x, q.x, 24, dt); p.y = damp(p.y, q.y, 24, dt); p.z = damp(p.z, P[h.id].drop || 11, 14, dt); h.g.rotation.x = damp(h.g.rotation.x, 0, 8, dt) } else if (h.m === 1) { const rest = P[h.id].z ? 1.5 + .22 * Math.abs(Math.cos(h.eps * PI)) : 1.5; p.z = damp(p.z, rest, 20, dt) } else if (h.m === 3) { h.vz += 260 * dt; p.z -= h.vz * dt; if (p.z <= 0) { p.z = 0; land() } } },
      hud() { if (!h) for (const i of avail()) { const c = A[i]; if (!c) continue; const p = pj(...c, 1); circle(...p, 13 + 3 * Math.sin(now * 4), '#ffd67a', 2.5) } else if (h.m === 1 && h.mesh.length) { const p = pj(...A[h.id], 4), q = pj(A[h.id][0] + P[h.id].r, A[h.id][1], 4), r = Math.max(34, Math.min(Math.min(W, H) * .3, Math.hypot(q[0] - p[0], q[1] - p[1]) + 16)); arcR(...p, r, -PI / 2 - .5, -PI / 2 + .5, 'rgba(10,14,14,.75)', 9); arcR(...p, r, -PI / 2 - .05, -PI / 2 + .05, '#ffd67a', 9); const a = -PI / 2 + h.eps * .68; hx.fillStyle = '#fff'; hx.beginPath(); hx.arc(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 6.5, 0, 7); hx.fill() } },
      quit() { gh.forEach(g => root.remove(g)); box.innerHTML = '' }
    };
  };
  const spin = (c, f) => { let a = null; return { down(x, y) { const p = pj(...c, 9); a = Math.atan2(y - p[1], x - p[0]); return true }, move(x, y) { if (a === null) return; const p = pj(...c, 9), b = Math.atan2(y - p[1], x - p[0]); let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a = b; if (Math.hypot(x - p[0], y - p[1]) > 16) f(d) }, up() { a = null }, get on() { return a !== null } } };
  const swirl = (c, r, on) => { if (on) return; const p = pj(...c, 10), q = pj(c[0] + r, c[1], 10), R = Math.hypot(q[0] - p[0], q[1] - p[1]) + 18, a = now * 1.6 % TAU; arcR(...p, R, a, a + 1.5, '#ffd67a', 4); const e = a + 1.5, x = p[0] + Math.cos(e) * R, y = p[1] + Math.sin(e) * R; hx.fillStyle = '#ffd67a'; hx.save(); hx.translate(x, y); hx.rotate(e + PI / 2); hx.beginPath(); hx.moveTo(12, 0); hx.lineTo(-5, -9); hx.lineTo(-5, 9); hx.fill(); hx.restore() };
  // 손잡이로 직접 돌려 보기
  K.crank = st => {
    let got = 0, fin = 0, ac = 0; crank.visible = true; E.u = 0; E.T = Math.round(E.T); E.ca = .6; E.D = st.D ? String(st.D).split('').reverse().map(Number) : st.r || st.z < 3 ? [0, 0, 0, 0, 0] : last.map(v => Math.round(v) % 10); last = pos(0); load(st.d);
    const s = spin(A.M, d => { if (fin) return; const du = clamp(d / TAU * 20, -2, st.slow && E.u > 10.5 && E.u < 15.5 ? .5 : 2), g = Math.min(du, st.n * 20 - got); if (got + g < 0) return; turn(g >= st.n * 20 - got ? g - 1e-6 : g); got += g; ac += Math.abs(g); if (ac > .5) { ac = 0; SN.turn(.2) } if (got >= st.n * 20 - .01) { fin = 1; E.D = pos(20).map(v => v % 10); E.u = 0; E.T = Math.round(E.T); last = pos(0); SN.done(); buzz([10, 40, 10]); shake = .08; if (st.r) say('12321 + 12321 = 24642'); if (st.D) say('다섯 칸이 모두 넘어가 00000'); setTimeout(next, st.z > 2 ? 1700 : 800) } });
    return { ...s, st, get _() { return { got } }, down: s.down, move: s.move, up: s.up, tick() { }, hud() { swirl(A.M, 9, got > 1) }, quit() { crank.visible = false; load(0) } };
  };
  K.wind = st => {
    let a = 0, fin = 0; key.visible = true; const s = spin(A.barrel, d => { if (fin || d < 0) return; d = Math.min(d, .5); a += d; E.kr = (E.kr || 0) - d; const o = Math.floor(E.e * 4); E.e = Math.min(12, a / TAU * 3); if (Math.floor(E.e * 4) !== o) { SN.ratchet(E.e / 12); buzz(5) } if (E.e >= 12) { fin = 1; SN.done(); shake = .08; setTimeout(next, 700) } }); key.userData.f = () => key.rotation.z = E.kr || 0;
    return { ...s, st, down: s.down, move: s.move, up: s.up, tick() { key.rotation.z = E.kr || 0 }, hud() { const p = pj(...A.barrel, 10), q = pj(A.barrel[0] + 12, A.barrel[1], 10), R = Math.hypot(q[0] - p[0], q[1] - p[1]) + 12; arcR(...p, R, 0, TAU, 'rgba(10,14,14,.6)', 9); arcR(...p, R, -PI / 2, -PI / 2 + TAU * E.e / 12, '#ffd67a', 9); swirl(A.barrel, 6, a > .8) }, quit() { key.visible = false; E.e = 12 } };
  };
  K.boot = st => {
    const b = $('go'); E.e = 12; E.D = last.map(v => Math.round(v) % 10); if (E.D.some(v => v)) clear(); b.hidden = false; b.textContent = '전원 켜기'; b.disabled = false; b.onclick = () => { b.hidden = true; line(''); load(12345); SN.wake(); SN.lock(); setTimeout(() => { go(8, () => { say('12345 × 8 = 98760'); S.i = STEPS.length; save(); act.quit(); act = null; free() }, .72); view = [0, 8, 34, 24, -.12, .1]; fitV(); setTimeout(() => look([0, -1, 38, 37, .22, .07]), 5200) }, 700) };
    return { st, down() { }, move() { }, up() { }, tick() { }, hud() { }, quit() { b.hidden = true } };
  };

  // ---------- 완성 뒤: 마음대로 계산
  function free() { $('tray').innerHTML = ''; line(''); $('zn').textContent = '태엽 컴퓨터'; $('zp').textContent = '숫자를 넣으면 톱니가 계산합니다'; $('run').hidden = false; look([0, -1, 38, 37, .2, .07]) }
  $('rx').innerHTML = Array.from({ length: 9 }, (_, i) => `<option${i === 0 ? ' selected' : ''}>${i + 1}</option>`).join(''); $('rn').oninput = e => e.target.value = e.target.value.replace(/\D/g, '');
  const busy = () => E.run || E.lk; const wnd = f => { E.lk = 1; key.visible = true; const e0 = E.e, k0 = E.kr || 0; let o = Math.floor(e0 * 2); anim(1.1, t => { E.e = lerp(e0, 12, t); E.kr = k0 - (E.e - e0) / 3 * TAU; key.rotation.z = E.kr; if (Math.floor(E.e * 2) !== o) { o = Math.floor(E.e * 2); SN.ratchet(E.e / 12) } }, () => { E.lk = 0; key.visible = false; f && f() }) };
  $('run').onsubmit = e => { e.preventDefault(); if (busy()) return; $('rn').blur(); const n = +$('rn').value || 0, k = +$('rx').value, b = total(), r = b + n * k, f = () => { load(n); E.lk = 1; setTimeout(() => { E.lk = 0; go(k, () => { say(r > 99999 ? `다섯 칸을 넘어 앞자리가 사라졌습니다` : `${b ? b + ' + ' : ''}${n}${k > 1 ? ' × ' + k : ''} = ${total()}`) }, 1.15) }, 420) }; SN.wake(); E.e < k * .33 + .3 ? wnd(f) : f() }; $('rc').onclick = () => { if (!busy()) clear() }; $('rw').onclick = () => { if (!busy()) SN.wake(), E.e > 11.8 ? say('이미 가득 감겨 있습니다') : wnd() };
  $('rs').onclick = e => { const b = e.target; if (b.dataset.q) { localStorage.setItem(KEY, JSON.stringify({ i: 0, snd: SN.on })); location.reload() } else { b.dataset.q = 1; b.textContent = '정말 처음부터?'; setTimeout(() => { b.dataset.q = ''; b.textContent = '다시 조립' }, 2600) } };

  function begin() { const st = STEPS[S.i]; if (!st) return free(); chain = 0; const n = STEPS.filter(s => s.z === st.z); $('zn').textContent = `${st.z + 1}. ${Z[st.z][0]}`; $('zp').textContent = Z[st.z][1]; look(st.c); line(st.t, st.h); act = K[st.k](st) }
  function next() { if (act) act.quit(); act = null; S.i++; save(); begin() }
  function restore() { for (let i = 0; i < Math.min(S.i, STEPS.length); i++) { const s = STEPS[i]; if (s.k === 'fit') s.u.forEach(done); if (s.k === 'wind') E.e = 12 } }

  // ---------- 손
  let drag = null; can.addEventListener('pointerdown', e => { if (drag) return; try { can.setPointerCapture(e.pointerId) } catch (x) { } SN.wake(); const h = act && act.down(e.clientX, e.clientY); drag = { id: e.pointerId, h, x: e.clientX, y: e.clientY } }); addEventListener('pointermove', e => { if (drag && drag.id !== e.pointerId) return; if (act && (!drag || drag.h)) act.move(e.clientX, e.clientY); else if (drag) { orb[0] = clamp(orb[0] - (e.clientX - drag.x) * .005, -1.1, 1.1); orb[1] = clamp(orb[1] + (e.clientY - drag.y) * .004, -.4, .8); drag.x = e.clientX; drag.y = e.clientY } }); const end = e => { if (drag && drag.id !== e.pointerId) return; if (act) act.up(); drag = null }; addEventListener('pointerup', end); addEventListener('pointercancel', end); can.addEventListener('wheel', e => { e.preventDefault(); CG.d = clamp(CG.d * (1 + e.deltaY * .0008), 45, 380) }, { passive: false }); can.oncontextmenu = e => e.preventDefault();
  const sb = () => $('snd').textContent = SN.on ? '소리 끄기' : '소리 켜기'; sb(); $('snd').onclick = () => { SN.on = SN.on ? 0 : 1; S.snd = SN.on; save(); sb(); if (!SN.on) SN.fan(0); else SN.wake() };

  let fc = 0; function tick(dt, draw = 1) {
    now += dt; gM.uniforms.t.value = now; for (let i = AN.length; i--;) { const a = AN[i]; a.t = Math.min(1, a.t + dt / a.d); a.f(a.t); if (a.t >= 1) { AN.splice(i, 1); a.e && a.e() } } if (act) act.tick(dt); drive(dt); pose(dt); camera(dt); if (tip > 0 && (tip -= dt) <= 0) $('say').className = ''; if (!draw) return;
    if (jobs.length) for (let i = 0; i < 2 && jobs.length; i++) jobs.shift()(); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = fc++ % 2 === 0; PP.draw(1.6, sc, cam);
    hx.clearRect(0, 0, W, H); for (let i = FX.length; i--;) { const f = FX[i]; f.t += dt / .45; if (f.t >= 1) { FX.splice(i, 1); continue } const p = pj(f.x, f.y, f.z), q = pj(f.x + f.r, f.y, f.z), r = Math.hypot(q[0] - p[0], q[1] - p[1]); circle(...p, r * (1 + .35 * ease(f.t)), `rgba(255,226,150,${1 - f.t})`, 4 * (1 - f.t) + 1) } if (act) act.hud()
  }
  let pt = 0, slow = 0; function frame(ms) { requestAnimationFrame(frame); const raw = (ms - pt) / 1000; pt = ms; if (window.BOT) return; if (raw > .034 && raw < .099) slow++; else slow = Math.max(0, slow - .5); if (slow > 90 && PP.hq) { PP.hq = 0; slow = 0 } tick(Math.min(.05, raw)) }
  size(); restore(); begin(); Object.assign(C, { ...CG, d: CG.d * 1.25 }); root.updateMatrixWorld(true); requestAnimationFrame(frame);
  document.fonts && document.fonts.load('600 40px "IBM Plex Sans KR"', '0123').catch(() => { });
  window.DBG = { S, STEPS, E, P, A, pj, tick, C, CG, get act() { return act }, total, look, orb: (a, b) => orb = [a, b], R, K };
})();
