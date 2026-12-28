// 홈과 오르골이 함께 쓰는 언어 고르기. 시계방과 같은 자리에 기억하니 한 곳에서 바꾸면 다 바뀐다
const LANGS = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文', es: 'Español' };
const LNG = (() => { const q = new URLSearchParams(location.search).get('lang'); let s = ''; try { if (LANGS[q]) localStorage.setItem('sigyebang_lang', q); s = localStorage.getItem('sigyebang_lang') } catch (e) { } return LANGS[q] ? q : LANGS[s] ? s : (navigator.languages || [navigator.language || 'ko']).map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en' })();
document.documentElement.lang = LNG === 'zh' ? 'zh-Hans' : LNG;
const setLang = l => { try { localStorage.setItem('sigyebang_lang', l) } catch (e) { } const u = new URL(location.href); u.searchParams.delete('lang'); location.href === u.href ? location.reload() : location.replace(u.href) };
// WORDS: { 한국어: [영어, 일본어, 중국어, 스페인어] }
const WORDS = {}, trs = s => LNG === 'ko' ? s : WORDS[s] ? WORDS[s][['en', 'ja', 'zh', 'es'].indexOf(LNG)] : s;
const langPick = before => { const e = document.createElement('select'); e.setAttribute('aria-label', trs('언어')); for (const k in LANGS) e.add(new Option(LANGS[k], k, k === LNG, k === LNG)); e.onchange = () => { before && before(); setLang(e.value) }; return e };
WORDS['언어'] = ['Language', '言語', '语言', 'Idioma'];
