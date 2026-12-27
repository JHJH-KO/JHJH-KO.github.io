// 7호 기관. 단위 m, 세로축 y, 심핵 중심이 원점. 방위각 a의 자리는 (cos a, y, -sin a)
const T = THREE, PI = Math.PI, TAU = PI * 2, K7 = TAU / 7;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), az = (a, r, y = 0) => V(Math.cos(a) * r, y, -Math.sin(a) * r);
T.BufferGeometry.prototype.applyQuaternion ||= function (q) { return this.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)) };
const U = { t: { value: 0 }, flow: { value: 0 }, eye: { value: 0 } }, GLOW = new T.Color(.62, 1, .42);

// ---------- 재질
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// 표면 얼룩과 얇은 막의 무지갯빛. film 0이면 얼룩만
function skin(o, { film = 0, k = 5, d = .16, th = 1.25 } = {}) {
  const m = new (o.clearcoat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(o); m.color.convertSRGBToLinear();
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;');
    s.fragmentShader = 'varying vec3 vOP;\n' + NOISE + '\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `float nz=n3(vOP*${k.toFixed(1)})*.6+n3(vOP*${(k * 5.3).toFixed(1)})*.4; float roughnessFactor=clamp(roughness*(.72+.6*nz),.04,1.); diffuseColor.rgb*=${(1 - d).toFixed(2)}+${(d * 1.6).toFixed(2)}*nz;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${film ? `float fc=abs(dot(normal,normalize(vViewPosition))); float fp=${th.toFixed(2)}*fc+.22*nz; vec3 fl=.5+.5*cos(6.28318*(fp+vec3(.02,.36,.62))); material.specularColor=mix(material.specularColor,fl*(.35+.65*max(max(material.specularColor.r,material.specularColor.g),material.specularColor.b)),${film.toFixed(2)});` : ''}`);
  };
  m.customProgramCacheKey = () => [film, k, d, th].join(); return m;
}
// 흐르는 빛. on은 구역마다 따로 켠다. uv.x를 따라 맥이 지나간다
function glow(rep = 3, base = .35, pulse = 1) {
  const on = { value: 0 }, m = new T.ShaderMaterial({ uniforms: { on, flow: U.flow, c: { value: GLOW }, rep: { value: rep }, b: { value: base }, p: { value: pulse } }, side: T.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float on,flow,rep,b,p; uniform vec3 c; varying vec2 vU; varying vec3 vN,vV; void main(){ float f=fract(vU.x*rep-flow); float s=pow(f,6.)*(1.-smoothstep(.93,1.,f)); float e=.55+.45*abs(dot(vN,vV)); vec3 off=vec3(.045,.05,.04)*(.4+e); gl_FragColor=vec4(off+c*on*(b+p*2.2*s)*e*1.5,1.); }' });
  m.on = on; return m;
}
const M = {
  bone: skin({ color: '#a5a19a', roughness: .5, metalness: 0, clearcoat: .5, clearcoatRoughness: .32 }, { k: 2.2, d: .13 }),
  dark: skin({ color: '#4a4852', roughness: .36, metalness: 1 }, { film: .35, th: .9 }),
  film: skin({ color: '#b9b3c4', roughness: .21, metalness: 1 }, { film: .85, th: 1.35 }),
  rose: skin({ color: '#c98a6a', roughness: .27, metalness: 1 }, { k: 7 }),
  pale: skin({ color: '#c9c8c4', roughness: .3, metalness: 1 }, { k: 6 }),
  black: skin({ color: '#17161a', roughness: .55, metalness: .3 }),
  glass: new T.MeshPhysicalMaterial({ color: 0xcfe0cf, roughness: .06, metalness: 0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, clearcoat: 1 }),
};
M.petal = skin({ color: '#a9a69f', roughness: .42, metalness: 0, clearcoat: .6, clearcoatRoughness: .25, side: T.DoubleSide }, { k: 1.1, d: .12 });
const L = { core: glow(1, 1, 0), gear: glow(5, .5, .8), pist: glow(1, .2, 1.3), pipe: glow(1.5, .25, 1.4), tower: glow(3, .45, 1), ring: glow(7, .3, 1.5), rib: glow(2, .2, 1.4), petal: glow(1.5, .3, 1.2) };

// ---------- 모양 도구
function merge(gs) {
  const P = [], N = [], C = [];
  for (let g of gs) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); C.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2)) }
  const cat = A => { const o = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of A) { o.set(a, i); i += a.length } return o }, g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(cat(P), 3)); g.setAttribute('normal', new T.BufferAttribute(cat(N), 3)); g.setAttribute('uv', new T.BufferAttribute(cat(C), 2)); return g;
}
const mv = (g, x, y, z) => g.translate(x, y, z), rad = (n, g, o = 0) => merge(Array.from({ length: n }, (_, i) => g.clone().rotateY(o + i * TAU / n)));
// 돌려 깎은 모양: [반지름, 높이] 점을 잇는다. 모서리는 b만큼 깎고 면마다 법선을 따로 줘 날이 산다
function lat(p, { b = .015, seg = 84, open = false } = {}) {
  const q = [], n = p.length;
  p.forEach((c, i) => { if (open && (!i || i === n - 1)) return q.push(c); const A = p[(i + n - 1) % n], B = p[(i + 1) % n], f = D => { const l = Math.hypot(D[0] - c[0], D[1] - c[1]), k = Math.min(b, l * .4) / (l || 1); return [c[0] + (D[0] - c[0]) * k, c[1] + (D[1] - c[1]) * k] }; q.push(f(A), f(B)) });
  const P = [], N = [], W = [], m = q.length; let len = 0; const E = open ? m - 1 : m, tot = q.reduce((s, c, i) => s + (i < E ? Math.hypot(q[(i + 1) % m][0] - c[0], q[(i + 1) % m][1] - c[1]) : 0), 0);
  for (let i = 0; i < E; i++) { const a = q[i], c = q[(i + 1) % m], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-5) continue; const nr = dy / l, ny = -dx / l, v0 = len / tot, v1 = (len += l) / tot;
    for (let j = 0; j < seg; j++) { const s = j / seg * TAU, e = (j + 1) / seg * TAU, pt = (r, t, u, v) => { P.push(Math.cos(t) * r[0], r[1], -Math.sin(t) * r[0]); N.push(Math.cos(t) * nr, ny, -Math.sin(t) * nr); W.push(u, v) }; const u0 = j / seg, u1 = (j + 1) / seg;
      pt(a, s, u0, v0); pt(a, e, u1, v0); pt(c, e, u1, v1); pt(a, s, u0, v0); pt(c, e, u1, v1); pt(c, s, u0, v1) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); return g;
}
const ring = (r0, r1, y0, y1, o) => lat([[r0, y0], [r1, y0], [r1, y1], [r0, y1]], o), drum = (r, y0, y1, o) => lat([[0, y0], [r, y0], [r, y1], [0, y1]], { open: true, ...o });
// 평면 도형을 세워 축이 y가 되게 뽑는다
function ext(s, y0, y1, b = .02, cs = 12) { const g = new T.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: cs }); return g.translate(0, 0, y0 + b).rotateX(-PI / 2) }
const circ = (r, h = 0, k = 40) => { const p = new (h ? T.Path : T.Shape)(); p.absarc(0, 0, r, 0, TAU, !!h); return p };
// 물결 이 기어. r 피치 반지름, z 잇수
function gearPts(r, z, h, off = 0, n = 12) { const o = []; for (let i = 0; i < z * n; i++) { const a = i / (z * n) * TAU, c = Math.cos(z * a), q = r + off + h * Math.sign(c) * Math.pow(Math.abs(c), .72); o.push(new T.Vector2(Math.cos(a) * q, Math.sin(a) * q)) } return o }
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

