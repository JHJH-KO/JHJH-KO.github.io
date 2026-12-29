// 시계 부품 모델. 단위 mm, 무브먼트 뒷면(브리지 쪽)이 +z, 문자판 쪽이 -z
const T = THREE, PI = Math.PI, TAU = PI * 2;

// 축 위치: 톱니 모듈과 잇수로 계산한 중심 거리와 맞춰 둔 값
const ME = MECH.E, away = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) / l * d, a[1] + (b[1] - a[1]) / l * d] };
const XY = { center: [0, 0], balance: [7.36, -1.77] };
XY.barrel = away([0, 0], [-3.825, 6.625], .17 * 45); XY.third = away([0, 0], [-2.83, -4.33], .115 * 45); XY.fourth = away(XY.third, [0, -7.5], .1 * 42.5); XY.escape = away(XY.fourth, [3.68, -6.85], .085 * 44); XY.pallet = away(XY.escape, XY.balance, ME.d); XY.balance = away(XY.escape, XY.balance, ME.d + ME.pb);
XY.ratchet = XY.barrel; XY.crownw = [XY.barrel[0] - Math.sqrt((.169 * 51.5) ** 2 - XY.barrel[1] ** 2), 0]; XY.minutew = away([0, 0], [-2.5, 2.59], .15 * 24); XY.setw = [XY.minutew[0] - Math.sqrt((.15 * 29) ** 2 - XY.minutew[1] ** 2), 0];
XY.mspring = XY.arbor = XY.lid = XY.barrel; XY.shock = XY.balance;
const BD = Math.atan2(-1.77, 7.36), LA = Math.atan2(XY.balance[1] - XY.escape[1], XY.balance[0] - XY.escape[0]), CLK = [2.7, 9.4];

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };
const tex = (c, rx = 1, ry = rx) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t };

const brushC = cv(256, 256, (g, w, h) => {
  g.fillStyle = '#999'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = 90 + Math.random() * 130 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(0, Math.random() * h, w, 1) }
});

const std = (o) => { const m = new T.MeshStandardMaterial(o); if (o.color !== undefined) m.color.convertSRGBToLinear(); return m };
// 가공 결을 따라 빛이 늘어지는 금속. 0 동심원 결, 1 방사 결, 2 코트 드 제네브, 3 페를라주
const GRAIN = `varying vec3 vOP; uniform mat3 normalMatrix; uniform vec3 gC;
vec3 grain(vec3 p){ vec2 q=p.xy-gC.xy; float e=1.;
#if GMODE==0
 vec2 d=length(q)>.001?normalize(vec2(-q.y,q.x)):vec2(1.,0.); float n=fract(sin(floor(length(q)*22.)*12.9898)*43758.5); e=.93+.09*n;
#elif GMODE==1
 vec2 d=length(q)>.001?normalize(q):vec2(1.,0.);
#elif GMODE==2
 float u=fract(p.x/2.3); float a=(u-.5)*1.5; vec2 d=vec2(cos(a),sin(a)); e=mix(.62,1.,smoothstep(0.,.06,u)*smoothstep(1.,.97,u)); e*=.95+.07*fract(sin(floor((p.y+u*u*1.6)*26.)*78.233)*43758.5);
#else
 vec2 d=vec2(1.,0.); float b=-1.; const float S=.92; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=floor(p.xy/S)+vec2(float(i),float(j)); vec2 c=(g+vec2(.5+.5*mod(g.y,2.),.5))*S; vec2 v=p.xy-c; float l=length(v),o=g.y*40.+g.x+4000.; if(l<.7&&o>b){ b=o; d=normalize(vec2(-v.y,v.x)+1e-4); e=mix(1.,.62,smoothstep(.6,.7,l))*(.94+.07*fract(sin(floor(l*24.)*12.9)*4375.)); } }
#endif
 return vec3(d,e); }`;
