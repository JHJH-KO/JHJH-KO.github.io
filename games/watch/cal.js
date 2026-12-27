// 무브먼트별 부품 모델과 조립 규칙. 자동+날짜는 ETA 2824/2895 계열, 쿼츠는 ETA 955 계열, 디지털은 소형 LCD 모듈의 일반 구조를 따른 오리지널 설계다
Object.assign(XY, {
  rev1: [-4.2, 3.2], rev2: [-.85, 5.21], redw: [-6.3, -1.2], rotor: [0, 0], dint: [3.12, 1.8], dwheel: [7.27, 4.2],
  qw2: [0, 0], qw3: [-2.7, -2.7], qw1: [2.6, 1.5], qrotor: [4, 2.87], qbat: [-8.2, 3.6]
});
const AZ = { pallet: 1.75, qw1: 2.5, qw2: 2.5, qw3: 2.5, qrotor: 2.5 };
Object.assign(SCR, {
  dial: { z: .06, p: [[13.35, 3.9], [9.4, -10.1]], k: 0 }, clamp: { z: .92, p: [[11.5, 8.1], [6.7, -12.5]], k: 1 },
  hhand: { z: 4.6, p: [[0, 0]], k: 4, s: 1 }, mhand: { z: 5, p: [[0, 0]], k: 4, s: 1 }, shand: { z: 4.2, p: [[0, -7.5]], k: 4, s: 1 }, cannon: { z: 4.1, p: [[0, 0]], k: 4, s: 1 },
  mspring: { z: 1.7, p: [XY.barrel], k: 6 }, strap: { z: 3.4, p: [[0, 22], [0, -22]], k: 5 },
  aframe: { z: 4.95, p: [[-2.2, -6], [4.6, -6.6]], k: 1 }, lowerb: { z: 5.68, p: [[-3.7, 6.3]], k: 0 }, rotor: { z: 6.42, p: [[0, 0]], k: 2 },
  dplate: { z: 3.52, p: [[-9.2, -7.6]], k: 0, s: 1 },
  qbridge: { z: 2.5, p: [[-5.9, -4.6]], k: 1 }, qmod: { z: 1.9, p: [[-3.6, 10.9], [10.6, 6.6]], k: 0 }, qshield: { z: 3.2, p: [[11.4, -2.4]], k: 0 }, qbrid: { z: 3.1, p: [[-10.4, -3.4]], k: 0 },
  dclip: { z: 1.6, p: [[-11.6, 8], [11.6, 8], [-11.6, -8], [11.6, -8]], k: 7 }
});
const blob = (pts, n = 90) => new T.Shape(new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), true, 'centripetal').getPoints(n).slice(0, -1).map(v => new T.Vector2(v.x, v.y)));
const rrect = (w, h, r, cx = 0, cy = 0) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(cx - a + r, cy - b); s.lineTo(cx + a - r, cy - b); s.quadraticCurveTo(cx + a, cy - b, cx + a, cy - b + r); s.lineTo(cx + a, cy + b - r); s.quadraticCurveTo(cx + a, cy + b, cx + a - r, cy + b); s.lineTo(cx - a + r, cy + b); s.quadraticCurveTo(cx - a, cy + b, cx - a, cy + b - r); s.lineTo(cx - a, cy - b + r); s.quadraticCurveTo(cx - a, cy - b, cx - a + r, cy - b); return s };
const holeP = s => { const p = new T.Path(); p.setFromPoints(s.getPoints(12)); return p };
const Q = {
  pcb: std({ color: 0x1f6b45, roughness: .42, metalness: .05 }), pad: std({ color: 0xf2c768, metalness: 1, roughness: .28 }), ic: std({ color: 0x0c0d0e, roughness: .32 }), black: std({ color: 0x1d1f22, roughness: .55 }), white: std({ color: 0xe9ebe8, roughness: .5 }),
  copper: std({ color: 0xd9793f, metalness: 1, roughness: .34 }), silver: std({ color: 0xdfe3e6, metalness: 1, roughness: .24 }), clear: new T.MeshPhysicalMaterial({ color: 0xbfe6f2, roughness: .05, transparent: true, opacity: .35, clearcoat: 1, depthWrite: false }), rubber: std({ color: 0x141516, roughness: .9 })
};
const at = (m, x, y, z = 0) => { m.position.x += x; m.position.y += y; m.position.z += z; return m };
const label = (w, h, sc, f) => { const c = cv(w * sc | 0, h * sc | 0, g => f(g, w * sc, h * sc)), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })) };