// 세 갈래 머리 볼트. 축은 +y
const BG = (() => { const s = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = .052 + .011 * Math.cos(3 * a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return [merge([ext(s, .012, .075, .01), drum(.074, 0, .016, { b: .004, seg: 30 })]), merge([drum(.028, -.16, .01, { seg: 16, b: .004 })])] })();
function bolt(name, parent, pos, dir, s = 1) { const o = part(name, parent, [[BG[0], M.pale], [BG[1], M.dark]], { at: pos.toArray(), dir: dir.clone(), off: .3 }); o.g.quaternion.setFromUnitVectors(V(0, 1, 0), dir); o.g.scale.setScalar(s); o.bolt = 1; o.s = s; o.ex = V(); return o }

// ===== 1 심핵
const coreG = grp();
{
  part('cradle', root, [[lat([[.2, -.86], [.62, -.72], [.76, -.6], [.76, -.5], [.6, -.46], [.42, -.52], [.2, -.62]], { b: .02 }), M.bone], [ring(.77, .79, -.585, -.515, { b: .005 }), L.gear], [drum(.17, -2.2, -.8, { seg: 40 }), M.dark], [rad(3, mv(new T.BoxGeometry(.16, .1, .2), .66, -.46, 0)), M.dark]], { ex: V(0, -1.6, 0) });
  const orb = new T.SphereGeometry(.5, 72, 48).scale(1, 1.1, 1); { const p = orb.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), a = Math.atan2(v.z, v.x), q = 1 + .028 * Math.cos(7 * a + v.y * 5) * Math.cos(v.y * 2.4); p.setXYZ(i, v.x * q, v.y, v.z * q) } orb.computeVertexNormals() }
  M.orb = new T.ShaderMaterial({ uniforms: { on: L.core.on, t: U.t, c: { value: GLOW }, eye: U.eye }, vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=position; vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: NOISE + 'uniform float on,t,eye; uniform vec3 c; varying vec3 vP,vN,vV; void main(){ float f=clamp(dot(vN,vV),0.,1.); vec3 q=vP*3.2; float w=n3(q+vec3(0.,t*.35,0.)+2.*n3(q*1.3-t*.2)); float r=1.-abs(2.*w-1.); float vein=pow(r,9.); float cell=n3(q*2.+w*3.); vec3 film=.5+.5*cos(6.283*(f*1.3+w*.5+vec3(.0,.33,.6))); vec3 h=normalize(vV+vec3(.35,.8,.45)); float sp=pow(max(dot(vN,h),0.),60.); vec3 d=vec3(.012,.012,.02)+film*.16*pow(1.-f,1.6)+sp*.7+c*.05*vein; vec3 e=c*(vein*3.2+pow(cell,3.)*1.1*f+.28*f)+vec3(1.,1.,.85)*pow(f,5.)*1.1*(.6+.4*w); vec2 p=vN.xy; float rr=length(p),lid=smoothstep(0.,.07,eye*.62*(1.-p.x*p.x*1.35)-abs(p.y)); float fib=n3(vec3(p/max(rr,.01)*13.,rr*4.))*.65+.35*n3(vec3(p/max(rr,.01)*30.,rr*9.)); vec3 ir=c*(.12+2.6*fib*fib)*smoothstep(.66,.5,rr)*smoothstep(.1,.32,rr)+vec3(.34,.3,.22)*smoothstep(.5,.72,rr)*(.7+.5*n3(vP*7.)); float sl=smoothstep(.055,.085,abs(p.x)*(1.+2.6*p.y*p.y)+max(0.,abs(p.y)-.42)); ir*=sl; vec3 o=d+e*on; vec3 cl=vec3(.012,.008,.008)+sp*.5+film*.06*pow(1.-f,2.); gl_FragColor=vec4(mix(o,mix(cl,ir+sp*.55,lid),smoothstep(0.,.08,eye)),1.); }' });
  part('core', root, [[orb, M.orb]], { ex: V() });
  const claw = sweep([[.66, -.44], [.82, -.2], [.84, .12], [.72, .46], [.5, .66]], t => .2 - .09 * t, t => .1 + .05 * Math.sin(PI * t)), tip = sweep([[.72, -.36], [.885, -.16], [.905, .12], [.79, .44]], t => .035, t => .03, { n: 30, k: 8 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; const o = part('claw' + i, root, [[claw, M.dark], [tip, L.gear]], { rot: a, dir: az(a, 1), off: .5, ex: az(a, .55, 0) }); bolt('cb' + i, root, az(a, .79, -.33), az(a, 1, -.25).normalize(), .8) }
  part('cap', root, [[lat([[.14, .62], [.5, .6], [.62, .68], [.62, .76], [.44, .86], [.26, .9], [.26, 1.0], [.14, 1.0]], { b: .02 }), M.bone], [rad(3, mv(new T.BoxGeometry(.14, .12, .24), .58, .7, 0)), M.dark], [ring(.45, .47, .855, .87, { b: .003 }), L.gear], [rad(3, mv(new T.BoxGeometry(.1, .012, .03), .52, .815, 0).rotateZ(0)), M.rose]], { ex: V(0, .55, 0) });
}
// ===== 2 유성 기어. 태양 15, 유성 15, 내접 45. 내접은 고정, 축이 돌면 운반대가 1/4로 돈다
const ZS = 15, ZP = 15, ZR = 45, RP = .42, GY = 1.52, shaft = grp(), carrier = grp(), plan = [];
{
  part('shaft', shaft, [[merge([drum(.13, .72, 6.3, { seg: 40 }), ring(.13, .2, 1.05, 1.16), ring(.13, .19, 2.02, 2.12)]), M.pale], [rad(3, mv(new T.BoxGeometry(.04, 3.4, .05), .13, 3.7, 0)), M.dark]], { off: 1.6, ex: V(0, 1.05, 0) });
  const rs = circ(1.58); rs.holes.push(new T.Path(gearPts(RP * 3, ZR, .045, .008))); const notch = [];
  part('ringgear', root, [[ext(rs, GY - .16, GY + .16, .02, 64), M.film], [lat([[1.56, 1.2], [1.74, 1.28], [1.8, 1.42], [1.8, 1.62], [1.74, 1.76], [1.56, 1.84], [1.56, 1.7], [1.6, 1.52], [1.56, 1.34]], { b: .02 }), M.bone], [ring(1.795, 1.812, 1.49, 1.55, { b: .003 }), L.gear], [rad(7, mv(new T.BoxGeometry(.2, .3, .28), 1.8, GY, 0), K7 / 2), M.dark], [rad(3, sweep([[.98, 1.06], [1.35, 1.08], [1.62, 1.26]], () => .22, () => .1, { n: 16 }), PI / 3), M.dark], [ring(.26, 1.0, 1.0, 1.1), M.dark]], { ex: V(0, 1.05, 0) });
  part('sun', shaft, [[ext(gear(RP, ZS, .045, .13), GY - .17, GY + .17), M.rose], [ring(.13, .24, GY + .15, GY + .24), M.pale]], { ex: V(0, 2.1, 0) });
  for (let i = 0; i < 3; i++) {
    const h = new T.Group(); carrier.add(h); h.rotation.y = i * TAU / 3; const s = new T.Group(); s.position.set(RP * 2, 0, 0); h.add(s); plan.push([s, i]); const gs = gear(RP, ZP, .045, .12); for (let j = 0; j < 5; j++) { const p = new T.Path(), a = j * TAU / 5; p.absarc(Math.cos(a) * .24, Math.sin(a) * .24, .06, 0, TAU, true); gs.holes.push(p) }
    part('planet' + i, s, [[ext(gs, GY - .14, GY + .14), M.film], [merge([ring(.05, .12, GY - .17, GY + .17), drum(.05, GY - .24, GY + .3, { seg: 30 })]), M.pale]], { ex: V(0, 1.6, 0) });
  }
  const cs = new T.Shape(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, r = .72 + .34 * Math.cos(3 * a) + .04 * Math.cos(6 * a); cs[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } cs.holes.push(circ(.25, 1));
  part('carrier', carrier, [[ext(cs, GY + .22, GY + .31), M.bone], [ring(.27, .4, GY + .29, GY + .36), M.dark], [ring(.3, .33, GY + .355, GY + .366, { b: .002 }), L.gear]], { ex: V(0, 2.7, 0) });
  for (let i = 0; i < 3; i++) bolt('pb' + i, carrier, az(i * TAU / 3, RP * 2, GY + .31), V(0, 1, 0), 1.1), bolt('gb' + i, root, az(i * TAU / 3 + PI / 3, 1.3, 1.13), V(0, -1, 0), .9);
}
// ===== 3 방사형 피스톤 7기통. 편심 E, 연접봉 길이 LR
const DY = -1.72, E = .33, LR = 1.62, crank = grp(), pin = grp(crank), cams = grp(), rods = [], taps = [];
pin.position.set(E, 0, 0);
{
  part('deck', root, [
    [lat([[.3, -2.02], [1.02, -2.02], [1.12, -1.95], [1.12, -1.88], [.9, -1.86], [.3, -1.86]], {}), M.bone], [lat([[.62, -1.4], [1.14, -1.4], [1.2, -1.44], [1.2, -1.5], [.98, -1.53], [.62, -1.5]]), M.bone],
    [rad(7, mv(new T.BoxGeometry(.22, .46, .16), 1.04, DY, 0), K7 / 2), M.dark], [ring(1.195, 1.212, -1.485, -1.455, { b: .003 }), L.gear],
    [lat([[0, -4.2], [1.5, -4.2], [1.42, -3.9], [.86, -3.3], [.66, -2.7], [.8, -2.2], [1.0, -2.02], [0, -2.02]], { open: true, b: .06 }), M.bone], [merge([ring(.66, .76, -2.98, -2.9), ring(.66, .74, -2.8, -2.74)]), M.film], [rad(7, sweep([[.98, -3.5], [.8, -3.1], [.74, -2.7], [.88, -2.22]], () => .05, () => .05, { n: 24, k: 8 }), K7 / 2), L.pist]], { off: 3, ex: V(0, -2.4, 0) });
  const w = new T.Shape(); w.absarc(0, 0, .62, PI * .72, PI * 1.28, false); w.absarc(E, 0, .24, -PI * .42, PI * .42, false); w.closePath();
  part('crank', crank, [[merge([ext(w, DY - .16, DY - .1), ext(w, DY + .1, DY + .16)]), M.film], [mv(drum(.17, DY - .12, DY + .12, { seg: 36 }), E, 0, 0), M.pale], [ring(.18, .27, -1.62, -1.0), M.pale], [mv(ring(.17, .32, DY - .07, DY + .07), E, 0, 0), M.rose]], { dir: V(1, 0, 0), off: 1.7, ex: V(0, -1.75, 0) });
  const rod = new T.Shape(); rod.moveTo(.3, -.075); rod.quadraticCurveTo(.8, -.03, LR - .1, -.06); rod.absarc(LR, 0, .095, -PI * .7, PI * .7, false); rod.quadraticCurveTo(.8, .03, .3, .075); rod.closePath(); const rg = ext(rod, DY - .045, DY + .045, .012);
  const x = g => g.rotateZ(-PI / 2), pg = x(merge([drum(.29, -.17, .17), ring(.285, .302, .06, .1, { b: .003 })])), rs = x(merge([ring(.28, .306, -.1, -.06, { b: .004 }), ring(.28, .306, 0, .035, { b: .004 })]));
  const cyl = x(merge([ring(.315, .44, 1.2, 1.3), ring(.315, .4, 1.86, 1.93), ring(.315, .47, 2.26, 2.42), ring(.315, .41, 1.56, 1.61)])), bars = x(rad(5, mv(drum(.032, 1.24, 2.34, { seg: 12 }), .375, 0, 0), PI / 5)), gl = x(new T.CylinderGeometry(.31, .31, 1.1, 40, 1, true).translate(0, 1.82, 0));
  const head = x(merge([lat([[0, 2.42], [.45, 2.42], [.45, 2.5], [.3, 2.66], [0, 2.7]], { open: true }), ring(.3, .46, 2.52, 2.545), ring(.24, .4, 2.6, 2.625)])), hg = x(merge([ring(.28, .3, 2.26, 2.3, { b: .003 }), drum(.2, 2.695, 2.712, { b: .003 })]));
  for (let i = 0; i < 7; i++) {
    const a = i * K7, h = new T.Group(); h.rotation.y = a; root.add(h); const rh = grp(pin), ph = grp(h); ph.position.y = 0; rods.push([rh, ph, a]);
    part('cyl' + i, h, [[mv(cyl.clone(), 0, DY, 0), M.dark], [mv(bars.clone(), 0, DY, 0), M.pale], [mv(gl.clone(), 0, DY, 0), M.glass]], { dir: V(1, 0, 0), off: .9, ex: V(1.5, -1.75, 0) });
    part('pis' + i, ph, [[mv(pg.clone(), 0, DY, 0), M.rose], [mv(rs.clone(), 0, DY, 0), M.dark]], { dir: V(1, 0, 0), off: 1.4, ex: V(.75, -1.75, 0) });
    part('rod' + i, rh, [[rg, M.pale]], { dir: V(1, 0, 0), off: 1.4, ex: V(.3, -1.75, 0) });
    part('head' + i, h, [[mv(head.clone(), 0, DY, 0), M.bone], [mv(hg.clone(), 0, DY, 0), L.pist]], { dir: V(1, 0, 0), off: .7, ex: V(2.1, -1.75, 0) });
    bolt('hb' + i, root, az(a, 2.7, DY), az(a, 1), 1.35);
    const tp = grp(root); taps.push([tp, a + K7 / 2]); part('tap' + i, tp, [[mv(merge([drum(.028, -1.42, -1.27, { seg: 14 }), drum(.05, -1.28, -1.25, { seg: 16 })]), ...az(a + K7 / 2, .9).toArray()), M.pale]], { ex: V(0, -1.4, 0) });
  }
  // 캠: 산 셋, 축의 1/6로 돈다
  const cg = lat([[.72, -1.2], [1.02, -1.2], [1.02, -1.1], [.72, -1.1]], { b: .01, seg: 180 }); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i); if (v.y < -1.15) p.setY(i, v.y + .045 * Math.cos(3 * Math.atan2(-v.z, v.x)) - .01) } }
  part("cam", cams, [[cg, M.film], [rad(3, mv(new T.BoxGeometry(.46, .05, .07), .5, -1.13, 0)), M.dark], [ring(.27, .33, -1.17, -1.09), M.dark], [mv(new T.BoxGeometry(.16, .012, .05), .87, -1.095, 0), L.gear]], { off: .5, ex: V(0, -1.15, 0) });
  const yk = sweep([[.24, -1.03], [.7, -.98], [1.04, -.6], [1.13, 0], [1.04, .62], [.7, 1.0], [.2, 1.08]], t => .13 - .05 * Math.sin(PI * t), t => .09, { n: 60 }), yl = sweep([[1.02, -.75], [1.185, -.3], [1.185, .32], [1.03, .76]], () => .02, () => .02, { n: 30, k: 6 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 3; part('yoke' + i, shaft, [[yk, M.rose], [yl, L.gear]], { rot: a, dir: az(a, 1), off: .9, ex: az(a, 1.25) }) }
}
// ===== 4 압력 계통
const pipeP = i => { const a = i * K7, q = (r, y, d = 0) => az(a + d, r, y); return [q(2.48, -1.32), q(2.62, -1.14), q(3.02, -1.06), q(3.12, -.72, .03), q(2.86, -.42, .05), q(2.42, -.46, .06), q(2.2, -.58, .06)] };
const hoseP = i => { const a = i * TAU / 3 + .5, q = (r, y, d = 0) => az(a + d, r, y); return [q(2.2, -.42), q(2.34, -.05, .1), q(2.5, .55, .25), q(2.25, 1.12, .42), q(1.86, 1.46, .5)] };
{
  part('mani', root, [[new T.TorusGeometry(2.2, .15, 24, 150).rotateX(PI / 2).translate(0, -.58, 0), M.film], [rad(7, mv(new T.TorusGeometry(.175, .035, 12, 30), 2.2, -.58, 0), .06 + K7 / 2), M.bone], [new T.TorusGeometry(2.055, .016, 8, 150).rotateX(PI / 2).translate(0, -.58, 0), L.pipe], [rad(7, sweep([[1.1, -1.42], [1.42, -1.1], [1.78, -.7], [2.08, -.62]], () => .12, () => .07, { n: 24 }), K7 / 2), M.dark]], { off: 2.2, ex: V(0, -.35, 0) });
  for (let i = 0; i < 7; i++) {
    const p = pipeP(i), d0 = V().subVectors(p[1], p[0]).normalize(), fl = new T.CylinderGeometry(.15, .15, .05, 28), pl = (q, d) => fl.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(q.x, q.y, q.z), c = new T.CatmullRomCurve3(p, false, 'centripetal');
    const bands = [.3, .7].map(t => { const g = new T.TorusGeometry(.096, .022, 10, 24); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t))); const q = c.getPointAt(t); return g.translate(q.x, q.y, q.z) }), mid = []; for (let t = .32; t <= .69; t += .04) mid.push(c.getPointAt(t));
    const seg = (a, b) => { const o = []; for (let k = 0; k <= 8; k++) o.push(c.getPointAt(a + (b - a) * k / 8)); return o };
    part('pipe' + i, root, [[merge([tube(seg(0, .31), .085, 20, 16), tube(seg(.69, 1), .085, 20, 16)]), M.pale], [tube(seg(.3, .7), .06, 30, 14), L.pipe], [tube(seg(.3, .7), .09, 30, 18), M.glass], [merge([pl(p[0], d0), ...bands]), M.dark]], { dir: az(i * K7, 1, .5).normalize(), off: .7, ex: az(i * K7, 1.5, -1.0) });
    P['pipe' + i].leak = c.getPointAt(.02);
  }
  for (let i = 0; i < 3; i++) { const p = hoseP(i), c = new T.CatmullRomCurve3(p, false, 'centripetal'), rib = []; for (let k = 1; k < 26; k++) { const g = new T.TorusGeometry(.055, .014, 6, 16); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), c.getTangentAt(k / 26))); const q = c.getPointAt(k / 26); rib.push(g.translate(q.x, q.y, q.z)) }
    part('hose' + i, root, [[merge(rib), M.black], [tube(p, .05, 60, 12), L.pipe], [merge([p[0], p[4]].map(q => new T.SphereGeometry(.1, 20, 14).translate(q.x, q.y, q.z))), M.rose]], { ex: az(i * TAU / 3 + .7, 1.0, .35) }) }
}
// ===== 5 압축탑. 움직이는 날개와 멈춘 날개가 번갈아 놓인다
const TW = [[2.42, 1.78, 23, .56], [3.06, 1.5, 21, .5], [3.62, 1.24, 19, .44], [4.1, 1.0, 17, .38], [4.5, .79, 15, .33]], crown = grp();
{
  const env = y => T.MathUtils.lerp(2.05, .92, T.MathUtils.clamp((y - 2.2) / 2.5, 0, 1) ** .85);
  const st = sweep([[1.72, 1.8], [2.02, 2.05], [2.06, 2.5], [1.78, 3.1], [1.48, 3.66], [1.2, 4.2], [1.0, 4.72]], t => .2 - .07 * t, t => .1, { n: 60 }), sl = sweep([[2.075, 2.15], [2.12, 2.5], [1.845, 3.1], [1.54, 3.67], [1.27, 4.2]], () => .028, () => .03, { n: 40, k: 8 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .35; part('strut' + i, root, [[st, M.bone], [sl, L.tower]], { rot: a, dir: az(a, 1), off: 1, ex: az(a, 1.3, 2.4) }) }
  TW.forEach(([y, r, n, ch], i) => {
    const hub = .3 + .22 * (r - .7), bl = blade(hub, r - .03, ch, .95, .42, .045, -.08);
    part('rotor' + i, shaft, [[rad(n, mv(bl, 0, y, 0)), i % 2 ? M.film : M.pale], [lat([[.13, y - .2], [hub, y - .17], [hub + .03, y], [hub - .02, y + .17], [.13, y + .22]], { b: .012 }), M.rose], [ring(r - .035, r + .012, y - .07, y + .07, { b: .008 }), M.dark], [ring(hub + .022, hub + .036, y - .03, y + .02, { b: .002 }), L.tower]], { off: 1.5, ex: V(0, 2.9 + i * .55, 0) });
    if (i < 4) { const y2 = (y + TW[i + 1][0]) / 2 + .02, r2 = (r + TW[i + 1][1]) / 2, vn = blade(.42, r2, .16, -.5, -.35, .03); part('stator' + i, root, [[rad(n + 4, mv(vn, 0, y2, 0)), M.dark], [ring(r2 - .02, r2 + .06, y2 - .06, y2 + .06, { b: .01 }), M.bone], [ring(.33, .43, y2 - .04, y2 + .04, { b: .008 }), M.bone], [rad(3, mv(new T.BoxGeometry(env(y2) - r2 + .08, .07, .1), (env(y2) + r2) / 2 - .04, y2, 0), .35), M.dark]], { ex: V(0, 3.17 + i * .55, 0) }) }
  });
  part('weight', shaft, [[mv(merge([ring(.05, .09, -.05, .05, { b: .008, seg: 24 })]), .42, 4.76, 0), M.rose]], { ex: V(0, 5.4, 0) });
  const fin = sweep([[.3, 5.02], [.62, 5.3], [.6, 5.8], [.3, 6.5], [.1, 7.3]], t => .05, t => .22 * (1 - t) + .03, { n: 40 });
  part('crown', crown, [[lat([[.15, 4.84], [.62, 4.86], [.7, 4.94], [.56, 5.06], [.3, 5.12], [.15, 5.12]]), M.bone], [rad(7, fin), M.film], [lat([[0, 5.1], [.16, 5.16], [.27, 5.5], [.2, 6.1], [.07, 6.9], [0, 7.6]], { open: true, b: .06, seg: 40 }), L.tower], [ring(.69, .705, 4.92, 4.96, { b: .003 }), L.tower]], { off: 2, ex: V(0, 6.0, 0) });
}
// ===== 6 사판 고리. 기울어진 고리가 돌면 받침대가 차례로 오르내린다
const RY = .4, RG = [[3.72, .5, -1.6], [4.36, -.38, 1.1], [5.02, .24, -.62]], hoops = [], fol = [];
{
  part('base', root, [[lat([[4.5, -4.2], [6.9, -4.2], [6.9, -4.05], [6.5, -3.82], [5.5, -3.7], [4.62, -3.72], [4.5, -3.86]], { b: .04, seg: 140 }), M.bone], [ring(5.62, 5.68, -3.72, -3.69, { b: .003, seg: 140 }), L.rib], [rad(7, sweep([[1.3, -4.08], [2.6, -4.02], [3.8, -3.98], [4.7, -3.95]], t => .5 - .2 * Math.sin(PI * t), () => .2, { n: 24 }), 0), M.dark], [rad(7, mv(lat([[.16, -3.75], [.27, -3.75], [.24, -3.2], [.19, -2.4], [.16, -2.4]], { b: .02, seg: 36 }), 4.95, 0, 0), 0), M.dark], [rad(7, mv(ring(.2, .225, -3.0, -2.96, { b: .003, seg: 36 }), 4.95, 0, 0), 0), L.ring]], { off: 3, ex: V(0, -3.0, 0) });
  RG.forEach(([r, tl, w], i) => {
    const s = grp(), t = grp(s); s.position.y = RY; t.rotation.z = tl; hoops.push(s); const h = [.2, .23, .28][i], d = [.13, .14, .17][i], n = [42, 49, 56][i];
    const body = lat([[r - d * .6, -h * .5], [r + d * .3, -h * .62], [r + d, -h * .2], [r + d, h * .2], [r + d * .3, h * .62], [r - d * .6, h * .5], [r - d * .35, 0]], { b: .018, seg: 210 }), tooth = mv(new T.BoxGeometry(d * .5, h * .55, r * TAU / n * .42), r + d * 1.05, 0, 0);
    part('hoop' + i, t, [[body, i === 1 ? M.film : i ? M.bone : M.dark], [rad(n, tooth), i === 1 ? M.bone : M.film], [ring(r - d * .5, r - d * .35, -h * .1, h * .1, { b: .004, seg: 210 }), L.ring], [rad(7, merge([mv(new T.BoxGeometry(d * 1.5, h * 1.5, .3), r + .02, 0, 0), mv(new T.BoxGeometry(d * 1.9, h * .9, .16), r + .02, 0, 0)])), M.rose]], { off: 3.2, ex: V(0, i * .9 - .2, 0) });
  });
  for (let i = 0; i < 7; i++) { const g = grp(); fol.push([g, i * K7]); part('fol' + i, g, [[mv(merge([drum(.12, -4.4, -.42, { seg: 28 }), ring(.12, .17, -.62, -.5, { seg: 28 })]), 4.95, 0, 0).rotateY(i * K7), M.pale], [mv(merge([new T.BoxGeometry(.34, .1, .3).translate(0, -.4, 0), new T.BoxGeometry(.05, .24, .2).translate(-.15, -.27, 0), new T.BoxGeometry(.05, .24, .2).translate(.15, -.27, 0)]), 4.95, 0, 0).rotateY(i * K7), M.dark], [mv(drum(.115, -.12, .12, { seg: 28 }).rotateZ(PI / 2).translate(0, -.21, 0), 4.95, 0, 0).rotateY(i * K7), M.rose]], { off: 1.6, ex: V(0, -2.2, 0) }) }
}
// ===== 7 뼈대와 꽃잎
const LF = 4.7, LT = 5.6, HR = 6.55, HY = -3.0, legs = [], ribC = [[6.62, -4.0], [6.72, -2.6], [6.4, -.6], [5.95, 1.4], [4.9, 3.5], [3.0, 5.0], [1.18, 5.42]];
{
  const rb = sweep(ribC, t => .5 - .26 * t + .1 * Math.sin(PI * t), t => .42 - .2 * t, { n: 90, k: 24, e: .45 }), ri = sweep([[6.44, -3.5], [6.5, -2.6], [6.18, -.6], [5.73, 1.35], [4.72, 3.36], [2.95, 4.82]], () => .06, () => .05, { n: 80, k: 8 }), ro = sweep([[6.9, -3.3], [6.92, -2.5], [6.6, -.5], [6.14, 1.5], [5.02, 3.66], [3.1, 5.15]], () => .05, () => .05, { n: 80, k: 8 });
  const ch = []; { const c = new T.CatmullRomCurve3(ribC.map(p => V(p[0], p[1], 0)), false, 'centripetal'); for (const t of [.1, .24, .38, .52, .66, .8]) { const g = new T.BoxGeometry(.5 - .22 * t, .12, .64 - .3 * t), tg = c.getTangentAt(t); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), tg)); const q = c.getPointAt(t); ch.push(g.translate(q.x, q.y, 0)) } }
  for (let i = 0; i < 7; i++) { const a = (i + .5) * K7; part('rib' + i, root, [[rb, M.bone], [merge(ch), M.dark], [ri, L.rib], [ro, L.rib]], { rot: a, dir: az(a, 1), off: 2.4, ex: az(a, 3.4, .4) }) }
  part('collar', root, [[lat([[.98, 5.22], [1.3, 5.2], [1.4, 5.32], [1.34, 5.52], [1.1, 5.62], [.98, 5.5]], { b: .03 }), M.film], [rad(7, mv(new T.BoxGeometry(.3, .24, .36), 1.3, 5.42, 0), K7 / 2), M.dark], [ring(.965, .985, 5.32, 5.42, { b: .003 }), L.tower]], { off: 2.4, ex: V(0, 6.2, 0) });
  // 접어 둔 다리: 무릎이 바깥으로 솟고 발끝은 뾰족하다
  const z = g => g.rotateX(PI / 2), fem = [[merge([-1, 1].map(s => sweep([[0, -.1], [.16, LF * .25], [.13, LF * .7], [0, LF + .05]], t => .07, t => .42 - .2 * t, { n: 34, k: 12, e: .45 }).translate(0, 0, s * .24))), M.bone], [merge([drum(.11, .5, LF * .56, { seg: 26 }), drum(.055, LF * .5, LF - .25, { seg: 18 }), ...[-1, 1].map(s => tube([[.2, .1, s * .32], [.46, LF * .3, s * .36], [.34, LF * .8, s * .3], [.1, LF, s * .22]], .032, 40, 8)), ...Array.from({ length: 8 }, (_, i) => new T.BoxGeometry(.1, .05, .5).translate(.06, .7 + i * .46, 0))]), M.dark], [merge([z(drum(.3, -.36, .36, { seg: 40 })), z(drum(.23, -.34, .34, { seg: 36 })).translate(0, LF, 0)]), M.rose], [merge([-1, 1].map(s => sweep([[.3, .7], [.33, LF * .4], [.24, LF * .75]], () => .02, () => .02, { n: 24, k: 6 }).translate(0, 0, s * .24))), L.petal]];
  const shi = [[sweep([[0, 0], [.2, LT * .12], [.1, LT * .5], [-.06, LT * .82], [0, LT]], t => .3 * (1 - t) + .035, t => .36 * (1 - t) ** .8 + .03, { n: 60, k: 16 }), M.dark], [merge([drum(.05, .3, LT * .5, { seg: 16 }).translate(-.24, 0, 0), drum(.03, LT * .45, LT * .68, { seg: 14 }).translate(-.2, 0, 0), ...[.18, .34, .5, .64, .76].map(t => ring(.03, .3 * (1 - t) + .06, LT * t - .04, LT * t + .04, { seg: 26, b: .01 }).translate(.13 * (1 - t), 0, 0))]), M.pale], [merge([z(drum(.16, -.4, .4, { seg: 30 })), new T.ConeGeometry(.06, .5, 16).translate(0, LT - .12, 0)]), M.rose]];
  for (let i = 0; i < 7; i++) { const h = grp(root), a = i * K7; h.rotation.y = a; const q = new T.Group(); q.position.set(HR, HY, 0); h.add(q); const e = new T.Group(); e.position.y = LF; q.add(e); legs.push([q, e, i]);
    part('hinge' + i, h, [[merge([new T.BoxGeometry(.7, .8, .16).translate(HR - .1, HY - .1, .48), new T.BoxGeometry(.7, .8, .16).translate(HR - .1, HY - .1, -.48), new T.BoxGeometry(.5, .34, 1.1).translate(HR - .14, HY - .6, 0)]), M.dark], [merge([-1, 1].map(s => z(drum(.12, s * .6 - .05, s * .6 + .05, { seg: 28 })).translate(HR, HY, 0))), M.film]], { dir: V(1, 0, 0), off: 1.4, ex: V(1.6, -.6, 0) }); bolt('fb' + i, h, V(HR + .1, HY - .6, 0), V(1, 0, 0), 2.2); part('petal' + i, q, fem, { dir: V(1, 0, 0), ex: V(1.2, 0, 0) }); part('shin' + i, e, shi, { dir: V(1, 0, 0) }) }
}
Object.values(P).forEach(o => o.q0 = o.g.quaternion.clone());

