// 도구와 재질. 단위 m, 세로축 y
const T = THREE, PI = Math.PI, TAU = PI * 2;
T.BufferGeometry.prototype.applyQuaternion ||= function (q) { return this.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)) };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), az = (a, r, y = 0) => V(Math.cos(a) * r, y, -Math.sin(a) * r);
const U = { t: { value: 0 }, flow: { value: 0 }, rev: { value: -99 }, rp: { value: new T.Vector4(0, 0, 0, 0) }, dk: { value: .5 } }, GLOW = new T.Color(1, .16, .045);
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// film 무지갯빛 막, rib 주름진 호스(uv.x 1마다 한 번), braid 엮은 줄, big 몸체용(어둠에서 드러나는 정도를 따로 가진다)
function skin(o, { film = 0, k = 5, d = .22, th = 1.25, rib = 0, braid = 0, big = 0 } = {}) {
  const m = new (o.clearcoat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(o); m.color.convertSRGBToLinear(); m.extensions = { derivatives: true };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { rev: U.rev, rp: U.rp, dk: U.dk });
    s.vertexShader = 'varying vec3 vOP,vWP; varying vec2 vRU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position; vRU=uv;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq; vOP=wq.xyz;
      #endif
      vWP=(modelMatrix*wq).xyz; }`);
    s.fragmentShader = 'varying vec3 vOP,vWP; varying vec2 vRU; uniform float rev,dk; uniform vec4 rp;\n' + NOISE + `
      vec3 pN(vec3 sp,vec3 n,vec2 d){ vec3 sx=dFdx(sp),sy=dFdy(sp),R1=cross(sy,n),R2=cross(n,sx); float f=dot(sx,R1); f*=(float(gl_FrontFacing)*2.-1.); vec3 g=sign(f)*(d.x*R1+d.y*R2); return normalize(abs(f)*n-g); }\n` + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `float nz=n3(vOP*${k.toFixed(2)})*.6+n3(vOP*${(k * 5.3).toFixed(2)})*.4; float roughnessFactor=clamp(roughness*(.72+.56*nz),.04,1.); diffuseColor.rgb*=${(1 - d).toFixed(2)}+${(d * 1.6).toFixed(2)}*nz;
      ${rib || braid ? `float ph=vRU.x*6.2832, fw=1.-smoothstep(.9,2.6,fwidth(ph)); float hh=${rib ? 'sin(ph)' : 'sin(ph+vRU.y*37.699)*sin(ph-vRU.y*37.699)'}; diffuseColor.rgb*=1.-.6*fw*smoothstep(.1,-1.,hh); roughnessFactor=clamp(roughnessFactor+.2*fw*smoothstep(0.,-1.,hh),.04,1.);` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${rib || braid ? `normal=pN(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh))*${(rib || braid).toFixed(4)}*fw);` : ''}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${film ? `float fc=abs(dot(normal,normalize(vViewPosition))); float fp=${th.toFixed(2)}*fc+.22*nz; vec3 fl=.5+.5*cos(6.28318*(fp+vec3(.02,.36,.62))); material.specularColor=mix(material.specularColor,fl*(.35+.65*max(max(material.specularColor.r,material.specularColor.g),material.specularColor.b)),${film.toFixed(2)});` : ''}`)
      .replace('#include <fog_fragment>', `${big ? `{ float a=smoothstep(rev+7.,rev-7.,vWP.y+3.*n3(vWP*.14)), b=rp.w>0.?smoothstep(rp.w,rp.w*.35,distance(vWP,rp.xyz)):0.; gl_FragColor.rgb*=mix(dk,1.,max(a,b)); }` : ''}\n#include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => [film, k, d, th, rib, braid, big].join(); return m;
}
// 흐르는 빛
function glow(rep = 3, base = .35, pulse = 1) {
  const on = { value: 0 }, m = new T.ShaderMaterial({ uniforms: { on, flow: U.flow, c: { value: GLOW }, rep: { value: rep }, b: { value: base }, p: { value: pulse } }, side: T.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float on,flow,rep,b,p; uniform vec3 c; varying vec2 vU; varying vec3 vN,vV; void main(){ float f=fract(vU.x*rep-flow); float s=pow(f,6.)*(1.-smoothstep(.93,1.,f)); float e=.55+.45*abs(dot(vN,vV)); gl_FragColor=vec4(vec3(.03,.022,.02)*(.4+e)+c*on*(b+p*2.2*s)*e*1.7,1.); }' });
  m.on = on; return m;
}
const MT = big => ({
  steel: skin({ color: '#868b90', roughness: .27, metalness: 1 }, { k: big ? .9 : 12, big }), dark: skin({ color: '#3c4047', roughness: .3, metalness: 1 }, { k: big ? .7 : 4, film: .16, th: .9, big }),
  blk: skin({ color: '#17181b', roughness: .46, metalness: .55 }, { k: big ? .8 : 5, big }), chrome: skin({ color: '#c6cacc', roughness: .15, metalness: 1 }, { k: big ? 1.2 : 6, d: .12, big }),
  brass: skin({ color: '#a47a3a', roughness: .3, metalness: 1 }, { k: big ? 1 : 6, d: .3, big }), hose: skin({ color: '#4d5156', roughness: .33, metalness: .95 }, { k: big ? .8 : 5, rib: big ? .07 : .022, big }),
  braid: skin({ color: '#7d7f80', roughness: .34, metalness: 1 }, { k: big ? .8 : 5, braid: big ? .05 : .014, big }),
});
const M = MT(0), B = MT(1);
M.rust = skin({ color: '#6d3f27', roughness: .5, metalness: .8 }, { k: 4, d: .4 }); M.bone = skin({ color: '#b9b2a2', roughness: .45, metalness: 0, clearcoat: .5, clearcoatRoughness: .3 }, { k: 3, d: .2 });
M.glass = new T.MeshPhysicalMaterial({ color: 0xb4c8c4, roughness: .04, metalness: 0, transparent: true, opacity: .06, depthWrite: false, side: T.FrontSide });
M.wing = skin({ color: '#5a5f63', roughness: .3, metalness: 1, side: T.DoubleSide }, { k: 16, d: .15 });

// ---------- 모양 도구
function merge(gs) {
  const P = [], N = [], C = [];
  for (let g of gs) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); C.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2)) }
  const cat = A => { const o = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of A) { o.set(a, i); i += a.length } return o }, g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(cat(P), 3)); g.setAttribute('normal', new T.BufferAttribute(cat(N), 3)); g.setAttribute('uv', new T.BufferAttribute(cat(C), 2)); return g;
}
const mv = (g, x, y, z) => g.translate(x, y, z), rad = (n, g, o = 0) => merge(Array.from({ length: n }, (_, i) => g.clone().rotateY(o + i * TAU / n)));
// 돌려 깎은 모양: [반지름, 높이] 점을 잇는다. 모서리는 b만큼 깎고 면마다 법선을 따로 줘 날이 산다
let LO = 0; // 1이면 멀리 보일 것이라 성기게 깎는다
function lat(p, { b = .015, seg = 84, open = false } = {}) { if (LO) { seg = seg > 90 ? seg * .7 | 0 : Math.max(8, seg * .5 | 0); if (seg < 20) b = 0 }
  const q = [], n = p.length;
  p.forEach((c, i) => { if (open && (!i || i === n - 1)) return q.push(c); const A = p[(i + n - 1) % n], B = p[(i + 1) % n], f = D => { const l = Math.hypot(D[0] - c[0], D[1] - c[1]), k = Math.min(b, l * .4) / (l || 1); if (!b) return c; return [c[0] + (D[0] - c[0]) * k, c[1] + (D[1] - c[1]) * k] }; b ? q.push(f(A), f(B)) : q.push(c) });
  const P = [], N = [], W = [], m = q.length; let len = 0; const E = open ? m - 1 : m, tot = q.reduce((s, c, i) => s + (i < E ? Math.hypot(q[(i + 1) % m][0] - c[0], q[(i + 1) % m][1] - c[1]) : 0), 0);
  for (let i = 0; i < E; i++) { const a = q[i], c = q[(i + 1) % m], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-5) continue; const nr = dy / l, ny = -dx / l, v0 = len / tot, v1 = (len += l) / tot;
    for (let j = 0; j < seg; j++) { const s = j / seg * TAU, e = (j + 1) / seg * TAU, pt = (r, t, u, v) => { P.push(Math.cos(t) * r[0], r[1], -Math.sin(t) * r[0]); N.push(Math.cos(t) * nr, ny, -Math.sin(t) * nr); W.push(u, v) }; const u0 = j / seg, u1 = (j + 1) / seg;
      pt(a, s, u0, v0); pt(a, e, u1, v0); pt(c, e, u1, v1); pt(a, s, u0, v0); pt(c, e, u1, v1); pt(c, s, u0, v1) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); return g;
}
const ring = (r0, r1, y0, y1, o) => lat([[r0, y0], [r1, y0], [r1, y1], [r0, y1]], o), drum = (r, y0, y1, o) => lat([[0, y0], [r, y0], [r, y1], [0, y1]], { open: true, ...o });
// 평면 도형을 세워 축이 y가 되게 뽑는다
function ext(s, y0, y1, b = .02, cs = 12) { const g = new T.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: LO ? 1 : 2, curveSegments: LO ? cs / 2 | 0 : cs }); return g.translate(0, 0, y0 + b).rotateX(-PI / 2) }
const circ = (r, h = 0, k = 40) => { const p = new (h ? T.Path : T.Shape)(); p.absarc(0, 0, r, 0, TAU, !!h); return p };
// 물결 이 기어. r 피치 반지름, z 잇수
function gearPts(r, z, h, off = 0, n = 12) { if (LO) n = Math.min(n, 6); const o = []; for (let i = 0; i < z * n; i++) { const a = i / (z * n) * TAU, c = Math.cos(z * a), q = r + off + h * Math.sign(c) * Math.pow(Math.abs(c), .72); o.push(new T.Vector2(Math.cos(a) * q, Math.sin(a) * q)) } return o }
const gear = (r, z, h, hole) => { const s = new T.Shape(gearPts(r, z, h, -.008)); if (hole) s.holes.push(circ(hole, 1)); return s };
// 세로 평면 위의 길을 따라 굵기가 변하는 뼈대. w 좌우 폭, d 두께
function sweep(pts, w, d, { n = 48, k = 20, e = .55 } = {}) {
  const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] || 0)), false, 'centripetal'), P = [], W = [], I = [], up = V(0, 0, 1);
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), tg = c.getTangentAt(t), nr = V().crossVectors(up, tg).normalize(), bn = V().crossVectors(tg, nr); const ww = w(t) / 2, dd = d(t) / 2;
    for (let j = 0; j < k; j++) { const a = j / k * TAU, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * dd, y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * ww; P.push(p.x + nr.x * x + bn.x * y, p.y + nr.y * x + bn.y * y, p.z + nr.z * x + bn.z * y); W.push(t, j / k) } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; I.push(a, b, a + k, b, b + k, a + k) }
  for (const s of [0, n]) { const m = P.length / 3, p = c.getPointAt(s / n); P.push(p.x, p.y, p.z); W.push(s / n, 0); for (let j = 0; j < k; j++) { const a = s * k + j, b = s * k + (j + 1) % k; s ? I.push(a, b, m) : I.push(b, a, m) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const tube = (pts, r, n = 40, k = 12) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'), n, r, k);
// 비틀린 날개
function blade(r0, r1, ch, tw0, tw1, th, lean = 0) {
  const P = [], I = [], W = [], n = 8, k = 12; for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t, a = tw0 + (tw1 - tw0) * t, c = ch * (1 - .25 * t); for (let j = 0; j < k; j++) { const s = j / k * TAU, x = Math.cos(s) * c / 2, y = Math.sin(s) * th / 2 * (1 - .35 * Math.cos(s)) + .35 * ch * (x / c) ** 2; P.push(r, x * Math.sin(a) + y * Math.cos(a), x * Math.cos(a) - y * Math.sin(a) + lean * t * t); W.push(t, j / k) } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; I.push(a, a + k, b, b, a + k, b + k) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------- 부품 등록. 조립 순서와 상관없이 완성 자리에 만들어 두고, 달린 것만 보인다
const root = new T.Group(), P = {}, kin = [];
function part(name, parent, meshes, o = {}) {
  const g = new T.Group(), ob = { name, g, dir: o.dir || V(0, 1, 0), off: o.off || .8, ex: o.ex || V(), base: V(...(o.at || [0, 0, 0])), on: false };
  g.position.copy(ob.base); if (o.rot) g.rotation.y = o.rot; for (const [geo, mat] of meshes) { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = mat !== M.glass && !mat.isShaderMaterial; if (mat === M.glass) m.renderOrder = 2; g.add(m) }
  g.visible = false; parent.add(g); P[name] = ob; return ob;
}
const grp = (p = root) => { const g = new T.Group(); p.add(g); return g };
const X = g => g.rotateZ(-PI / 2), ZA = g => g.rotateX(PI / 2), clamp01 = v => Math.min(1, Math.max(0, v)), sm01 = v => { v = clamp01(v); return v * v * (3 - 2 * v) }, mix = (a, b, t) => a + (b - a) * t;
const sp = (r, x = 0, y = 0, z = 0, a = 1, b = 1, c = 1, w = 30, h = 20) => new T.SphereGeometry(r, w, h).scale(a, b, c).translate(x, y, z), bxg = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (a, b, r, k = 12, r2 = r) => { const u = V(...a), v = V(...b), d = v.clone().sub(u); return new T.CylinderGeometry(r2, r, d.length(), k).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2) };
const pv = (p, x, y, z) => { const g = grp(p); g.position.set(x, y, z); return g };
// 길이를 따라 무늬가 일정한 관. per 무늬 간격, tp 끝 굵기 비율
function pipe(pts, r, n = 40, k = 12, per = .1, tp = 1) {
  const c = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'), g = new T.TubeGeometry(c, n, r, k), u = g.attributes.uv, L = c.getLength() / per; if (tp !== 1) { const p = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < p.count; i++) { const q = r * (1 - mix(1, tp, u.getX(i))); p.setXYZ(i, p.getX(i) - m.getX(i) * q, p.getY(i) - m.getY(i) * q, p.getZ(i) - m.getZ(i) * q) } } for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L); g.L = L * per; return g;
}
const onC = (pts, ts, f) => { const c = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'); return ts.map(t => f(t).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), c.getTangentAt(t))).translate(...c.getPointAt(t).toArray())) };
const spring = (r, l, n, w = .012) => tube(Array.from({ length: n * 10 + 1 }, (_, i) => [Math.cos(i * PI / 5) * r, l * i / (n * 10), Math.sin(i * PI / 5) * r]), w, n * 16, 7);
const flange = (r, w = .06, n = 8, h = .05) => merge([ring(r * .8, r * 1.32, -w, w, { seg: 40, b: .008 }), rad(n, drum(r * .11, w, w + h, { seg: 8, b: .004 }).translate(r * 1.18, 0, 0))]);
const hz = n => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 };
const jerk = (t, k, p = 1.4) => { const n = Math.floor(t / p + k * .37), f = Math.min(1, (t / p + k * .37 - n) * 7); return hz(n - 1 + k * 31) * (1 - f) + hz(n + k * 31) * f };
let sd = 7; const rnd = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd / 2147483647) };
// ---------- 맞물려 도는 톱니. m 이 크기(모듈), z 잇수
function cogS(m, z, { sp = 5, hub = 0, rim = 3.2, hole = 0 } = {}) {
  const r = m * z / 2, s = new T.Shape(gearPts(r, z, m * .95, -m * .06, z > 80 ? 8 : 10)), a = Math.max(hub, r * .26), b = r - m * rim;
  if (sp && b - a > r * .12) for (let i = 0; i < sp; i++) { const w = TAU / sp, d0 = r * .055 / a, d1 = r * .055 / b, h = new T.Path(); h.absarc(0, 0, b, i * w + d1, (i + 1) * w - d1, false); h.absarc(0, 0, a, (i + 1) * w - d0, i * w + d0, true); s.holes.push(h) } if (hole) s.holes.push(circ(hole, 1)); return s;
}
// 톱니바퀴 한 장: 이, 살, 테두리 턱, 축통, 눈금
const cogG = (m, z, w, o = {}) => { const r = m * z / 2, h = o.hub || r * .2; return merge([ext(cogS(m, z, { ...o, hub: h }), -w / 2, w / 2, Math.min(w * .12, m * .16), 16), ...(o.plain ? [] : [ring(r - m * 2.6, r - m * 1.9, -w * .62, w * .62, { seg: 60, b: w * .04 }), lat([[o.hole || h * .4, -w * .8], [h * .8, -w * .8], [h * .8, w * .8], [o.hole || h * .4, w * .8]], { seg: 28, b: w * .06 }), rad(Math.max(3, o.sp || 5), drum(m * .3, -w * .6, w * .68, { seg: 8, b: w * .04 }).translate(r * .235, 0, 0), .3)])]) };
// 바퀴 i 에 물리는 바퀴 j 의 비율과 위상. f 는 i 에서 j 를 보는 각
const meshJ = (zi, ki, pi, zj, f) => ({ k: -ki * zi / zj, p: f + PI - PI / zj + (f - pi) * zi / zj });
// 톱니 줄. L: [잇수, 앞 바퀴에서 본 각, 앞뒤 자리, 앞 바퀴 번호]
function gearLine(m, L, k0 = 1) { const A = []; L.forEach(([z, f, d = 0, i = A.length - 1], n) => { if (!n) return A.push({ z, k: k0, p: 0, x: 0, y: 0, d }); const q = A[i], D = m * (q.z + z) / 2, e = meshJ(q.z, q.k, q.p, z, f); A.push({ z, ...e, x: q.x + Math.cos(f) * D, y: q.y + Math.sin(f) * D, d }) }); return A }
