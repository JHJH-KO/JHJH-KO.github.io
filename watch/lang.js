// 여러 언어. 게임은 한국어로 쓰고, 화면에 나오는 글(문서와 캔버스)을 마지막에 옮긴다
const LANGS = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文', es: 'Español' };
const LNG = (() => { const q = new URLSearchParams(location.search).get('lang'); let s = ''; try { if (LANGS[q]) localStorage.setItem('sigyebang_lang', q); s = localStorage.getItem('sigyebang_lang') } catch (e) { } return LANGS[q] ? q : LANGS[s] ? s : (navigator.languages || [navigator.language || 'ko']).map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en' })();
document.documentElement.lang = LNG === 'zh' ? 'zh-Hans' : LNG;
const setLang = l => { try { localStorage.setItem('sigyebang_lang', l) } catch (e) { } const u = new URL(location.href); u.searchParams.delete('lang'); location.href === u.href ? location.reload() : location.replace(u.href) };
const TRM = new Set(); // 옮기지 못한 글
const tr = (() => {
  if (LNG === 'ko') return s => s; const K = /[가-힣]/, lat = LNG === 'en' || LNG === 'es', gap = LNG === 'zh' || LNG === 'ja' ? '' : ' '; let D = {}, P = [], memo = new Map();
  const JO = { 을: '(?:을|를)', 로: '(?:으로|로)', 이: '(?:이|가)', 은: '(?:은|는)' };
  window.LANG = d => { D = d; P = Object.keys(d).filter(k => /\{/.test(k)).map(k => { const t = []; const re = k.split(/(\{.?\})/).map(p => { if (!/^\{.?\}$/.test(p)) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const c = p.slice(1, -1); if (JO[c]) return JO[c]; t.push(c); return c === '#' ? '([+\\-−]?[\\d.,]+)' : c === '$' ? '([+\\-−]?[\\d.,\\s]+)' : '(.+?)' }).join(''); return { re: new RegExp('^' + re + '$'), t, v: d[k], n: k.replace(/\{.?\}/g, '').length } }).sort((a, b) => b.n - a.n) };
  const low = v => lat && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(v) && !/[.!?]$/.test(v) && !/^(Roman|Arabic|Swiss)/.test(v) ? v[0].toLowerCase() + v.slice(1) : v;
  const all = (a, j, f = X) => { const r = a.map(f); return r.includes(null) ? null : r.join(j) };
  function X(s) {
    if (!K.test(s)) return s; if (D[s] !== undefined && !/\{/.test(s)) return D[s];
    for (const p of P) { const m = p.re.exec(s); if (!m) continue; const a = m.slice(1).map((c, i) => p.t[i] === '!' ? X(c) || c : X(c)); if (a.includes(null)) continue; let n = 0; return p.v.replace(/\{(\d?)\}/g, (q, d, at) => { const i = d ? d - 1 : n++, v = a[i]; return at && p.t[i] !== '!' ? low(v) : v }).replace(/₩([−\-+])/, '$1₩') }
    if (s.includes(' · ')) return all(s.split(' · '), ' · '); const q = s.split(/(?<=[.!?”]) +/); if (q.length > 1) return all(q, gap);
    const w = s.split(' '), o = []; for (let i = 0; i < w.length;) { let n = Math.min(4, w.length - i), v = null; for (; n > 0; n--) { if (n === w.length) continue; const t = w.slice(i, i + n).join(' '); v = K.test(t) ? D[t] : t; if (v !== undefined) break } if (!n) return null; o.push(v); i += n } return w.length > 1 ? o.join(gap || ' ') : null;
  }
  return s => { s = String(s); if (!K.test(s)) return s; let r = memo.get(s); if (r === undefined) { const t = s.trim(), i = s.indexOf(t), v = X(t); if (v === null) TRM.add(t); r = v === null ? s : s.slice(0, i) + v + s.slice(i + t.length); if (memo.size > 3000) memo.clear(); memo.set(s, r) } return r };
})();
if (LNG !== 'ko') {
  const F = { ja: 'Shippori+Mincho:wght@700&family=IBM+Plex+Sans+JP:wght@400;600', zh: 'Noto+Serif+SC:wght@700&family=Noto+Sans+SC:wght@400;600' }[LNG]; if (F) document.write(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${F}&display=swap">`);
  document.write(`<script src="lang/${LNG}.js?v=3"><\/script>`); const AT = ['aria-label', 'alt', 'title', 'placeholder'];
  const node = n => { if (n.nodeType === 3) { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName) || p.closest('[data-raw]')) return; const v = tr(n.data); if (v !== n.data) n.data = v } else if (n.nodeType === 1) { for (const a of AT) if (n.hasAttribute(a)) { const o = n.getAttribute(a), v = tr(o); if (v !== o) n.setAttribute(a, v) } if (!n.hasAttribute('data-raw')) n.childNodes.forEach(node) } };
  new MutationObserver(l => { for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(node); else node(m.target) }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT });
  const C = CanvasRenderingContext2D.prototype; for (const f of ['fillText', 'measureText']) { const o = C[f]; C[f] = function (t, ...a) { return o.call(this, tr(t), ...a) } }
}
addEventListener('DOMContentLoaded', () => { const e = document.getElementById('lng'); e.innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}" ${k === LNG ? 'selected' : ''}>${n}</option>`).join(''); if (innerWidth <= 960) for (const o of e.options) o.textContent = o.value.toUpperCase(); e.onchange = () => { save(); setLang(e.value) } });
window.trs = tr;