Object.assign(BUILD, {
  clamp() {
    const g = new T.Group(); for (const [x, y] of SCR.clamp.p) { const a = Math.atan2(y, x), s = new T.Shape(); s.moveTo(-1.6, -1.1); s.lineTo(1.2, -1.3); s.quadraticCurveTo(2.9, -1.2, 2.9, 0); s.quadraticCurveTo(2.9, 1.2, 1.2, 1.3); s.lineTo(-1.6, 1.1); s.quadraticCurveTo(-2, 0, -1.6, -1.1); s.holes.push(new T.Path(circ(.5, 24))); const m = ext(s, .42, .08, M.steel, .5, 3); m.position.x = x; m.position.y = y; m.rotation.z = a; g.add(m) } return g;
  },
  // ---- 자동 감기
  aframe() {
    const g = new T.Group(), s = new T.Shape(bridgePts(9.3, [[.88, -.47, 5.2], [-.1, 1, 7.7]])); s.holes.push(new T.Path(circ(1.7, 48)));
    for (const [x, y] of SCR.aframe.p) s.holes.push(new T.Path(circ(.5, 24, x, y))); g.add(ext(s, .35, .09, [M.bridge, M.polish], 4.6, 3), cyl(1.68, 1.2, M.steel, 0, 0, 5.2, 48));
    for (const k of ['rev1', 'rev2', 'redw']) g.add(cyl(.16, .9, M.polish, ...XY[k], 5.2, 16)); for (const [x, y] of SCR.aframe.p) g.add(cyl(.9, 1.3, M.plate, x, y, 3.95, 28)); g.add(cyl(.45, .75, M.steel, -3.7, 6.3, 5.25, 24)); return g;
  },
  rev1: o => { const g = new T.Group(); g.position.set(...XY.rev1, 0); g.add(ext(spokes(gearShape(40, .1, o.w && 4), .55, 1.55, 6, .12), .16, .03, M.gilt, 4.99, 2), ext(gearShape(40, .1), .14, .03, M.steel, 5.19, 2), ext(gearShape(14, .1), .12, .02, M.steel, 5.34, 1)); return g },
  rev2: () => { const g = new T.Group(); g.position.set(...XY.rev2, 0); g.add(ext(spokes(gearShape(40, .1), .55, 1.55, 6, .12), .16, .03, M.gilt, 4.99, 2), ext(gearShape(40, .1), .14, .03, M.steel, 5.19, 2)); return g },
  redw: () => { const g = new T.Group(); g.position.set(...XY.redw, 0); g.add(ext(spokes(gearShape(57, .1), .6, 2.3, 5, .16), .18, .03, [turned(2.9, { color: 0xf6d18c, roughness: .26 }), M.gilt], 5.02, 2), ext(gearShape(10, .13), .9, .04, M.steel, 4.45, 2)); return g },
  lowerb() {
    const g = new T.Group(), s = blob([[-8.6, -2.2], [-7.4, -3.7], [-5, -3.2], [-4.6, -.6], [-2.6, 2.2], [.8, 3.9], [1.1, 6.2], [-1.6, 7.2], [-4.6, 7.3], [-6.4, 5], [-7.2, 2]]); for (const k of ['rev1', 'rev2', 'redw']) s.holes.push(new T.Path(circ(.5, 24, ...XY[k]))); s.holes.push(new T.Path(circ(.36, 20, -3.7, 6.3)));
    g.add(ext(s, .24, .07, [M.bridge, M.polish], 5.46, 3)); for (const k of ['rev1', 'rev2', 'redw']) jewel(g, ...XY[k], 5.68, .5); return g;
  },
  rotor() {
    const g = new T.Group(), w = new T.Shape(); w.absarc(0, 0, 10.6, PI, TAU); w.lineTo(3, .5); w.absarc(0, 0, 2.6, .2, PI - .2); w.lineTo(-3, .5); w.lineTo(-10.6, 0); w.holes.push(new T.Path(circ(1.9, 48)));
    for (const [a, b] of [[PI + .35, PI * 1.5 - .16], [PI * 1.5 + .16, TAU - .35]]) { const p = []; for (let i = 0; i <= 20; i++) { const t = a + (b - a) * i / 20; p.push(new T.Vector2(Math.cos(t) * 8.8, Math.sin(t) * 8.8)) } for (let i = 20; i >= 0; i--) { const t = a + .16 + (b - a - .32) * i / 20; p.push(new T.Vector2(Math.cos(t) * 4.4, Math.sin(t) * 4.4)) } w.holes.push(new T.Path(p)) }
    const r = new T.Shape(); r.absarc(0, 0, 13.9, PI - .06, TAU + .06); r.absarc(0, 0, 10.4, TAU + .02, PI - .02, true);
    g.add(ext(w, .3, .08, [M.bridge, M.polish], 5.95, 3), ext(r, 1.3, .16, [turned(13.9, { color: 0xf6d18c, roughness: .25 }, 40, .5), M.gilt], 5.42, 3), ext(gearShape(66, .1), .16, .03, M.steel, 5.19, 2));
    const ring = new T.Shape(circ(1.95, 48)); ring.holes.push(new T.Path(circ(1.25, 40))); g.add(ext(ring, .5, .08, M.steel, 5.9), cyl(.85, .4, M.steel, 0, 0, 6.2, 32)); for (let i = 0; i < 7; i++) g.add(mesh(new T.SphereGeometry(.19, 16, 12), M.polish, Math.cos(i / 7 * TAU) * 1.05, Math.sin(i / 7 * TAU) * 1.05, 6.25));
    const t = label(12, 1.1, 60, (x, w, h) => { x.fillStyle = '#5e430f'; x.font = `600 ${h * .72}px Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AUTOMATIC  25 JEWELS', w / 2, h / 2) }); t.position.set(0, -12.1, 6.74); g.add(t); return g;
  },
  // ---- 날짜
  dint() { const g = new T.Group(); g.position.set(...XY.dint, 0); g.add(ext(spokes(cyc0(32, .15, 16, MECH.WH), .5, 1.8, 5, .14), .2, .03, M.gilt, -3.08, 2), cyl(.22, 1.6, M.steel, 0, 0, -2.4, 18)); return g },
  dwheel() { const g = new T.Group(); g.position.set(...XY.dwheel, 0); const s = new T.Shape(); s.moveTo(-.4, 0); s.lineTo(-.24, 1.55); s.lineTo(.12, 1.75); s.lineTo(.3, 1.5); s.lineTo(.4, 0); g.add(ext(cyc0(32, .15, 32, MECH.WH), .2, .03, M.gilt, -3.06, 2), ext(s, .18, .03, M.steel, -3.28, 2), cyl(.4, .3, M.steel, 0, 0, -3.2, 24), cyl(.2, 1.6, M.steel, 0, 0, -2.4, 18)); return g },
  dring() {
    const g = new T.Group(), f = new T.Group(); f.rotation.y = PI; const p = []; for (let i = 0; i < 31; i++) { const a = i / 31 * TAU, q = (r, d) => p.push(new T.Vector2(Math.cos(a + d) * r, Math.sin(a + d) * r)); q(10, -.09); q(9.35, -.03); q(9.35, .02); q(10, .03) }
    const s = new T.Shape(circ(13.5, 128)); s.holes.push(new T.Path(p)); const b = ext(s, .2, .03, Q.white, 3.12, 2);
    const c = cv(2048, 2048, (x, w) => { x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); const K = w / 27; x.fillStyle = '#17181a'; x.font = `600 ${1.75 * K}px "Gill Sans","Trebuchet MS",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 31; i++) { x.save(); x.rotate(-i / 31 * TAU); x.translate(11.55 * K, 0); x.fillText(i + 1, 0, .06 * K); x.restore() } });
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const fg = new T.ShapeGeometry(s), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 27 + .5, uv.getY(i) / 27 + .5); f.add(b, mesh(fg, new T.MeshStandardMaterial({ map: t, roughness: .6 }), 0, 0, 3.325)); g.add(f); g.rot = f; return g;
  },
  djump() { const g = new T.Group(), s = new T.Shape(); s.moveTo(-6.6, -5.2); s.quadraticCurveTo(-7.8, -4.6, -8.2, -5.2); s.lineTo(-9.2, -6.6); s.lineTo(-9.75, -6.1); s.lineTo(-8.8, -4.6); s.quadraticCurveTo(-7.8, -3.4, -6.4, -4.4); g.add(ext(s, .18, .03, M.steel, -3.3, 2), cyl(.4, .5, M.polish, -6.6, -4.9, -3, 20)); return g },
  dplate() { const g = new T.Group(), s = blob([[-10.4, -8.4], [-8.4, -9.4], [-5.8, -6.6], [-3.6, -4.2], [-4.6, -2.8], [-7.4, -3.4], [-9.6, -5.8]]); s.holes.push(new T.Path(circ(.36, 20, -9.2, -7.6))); g.add(ext(s, .16, .04, [M.steel, M.polish], -3.52, 2)); return g },
  // ---- 쿼츠
  qplate() {
    const g = new T.Group(), s = new T.Shape(circ(14.7, 160)); s.holes.push(new T.Path(circ(.8, 24))); const p = new T.Path();[[-14, -1.3], [-7.2, -1.3], [-7.2, 1.3], [-14, 1.3]].forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); s.holes.push(p);
    const m = turned(14.7, { color: 0xe9d9ae, roughness: .36 }, 20, .25); g.add(ext(s, 1.1, .12, [m, M.gilt], -1.6, 3)); const u = new T.Shape(circ(14.7, 160)); u.holes.push(new T.Path(circ(4.95, 96, ...XY.qbat)), new T.Path(circ(3.6, 48, ...XY.qw3))); g.add(ext(u, .5, .06, [m, M.gilt], -.5, 3));
    for (const [q, h] of [['qbridge', 2], ['qmod', 1.45], ['qshield', 2.8], ['qbrid', 2.85]]) for (const [x, y] of SCR[q].p) g.add(cyl(.75, h, M.brass, x, y, h / 2, 28)); for (const k of ['qw1', 'qw3', 'qrotor']) jewel(g, ...XY[k], .02, .4); return g;
  },
  stator() { // 로터를 감싸는 구멍과 코일 심지로 이어지는 두 다리
    const g = new T.Group(), s = new T.Shape();[[-1.6, 9.9], [-1.6, 8.3], [1.6, 7.6], [2.4, 4.4], [2.5, 1.9], [3.6, 1.3], [4.6, 1.3], [5.6, 1.9], [5.9, 4.2], [7.4, 7.6], [9.4, 8.3], [9.4, 9.9], [6.4, 9.6], [4.4, 5.6], [3.7, 5.6], [2.6, 9.6]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.holes.push(new T.Path(circ(.95, 48, ...XY.qrotor)));
    for (const [x, y] of [[-.6, 9.1], [8.4, 9.1]]) s.holes.push(new T.Path(circ(.3, 20, x, y))); g.add(ext(s, .4, .05, M.silver, .55, 2)); return g;
  },
  qrotor() { const g = arbor('qrotor', 0, 2.2, .16); g.add(cyl(.78, .55, std({ color: 0x5b5e66, metalness: .9, roughness: .32 }), 0, 0, .75, 36), ext(gearShape(8, .07), .55, .02, Q.white, 1.2, 1)); return g },
  qw1: o => { const g = arbor('qw1', 0, 2.2, .16); g.add(ext(spokes(gearShape(48, .07), .4, 1.3, 4, .12), .16, .025, M.gilt, 1.35, 1), pinion(10, .1, .45, 1.65)); return g },
  qw2: o => { const g = arbor('qw2', -4.7, 2.2, .2); g.add(ext(spokes(gearShape(50, .1), .5, 1.95, 4, .15), .16, .025, M.gilt, 1.78, 1), pinion(8, .1125, .5, .95)); return g },
  qw3: o => { const g = arbor('qw3', 0, 2.2, .18); g.add(ext(spokes(gearShape(60, .1125), .6, 2.6, 5, .18), .16, .025, M.gilt, 1.1, 1), pinion(10, .085, .6, .2)); return g },
  qbridge() { const g = new T.Group(), s = blob([[-7.2, -5.6], [-5.2, -6.6], [-1.6, -5.2], [1.6, -2.4], [4.6, .4], [6.1, 2.8], [4.6, 4.7], [2.2, 3.6], [-.4, 1.6], [-3.4, -.4], [-6.6, -2.6]]); for (const k of ['qw1', 'qw2', 'qw3', 'qrotor']) s.holes.push(new T.Path(circ(.55, 24, ...XY[k]))); s.holes.push(new T.Path(circ(.5, 24, -5.9, -4.6))); g.add(ext(s, .45, .1, [M.bridge, M.polish], 2.05, 3)); for (const k of ['qw1', 'qw2', 'qw3', 'qrotor']) jewel(g, ...XY[k], 2.48, .45); return g },
  qspacer() { const g = new T.Group(), s = blob([[-3.4, 7], [-1, 6.6], [1, 7.2], [2, 5.2], [6.8, 5], [9.4, 3.2], [8.2, -2.6], [3.6, -5.6], [1.6, -9.4], [5, -12.6], [10.6, -8.6], [13, -1], [12.4, 5.2], [8, 11.4], [0, 13], [-4.8, 11.6]], 160); for (const [x, y] of SCR.qmod.p) s.holes.push(new T.Path(circ(.8, 24, x, y))); g.add(ext(s, .3, .05, Q.black, 1.0, 2)); return g },
  qmod(o) { // 회로 기판: IC, 수정 진동자, 코일
    const g = new T.Group(), s = blob([[-4.8, 9.9], [-3.2, 9.6], [-2.2, 10.7], [8, 10.7], [9.4, 9], [9.6, 5], [8.4, -1], [4.2, -5.4], [2.2, -9.2], [5, -12.2], [10.4, -8.6], [12.8, -1], [12.3, 5.4], [8, 12.4], [0, 13.2], [-5, 12]], 180); for (const [x, y] of SCR.qmod.p) s.holes.push(new T.Path(circ(.42, 24, x, y))); g.add(ext(s, .35, .04, Q.pcb, 1.4, 2));
    for (const pts of [[[10, 5.4], [10.4, 1], [9.6, -2.6]], [[11, 4], [11.4, -.4], [10, -4]], [[-1.4, 11.9], [4, 12.1], [8.4, 10.8], [10.4, 6.8]], [[7.6, -5.6], [6.6, -7.4]], [[8.6, -5.2], [7.8, -7.6]]]) g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 1.75))), 30, .09, 6), Q.pad));
    const ic = mesh(new T.SphereGeometry(1.7, 32, 16), Q.ic, 9, -3.7, 1.75); ic.scale.z = .42; const xt = cyl(.72, 4.4, Q.silver, 5.8, -9.6, 2.35, 32); xt.rotation.set(0, PI / 2, 0); xt.rotation.z = 0; xt.geometry = new T.CylinderGeometry(.72, .72, 4.4, 32); xt.rotation.set(0, 0, -.62); g.add(ic, xt);
    const cl = mesh(new T.CylinderGeometry(1.05, 1.05, 7.2, 48), Q.copper, 3.9, 9.1, 2.0); cl.rotation.z = PI / 2; g.add(cl); for (let i = 0; i < 44; i++) { const t = new T.Mesh(new T.TorusGeometry(1.06, .045, 6, 36), Q.copper); t.rotation.y = PI / 2; t.position.set(.42 + i * .162, 9.1, 2.0); g.add(t) }
    for (const x of [-.6, 8.4]) { g.add(mesh(new T.BoxGeometry(1.8, 1.5, .4), Q.silver, x, 9.1, 1.15)); const sh = new T.Shape(circ(1.25, 36)); const f = ext(sh, .16, .03, Q.black, 0); f.rotation.y = PI / 2; f.position.set(x < 0 ? .16 : 7.5, 9.1, 2.0); g.add(f) }
    for (const x of [1.4, 6.4]) g.add(cyl(.55, .06, Q.pad, x, 11.9, 1.78, 28)); const nt = ext(blob([[-5, 11.6], [-5.4, 10.6], [-8, 5.4], [-9.2, 3.6], [-8, 3], [-6.6, 5], [-3.8, 9.8], [-3.6, 11]]), .12, .02, Q.pad, -.44, 1); g.add(nt); if (o.br) { const b = mesh(new T.SphereGeometry(.5, 16, 10), std({ color: 0x3f9c86, roughness: .9 }), .3, 10.1, 2.3); b.scale.z = .5; g.add(b) } return g;
  },
  qshield() { const g = new T.Group(), s = blob([[-1.8, 7.6], [9.6, 7.6], [12.6, 4], [12.9, -2.6], [11.4, -3.8], [10, -2.4], [10.2, 2], [8.6, 5.2], [6.6, 7]]), c = new T.Shape(); c.moveTo(-1, 7.7); c.lineTo(8.8, 7.7); c.lineTo(8.8, 10.5); c.lineTo(-1, 10.5); s.holes.push(new T.Path(circ(.36, 20, 11.4, -2.4))); g.add(ext(s, .18, .04, M.steel, 3.0, 2), ext(c, .18, .04, M.steel, 3.12, 2)); return g },
  qins() { const g = new T.Group(), s = new T.Shape(circ(5, 80, ...XY.qbat)); s.holes.push(new T.Path(circ(2.2, 40, ...XY.qbat))); g.add(ext(s, .1, .02, std({ color: 0xd9a23a, roughness: .35 }), -.42, 1)); return g },
  qbat(o) { const g = new T.Group(); g.position.set(...XY.qbat, 0); g.add(cyl(4.6, 2.3, Q.silver, 0, 0, 1.45, 80), ext(new T.Shape(circ(4.72, 80)), .5, .18, [turned(4.7, { color: 0xe4e8ea, roughness: .25 }, 20, .4), Q.silver], 2.35, 3), cyl(3.6, .3, Q.silver, 0, 0, .2, 64)); const t = label(8, 8, 60, (x, w) => { x.translate(w / 2, w / 2); x.fillStyle = 'rgba(30,34,38,.85)'; x.textAlign = 'center'; x.font = `600 ${w * .13}px sans-serif`; x.fillText('SR920SW', 0, -w * .05); x.font = `500 ${w * .09}px sans-serif`; x.fillText('1.55V 산화은', 0, w * .09); x.font = `600 ${w * .22}px sans-serif`; x.fillText('+', 0, w * .33) }); t.position.z = 2.87; g.add(t); if (o.br) { const r = mesh(new T.TorusGeometry(4.4, .16, 8, 60, 1.6), std({ color: 0xcfe0d8, roughness: 1 }), 0, 0, 2.6); g.add(r) } return g },
  qbrid() { const g = new T.Group(), s = blob([[-11.4, -4.3], [-9.6, -4.3], [-8.4, -1.4], [-5.4, 1.4], [-4.6, 5], [-6.2, 6.4], [-6.9, 4.4], [-7.4, 2.4], [-9.8, 1.2], [-11.4, -1.6]]); s.holes.push(new T.Path(circ(.36, 20, -10.4, -3.4))); g.add(ext(s, .18, .04, M.steel, 2.92, 2)); return g },
  // ---- 디지털
  dcase(o) {
    const c = RESC[o.sku.split(':')[1]], m = std({ color: c, roughness: .52, metalness: 0 }), g = new T.Group(), f = new T.Group(); f.rotation.y = PI;
    const out = blob([[-16.6, 9], [-14.4, 15.4], [-10.6, 18.2], [0, 18.6], [10.6, 18.2], [14.4, 15.4], [16.6, 9], [17, 0], [16.6, -9], [14.4, -15.4], [10.6, -18.2], [0, -18.6], [-10.6, -18.2], [-14.4, -15.4], [-16.6, -9], [-17, 0]], 200), cav = rrect(26.2, 25, 3), a = out.clone(); a.holes = [holeP(cav)]; for (const [x, y] of CAL.lcd.scr.back.p) a.holes.push(new T.Path(circ(.55, 20, x, y)));
    f.add(ext(a, 6.6, .5, m, -3.2, 4)); const fr = blob([[-15.6, 8.6], [-13.6, 14.4], [-10, 17], [0, 17.3], [10, 17], [13.6, 14.4], [15.6, 8.6], [15.9, 0], [15.6, -8.6], [13.6, -14.4], [10, -17], [0, -17.3], [-10, -17], [-13.6, -14.4], [-15.6, -8.6], [-15.9, 0]], 200); fr.holes = [holeP(rrect(23.4, 21.6, 1.6))]; f.add(ext(fr, 2, .6, m, 3.4, 4));
    const pr = label(23.6, 21.8, 44, (x, w, h) => { const K = w / 23.6; x.fillStyle = '#191b1e'; x.fillRect(0, 0, w, h); x.clearRect(2 * K, 5.1 * K, 19.6 * K, 9.6 * K); x.strokeStyle = '#c9a24a'; x.lineWidth = .18 * K; x.strokeRect(1.3 * K, 4.4 * K, 21 * K, 11 * K); x.strokeStyle = '#5fa0c9'; x.lineWidth = .3 * K; x.beginPath(); x.moveTo(1.3 * K, 3.6 * K); x.lineTo(22.3 * K, 3.6 * K); x.stroke(); x.textAlign = 'center'; x.fillStyle = '#f0f1ee'; x.font = `600 ${2.1 * K}px "Trebuchet MS",sans-serif`; x.fillText(o.brand || '', w / 2, 2.7 * K); x.font = `600 ${1.05 * K}px sans-serif`; x.fillStyle = '#9fd0ea'; x.fillText('알람  스톱워치  조명', w / 2, 17.6 * K); x.fillStyle = '#e4e5e0'; x.fillText('생활 방수', w / 2, 19.8 * K) }); pr.position.z = 3.5; f.add(pr);
    const gl = mesh(new T.PlaneGeometry(23.4, 21.6), M.glass, 0, 0, 5.05); gl.castShadow = false; f.add(gl); for (const [x, y] of [[17.2, 8.5], [17.2, -8.5], [-17.2, -8.5]]) { const b = mesh(new T.CylinderGeometry(1.1, 1.1, 1.6, 28), M.steel, x, y, .4); b.rotation.z = PI / 2; f.add(b) } g.add(f); return g;
  },
  dframe() { const g = new T.Group(), s = rrect(25, 23.8, 2.6); s.holes.push(holeP(rrect(20.2, 10.8, .6, 0, 1))); g.add(ext(s, .9, .12, Q.white, -3.2, 2)); const r = rrect(25, 23.8, 2.6); r.holes = [holeP(rrect(23.2, 22, 2))]; g.add(ext(r, 1.9, .1, Q.white, -2.4, 2)); return g },
  dlcd(o) {
    const g = new T.Group(), f = new T.Group(); f.rotation.y = PI; const c = document.createElement('canvas'); c.width = 1000; c.height = 520; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    f.add(mesh(new T.BoxGeometry(20, 10.6, .5), std({ color: 0x9aa68c, roughness: .3 }), 0, 1, 2.75)); const p = new T.Mesh(new T.PlaneGeometry(19.6, 10.2), new T.MeshStandardMaterial({ map: t, roughness: .28 })); p.position.set(0, 1, 3.01); f.add(p); const e = mesh(new T.BoxGeometry(18.4, 1.3, .06), Q.clear, 0, 5.4, 2.48); f.add(e); g.add(f); g.cv = c; g.tx = t; return g;
  },
  dguide() { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(20, 9, .3), Q.clear, 0, .2, -2.3), mesh(new T.BoxGeometry(1.4, 1.2, .5), std({ color: 0x6fbf5a, roughness: .3, emissive: 0x0c2a08 }), -10.4, -1, -2.2)); return g },
  dzebra(o) { const g = new T.Group(), t = tex(cv(512, 16, (x, w, h) => { x.fillStyle = o.d ? '#8c8378' : '#e9b7b4'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1c'; for (let i = 0; i < w; i += 5) x.fillRect(i, 0, 2.4, h) }), 1); t.encoding = T.sRGBEncoding; g.add(mesh(new T.BoxGeometry(18.6, 1.4, 1.35), new T.MeshStandardMaterial({ map: t, roughness: .8 }), 0, 5.4, -1.75)); return g },
  dpcb() {
    const g = new T.Group(), s = rrect(22.8, 21.6, 2.2); s.holes.push(new T.Path(circ(.7, 24, 8.6, 9))); g.add(ext(s, .5, .05, Q.pcb, -.95, 2)); const ic = mesh(new T.SphereGeometry(3, 32, 16), Q.ic, -4.6, -1, -1); ic.scale.z = .22; g.add(ic); const xt = mesh(new T.CylinderGeometry(.75, .75, 5, 28), Q.silver, 7.6, -7.6, -.1); xt.rotation.z = PI / 2; g.add(xt);
    for (const [x, y] of [[-8.6, -8.8], [8.6, 4.4], [-9.6, 6]]) g.add(cyl(.65, .06, Q.pad, x, y, -.42, 28)); g.add(cyl(.62, .08, Q.pad, 8.6, 9, -.6, 28)); for (let i = 0; i < 26; i++) g.add(mesh(new T.BoxGeometry(.36, 1.2, .04), Q.pad, -8.75 + i * .7, 8.2, -.43)); const t = label(4, 1.6, 60, (x, w, h) => { x.fillStyle = '#eef6ee'; x.font = `700 ${h * .8}px sans-serif`; x.textAlign = 'center'; x.fillText('AC', w / 2, h * .78) }); t.position.set(5.4, 9, -.42); g.add(t); return g;
  },
  dbat() { const g = new T.Group(); g.add(ext(new T.Shape(circ(9.2, 96)), 1.6, .3, [turned(9.2, { color: 0xe4e8ea, roughness: .27 }, 18, .4), Q.silver], -.35, 3)); const t = label(15, 15, 50, (x, w) => { x.translate(w / 2, w / 2); x.fillStyle = 'rgba(30,34,38,.85)'; x.textAlign = 'center'; x.font = `600 ${w * .12}px sans-serif`; x.fillText('CR2016', 0, -w * .04); x.font = `500 ${w * .08}px sans-serif`; x.fillText('3V 리튬', 0, w * .08); x.font = `600 ${w * .18}px sans-serif`; x.fillText('+', 0, w * .3) }); t.position.z = 1.27; g.add(t); return g },
  dclip() { const g = new T.Group(), s = rrect(22, 20.8, 2); s.holes.push(new T.Path(circ(5.6, 64, 0, -1)), new T.Path(circ(1, 24, 8.6, 9)), new T.Path(circ(1.1, 24, -8.6, -8.8))); g.add(ext(s, .25, .05, [turned(14, { color: 0xdfe3e6, roughness: .3 }, 20, .3), M.steel], 1.34, 2)); for (const [x, y] of SCR.dclip.p) { const a = mesh(new T.BoxGeometry(.3, 3, 2.7), M.steel, Math.sign(x) * 11.75, y, .1); g.add(a, mesh(new T.BoxGeometry(1, 3, .28), M.steel, Math.sign(x) * 11.35, y, 1.45)) } return g },
  dspr() { const g = new T.Group(), p = []; for (let i = 0; i <= 140; i++) { const t = i / 140; p.push(new T.Vector3(-8.6 + Math.cos(t * 7 * TAU) * .62, -8.8 + Math.sin(t * 7 * TAU) * .62, -.35 + t * 3.5)) } g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 260, .1, 7), M.gilt)); return g },
  gasket() { const g = new T.Group(), s = rrect(28, 27, 4); s.holes.push(holeP(rrect(26.8, 25.8, 3.5))); g.add(ext(s, .5, .2, Q.rubber, 3.0, 3)); return g }
});
const RESC = { black: 0x24262a, navy: 0x24375f, olive: 0x5b6242, red: 0x9c2f2c }, RESN = { black: '검정', navy: '남색', olive: '올리브', red: '빨강' };
{ const b = BUILD.back; BUILD.back = o => { if (o.cal !== 'lcd') { const g = b(o); if (o.cal === 'auto') g.children.forEach(c => c.position.z += 2.6); return g }
  const g = new T.Group(), s = rrect(29.8, 33, 5); for (const [x, y] of CAL.lcd.scr.back.p) s.holes.push(new T.Path(circ(.45, 20, x, y))); g.add(ext(s, .6, .15, [aniso(std({ color: 0xd6dade, metalness: 1, roughness: .3 }), 0, .7), M.steel], 3.3, 3)); const t = label(24, 16, 44, (x, w, h) => { x.fillStyle = 'rgba(20,22,24,.8)'; x.textAlign = 'center'; x.font = `600 ${h * .11}px sans-serif`; x.fillText(o.brand + ' 시계방', w / 2, h * .3); x.font = `500 ${h * .08}px sans-serif`; x.fillText('STAINLESS STEEL BACK', w / 2, h * .5); x.fillText('생활 방수  CR2016', w / 2, h * .66) }); t.position.z = 3.915; g.add(t); return g } }

