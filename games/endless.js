// 엔딩을 본 뒤의 무한 모드. 언제든 그만두고, 멈춘 데서 이어서 한다
Object.assign(WORDS, { '무한 모드': ['Endless', 'エンドレス', '无尽模式', 'Sin fin'], '무한 모드로 계속': ['Continue in Endless', 'エンドレスで続ける', '继续无尽模式', 'Seguir sin fin'], '그만두기': ['Stop here', 'ここでやめる', '到此为止', 'Parar aquí'], '처음부터': ['Start over', '最初から', '从头开始', 'Desde el principio'] });
// o: { go(저장한 것), quit(): 결과 글, path, again }
const INF = (K, A, key, o) => {
  const k = key + '.inf', b = (id, t, c) => { const x = document.createElement('button'); x.className = c; x.id = id; x.textContent = trs(t); return x }, bi = b('bi', '무한 모드로 계속', 'b m'), bt = b('bt', '무한 모드', 'b'), er = $('er'), et = er.textContent; let s = null; try { s = JSON.parse(localStorage.getItem(k)) } catch (e) { }
  const put = () => { try { localStorage.setItem(k, JSON.stringify(s)) } catch (e) { } }, ui = () => { bi.hidden = bt.hidden = !s; bt.textContent = trs(I.on ? '그만두기' : '무한 모드'); er.classList.toggle('m', !s) };
  const I = { on: 0, get s() { return s }, keep(v) { s = { ...s, ...v }; put(); ui() }, start() { $('end').hidden = true; const c = $('ch'); if (c) c.hidden = true; er.textContent = et; I.on = 1; ui(); K.clear(); o.go(s) },
    // 그만두거나 쓰러졌을 때. 고른 뒤에야 다시 움직인다
    end(t) { I.on = 0; const c = $('ch'); if (c) c.hidden = true; ui(); bt.hidden = true; K.end(t, o.path || key, () => { er.textContent = et; ui(); o.again() }); er.textContent = trs('처음부터') } };
  er.before(bi); document.body.append(bt); const c = document.createElement('style'); c.textContent = '#bt{position:fixed;z-index:2;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 52px)}@media(max-width:640px){#bt{display:none}#pb{position:absolute;left:0;top:52px}}#ch:not([hidden])~#bt{z-index:3}'; document.head.append(c);
  bi.onclick = bt.onclick = e => { e.currentTarget.blur(); SN.wake(); if (!I.on) return I.start(); if ($('end').hidden) { K.clear(); I.end(o.quit()) } }; PAUSE.more = () => s && $('end').hidden ? [trs(I.on ? '그만두기' : '무한 모드'), () => bt.onclick({ currentTarget: bt })] : null; ui(); return I };
