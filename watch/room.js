// 작업대를 둘러싼 가게. 벽, 벽시계, 진열 선반, 쇼윈도. 게임 규칙과는 상관없는 배경이다
window.room = (() => {
  const clocks = [], pend = [], walls = [], HD = getComputedStyle(document.documentElement).getPropertyValue('--hd') || 'serif';
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(11), srgb = c => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t };
  const flat = (c, o) => new T.MeshBasicMaterial({ map: srgb(c), ...o });
  // 벽 쪽에는 해가 들지 않아 재질이 스스로 조금 밝다
  const mt = (c, o = {}, e = .3) => { const m = std({ color: c, roughness: .55, ...o }); m.emissive.copy(m.color).multiplyScalar(e); return m };
  const wdD = mt(0x5a3219), wdM = mt(0x8a5329), wdL = mt(0xb07a42), brs = mt(0xe0b25c, { metalness: 1, roughness: .28 }, .14), stl = mt(0xc9cdd0, { metalness: 1, roughness: .25 }, .12), blk = mt(0x1d1a18, {}, .1), crm = mt(0xe9dcc0), red = mt(0xa83428), grn = mt(0x2a6350), blu = mt(0x39607c), hnd = new T.MeshBasicMaterial({ color: 0x120e0b }), sec = new T.MeshBasicMaterial({ color: 0xa02018 });
  const q = (o, x, y, z) => { o.position.set(x, y, z); return o }, far = o => { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = false }); return o };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z), disc = (r, h, m, x = 0, y = 0, z = 0, s = 40) => cyl(r, h, m, x, y, z, s);
  const ring = (r, t, m, z = 0) => mesh(new T.TorusGeometry(r, t, 12, 56), m, 0, 0, z), pic = (w, h, c, x, y, z, o) => mesh(new T.PlaneGeometry(w, h), flat(c, o), x, y, z);

  // ---------- 문자판
  const face = (bg, ink, st) => flat(cv(256, 256, (g, w) => {
    const c = g.createRadialGradient(118, 108, 20, 128, 128, 128); c.addColorStop(0, bg[0]); c.addColorStop(1, bg[1]); g.fillStyle = c; g.fillRect(0, 0, w, w); g.translate(128, 128); g.fillStyle = g.strokeStyle = ink;
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * TAU / 60); g.fillRect(-(i % 5 ? .8 : 2), -120, i % 5 ? 1.6 : 4, i % 5 ? 6 : 11); g.restore() }
    if (st === 2) { for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.fillRect(-4, -106, 8, i % 3 ? 20 : 34); g.restore() } return }
    g.font = `700 ${st ? 25 : 31}px ${st ? 'Georgia,serif' : HD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.sin(a) * 90, y = -Math.cos(a) * 90; if (st) { g.save(); g.translate(x, y); g.rotate(a); g.fillText(R[i], 0, 0); g.restore() } else g.fillText(i || 12, x, y + 2) }
  }));
  const F = [face(['#fffaf0', '#e6d9bd'], '#241a12', 0), face(['#fbf1d6', '#d9c08c'], '#2a1a0e', 1), face(['#f4f4ef', '#cfd2cd'], '#23262a', 2), face(['#29564a', '#12332a'], '#f0e2bd', 2), face(['#f3e2c0', '#cda56a'], '#3a2110', 0)];
  // off: 가게 시계는 지금 시각을 가리킨다. 숫자를 주면 그 시각에 멈춘 시계
  const dial = (r, f, stop, z = 0) => {
    const g = new T.Group(), H = new T.Group(), N = new T.Group(), k = mesh(new T.CircleGeometry(r, 48), F[f]), bar = (l, w, m) => box(w, l, .3, m, 0, l * .5 - l * .14, 0), a = f === 3 ? brs : hnd; g.add(k, H, N); H.add(bar(r * .62, r * .085, a)); N.add(bar(r * .92, r * .055, a)); H.position.z = .5; N.position.z = .9; const c = { H, N, stop }; if (r > 9) { c.S = new T.Group(); c.S.add(bar(r * 1, r * .022, sec)); c.S.position.z = 1.3; g.add(c.S) } g.add(disc(r * .06, .8, a, 0, 0, 1.3, 16)); clocks.push(c); g.position.z = z; return g;
  };
  const round = (r, m, f, stop) => { const g = new T.Group(); g.add(disc(r * 1.12, 4, m, 0, 0, 2), ring(r * 1.08, r * .1, m, 4), ring(r * .99, r * .025, brs, 4.6), dial(r, f, stop, 4.2)); return g };
  const octa = (r, m, f) => { const g = new T.Group(), b = disc(r * 1.42, 5, m, 0, 0, 2.5, 8); b.rotation.z = PI / 8; g.add(b, ring(r * 1.05, r * .07, brs, 5), dial(r, f, undefined, 5.2), box(r * 1.1, r * 1.1, 4.4, m, 0, -r * 1.55, 2.2), box(r * .7, r * .6, .6, blk, 0, -r * 1.62, 4.5)); bob(g, r * .24, -r * 1.35, r * .55, 5.2); return g };
  function bob(g, r, y, l, z) { const p = new T.Group(); p.add(box(.7, l, .4, brs, 0, -l / 2, 0), disc(r, 1, brs, 0, -l, .3, 28)); q(p, 0, y, z); g.add(p); pend.push([p, rnd() * 6, Math.sqrt(30 / l)]) }
  const long = (w, h, m, f) => { const g = new T.Group(); g.add(box(w, h, 8, m, 0, 0, 4), box(w * 1.22, 3, 11, m, 0, h / 2 + 1, 5.5), box(w * .9, 4, 9, m, 0, h / 2 + 4, 4.5), box(w * 1.22, 3, 11, m, 0, -h / 2 - 1, 5.5), box(w * .66, h * .45, .6, blk, 0, -h * .2, 8.1), ring(w * .41, .9, brs, 8.4), dial(w * .39, f, undefined, 8.6)); g.children[5].position.y = g.children[6].position.y = h * .26; bob(g, w * .15, h * .02, h * .33, 9); return g };
  const cuckoo = () => { const g = new T.Group(), s = new T.Shape([[-15, -13], [15, -13], [15, 8], [0, 22], [-15, 8]].map(p => new T.Vector2(...p))); g.add(ext(s, 9, .3, wdM, 0)); for (const d of [-1, 1]) { const b = box(27, 2.4, 14, wdD, d * 9.2, 16.2, 6); b.rotation.z = d * -.75; g.add(b); g.add(box(.35, 26, .35, brs, d * 5, -26, 5), disc(1.9, 7, brs, 0, 0, 0, 14)); const c = g.children[g.children.length - 1]; c.rotation.x = PI / 2; c.position.set(d * 5, -40 + d * 3, 5) } g.add(box(6, 6, .6, grn, 0, 11, 9.5), dial(8, 1, undefined, 10)); g.children[g.children.length - 1].position.y = -2; bob(g, 2.6, -13, 14, 3); return g };
  // 세워 두는 시계. 바닥이 y 0
  const mantel = (m, f) => { const g = new T.Group(), s = new T.Shape(); s.moveTo(-26, 3); s.lineTo(26, 3); s.quadraticCurveTo(22, 9, 17, 10); s.absarc(0, 14, 17, -.1, PI + .1, false); s.quadraticCurveTo(-22, 9, -26, 3); g.add(ext(s, 13, .5, m, 0), box(58, 3, 17, m, 0, 1.5, 6.5), ring(11.4, .8, brs, 13.6), dial(11, f, undefined, 13.8)); g.children[2].position.y = g.children[3].position.y = 16; return g };
  const bell = (m, f, stop) => { const g = new T.Group(), c = new T.Group(); c.add(disc(12, 8, m, 0, 0, 0), ring(11.7, 1, m, 4), dial(10.8, f, stop, 4.3)); q(c, 0, 15, 0); g.add(c); for (const d of [-1, 1]) { const b = mesh(new T.SphereGeometry(5, 24, 12, 0, TAU, 0, PI / 2), stl, d * 6.6, 25.4, 0), l = disc(.9, 6, stl, 0, 0, 0, 12); b.rotation.z = d * -.5; l.rotation.set(PI / 2, 0, 0); l.rotation.z = d * .5; q(l, d * 7, 3, 0); g.add(b, l) } g.add(ring(4.4, .5, stl)); g.children[g.children.length - 1].position.y = 31; return g };
  const jar = (h, c) => { const g = new T.Group(), a = o => { o.rotation.x = -PI / 2; return o }, gl = M.glass.clone(); gl.opacity = .22; const v = a(disc(7, h, gl, 0, h / 2, 0)); v.layers.set(1); g.add(v, a(disc(7.3, 3, wdM, 0, h + 1.5, 0))); for (let i = 0; i < 9; i++) { const w = disc(1.8 + rnd() * 1.6, .7, i % 3 ? c : stl, (rnd() - .5) * 6, 1.5 + rnd() * h * .5, (rnd() - .5) * 6, 9); w.rotation.set(rnd() * 3, rnd() * 3, 0); g.add(w) } return g };

  // ---------- 그림으로 그리는 것들
  const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '20,9,3' : '190,125,70'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 30 + rnd() * 160) } };
  const paper = (lit) => cv(1024, 640, (g, w, h) => { // 가로 1024가 벽 너비, 아래 끝이 작업대 높이
    g.fillStyle = '#8d8458'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = x % 64 ? 'rgba(48,66,44,.2)' : 'rgba(255,236,180,.07)'; g.fillRect(x, 0, 16, h); g.fillStyle = 'rgba(240,214,150,.2)'; for (let y = 8 + x % 64 * .5; y < h; y += 32) { g.beginPath(); g.arc(x + 8, y, 1.8, 0, TAU); g.fill() } }
    const y0 = h - 92; g.fillStyle = '#5b321a'; g.fillRect(0, y0, w, 92); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, y0, 3, 92); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.strokeRect(x + 12, y0 + 22, 42, 54); g.strokeStyle = 'rgba(255,200,140,.14)'; g.strokeRect(x + 14, y0 + 24, 42, 54) } g.save(); g.beginPath(); g.rect(0, y0, w, 92); g.clip(); grain(g, w, h, 1500, .12); g.restore(); g.fillStyle = '#7b4826'; g.fillRect(0, y0 - 5, w, 12); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y0 + 7, w, 4);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a88e78'; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#3a2a20'); v.addColorStop(.5, '#fff'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'soft-light'; for (const [x, y, r] of lit) { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(255,226,160,.95)'); c.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h) }
  });
  const drawers = (nx, ny) => cv(nx * 96, ny * 72, (g, w, h) => { g.fillStyle = '#4a2812'; g.fillRect(0, 0, w, h); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * 96, y = j * 72; g.fillStyle = `hsl(${24 + rnd() * 6},${46 + rnd() * 8}%,${29 + rnd() * 7}%)`; g.fillRect(x + 5, y + 5, 86, 62); g.fillStyle = 'rgba(255,210,150,.22)'; g.fillRect(x + 5, y + 5, 86, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 5, y + 63, 86, 4); g.fillStyle = '#eadfc2'; g.fillRect(x + 26, y + 16, 44, 17); g.strokeStyle = '#b8903f'; g.lineWidth = 2.5; g.strokeRect(x + 25, y + 15, 46, 19); g.fillStyle = '#5a4630'; g.fillRect(x + 32, y + 23, 16 + rnd() * 16, 3); g.fillStyle = '#d9ae58'; g.beginPath(); g.arc(x + 48, y + 49, 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,250,220,.8)'; g.beginPath(); g.arc(x + 46, y + 47, 2, 0, TAU); g.fill() } });
  const chart = cv(300, 400, (g, w, h) => { g.fillStyle = '#e4d3aa'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#4b3825'; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); const cog = (x, y, r, n) => { g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = i / n / 4 * TAU, k = i % 4 < 2 ? r : r * .87; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k) } g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, r * .7, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, r * .12, 0, TAU); g.fill(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7); g.stroke() } }; cog(110, 120, 68, 36); cog(208, 190, 44, 24); cog(130, 262, 56, 30); cog(215, 290, 26, 16); g.font = `700 26px ${HD}`; g.textAlign = 'center'; g.fillText('톱니의 순서', w / 2, 366) });
  const alley = cv(1024, 640, (g, w, h) => { // 해 질 녘 골목
    const s = g.createLinearGradient(0, 0, 0, h * .7); s.addColorStop(0, '#27375e'); s.addColorStop(.6, '#b0707a'); s.addColorStop(1, '#f0a766'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let L = 0; L < 2; L++) for (let x = -20; x < w;) { const b = 80 + rnd() * 110, t = L ? 330 + rnd() * 110 : 240 + rnd() * 120; g.fillStyle = L ? '#2a2130' : '#54415a'; g.fillRect(x, t, b, h); g.fillRect(x - 5, t, b + 10, 8); for (let y = t + 26; y < 480; y += 42) for (let i = x + 14; i < x + b - 22; i += 32) if (rnd() < .5) { g.fillStyle = rnd() < .6 ? 'rgba(255,205,120,.9)' : 'rgba(120,130,170,.35)'; g.fillRect(i, y, 17, 22) } x += b + (L ? 26 : 4) }
    g.fillStyle = '#3b2d33'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 545); g.lineTo(w, 545); g.lineTo(w, h); g.fill(); g.strokeStyle = '#16121a'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 90 + i * 22); g.quadraticCurveTo(w * .4, 190 + i * 14, w, 60 + i * 30); g.stroke() }
    for (const x of [230, 800]) { g.fillStyle = '#15111a'; g.fillRect(x, 190, 8, 400); g.fillRect(x, 190, 50, 6); const l = g.createRadialGradient(x + 48, 206, 2, x + 48, 206, 120); l.addColorStop(0, 'rgba(255,238,190,1)'); l.addColorStop(.12, 'rgba(255,214,130,.6)'); l.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = l; g.fillRect(x - 90, 70, 280, 280) }
  });
  const signC = cv(1024, 224, () => { }), signT = srgb(signC); let sName;
  function sign(n) { sName = n; const g = signC.getContext('2d'), w = 1024, h = 224; g.fillStyle = '#143b30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b161'; g.lineWidth = 6; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 2; g.strokeRect(27, 27, w - 54, h - 54); g.fillStyle = '#f2d595'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 112; do g.font = `700 ${z -= 4}px ${HD}`; while (g.measureText(n).width > w - 130 && z > 30); g.fillText(n, w / 2, h / 2 + 5); signT.needsUpdate = true }

  // ---------- 벽 네 면. 안쪽에서만 보이고, 카메라가 벽 밖으로 나가면 그 벽은 숨긴다
  const wall = (x, y, a, w, lit, h = 300) => { const o = new T.Group(), g = new T.Group(); g.rotation.x = PI / 2; o.rotation.z = a; o.position.set(x, y, -2.6); o.add(g); sc.add(o); walls.push([o, x, y, Math.sin(a), -Math.cos(a)]); if (lit) g.add(pic(w, h, paper(lit), 0, h / 2, 0), box(w, 260, 1, wdD, 0, -131, -1)); return g };
  const put = (g, o, x, y, z = 0, r = 0) => { q(o, x, y, z); o.rotation.y = r; g.add(o); return o };
  const shelf = (g, w, x, y) => { g.add(box(w, 3, 24, wdM, x, y - 1.5, 12)); for (const d of [-1, 1]) g.add(box(2.4, 11, 18, wdD, x + d * w * .4, y - 8, 9)) };

  const B = wall(0, 218, 0, 700, [[300, 470, 250], [512, 330, 330], [760, 470, 250]]); // 작업대 뒤
  const cab = new T.Group(); cab.add(box(92, 66, 34, wdD, 0, 33, 17), pic(88, 62, drawers(6, 5), 0, 33, 34.2), box(97, 3, 38, wdM, 0, 67, 18)); put(B, cab, -168, 0); put(B, mantel(wdM, 1), -170, 68.5, 10); put(B, jar(19, brs), -205, 68.5, 18);
  put(B, mantel(wdD, 4), -78, 0, 8); put(B, bell(red, 0), -26, 0, 20, .14); put(B, jar(22, brs), 4, 0, 14); put(B, jar(15, stl), 21, 0, 20); put(B, bell(blu, 2, 10.15), 50, 0, 18, -.18);
  const cab2 = new T.Group(); cab2.add(box(62, 40, 30, wdD, 0, 20, 15), pic(58, 36, drawers(4, 3), 0, 20, 30.2), box(66, 3, 33, wdM, 0, 41, 16)); put(B, cab2, 112, 0); put(B, bell(grn, 4), 100, 42.5, 16, .1); put(B, jar(14, brs), 126, 42.5, 16);
  put(B, round(19, wdM, 0), -98, 78); put(B, long(32, 92, wdD, 1), -48, 124); put(B, round(15, blk, 2), -4, 92); put(B, octa(15, wdM, 1), 38, 108); put(B, cuckoo(), 80, 104); put(B, round(17, grn, 3), 150, 84); put(B, long(26, 78, wdM, 4), 192, 88);
  put(B, round(22, wdD, 1), -150, 150); put(B, round(16, crm, 2), 128, 142); put(B, octa(14, wdD, 0), -240, 96); put(B, round(20, wdL, 4), 236, 128); put(B, pic(42, 56, chart, 0, 0, 0), 246, 66, .6); put(B, box(46, 60, .5, wdD), 246, 66, .2); put(B, pic(42, 56, chart, 0, 0, 0), -290, 96, .6);
  B.add(box(100, 25, 3, wdD, 0, 57, 1.5)); { const p = mesh(new T.PlaneGeometry(96, 21), new T.MeshBasicMaterial({ map: signT }), 0, 57, 3.2); B.add(p) }

  const L = wall(-330, -40, PI / 2, 760, [[330, 400, 300], [700, 400, 300]]); // 왼쪽: 시계 선반
  const RW = wall(330, -40, -PI / 2, 760, [[330, 400, 300], [700, 400, 300]]); // 오른쪽
  for (const [g, s] of [[L, 1], [RW, -1]]) {
    shelf(g, 210, s * 60, 52); shelf(g, 210, s * 60, 108); const it = [() => mantel(wdM, 1), () => bell(red, 0), () => jar(20, brs), () => mantel(wdD, 4), () => bell(grn, 2), () => jar(16, stl), () => bell(blu, 4, 7.7)];
    [[-70, 0], [-26, 1], [4, 2], [50, 3]].forEach(([x, i]) => put(g, it[i + (s < 0 && i === 1 ? 3 : 0)](), s * 60 + x, 52, 10)); [[-78, 5], [-46, 6], [6, 0], [62, 4], [84, 2]].forEach(([x, i]) => put(g, it[i](), s * 60 + x, 108, 10));
    const c = new T.Group(); c.add(box(120, 42, 36, wdD, 0, 21, 18), pic(116, 38, drawers(8, 3), 0, 21, 36.2)); put(g, c, s * 60, 0); put(g, long(34, 104, wdD, s > 0 ? 1 : 4), s * -80, 92); put(g, octa(18, wdM, 0), s * -130, 108); put(g, round(21, s > 0 ? grn : wdL, s > 0 ? 3 : 1), s * -182, 86); put(g, round(15, blk, 2), s * -180, 142); put(g, cuckoo(), s * -232, 104); put(g, round(18, wdD, 0), s * 208, 92); put(g, long(28, 84, wdM, 4), s * 256, 96);
  }

  const FR = wall(0, -430, PI, 700, null); // 가게 앞: 쇼윈도와 문
  FR.add(pic(760, 460, alley, 0, 60, -26), box(700, 60, 5, wdD, 0, 235, 0), box(700, 130, 5, wdD, 0, -100, 0)); for (const x of [-330, -110, 110, 200, 330]) FR.add(box(x === 110 || x === 200 ? 7 : 11, 260, 7, wdM, x, 90, 0)); FR.add(box(700, 5, 8, wdM, 0, 150, 0), box(440, 5, 30, wdM, -110, -33, 10));
  put(FR, mantel(wdM, 1), -270, -30, 8, PI); put(FR, bell(red, 0), -190, -30, 8, PI); put(FR, mantel(wdD, 4), -40, -30, 8, PI); put(FR, bell(grn, 2), 40, -30, 8, PI);
  const fl = mesh(new T.PlaneGeometry(900, 260), mt(0x3a2415), 0, -400, -150); sc.add(far(fl));
  walls.forEach(w => far(w[0]));

  // ---------- 작업대 위 소품. 매트 밖에만 둔다
  const D = new T.Group(); sc.add(D); D.position.z = -2.6;
  const up = o => { const g = new T.Group(); g.rotation.x = PI / 2; g.add(o); return g }, at = (o, x, y, r = 0) => { const g = new T.Group(); g.add(o); g.rotation.z = r; g.position.set(x, y, 0); D.add(g); return g };
  at(up(bell(red, 0)), 138, 98, -.35); at(up(mantel(wdM, 1)), -150, 118, .3); at(up(jar(17, brs)), 158, 74); at(up(jar(12, stl)), -140, 78);
  const pw = (m, f, x, y, r, stop) => { const g = new T.Group(), c = new T.Group(); c.add(disc(13, 3.4, m, 0, 0, 1.7, 56), ring(12.4, .9, m, 3.4), dial(11.6, f, stop, 3.6), disc(1.7, 3.4, m, 0, 0, 0, 16)); c.children[3].rotation.x = PI / 2; c.children[3].position.set(0, 14.4, 1.8); const o = ring(3.2, .5, m, 1.8); o.position.y = 18.4; c.add(o); g.add(c); const ln = new T.TorusGeometry(1.15, .32, 6, 14); for (let i = 0; i < 26; i++) { const t = i / 25, e = mesh(ln, m, Math.sin(t * 5.4) * 11 * (1 - t * .2), 22 + i * 1.35 - Math.sin(t * PI) * 5, .7); e.rotation.set(i % 2 ? PI / 2.6 : 0, 0, t * 5); g.add(e) } return at(g, x, y, r) };
  pw(M.brass, 1, 142, -6, -.2); pw(M.steel, 0, -146, -22, .3, 2.6);
  { const t = new T.Group(), s = new T.Shape(circ(19, 56)); s.holes.push(new T.Path(circ(17.4, 56))); t.add(disc(19, 1.2, wdD, 0, 0, .6, 56), ext(s, 3.4, .3, wdM, 0)); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 3.9 * Math.sqrt(i), w = wheelC(18 + i * 2, .15, 8, .4, 1.5 + i % 3 * .5); w.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); w.scale.set(1.25, 1.25, 1); t.add(w) } at(t, 146, -56) }
  { const g = new T.Group(); g.add(disc(9, 13, crm, 0, 0, 6.5, 48), disc(7.9, .3, mt(0x2a1408, { roughness: .1 }, .1), 0, 0, 12.95, 40), disc(13, 1, crm, 0, 0, .5, 48)); const h = ring(4.4, 1.1, crm, 0); h.rotation.x = PI / 2; h.position.set(10.4, 0, 6.6); g.add(h); at(g, -148, -72, 2.4) }

  sc.background = new T.Color(0x20150d); sc.fog = new T.Fog(0x20150d, 480, 1200);
  // ---------- 움직임: 바늘은 1초마다, 추는 매 화면
  let was = 0; const still = matchMedia("(prefers-reduced-motion: reduce)"); document.fonts && document.fonts.ready.then(() => { sName = null });
  const tick = now => {
    for (const [o, x, y, nx, ny] of walls) o.visible = (cam.position.x - x) * nx + (cam.position.y - y) * ny > 4;
    if (!still.matches) for (const p of pend) p[0].rotation.z = Math.sin(now / 1000 * PI * p[2] + p[1]) * .2;
    const s = Date.now() / 1000 | 0; if (s === was) return; was = s; const n = S.brand + (/시계|워치|방$/.test(S.brand) ? '' : ' 시계방'); if (n !== sName) sign(n);
    const d = new Date(), t = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; for (const c of clocks) { const h = c.stop === undefined ? t : c.stop; c.H.rotation.z = -h / 12 * TAU; c.N.rotation.z = -h * TAU; if (c.S) c.S.rotation.z = c.stop === undefined ? -d.getSeconds() / 60 * TAU : -1 }
  };
  tick.kit = { flat, paper, drawers, alley, signT, mantel, bell, jar, round, octa, long, cuckoo, wdD, wdM, wdL, brs, stl, crm, red, grn, blu }; return tick;
})();