// ---------- 부품 설명
const HAND0 = ['clutch', 'setw', 'slever', 'yoke', 'kcover'];
const CAL = {
  man: {
    n: '수동 17석', sku: 'set', ty: 'm', pl: 'plate', base: ['barrel', 'mspring', 'arbor', 'lid'],
    ord: ['mspring', 'arbor', 'lid', 'barrel', 'third', 'escape', 'fourth', 'center', 'bbridge', 'tbridge', 'ratchet', 'crownw', 'click', 'pallet', 'pcock', 'balance', 'shock', 'wpinion', 'clutch', 'setw', 'slever', 'yoke', 'kcover', 'cannon', 'minutew', 'hourw', 'dial', 'shand', 'hhand', 'mhand', 'case', 'stem', 'clamp', 'back', 'strap'], k: {},
    flow: '태엽 → 태엽통 → 중심 바퀴 → 3번 → 4번(초침) → 이스케이프 휠 → 앙크 → 밸런스', real: 'ETA 6497, 페세우(Peseux) 7001처럼 6시에 작은 초침이 있는 수동 무브먼트의 구조입니다.'
  },
  auto: {
    n: '자동 25석 + 날짜', sku: 'set:auto', ty: 'm', pl: 'plate',
    ord: ['mspring', 'arbor', 'lid', 'barrel', 'third', 'escape', 'fourth', 'center', 'bbridge', 'tbridge', 'ratchet', 'crownw', 'click', 'pallet', 'pcock', 'balance', 'shock', 'wpinion', 'clutch', 'setw', 'slever', 'yoke', 'kcover', 'cannon', 'minutew', 'hourw', 'dint', 'dwheel', 'dring', 'djump', 'dplate', 'dial', 'shand', 'hhand', 'mhand', 'case', 'stem', 'clamp', 'rev2', 'rev1', 'redw', 'lowerb', 'aframe', 'rotor', 'back', 'strap'],
    k: { dial: ['hourw', 'kcover', 'dplate'], rotor: ['aframe', 'balance', 'pcock'], back: ['rotor', 'clamp'], case: ['mhand', 'shock', 'click', 'crownw'] }, fd: .8, bd: 2.6,
    flow: '회전추 → 역전 바퀴 → 감속 바퀴 → 각혈차 → 태엽, 그다음은 수동과 같음. 시침 바퀴 → 중간 바퀴 → 날짜 넘김 바퀴 → 날짜판', real: 'ETA 2824와 2895 계열의 구조입니다. 자동 기구를 따로 조립해 나사 2개로 얹고, 회전추는 볼베어링에 나사 1개로 답니다.'
  },
  qz: {
    n: '쿼츠 3침', sku: 'set:qz', ty: 'q', pl: 'qplate',
    ord: ['stator', 'qw3', 'qrotor', 'qw2', 'qw1', 'qbridge', 'clutch', 'setw', 'slever', 'yoke', 'kcover', 'cannon', 'minutew', 'hourw', 'qspacer', 'qins', 'qmod', 'qshield', 'qbat', 'qbrid', 'dial', 'hhand', 'mhand', 'shand', 'case', 'stem', 'clamp', 'back', 'strap'],
    k: { clutch: [], slever: ['clutch'], cannon: ['qbridge'], dial: ['hourw', 'kcover'], hhand: ['dial'], shand: ['mhand'], case: ['shand', 'qbrid'] }, scr: { dial: { z: .06, p: [[-3.8, -13.2], [13.75, 1.2]], k: 0 }, shand: { z: 5.3, p: [[0, 0]], k: 4, s: 1 } },
    flow: '배터리 → 회로(수정 진동자, IC) → 코일 → 스테이터 → 로터 → 바퀴 → 초침', real: 'ETA 955 계열의 구조입니다. IC가 1초에 한 번 코일에 전류를 흘리면 자석 로터가 반 바퀴씩 돕니다.'
  },
  lcd: {
    n: '디지털 LCD', sku: 'set:lcd', ty: 'd', pl: 'dcase',
    ord: ['dlcd', 'dguide', 'dzebra', 'dpcb', 'dbat', 'dclip', 'dframe', 'dspr', 'gasket', 'back', 'strap'], k: { back: ['gasket', 'dspr'], strap: [] }, scr: { back: { z: 3.95, p: [[-12.6, 14.2], [12.6, 14.2], [-12.6, -14.2], [12.6, -14.2]], k: 0 } },
    flow: '배터리 → 기판(IC, 수정 진동자) → 제브라 고무 → 액정. 부저 소리는 스프링 → 뒷뚜껑의 피에조판', real: '1989년 이후 널리 쓰인 소형 디지털 모듈의 구조입니다. 기판과 액정은 납땜이 아니라 줄무늬 고무로 이어집니다.'
  }
};
const PX = {
  clamp: { n: '케이싱 클램프', s: 0, k: ['stem'], d: '무브먼트를 케이스 안쪽 턱에 붙잡아 두는 쇠붙이 두 개입니다.' },
  aframe: { n: '자동 기구', s: 0, k: ['lowerb', 'clamp'], d: '바퀴를 품은 자동 감기 장치 전체. 나사 두 개로 고정합니다.' },
  rev1: { n: '역전 바퀴', s: -1, k: [], h: 'aframe', d: '회전추가 어느 쪽으로 돌아도 한 방향으로 바꿔 줍니다.' }, rev2: { n: '보조 역전 바퀴', s: -1, k: [], h: 'aframe', d: '역전 바퀴와 짝을 이룹니다.' }, redw: { n: '감속 바퀴', s: -1, k: [], h: 'aframe', d: '회전추의 빠른 회전을 느리고 센 힘으로 바꿉니다.' }, lowerb: { n: '자동 기구 덮개', s: -1, k: ['rev1', 'rev2', 'redw'], h: 'aframe', d: '바퀴 세 개의 축을 잡습니다.' },
  rotor: { n: '회전추', s: 0, k: ['aframe'], d: '한쪽이 무거워 팔을 움직일 때마다 돌며 태엽을 감습니다.' },
  dint: { n: '날짜 중간 바퀴', s: 1, k: ['hourw'], d: '시침 바퀴의 12시간 회전을 24시간으로 늦춥니다.' }, dwheel: { n: '날짜 넘김 바퀴', s: 1, k: ['dint'], d: '하루에 한 바퀴 돌며 손가락으로 날짜판을 한 칸 밉니다.' }, dring: { n: '날짜판', s: 1, k: ['dwheel', 'kcover'], d: '안쪽에 이가 31개 있습니다. 숫자가 인쇄돼 있어 긁히기 쉽습니다.', pl: 1 }, djump: { n: '날짜 멈춤쇠', s: 1, k: ['dring'], d: '날짜판을 정확히 한 칸에 멈춰 세웁니다.' }, dplate: { n: '날짜 누름판', s: 1, k: ['djump'], d: '날짜 장치가 들뜨지 않게 누릅니다.' },
  stator: { n: '스테이터', s: 0, k: [], d: '코일의 자기장을 로터까지 이끄는 얇은 철판. 휘기 쉽습니다.' }, qrotor: { n: '로터', s: 0, k: ['stator'], d: '작은 자석. 1초에 반 바퀴씩 돕니다. 쇠 핀셋에 달라붙습니다.', pl: 1 }, qw3: { n: '3번 바퀴', s: 0, k: [], d: '초침 바퀴와 분침 쪽을 잇습니다.' }, qw2: { n: '초침 바퀴', s: 0, k: ['qw3'], d: '1분에 한 바퀴. 긴 축이 문자판까지 나와 초침이 꽂힙니다.' }, qw1: { n: '중간 바퀴', s: 0, k: ['qw2', 'qrotor'], d: '로터의 회전을 받아 초침 바퀴로 넘깁니다.' },
  qbridge: { n: '윤열 브리지', s: 0, k: ['qw1'], pv: ['qw3', 'qw1', 'qw2', 'qrotor'], d: '네 축을 한꺼번에 받칩니다. 나사는 하나입니다.' }, qspacer: { n: '모듈 받침', s: 0, k: ['qbridge'], d: '회로가 금속판에 닿지 않게 띄우는 플라스틱입니다.' }, qmod: { n: '전자 회로', s: 0, k: ['qspacer', 'qins'], d: 'IC, 수정 진동자, 코일이 한 덩어리입니다. 코일 선은 머리카락보다 가늡니다.', pl: 1 }, qshield: { n: '자기 차폐판', s: 0, k: ['qmod'], d: '외부 자석과 핀셋으로부터 코일을 지킵니다.' }, qins: { n: '배터리 절연판', s: 0, k: [], d: '배터리 옆면이 지판에 닿아 합선되는 걸 막습니다.' }, qbat: { n: '배터리', s: 0, k: ['qmod'], d: 'SR920SW 산화은 전지, 1.55V. 쇠 핀셋으로 집으면 합선됩니다.', pl: 1 }, qbrid: { n: '배터리 고정쇠', s: 0, k: ['qbat'], d: '배터리를 누르며 (+)극과 이어집니다.' },
  dframe: { n: '모듈', s: 0, k: ['dclip'], d: '액정부터 배터리까지 담은 틀. 통째로 케이스에 들어갑니다.' }, dlcd: { n: '액정', s: -1, k: [], h: 'dframe', d: '전극이 유리 가장자리에 줄지어 있습니다. 지문이 묻으면 글자가 빠집니다.', pl: 1 }, dguide: { n: '도광판', s: -1, k: ['dlcd'], h: 'dframe', d: '옆의 LED 빛을 액정 뒤로 퍼뜨립니다.' }, dzebra: { n: '제브라 고무', s: -1, k: ['dguide'], h: 'dframe', d: '전기가 통하는 줄과 안 통하는 줄이 번갈아 있어, 기판과 액정을 납땜 없이 잇습니다.', pl: 1 }, dpcb: { n: '기판', s: -1, k: ['dzebra'], h: 'dframe', d: '검은 덩어리가 IC, 은색 통이 32,768번 떠는 수정입니다.', pl: 1 }, dbat: { n: '배터리', s: -1, k: ['dpcb'], h: 'dframe', d: 'CR2016 리튬 전지, 3V. 쇠 핀셋으로 양극을 잡으면 합선됩니다.', pl: 1 }, dclip: { n: '배터리 판', s: -1, k: ['dbat'], h: 'dframe', d: '집게 네 곳이 틀에 걸려 전부를 눌러 줍니다.' }, dspr: { n: '부저 스프링', s: 0, k: ['dframe'], d: '기판과 뒷뚜껑의 피에조판을 이어 소리를 냅니다.' }, gasket: { n: '방수 고무', s: 0, k: ['dframe'], d: '꼬이거나 끼이면 물이 샙니다.' }
};