function aniso(m, mode, amt = .8, cx = 0, cy = 0) {
  m.onBeforeCompile = s => {
    s.uniforms.gC = { value: new T.Vector3(cx, cy, amt) };
    s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    s.fragmentShader = `#define GMODE ${mode}\n` + GRAIN + '\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec3 gr = grain(vOP); diffuseColor.rgb *= gr.z;')
      .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('getLightProbeIndirectRadiance( geometry.viewDir, geometry.normal,', 'getLightProbeIndirectRadiance( geometry.viewDir, bentN,').replace('#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )', 'vec3 gd = normalize(normalMatrix * vec3(gr.xy, 0.)); vec3 bentN = normalize(mix(geometry.normal, normalize(cross(cross(gd, geometry.viewDir), gd)), gC.z));\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )'));
  };
  m.customProgramCacheKey = () => 'gr' + mode; return m;
}
// 회전 가공 무늬(선레이 + 동심원). 지름 2R 범위에 한 장을 펼친다
const turnC = (ray, ring, base = 236) => cv(1024, 1024, (g, w) => {
  const c = w / 2, d = g.createConicGradient(.4, c, c); for (let i = 0; i <= 12; i++) { const v = base | 0; d.addColorStop(i / 12, `rgb(${v},${v},${v})`) } g.fillStyle = d; g.fillRect(0, 0, w, w);
  for (let q = 2; q < c * 1.42; q += 1.4) { const v = Math.random(); g.strokeStyle = v < .5 ? `rgba(0,0,0,${ring * v})` : `rgba(255,255,255,${ring * (v - .5)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke() }
});
const turned = (R, o, ray = 48, ring = .5) => { const t = new T.CanvasTexture(TC[ray + '_' + ring] || (TC[ray + '_' + ring] = turnC(ray, ring))); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(.5 / R, .5 / R); t.offset.set(.5, .5); t.anisotropy = 8; const m = std({ map: t, bumpMap: t, bumpScale: .006, metalness: 1, ...o }); return aniso(m, 0, .82) }, TC = {};
const M = {
  steel: std({ color: 0xd3d7db, metalness: 1, roughness: .2 }),
  polish: std({ color: 0xe9ebed, metalness: 1, roughness: .08 }),
  gilt: std({ color: 0xf6d18c, metalness: 1, roughness: .22 }),
  brass: std({ color: 0xe6bd72, metalness: 1, roughness: .33 }),
  bridge: aniso(std({ color: 0xf1f1f0, metalness: 1, roughness: .24 }), 2, .86),
  plate: aniso(std({ color: 0xeceae6, metalness: 1, roughness: .3 }), 3, .6),
  blue: std({ color: 0x2a4fc4, metalness: 1, roughness: .16 }),
  ruby: new T.MeshPhysicalMaterial({ color: new T.Color(.17, .0, .012), emissive: new T.Color(.035, 0, .003), metalness: 0, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .94 }),
  dark: std({ color: 0x15171a, metalness: .4, roughness: .6 }),
  hole: new T.MeshBasicMaterial({ color: 0x08090a }),
  spring: std({ color: 0x5b7ff0, metalness: 1, roughness: .28, side: T.DoubleSide }),
  glass: new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transparent: true, opacity: .1, clearcoat: 1, depthWrite: false })
};
const CASE_M = {
  steel: std({ color: 0xd0d4d8, metalness: 1, roughness: .16 }),
  black: std({ color: 0x4a4d53, metalness: 1, roughness: .3 }),
  bronze: std({ color: 0xd9a06a, metalness: 1, roughness: .28 }),
  gold: std({ color: 0xffd88a, metalness: 1, roughness: .14 })
};
const CASE_B = {};
for (const k in CASE_M) { CASE_B[k] = CASE_M[k].clone(); CASE_B[k].roughness = .4; CASE_B[k].roughness = .3; CASE_B[k].bumpMap = tex(brushC, .12); CASE_B[k].bumpScale = .012 }

// ---------- 기본 도형
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (m === M.glass) o.layers.set(1); return o };
// 안 움직이는 모형을 재질별로 한 덩어리로 합쳐 그리는 횟수를 줄인다. userData.dyn 아래는 건드리지 않는다
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), G = new Map(), walk = o => {
    if (o !== root && (o.userData.dyn || !o.visible)) return; const g = o.isMesh && o.geometry;
    if (g && o !== root && !Array.isArray(o.material) && !o.material.transparent && !o.children.length && g.attributes.normal && g.attributes.uv && !g.attributes.color && o.matrixWorld.determinant() > 0) { const k = [o.material.uuid, o.layers.mask, o.castShadow, o.receiveShadow, o.renderOrder].join(); G.has(k) ? G.get(k).push(o) : G.set(k, [o]) }
    o.children.forEach(walk) }; walk(root);
  for (const l of G.values()) {
    if (l.length < 2) continue; let n = 0, m = 0; for (const { geometry: g } of l) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new (n > 65535 ? Uint32Array : Uint16Array)(m); let a = 0, b = 0;
    for (const o of l) { const g = o.geometry, M4 = inv.clone().multiply(o.matrixWorld), p = g.attributes.position.clone().applyMatrix4(M4), q = g.attributes.normal.clone(), nm = new T.Matrix3().getNormalMatrix(M4), v = new T.Vector3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); q.setXYZ(i, v.x, v.y, v.z) } P.set(p.array, a * 3); N.set(q.array, a * 3); U.set(g.attributes.uv.array, a * 2); const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) I[b + i] = a + (g.index ? g.index.array[i] : i); a += p.count; b += c; o.parent.remove(o) }
    const g = new T.BufferGeometry(), o = l[0], x = new T.Mesh(g, o.material); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); x.layers.mask = o.layers.mask; x.castShadow = o.castShadow; x.receiveShadow = o.receiveShadow; x.renderOrder = o.renderOrder; root.add(x);
  } return root;
}
// 시계 부품: 따로 도는 조각은 남기고 나머지만 합친다. 용두 축은 조각마다 돌아서 뺀다
function bakeP(g, k) { if (k === 'stem' || k === 'rows') return g; const l = [g.wheel, g.reg, g.fork, g.arm, g.rot].filter(o => o && o !== g); for (const o of [...l, g.hair]) if (o && o !== g) o.userData.dyn = 1; bake(g); l.forEach(o => o.children.length > 1 && bake(o)); return g }
const cyl = (r, h, m, x, y, z, s = 28, r2 = r) => { const g = new T.CylinderGeometry(r2, r, h, s); g.rotateX(PI / 2); return mesh(g, m, x, y, z) };
const circ = (r, n = 48, cx = 0, cy = 0, rev) => { const a = []; for (let i = 0; i < n; i++) { const t = (rev ? -1 : 1) * i / n * TAU; a.push(new T.Vector2(cx + Math.cos(t) * r, cy + Math.sin(t) * r)) } return a };
// 이웃 면의 각이 작으면 법선을 이어 모서리를 둥글게 보이게 한다. 윗면과 아랫면은 평평하게 둔다
function soften(g, lim = .76) {
  const p = g.attributes.position.array, n = p.length / 9, fn = new Float32Array(n * 3), fa = new Float32Array(n), map = new Map(), out = new Float32Array(p.length), key = i => (Math.round(p[i] * 800) + 65536) * 17179869184 + (Math.round(p[i + 1] * 800) + 65536) * 131072 + Math.round(p[i + 2] * 800) + 65536;
  for (let f = 0; f < n; f++) { const i = f * 9, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l; fa[f] = l; if (Math.abs(z / l) > .9995) continue; for (let k = 0; k < 3; k++) { const q = key(i + k * 3), a = map.get(q); a ? a.push(f) : map.set(q, [f]) } }
  for (let f = 0; f < n; f++) { const x = fn[f * 3], y = fn[f * 3 + 1], z = fn[f * 3 + 2], flat = Math.abs(z) > .9995; for (let k = 0; k < 3; k++) { const i = f * 9 + k * 3; let a = x, b = y, c = z; if (!flat) { a = b = c = 0; for (const h of map.get(key(i))) { const X = fn[h * 3], Y = fn[h * 3 + 1], Z = fn[h * 3 + 2]; if (X * x + Y * y + Z * z > lim) { a += X * fa[h]; b += Y * fa[h]; c += Z * fa[h] } } const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l } out[i] = a; out[i + 1] = b; out[i + 2] = c } }
  g.setAttribute('normal', new T.BufferAttribute(out, 3)); return g;
}
const ext = (shape, d, bevel = 0, m, z = 0, seg = 2) => mesh(soften(new T.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg + 1, curveSegments: 32 })), m, 0, 0, z + bevel);

function gearShape(z, m, cut = 0) {
  const p = [], R = z * m / 2, ro = R + m * .95, ri = R - m * 1.15, s = TAU / z;
  for (let i = 0; i < z; i++) {
    const a = i * s, q = (r, f) => p.push(new T.Vector2(Math.cos(a + f * s) * r, Math.sin(a + f * s) * r));
    if (cut && i > 3 && i < 4 + cut) { q(ri, -.3); q(ri + m * .3 * (i % 2 + .3), 0); q(ri, .3); continue }
    q(ri, -.32); q(R, -.24); q(ro - m * .25, -.13); q(ro, 0); q(ro - m * .25, .13); q(R, .24); q(ri, .32);
  }
  return new T.Shape(p);
}
function spokes(sh, r1, r2, n, w) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, p = [], k = 12, d1 = Math.asin(Math.min(.9, w / r1)), d2 = Math.asin(w / r2);
    for (let j = 0; j <= k; j++) { const a = a0 + d2 + (a1 - a0 - d2 * 2) * j / k; p.push(new T.Vector2(Math.cos(a) * r2, Math.sin(a) * r2)) }
    for (let j = k; j >= 0; j--) { const a = a0 + d1 + (a1 - a0 - d1 * 2) * j / k; p.push(new T.Vector2(Math.cos(a) * r1, Math.sin(a) * r1)) }
    sh.holes.push(new T.Path(p));
  }
  return sh;
}
// 맞물리는 상대 잇수로 만든 실제 사이클로이드 이
const vs = p => p.map(q => new T.Vector2(q[0], q[1])), cyc0 = (z, m, zm, o) => new T.Shape(vs(MECH.gear(z, m, zm, o)));
const wheelC = (z, m, zm, h, zz, cut) => { const R = z * m / 2; return ext(spokes(cyc0(z, m, zm, { ...MECH.WH, cut }), R * .24, R * .8, 5, R * .07), h, .03, [turned(R, { color: 0xf6d18c, roughness: .27 }, 30, .5), M.gilt], zz, 1) };
const pinC = (z, m, zm, h, zz, hole) => { const s = cyc0(z, m, zm, MECH.PN); hole && s.holes.push(new T.Path(circ(hole, 32))); return ext(s, h, .02, M.steel, zz, 1) };
const tubeZ = (r, q, h, m, zz) => { const s = new T.Shape(circ(r, 48)); s.holes.push(new T.Path(circ(q, 32))); return ext(s, h, .03, m, zz, 1) };
// 두 점에서 만나는 외곽선 둘을 합친다
function union(A, B) {
  const X = (P, Q) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = []; Q.forEach((c, j) => { const d = Q[(j + 1) % Q.length], n = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (Math.abs(n) < 1e-12) return; const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / n, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / n; if (t >= 0 && t < 1 && u >= 0 && u < 1) l.push([t, j, u]) }); l.sort((p, q) => p[0] - q[0]); o.push(l) }); return o };
  const P = [A, B], Z = [X(A, B), X(B, A)], inn = p => MECH.inside([p.x, p.y], B.map(q => [q.x, q.y])); let k = 0, i = A.findIndex(p => !inn(p)), t = -1; const s = i, out = [];
  for (let n = 0; n < 5000; n++) { const h = Z[k][i].find(q => q[0] > t + 1e-9), a = P[k][i], b = P[k][(i + 1) % P[k].length]; if (t < 0) { if (n && !k && i === s) break; out.push(a) } if (h) { out.push(a.clone().lerp(b, h[0])); k = 1 - k; i = h[1]; t = h[2] } else { i = (i + 1) % P[k].length; t = -1 } } return out;
}
// 끝면 톱니: 축 방향으로 물리는 볼록한 이를 둥글게 늘어놓는다. f(반지름쪽 0|1) → [각, z] 네 점
function ringTeeth(n, r0, r1, prof, m) {
  { let a = 0; prof.forEach(([x, y], i) => { const [u, v] = prof[(i + 1) % prof.length]; a += x * v - u * y }); if (a > 0) prof = [...prof].reverse() } const p = [], T3 = (...q) => p.push(...q.flat()); for (let i = 0; i < n; i++) { const a = i / n * TAU, at = (r, [t, z]) => [Math.cos(a + t) * r, Math.sin(a + t) * r, z], I = prof.map(q => at(r0, q)), O = prof.map(q => at(r1, q)), k = prof.length; for (let j = 0; j < k; j++) { const j1 = (j + 1) % k; T3(I[j], O[j1], O[j], I[j], I[j1], O[j1]) } for (let j = 1; j < k - 1; j++) { T3(O[0], O[j], O[j + 1], I[0], I[j + 1], I[j]) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return mesh(g, m);
}
const wheel = (z, m, h, mt, zz, cut) => { const R = z * m / 2; return ext(spokes(gearShape(z, m, cut), R * .24, R * .8, 5, R * .07), h, .035, [mt === M.gilt ? turned(R, { color: 0xf6d18c, roughness: .27 }, 30, .5) : mt, mt], zz, 2) };
const pinion = (z, m, h, zz) => ext(gearShape(z, m), h, .03, M.steel, zz, 1);

function jewel(g, x, y, z, r = .72) {
  const s = new T.Shape(circ(r, 32)); s.holes.push(new T.Path(circ(.2, 16)));
  const j = ext(s, .3, .06, M.ruby); j.position.set(x, y, z - .3); j.castShadow = false; g.add(j);
  const c = new T.Mesh(new T.TorusGeometry(r + .07, .09, 10, 36), M.gilt); c.position.set(x, y, z); g.add(c);
}
const roller = () => { const q = new T.Group(); q.add(tubeZ(.86, .15, .16, M.steel, 1.14), ext(new T.Shape(vs(ME.rollP)), .3, .02, M.steel, .42), cyl(ME.pin, .5, M.ruby, 0, -ME.rp, .93, 24)); q.rotation.z = LA - PI / 2; return q };
const CLICKP = [[.75, -.25], [.8, .3], [.35, .75], [-.35, .7], [-.72, .2], [-.95, -.6], [-1.42, -1.7], [-1.5, -2.02], [-1.16, -2.02], [-.75, -1.45], [-.1, -.78]];
function pillar(g, x, y, h) { g.add(cyl(.95, h, M.plate, x, y, h / 2)) }

// 원판을 직선으로 자르고, 밸런스 자리를 둥글게 파낸 브리지 윤곽
function bridgePts(R, cuts, bite) {
  let p = circ(R, 160);
  for (const [nx, ny, d] of cuts) {
    const o = [], f = v => v.x * nx + v.y * ny - d;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
      if (fa <= 0) o.push(a);
      if (fa * fb < 0) o.push(a.clone().lerp(b, fa / (fa - fb)));
    }
    p = o;
  }
  const q = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(a.distanceTo(b) / .35)); for (let j = 0; j < n; j++) q.push(a.clone().lerp(b, j / n)) }
  if (bite) for (const v of q) { const dx = v.x - bite[0], dy = v.y - bite[1], d = Math.hypot(dx, dy); if (d < bite[2]) { v.x = bite[0] + dx / d * bite[2]; v.y = bite[1] + dy / d * bite[2] } }
  return q.filter((v, i) => v.distanceTo(q[(i + 1) % q.length]) > .02);
}
const BB = bridgePts(14.2, [[.5, -.866, -1.95]]);
const TB = bridgePts(14.2, [[-.5, .866, 1.65], [Math.cos(BD), Math.sin(BD), 6.9]], [7.36, -1.77, 5]);
const BZ = 2.3, BT = 3.2;
const SCR = {
  bbridge: { z: BT, p: [[-12.6, 5.2], [4.2, 11.4], [-12.6, -2.4]], k: 1 },
  tbridge: { z: BT, p: [[-9.2, -8.6], [3, -11.6], [-5.5, -11.8]], k: 1 },
  ratchet: { z: 3.75, p: [XY.ratchet], k: 2 },
  crownw: { z: 3.75, p: [XY.crownw], k: 2 },
  pcock: { z: 1.75, p: [[8.2, -7.6]], k: 0 },
  balance: { z: 4.2, p: [[7.36 + Math.cos(BD) * 5.65, -1.77 + Math.sin(BD) * 5.65]], k: 1 },
  click: { z: 3.58, p: [CLK], k: 0 },
  slever: { z: 2.02, p: [[-12.1, 3.1]], k: 0, s: 1 },
  kcover: { z: 2.4, p: [[-8.6, 4.6], [-9.2, -4.3]], k: 0, s: 1 },
  back: { z: 6.1, p: [[0, 0]], k: 3 }
};
function bridge(pts, id, jw) {
  const g = new T.Group(), s = new T.Shape(pts);
  for (const [x, y] of SCR[id].p) s.holes.push(new T.Path(circ(.52, 24, x, y)));
  for (const k of jw) s.holes.push(new T.Path(circ(.7, 28, ...XY[k]))); if (id === 'bbridge') s.holes.push(new T.Path(circ(.76, 32, ...XY.barrel)), new T.Path(circ(1.7, 48, ...XY.crownw)), new T.Path(circ(.24, 16, ...CLK)));
  g.add(ext(s, BT - BZ, .14, [M.bridge, M.polish], BZ, 3));
  for (const k of jw) jewel(g, ...XY[k], BT - .06);
  for (const [x, y] of SCR[id].p) { const c = new T.Mesh(new T.RingGeometry(.52, .82, 32), M.polish); c.position.set(x, y, BT + .025); g.add(c); g.add(cyl(.52, .05, M.hole, x, y, BZ + .1)) }
  return g;
}
function engrave(txt, x, y, w, rot = 0) {
  const c = cv(1024, 128, (g) => { g.font = '600 76px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(txt, 512, 68); g.fillStyle = '#6b4a12'; g.fillText(txt, 512, 62); g.fillStyle = '#a87a24'; g.fillText(txt, 512, 64.5) });
  const m = new T.Mesh(new T.PlaneGeometry(w, w / 8), std({ map: new T.CanvasTexture(c), transparent: true, metalness: .3, roughness: .4, depthWrite: false }));
  m.material.map.encoding = T.sRGBEncoding; m.material.map.anisotropy = 8; m.position.set(x, y, BT + .025); m.rotation.z = rot; return m;
}

function arbor(id, z0, z1, r = .32, pv = .13) {
  const g = new T.Group(); g.position.set(...XY[id], 0);
  g.add(cyl(r, z1 - z0, M.steel, 0, 0, (z0 + z1) / 2, 18), cyl(pv, .5, M.polish, 0, 0, z1 + .2, 16), cyl(pv, .5, M.polish, 0, 0, z0 - .2, 16));
  return g;
}

// ---------- 헤어스프링: 매 프레임 안쪽 끝만 밸런스와 함께 비튼다
function hairspring() {
  const N = 420, turns = 11, r0 = .64, r1 = 3.1, h = .16, p = new Float32Array(N * 6), nn = new Float32Array(N * 6), ix = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(ix);
  const m = new T.Mesh(g, M.spring); m.frustumCulled = false;
  m.twist = th => {
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), e = 1 - t, a = t * turns * TAU + th * e, r = r0 + (r1 - r0) * t + Math.sin(t * PI) * th * .035, x = Math.cos(a), y = Math.sin(a), j = i * 6;
      p[j] = p[j + 3] = x * r; p[j + 1] = p[j + 4] = y * r; p[j + 2] = -h / 2; p[j + 5] = h / 2; nn[j] = nn[j + 3] = x; nn[j + 1] = nn[j + 4] = y;
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  m.twist(0); return m;
}

// ---------- 문자판
const DIALC = { white: ['#f4f2ec', '#d8d6cf', '#23262b'], black: ['#2a2c30', '#0c0d0f', '#eef0f2'], navy: ['#2f569c', '#0b1b3f', '#eef3fb'], green: ['#2f7a55', '#0a2c1d', '#eef7ef'], salmon: ['#efb192', '#c9805e', '#33201a'] };
function dialTex(style, col, brand, cs, dt) {
  const [a, b, ink] = DIALC[col], S = 1536, C = S / 2, K = C / 14.2;
  return cv(S, S, g => {
    const c = g.createConicGradient ? g.createConicGradient(.6, C, C) : null;
    if (c) { { const q = new T.Color(a).lerp(new T.Color(b), col === 'white' ? .15 : .45).getStyle(); c.addColorStop(0, q); c.addColorStop(1, q) } g.fillStyle = b; g.fillRect(0, 0, S, S); g.globalAlpha = col === 'white' ? .45 : .8; g.fillStyle = c; g.fillRect(0, 0, S, S); g.globalAlpha = 1 } else { g.fillStyle = a; g.fillRect(0, 0, S, S) }
    for (let i = 0; i < 2600; i++) { const t = Math.random() * TAU, q = Math.random(); g.strokeStyle = q < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.03)'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(C + Math.cos(t) * 30, C + Math.sin(t) * 30); g.lineTo(C + Math.cos(t) * C, C + Math.sin(t) * C); g.stroke() }
    const v = g.createRadialGradient(C, C, C * .3, C, C, C); v.addColorStop(0, 'rgba(255,255,255,.08)'); v.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = v; g.fillRect(0, 0, S, S);
    g.translate(C, C); g.fillStyle = g.strokeStyle = ink;
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * PI / 30); g.fillRect(-1.6 - (i % 5 ? 0 : 1.6), -13.5 * K, i % 5 ? 3.2 : 6.4, (i % 5 ? .7 : 1) * K); g.restore() }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (style !== 'bar') {
      const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let i = 0; i < 12; i++) if ((cs || i !== 6) && !(dt && i === 3) && (style !== 'sector' || i % 3 === 0)) {
        const t = i * PI / 6; g.save(); g.translate(Math.sin(t) * 10.9 * K, -Math.cos(t) * 10.9 * K);
        if (style === 'roman' || style === 'guil') { g.rotate(i > 3 && i < 9 ? t + PI : t); g.font = `600 ${2.3 * K}px "Times New Roman",Georgia,serif`; g.scale(.8, 1); g.fillText(R[i], 0, 0) }
        else { g.font = `500 ${2.9 * K}px "Gill Sans","Trebuchet MS",sans-serif`; g.fillText(i || 12, 0, 0) }
        g.restore();
      }
    }
    if (style === 'guil') { // 기요셰: 가운데는 물결, 바깥은 매끈한 띠
      g.save(); g.beginPath(); g.arc(0, 0, 8.6 * K, 0, TAU); g.clip(); for (let i = 0; i < 90; i++) for (const w of [1, -1]) { g.beginPath(); for (let q = 0; q <= 60; q++) { const R = q / 60 * 8.7 * K, t = i / 90 * TAU + w * Math.pow(q / 60, .8) * 1.15; q ? g.lineTo(Math.cos(t) * R, Math.sin(t) * R) : g.moveTo(0, 0) } g.strokeStyle = w > 0 ? 'rgba(255,255,255,.24)' : 'rgba(0,0,0,.3)'; g.lineWidth = 2.6; g.stroke() } g.restore(); g.lineWidth = 3; g.strokeStyle = ink; g.globalAlpha = .7; for (const R of [8.7, 13.2]) { g.beginPath(); g.arc(0, 0, R * K, 0, TAU); g.stroke() } g.globalAlpha = 1;
    }
    if (style === 'sector') { g.strokeStyle = ink; g.lineWidth = 4; for (const R of [8.4, 12.6]) { g.beginPath(); g.arc(0, 0, R * K, 0, TAU); g.stroke() } for (let i = 0; i < 12; i++) if (i % 3) { g.save(); g.rotate(i * PI / 6); g.fillRect(-2.5, -12.6 * K, 5, 4.2 * K); g.restore() } g.lineWidth = 2; g.beginPath(); g.moveTo(-8.4 * K, 0); g.lineTo(8.4 * K, 0); g.moveTo(0, -8.4 * K); g.lineTo(0, 0); g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1 }
    if (!cs) {
    // 6시 소초침
    g.save(); g.translate(0, 7.5 * K);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, 3.7 * K); s.addColorStop(0, 'rgba(0,0,0,.05)'); s.addColorStop(.94, 'rgba(0,0,0,.16)'); s.addColorStop(1, 'rgba(255,255,255,.35)');
    g.fillStyle = b; g.globalAlpha = .55; g.beginPath(); g.arc(0, 0, 3.7 * K, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = s; g.beginPath(); g.arc(0, 0, 3.7 * K, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.06)'; for (let r = .4; r < 3.6; r += .13) { g.beginPath(); g.arc(0, 0, r * K, 0, TAU); g.stroke() }
    g.fillStyle = ink; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * PI / 30); g.fillRect(-1, -3.45 * K, 2, (i % 5 ? .3 : .6) * K); g.restore() }
    g.font = `500 ${.75 * K}px "Gill Sans",sans-serif`;[60, 15, 30, 45].forEach((n, i) => g.fillText(n, Math.sin(i * PI / 2) * 2.35 * K, -Math.cos(i * PI / 2) * 2.35 * K));
    g.restore();
    }
    g.fillStyle = ink; let f = 1.35; g.font = `600 ${f * K}px Hahmlet,Georgia,serif`; while (g.measureText(brand).width > 10 * K && f > .5) { f -= .05; g.font = `600 ${f * K}px Hahmlet,Georgia,serif` }
    if (style === 'guil' || style === 'sector') { const w = g.measureText(brand).width + .9 * K; g.save(); g.fillStyle = b; g.beginPath(); g.ellipse(0, -4.75 * K, Math.max(w / 2, 2.6 * K), 1.75 * K, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); g.restore(); g.fillStyle = ink }
    g.fillText(brand, 0, -5.1 * K); g.font = `400 ${.58 * K}px Hahmlet,Georgia,serif`; g.fillText(cs ? '쿼츠' : dt ? '자동 25석' : '수동 17석', 0, -3.8 * K);
  });
}
// 가운데 능선이 선 면치기 형태
function roof(pts, tris, m, z) { const g = new T.BufferGeometry(), a = []; for (const t of tris) for (const i of t) a.push(...pts[i]); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return mesh(g, m, 0, 0, z) }
function baton(w, l, m, z) { const a = w / 2, b = l / 2, c = Math.min(a * .9, b * .5), h = .5, d = .16, p = [[-a, -b, d], [a, -b, d], [a, b, d], [-a, b, d], [0, -b + c, h], [0, b - c, h], [-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]]; return roof(p, [[1, 2, 5], [1, 5, 4], [3, 0, 4], [3, 4, 5], [0, 1, 4], [2, 3, 5], [6, 7, 1], [6, 1, 0], [7, 8, 2], [7, 2, 1], [8, 9, 3], [8, 3, 2], [9, 6, 0], [9, 0, 3]], m, z) }
const HANDC = { steel: M.polish, gold: CASE_M.gold, blue: M.blue };
function hand(style, len, w, m, z, tail, hr, hole) {
  const g = new T.Group(), y0 = hr * .82, a0 = Math.min(w * .3, hr * .5), blade = p => { const s = new T.Shape(vs(p)); g.add(ext(s, .2, .06, m, 0, 3)) };
  if (style === 'dauphine') {
    const a = w * .62, y = Math.max(len * .16, y0 + .3), d = .07, h = .3, up = (p, t) => g.add(roof(p, t, m, 0));
    up([[-a0, y0, d], [a0, y0, d], [a, y, d], [0, len, d], [-a, y, d], [0, y, h], [0, y0, h * .8], [-a0, y0, 0], [a0, y0, 0], [a, y, 0], [0, len, 0], [-a, y, 0]], [[1, 2, 5], [1, 5, 6], [2, 3, 5], [3, 4, 5], [4, 0, 6], [4, 6, 5], [0, 1, 6], [7, 8, 1], [7, 1, 0], [8, 9, 2], [8, 2, 1], [9, 10, 3], [9, 3, 2], [10, 11, 4], [10, 4, 3], [11, 7, 0], [11, 0, 4], [8, 7, 11], [8, 11, 9], [9, 11, 10]]);
  } else if (style === 'leaf') { const p = [], q = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = y0 + (len - y0) * t, x = Math.max(a0 * .5 * (1 - t), w * .38 * Math.sin(PI * t ** .85)) + .02; p.push([x, y]); q.unshift([-x, y]) } blade([...p, ...q]) }
  else blade([[-a0, y0], [a0, y0], [w * .26, len], [-w * .26, len]]);
  if (tail > hr) blade([[-a0 * .8, -tail], [a0 * .8, -tail], [a0, -y0], [-a0, -y0]]);
  g.add(tubeZ(hr, hole, .32, m, 0)); if (hr < .9) g.add(cyl(hr * .72, .08, M.polish, 0, 0, .37, 28)); g.position.z = z; return g;
}

// ---------- 부품 목록
const STRAPC = { brown: '#6b3d22', black: '#1f1e20', tan: '#b77a45', navy: '#22304f', steel: null };
const BUILD = {
  plate() {
    const g = new T.Group(), box = p => p.map(q => new T.Vector2(...q)), s = new T.Shape([...circ(14.7, 200).filter(p => p.x > 0 || Math.abs(p.y) > .44)].flatMap((p, i, l) => { const n = l[(i + 1) % l.length]; return p.x < 0 && p.y > 0 && n.y < 0 ? [p, ...box([[-14.69, .43], [-14, .43], [-14, 1.45], [-7.2, 1.45], [-7.2, .42], [-6.85, .42], [-6.85, -.42], [-7.2, -.42], [-7.2, -1.45], [-14, -1.45], [-14, -.43], [-14.69, -.43]])] : [p] })), sm = [['center', .4], ['fourth', .27]];
    for (const [k, q] of sm) s.holes.push(new T.Path(circ(q, 24, ...XY[k]))); for (const [x, y] of [...SCR.slever.p, ...SCR.kcover.p]) s.holes.push(new T.Path(circ(.2, 14, x, y)));
    g.add(ext(s, 1.21, .15, [M.plate, M.polish], -1.6, 3));
    const u = new T.Shape(circ(14.7, 160)); u.holes.push(new T.Path(union(circ(5.05, 96, ...XY.balance), circ(2.55, 64, ...XY.escape))), new T.Path(union(circ(7.15, 96, ...XY.barrel), box([[-12.45, -1.45], [-6.85, -1.45], [-6.85, 1.45], [-12.45, 1.45]]))), new T.Path(circ(.27, 24, ...XY.fourth)), new T.Path(circ(.4, 24, ...XY.center)), new T.Path(circ(.3, 24, ...XY.third)));
    g.add(ext(u, .385, .07, [M.plate, M.polish], -.385, 3)); for (const [k, R, q] of [['balance', .85, .3], ['escape', .85, .3], ['pallet', .85, .3], ['barrel', 1.6, .45]]) { const b = tubeZ(R, q, .37, M.plate, -.39); b.position.x = XY[k][0]; b.position.y = XY[k][1]; g.add(b) }
    for (const id of ['bbridge', 'tbridge']) for (const [x, y] of SCR[id].p) pillar(g, x, y, BZ);
    pillar(g, 8.2, -7.6, 1.3);
    const f = new T.Shape(); f.absarc(0, 0, 14.4, BD - .2, BD + .2); f.absarc(0, 0, 12.2, BD + .22, BD - .22, true); g.add(ext(f, 3.5, .08, [M.plate, M.polish], 0));
    for (const k of ['third', 'escape', 'pallet', 'balance']) jewel(g, ...XY[k], .02, .55);
    return g;
  },
  barrel() {
    const g = new T.Group(); g.position.set(...XY.barrel, 0); const w = new T.Shape(circ(6.15, 96)); w.holes.push(new T.Path(circ(5.78, 96)));
    const f = cyc0(80, .17, 10, MECH.WH); f.holes.push(new T.Path(circ(.76, 32))); g.add(ext(f, .4, .04, [turned(6.8, { color: 0xf6d18c, roughness: .27 }, 30, .4), M.gilt], .22, 2), ext(w, 1.1, .06, M.gilt, .5)); return g;
  },
  mspring(o) { // 통 안에 말린 태엽. 끊어진 것은 중간이 벌어진다
    const g = new T.Group(); g.position.set(...XY.barrel, 0); const N = 1300, tn = 15, p = [], ix = [], th = .06;
    for (let i = 0; i <= N; i++) { const t = i / N; let a = t * tn * TAU, q = t > .085 ? 5.68 - (1 - t) * tn * .155 : 1.08 + 2.47 * (t / .085) ** 1.3; if (o.br && t > .52) { a += .5; q = Math.min(5.65, q + .12 * Math.sin((t - .52) * 30)) } const x = Math.cos(a), y = Math.sin(a); for (const [d, z] of [[-th, .72], [-th, 1.52], [th, 1.52], [th, .72]]) p.push(x * (q + d), y * (q + d), z) }
    for (let i = 0; i < N; i++) { if (o.br && Math.abs(i / N - .52) < .012) continue; for (let j = 0; j < 4; j++) { const A = i * 4 + j, B = i * 4 + (j + 1) % 4; ix.push(A, B, A + 4, B, B + 4, A + 4) } }
    let q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q = q.toNonIndexed(); soften(q, .6); const m = std({ color: 0xbcc3cc, metalness: 1, roughness: .22, side: T.DoubleSide }); g.add(mesh(q, m)); return g;
  },
  arbor() { const g = arbor('barrel', .1, 2.62, .72, .4); g.add(ext(new T.Shape(circ(1.02, 48)), .78, .08, M.steel, .74), mesh(new T.BoxGeometry(.34, .3, .4), M.steel, 1.05, 0, 1.2), mesh(new T.BoxGeometry(.95, .95, 1.1), M.polish, 0, 0, 3.15)); return g },
  lid() {
    const g = new T.Group(); g.position.set(...XY.barrel, 0); const q = new T.Shape(circ(5.95, 96)); q.holes.push(new T.Path(circ(.76, 32))); const nt = new T.Path(); nt.moveTo(5.1, -.4); nt.lineTo(5.7, -.4); nt.lineTo(5.7, .4); nt.lineTo(5.1, .4); q.holes.push(nt);
    g.add(ext(q, .2, .05, [turned(6, { color: 0xf6d18c, roughness: .24 }, 60, .5), M.gilt], 1.6)); for (let i = 0; i < 2; i++) { const t = new T.Mesh(new T.TorusGeometry(2 + i * 2.6, .035, 6, 96), M.gilt); t.position.z = 1.805; g.add(t) } return g;
  },
  third: o => { const g = arbor('third', .06, 2.2); g.add(wheelC(75, .1, 10, .2, .5, o.w && 3), pinC(10, .115, 80, .65, 1.57)); return g },
  escape: o => {
    const g = arbor('escape', .06, 2.2, .24), p = [...ME.wheel]; if (o.w) for (let i = 1; i < 8; i++) { const a = Math.atan2(p[i][1], p[i][0]); p[i] = [Math.cos(a) * ME.R * .72, Math.sin(a) * ME.R * .72] }
    const w = ext(spokes(new T.Shape(vs(p)), .5, 1.32, 4, .1), .2, .012, M.steel, .8, 1); w.rotation.z = LA - PI / 2 + ME.a0[0]; g.add(w, pinC(8, .085, 80, .6, 1.1)); return g;
  },
  fourth: o => { const g = arbor('fourth', -3.1, 2.2, .24); g.add(wheelC(80, .085, 8, .18, 1.22, o.w && 3), pinC(10, .1, 75, .7, .3)); return g },
  center: () => { const g = arbor('center', -3.3, 2.2, .36); g.add(wheelC(80, .115, 10, .18, 1.88), pinC(10, .17, 80, .85, .1)); return g },
  bbridge() { const g = bridge(BB, 'bbridge', []); g.add(engrave('ADJ. 3 POSITIONS', 8.3, 9.2, 5.4, -.73)); return g },
  click() { // 이 끝이 각혈차 이 사이에 걸린다. 거꾸로 도는 힘은 스스로 더 깊이 물리게 한다
    const g = new T.Group(), c = new T.Group(); c.add(ext(new T.Shape(vs(CLICKP)), .36, .05, M.steel, BT + .08, 2)); c.position.set(...CLK, 0); g.add(c); g.arm = c;
    const sp = new T.CatmullRomCurve3([[3.35, 9.05], [5.2, 8.3], [6.2, 6.6], [5.2, 5.4], [3.9, 5.9]].map(([x, y]) => new T.Vector3(x, y, BT + .2))); g.add(mesh(new T.TubeGeometry(sp, 60, .085, 10), M.steel), cyl(.32, .4, M.steel, 3.9, 5.75, BT + .22, 24)); return g;
  },
  tbridge() { const g = bridge(TB, 'tbridge', ['center', 'third', 'fourth', 'escape']); g.add(engrave('18 000 A/h', -8.4, -5.6, 5.6, .5)); return g },
  ratchet() { const g = new T.Group(); g.position.set(...XY.ratchet, 0); const s = cyc0(62, .169, 41, MECH.WH); s.holes.push(new T.Path([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(p => new T.Vector2(...p)))); g.add(ext(s, .45, .05, M.steel, 3.28)); const r = new T.Mesh(new T.RingGeometry(1.2, 4.7, 72), turned(5.2, { color: 0xe6e8ea, roughness: .24 }, 72, .5)); r.position.z = 3.735; g.add(r); return g },
  crownw() { // 위 이는 각혈차와, 아래로 내려간 끝면 이는 감기 피니언과 물린다
    const g = new T.Group(); g.position.set(...XY.crownw, 0); g.add(ext(cyc0(41, .169, 62, MECH.WH), .45, .05, M.steel, 3.28), cyl(1.6, 2.64, M.steel, 0, 0, 1.98, 48), ringTeeth(29, 1.24, 1.6, [[-.07, .67], [-.028, .42], [.028, .42], [.07, .67]], M.steel)); const r = new T.Mesh(new T.RingGeometry(1, 2.9, 60), turned(3.4, { color: 0xe6e8ea, roughness: .24 }, 72, .5)); r.position.z = 3.735; g.add(r); return g;
  },
  pallet() {
    const g = arbor('pallet', .06, 1.3, .15), b = new T.Group(); b.add(ext(new T.Shape(vs(ME.lever)), .24, .03, M.steel, .78), ext(new T.Shape(vs(ME.dartP)), .14, .02, M.brass, .5), cyl(.09, .3, M.brass, 0, 2.35, .72, 14));
    for (const k of [1, -1]) b.add(ext(new T.Shape(vs(ME.st[k].map(p => [p[0], p[1] - ME.d]))), .32, .008, M.ruby, .74, 1)); b.rotation.z = LA - PI / 2 + ME.bank; g.add(b); g.fork = b; return g;
  },
  pcock() {
    const g = new T.Group(), a = XY.pallet, b = SCR.pcock.p[0], t = Math.atan2(b[1] - a[1], b[0] - a[0]), d = Math.hypot(b[1] - a[1], b[0] - a[0]), s = new T.Shape();
    s.absarc(0, 0, .85, PI / 2, PI * 1.5); s.lineTo(d, -1.15); s.absarc(d, 0, 1.15, -PI / 2, PI / 2); s.lineTo(0, .85);
    s.holes.push(new T.Path(circ(.42, 24, d, 0)), new T.Path(circ(.45, 20)));
    const m = ext(s, .45, .08, [M.bridge, M.polish], 1.3); m.position.x = a[0]; m.position.y = a[1]; m.rotation.z = t; g.add(m); jewel(g, ...a, 1.72, .45); return g;
  },
  balance(o) {
    const g = new T.Group(), w = new T.Group(), R = 4.2, s = new T.Shape(circ(R, 90)), k = [];
    for (let i = 0; i < 3; i++) { const p = [], a0 = i / 3 * TAU + .13, a1 = (i + 1) / 3 * TAU - .13; for (let j = 0; j <= 20; j++) { const a = a0 + (a1 - a0) * j / 20; p.push(new T.Vector2(Math.cos(a) * 3.62, Math.sin(a) * 3.62)) } for (let j = 20; j >= 0; j--) { const a = a0 + .35 + (a1 - a0 - .7) * j / 20; p.push(new T.Vector2(Math.cos(a) * .85, Math.sin(a) * .85)) } s.holes.push(new T.Path(p)) }
    w.add(ext(s, .42, .06, M.gilt, 2.32));
    for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * TAU, c = mesh(new T.CylinderGeometry(.15, .15, .34, 12), M.gilt, Math.cos(a) * 4.32, Math.sin(a) * 4.32, 2.53); c.rotation.z = a - PI / 2; const sl = new T.Mesh(new T.BoxGeometry(.3, .03, .05), M.hole); sl.position.y = .16; c.add(sl); w.add(c) }
    w.add(cyl(.2, 3.3, M.steel, 0, 0, 1.9, 14), cyl(.1, .5, M.polish, 0, 0, .02, 14), cyl(.1, .6, M.polish, 0, 0, 3.8, 14), roller(), cyl(.6, .3, M.brass, 0, 0, 2.95, 24));
    w.position.set(...XY.balance, 0); if (o.br) w.rotation.x = .11;
    const h = hairspring(); h.position.set(...XY.balance, 3.08);
    const c = new T.Shape(); c.absarc(0, 0, 1.35, PI * .62, PI * 1.38); c.lineTo(3.4, -1.7); c.quadraticCurveTo(4.3, -2.7, 6.45, -2.95); c.absarc(-7.57, 0, 14.3, -.2, .2); c.quadraticCurveTo(4.3, 2.7, 3.4, 1.7);
    c.holes.push(new T.Path(circ(.52, 24, 5.65, 0)), new T.Path(circ(.6, 24)));
    const ck = ext(c, .7, .12, [M.bridge, M.polish], 3.5, 3); ck.position.x = XY.balance[0]; ck.position.y = XY.balance[1]; ck.rotation.z = BD;
    g.add(w, h, ck); { const r1 = new T.Mesh(new T.TorusGeometry(.62, .1, 12, 40), M.gilt); r1.position.set(...XY.balance, 4.2); g.add(r1, new T.Group()) } g.add(cyl(.3, .75, M.steel, XY.balance[0] + 3.12, XY.balance[1], 3.2, 20)); for (const q of [-.09, .09]) g.add(cyl(.05, .5, M.brass, XY.balance[0] + 2.75, XY.balance[1] - .62 + q, 3.25, 10));
    const rg = new T.Group(), rs = new T.Shape(); rs.moveTo(.9, -.16); rs.lineTo(3.6, -.06); rs.lineTo(3.6, .06); rs.lineTo(.9, .16); rg.add(ext(rs, .16, .03, M.blue, 4.24)); const rr = new T.Mesh(new T.TorusGeometry(.92, .11, 8, 32), M.blue); rr.position.z = 4.32; rg.add(rr); rg.position.set(...XY.balance, 0); rg.rotation.z = BD; g.add(rg);
    for (let i = -4; i <= 4; i++) { const t = mesh(new T.BoxGeometry(.4, .045, .02), M.dark, 3.35 * Math.cos(i * .09), 3.35 * Math.sin(i * .09), 4.21); const q = new T.Group(); t.rotation.z = i * .09; t.castShadow = false; q.add(t); q.position.set(...XY.balance, 0); q.rotation.z = BD; g.add(q) }
    g.wheel = w; g.hair = h; g.reg = rg; return g;
  },
  shock() {
    const g = new T.Group(); g.position.set(...XY.balance, 0); const c = cyl(.46, .12, M.ruby, 0, 0, 4.24, 36); c.castShadow = false; g.add(c, tubeZ(.54, .12, .22, M.ruby, 3.9));
    const s = new T.Shape(); s.absarc(0, 0, .6, .35, PI - .35); s.quadraticCurveTo(-.36, -.05, -.34, -.46); s.lineTo(-.2, -.46); s.quadraticCurveTo(-.2, -.02, -.44, .22); s.absarc(0, 0, .48, PI - .42, .42, true); s.quadraticCurveTo(.2, -.02, .2, -.46); s.lineTo(.34, -.46); s.quadraticCurveTo(.36, -.05, .56, .2); g.add(ext(s, .1, .025, M.gilt, 4.3)); return g;
  },
  wpinion() { const g = new T.Group(), q = new T.Group(); q.add(pinC(26, .1, 29, 1.5, 0, .42), ringTeeth(12, .43, .85, [[-.2, 1.48], [.2, 1.48], [-.2, 1.78]], M.steel)); q.rotation.y = PI / 2; q.position.set(-12.2, 0, -.8); g.add(q); g.rot = q; return g },
  clutch() { const sq = s => { s.holes.push(new T.Path([[-.31, -.31], [.31, -.31], [.31, .31], [-.31, .31]].map(p => new T.Vector2(...p)))); return s }, g = new T.Group(), q = new T.Group(); q.add(ringTeeth(12, .45, .85, [[-.215, -.3], [-.215, 0], [-.6, 0]], M.steel), ext(sq(new T.Shape(circ(.85, 40))), .3, .02, M.steel, 0), ext(sq(new T.Shape(circ(.6, 36))), .5, 0, M.steel, .28), ext(sq(new T.Shape(circ(1.1, 48))), .22, .05, M.steel, .34), ext(sq(new T.Shape(circ(1.1, 48))), .22, .05, M.steel, .96), ext(sq(new T.Shape(circ(.6, 36))), .8, 0, M.steel, .7), ext(sq(cyc0(14, .15, 22, MECH.PN)), .75, .06, M.steel, 1.5)); q.rotation.y = PI / 2; q.position.set(-10.35, 0, -.8); g.add(q); g.rot = q; return g },
  setw() { const g = new T.Group(); g.position.set(...XY.setw, 0); const s = cyc0(22, .15, 36, { th: 1.35, add: 1.1, ded: 1.6 }); s.holes.push(new T.Path(circ(.3, 20))); g.add(ext(s, .28, .03, M.steel, -2.0), cyl(.29, .78, M.polish, 0, 0, -2.0, 20)); return g },
  slever() {
    const g = new T.Group(), s = new T.Shape(); s.moveTo(-13, 3.4); s.quadraticCurveTo(-12.9, 4.1, -12, 4.05); s.quadraticCurveTo(-11, 3.9, -10.9, 2.9); s.quadraticCurveTo(-10.8, 1.9, -9.8, 1.7); s.lineTo(-9.7, 1.25); s.quadraticCurveTo(-11.2, 1.1, -11.6, 1.7); s.quadraticCurveTo(-12, 2, -12.5, -.1); s.lineTo(-13.2, -.1); s.quadraticCurveTo(-13.2, 2.4, -13, 3.4); s.holes.push(new T.Path(circ(.34, 20, -12.1, 3.1)));
    g.add(ext(s, .36, .07, M.steel, -2.02), cyl(.24, .66, M.polish, -12.85, .22, -1.37, 16)); return g;
  },
  yoke() {
    const g = new T.Group(), s = new T.Shape(); s.absarc(-6.9, -3.3, .72, -1.9, 1.1); s.quadraticCurveTo(-7.6, -1.6, -8.7, -1.25); s.lineTo(-9.45, -.6); s.lineTo(-9.45, .25); s.lineTo(-9.72, .25); s.lineTo(-9.75, -1.6); s.quadraticCurveTo(-8.6, -2.6, -7.15, -4); s.holes.push(new T.Path(circ(.28, 20, -6.9, -3.3)));
    g.add(ext(s, .34, .07, M.steel, -1.98), cyl(.27, .6, M.polish, -6.9, -3.3, -1.95, 20)); const c = new T.CatmullRomCurve3([[-9.6, -1.9], [-10.9, -3], [-10.3, -4.6], [-8, -5.2], [-5.4, -4.9]].map(([x, y]) => new T.Vector3(x, y, -1.8))); g.add(mesh(new T.TubeGeometry(c, 60, .09, 10), M.steel)); return g;
  },
  kcover() {
    const g = new T.Group(), s = new T.Shape(); s.moveTo(-9.5, 5.3); s.quadraticCurveTo(-7.7, 5.6, -7.4, 4.3); s.lineTo(-7.1, 2.6); s.quadraticCurveTo(-4.9, 2.6, -4.85, .9); s.quadraticCurveTo(-4.8, -1.1, -6.4, -1); s.lineTo(-7, -2.2); s.quadraticCurveTo(-6, -2.4, -5.9, -3.4); s.quadraticCurveTo(-6, -4.4, -7.2, -4.3); s.quadraticCurveTo(-8.4, -5.5, -9.8, -5.1); s.quadraticCurveTo(-10.6, -4.4, -10, -3.5); s.quadraticCurveTo(-8.4, -2.6, -8.5, -1.4); s.lineTo(-8.7, 1.4); s.quadraticCurveTo(-9, 2.6, -9.9, 3.6); s.quadraticCurveTo(-10.5, 4.8, -9.5, 5.3);
    s.holes.push(new T.Path(circ(.36, 20, -8.6, 4.6)), new T.Path(circ(.36, 20, -9.2, -4.3)), new T.Path(circ(.3, 20, ...XY.setw)), new T.Path(circ(.3, 20, -6.9, -3.3)));
    const m = new T.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 1, roughness: .25 }); aniso(m, 2, .8); g.add(ext(s, .3, .08, [m, M.polish], -2.4, 3)); return g;
  },
  cannon() { const g = new T.Group(); g.add(tubeZ(.62, .365, 2.62, M.steel, -4.42), pinC(12, .15, 36, .55, -2.28, .365)); return g },
  minutew() { const g = new T.Group(); g.position.set(...XY.minutew, 0); g.add(wheelC(36, .15, 12, .2, -2.03), pinC(10, .144, 40, .5, -2.6), cyl(.25, 1.0, M.steel, 0, 0, -2.12)); return g },
  hourw() { const g = new T.Group(), s = cyc0(40, .144, 10, MECH.WH); s.holes.push(new T.Path(circ(.66, 32))); g.add(ext(s, .2, .03, M.gilt, -2.62), tubeZ(.8, .66, 1.47, M.gilt, -4.0)); return g },
  dial(o) {
    const [st, co] = o.sku.split(':').slice(1), g = new T.Group(), f = new T.Group(); f.rotation.y = PI;
    const fm = std({ map: new T.CanvasTexture(dialTex(st, co, o.brand || '', o.cs, o.dt)), metalness: co === 'white' ? .25 : .9, roughness: .34, envMapIntensity: co === 'white' ? .7 : 1.15 }); aniso(fm, 1, .8); const fs = fm.clone(); aniso(fs, 0, .8, 0, -7.5); fm.map.encoding = T.sRGBEncoding; fm.map.anisotropy = 8;
    const s = new T.Shape(circ(14.2, 128)); s.holes.push(new T.Path(circ(.9, 32)), ...(o.cs ? [] : [new T.Path(circ(3.72, 96, 0, -7.5))]), ...(o.dt ? [new T.Path([[10, -1.15], [13.1, -1.15], [13.1, 1.15], [10, 1.15]].map(p => new T.Vector2(...p)))] : []));
    const b = ext(s, .4, 0, M.brass, 2.75), c = new T.ShapeGeometry(s), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 28.4 + .5, uv.getY(i) / 28.4 + .5);
    const sb = new T.ShapeGeometry(Object.assign(new T.Shape(circ(3.74, 96, 0, -7.5)), { holes: [new T.Path(circ(.35, 16, 0, -7.5))] })), su = sb.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) / 28.4 + .5, su.getY(i) / 28.4 + .5);
    const rm = new T.Mesh(new T.TorusGeometry(3.72, .05, 10, 96), M.polish); rm.position.set(0, -7.5, 3.15); f.add(b, mesh(c, fm, 0, 0, 3.16)); if (!o.cs) f.add(mesh(sb, fs, 0, 0, 2.9), rm); if (o.dt) for (const [w, h, x, y] of [[3.6, .24, 11.55, 1.27], [3.6, .24, 11.55, -1.27], [.24, 2.7, 9.87, 0], [.24, 2.7, 13.23, 0]]) f.add(mesh(new T.BoxGeometry(w, h, .22), M.polish, x, y, 3.22)); b.receiveShadow = false;
    if (st === 'bar') for (let i = 0; i < 12; i++) if ((o.cs || i !== 6) && !(o.dt && i === 3)) { const t = i * PI / 6, w = i % 3 ? .55 : i ? .8 : 1.5, q = new T.Shape(); q.moveTo(-w / 2, -1.45); q.lineTo(w / 2, -1.45); q.lineTo(w / 2, 1.45); q.lineTo(-w / 2, 1.45); const im = co === 'salmon' ? CASE_M.bronze : M.polish, m = new T.Group(); void q; if (i) m.add(baton(w, 2.9, im, 3.16)); else for (const s of [-.46, .46]) { const b = baton(.74, 2.9, im, 3.16); b.position.x = s; m.add(b) } m.position.x = Math.sin(t) * 10.9; m.position.y = Math.cos(t) * 10.9; m.rotation.z = -t; f.add(m) }
    g.add(f); return g;
  },
  hhand: o => { const [st, co] = o.sku.split(':').slice(1), g = new T.Group(), f = new T.Group(); f.rotation.y = PI; f.add(hand(st, 7.6, 1.9, HANDC[co], 3.7, 1.8, 1.05, .82)); g.add(f); g.rot = f.children[0]; return g },
  mhand: o => { const [st, co] = o.sku.split(':').slice(1), g = new T.Group(), f = new T.Group(); f.rotation.y = PI; f.add(hand(st, 11.9, 1.5, HANDC[co], 4.12, 1.9, .82, .64)); g.add(f); g.rot = f.children[0]; return g },
  shand: o => { const co = o.sku.split(':')[2], g = new T.Group(), f = new T.Group(); f.rotation.y = PI; const h = o.cs ? hand('baton', 11.2, .3, HANDC[co], 4.6, 3.4, .5, .2) : hand('baton', 3.1, .34, HANDC[co], 3.28, 1, .36, .13); if (!o.cs) h.position.y = -7.5; f.add(h); g.add(f); g.rot = h; return g },
  case(o) {
    const k = o.sku.split(':')[1], a = CASE_M[k], b = CASE_B[k], g = new T.Group(), f = new T.Group();
    const zz = z => z > 2.5 ? z + (o.fd || 0) : z < -4 ? z - (o.bd || 0) : z, lathe = (p, m) => { const q = []; p = p.map(([r, z]) => [r, zz(z)]); p.forEach(([r, z]) => q.push(new T.Vector2(r, z))); const e = new T.LatheGeometry(q, 128); e.rotateX(PI / 2); const x = mesh(e, m); x.material = m; return x };
    const two = m => { const c = m.clone(); c.side = T.DoubleSide; return c };
    f.add(lathe([[14.95, -4.7], [18.9, -4.7], [18.95, -4.65], [19.3, -3.2], [19.3, 1.9], [19.25, 1.95], [18.7, 2.6]], two(b)), lathe([[18.7, 2.6], [18.5, 3.6], [17.9, 4.5], [17, 5.05], [16.1, 5.15], [15.9, 5.05], [15.85, 4.6]], two(a)), lathe([[15.9, 4.9], [14.2, 3.35], [14.2, 3.2], [14.95, 3.2], [14.95, -4.7]], two(a)));
    const gl = lathe([[0, 5.75], [6, 5.65], [11, 5.38], [15, 4.95], [15.85, 4.75]], M.glass); gl.castShadow = gl.receiveShadow = false; gl.renderOrder = 5; f.add(gl);
    const s = new T.Shape(); [[13, 2.4], [19, 2.1], [22.6, .2], [24.4, -2.8], [24.2, -4.6], [22.8, -4.9], [21, -3.6], [18, -4], [13, -4]].forEach(([y, z], i) => i ? s.lineTo(y, z) : s.moveTo(y, z));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const l = ext(s, 2.6, .28, [b, a], 0, 3), q = new T.Group(), n = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)); l.position.set(0, 0, .28); l.updateMatrix(); q.add(l); q.applyMatrix4(n); q.position.x = sx * 11.6 - 1.3; const w = new T.Group(); w.add(q); w.scale.y = sy; f.add(w) }
    for (const y of [-1, 1]) { const p = mesh(new T.CylinderGeometry(.5, .5, 20.6, 16), a, 0, y * 22, -2.6); p.rotation.z = PI / 2; f.add(p) }
    f.rotation.y = PI; g.add(f); return g;
  },
  stem(o) {
    const m = CASE_M[o.sku.split(':')[1]], g = new T.Group(), c = new T.Group(); g.add(c); c.position.set(-19.4, 0, -.8); c.rotation.y = -PI / 2;
    c.add(ext(gearShape(40, .145), 3, .25, m, .5, 3), cyl(1.6, .5, m, 0, 0, .35), cyl(.4, 6.4, M.steel, 0, 0, -3.05, 24), cyl(.2, .6, M.steel, 0, 0, -6.55, 16), cyl(.4, 2, M.steel, 0, 0, -7.85, 24), mesh(new T.BoxGeometry(.58, .58, 3), M.steel, 0, 0, -10.35), cyl(.3, .75, M.steel, 0, 0, -12.2, 16)); g.rot = c; return g;
  },
  back(o) {
    const k = o.sku.split(':')[1], a = CASE_M[k], g = new T.Group(), s = new T.Shape(circ(17.6, 128)); s.holes.push(new T.Path(circ(13.2, 96)));
    for (let i = 0; i < 6; i++) { const t = i * PI / 3, p = []; for (const [r, d] of [[16.9, -.05], [16.9, .05], [15.9, .05], [15.9, -.05]]) p.push(new T.Vector2(Math.cos(t + d) * r, Math.sin(t + d) * r)); s.holes.push(new T.Path(p)) }
    const bm = turned(17.6, { color: { steel: 0xd6dade, black: 0x4a4d53, bronze: 0xd9a06a, gold: 0xffd88a }[k], roughness: .27 }, 46, .6);
    g.add(ext(s, 1.3, .3, [bm, a], 4.7, 3));
    const tc = cv(2048, 2048, (x, w) => { x.translate(w / 2, w / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; const u = w / 35.2, arc = (t, r, a0, f) => { x.font = f; t = [...window.trs(t)]; const L = t.map(c => x.measureText(c).width + .16 * u), S = L.reduce((p, q) => p + q, 0) / (r * u); let p = a0 - S / 2; t.forEach((c, i) => { const h = L[i] / (r * u) / 2; p += h; x.save(); x.rotate(p); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText(c, 0, -r * u + 2.5); x.fillStyle = 'rgba(18,16,12,.88)'; x.fillText(c, 0, -r * u); x.restore(); p += h }) }; const f = `600 ${1.15 * u}px Hahmlet,Georgia,serif`; const nm = { steel: 'STAINLESS STEEL', black: 'BLACK COATED STEEL', bronze: 'BRONZE', gold: 'GOLD PLATED' }[k]; arc(o.brand + ' 시계방', 14.5, PI / 6, f); arc({ auto: '25 JEWELS', qz: 'QUARTZ' }[o.cal] || '17 JEWELS', 14.5, PI / 2, f); arc(nm, 14.5, PI * 5 / 6, `600 ${(nm.length > 12 ? .86 : 1.1) * u}px Hahmlet,Georgia,serif`); arc(o.cal === 'qz' ? '32 768 Hz' : '18 000 A/h', 14.5, PI * 7 / 6, f); arc('5 ATM', 14.5, PI * 1.5, f); arc({ auto: 'AUTOMATIC', qz: 'SR920SW' }[o.cal] || 'HAND WOUND', 14.5, PI * 11 / 6, f) });
    const tm = new T.CanvasTexture(tc); tm.anisotropy = 8; tm.encoding = T.sRGBEncoding; const tr = new T.RingGeometry(13.4, 15.6, 96), tu = tr.attributes.uv, tp = tr.attributes.position; for (let i = 0; i < tu.count; i++) tu.setXY(i, tp.getX(i) / 35.2 + .5, tp.getY(i) / 35.2 + .5);
    const tx = new T.Mesh(tr, new T.MeshLambertMaterial({ map: tm, transparent: true, depthWrite: false })); tx.position.z = 6.012; g.add(tx); const u = cyl(17.2, .2, CASE_B[k], 0, 0, 4.75, 96); u.geometry = new T.RingGeometry(13.2, 17.2, 96); g.add(u);
    const gl = cyl(13.3, .5, M.glass, 0, 0, 5.7, 96); gl.castShadow = gl.receiveShadow = false; gl.renderOrder = 5; g.add(gl); return g;
  },
  strap(o) {
    const k = o.sku.split(':')[1], g = new T.Group(), st = !STRAPC[k];
    const c = cv(512, 1024, (x, w, h) => {
      if (st) { for (let y = 0; y < h; y += 32) for (let i = 0; i < 3; i++) { const e = x.createLinearGradient(0, y, 0, y + 32); e.addColorStop(0, '#999'); e.addColorStop(.15, '#fff'); e.addColorStop(.8, '#e2e4e6'); e.addColorStop(1, '#555'); x.fillStyle = e; x.fillRect([0, 158, 356][i], y + (i === 1 ? 16 : 0), [154, 194, 156][i], 30); if (i === 1) x.fillRect(158, 0, 194, 14) } return }
      x.fillStyle = STRAPC[k]; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const a = Math.random() * w, b = Math.random() * h, q = 3 + Math.random() * 4; x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(a, b, q, q * .7, Math.random() * 3, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,235,210,.035)'; x.fill() } for (let i = 0; i < 26; i++) { const a = Math.random() * w, b = Math.random() * h, q = 60 + Math.random() * 120, e = x.createRadialGradient(a, b, 0, a, b, q); e.addColorStop(0, Math.random() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,220,180,.07)'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(a - q, b - q, q * 2, q * 2) }
      const e = x.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,.5)'); e.addColorStop(.09, 'rgba(0,0,0,0)'); e.addColorStop(.91, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = e; x.fillRect(0, 0, w, h);
      if (!k.startsWith('r')) { x.strokeStyle = k === 'black' || k === 'navy' ? '#b9b4aa' : '#ead7b6'; x.lineWidth = 6; x.setLineDash([18, 12]); for (const q of [34, w - 34]) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, h); x.stroke() } } else for (let i = 40; i < h; i += 46) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(70, i, w - 140, 7); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(70, i + 7, w - 140, 3) }
    });
    const m = std({ map: new T.CanvasTexture(c), metalness: st ? 1 : 0, roughness: st ? .25 : .68, bumpMap: new T.CanvasTexture(c), bumpScale: .05 }); m.map.encoding = T.sRGBEncoding;
    const L = 52;
    if (st) {
      const lk = (w, h) => { const q = new T.Shape(), a = w / 2, b = h / 2; q.moveTo(-a, -b); q.lineTo(a, -b); q.lineTo(a, b); q.lineTo(-a, b); return ext(q, 2.6, .55, [bs, M.polish], -1.3, 4) }, bs = CASE_B.steel, a = lk(5.2, 4.1), b = lk(8.4, 4.1);
      for (const sy of [-1, 1]) for (let i = 0; i < 12; i++) { const y = 2.2 + i * 4.3, t = y / L, z = 2.6 + t * t * 5, w = 1 - t * .16, rx = sy * Math.atan(10 * t / L), row = new T.Group(); for (const x of [-7, 0, 7]) { const m = (x ? a : b).clone(); m.position.set(x, x ? 0 : sy * 1.1, -1.3 + .55); row.add(m) } const pn = cyl(.45, 19, M.steel, 0, sy * 2.1, 0, 14); pn.rotation.y = PI / 2; row.add(pn); row.scale.x = w; row.position.set(0, sy * (y + 20.6), z); row.rotation.x = rx; g.add(row) }
      return g;
    }
    for (const sy of [-1, 1]) {
      const b = new T.BoxGeometry(20, L, 2.4, 12, 40, 1), p = b.attributes.position;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) + L / 2, x = p.getX(i), z = p.getZ(i); const t = y / L; x *= 1 - t * .2; if (sy > 0 && !st) x *= Math.sqrt(Math.max(.02, 1 - Math.max(0, (t - .9) / .1) ** 2)); z = z * (1 - t * .25) + (1 - Math.pow(Math.abs(x) / 10.2, 6)) * (z < 0 ? -.35 : 0); p.setXYZ(i, x, sy * (y + 20.6), z + 2.6 + t * t * 5) }
      if (sy < 0) { const q = b.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t } }
      b.computeVertexNormals(); g.add(mesh(b, m));
    }
    const bu = new T.Shape(); bu.moveTo(-9.6, 0); bu.lineTo(9.6, 0); bu.lineTo(9.6, 8); bu.lineTo(-9.6, 8); const bh = new T.Path(); bh.moveTo(-8, 1.6); bh.lineTo(-8, 6.4); bh.lineTo(8, 6.4); bh.lineTo(8, 1.6); bu.holes.push(bh); const bk = ext(bu, 1.4, .3, M.polish, 6.6, 3); bk.position.y = -79; if (!st) { g.add(bk); const pin = cyl(.6, 9, M.polish, 0, -75, 7.4, 16); pin.rotation.x = PI / 2; g.add(pin); for (let i = 0; i < 6; i++) { const t = .5 + i * .075, h = cyl(.75, .1, M.hole, 0, t * L + 20.6, 2.6 + t * t * 5 - 1.2 * (1 - t * .25) - .37, 20); h.castShadow = false; g.add(h) } const kp = mesh(new T.BoxGeometry(18, 4.5, 4.4), std({ color: STRAPC[k], roughness: .7 }), 0, -62, 5.9); g.add(kp) }
    return g;
  }
};

function screwMesh(k) {
  const g = new T.Group(), r = [.5, .72, .95, 0][k]; if (!r) return g;
  const w = r * .15, a = Math.asin(w / r), m = k === 2 ? M.polish : M.blue, fc = turned(r, { color: k === 2 ? 0xe9ebed : 0x2a4fc4, roughness: .16 }, 40, .3);
  for (const q of [0, PI]) { const s = new T.Shape(); s.absarc(0, 0, r, q + a, q + PI - a); g.add(ext(s, .2, .055, [fc, m], .16, 3)) }
  g.add(cyl(r * .985, .17, m, 0, 0, .085, 40), cyl(r * .5, 1.5, M.steel, 0, 0, -.75, 20)); for (let i = 0; i < 6; i++) { const t = new T.Mesh(new T.TorusGeometry(r * .5, .05, 6, 20), M.steel); t.position.z = -.55 - i * .16; g.add(t) } return g;
}

// 더러운 부품용 재질
const DM = new Map();
function dirty(o) { o.traverse(x => { if (!x.isMesh) return; const f = m => { if (m === M.glass || m === M.hole || m.isMeshBasicMaterial) return m; if (!DM.has(m)) { const d = m.clone(); d.color.multiplyScalar(.5).lerp(new T.Color(0x4a3a20), .35); d.roughness = Math.min(1, m.roughness + .38); DM.set(m, d) } return DM.get(m) }; x.material = Array.isArray(x.material) ? x.material.map(f) : f(x.material) }) }

// 맞물린 톱니의 위상 맞추기
const meshPhase = (rA, zA, A, zB, B) => { const f = Math.atan2(B[1] - A[1], B[0] - A[0]), u = (f - rA) * zA / TAU; return f + PI - (.5 - u) * TAU / zB };

// ---------- 공구
function tools() {
  const o = {};
  { // 끝으로 갈수록 얇아지고 뒤에서 만나는 두 날
    const g = new T.Group(), L = 110, N = 70; g.arms = [];
    for (const sd of [-1, 1]) {
      const p = [], ix = [], prof = t => { const w = .13 + 3.6 * Math.pow(Math.min(1, t / .42), 1.25) * (1 - .22 * Math.max(0, t - .5)), th = .1 + .75 * Math.min(1, t / .16), gap = 2.9 * Math.sin(Math.min(1, t / 1.0) * PI) ** .8 * (t < .5 ? Math.pow(t / .5, .35) : 1); return [w, th, gap] };
      for (let i = 0; i <= N; i++) { const t = (i / N) ** 1.35, [w, th, gp] = prof(t), z = t * L, x = sd * (gp + .02); for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, cs = Math.cos(a), sn = Math.sin(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), .45); p.push(x + sd * th * .5 + e(cs) * th * .5, e(sn) * w * .5, z) } }
      for (let i = 0; i < N; i++) for (let j = 0; j < 12; j++) { const a = i * 12 + j, b = i * 12 + (j + 1) % 12; ix.push(a, b, a + 12, b, b + 12, a + 12) }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); const st = M.steel.clone(); st.roughness = .3; st.side = T.DoubleSide; const m = mesh(q, st), h = new T.Group(); m.position.z = -L; h.add(m); h.position.z = L; h.sd = sd; g.add(h); g.arms.push(h);
    }
    g.rotation.set(.78, .5, 0); o.tw = g; }
  { const g = new T.Group(), c = [0xc63a3a, 0x1c1d20, 0x2f8f5b]; for (let i = 0; i < 3; i++) { const h = new T.Group(); h.add(cyl(.42 + i * .16, 14, M.steel, 0, 0, 8, 16), mesh(new T.BoxGeometry([.9, 1.3, 1.7][i], .22, 2), M.steel, 0, 0, 1), ext(gearShape(26, .15), 26, .3, M.steel, 17), cyl(1.5, 8, M.polish, 0, 0, 45, 28), cyl(2.5, 5, std({ color: c[i], roughness: .4 }), 0, 0, 51, 28), cyl(2.1, 2, M.polish, 0, 0, 55, 28)); h.visible = false; g.add(h) } const q = new T.Group(); q.add(cyl(1, 12, M.steel, 0, 0, 8), mesh(new T.BoxGeometry(33, 5, 3), M.steel, 0, 0, 3), cyl(4, 26, std({ color: 0x2a2c30, roughness: .5 }), 0, 0, 27)); q.visible = false; g.add(q); g.rotation.set(.12, .1, 0); o.dr = g }
  { const g = new T.Group(); const dp = new T.Mesh(new T.SphereGeometry(.2, 16, 12), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, clearcoat: 1, transparent: true, opacity: .85 })); dp.position.z = .12; g.drop = dp; g.add(dp, cyl(.07, 9, M.steel, 0, 0, 4.5, 8), cyl(.6, 8, M.steel, 0, 0, 12, 12), cyl(1.6, 36, std({ color: 0xb8342b, roughness: .35 }), 0, 0, 34, 20)); g.rotation.set(.45, .5, 0); o.oi = g }
  { const g = new T.Group(); const c = std({ color: 0xc03a2c, roughness: .6 }); const b = mesh(new T.SphereGeometry(9, 32, 20), c, 0, 0, 30); b.scale.z = 1.35; g.add(b, cyl(.8, 14, M.dark, 0, 0, 13, 16, 2.4)); g.rotation.set(.6, .7, 0); o.bl = g }
  { const g = new T.Group(), r = new T.Mesh(new T.TorusGeometry(7, .9, 14, 48), M.dark); const l = cyl(6.6, .5, M.glass, 0, 0, 0, 48); g.add(r, l); const h = mesh(new T.CylinderGeometry(1, 1.4, 26, 16), M.dark, 14.5, -14.5, 0); h.rotation.z = PI / 4; g.add(h); g.position.z = 14; const w = new T.Group(); w.add(g); o.lo = w }
  for (const k in o) { const w = new T.Group(); w.add(o[k]); w.visible = false; w.traverse(x => { x.castShadow = false }); o[k] = w }
  return o;
}
