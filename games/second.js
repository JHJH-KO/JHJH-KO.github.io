// 첫 엔딩에서 그대로 이어지는 2막. 쓰러지면 그 자리에서 다시, 두 번째 엔딩을 보면 끝난다
Object.assign(WORDS, { '이어서 하기': ['Keep going', 'つづける', '继续前进', 'Seguir'], '이 판 다시': ['Retry this round', 'この場面をもう一度', '重试本关', 'Repetir ronda'], '처음부터': ['Start over', '最初から', '从头开始', 'Desde el principio'] });
// o: { go(저장한 것), again(), path, fix(옛 저장) }
const TWO = (K, A, key, o) => {
  const k = key + '.two', bi = document.createElement('button'), er = $('er'); let s = null; bi.id = 'bi'; bi.className = 'b m'; bi.hidden = true; er.before(bi); try { s = JSON.parse(localStorage.getItem(k)); const old = localStorage.getItem(key + '.inf'); if (old) { if (!s) s = o.fix(JSON.parse(old)); localStorage.removeItem(key + '.inf') } } catch (e) { }
  const put = () => { try { s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k) } catch (e) { } }, ui = t => { bi.hidden = !t; if (t) bi.textContent = trs(t); er.classList.toggle('m', !t); er.textContent = trs(t || s ? '처음부터' : '다시 하기') }, again = () => { I.on = 0; s = null; put(); ui(); o.again() };
  const I = { on: 0, get s() { return s }, keep(v) { s = { ...s, ...v }; put() },
    // 첫 엔딩: 이어서 할 것을 남긴다
    open(v) { I.on = 0; s = v; put() }, first(t) { ui('이어서 하기'); K.end(t, o.path || key, again) },
    start() { $('end').hidden = true; const c = $('ch'); if (c) c.hidden = true; I.on = 1; K.clear(); o.go(s) },
    lose(t) { ui('이 판 다시'); K.end(t, o.path || key, again) }, win(t) { I.on = 0; s = null; put(); ui(); er.textContent = trs('처음부터'); K.end(t, o.path || key, again) }, again };
  bi.onclick = () => { bi.blur(); SN.wake(); ui(); I.start() }; PAUSE.more = () => I.on && $('end').hidden ? [trs('처음부터'), () => { K.clear(); again() }] : null; if (s) put();
  const c = document.createElement('style'); c.textContent = '@media(max-width:640px){#pb{position:absolute;left:0;top:52px}}'; document.head.append(c); return I };