// 두 마디를 뻗어 (dx, dy)에 끝을 댄다. 무릎은 위로 꺾인다
function ik(q, e, dx, dy, a, b) { const D = Math.min(a + b - .02, Math.max(Math.abs(a - b) + .02, Math.hypot(dx, dy))), p = Math.atan2(dx, dy), A = Math.acos((a * a + D * D - b * b) / (2 * a * D)), t1 = p - A, t2 = Math.atan2(D * Math.sin(p) - a * Math.sin(t1), D * Math.cos(p) - a * Math.cos(t1)); q.rotation.z = -t1; e.rotation.z = t1 - t2 }
// ---------- 움직임. th 주축 각도, 나머지는 모두 여기서 따라 나온다
const ST = { t: 0, live: 0, stomp: V(), th: 0, open: 0, wob: 0, wa: 0, ex: 0 };
function pose() {
  const th = ST.th, b = th * ZS / (ZS + ZR); shaft.rotation.y = th; carrier.rotation.y = b; crank.rotation.y = th; cams.rotation.y = th / 6; crown.rotation.y = -b * 1.6;
  shaft.position.set(Math.cos(ST.wa) * ST.wob, 0, -Math.sin(ST.wa) * ST.wob);
  for (const [s, i] of plan) { const be = b + i * TAU / 3, ph = be + PI - PI / ZP + ZS * (be - th) / ZP; s.rotation.y = ph - be }
  for (const [rh, ph, a] of rods) { const d = th - a, sy = E * Math.sin(d), ga = Math.asin(-sy / LR); rh.rotation.y = a + ga - th; ph.position.x = E * Math.cos(d) + Math.sqrt(LR * LR - sy * sy) } // 핀에서 피스톤을 바라보는 각
  for (const [g, a] of taps) g.position.y = .045 * Math.cos(3 * (a - th / 6)) - .005;
  RG.forEach(([r, tl, w], i) => hoops[i].rotation.y = b * w);
  const f2 = b * RG[2][2], tn = Math.tan(RG[2][1]) * 4.95; for (const [g, a] of fol) g.position.y = RY + tn * Math.cos(a - f2) - .02 * 0 - .17 / Math.cos(RG[2][1]) + .0;
  const o = ST.open, lv = ST.live, t = ST.t, sm = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v) }, lf = root.position.y = 3.1 * sm(o * 1.6 - .6) + lv * .14 * Math.sin(t * .9);
  root.rotation.set(lv * .018 * Math.sin(t * .7), 0, lv * .018 * Math.cos(t * .53));
  for (const [q, e, i] of legs) { const u = sm(o * 1.9 - i * .06), c = (t * .16 + i * 3 / 7) % 1, st = lv * (c < .12 ? Math.sin(c / .12 * PI) : 0), r = 7.15 + (4.5 + .45 * Math.sin(i * 2.4)) * u + st * .5; ik(q, e, r - HR, -4.2 - lf - HY + Math.sin(u * PI) * 1.1 + st * 1.5, LF, LT); if (lv > .5 && ST.pc && ST.pc[i] < .12 && c >= .12 && ST.foot) ST.foot(i); (ST.pc ||= [])[i] = c }
  if (lv || ST.lv0) for (let i = 0; i < 7; i++) { const o = P['rib' + i]; o.g.position.copy(o.base).addScaledVector(az((i + .5) * K7, 1), lv * .13 * (.5 + .5 * Math.sin(t * 1.5))); ST.lv0 = lv }
  if (ST.ex || ST.ex0) { for (const n in P) { const o = P[n]; o.g.position.copy(o.base).addScaledVector(o.ex, ST.ex) } ST.ex0 = ST.ex }
}
pose();
