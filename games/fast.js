// 느린 기기에서 화질을 저절로 낮추는 공용 부품
const FAST = (() => {
  const phone = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 500; let gpu = '';
  try { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext() } catch (e) { }
  const weak = /swiftshader|llvmpipe|basic render|intel.*hd graphics|intel.*uhd|mali-(4|t|g3|g5)|adreno.{0,8}[3-5]\d\d|powervr/i.test(gpu) || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  // levels: 단계 목록, set(단계): 적용, same(단계): 이 기기에서 똑같은 단계는 건너뛴다. 낮춰도 안 빨라지면 되돌린다
  const tune = (key, levels, start, set, same = JSON.stringify) => {
    let lv = start, fa = [], m0 = 0, bad = 0, from = start, end = 0; try { lv = Math.min(levels.length - 1, Math.max(start, +sessionStorage.getItem(key) || 0)) } catch (e) { }
    const to = n => { lv = n; try { sessionStorage.setItem(key, n) } catch (e) { } set(levels[n], n) };
    return { get lv() { return lv }, get end() { return end }, to, reset() { fa = [] }, frame(d) {
      if (end || d > 250 || d <= 0) return; fa.push(d); if (fa.length < 55 && (fa.length < 18 || fa.reduce((a, b) => a + b) < 1200)) return;
      const a = fa.slice(6).sort((x, y) => x - y), m = a[a.length >> 1]; fa = [];
      if (m0) { bad = m > m0 * .93 ? bad + 1 : 0; if (!bad) from = lv; if (bad > 2) { end = 1; return to(from) } m0 = 0 }
      if (m < 22) return; let n = Math.min(levels.length - 1, lv + (m > 60 ? 2 : 1)); while (n < levels.length && same(levels[n]) === same(levels[lv])) n++;
      if (n >= levels.length) { end = 1; if (bad) to(from); return } if (!bad) from = lv; m0 = m; to(n) } } };
  return { phone, weak, tune };
})();
