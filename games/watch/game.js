const $ = i => document.getElementById(i), KEY = 'sigyebang1', rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const won = n => Math.round(n).toLocaleString() + '원', esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- 부품 규칙. s: 0 뒷면이 위일 때, 1 문자판이 위일 때 작업
const P = {
  barrel: { n: '태엽통', s: 0, k: ['lid'], d: '태엽을 담고 스스로 돌며 톱니로 힘을 내보냅니다.' },
  mspring: { n: '태엽', s: -1, k: [], h: 'barrel', d: '통 안에 감기는 40cm 안팎의 얇은 강철 띠. 시계의 연료입니다.' },
  arbor: { n: '태엽통 축', s: -1, h: 'barrel', k: ['mspring'], d: '갈고리에 태엽 안쪽 끝을 걸어 감습니다.' },
  lid: { n: '태엽통 뚜껑', s: -1, h: 'barrel', k: ['arbor'], d: '눌러 닫으면 톡 소리가 납니다.' },
  third: { n: '3번 바퀴', s: 0, k: [], d: '중심 바퀴의 회전을 8배로 빠르게 받아 넘깁니다.' },
  escape: { n: '이스케이프 휠', s: 0, k: [], d: '앙크가 한 칸씩 풀어 주는 바퀴. 1초에 5번 멈췄다 갑니다.' },
  fourth: { n: '4번 바퀴', s: 0, k: ['third', 'escape'], d: '1분에 한 바퀴. 이 축 끝에 초침이 꽂힙니다.' },
  center: { n: '중심 바퀴', s: 0, k: ['barrel', 'fourth'], d: '1시간에 한 바퀴. 분침을 돌립니다.' },
  bbridge: { n: '태엽통 브리지', s: 0, k: ['center'], d: '태엽통을 위에서 잡아 줍니다.' },
  tbridge: { n: '윤열 브리지', s: 0, k: ['center'], pv: ['third', 'fourth', 'escape', 'center'], d: '바퀴 네 개의 위쪽 축을 루비 구멍으로 받칩니다.' },
  ratchet: { n: '각혈차', s: 0, k: ['bbridge'], d: '태엽통 축을 돌려 태엽을 감습니다.' },
  crownw: { n: '원혈차', s: 0, k: ['bbridge'], d: '용두의 회전을 각혈차로 넘깁니다.' },
  click: { n: '클릭', s: 0, k: ['bbridge'], d: '각혈차가 거꾸로 풀리지 않게 무는 멈춤쇠와 스프링입니다.' },
  pallet: { n: '앙크', s: 0, k: ['tbridge'], d: '두 개의 루비로 이스케이프 휠을 잠갔다 풉니다.' },
  pcock: { n: '앙크 브리지', s: 0, k: ['pallet'], pv: ['pallet'], d: '앙크의 위쪽 축을 잡습니다.' },
  balance: { n: '밸런스', s: 0, k: ['pcock'], d: '헤어스프링에 매달려 좌우로 흔들리는 시계의 심장입니다.' },
  shock: { n: '충격 보호 장치', s: 0, k: ['balance'], d: '떨어뜨려도 밸런스 축이 버티게 하는 루비와 스프링입니다.' },
  wpinion: { n: '감기 피니언', s: 1, k: [], d: '용두를 돌리면 원혈차를 돌려 태엽을 감습니다.' },
  clutch: { n: '클러치', s: 1, k: ['wpinion'], d: '용두를 뽑으면 미끄러져 감기에서 시간 맞추기로 바꿉니다.' },
  setw: { n: '시간 맞춤 바퀴', s: 1, k: [], d: '클러치와 일뒤 바퀴를 잇습니다.' },
  slever: { n: '오시도리', s: 1, k: ['wpinion'], d: '용두 축의 홈에 걸려 위치를 잡는 레버입니다.' },
  yoke: { n: '요크', s: 1, k: ['clutch'], d: '클러치 홈에 걸려 앞뒤로 밀고, 스프링이 되돌립니다.' },
  kcover: { n: '덮개판', s: 1, k: ['slever', 'yoke', 'setw'], d: '용두 장치 전체를 눌러 잡습니다.' },
  cannon: { n: '캐논 피니언', s: 1, k: ['tbridge'], d: '중심 축에 끼우는 관. 분침이 꽂힙니다.' },
  minutew: { n: '일뒤 바퀴', s: 1, k: ['cannon'], d: '분침 속도를 12분의 1로 줄이는 중간 바퀴입니다.' },
  hourw: { n: '시침 바퀴', s: 1, k: ['minutew'], d: '12시간에 한 바퀴. 시침이 꽂힙니다.' },
  dial: { n: '문자판', s: 1, k: ['hourw', 'kcover'], d: '지문과 먼지가 가장 잘 보이는 부품입니다.' },
  shand: { n: '초침', s: 1, k: ['dial'], d: '4번 바퀴 축에 꽂는 작은 초침입니다.' },
  hhand: { n: '시침', s: 1, k: ['dial', 'shand'], d: '분침보다 먼저 꽂습니다.' },
  mhand: { n: '분침', s: 1, k: ['hhand'], d: '시침 위로 지나갑니다.' },
  case: { n: '케이스', s: 1, k: ['mhand', 'shock', 'click', 'crownw'], d: '문자판 쪽에서 씌웁니다.' },
  stem: { n: '용두', s: -1, k: ['case'], d: '태엽을 감고 시간을 맞추는 손잡이입니다.' },
  back: { n: '뒷뚜껑', s: 0, k: ['clamp'], d: '유리 너머로 무브먼트가 보이는 나사식 뚜껑입니다.' },
  strap: { n: '시곗줄', s: -1, k: ['case'], d: '러그 구멍에 스프링 바로 겁니다.' }
};
Object.assign(P, PX);
const EXT = ['dial', 'shand', 'hhand', 'mhand', 'case', 'stem', 'clamp', 'back', 'strap'], TUTX = [...EXT, 'cannon', 'minutew', 'hourw', 'wpinion', 'clutch', 'setw', 'slever', 'yoke', 'kcover'];
const CARRY = { case: ['strap'], balance: ['shock'], bbridge: ['crownw', 'click'] }, LET = ['pallet', 'pcock', 'tbridge', 'bbridge', 'ratchet', 'click'], AUTOZ = z => z;
CAL.auto.scr = { back: { z: 8.7, p: [[0, 0]], k: 3 }, ratchet: { ...SCR.ratchet, lh: 1 }, hhand: { ...SCR.hhand, z: 5.4 }, mhand: { ...SCR.mhand, z: 5.8 }, shand: { ...SCR.shand, z: 5 } };
const OD = j => CAL[j.cal].ord, kOf = (j, k) => CAL[j.cal].k[k] || P[k].k, sco = (j, k) => (CAL[j.cal].scr || {})[k] || SCR[k], on = k => !!(J && J.p[k] && J.p[k].in), ops = j => OP.filter(q => j.oil[q.id]);
const STN0 = (() => { const p = MECH.rot([0, 0], 0); const s = MECH.E.st[-1], m = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2 + .1], r = MECH.rot(m, LA - PI / 2); void p; return [XY.escape[0] + r[0], XY.escape[1] + r[1]] })();
const OP = [
  { id: 'center', on: 'tbridge', t: 1, xy: XY.center, z: BT }, { id: 'third', on: 'tbridge', t: 1, xy: XY.third, z: BT },
  { id: 'fourth', on: 'tbridge', t: 0, xy: XY.fourth, z: BT }, { id: 'escape', on: 'tbridge', t: 0, xy: XY.escape, z: BT },
  { id: 'stone', on: 'pallet', t: 2, xy: STN0, z: 1.1 }, { id: 'pallet', on: 'pcock', t: -1, xy: XY.pallet, z: 1.75 }, { id: 'balance', on: 'shock', t: 0, xy: XY.balance, z: 4.4 },
  { id: 'spring', on: 'mspring', t: 1, xy: XY.barrel, z: 1.7, r: 3.4, hide: 'arbor' },
  { id: 'qo1', on: 'qbridge', t: 0, xy: XY.qw3, z: 2.5 }, { id: 'qo2', on: 'qbridge', t: 0, xy: XY.qw1, z: 2.5 }, { id: 'dj', on: 'djump', t: 1, xy: [-9.4, -6.3], z: -3.4, s: 1, x: 1, hide: 'dplate' }, { id: 'rb', on: 'rotor', t: 0, xy: [1.05, 0], z: 6.5, x: 1 }
];
const OILN = ['묽은 기름', '진한 기름', '앙크석 기름'], OILC = ['#e8c94a', '#c46a1c', '#5ab0d8'], ONM = { stone: '앙크석', center: '중심 바퀴 축', third: '3번 바퀴 축', fourth: '4번 바퀴 축', escape: '이스케이프 축', balance: '밸런스 축', spring: '태엽', qo1: '3번 바퀴 축', qo2: '중간 바퀴 축', dj: '날짜 멈춤쇠 끝', rb: '회전추 볼베어링', pallet: '앙크 축' };
const FX = [['dr0', 'dr0', '소 드라이버'], ['dr1', 'dr1', '중 드라이버'], ['dr2', 'dr2', '대 드라이버'], ['op', 'op', '뚜껑 오프너'], ['hp', 'hr'], ['sb', 'sb', '스프링바 공구'], ['mw', 'tw'], ['dr0', 'dr0', '소 드라이버']], fxT = (k, out) => FX[k][out ? 1 : 0];
const DRV = [['소', '#c63a3a'], ['중', '#1c1d20'], ['대', '#2f8f5b']];
const KIT = [['tw', '핀셋'], ['pt', '플라스틱'], ['dr0', '드라이버 소', '#c63a3a', 1], ['dr1', '중', '#1c1d20'], ['dr2', '대', '#2f8f5b'], ['hp', '프레스', '', 1], ['hr', '리무버'], ['mw', '와인더'], ['op', '오프너', '', 1], ['sb', '스프링바'], ['oi0', '묽은 기름', OILC[0], 1], ['oi1', '진한 기름', OILC[1]], ['oi2', '앙크석 기름', OILC[2]], ['bl', '송풍기', '', 1], ['lo', '루페'], ['mm', '테스터']];
const KF = { pt: '플라스틱 핀셋', hp: '핸즈 프레스', hr: '핸즈 리무버', mw: '태엽 와인더', op: '뚜껑 오프너', sb: '스프링바 공구' }, KN = Object.fromEntries(KIT.map(q => [q[0], /^dr/.test(q[0]) ? q[1].replace('드라이버 ', '') + ' 드라이버' : KF[q[0]] || q[1]])), KHIDE = { man: ['pt', 'mm'], auto: ['mm'], qz: ['mw', 'oi2'], lcd: ['hp', 'hr', 'mw', 'op', 'oi0', 'oi1', 'oi2', 'bl', 'dr1', 'dr2'] }, kits = () => KIT.filter(q => !J || !KHIDE[J.cal].includes(q[0]));

// ---------- 상품
const CN = { white: '흰색', black: '검정', navy: '남색', green: '초록', salmon: '살몬' }, SN = { bar: '바 인덱스', roman: '로마 숫자', arab: '아라비아 숫자', guil: '기요셰', sector: '섹터' }, HN = { dauphine: '도핀', leaf: '리프', baton: '바톤' }, MC = { steel: '스틸', gold: '금색', blue: '블루' }, CSN = { steel: '스틸', black: '블랙', bronze: '브론즈', gold: '골드' }, STN = { brown: '갈색 가죽', black: '검정 가죽', tan: '황갈색 가죽', navy: '남색 가죽', steel: '스틸 브레이슬릿' };
const SKU = {}, add = (k, n, p, g, c) => SKU[k] = { n, p, g, c };
add('set', '무브먼트 세트 · 수동 17석', 92000, 'set', '#d9ab4c'); add('set:auto', '무브먼트 세트 · 자동 25석 + 날짜', 168000, 'set', '#e9edf0'); add('set:qz', '무브먼트 세트 · 쿼츠 3침', 38000, 'set', '#1f6b45'); add('set:lcd', '디지털 모듈 세트', 21000, 'set', '#9aa68c');
for (const [k, p] of Object.entries({ barrel: 14000, mspring: 12000, arbor: 6000, lid: 4000, click: 5000, shock: 9000, wpinion: 5000, clutch: 6000, setw: 4000, slever: 5000, yoke: 5000, kcover: 6000, third: 9000, escape: 16000, fourth: 9000, center: 10000, bbridge: 16000, tbridge: 18000, ratchet: 6000, crownw: 5000, pallet: 15000, pcock: 7000, balance: 32000, cannon: 5000, minutew: 5000, hourw: 5000 })) add('m:' + k, P[k].n, p, 'mv', '#d9ab4c');
for (const [k, p] of Object.entries({ clamp: 3000, aframe: 24000, rev1: 13000, rev2: 11000, redw: 9000, lowerb: 9000, rotor: 28000, dint: 5000, dwheel: 7000, dring: 12000, djump: 5000, dplate: 5000, stator: 9000, qrotor: 8000, qw1: 4000, qw2: 6000, qw3: 4000, qbridge: 8000, qspacer: 3000, qmod: 26000, qshield: 4000, qins: 1500, qbat: 2500, qbrid: 2500, dlcd: 9000, dguide: 2500, dzebra: 2000, dpcb: 11000, dbat: 2000, dclip: 2500, dframe: 3000, dspr: 1000, gasket: 1500 })) add('m:' + k, P[k].n, p, /^q|^stator/.test(k) ? 'qz' : CAL.lcd.ord.includes(k) ? 'lcd' : 'mv', '#c9ced2');
for (const c in RESN) { STRAPC['r' + c] = '#' + RESC[c].toString(16).padStart(6, '0'); add('res:' + c, RESN[c] + ' 레진 케이스', 14000, 'case', STRAPC['r' + c]) }
for (const s in SN) for (const c in CN) add(`dial:${s}:${c}`, `${CN[c]} ${SN[s]} 문자판`, { bar: 34000, roman: 28000, arab: 26000, guil: 58000, sector: 38000 }[s] + (c === 'green' || c === 'salmon' ? 6000 : 0), 'dial', DIALC[c][0]);
for (const s in HN) for (const c in MC) add(`hand:${s}:${c}`, `${MC[c]} ${HN[s]} 핸즈`, { dauphine: 22000, leaf: 20000, baton: 15000 }[s] + (c === 'blue' ? 7000 : 0), 'hand', { steel: '#c9ced2', gold: '#e0b25c', blue: '#1d3fa8' }[c]);
add('case:steel', '스틸 케이스 38mm', 60000, 'case', '#c9ced2'); add('case:black', '블랙 케이스 38mm', 76000, 'case', '#26282c'); add('case:bronze', '브론즈 케이스 38mm', 88000, 'case', '#b27a48'); add('case:gold', '골드 케이스 38mm', 260000, 'case', '#eebb62');
for (const c in STN) add('strap:' + c, STN[c], { brown: 16000, black: 15000, tan: 19000, navy: 19000, steel: 42000 }[c], 'strap', STRAPC[c] || '#c9ced2');
for (const c in RESN) add('strap:r' + c, RESN[c] + ' 레진 밴드', 8000, 'strap', STRAPC['r' + c]);
const TOOLS = { demag: ['탈자기', 45000, '자석이 된 시계를 한 번에 풀어 줍니다. 자성 고장 의뢰에 꼭 필요합니다.'], torque: ['토크 드라이버', 120000, '나사가 알맞게 조여지면 저절로 멈춥니다.'], oiler: ['정량 오일러', 90000, '기름이 정량에서 멈춥니다. 종류는 직접 골라야 합니다.'], sonic: ['초음파 세척기', 70000, '세척 비용이 5,000원에서 1,000원으로 줄어듭니다.'] };

// ---------- 상태
let S, J = null, view = '', tool = 'tw', oilT = 0, dsz = 1, dir = 'auto', guide = 1;
const fresh = () => ({ cash: 150000, day: 1, rep: 10, inv: { 'strap:black': 1 }, jobs: [], cur: null, orders: [], mail: [], box: [], vs: 1, shelf: [], done: 0, up: {}, brand: '골목', snd: 1, auto: 1, gq: 1, trend: pick(Object.keys(CN)), id: 1, tut: 0, log: [] });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } };
const JB = id => S.jobs.find(j => j.id === id);

function blankJob(kind, ext, o = {}) {
  const j = { id: S.id++, kind, cal: ext.cal || 'man', ext, p: {}, oil: {}, al: {}, reg: 0, stud: 0, base: rnd(-70, 70), beat: rnd(-3.2, 3.2), pos: [0, rnd(-3, 3), rnd(-5, 5)], wind: 0, mag: 0, dust: 0, scr: 0, flip: 0, pd: 0, guide: 1, ...o };
  for (const k of OD(j)) j.p[k] = { in: 0, br: 0, d: 0, w: 0, sc: sco(j, k) ? sco(j, k).p.map(() => -1) : [] };
  for (const q of OP) if (j.p[q.on]) j.oil[q.id] = { a: 0, t: q.t }; return j;
}
function full(j) { for (const k of OD(j)) { j.p[k].in = 1; j.p[k].sc = j.p[k].sc.map(() => 1.1) } for (const q of ops(j)) j.oil[q.id].a = q.t < 0 ? 0 : .55; j.wind = .8; j.base = rnd(-4, 4); j.beat = rnd(-.2, .2); return j }
const skuOf = (j, k) => k === 'strap' ? j.ext.strap : j.cal === 'lcd' ? 'm:' + k : k === 'clamp' ? 'm:clamp' : k === 'dial' ? j.ext.dial : /hand/.test(k) ? j.ext.hand : k === 'strap' ? j.ext.strap : EXT.includes(k) ? j.ext.case : 'm:' + k;

function perf(j) {
  const p = j.p, ty = CAL[j.cal].ty; let why = '';
  if (ty !== 'm') {
    const bat = p.qbat || p.dbat, need = OD(j).filter(k => !EXT.includes(k) && !['gasket', 'dspr', ...HAND0, 'cannon', 'minutew', 'hourw', 'qshield'].includes(k)); for (const k of need) if (!p[k].in) why = why || '조립 전'; else if (k !== 'qbat' && k !== 'dbat' && (p[k].br || p[k].w)) why = why || (k === 'qmod' ? '코일 끊어짐' : '고장');
    if (Object.values(j.al).some(a => a)) why = why || '축이 어긋남'; const full = ty === 'q' ? 1.56 : 3.05, volt = !bat.in ? 0 : bat.br ? full * .28 : full, dirt = need.filter(k => p[k].d).length, cur = ty === 'q' ? .86 + dirt * .42 + ops(j).filter(q => j.oil[q.id].a < .3 || j.oil[q.id].a > .8).length * .1 : 1.1;
    if (volt < full * .85) why = why || '배터리 방전'; if (cur > 3) why = why || '바퀴가 뻑뻑함'; if (j.hang) why = why || '초기화 필요'; const r = [.1, .1, .1].map(x => x * j.pos[2] + .25);
    return { run: !why, why, amp: 0, r, avg: r[0], worst: Math.max(...r.map(Math.abs)), be: 0, volt, cur, coil: p.qmod ? p.qmod.br ? Infinity : 1.54 : 0, seg: ty === 'd' && (p.dzebra.d || p.dlcd.d) ? 1 : 0, bz: ty === 'd' && p.dspr.in && !p.dspr.br ? 1 : 0 };
  }
  const need = ['barrel', 'mspring', 'arbor', 'lid', 'third', 'escape', 'fourth', 'center', 'bbridge', 'tbridge', 'pallet', 'pcock', 'balance', 'shock'];
  let amp = 304;
  for (const k of need) if (!p[k].in) why = why || '조립 전'; else if (p[k].br) why = why || '고장';
  if (Object.values(j.al).some(a => a)) why = why || '축이 어긋남';
  for (const q of ops(j)) { if (q.x) continue; const o = j.oil[q.id]; if (q.t < 0) { if (o.a > .1) amp -= 16 } else if (o.a < .3) amp -= 14; else { if (o.a > .8) amp -= 9; if (o.t !== q.t) amp -= 13 } }
  for (const k of need) { if (p[k].d) amp -= 11; if (p[k].w) amp -= 95; for (const s of p[k].sc) if (s < .9) amp -= 9 }
  if (j.pd) amp -= 12; if (j.mag) amp -= 22;
  amp *= .74 + .26 * Math.min(1, j.wind * 1.4);
  if (j.wind <= .01) why = why || '태엽이 풀림'; if (amp < 140) why = why || '힘이 부족함';
  const r = j.pos.map(o => j.base + j.reg * 3 + j.mag * 240 + (300 - amp) * .1 + o * (1 + Math.max(0, 290 - amp) / 45));
  return { run: !why, why, amp, r, avg: r.reduce((a, b) => a + b) / 3, worst: Math.max(...r.map(Math.abs)), be: Math.abs(j.beat + j.stud * .1) };
}
const complete = j => OD(j).every(k => j.kind === 'tut' && TUTX.includes(k) || j.p[k].in && j.p[k].sc.every(s => s >= .9));

// 받침에 맞는 조사
const jong = t => (t.trim().charCodeAt(t.trim().length - 1) - 44032) % 28, ro = t => t + ([0, 8].includes(jong(t)) ? '로' : '으로'), eul = t => t + (jong(t) ? '을' : '를');

// ---------- 의뢰
const WHO = ['동네 약사', '버스 기사', '고등학교 선생님', '빵집 사장', '우체국 직원', '대학원생', '은퇴한 선장', '사진관 주인', '간호사', '바이올린 연주자', '택배 기사', '건축사', '도서관 사서', '세탁소 사장'];
const rExt = (cal = 'man') => cal === 'lcd' ? (c => ({ cal, case: 'res:' + c, strap: 'strap:r' + c }))(pick(Object.keys(RESN))) : { cal, dial: `dial:${pick(Object.keys(SN))}:${pick(Object.keys(CN))}`, hand: `hand:${pick(Object.keys(HN))}:${pick(Object.keys(MC))}`, case: 'case:' + pick(['steel', 'steel', 'black', 'bronze', 'gold']), strap: 'strap:' + pick(Object.keys(STN)) };
const setOf = e => CAL[e.cal || 'man'].sku, matCost = e => [setOf(e), e.dial, e.hand, e.case, e.strap].reduce((a, k) => a + (k ? SKU[k].p : 0), 0);
const MOVD = j => OD(j).filter(k => !EXT.includes(k)), REP = {
  reg: { m: 0, t: '시간이 안 맞음', pay: 38000, f: j => { j.base = pick([-1, 1]) * rnd(60, 190); j.beat = rnd(-1.5, 1.5); return j.base > 0 ? `하루에 ${(j.base / 60).toFixed(0) || 1}분 넘게 빨라요. 매일 아침 맞추는 게 일이에요.` : '하루만 지나도 몇 분씩 늦어요. 약속에 두 번이나 늦었어요.' } },
  strap: { m: 0, t: '시곗줄 교체', pay: 22000, c: ['man', 'qz'], f: (j, o) => { o.want = 'strap:' + pick(Object.keys(STN).filter(k => 'strap:' + k !== j.ext.strap)); o.pay += SKU[o.want].p; return `줄이 다 해졌어요. ${ro(SKU[o.want].n)} 바꿔 주세요.` } },
  qbat: { m: 0, t: '초침이 멈춤', pay: 18000, c: ['qz'], f: j => { j.p.qbat.br = 1; return '어제부터 초침이 안 움직여요. 산 지 3년쯤 됐어요.' } },
  dbat: { m: 1, t: '화면이 꺼짐', pay: 16000, c: ['lcd'], f: j => { j.p.dbat.br = 1; return '화면이 흐려지더니 아예 안 나와요. 7년 찼어요.' } },
  main: { m: 1, t: '태엽이 안 감김', pay: 128000, f: j => { j.p.mspring.br = 1; j.wind = 0; return '용두를 아무리 돌려도 걸리는 느낌이 없고 시계가 안 가요.' } },
  dzeb: { m: 2, t: '숫자가 깨짐', pay: 24000, c: ['lcd'], f: j => { j.p.dzebra.d = 1; return '숫자 몇 줄이 안 나와서 3인지 8인지 모르겠어요.' } },
  dbuz: { m: 2, t: '알람 소리가 안 남', pay: 21000, c: ['lcd'], f: j => { j.p.dspr.br = 1; return '배터리를 직접 갈았는데 그 뒤로 알람이 안 울려요.' } },
  mag: { m: 2, t: '갑자기 빨라짐', pay: 52000, f: j => { j.mag = 1; return '노트북 옆에 뒀더니 갑자기 하루에 몇 분씩 빨라졌어요.' } },
  over: { m: 2, t: '자꾸 멈춤', pay: 165000, f: j => { for (const k of MOVD(j)) j.p[k].d = 1; j.pd = 1; for (const q of ops(j)) j.oil[q.id].a = 0; return '아버지 시계예요. 10년 넘게 손을 안 봤더니 가다가 멈춰 버려요.' } },
  coil: { m: 3, t: '배터리를 갈아도 안 감', pay: 72000, c: ['qz'], f: j => { j.p.qmod.br = 1; return '마트에서 배터리를 갈았는데도 안 가요. 버려야 하나요?' } },
  staff: { m: 3, t: '떨어뜨림', pay: 158000, f: j => { j.p.balance.br = 1; return '세면대에서 떨어뜨린 뒤로 꼼짝도 안 해요.' } },
  wheel: { m: 4, t: '가다 서다 함', pay: 150000, f: j => { j.p[pick(['third', 'fourth', 'escape'])].w = 1; return '흔들면 가는데 조금 있으면 또 서요. 다른 가게에서는 못 고친대요.' } },
  qdirt: { m: 4, t: '배터리가 금방 닳음', pay: 88000, c: ['qz'], f: j => { for (const k of ['qw1', 'qw2', 'qw3', 'qrotor', 'qbridge']) j.p[k].d = 1; return '새 배터리를 넣어도 넉 달이면 멈춰요.' } },
  rot: { m: 4, t: '차고 있어도 멈춤', pay: 142000, c: ['auto'], f: j => { j.p.rev1.w = 1; j.wind = .15; return '하루 종일 차고 있는데 자고 나면 서 있어요. 손으로 감으면 또 잘 가요.' } },
  date: { m: 5, t: '낮에 날짜가 바뀜', pay: 78000, c: ['auto'], f: j => { j.derr = rnd(9, 12); return '날짜가 점심때 바뀌어요. 밤에 바뀌어야 하잖아요.' } }
};
function mkOrder(type) {
  const o = { id: S.id++, who: pick(WHO), type, due: S.day + 3 + (Math.random() * 3 | 0), exp: S.day + 3 };
  if (type === 'build') {
    o.spec = rExt(pick(S.done < 3 ? ['man', 'qz'] : ['man', 'auto', 'auto', 'qz', 'lcd'])); if (o.spec.cal === 'auto' || o.spec.cal === 'man') o.acc0 = 1; if (S.done < 5 && o.spec.case === 'case:gold') o.spec.case = 'case:steel';
    o.acc = o.acc0 ? pick(S.done < 5 ? [15, 20] : [6, 8, 10]) : 1; o.pay = Math.round((matCost(o.spec) * 1.18 + { man: 165000, auto: 260000, qz: 90000, lcd: 38000 }[o.spec.cal] + (o.acc0 ? (20 - o.acc) * 4000 : 0)) / 1000) * 1000; o.due += 2;
    o.t = '맞춤 시계 제작'; o.q = pick(['딸 졸업 선물로 줄 거예요. 적어 온 그대로 부탁해요.', '결혼 10주년 시계를 맞추고 싶습니다.', '첫 월급으로 평생 찰 시계를 사려고요.', '가게 문을 연 기념으로 하나 맞추려고요.']);
  } else {
    const r = REP[type], cl = pick(r.c || (S.done >= 3 ? ['man', 'auto'] : ['man'])), j = full(blankJob('rep', rExt(cl))); if (cl === 'auto') r.c || (o.pay2 = 1.35); o.pay = Math.round(r.pay * (o.pay2 || 1) / 1000) * 1000; o.t = r.t; o.acc = CAL[cl].ty === 'm' ? 12 : 1; o.q = r.f(j, o); j.brand = pick(['한빛', '새벽', '정음', '은하', '모루']); o.job = j;
  }
  return o;
}
function newOrders(n) { for (let i = 0; i < n && S.orders.length < 6; i++) { const a = Object.keys(REP).filter(k => REP[k].m <= S.done); if (S.done >= 1) a.push('build', 'build'); S.orders.push(mkOrder(pick(a))) } }

// ---------- 소리
let AC;
VOL.on((v, end) => end && v && (ac(), nz(.03, .3, 3200, 3)));
const ac = () => { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C() } if (AC && AC.state === 'suspended') AC.resume() };
function nz(d, v, f, q = 1, ty = 'bandpass') { if (!AC || !S.snd) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = AC.createBufferSource(), g = AC.createGain(), l = AC.createBiquadFilter(); l.type = ty; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.buffer = b; s.connect(l); l.connect(g); g.connect(AC.destination); s.start() }
function tn(f, d, v, dl = 0) { if (!AC || !S.snd) return; const t = AC.currentTime + dl, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d) }
const snd = { touch: () => { nz(.02, .16, 3400, 5); tn(2300, .04, .012) }, find: () => { nz(.016, .22, 4600, 6); tn(3100, .05, .014) }, seat: s => { const f = clamp(4200 - s * 90, 1500, 4000); nz(.03, .42, f, 4); nz(.012, .3, f * 1.7, 6); tn(f * .5, .07, .03) }, tick: a => nz(.018, .05 + a * .1, a ? 5200 : 4300, 5), pick: () => nz(.03, .12, 3800, 3), set: () => { nz(.03, .25, 2600, 3); tn(1900, .05, .02) }, pop: () => { nz(.02, .3, 5200, 4); tn(2600, .09, .03) }, scr: () => nz(.02, .07, 3000, 6), ok: () => { tn(880, .15, .05); tn(1320, .25, .05, .08) }, bad: () => { nz(.09, .4, 900, 2); tn(170, .2, .06) }, wind: () => nz(.022, .16, 2300, 6), oil: () => tn(520, .06, .015), blow: () => nz(.4, .35, 900, .6), cash: () => { tn(1047, .15, .06); tn(1319, .15, .06, .09); tn(1568, .35, .06, .18) }, door: () => { tn(1568, .7, .05); tn(1245, .9, .05, .22) } };

function toast(t, bad) { const e = document.createElement('div'); e.textContent = t; if (bad) { e.className = 'bad'; snd.bad() } $('ts').append(e); while ($('ts').childElementCount > 2) $('ts').firstChild.remove(); setTimeout(() => e.remove(), 3600) }
function modal(h) { $('md').hidden = false; $('md').firstChild.innerHTML = h; return $('md').firstChild }
const closeM = () => { $('md').hidden = true };

// ---------- 장면
const R = new T.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
const PH = matchMedia('(pointer:coarse)').matches, PR0 = Math.min(devicePixelRatio || 1, PH ? 1.7 : 2);
// 화질 단계: [해상도, 접촉 그림자와 심도, 그림자 지도]. 약한 기기는 중간에서 시작하고, 버벅이면 저절로 내려간다
const LV = [[2, 1, 2048], [1.5, 1, 2048], [1.5, 0, 2048], [1.25, 0, 1024], [1, 0, 1024], [.8, 0, 512]], SUNS = [];
const WEAK = (() => { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; return /swiftshader|llvmpipe|basic render|intel.*hd graphics|intel.*uhd|mali-(4|t|g3|g5)|adreno.{0,8}[3-5]\d\d|powervr/i.test(n) || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 })();
let lv = Math.max(WEAK ? 2 : 0, +(sessionStorage.getItem('sigyebang_lv') || 0)); const LOW = PH || WEAK, lvS = n => Math.min(PH ? 1024 : 2048, LV[n][2]), lvK = n => [Math.min(PR0, LV[n][0]), LV[n][1], lvS(n)] + '';
let PR = Math.min(PR0, LV[lv][0]); R.setPixelRatio(PR); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 2, 900); cam.up.set(0, 0, 1); sc.background = new T.Color(0x17110d); sc.fog = new T.Fog(0x17110d, 260, 560);
{ // 스튜디오 조명을 구워 금속에 비치는 환경맵으로 쓴다
  const e = new T.Scene(), box = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) };
  e.add(new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.MeshBasicMaterial({ color: 0x15130f, side: T.BackSide })));
  box(0xfff0da, 1.5, 26, 9, -4, 20, 20); box(0xfff0da, 2.6, 9, 4, -12, 20, 22); box(0xffffff, .85, 9, 22, 14, 2, 26); box(0xd8e6ff, 1.5, 8, 26, -30, 2, 10); box(0xffd9a8, 1.5, 6, 24, 30, -4, 12); box(0xffffff, .9, 30, 4, 0, -30, 16); box(0xfff6e8, 1.15, 18, 9, 2, -10, 30); box(0xffffff, 2.4, 1.2, 16, -9, -6, 26); box(0x2c2a24, 1, 80, 80, 0, 0, -20);
  const g = new T.PMREMGenerator(R); sc.environment = g.fromScene(e, .025).texture; g.dispose();
}
const sun = new T.DirectionalLight(0xfff0dc, .92); sun.position.set(-46, 40, 105); sun.castShadow = true; sun.shadow.mapSize.set(lvS(lv), lvS(lv)); SUNS.push(sun); Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 66, bottom: -66, near: 20, far: 230 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 3.2; sc.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0x6a5a48, .3));
{ // 책상과 고무 매트
  const wood = cv(1024, 1024, (g, w, h) => { g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const y = Math.random() * h, a = Math.random() * 14; g.strokeStyle = `rgba(${Math.random() < .5 ? '30,16,8' : '150,100,60'},${Math.random() * .16})`; g.lineWidth = .5 + Math.random() * 2.5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + a, w * .6, y - a, w, y + a * .4); g.stroke() } g.fillStyle = 'rgba(15,8,4,.7)'; for (const y of [0, 340, 690]) g.fillRect(0, y, w, 3) });
  const wt = tex(wood, 2.4); wt.encoding = T.sRGBEncoding; const d = mesh(new T.PlaneGeometry(900, 700), std({ map: wt, roughness: .5, metalness: 0, envMapIntensity: .5 }), 0, 60, -2.6); d.castShadow = false; sc.add(d);
  const mt = cv(2048, 1400, (g, w, h) => { g.fillStyle = '#1c4538'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.035)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2) } const u = w / 230; for (let i = 0; i <= 230; i += 5) { g.fillStyle = i % 10 ? 'rgba(190,225,210,.06)' : 'rgba(190,225,210,.15)'; g.fillRect(i * u, 0, 1.6, h); if (i * u < h) g.fillRect(0, i * u, w, 1.6) } });
  const mm = new T.CanvasTexture(mt); mm.encoding = T.sRGBEncoding; mm.anisotropy = 8; const s = new T.Shape(), a = 115, b = 78, r = 5; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const m = ext(s, 2.6, .4, std({ color: 0x15382e, roughness: .85 }), -2.6), t = new T.ShapeGeometry(s), uv = t.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 230 + .5, uv.getY(i) / 156 + .5); const q = mesh(t, std({ map: mm, roughness: .82, envMapIntensity: .9 }), 0, 0, .02); q.castShadow = false; sc.add(m, q);
}
{ // 기름 종지, 드라이버 거치대, 유리 덮개
  const oil = new T.Group(); oil.add(cyl(17, 2.4, std({ color: 0x3a2417, roughness: .45 }), 0, 0, 1.2, 64)); OILC.forEach((c, i) => { const a = i * TAU / 3 + .5, x = Math.cos(a) * 9, y = Math.sin(a) * 9; oil.add(cyl(5.2, 4, std({ color: 0xe9ecec, roughness: .2 }), x, y, 4.2, 40), cyl(4.4, .2, new T.MeshPhysicalMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: .05, clearcoat: 1 }), x, y, 6.2, 40)); const r = new T.Mesh(new T.TorusGeometry(4.8, .42, 12, 48), std({ color: 0xe9ecec, roughness: .2 })); r.position.set(x, y, 6.2); oil.add(r) }); oil.position.set(82, 53, 0); oil.scale.setScalar(.72); sc.add(bake(oil));
  const rk = new T.Group(), wd = std({ color: 0x4a2d1a, roughness: .5 }); rk.add(mesh(new T.BoxGeometry(46, 20, 1.6), wd, 0, 0, .8), mesh(new T.BoxGeometry(2.6, 20, 4.4), wd, -14, 0, 2.2), mesh(new T.BoxGeometry(2.6, 20, 4.4), wd, 12, 0, 2.2)); DRV.slice(0, 3).concat([['', '#c8a23a'], ['', '#7a7d82']]).forEach(([, c], i) => { const g = new T.Group(); g.add(cyl(.6, 7, M.steel, 0, 0, 3.5, 16), cyl(1.35, 24, M.steel, 0, 0, 19, 6), cyl(1.7, 4, std({ color: c, roughness: .35 }), 0, 0, 33, 28), cyl(1.45, 1.2, M.polish, 0, 0, 35.6, 28)); g.rotation.y = PI / 2; g.position.set(-19, -7.6 + i * 3.8, 5.7); rk.add(g) }); rk.position.set(42, 53, 0); sc.add(bake(rk));
  const bg = new T.Group(), pr = [[15, 0], [15, 11], [13.5, 15.5], [9, 18.6], [3, 20], [0, 20.2]].map(p => new T.Vector2(...p)), lg = new T.LatheGeometry(pr, 64); lg.rotateX(PI / 2); const gm = M.glass.clone(); gm.side = T.DoubleSide; gm.opacity = .13; const l = mesh(lg, gm); l.layers.set(1); l.castShadow = false; bg.add(l, mesh(new T.SphereGeometry(2, 24, 16), M.brass, 0, 0, 22)); bg.position.set(-108, 26, 0); sc.add(bg);
}
const MAC = {}, TGT = new T.CanvasTexture($('tc')); { // 타임그래퍼, 초음파 세척기, 탈자기
  const rb = (w, d, z, r, m, z0) => { const s = new T.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return ext(s, z, .5, m, z0) }, gy = std({ color: 0xc9cdc9, roughness: .5 }), dk = std({ color: 0x23262a, roughness: .5 });
  const a = MAC.tgb = new T.Group(), f = new T.Group(); f.add(rb(30, 17, 4, 1.6, gy, 0), rb(21, 12.6, .7, .8, dk, 4)); const sg = new T.Mesh(new T.PlaneGeometry(19.4, 11), new T.MeshBasicMaterial({ map: TGT, color: 0xb9c9bf })); sg.position.z = 4.95; f.add(sg); sg.position.x = 0; for (let i = 0; i < 3; i++) f.add(cyl(1, 1.2, i ? dk : std({ color: 0xa3262a, roughness: .4 }), 12.9, 4 - i * 4, 4.4, 24)); f.rotation.x = .42; f.position.z = 3.6; a.add(f, rb(28, 14, 3, 1.4, dk, 0)); a.position.set(-60, 52, 0);
  const b = MAC.wash = new T.Group(), s = new T.Shape(circ(9.4, 64)); s.holes.push(new T.Path(circ(8.6, 64))); b.add(rb(24, 19, 7, 2, gy, 0), ext(s, 4.4, .25, M.steel, 7), cyl(8.6, .3, new T.MeshPhysicalMaterial({ color: 0x9fd0dc, roughness: .04, clearcoat: 1, transparent: true, opacity: .75 }), 0, 0, 10, 56), cyl(8.6, .3, M.steel, 0, 0, 7.4, 56), cyl(1.4, 1, dk, 8, -9.6, 3.6, 24)); b.children[4].rotation.x = 0; for (let i = 0; i < 5; i++) { const w = wheelC(30, .16, 10, .25, 8.6 + i * .15); w.position.set(Math.cos(i * 2.4) * 4.4, Math.sin(i * 2.4) * 4, 0); b.add(w) } b.position.set(-31, 53, 0);
  const c = MAC.dem = new T.Group(); c.add(rb(17, 12, 6.4, 1.6, std({ color: 0x1f4f8f, roughness: .42 }), 0), rb(11, 7, .5, .8, std({ color: 0xe8ebea, roughness: .5 }), 6.4), cyl(1.5, 1.4, std({ color: 0xa3262a, roughness: .35 }), 6.4, -3.4, 6.9, 28)); c.position.set(-86, 51, 0);
  for (const k in MAC) { MAC[k].traverse(o => { o.mid = k; if (o.isMesh) o.receiveShadow = true }); sc.add(MAC[k]) }
}
const MN = { tgb: '타임그래퍼', wash: '초음파 세척기', dem: '탈자기' }, hitM = (x, y) => { ray(x, y); const h = rc.intersectObjects(Object.values(MAC).filter(m => m.visible), true)[0]; return h && h.object.mid };
const holder = new T.Group(); { const s = new T.Shape(circ(19, 96)); s.holes.push(new T.Path(circ(15.2, 96))); holder.add(ext(s, 5, .5, std({ color: 0x1b1c1f, roughness: .45, metalness: .3 }), 0)); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, k = mesh(new T.BoxGeometry(4.6, 3, 2.2), M.brass, Math.cos(a) * 16.4, Math.sin(a) * 16.4, 5.6); k.rotation.z = a; holder.add(k) } sc.add(holder) }
const cush = cyl(15, 2, std({ color: 0x31343a, roughness: .95 }), 0, 0, 1, 64); sc.add(cush);
const W = new T.Group(); W.position.z = 7.4; sc.add(W);
const TL = tools(); { // 전용 공구
  const w = (g, x = .12, y = .1) => { g.rotation.set(x, y, 0); const o = new T.Group(); o.add(g); o.visible = false; o.traverse(m => m.castShadow = false); return o }, G = () => new T.Group(), wd = std({ color: 0x6b3f22, roughness: .5 }), bl = std({ color: 0x24262b, roughness: .45 });
  TL.op = w((() => { const g = G(); g.add(cyl(1.2, 14, M.steel, 0, 0, 9), mesh(new T.BoxGeometry(34, 5, 3), M.steel, 0, 0, 3), cyl(4.4, 28, wd, 0, 0, 30, 40)); for (const x of [-16, 16]) g.add(cyl(.7, 3, M.polish, x, 0, .6, 16)); return g })());
  TL.hp = w((() => { const g = G(); g.add(cyl(.75, 3, Q.white, 0, 0, 1.5, 28), cyl(1.3, 12, M.polish, 0, 0, 9, 32), cyl(2.6, 34, bl, 0, 0, 32, 32), cyl(3.1, 3, M.brass, 0, 0, 50, 32)); return g })());
  TL.hr = w((() => { const g = G(); for (const q of [-1, 1]) { const m = mesh(new T.BoxGeometry(1.1, 1.8, 13), M.steel, q * 2.2, 0, 7); m.rotation.y = q * .28; g.add(m, mesh(new T.BoxGeometry(1.5, 1.6, .35), M.polish, q * .95, 0, .3)) } g.add(cyl(3.4, 7, M.steel, 0, 0, 16, 36), cyl(2.3, 24, bl, 0, 0, 31, 32)); return g })());
  TL.mw = w((() => { const g = G(); g.add(cyl(5.4, 3, M.steel, 0, 0, 1.6, 64), cyl(6.6, 6, M.brass, 0, 0, 6, 64), cyl(2.4, 22, M.polish, 0, 0, 20, 32), cyl(4, 7, bl, 0, 0, 34, 36)); return g })());
  TL.sb = w((() => { const g = G(); g.add(mesh(new T.BoxGeometry(.5, .5, 3), M.steel, -.5, 0, 1.5), mesh(new T.BoxGeometry(.5, .5, 3), M.steel, .5, 0, 1.5), cyl(.9, 14, M.steel, 0, 0, 10, 20), cyl(2, 34, M.polish, 0, 0, 33, 28)); return g })(), .5, .45);
  TL.mm = w((() => { const g = G(); [[0, 0xb3261e], [5.4, 0x17181a]].forEach(([x, c]) => { g.add(cyl(.16, 8, M.polish, x, 0, 4, 12, .4), cyl(1.3, 30, std({ color: c, roughness: .4 }), x, 0, 23, 24)) }); return g })(), .45, .4);
  { const q = tools().tw; q.traverse(m => { if (m.isMesh) { m.material = std({ color: 0x2b2d31, roughness: .55, side: T.DoubleSide }) } }); TL.pt = q }
} for (const k in TL) sc.add(TL[k]);
const ringM = (c, i = .84) => { const m = new T.Mesh(new T.RingGeometry(i, 1, 72), new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, side: T.DoubleSide, toneMapped: false })); m.renderOrder = 20; m.layers.set(1); m.visible = false; sc.add(m); return m };
const HL = [ringM(0xffc34d, .95), ringM(0xffc34d, .95)], HR = []; for (let i = 0; i < 12; i++) HR.push(ringM(0xffffff));
const dustG = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0xffffff, size: .32 })); W.add(dustG);

// ---------- 접촉 그림자(AO)와 심도. 느린 기기에서는 끈다
let hq = LV[lv][1]; const HQ = () => PP && (S.gq === 2 || hq && S.gq !== 0); const PP = (() => {
  if (!R.capabilities.isWebGL2) { hq = 0; return null }
  const o = {}, q = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; qs.add(q);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', md = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), dc = new T.PerspectiveCamera(); md.blending = T.NoBlending;
  const cm = `varying vec2 u;uniform sampler2D tD;uniform mat4 pi;uniform vec2 px;
float ud(vec4 v){return dot(v,vec4(1./16777216.,1./65536.,1./256.,1.)*(255./256.));}
vec3 vp(vec2 c){c=(floor(c/px)+.5)*px;float d=ud(texture2D(tD,c));vec4 p=pi*vec4(c*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}`;
  const ao = new T.ShaderMaterial({ vertexShader: vs, extensions: { derivatives: true }, uniforms: { tD: { value: null }, pi: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, k: { value: 1 } }, fragmentShader: cm + `uniform float k;
void main(){vec2 u0=u+px*.25;vec3 p=vp(u0);if(p.z<-800.){gl_FragColor=vec4(1.);return;}
vec3 a=vp(u0+vec2(px.x,0.))-p,b=p-vp(u0-vec2(px.x,0.)),c=vp(u0+vec2(0.,px.y))-p,d=p-vp(u0-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
for(int i=0;i<18;i++){float f=(float(i)+r)/18.,t=float(i)*2.39996+r*6.2832,R=mix(.25,4.2,f*f);vec2 o=vec2(cos(t),sin(t))*R*k/-p.z;o.x*=px.x/px.y;vec3 q=vp(u0+o)-p;float l=length(q)+1e-4;s+=max(0.,dot(n,q)/l-.12)*smoothstep(R*2.6,R*.5,l);}
gl_FragColor=vec4(vec3(clamp(1.-s/18.*2.3,0.,1.)),1.);}` });
  const fin = new T.ShaderMaterial({ vertexShader: vs, uniforms: { tC: { value: null }, tD: { value: null }, tA: { value: null }, pi: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, f: { value: 60 }, mx: { value: 5 }, tm: { value: 0 } }, fragmentShader: cm + `uniform sampler2D tC,tA;uniform float f,mx,tm;
float coc(float z){float e=abs(z-f);return clamp((e-3.-f*.07)/(f*.55),0.,1.)*mx;}
float occ(vec2 c,float z){float s=0.,w=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec2 q=c+(vec2(float(x),float(y))+.5)*px*2.;float k=1./(1.+abs(-vp(q).z-z)*3.);s+=texture2D(tA,q).r*k;w+=k;}return s/w;}
void main(){float z=-vp(u).z,c0=coc(z);float A=occ(u,z);vec3 c=texture2D(tC,u).rgb;
if(mx>.5){float w=1.;for(int i=1;i<22;i++){float t=float(i)*2.39996,r=sqrt(float(i)/22.)*mx;vec2 q=u+vec2(cos(t),sin(t))*r*px;float zq=-vp(q).z,cq=coc(zq);float k=smoothstep(r-1.,r+.5,zq<z-1.?cq:min(cq,c0));c+=texture2D(tC,q).rgb*k;w+=k;}c/=w;}
c*=mix(vec3(.10,.085,.075),vec3(1.),A);
vec2 v=u-.5;c*=1.-dot(v,v)*.62;c=mix(c,c*c*(3.-2.*c),.32);vec3 h3=fract(vec3(gl_FragCoord.xyx+tm)*.1031);h3+=dot(h3,h3.yzx+33.33);c+=(fract((h3.x+h3.y)*h3.z)-.5)*.012;gl_FragColor=vec4(c,1.);}` });
  o.size = (w, h) => { ['c', 'd', 'a'].forEach(k => o[k] && o[k].dispose()); o.c = new T.WebGLMultisampleRenderTarget(w, h, { format: T.RGBAFormat, encoding: T.sRGBEncoding }); o.c.samples = 4; o.c.texture.encoding = T.sRGBEncoding; const n = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }; o.d = new T.WebGLRenderTarget(w, h, n); o.a = new T.WebGLRenderTarget(w >> 1, h >> 1); o.w = w; o.h = h };
  o.draw = (f, tm) => {
    const u = ao.uniforms, v = fin.uniforms, bg = sc.background, fg = sc.fog; R.setRenderTarget(o.c); R.render(sc, cam);
    dc.copy(cam); dc.layers.set(0); dc.updateMatrixWorld(); sc.background = null; sc.fog = null; sc.overrideMaterial = md; const sa = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(o.d); R.setClearColor(0xffffff, 1); R.clear(); R.render(sc, dc); sc.overrideMaterial = null; sc.background = bg; sc.fog = fg; R.shadowMap.autoUpdate = sa;
    q.material = ao; u.tD.value = o.d.texture; u.pi.value.copy(cam.projectionMatrixInverse); u.px.value.set(1 / o.w, 1 / o.h); u.k.value = cam.projectionMatrix.elements[5] * .5; R.setRenderTarget(o.a); R.render(qs, qc);
    q.material = fin; v.tC.value = o.c.texture; v.tD.value = o.d.texture; v.tA.value = o.a.texture; v.pi.value.copy(u.pi.value); v.px.value.copy(u.px.value); v.f.value = f; v.mx.value = 7 * o.h / 900 ; v.tm.value = tm % 97; R.setRenderTarget(null); R.render(qs, qc);
  }; return o;
})();

// ---------- 완성품 사진: 고른 부품 그대로 찍는다
const TH = {}, ts = new T.Scene(), tcam = new T.PerspectiveCamera(26, 1.5, 5, 600); ts.environment = sc.environment; ts.background = new T.Color(0xf1ebdf);
{ tcam.up.set(0, 0, 1); tcam.position.set(-26, -86, 112); tcam.lookAt(0, -1, 0); const l = new T.DirectionalLight(0xfff0dc, 1.05); l.position.set(-46, 40, 105); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 20, far: 230 }); l.shadow.normalBias = .05; l.shadow.radius = 4; const p = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: .3 })); p.position.z = -8; p.receiveShadow = true; ts.add(l, p, new T.HemisphereLight(0xffffff, 0x6a5a48, .3)) }
function model(e, brand = S.brand) {
  const g = new T.Group();
  const cal = e.cal || 'man'; for (const q of cal === 'lcd' ? ['dcase', 'dlcd', 'strap'] : [...(cal === 'auto' ? ['dring'] : []), 'dial', 'hhand', 'mhand', 'shand', 'case', 'stem', 'strap']) { const m = shape(q, { sku: q === 'dial' ? e.dial : /hand/.test(q) ? e.hand : q === 'strap' ? e.strap : e.case, brand, cal }); if (q === 'dlcd') drawLCD(m, { t: new Date(2026, 5, 28, 10, 58, 36) }); if (q === 'dring') m.rot.rotation.z = -23 / 31 * TAU; if (q === 'hhand') m.rot.rotation.z = -10.14 * PI / 6; if (q === 'mhand') m.rot.rotation.z = -8.5 * PI / 30; if (q === 'shand') m.rot.rotation.z = cal === 'qz' ? -3.7 : -PI; g.add(m) }
  g.rotation.y = PI; return g;
}
function thumb(e, brand = S.brand) {
  const k = JSON.stringify(e) + brand; if (TH[k]) return TH[k];  const g = model(e, brand);
  ts.add(g); R.setPixelRatio(1); R.setSize(720, 480, false); R.render(ts, tcam); TH[k] = $('cv').toDataURL('image/jpeg', .88); ts.remove(g); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) if (m.map && m.map.image && m.map.image.width >= 1536) m.map.dispose() } }); R.setPixelRatio(PR); R.setSize(innerWidth, innerHeight, false); return TH[k];
}
// 공구 걸이에 거는 공구 사진
const TPIC = {}, pcam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 600);
function toolPic(k) {
  if (TPIC[k]) return TPIC[k]; const t = k.replace(/\d/, ''), m0 = MAC[k], a = m0 ? m0.clone() : TL[t].children[0].clone(); a.visible = true; a.traverse(o => { o.layers.enable(0) }); let m = !!m0; if (!m) { a.position.set(0, 0, 0); a.rotation.set(0, 0, t === 'op' ? .5 : 0); a.scale.set(1, 1, 1) } else a.position.set(0, 0, 0);
  if (t === 'dr') TL.dr.children[0].children.forEach((c, i) => { a.children[i].visible = i === +k[2] }); let dm = null; if (t === 'oi') a.traverse(o => { if (o.isMesh && o.material === TL.oi.children[0].drop.material) { dm = o; o.material = o.material.clone(); o.material.color.set(OILC[+k[2]]).convertSRGBToLinear() } });
  m = m || t === 'lo'; const g = new T.Group(); g.add(a); g.updateMatrixWorld(true); const b = new T.Box3(); a.traverse(o => { if (o.isMesh) { let v = o, s = 1; while (v) { if (!v.visible) s = 0; v = v.parent } if (s) b.expandByObject(o) } }); const c = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()), W0 = 132, H0 = 156; let r = m ? Math.max(z.z * .8 + z.y * .7, z.x * H0 / W0) * .54 : Math.max(z.z * .86 + z.x * .5, (z.z * .52 + z.x) * H0 / W0) * .5; if (t === 'tw' || t === 'pt') { r = 11; c.z = b.min.z + 14 } pcam.left = -r * W0 / H0; pcam.right = r * W0 / H0; pcam.top = r; pcam.bottom = -r; pcam.updateProjectionMatrix(); m ? pcam.up.set(0, 0, 1) : pcam.up.set(-.5, 0, .87); pcam.position.set(c.x - (m ? 60 : 24), c.y - 200, c.z + (m ? 150 : 30)); pcam.lookAt(c);
  const bg = ts.background, fl = ts.children.filter(o => o.isMesh && o.material.isShadowMaterial); fl.forEach(o => o.visible = false); ts.background = new T.Color(0xe9e4d8).convertSRGBToLinear(); ts.add(g); R.setRenderTarget(null); R.setPixelRatio(1); R.setSize(W0, H0, false); R.render(ts, pcam); TPIC[k] = $('cv').toDataURL('image/png'); ts.remove(g); ts.background = bg; fl.forEach(o => o.visible = true); R.setPixelRatio(PR); R.setSize(innerWidth, innerHeight, false); void dm; return TPIC[k];
}
// 상품 사진: 진짜 부품 모형을 찍는다. 목록이 뜬 뒤 몇 개씩 나누어 채운다
const SP = {}; function skuPic(k) {
  if (SP[k]) return SP[k]; const g = SHOP.model1(k), c = new T.PerspectiveCamera(24, 1, 1, 200), l = ts.children.filter(o => o.isMesh && o.material.isShadowMaterial), bg = ts.background, d = /^strap/.test(k) ? 40 : 28; c.layers.enable(1); c.position.set(0, d * .86, d * .52); c.lookAt(0, 0, 0); l.forEach(o => o.visible = false); ts.background = new T.Color(0xe9e4d8).convertSRGBToLinear(); ts.add(g); const ex = R.toneMappingExposure; R.toneMappingExposure = 1.5; try { R.setRenderTarget(null); R.setPixelRatio(1); R.setSize(176, 176, false); R.render(ts, c); SP[k] = $('cv').toDataURL('image/jpeg', .9); } finally { R.toneMappingExposure = ex; ts.remove(g); g.traverse(o => { if (o.isMesh) o.geometry.dispose() }); ts.background = bg; l.forEach(o => o.visible = true); R.setPixelRatio(PR); R.setSize(innerWidth, innerHeight, false); } return SP[k];
}
function skuPics() { const l = [...document.querySelectorAll('img[data-sku]:not([src])')]; if (view !== 'shop' || !l.length) return; const t = performance.now(); for (const i of l) { try { i.src = skuPic(i.dataset.sku) } catch (e) { i.src = 'data:,' } if (performance.now() - t > 24) break } setTimeout(skuPics, 16) }
const pic = (e, b) => `<img class="ph" alt="" src="${thumb(e, b)}">`;

// ---------- 카메라
cam.layers.enable(1); tcam.layers.enable(1);
const C = { az: -PI / 2, el: 1.04, d: 150, t: new T.Vector3(0, 0, 3), gz: null }; let port = 0;
const seat = () => { const w = innerWidth / innerHeight; return mb && port ? { el: 1.12, d: 138, t: [0, 4, 0], az: -PI / 2 } : { el: port ? 1.08 : .98, d: mb ? 132 : Math.max(port ? 128 / w : 188, (port ? 70 : 172) / (.573 * w)), t: [port || mb ? 0 : 1, port ? -4 : mb ? 2 : 10, 0], az: -PI / 2 } };
function preset() { C.am = 0; C.gz = seat() }
// 가까이 볼수록 그림자 지도를 좁혀 또렷하게
let shw = 0, shq = ''; function shUp() { const h = clamp(C.d * .5, 21, 84) , x = Math.round(C.t.x / 4) * 4, y = Math.round(C.t.y / 4) * 4, k = Math.round(Math.log2(h) * 6); sun.target.position.set(x, y, 0); sun.position.set(x - 46, y + 40, 105); if (shq !== x + ',' + y + ',' + k) { shq = x + ',' + y + ',' + k; shN = 1 } if (k !== shw) { shw = k; const q = 2 ** (k / 6), c = sun.shadow.camera; c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); sun.shadow.normalBias = q * .0009; sun.shadow.bias = -.00025 } }
function camUp(dt) {
  if (C.gz) { const k = 1 - Math.exp(-dt * 6), g = C.gz; let da = g.az - C.az; da = Math.atan2(Math.sin(da), Math.cos(da)); C.az += da * k; C.el += (g.el - C.el) * k; C.d += (g.d - C.d) * k; C.t.lerp(v1.fromArray(g.t), k); if (Math.abs(g.d - C.d) < .2 && Math.abs(g.el - C.el) < .004 && Math.abs(da) < .004 && C.t.distanceTo(v1.fromArray(g.t)) < .08) C.gz = null }
  cam.position.set(C.t.x + Math.cos(C.az) * Math.cos(C.el) * C.d, C.t.y + Math.sin(C.az) * Math.cos(C.el) * C.d, C.t.z + Math.sin(C.el) * C.d); cam.lookAt(C.t); shUp();
}
const v1 = new T.Vector3(), v2 = new T.Vector3(), q0 = new T.Quaternion(), qF = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI);
let mb = 0, nw = 0, lpz = 300, lpm = 1;
// 가만히 있을 때는 쉬엄쉬엄 그리고, 그림자는 바뀔 때만 다시 만든다
var awake = 0, shN = 1; function wake(ms = 700) { awake = Math.max(awake, performance.now() + ms) }
for (const t of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup']) addEventListener(t, () => wake(), { capture: true, passive: true });
function fit() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); if (S && HQ()) PP.size(w * PR | 0, h * PR | 0); wake(400); cam.aspect = w / h; mb = S && S.ui ? S.ui === 'm' ? 1 : 0 : PH && Math.min(w, h) <= 600 ? 1 : 0; nw = !mb && w <= 960; document.body.classList.toggle('nw', nw); document.body.classList.toggle('mb', !!mb); document.body.classList.toggle('ls', !!mb && w > h); if (!mb) cam.setViewOffset(w, h, w > 1100 ? 70 : 0, h * .06, w, h); else if (w > h) cam.setViewOffset(w, h, 118, -14, w, h); else cam.setViewOffset(w, h, 0, h * .105, w, h); lpz = Math.round(mb ? w > h ? h * .6 : w * .58 : nw ? Math.min(w * .48, h * .4) : Math.min(h * .53, w * .305)); document.documentElement.style.setProperty('--lp', lpz + 'px'); document.documentElement.style.setProperty('--bh', $('bar').offsetHeight + 'px'); cam.updateProjectionMatrix(); const p = w < h ? 1 : 0; if (p !== port) { port = p; if (J) { loadJob(J); preset('all') } } }
addEventListener('resize', fit);

// ---------- 작업대에 시계 올리기
let ob = {}, so = {}, home = {}, tw = [], flipA = 0, rot0 = {};
const faceUp = k => P[k].s === 1 || k === 'strap' || k === 'stem' || k === 'dlcd';
// 무브먼트 두께와 초침 위치에 맞춰 외장 부품을 손본다
function shape(k, o) {
  const c = CAL[o.cal], fd = c.fd || 0, g = BUILD[k]({ ...o, cs: o.cal === 'qz', dt: o.cal === 'auto', fd, bd: c.bd || 0 });
  if (fd && /dial|hand/.test(k)) g.children[0].position.z -= fd; if (fd && k === 'cannon') g.add(tubeZ(.62, .365, .84, M.steel, -5.24)); if (fd && k === 'hourw') { const s = cyc0(16, .15, 32, MECH.WH); s.holes.push(new T.Path(circ(.66, 32))); g.add(tubeZ(.8, .66, .85, M.gilt, -4.83), ext(s, .2, .03, M.gilt, -3.08, 2)) }; return g;
}
function make(k) {
  const j = J, q = j.p[k], g = shape(k, { sku: skuOf(j, k), brand: j.kind === 'rep' ? j.brand : S.brand, cal: j.cal, br: q.br, w: q.w, d: q.d });
  if (q.d && k !== 'dzebra') dirty(g); if (!g.rows) bakeP(g, k); const a = new T.Group(); a.add(g); a.g = g; a.k = k; a.traverse(o => o.pid = k); return a;
}
const fr = k => P[k].h ? ob[P[k].h] : (c => c && !J.p[c].in ? ob[c] : W)(Object.keys(CARRY).find(c => CARRY[c].includes(k) && J.p[c]));
function plate() { const j = J; if (W.pl) W.remove(W.pl); W.pl = BUILD[CAL[j.cal].pl]({ sku: j.ext.case, brand: j.kind === 'rep' ? j.brand : S.brand }); if (j.pd) dirty(W.pl); bakeP(W.pl); W.pl.traverse(o => o.pid = 'plate'); W.add(W.pl) }
function loadJob(j) {
  for (const k in ob) ob[k].parent && ob[k].parent.remove(ob[k]); for (const k in so) so[k].forEach(s => s.parent && s.parent.remove(s)); if (W.pl) W.remove(W.pl);
  ob = {}; so = {}; home = {}; tw = []; act = null; J = j; S.cur = j ? j.id : null; $('ins').hidden = true; if (!j) { refresh(); return }
  plate(); const list = OD(j).filter(k => j.kind !== 'tut' || !TUTX.includes(k));
  for (const k of list) { const a = ob[k] = make(k); a.box = new T.Box3().setFromObject(a); a.box.getCenter(a.c = new T.Vector3()); a.box.getSize(a.sz = new T.Vector3()) }
  // 부품 자리: 가로 화면은 좌우, 세로 화면은 위아래
  const row = (l, x0, x1, y, dy, sx) => { let x = x0, h = 0; for (const k of l) if (ob[k]) { const w = ob[k].sz.x + 2.6, t = ob[k].sz.y; if (Math.abs(x - x0) + w > Math.abs(x1 - x0) && x !== x0) { x = x0; y += dy * (h + 2.6); h = 0 } home[k] = [x + sx * w / 2, y + dy * t / 2]; x += sx * w; h = Math.max(h, t) } };
  const RL = list.filter(k => !EXT.includes(k)).sort((a, b) => ob[b].sz.y - ob[a].sz.y), LL = list.filter(k => EXT.includes(k) && k !== 'strap').sort((a, b) => ob[a].sz.y - ob[b].sz.y); if (port) { row(RL, -27, 29, -23, -1, 1); row(LL, -27, 29, 24, 1, 1); home.strap = [52, 30] } else { row(RL, 24, list.length > 30 ? 88 : 74, 39, -1, 1); row(LL, -24, -72, 39, -1, -1); home.strap = [-85, 0] }
  if (!mb && !port) spots(list);
  for (const k of list) { const q = j.p[k], a = ob[k]; so[k] = q.sc.map(() => { const s = bake(screwMesh(sco(j, k).k)); s.traverse(o => { o.pid = k; o.isS = 1 }); return s }) }
  for (const k of list) j.p[k].in || toHome(k, 1); for (const k of list) { const a = ob[k]; if (j.p[k].in) { fr(k).add(a); a.position.set(0, 0, restZ(k)); a.quaternion.identity() } so[k].forEach((s, i) => putScrew(k, i)) }
  flipA = j.flip; W.rotation.y = flipA * PI; phases(); tilt(); refresh();
}
// PC: 앉은 자리에서 다 보이도록, 종이와 공구 걸이에 가리지 않는 빈자리에 부품을 늘어놓는다
function spots(list) {
  const g = seat(), w = innerWidth, h = innerHeight, bh = $('bar').offsetHeight, m = nw ? [196, 210, 214, 240, 88, 78, w - 24, 92] : [254, 250, 292, 296, 112, 44, 780, 84], U = [[w - m[0], bh, w, bh + m[1] + 14], [0, bh, m[2], bh + m[3]], [0, h - m[4] + 12, w, h], [(w - Math.min(w, 860)) / 2, h - m[4] - m[5], (w + Math.min(w, 860)) / 2, h], [(w - m[6]) / 2, h - m[4] - m[5] - m[7], (w + m[6]) / 2, h]], kp = [cam.position.clone(), cam.quaternion.clone()], bx = [[-21, -21, 21, 21]];
  cam.position.set(g.t[0], g.t[1] - Math.cos(g.el) * g.d, g.t[2] + Math.sin(g.el) * g.d); cam.lookAt(g.t[0], g.t[1], g.t[2]); cam.updateMatrixWorld(); const G = [], see = (x, y) => { const [a, b] = scrn(new T.Vector3(x, y, 0)); return a > 8 && a < w - 8 && b > bh + 6 && !U.some(r => a > r[0] && a < r[2] && b > r[1] && b < r[3]) };
  for (let y = 40; y > -46; y -= 2) for (let x = -94; x <= 94; x += 2) if (see(x, y)) G.push([x, y]); const ok = new Set(G.map(p => p[0] + ',' + p[1])), s2 = v => Math.round(v / 2) * 2;
  const big = k => /^(strap|case|back|dcase)$/.test(k) ? 1 : 0, left = []; for (const k of [...list].sort((a, b) => big(a) - big(b) || ob[b].sz.x * ob[b].sz.y - ob[a].sz.x * ob[a].sz.y)) {
    const sx = ob[k].sz.x / 2 + 1.1, sy = ob[k].sz.y / 2 + 1.1, dy = J.p[k].sc.length ? 1.8 : 0, up = Math.max(0, ob[k].sz.z - 3) * .75, L = EXT.includes(k) ? 1 : -1; let b = null, bc = 1e9; for (const [x, y] of G) { let c = Math.hypot(x, y * 1.2) + (x * L > 0 ? 26 : 0); if (c > bc) continue; if (bx.some(r => x - sx < r[2] && x + sx > r[0] && y - sy - dy < r[3] && y + sy + up > r[1])) continue; for (let i = -1; i <= 1; i++) for (let n = -1; n <= 1; n++) if (!ok.has(s2(x + i * sx * .8) + ',' + s2(y + n * sy * .8))) c += big(k) ? 34 : 400; if (c < bc) { bc = c; b = [x, y] } }
    if (!b || bc > 390) left.push(k); else { home[k] = b; bx.push([b[0] - sx, b[1] - sy - dy, b[0] + sx, b[1] + sy + up]) }
  }
  // 못 놓은 것은 옆에 밀어 둔다. 그 부품 차례에만 시점이 옆으로 간다
  const R0 = Math.max(24, ...G.map(p => p[0])), L0 = Math.min(-24, ...G.map(p => p[0])); let xl = L0 - 2, x = R0 + 2, y = 36, m2 = 0; W.nb = left; for (const k of left) { const { x: a, y: b } = ob[k].sz; if (big(k)) { home[k] = [xl - a / 2, 4]; xl -= a + 3; continue } if (y - b < -36) { x += m2 + 3; y = 36; m2 = 0 } home[k] = [x + a / 2, y - b / 2]; y -= b + 4; m2 = Math.max(m2, a) }
  cam.position.copy(kp[0]); cam.quaternion.copy(kp[1]); cam.updateMatrixWorld();
}
function homeT(k) { const a = ob[k], [x, y] = home[k], f = faceUp(k); return [new T.Vector3(f ? x + a.c.x : x - a.c.x, y - a.c.y, f ? a.box.max.z + .05 : -a.box.min.z + .05), f ? qF : q0] }
function toHome(k, now) { const [p, q] = homeT(k), a = ob[k]; sc.attach(a); if (now) { a.position.copy(p); a.quaternion.copy(q) } else move(a, p, q, .4, 6) }
function putScrew(k, i) {
  const s = so[k][i], t = J.p[k].sc[i], d = sco(J, k); if (t < 0) { const h = home[k], a = ob[k]; sc.add(s); s.rotation.set(PI / 2, 0, i * .9); s.position.set(h[0] - a.sz.x / 2 + 1 + i * 1.9, h[1] - a.sz.y / 2 - .3, .55); return }
  const n = d.s ? -1 : 1; fr(k).add(s); s.rotation.set(d.s ? PI : 0, 0, n * (i * 1.3 - t * 26) * (d.lh ? -1 : 1)); s.position.set(d.p[i][0], d.p[i][1], n * (d.z + (1 - Math.min(1, t)) * 1.5 + lift(k)));
}
// 덜 누른 부품은 그만큼 떠 있다
const restZ = k => { const d = sco(J, k), v = d && d.k >= 4 && k !== 'strap' ? (d.s ? -1 : 1) * (1 - clamp(Math.min(...J.p[k].sc), 0, 1)) * .5 : 0; return lift(k) + v };
const lift = k => P[k].pv && P[k].pv.some(q => J.al[q]) ? .5 : 0;
function move(o, p, q, d, arc = 0, cb) { tw = tw.filter(t => t.o !== o); tw.push({ o, a: o.position.clone(), qa: o.quaternion.clone(), p: p.clone(), q, t: 0, d, arc, cb }) }
const pops = []; function twUp(dt) { for (const q of [...pops]) { q.t += dt; const e = Math.exp(-q.t * 26) * Math.abs(Math.sin(q.t * 58)) * .16; if (J.p[q.a.k] && J.p[q.a.k].in && !tw.some(t => t.o === q.a)) q.a.position.z = restZ(q.a.k) + e; if (q.t > .22) { if (J.p[q.a.k] && J.p[q.a.k].in) q.a.position.z = restZ(q.a.k); pops.splice(pops.indexOf(q), 1) } } for (const t of [...tw]) { t.t = Math.min(1, t.t + dt / t.d); const e = t.t * t.t * (3 - 2 * t.t); t.o.position.lerpVectors(t.a, t.p, e); t.o.position.z += Math.sin(e * PI) * t.arc; t.o.quaternion.copy(t.qa).slerp(t.q, e); if (t.t >= 1) { tw = tw.filter(x => x !== t); t.cb && t.cb() } } }
function tilt() {
  for (const b of OD(J)) if (P[b].pv && ob[b]) { for (const k of P[b].pv) if (ob[k] && J.p[k].in) { const a = J.al[k], g = ob[k].g; g.rotation.order = 'ZXY'; g.rotation.x = a ? -a[1] / 2.2 : 0; g.rotation.y = a ? a[0] / 2.2 : 0 } }
  for (const k of OD(J)) if (ob[k] && J.p[k].in && (P[k].pv || sco(J, k) && sco(J, k).k >= 4) && !tw.some(t => t.o === ob[k])) { ob[k].position.z = restZ(k); so[k].forEach((s, i) => putScrew(k, i)) }
}
// 바퀴 정지 각도를 맞물리는 톱니에 맞춘다
function phases() {
  const lag = (z, d) => -d * .06 * TAU / z; rot0 = {}; rot0.minutew = meshPhase(0, 12, [0, 0], 36, XY.minutew) + lag(36, -1); rot0.hourw = meshPhase(rot0.minutew, 10, XY.minutew, 40, [0, 0]); rot0.setw = meshPhase(rot0.minutew, 36, XY.minutew, 22, XY.setw); if (CAL[J.cal].ty !== 'm') return; const pin = (k, n) => ob[k] && ob[k].g.children[n], set = (k, n, a) => { const m = pin(k, n); if (m) m.rotation.z = a };
  // 구동 이의 앞면이 닿도록 이 틈의 절반만큼 늦춘다
  set('center', 4, meshPhase(0, 80, XY.barrel, 10, XY.center) + lag(10, 1)); set('third', 4, meshPhase(0, 80, XY.center, 10, XY.third) + lag(10, -1)); set('fourth', 4, meshPhase(0, 75, XY.third, 10, XY.fourth) + lag(10, 1)); set('escape', 4, meshPhase(0, 80, XY.fourth, 8, XY.escape) + lag(8, -1));
  rot0.ratchet = RAT0; rot0.crownw = meshPhase(RAT0, 62, XY.ratchet, 41, XY.crownw); rot0.wp = PI / 26; rot0.dint = meshPhase(rot0.hourw, 16, [0, 0], 32, XY.dint); rot0.dw = meshPhase(rot0.dint, 32, XY.dint, 32, XY.dwheel);
}

// ---------- 조립과 분해
// 케이스에 든 채로 손댈 수 있는 부품
const INC = ['balance', 'shock', 'qbrid', 'qbat', 'qins'], depJ = (j, k) => OD(j).filter(q => q !== k && j.p[q].in && !(CARRY[k] || []).includes(q) && !(q === 'case' && INC.includes(k)) && (kOf(j, q).includes(k) || q === 'back' && P[k].s === 0 && !P[k].h || q === 'case' && j.cal !== 'lcd' && !P[k].h && !INC.includes(k) && OD(j).indexOf(k) < OD(j).indexOf('case'))), deps = k => depJ(J, k);
let blk = null; const warn = k => { blk = { k, t: 2.4 } };
function canIn(k) {
  const h = P[k].h; if (h && J.p[h].in) { warn(h); return `${P[h].n}을(를) 꺼내 놓고 조립해야 합니다`.replace(/을\(를\)/, jong(P[h].n) ? '을' : '를') }
  const m = kOf(J, k).find(q => !J.p[q].in); if (m) { warn(m); return `${P[m].n} 먼저 들어가야 합니다` }
  const b = deps(k)[0]; if (b) { warn(b); return `${P[b].n} 때문에 자리가 막혀 있습니다` }
  if (!h && P[k].s >= 0 && P[k].s !== J.flip) return '시계를 뒤집어야 넣을 수 있습니다'; return '';
}
function canOut(k) {
  if (k === 'plate') return J.cal === 'lcd' ? '케이스는 받침 위에 있습니다' : '지판은 고정대에 물려 있습니다';
  const b = deps(k).pop(); if (b) { warn(b); return `${P[b].n} 먼저 빼야 합니다. 빨간 고리로 표시했습니다` }
  if (P[k].h && J.p[P[k].h].in) { warn(P[k].h); return `${P[P[k].h].n}째로 먼저 꺼내세요` }
  if (J.wind > .05 && LET.includes(k)) return '태엽에 힘이 남아 있습니다. 먼저 태엽 풀기를 누르세요';
  const d = sco(J, k); if (d && d.k !== 6 && J.p[k].sc.some(s => s > .04)) return d.k === 4 ? `${P[k].n}은 꽉 끼워져 있습니다. 핸즈 리무버로 눌러 빼세요`.replace('은 ', jong(P[k].n) ? '은 ' : '는 ') : d.s !== P[k].s && k === 'dial' ? '뒤집어서 문자판 나사 두 개를 먼저 푸세요' : `${ro(FX[d.k][2])} 먼저 푸세요`;
  if (!P[k].h && fr(k) === W && P[k].s >= 0 && P[k].s !== J.flip) return '반대쪽에서 빼야 합니다. 뒤집으세요'; return '';
}
const refit = k => { for (const c of CARRY[k] || []) if (J.p[c] && J.p[c].in && ob[c]) { fr(c).add(ob[c]); ob[c].position.set(0, 0, restZ(c)); ob[c].quaternion.identity(); so[c].forEach((s, i) => putScrew(c, i)) } };
function putIn(k) {
  const q = J.p[k], a = ob[k], f = fr(k); f.attach(a); snd.pick();
  move(a, new T.Vector3(0, 0, sco(J, k) && sco(J, k).k >= 4 && k !== 'strap' ? (sco(J, k).s ? -.5 : .5) : 0), q0, a.position.length() < .4 ? .07 : .2, 0, () => {
    q.in = 1; snd.seat(Math.max(a.sz.x, a.sz.y)); if (navigator.vibrate) navigator.vibrate(14); pops.push({ a, t: 0 });
    if (P[k].pv) { for (const p of P[k].pv) if (!['center', 'qw2', 'qrotor'].includes(p) && !(J.kind === 'tut' && p === 'third')) { const t = rnd(0, TAU), r = rnd(.55, .8); J.al[p] = [Math.cos(t) * r, Math.sin(t) * r] } }
    if (k === 'dial') J.dust += 2 + (Math.random() * 3 | 0); else if (/hand/.test(k) && Math.random() < .4) J.dust++;
    if (k === 'hhand' && J.cal === 'auto') J.derr = Math.min(J.mt || 0, 24 - (J.mt || 0)); if (k === 'dbat') J.hang = 1; refit(k); dustUp(); tilt(); refresh(); save();
  });
}
function takeOut(k) {
  const q = J.p[k]; q.in = 0; q.sc = q.sc.map(() => -1); if (P[k].pv) for (const p of P[k].pv) delete J.al[p];
  for (const o of ops(J)) if (o.on === k) J.oil[o.id] = { a: 0, t: o.t }; if (['ratchet', 'click', 'arbor', 'mspring'].includes(k)) J.wind = 0; if (k === 'dial') J.dust = 0; if (k === 'hhand') J.derr = 0;
  sc.attach(ob[k]); q.sc.forEach((s, i) => putScrew(k, i)); refit(k); dustUp(); tilt(); refresh();
}
function dustUp() { const n = on('dial') ? J.dust : 0, a = []; for (let i = 0; i < n; i++) { const t = i * 2.4 + 1, r = 3 + (i * 37 % 90) / 10; a.push(Math.cos(t) * r, Math.sin(t) * r, -3.3) } dustG.geometry.setAttribute('position', new T.Float32BufferAttribute(a, 3)); dustG.visible = n > 0 }

// ---------- 손잡이(나사, 축, 기름 자리)
function handles() {
  const h = [], f = J.flip, cu = cur0(); if (view || Math.abs(flipA - f) > .02) return h;
  for (const k of OD(J)) {
    const d = sco(J, k); if (!d || !ob[k] || !J.p[k].in || !(tool === 'dr' && (d.k < 3 || d.k === 7) || fxT(d.k) === cu || fxT(d.k, 1) === cu && d.k !== 6)) continue; const w = fr(k);
    if (w === W) { if (k !== 'strap' && !!d.s !== !!f) continue; if (k !== 'back' && k !== 'strap' && on('back') && !d.s || d.s && on('case') || !!d.s === (P[k].s === 1) && deps(k).some(q => q !== 'case')) continue } else if (P[k].h && J.p[P[k].h].in || deps(k).length) continue;
    d.p.forEach((p, i) => h.push({ ty: 's', k, i, fr: w, x: p[0], y: p[1], z: (d.s || k === 'strap' && f ? -1 : 1) * (d.z + .3), r: [.8, 1.05, 1.3, 8, 1.5, 1.6, 3.6, 1.3][d.k], c: J.p[k].sc[i] >= .9 ? 0x6fd39a : 0xffffff }));
  }
  if (tool === 'oi') for (const q of ops(J)) { const w = fr(q.on); if (!J.p[q.on].in || q.hide && J.p[q.hide].in || (P[q.on].pv || []).some(p => J.al[p]) || w === W && (!!q.s !== !!f || !q.s && on('back')) || w !== W && P[q.on].h && J.p[P[q.on].h].in) continue; h.push({ ty: 'o', q, fr: w, x: q.xy[0], y: q.xy[1], z: q.z + (q.s ? -.1 : .1), r: q.r || .95, c: J.oil[q.id].a > .02 ? 0x6fd39a : 0xffffff }) }
  if ((tool === 'tw' || tool === 'pt') && !f) for (const k in J.al) if (J.al[k]) h.push({ ty: 'a', k, x: XY[k][0] + J.al[k][0], y: XY[k][1] + J.al[k][1], z: (AZ[k] || BT) + .6, r: .85, c: 0xff7a1a });
  if (tool === 'tw' && J.hang && on('dclip') && !(on('back') && on('dframe'))) h.push({ ty: 'm', id: 'ac', fr: fr('dclip'), x: 8.6, y: 9, z: 1.7, r: 1.2, c: 0xff7a1a });
  if (tool === 'mm' && !f && !on('back')) { if (on('qbat')) h.push({ ty: 'm', id: 'volt', x: XY.qbat[0], y: XY.qbat[1], z: 3.1, r: 2, c: 0xffffff }); if (on('qmod')) h.push({ ty: 'm', id: 'coil', x: 3.9, y: 11.9, z: 1.9, r: 1.8, c: 0xffffff }); if (on('qbrid') && on('qw1')) h.push({ ty: 'm', id: 'cur', x: -10.4, y: -1.4, z: 3.2, r: 1.2, c: 0xffffff }); if (on('dbat') && !on('dclip') || on('dclip')) h.push({ ty: 'm', id: 'volt', fr: fr('dbat'), x: 0, y: -1, z: 1.7, r: 3, c: 0xffffff }) }
  return h;
}
const cur0 = () => tool === 'dr' ? 'dr' + dsz : tool === 'oi' ? 'oi' + oilT : tool, wp = h => v1.set(h.x, h.y, h.z).applyMatrix4((h.fr || W).matrixWorld);
const scrn = v => { v2.copy(v).project(cam); return [(v2.x + 1) / 2 * innerWidth, (1 - v2.y) / 2 * innerHeight] };
function hitH(x, y) { let b = null, bd = 1e9; for (const h of handles()) { const [a, c] = scrn(wp(h)), d = Math.hypot(a - x, c - y), lim = Math.max(h.k === 'back' && h.r > 4 ? 90 : touch ? 36 : 20, h.r * innerHeight / C.d * 1.8); if (d < lim && d < bd) { bd = d; b = h } } return b }
const rc = new T.Raycaster(), ndc = new T.Vector2();
const ray = (x, y) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rc.setFromCamera(ndc, cam); return rc.ray };
const onZ = (x, y, z) => { const r = ray(x, y), t = (z - r.origin.z) / r.direction.z; return r.origin.clone().addScaledVector(r.direction, t) };
function boxD(k, x, y) { const o = ob[k]; let l = 1e9, r = -1e9, t = 1e9, u = -1e9; for (let i = 0; i < 4; i++) { const [a, d] = scrn(new T.Vector3(o.c.x + (i & 1 ? .5 : -.5) * o.sz.x, o.c.y + (i & 2 ? .5 : -.5) * o.sz.y, o.c.z).applyMatrix4(o.matrixWorld)); l = Math.min(l, a); r = Math.max(r, a); t = Math.min(t, d); u = Math.max(u, d) } return [Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - u)), Math.min(r - l, u - t)] }
function hitP(x, y) { ray(x, y); if (touch && step && step.pt && ob[step.pt] && !J.p[step.pt].in && boxD(step.pt, x, y)[0] < 14) return { k: step.pt, p: ob[step.pt].c.clone().applyMatrix4(ob[step.pt].matrixWorld) }; const l = Object.values(ob).concat(W.pl || []), h = rc.intersectObjects(l, true).filter(i => i.object.material !== M.glass && i.object.visible)[0]; if (h) return { k: h.object.pid, p: h.point };
  let b = null, bd = touch ? 44 : 24; for (const k in ob) if (!J.p[k].in) { const c = ob[k].c.clone().applyMatrix4(ob[k].matrixWorld), [q, w] = boxD(k, x, y), e = q + w * .02 - (step && step.pt === k ? 8 : 0); if (e < bd) { bd = e; b = { k, p: c } } } return b }

// ---------- 입력
const pt = new Map(); let act = null, cx = 0, cy = 0, hov = null, touch = 0, pinch = null, still = 0;
const cvs = $('cv');
cvs.addEventListener('pointerdown', e => {
  ac(); cvs.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); touch = e.pointerType === 'touch'; cx = e.clientX; cy = e.clientY; $('ring').hidden = true; if (document.activeElement) document.activeElement.blur();
  if (pt.size === 2) { if (act && act.ty === 'p') dropP(1); act = null; const [a, b] = [...pt.values()]; pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]), C.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return }
  if (!J || e.button === 2 || e.button === 1) { act = { ty: 'pan', x: cx, y: cy, rt: e.button === 2 }; return }
  const h = hitH(cx, cy) || (touch && step && step.hk && step.hk.ty === 'a' ? handles().find(x => x.ty === 'a' && x.k === step.hk.k) : null); if (h) { act = { ...h, t: 0 }; if (h.ty === 's') startScrew(act); return }
  const p = hitP(cx, cy), mc = !p && hitM(cx, cy); if (mc) { const b = $(mc); b.hidden ? toast('이 시계에는 쓰지 않습니다') : b.disabled ? toast('씻을 부품을 먼저 꺼내세요') : b.click(); act = { ty: 'orb' }; return }
  if (tool === 'bl') { if (p) blow(); act = { ty: 'orb' }; return }
  if (tool === 'lo') { if (p) inspect(p.k); act = { ty: 'orb' }; return }
  if ((tool === 'tw' || tool === 'pt') && p) {
    let k = p.k; while (k !== 'plate' && J.p[k].in && P[k].h && !J.p[P[k].h].in && canOut(k)) k = P[k].h; if (step && step.out && P[step.pt].h === k && !J.p[k].in) k = step.pt; // 겉이 막힌 하위 부품을 잡으면 묶음째 집는다
    if (k !== 'plate' && P[k].pl && tool !== 'pt') { toast(/bat/.test(k) ? '쇠 핀셋으로 배터리를 집으면 합선됩니다. 플라스틱 핀셋을 쓰세요' : k === 'qrotor' ? '로터는 자석이라 쇠 핀셋에 달라붙습니다. 플라스틱 핀셋을 쓰세요' : `쇠 핀셋은 ${P[k].n}에 흠집을 냅니다. 플라스틱 핀셋을 쓰세요`, 1); act = { ty: 'orb' }; return }
    if (k !== 'plate' && !J.p[k].in) { const m = k === 'dframe' || k === 'barrel' || k === 'aframe' ? canIn(k) : ''; if (m && /먼저/.test(m)) toast(m); grab(k, 0); return }
    const no = canOut(k); act = no ? { ty: 'orb', tap: k, no, x: cx, y: cy } : { ty: 'lift', k, x: cx, y: cy }; return;
  }
  act = { ty: 'orb' };
});
addEventListener('pointermove', e => {
  const o = pt.get(e.pointerId); touch = e.pointerType === 'touch'; hov = e.target === cvs;
  if (!o) { cx = e.clientX; cy = e.clientY; return }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pt.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; pan(mx - pinch[2], my - pinch[3]); pinch[2] = mx; pinch[3] = my; C.d = clamp(pinch[1] * pinch[0] / d, 24, 320); return }
  cx = e.clientX; cy = e.clientY; if (!act) return;
  if (act.ty === 'lift' && Math.hypot(cx - act.x, cy - act.y) > 8) { const k = act.k; takeOut(k); grab(k, 1); return }
  if (act.ty === 'orb' || act.ty === 'pan') { C.gz = null; C.am = 0 } if (act.ty === 'orb') { C.az -= dx * .006; C.el = clamp(C.el + dy * .006, .18, 1.55) } else if (act.ty === 'pan') pan(dx, dy);
});
let lt = ['', 0]; const up = e => { if (!pt.delete(e.pointerId)) return; if (pt.size < 2) pinch = null; if (!act) return; const a = act; act = null; $('ga').hidden = true; ghost(); if (a.rt && Math.hypot(cx - a.x, cy - a.y) < 5) ringMenu(cx, cy); if (a.ty === 'p') { act = a; dropP(); act = null } else if (a.tap && Math.hypot(cx - a.x, cy - a.y) < 6) toast(a.no); else if (a.ty === 'lift') { const n = performance.now(); if (a.k === lt[0] && n - lt[1] < 450) { takeOut(a.k); toHome(a.k); snd.pick(); lt = ['', 0] } else { lt = [a.k, n]; toast('뺄 수 있습니다. 끌어내거나 두 번 누르면 트레이로 옮깁니다') } } else if (a.ty === 's' || a.ty === 'o') { refresh(); save() } };
addEventListener('pointerup', up); addEventListener('pointercancel', up); cvs.addEventListener('contextmenu', e => e.preventDefault());
cvs.addEventListener('wheel', e => { e.preventDefault(); if (LP.on && over()) { lpm = clamp(lpm * Math.exp(-e.deltaY * .0012), .5, 2.2); return } C.gz = null; C.am = 0; const a = onZ(e.clientX, e.clientY, 6), k = clamp(Math.exp(e.deltaY * .0012), .7, 1.4), d = clamp(C.d * k, 24, 320), f = 1 - d / C.d; C.d = d; C.t.x = clamp(C.t.x + (a.x - C.t.x) * f, -95, 95); C.t.y = clamp(C.t.y + (a.y - C.t.y) * f, -70, 70) }, { passive: false });
function pan(dx, dy) { const s = C.d * .57 / innerHeight, c = Math.cos(C.az), n = Math.sin(C.az); C.t.x = clamp(C.t.x + (n * dx + c * dy / Math.sin(C.el) * -1) * s, -95, 95); C.t.y = clamp(C.t.y + (-c * dx - n * dy / Math.sin(C.el)) * s, -70, 70) }
let gh = null; const GM = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x6a4a10, transparent: true, opacity: .3, depthWrite: false, metalness: 0, roughness: 1 });
function ghost(k) { if (gh) { gh.parent && gh.parent.remove(gh); gh = null } if (!k) return; gh = ob[k].g.clone(); const g = new T.Group(); g.add(gh); gh = g; gh.traverse(o => { if (o.isMesh) { o.material = GM; o.castShadow = o.receiveShadow = false } o.layers.set(1); o.raycast = () => { } }); fr(k).add(gh) }
function grab(k, from) {
  tw = tw.filter(t => t.o !== ob[k]); sc.attach(ob[k]); snd.pick(); if (!from && !P[k].h && P[k].s >= 0 && P[k].s !== J.flip && !kOf(J, k).some(q => !J.p[q].in)) { J.flip = P[k].s; toast(P[k].s ? '문자판 쪽으로 뒤집었습니다' : '무브먼트 쪽으로 뒤집었습니다'); refresh() }
  const m = canIn(k); act = { ty: 'p', k, from, m, sx: cx, sy: cy, pr: 0, st: 0, far: from }; if (m && !from) toast(m); if (!m) ghost(k);
}
// WASD 이동, Shift를 누르면 회전, Z/X 확대와 축소
const kd = new Set(), kv = [0, 0, 0];
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input:not([type=range]),select')) return; if (/^Key[WASDZX]$/.test(e.code) && !view && $('md').hidden) { kd.add(e.code[3]); e.preventDefault() } });
addEventListener('keyup', e => kd.delete(e.code[3])); addEventListener('blur', () => kd.clear());
function keyCam(dt, sh) {
  if (view || !$('md').hidden) kd.clear(); const h = k => kd.has(k) ? 1 : 0, g = [h('D') - h('A'), h('W') - h('S'), h('X') - h('Z')], e = 1 - Math.exp(-dt * 12); g.forEach((v, i) => { kv[i] += (v - kv[i]) * e; if (!v && Math.abs(kv[i]) < .01) kv[i] = 0 });
  if (!kv.some(v => v)) return; C.gz = null; C.am = 0; if (sh) { C.az += kv[0] * dt * 1.7; C.el = clamp(C.el + kv[1] * dt * 1.1, .18, 1.55) } else pan(-kv[0] * dt * innerHeight * .8, kv[1] * dt * innerHeight * .8 * Math.sin(C.el)); C.d = clamp(C.d * Math.exp(kv[2] * dt * 1.3), 24, 320);
}
let shf = 0; for (const t of ['keydown', 'keyup']) addEventListener(t, e => shf = e.shiftKey);
const tgt = k => v1.copy(ob[k].c).applyMatrix4(fr(k).matrixWorld).clone(), tol = k => clamp(Math.max(ob[k].sz.x, ob[k].sz.y) * .16, .9, 3.4);
function dropP(cancel) {
  const k = act.k, a = ob[k], g = act; ghost(); TL.tw.sq = 0;
  if (!cancel && !g.m && g.st >= 1) { putIn(k); return }
  const c = a.c.clone().applyMatrix4(a.matrixWorld), t = tgt(k), d = Math.hypot(c.x - t.x, c.y - t.y);
  if (!cancel && !g.m && !g.far && d < Math.max(a.sz.x, a.sz.y) * .5 + 3) { // 대충 놓으면 위에 얹힌 채로 남는다
    const p = a.position.clone(); p.z -= Math.max(0, c.z - t.z - 1.6); const e = new T.Quaternion().setFromAxisAngle(new T.Vector3(t.y - c.y, c.x - t.x, 0).normalize(), .1).multiply(a.quaternion.clone()); move(a, p, e, .16, 0, snd.pick); toast('자리에 안 맞아 위에 얹혔습니다. 다시 집어 맞추세요'); return;
  }
  toHome(k); save();
}
function startScrew(a) {
  const q = J.p[a.k], d = sco(J, a.k), cu = cur0(), v = q.sc[a.i], id = a.k + a.i; let m = dir === 'auto' ? v < .02 ? 1 : v >= .95 ? -1 : ld[id] || 1 : dir; if (d.k === 4 || d.k === 6) m = cu === 'hr' ? -1 : 1;
  const nd = fxT(d.k, m < 0); if (cu !== nd) { toast(`여기는 ${KN[nd]}${jong(KN[nd]) ? '이' : '가'} 맞습니다${d.k < 3 ? '. 안 맞는 날은 나사 홈을 긁습니다' : ''}`, 1); if (d.k < 3 && tool === 'dr') J.scr++; act = null; return }
  if (m < 0 && d.k === 4 && v < .02) { act = null; return } if (m < 0 && a.k !== 'back' && on(a.k)) { const b = deps(a.k)[0]; if (b && b !== 'case') { toast(canOut(a.k)); act = null; return } }
  if (m < 0 && J.wind > .05 && LET.includes(a.k)) { toast('태엽에 힘이 남아 있습니다. 지금 풀면 바퀴가 한꺼번에 돌아 이가 상합니다. 태엽 풀기부터 누르세요', 1); act = null; return }
  ld[id] = a.dir = m; a.fk = d.k; if (m > 0 && v < 0) { q.sc[a.i] = 0; putScrew(a.k, a.i); snd.pick() }
}
const ld = {};
let T1 = 0; const qw = new T.Quaternion(), sz1 = k => Math.min(1, Math.max(ob[k].sz.x, ob[k].sz.y) / 8);
function hold(dt) {
  const g = $('ga'), show = (n, v, a, b, mx) => { g.hidden = false; g.style.left = clamp(cx, 0, innerWidth - 150) + 'px'; g.style.top = Math.max(cy - (touch && !hg ? 50 : 0), 110) + 'px'; g.firstChild.textContent = n; const u = g.querySelector('u'); u.style.left = a / mx * 100 + '%'; u.style.width = (b - a) / mx * 100 + '%'; g.querySelector('s').style.left = clamp(v / mx * 100, 0, 98) + '%' };
  if (act.ty === 'p') {
    const k = act.k, a = ob[k], f = !P[k].h && (P[k].s >= 0 ? P[k].s : J.flip) ? qF : q0, t = tgt(k), y = cy - (touch ? 44 : 0), T0 = tol(k) * (touch ? 1.6 : clamp(C.d / 110, 1, 1.7)), g = act; a.quaternion.slerp(f, 1 - Math.exp(-dt * 14)); v2.copy(a.c).applyQuaternion(a.quaternion); const of = v2.clone();
    const w0 = onZ(cx, y, t.z), d = Math.hypot(w0.x - t.x, w0.y - t.y), mv = Math.hypot(cx - g.sx, cy - g.sy); g.sx = cx; g.sy = cy; if (g.far && d > T0 * 5 + 8) g.far = 0;
    const ok = !g.m && !g.far, u = ok ? clamp(1 - (d - T0) / (T0 * 2 + 5), 0, 1) : 0, hv = t.z + 1 + (1 - u * u * (3 - 2 * u)) * Math.max(4, 12 - t.z + a.sz.z / 2), w = onZ(cx, y, hv);
    g.near = ok && d < T0 * 3 + 8;
    // 자리 근처에서는 끌림이 생기고, 맞으면 닿은 채로 내려앉는다
    const pull = ok ? clamp(1 - d / (T0 * 2.2), 0, 1) ** .7 * .9 : 0; let x = w.x + (t.x - w.x) * pull, yy = w.y + (t.y - w.y) * pull, z = hv, wob = 0;
    if (ok && d < T0) {
      if (!g.st) { g.st = 1; snd.touch(); if (navigator.vibrate) navigator.vibrate(6) } g.pr = Math.min(1, g.pr + dt * 1.15 + mv * .0045); const s = g.pr; if (s > .55 && g.st < 2) { g.st = 2; snd.find(); if (navigator.vibrate) navigator.vibrate(8) }
      z = t.z + (s < .55 ? 1 - s * .7 : .62 * (1 - (s - .55) / .45) ** 1.6 + .02); wob = (1 - s) * .05; const j = (1 - s) * .16 * (sz1(k)); x = t.x + Math.sin(T1 * 23) * j + (w.x - t.x) * .1 * (1 - s); yy = t.y + Math.cos(T1 * 19) * j + (w.y - t.y) * .1 * (1 - s);
      if (s >= 1) { act = null; ghost(); putIn(k); return }
    } else if (g.st) { g.st = 0; g.pr = 0; snd.pick() }
    T1 += dt; const kk = 1 - Math.exp(-dt * (g.st ? 30 : 20)); a.position.lerp(v1.set(x - of.x, yy - of.y, z - of.z), kk); if (wob) a.quaternion.multiply(qw.setFromAxisAngle(v2.set(Math.sin(T1 * 11), Math.cos(T1 * 13), 0), wob * dt * 9)); if (gh) GM.opacity = g.st ? .12 : .2 + .1 * Math.sin(T1 * 5); return;
  }
  if (act.ty === 'a') { // 축 끝을 루비 구멍에 맞추기
    const o = J.al[act.k]; if (!o) { act = null; return }
    const w = W.worldToLocal(onZ(cx, cy, W.position.z + ((AZ[act.k] || BT) + .6))); if (C.gz || !act.w0) { act.w0 = w; act.o0 = [...o]; return }
    const gn = act.lp ? .12 : clamp(40 / C.d, .2, 1); let x = act.o0[0] + (w.x - act.w0.x) * gn, y = act.o0[1] + (w.y - act.w0.y) * gn; const l = Math.hypot(x, y), m = l < .34 ? .25 : Math.min(1, .95 / l), k = 1 - Math.exp(-dt * 14); o[0] += (x * m - o[0]) * k; o[1] += (y * m - o[1]) * k;
    const nr = Math.hypot(...o) < .16; if (nr && !act.nr) snd.find(); act.nr = nr; act.t = nr ? act.t + dt : 0; if (act.t > .2) { delete J.al[act.k]; snd.seat(3); if (navigator.vibrate) navigator.vibrate(14); tilt(); act = null; refresh(); save(); return } tilt(); return;
  }
  if (act.ty === 's') {
    const q = J.p[act.k], b = q.sc[act.i], K = act.fk, d = act.dir * dt * (b > 1 ? .42 : K === 3 ? .8 : 1.15); let t = b + d; if (K > 4) t = Math.min(t, 1.12);
    if ((S.up.torque || act.demo) && K !== 3 && act.dir > 0 || act.demo && act.dir > 0) t = Math.min(t, Math.max(b, 1.12)); if ((b * 18 | 0) !== (t * 18 | 0)) snd.scr();
    if (act.dir > 0 && t > .72 && lift(act.k)) { if (!act.w) { act.w = 1; toast('뻑뻑합니다. 축이 구멍에 안 들어간 상태입니다', 1) } if (t > .97) { const k = P[act.k].pv.find(p => J.al[p]); J.p[k].br = 1; q.sc[act.i] = .6; toast(`${P[k].n} 축이 부러졌습니다. 새 부품이 필요합니다`, 1); act = null; refresh(); return } }
    if (t > 1.52 && K === 4) { q.sc[act.i] = 1.2; J.scr++; toast('너무 세게 눌렀습니다. 바늘이 서로 닿을 뻔했습니다', 1); act = null; $('ga').hidden = true; refresh(); return }
    if (t > 1.52) { q.sc[act.i] = -1; J.scr++; S.cash -= 1500; putScrew(act.k, act.i); toast('너무 조여 나사 머리가 부러졌습니다. 새 나사 1,500원', 1); act = null; $('ga').hidden = true; refresh(); return }
    if (t <= 0) { const k = act.k; q.sc[act.i] = -1; putScrew(k, act.i); snd.pick(); act = null; $('ga').hidden = true; if (K === 4) { takeOut(k); toHome(k) } tilt(); refresh(); save(); return }
    q.sc[act.i] = t; putScrew(act.k, act.i); if (K === 3) ob.back.rotation.z = -t * 5; if (K >= 4) tilt(); show(act.dir > 0 ? (t < .95 ? (K > 3 ? '누르는 중' : '조이는 중') : t < 1.3 ? '알맞음' : '너무 셈') : K > 3 ? '빼는 중' : '푸는 중', t, .95, 1.3, 1.55); if (act.demo && (act.dir > 0 && t >= 1.1)) { act = null; g.hidden = true; refresh(); save() } return;
  }
  if (act.ty === 'm') { act.t += dt; const n = act.id === 'ac' ? 1.6 : 1; show(act.id === 'ac' ? 'AC 접점 잇는 중' : '재는 중', act.t, n * .96, n, n); if (act.t >= n) { const id = act.id; act = null; g.hidden = true; measure(id) } return }
  if (act.ty === 'o') { const o = J.oil[act.q.id]; if (act.demo && o.a >= .52) { act = null; g.hidden = true; refresh(); save(); return } if (o.a < .02) o.t = oilT; let a = o.a + dt * .42; if (S.up.oiler) a = Math.min(a, Math.max(o.a, .55)); if ((o.a * 12 | 0) !== (a * 12 | 0)) snd.oil(); o.a = Math.min(1.2, a); if (act.q.t < 0 && !act.w) { act.w = 1; toast('앙크 축에는 기름을 넣지 않습니다. 진폭이 떨어집니다', 1) } else if (o.t !== act.q.t && act.q.t >= 0 && !act.w) { act.w = 1; toast(`${ONM[act.q.id]}에는 ${OILN[act.q.t]}을 씁니다`, 1) } show(o.a < .3 ? '부족' : o.a < .8 ? '알맞음' : '넘침', o.a, .3, .8, 1.2) }
}
function blow() { snd.blow(); if (on('case')) return toast('케이스를 씌운 뒤에는 안쪽 먼지를 불 수 없습니다'); if (J.dust) { J.dust = 0; dustUp(); toast('먼지를 날렸습니다'); refresh() } }

function inspect(k) {
  const e = $('ins'); if (k === 'plate') { e.hidden = false; e.innerHTML = `<b>${J.cal === 'lcd' ? '케이스' : '지판'}</b><p>${J.pd ? '<span class="bad">굳은 기름때가 앉아 있습니다. 바퀴를 모두 빼고 세척하세요.</span>' : '깨끗합니다.'}</p>`; return }
  const q = J.p[k], sk = skuOf(J, k), n = S.inv[sk] || 0, f = []; snd.pick();
  if (q.br) f.push(k === 'mspring' ? '태엽이 중간에서 끊어져 있습니다.' : k === 'balance' ? '바퀴가 기울어 흔들립니다. 축이 부러졌습니다.' : /bat/.test(k) ? '테두리에 하얀 가루가 보입니다. 다 닳은 배터리입니다.' : k === 'qmod' ? '코일 끝이 푸르게 부식됐습니다. 선이 끊어진 것 같습니다.' : k === 'dspr' ? '스프링이 눌려 납작해졌습니다. 뒷뚜껑에 닿지 않습니다.' : '축 끝이 부러졌습니다.');
  if (q.w) f.push(q.in && on('tbridge') ? '이 바퀴 근처에서 회전이 걸립니다. 꺼내서 봐야 합니다.' : '톱니가 뭉개져 있습니다.');
  if (q.d) f.push(k === 'dzebra' ? '고무 접점에 먼지와 기름때가 묻었습니다. 닦으면 숫자가 돌아옵니다.' : '굳은 기름과 때가 끼어 있습니다. 세척이 필요합니다.'); if (k === 'balance' && J.mag) f.push('헤어스프링이 서로 달라붙습니다. 자성이 있습니다.');
  const lo = q.sc.filter(s => s < .9).length; if (q.in && lo) f.push(`나사 ${lo}개가 덜 조여졌습니다.`);
  if (k === 'strap' && !q.in) {
    const w = J.ord && J.ord.want, l = Object.keys(J.cal === 'lcd' ? Object.fromEntries(Object.keys(RESN).map(c => ['r' + c, 1])) : STN).map(c => 'strap:' + c).filter(c => have(c) && c !== J.ext.strap);
    e.hidden = false; e.innerHTML = `<b>시곗줄</b><p class="q">지금 줄은 ${SKU[J.ext.strap].n}입니다.${w && J.ext.strap !== w ? ` 손님은 ${eul(SKU[w].n)} 원합니다.` : ''}</p><div class="acts">${l.map(c => `<button class="b p w" data-st="${c}">${ro(SKU[c].n)} 교체 (보유 ${have(c)})</button>`).join('')}${w && !have(w) && J.ext.strap !== w ? `<button class="b" data-by="${w}">내일 도착 ${won(SKU[w].p)}</button><button class="b p" data-ex="${w}">바로 받기 ${won(SKU[w].p * 1.3)}</button>` : ''}<button class="b w" data-x>닫기</button></div>`; return;
  }
  e.hidden = false; e.innerHTML = `<b>${P[k].n}</b><p class="q">${P[k].d}</p><p class="${f.length ? 'bad' : 'good'}">${f.join(' ') || '이상 없습니다.'}</p><div class="acts">${q.br || q.w ? (q.in ? '<p class="b w" style="border:0">교체하려면 먼저 빼내세요</p>' : n ? `<button class="b p w" data-rp="${k}">새 부품으로 교체 (보유 ${n})</button>` : `<button class="b" data-by="${sk}">내일 도착 ${won(SKU[sk].p)}</button><button class="b p" data-ex="${sk}">바로 받기 ${won(SKU[sk].p * 1.3)}</button>`) : ''}<button class="b w" data-x>닫기</button></div>`;
}
$('ins').onclick = e => { const d = e.target.dataset; if ('x' in d) $('ins').hidden = true; else if (d.rp) { S.inv[SKU['m:' + d.rp] ? 'm:' + d.rp : 0]--; Object.assign(J.p[d.rp], { br: 0, w: 0, d: 0 }); swap(d.rp); toast(`${P[d.rp].n} 교체 완료`); snd.set(); $('ins').hidden = true; refresh(); save() } else if (d.st) { if (J.kind !== 'rep') S.inv[J.ext.strap] = have(J.ext.strap) + 1; S.inv[d.st]--; J.ext.strap = d.st; swap('strap'); snd.set(); toast('새 줄로 바꿨습니다. 핀셋으로 거세요'); $('ins').hidden = true; refresh(); save() } else if (d.by || d.ex) { const k = d.by || d.ex; buy(k, !!d.ex); $("ins").hidden = true; if (d.ex) unbox(() => inspect(k.replace(/^m:|:.*/g, ""))) } };
function swap(k) { const o = ob[k], a = make(k); for (const c of [...o.children]) if (c !== o.g) a.add(c); a.c = o.c; a.box = o.box; a.sz = o.sz; a.position.copy(o.position); a.quaternion.copy(o.quaternion); o.parent.add(a); o.parent.remove(o); ob[k] = a; phases() }

// ---------- 안내
const mk = (b, t, o = {}) => ({ b, t, ...o }), WM = { man: '밸런스가 저절로 흔들리기 시작합니다.', auto: '밸런스가 저절로 흔들리기 시작합니다.' };
const fixAt = (j, k, i) => { const d = sco(j, k), n = d.s ? -1 : 1; return d.k === 3 ? [0, 0, 5, 95] : [...d.p[i], n * d.z, d.k === 5 ? 60 : d.k === 7 ? 58 : 36] };
// k를 빼려면 지금 무엇부터 해야 하는지
function remStep(j, k) {
  const b = depJ(j, k).pop(); if (b) return remStep(j, b); const h = P[k].h; if (h && j.p[h].in) return remStep(j, h);
  const car = Object.keys(CARRY).find(c => CARRY[c].includes(k) && j.p[c]), inW = !h && (!car || j.p[car].in), d = sco(j, k), i = d && d.k !== 6 ? j.p[k].sc.findIndex(v => v > .04) : -1, n = P[k].n;
  if (j.wind > .05 && LET.includes(k)) return mk('태엽 풀기', '태엽에 힘이 남은 채로 분해하면 바퀴들이 한꺼번에 돌아 이가 상합니다. 분해 전에 반드시 힘을 뺍니다.', { btn: 'letd' });
  if (i >= 0) { if (inW && k !== 'strap' && !!d.s !== !!j.flip) return mk('시계 뒤집기', `${eul(n)} 고정한 나사가 반대쪽에 있습니다.`, { btn: 'flip' }); const t = fxT(d.k, 1);
    return mk(d.k === 4 ? `${n} 빼기` : d.k === 7 ? `${n} 집게 풀기` : `${n} ${d.k === 5 ? '스프링바 빼기' : d.k === 3 ? '열기' : '나사 풀기'}`, d.k === 4 ? '핸즈 리무버를 대고 꾹 누르면 수직으로 들립니다. 핀셋으로 당기면 휘어집니다.' : `${ro(KN[t])} 꾹 눌러 끝까지 푸세요.${d.lh ? ' 이 나사는 실제로도 왼나사라 반대로 돕니다.' : ''}`, { tool: t, at: fixAt(j, k, i), hk: { ty: 's', k, i }, fr: k }) }
  if (inW && P[k].s >= 0 && P[k].s !== j.flip) return mk('시계 뒤집기', `${eul(n)} 반대쪽에서 빼야 합니다.`, { btn: 'flip' });
  return mk(`${n} 빼기`, `${P[k].pl ? '플라스틱 핀셋' : '핀셋'}으로 집어 끌어내거나, 두 번 눌러 트레이로 옮기세요. 고정은 다 풀렸습니다.`, { tool: P[k].pl ? 'pt' : 'tw', pt: k, out: 1 });
}
// 수리에서 남은 문제를 하나씩 없앤다
function fixStep(j) {
  const p = j.p, ty = CAL[j.cal].ty, o = j.ord || {}, why = DIAG[o.type] || ''; if (j.kind !== 'rep') return null; const w = q => q && { ...q, why };
  if (o.want && j.ext.strap !== o.want) return p.strap.in ? w(remStep(j, 'strap')) : mk('새 줄로 바꾸기', '루페로 떼어 낸 줄을 누르면 새 줄로 바꿀 수 있습니다.', { tool: 'lo', pt: 'strap' });
  if (ty === 'm' && !j.meas && o.type !== 'strap') return mk('상태 재기', '시계방의 첫 단계는 측정입니다. 타임그래퍼에 올려 오차와 진폭을 보세요.', { btn: 'tgb' });
  if (ty !== 'm' && !(j.ms || {}).volt && !o.want) { if (p.back.in) return remStep(j, 'back'); if (ty === 'q' && p.qbat.in) return mk('배터리 전압 재기', '전자 시계는 전압부터 봅니다. 새 산화은 전지는 1.55V 안팎입니다.', { tool: 'mm', at: [...XY.qbat, 3, 50], hk: { ty: 'm', id: 'volt' } }); if (ty === 'd' && p.dbat.in) return mk('배터리 전압 재기', '새 CR2016은 3V가 조금 넘습니다.', { tool: 'mm', at: [0, -1, 1.7, 58], hk: { ty: 'm', id: 'volt' }, fr: 'dbat' }) }
  if (o.type === 'coil' && !(j.ms || {}).coil && p.qmod.in) return p.back.in ? remStep(j, 'back') : mk('코일 저항 재기', '전압이 정상이니 다음은 코일입니다. 정상은 1.3~1.8kΩ, 끊어지면 무한대로 나옵니다.', { tool: 'mm', at: [3.9, 11.9, 1.9, 44], hk: { ty: 'm', id: 'coil' } });
  if (j.mag) return S.up.demag ? mk('자성 빼기', '탈자기 버튼을 누르세요. 뒷뚜껑을 열 필요도 없습니다.', { btn: 'dem', why }) : mk('탈자기가 필요합니다', '부품상의 공구 칸에서 탈자기를 사 오세요.', { why });
  if (j.derr > .6) return p.hhand.in ? w(remStep(j, 'hhand')) : null;
  const l = OD(j), bad = l.filter(k => p[k].br || p[k].w), dt = l.filter(k => p[k].d), g = bad.filter(k => p[k].in).pop() || (bad.length ? null : dt.filter(k => p[k].in).pop()); if (g) return w(remStep(j, g));
  if (bad.length) return mk(`${P[bad[0]].n} 교체`, '루페로 부품을 눌러 상태를 보고 새 것으로 바꾸세요.', { tool: 'lo', pt: bad[0], why });
  if (dt.length || j.pd) return mk('부품 세척', j.cal === 'lcd' ? '알코올로 접점을 닦습니다. 부품 세척을 누르세요.' : '꺼낸 부품에서 굳은 기름을 씻어 냅니다. 부품 세척을 누르세요.', { btn: 'wash', why }); return null;
}
function nextStep(j) {
  const f0 = fixStep(j); if (f0) return f0; const p = j.p, tut = j.kind === 'tut', ty = CAL[j.cal].ty;
  for (const k of OD(j)) {
    if (k === 'wpinion') { const f = perf(j); if (f.why !== '조립 전' && j.wind < .6) return mk('태엽 감기', '버튼을 꾹 누르세요. 끝까지 감으면 밸런스가 저절로 흔들리기 시작합니다.', { btn: 'wind' }); if (f.run && (Math.abs(f.avg) > 6 || f.be > .5)) return p.back && p.back.in ? remStep(j, 'back') : mk('오차 맞추기', '타임그래퍼에서 레귤레이터로 오차를 0에, 스터드로 비트 에러를 0에 맞추세요. 세 자세를 모두 확인하세요.', { btn: 'tgb' }) }
    if (tut && TUTX.includes(k)) break; const q = p[k], n = P[k].n, d = sco(j, k), h = P[k].h;
    if (k === 'case' && j.dust) return mk('먼지 불기', '송풍기를 들고 문자판을 누르세요. 케이스를 씌우면 다시 열어야 합니다.', { tool: 'bl' });
    if (k === 'hhand' && !q.in && j.cal === 'auto' && Math.min(j.mt || 0, 24 - (j.mt || 0)) > .4) return mk('자정 맞추기', '날짜가 넘어가는 바로 그 순간에 바늘을 12시로 꽂아야 밤 12시에 날짜가 바뀝니다. 시간 돌리기를 누르고 있다가 날짜가 딸깍 넘어가면 바로 떼세요.', { btn: 'dtb' });
    if (!q.in) {
      if (q.br || q.w) return mk(`${n} 교체`, '루페로 눌러 새 부품으로 바꾸세요.', { tool: 'lo', pt: k }); if (q.d) return mk('부품 세척', '꺼낸 부품이 더럽습니다. 부품 세척을 누르세요.', { btn: 'wash' });
      const b = depJ(j, k)[0]; if (b) return remStep(j, b); if (h && p[h].in) return remStep(j, h);
      if (!h && P[k].s >= 0 && P[k].s !== j.flip) return mk('시계 뒤집기', P[k].s ? '문자판 쪽 작업을 할 차례입니다.' : '무브먼트 쪽 작업을 할 차례입니다.', { btn: 'flip' });
      return mk(`${n} ${h ? '넣기' : '올리기'}`, `${P[k].d} ${P[k].pl ? '플라스틱 핀셋' : '핀셋'}으로 집어 투명하게 비치는 자리에 맞추고, 톡 들어갈 때까지 잡고 계세요.`, { tool: P[k].pl ? 'pt' : 'tw', pt: k, to: k });
    }
    const m = (P[k].pv || []).find(q => j.al[q]); if (m) return mk('축 맞추기', `브리지가 떠 있습니다. 주황색 고리로 표시된 ${P[m].n} 축을 잡고 루비 구멍 가운데로 옮기세요. 이대로 나사를 조이면 축이 부러집니다.`, { tool: 'tw', at: [...XY[m], 3, 27], hk: { ty: 'a', k: m } });
    const l = q.sc.findIndex(v => v < .9); if (l >= 0) {
      if (!h && k !== 'strap' && !!d.s !== !!j.flip) return mk('시계 뒤집기', `${eul(n)} 고정하는 나사는 반대쪽에 있습니다.`, { btn: 'flip' }); const t = fxT(d.k);
      return mk(`${n} ${d.k === 3 ? '잠그기' : d.k === 4 ? '누르기' : d.k === 5 ? '걸기' : d.k === 6 ? '밀어 넣기' : d.k === 7 ? '집게 걸기' : '나사 조이기'}`, d.k === 6 ? '태엽은 손으로 감으면 비틀립니다. 태엽 와인더를 대고 꾹 눌러 통 안으로 한 번에 밀어 넣으세요.' : `${ro(KN[t])} 꾹 누르고, 초록 구간에서 놓으세요.${d.lh ? ' 이 나사는 왼나사입니다.' : ''}`, { tool: t, at: fixAt(j, k, l), hk: { ty: 's', k, i: l }, fr: k });
    }
    const u = ops(j).find(o => o.on === k && o.t >= 0 && j.oil[o.id].a < .3 && !(o.hide && p[o.hide].in)); if (u && !(k === 'rotor' && 0)) return !h && !!u.s !== !!j.flip ? mk('시계 뒤집기', '기름 자리가 반대쪽에 있습니다.', { btn: 'flip' }) : mk(`${ONM[u.id]}에 기름`, `${eul(OILN[u.t])} 골라 표시된 자리를 꾹 누르세요. 초록 구간이 적정량입니다.`, { tool: 'oi' + u.t, h: u, at: [...u.xy, u.z, u.r ? 40 : 26], hk: { ty: 'o', id: u.id }, fr: k });
    if (k === 'dclip' && j.hang) return mk('AC 리셋', '배터리를 갈면 글자가 전부 켜지거나 멈춥니다. 쇠 핀셋으로 AC라고 적힌 금색 접점과 배터리 판을 2초쯤 이어 초기화하세요.', { tool: 'tw', at: [8.6, 9, 1.7, 40], hk: { ty: 'm', id: 'ac' }, fr: 'dclip' });
    if (k === 'qbrid' && !(j.ms || {}).cur && !on('back') && !on('case')) return mk('소비 전류 재기', '뚜껑을 닫기 전에 확인합니다. 정상은 1.3µA 이하이고, 높으면 바퀴가 뻑뻑한 것입니다.', { tool: 'mm', at: [-10.4, -1.4, 3.2, 44], hk: { ty: 'm', id: 'cur' }, sd: 1 });
  }
  return mk('조립 완료', tut ? '시계가 살아났습니다. 완료를 누르세요.' : ty === 'm' ? '세 자세의 오차를 마지막으로 확인하고 넘기세요.' : '작동을 확인하고 넘기세요.', { btn: 'dlv' });
}
const DIAG = { reg: '진폭은 정상인데 오차만 큽니다. 부품은 멀쩡하니 레귤레이터만 맞추면 됩니다.', mag: '오차가 몇 분 단위로 튀면 자성입니다. 헤어스프링이 서로 붙어 짧아진 것처럼 빨리 돕니다.', main: '감아도 저항이 없으면 태엽이 끊어진 것입니다. 태엽통을 꺼내 열어야 합니다.', over: '진폭이 바닥이면 기름이 말라붙은 것입니다. 전부 분해해 씻고 새 기름을 넣습니다. 이걸 오버홀이라고 합니다.', staff: '밸런스가 기울어 흔들립니다. 충격으로 가는 축이 부러졌습니다.', wheel: '진폭이 갑자기 뚝뚝 떨어지면 어느 바퀴의 이가 상한 것입니다.', qbat: '전압이 0.4V대면 다 쓴 배터리입니다.', coil: '전압은 정상, 코일 저항이 무한대면 코일이 끊어진 것입니다. 회로째로 바꿉니다.', qdirt: '전류를 정상보다 많이 먹습니다. 바퀴에 낀 때가 원인이라 윤열을 분해해 씻어야 합니다.', dbat: '전압이 1V도 안 되면 다 쓴 배터리입니다.', dzeb: '전압이 정상인데 획이 빠지면 제브라 고무의 접점이 더러운 것입니다.', dbuz: '화면은 멀쩡한데 소리만 안 나면 부저 스프링입니다. 배터리를 갈다가 자주 눌리거나 잃어버립니다.', rot: '손으로 감으면 가니 태엽은 멀쩡합니다. 회전추에서 태엽으로 가는 역전 바퀴를 의심합니다.', date: '날짜 장치는 정상이고 바늘이 12시간 어긋나게 꽂힌 것입니다. 바늘을 빼고 다시 맞춥니다.' };
const TIP = {
  tw: ['부품 옮기기', ['부품을 누른 채 끌면 집힙니다. 화면이 들어갈 자리로 따라갑니다.', '투명하게 비치는 자리에 맞추면 끌림이 느껴지고, 닿는 소리가 납니다.', '놓지 말고 잠깐 기다리면 톡 내려앉습니다. 먼저 놓으면 위에 얹힙니다.', '뺄 때는 끌어내거나 두 번 누르세요. 안 빠지면 막고 있는 부품에 빨간 고리가 뜹니다.']],
  pt: ['플라스틱 핀셋', ['배터리는 쇠로 양쪽 극을 이으면 합선됩니다.', '로터는 자석이라 쇠 핀셋에 달라붙고, 코일과 날짜판은 긁히기 쉽습니다.', '쓰는 법은 쇠 핀셋과 같습니다.']],
  a: ['축 맞추기', ['브리지를 얹으면 아래 바퀴들의 축이 구멍에서 살짝 벗어나 있습니다.', '주황색 고리를 잡고 루비 구멍 가운데로 천천히 옮기세요.', '가운데에 잠깐 머물면 톡 들어가고 브리지가 내려앉습니다.', '뻑뻑한데 나사를 계속 조이면 축이 부러집니다.']],
  dr: ['나사', ['드라이버 폭이 나사 홈과 같아야 합니다. 커서 옆 글자가 맞는 크기를 알려 줍니다.', '나사를 꾹 누르고 있으면 돕니다. 다 조여진 나사는 저절로 풀기로 바뀝니다.', '초록 구간에서 놓으세요. 더 조이면 머리가 부러집니다.']],
  hp: ['핸즈 프레스', ['바늘은 나사가 아니라 꽉 끼워 고정합니다.', '프레스를 바늘 가운데에 대고 꾹 눌러 초록 구간에서 놓으세요.', '시침, 분침, 초침이 서로 닿지 않게 높이가 조금씩 다릅니다.']],
  hr: ['핸즈 리무버', ['두 발을 바늘 밑에 넣고 눌러 수직으로 뽑는 공구입니다.', '바늘 가운데를 꾹 누르면 들리고, 자동으로 트레이에 놓입니다.', '문자판이 긁히지 않게 실제로는 비닐을 깔고 씁니다.']],
  mw: ['태엽 와인더', ['태엽을 통보다 작게 감은 뒤 그대로 밀어 넣는 공구입니다.', '태엽을 통에 올리고, 와인더로 가운데를 꾹 누르세요.']],
  op: ['뚜껑 오프너', ['뒷뚜껑의 홈 여섯 개에 발을 걸어 돌립니다.', '뒷면이 위로 오게 놓고 가운데를 꾹 누르세요.']], sb: ['스프링바', ['러그 사이의 막대는 양 끝이 스프링으로 들어갑니다.', '끝의 고리를 꾹 누르면 막대가 눌려 줄이 빠지거나 걸립니다. 두 군데 모두 하세요.']],
  oi: ['기름', ['빠르게 도는 축에는 묽은 기름, 힘을 많이 받는 축에는 진한 기름, 앙크석에는 전용 기름을 씁니다.', '표시된 자리를 꾹 누르고 초록 구간에서 놓으세요. 넘치면 기름이 퍼져 오히려 느려집니다.', '앙크 축에는 기름을 넣지 않습니다.']],
  mm: ['테스터', ['빨간 침과 검은 침을 두 점에 대고 잽니다. 표시된 자리를 꾹 누르세요.', '전압: 산화은 1.55V, 리튬 3V가 기준입니다.', '코일 저항: 1.3~1.8kΩ. 무한대면 끊어진 것입니다.', '소비 전류: 1.3µA 이하. 높으면 바퀴가 뻑뻑합니다.']],
  lo: ['루페', ['부품을 누르면 상태와 설명이 나옵니다.', '고장 난 부품은 빼낸 다음 여기서 새 부품으로 바꿉니다.']], bl: ['송풍기', ['문자판을 누르면 먼지가 날아갑니다. 입김은 습기가 남아 쓰지 않습니다.']],
  tgb: ['타임그래퍼', ['시계 소리를 듣고 하루 오차를 계산하는 기계입니다.', '선이 위로 오르면 빠르고, 내려가면 느립니다. 수평이 목표입니다.', '두 줄로 벌어지면 비트 에러입니다. 스터드로 한 줄이 되게 하세요.', '진폭 270° 이상이면 건강합니다. 220° 아래면 기름이나 때를 의심합니다.']],
  dtb: ['날짜 자정 맞추기', ['날짜판은 하루에 한 번, 자정에 넘어가야 합니다.', '시간 돌리기를 누르고 있으면 안쪽 바퀴가 돌고, 23시부터 느려집니다.', '딸깍 넘어간 직후에 떼고, 시침과 분침을 12시로 꽂으세요.', '실제 시계도 밤 9시부터 새벽 3시 사이에는 날짜를 손으로 넘기면 안 됩니다. 이미 바퀴가 물려 있기 때문입니다.']],
  wind: ['태엽 감기', ['꾹 누르면 원혈차가 각혈차를 돌려 태엽을 감습니다.', '감아도 저항이 없으면 태엽이 끊어진 것입니다.']], letd: ['태엽 풀기', ['클릭을 젖히고 용두를 천천히 놓아 힘을 뺍니다.', '앙크나 브리지를 빼기 전에 반드시 합니다.']]
};
const tipK = q => !q ? '' : q.hk && q.hk.ty === 'a' ? 'a' : q.btn && TIP[q.btn] ? q.btn : q.tool ? q.tool.replace(/\d/, '') : '';
let step = null;
const step0 = () => { const q = J && J.guide ? nextStep(J) : null; return q && q.tool || '' };
const kit = k => { document.body.classList.remove('to'); if (/^dr/.test(k)) { tool = 'dr'; dsz = +k[2] } else if (/^oi/.test(k)) { tool = 'oi'; oilT = +k[2] } else tool = k; $('ins').hidden = true; $('ring').hidden = true; snd.pick(); refresh(); const b = $('tools').querySelector('[aria-pressed=true]'); if (b && $('tools').scrollWidth > $('tools').clientWidth) $('tools').scrollLeft = b.offsetLeft - 60; if (!/^(tw|pt|lo|bl)$/.test(tool)) auto() };
const cyc = n => { const l = kits().map(q => q[0]), g = { dr: /^dr/, oi: /^oi/, tw: /^(tw|pt)$/, pt: /^(tw|pt)$/, hp: /^(hp|hr|mw)$/, hr: /^(hp|hr|mw)$/, mw: /^(hp|hr|mw)$/, op: /^(op|sb)$/, sb: /^(op|sb)$/ }[tool], m = g ? l.filter(k => g.test(k)) : l; kit(m[(m.indexOf(cur0()) + n + m.length) % m.length]) };
const GRP = { 1: ['tw', 'pt'], 2: ['dr0', 'dr1', 'dr2'], 3: ['hp', 'hr', 'mw'], 4: ['op', 'sb'], 5: ['oi0', 'oi1', 'oi2'], 6: ['bl'], 7: ['lo'], 8: ['mm'] };
// 커서 자리에 뜨는 공구 고리
function ringMenu(x, y) { const e = $('ring'), L = kits(), n = L.length; e.hidden = false; const r = n > 11 ? 158 : 128; e.style.left = clamp(x, Math.min(230, innerWidth / 2), innerWidth - Math.min(230, innerWidth / 2)) + 'px'; e.style.top = clamp(y, r + 90, innerHeight - r - 40) + 'px'; e.innerHTML = L.map(([k, t, c], i) => { const a = i / n * TAU - PI / 2; return `<button data-k="${k}" style="left:${Math.cos(a) * r * 1.45}px;top:${Math.sin(a) * r}px">${c ? `<i style="background:${c}"></i>` : ''}${t}</button>` }).join('') }
// 작업에 맞춰 시점을 옮긴다
let akey = '';
function auto(force) {
  if (!J || view || act && act.ty === 'p') return; const q = J.guide ? nextStep(J) : null, k = q ? q.b + (q.pt || '') + (q.at ? q.at.join() : '') : ''; if (!force && k === akey) return; akey = k; if (!q) return; const l = [];
  if (q.at) { const f = q.fr && ob[q.fr] ? fr(q.fr) : W; f.updateMatrixWorld(true); l.push(f.localToWorld(new T.Vector3(q.at[0], q.at[1], q.at[2]))) } else if (q.pt && ob[q.pt]) { const a = ob[q.pt]; l.push(a.c.clone().applyMatrix4(a.matrixWorld)); if (!J.p[q.pt].in) { l[0].set(home[q.pt][0], home[q.pt][1], 0); l.push(tgt(q.pt)) } } else if (mb && q.btn) l.push(new T.Vector3());
  if (!l.length) { if (C.am) { C.am = 0; preset() } return } const hid = ['hint', 'ac', 'tl', 'tk', 'mbr'].map(i => $(i).getBoundingClientRect()), s = C.am && !mb ? seat() : C.gz || (mb ? seat() : { t: C.t.toArray(), d: C.d, el: C.el, az: C.az }), keep = [cam.position.clone(), cam.quaternion.clone()], see = g => { cam.position.set(g.t[0] + Math.cos(g.az) * Math.cos(g.el) * g.d, g.t[1] + Math.sin(g.az) * Math.cos(g.el) * g.d, g.t[2] + Math.sin(g.el) * g.d); cam.lookAt(g.t[0], g.t[1], g.t[2]); cam.updateMatrixWorld(); return l.every(p => { const [x, y] = scrn(p); return x > 14 && x < innerWidth - 14 && y > $('bar').offsetHeight + 12 && y < innerHeight - 14 && !hid.some(b => b.width && x > b.left - 12 && x < b.right + 12 && y > b.top - 12 && y < b.bottom + 12) }) };
  let n = s, ok = see(n); if (!ok) { n = { ...n, t: [l.reduce((a, p) => a + p.x, 0) / l.length, l.reduce((a, p) => a + p.y, 0) / l.length, 0] }; for (let i = 0; i < 24 && !(ok = see(n)); i++) n.d *= 1.06 } cam.position.copy(keep[0]); cam.quaternion.copy(keep[1]); cam.updateMatrixWorld(); if (n !== s || mb || C.am) C.gz = n; C.am = n !== s ? 1 : 0;
}

// ---------- 화면 갱신
function refresh() {
  wake();
  $('nm').textContent = S.brand + ' 시계방'; $('cash').textContent = won(S.cash); $('day').textContent = S.day + '일째'; $('rep').textContent = '평판 ' + S.rep;
  document.querySelectorAll('#bar nav button').forEach(b => { const on = b.dataset.v === view; b.setAttribute('aria-pressed', on); let i = b.querySelector('i'); const n = b.dataset.v === 'ord' ? S.orders.length : 0; if (n && !i) b.append(i = document.createElement('i')); if (i) n ? i.textContent = n : i.remove() });
  const w = !view; document.body.classList.toggle('wk', w); document.documentElement.style.setProperty('--bh', $('bar').offsetHeight + 'px'); $('mbr').hidden = !(w && mb && J); $('tk').hidden = $('tl').hidden = $('dk').hidden = !w; if (!w) $('lp').hidden = true; if (!w) { $('tg').hidden = true; $('ins').hidden = true; $('ga').hidden = true }
  const sk = step && step.b + (step.pt || '') + (step.tool || ''); if (mb && J && J.guide && !act && S.at !== 0) { const n = nextStep(J), k = n.b + (n.pt || '') + (n.tool || ''); if (n.tool && k !== W.sk && n.tool !== cur0()) { W.sk = k; tool = n.tool.replace(/\d/, ''); if (tool === 'dr') dsz = +n.tool[2]; if (tool === 'oi') oilT = +n.tool[2] } W.sk = k } void sk; const cur = cur0(), nd = step0();
  $('tools').innerHTML = kits().map(([k, n, c, g]) => `<button data-k="${k}" aria-pressed="${k === cur}" class="${k === nd ? 'nd' : ''}${g ? ' g' : ''}" title="${KN[k]}"><img alt="" src="${toolPic(k)}">${c ? `<i style="background:${c}"></i>` : ''}<span>${{ dr0: '소', dr1: '중', dr2: '대', oi0: '묽은', oi1: '진한', oi2: '앙크석', pt: '플라스틱' }[k] || n}</span></button>`).join('');
  document.querySelectorAll('#ac [data-pic]').forEach(b => { if (!b.firstChild.src) b.firstChild.src = toolPic(b.id) });
  const s = $('sub'); s.hidden = tool !== 'dr'; document.body.classList.toggle('sb', !s.hidden); s.innerHTML = [['auto', '자동'], [1, '조이기'], [-1, '풀기']].map(([v, n]) => `<button data-d="${v}" aria-pressed="${dir == v}">${n}</button>`).join('');
  document.querySelectorAll('#ac button').forEach(b => b.classList.remove('r'));
  if (!J) { $('tkt').textContent = '빈 작업대'; $('tkq').textContent = '의뢰를 받거나, 진열장에서 내 시계 제작을 시작하세요.'; $('spec').innerHTML = ''; $('hint').hidden = true; $('ac').hidden = $('dlv').hidden = true; step = null; return }
  $('ac').hidden = $('dlv').hidden = false; $('hint').hidden = false;
  const o = J.ord, p = perf(J); step = J.guide ? nextStep(J) : null;
  $('tkt').textContent = J.kind === 'tut' ? '첫 수업' : J.kind === 'own' ? '내 시계 제작' : o.t; $('tkq').textContent = J.kind === 'tut' ? '스승님이 절반쯤 조립해 둔 연습용 무브먼트입니다. 마저 끝내 살려 보세요.' : J.kind === 'own' ? '완성하면 진열장에 올려 팔 수 있습니다.' : `${o.who} · “${o.q}”`;
  $('spec').innerHTML = !o ? '' : `<ul class="sp">${o.type === 'build' ? specL(o.spec) : ''}${o.want ? `<li><span>새 줄</span>${SKU[o.want].n}</li>` : ''}<li><span>오차</span>하루 ±${o.acc}초 안</li><li><span>기한</span>${o.due - S.day >= 0 ? o.due - S.day + '일 남음' : '<b class="bad">늦음</b>'}</li><li><span>수고비</span>${won(o.pay)}</li></ul>`;
  const tk = tipK(step), L = OD(J).filter(k => J.kind !== 'tut' || !TUTX.includes(k)), dn = L.filter(k => J.p[k].in).length;
  $('hint').innerHTML = step ? `${step.why ? `<p class="why">${step.why}</p>` : ''}<b>${step.b}</b><span class="tx">${step.t}</span><div class="hb">${step.tool && step.tool !== cur ? `<button class="b" data-eq>${KN[step.tool]} 쥐기 <kbd>Space</kbd></button>` : ''}${step.btn === 'dlv' ? '' : '<button class="b" data-dm>시범 보기 <kbd>G</kbd></button>'}${TIP[tk] ? `<button class="b" data-tip="${tk}">어떻게 해요?</button>` : ''}</div>${mb ? goBtn(step) : ''}<div class="pg" title="조립된 부품"><i style="width:${dn / L.length * 100}%"></i></div>` : '안내를 껐습니다. 막히면 안내 켜기를 누르세요.';
  $('mt').innerHTML = `${(kits().find(q => q[0] === cur) || [])[2] ? `<i style="background:${kits().find(q => q[0] === cur)[2]}"></i>` : ''}${KN[cur]}`;
  { const b = $('hint').querySelector('[data-tip]'); if (b && !(S.seen || (S.seen = {}))[tk]) b.classList.add('n1') }
  $('gd').textContent = J.guide ? '안내 끄기' : '안내 켜기'; $('gd').hidden = J.kind === 'tut'; const ty = CAL[J.cal].ty; $('wash').disabled = !(OD(J).some(k => J.p[k].d && !J.p[k].in) || J.pd && plOff()); $('wash').hidden = J.kind === 'tut'; $('wind').hidden = $('tgb').hidden = ty !== 'm'; $('letd').hidden = ty !== 'm' || J.wind < .05 || J.kind === 'tut'; $('dtb').hidden = !(J.cal === 'auto' && on('hourw') && on('dplate') && !on('hhand')); if (ty !== 'm') $('tg').hidden = true; $('dem').hidden = !S.up.demag || ty === 'd';
  $('dlv').disabled = !complete(J); $('dlv').textContent = J.kind === 'tut' ? '완료' : J.kind === 'own' ? '완성' : '납품하기'; $('wind').querySelector('u').style.width = J.wind * 100 + '%'; if (step && step.btn) { const b = $(step.btn); b.classList.add('r'); b.hidden = false }
  auto();
  MAC.dem.visible = !!S.up.demag; holder.visible = J.cal !== 'lcd' && !on('case'); cush.visible = !holder.visible; void p;
}
const specL = e => `<li><span>무브먼트</span>${CAL[e.cal || 'man'].n}</li>` + (e.dial ? `<li><span>문자판</span>${SKU[e.dial].n.replace(' 문자판', '')}</li><li><span>핸즈</span>${SKU[e.hand].n.replace(' 핸즈', '')}</li>` : '') + `<li><span>케이스</span>${SKU[e.case].n.replace(' 케이스 38mm', '')}</li><li><span>시곗줄</span>${SKU[e.strap].n}</li>`;

// ---------- 버튼
const setTool = t => kit(t === 'dr' ? 'dr' + dsz : t === 'oi' ? 'oi' + oilT : t), plOff = () => !OD(J).some(k => J.p[k].in && !P[k].h && !P[k].s && !EXT.includes(k));
$('tools').onclick = $('ring').onclick = e => { const b = e.target.closest('[data-k]'); b && kit(b.dataset.k) };
$('sub').onclick = e => { const b = e.target.closest('button'); if (b) { dir = b.dataset.d === 'auto' ? 'auto' : +b.dataset.d; refresh() } };
$('slow').onclick = () => { slow = !slow; $('slow').textContent = slow ? '원래 속도로' : '느리게 보기' };
function flip() { if (!J) return; for (const k in ob) if (!J.p[k].in && ob[k].parent === sc && !(act && act.k === k)) toHome(k); J.flip = 1 - J.flip; snd.pick(); refresh() }
$('flip').onclick = flip; $('gd').onclick = () => { J.guide = 1 - J.guide; refresh() }; 
let wnd = 0; $('wind').onpointerdown = e => { ac(); wnd = 1; e.preventDefault() }; addEventListener('pointerup', () => { if (wnd) { wnd = 0; refresh(); save() } }); $('wind').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') wnd = 1 }; $('wind').onkeyup = () => { wnd = 0; refresh() };
let wn = 0; function winding(dt) {
  if (J.wind > .98) { wnd = 0; return }
  const p = J.p; if (!p.barrel.in || !p.arbor.in || !p.ratchet.in || !p.crownw.in || p.ratchet.sc[0] < .9 || p.crownw.sc[0] < .9) { wnd = 0; return toast('각혈차와 원혈차를 나사로 고정해야 감을 수 있습니다') }
  wn += dt; W.wa = (W.wa || 0) + dt * 2.2; if (wn > .075) { wn = 0; snd.wind() } if (!p.click.in || p.click.sc[0] < .9) { wnd = 0; return toast('클릭이 없어 감는 족족 풀립니다. 클릭을 먼저 다세요', 1) } if (p.mspring.br || !p.lid.in) { if ((W.wa % 6) < dt * 2.2) toast('감아도 저항이 없습니다. 태엽이 끊어진 것 같습니다'); return }
  if (J.wind < 1) { J.wind = Math.min(1, J.wind + dt * .3); $('wind').querySelector('u').style.width = J.wind * 100 + '%'; if (J.wind >= 1) { toast('태엽이 끝까지 감겼습니다'); wnd = 0; refresh() } } else wnd = 0;
}
$('wash').onclick = () => { const c = S.up.sonic ? 1000 : 5000; let n = 0; for (const k of OD(J)) if (J.p[k].d && (!J.p[k].in || P[k].h && !J.p[P[k].h].in)) { J.p[k].d = 0; swap(k); n++ } if (J.pd && plOff()) { J.pd = 0; plate(); n++ } if (n) { S.cash -= c; snd.blow(); toast(`부품 ${n}개를 세척했습니다 (−${won(c)})`) } else toast('더러운 부품을 먼저 꺼내세요'); refresh(); save() };
$('letd').onclick = () => { if (!J || act && act.ty) return; act = { ty: 'x' }; let n = 0; const t = setInterval(() => { snd.wind(); W.wa = (W.wa || 0) - .25; J.wind = Math.max(0, J.wind - .09); $('wind').querySelector('u').style.width = J.wind * 100 + '%'; if (J.wind <= 0 || ++n > 14) { clearInterval(t); act = null; J.wind = 0; toast('클릭을 젖혀 태엽 힘을 뺐습니다'); refresh(); save() } }, 55) };
let dtw = 0; $('dtb').onpointerdown = e => { ac(); dtw = 1; e.preventDefault() }; addEventListener('pointerup', () => { if (dtw) { dtw = 0; refresh(); save() } });
function turnT(dt) { const a = J.mt === undefined ? J.mt = rnd(6, 16) : J.mt, b = a + dt * (a > 23 || a < .5 ? .55 : 4.5); J.mt = b % 24; if (b >= 24) { J.dn = (J.dn || 0) + 1; snd.pop(); if (navigator.vibrate) navigator.vibrate(16); toast('딸깍, 날짜가 넘어갔습니다. 지금 떼세요'); if (dtw === 2) { dtw = 0; refresh(); save() } } }
// 전기 측정
function measure(id) {
  const f = perf(J), e = $('ins'); if (id === 'ac') { J.hang = 0; snd.ok(); toast('화면이 초기화됐습니다'); refresh(); save(); return } J.ms = { ...J.ms, [id]: 1 }; const q = CAL[J.cal].ty === 'q', v = { volt: ['배터리 전압', f.volt.toFixed(2) + 'V', f.volt > (q ? 1.45 : 2.8), q ? '정상 1.45~1.59V' : '정상 2.8V 이상'], coil: ['코일 저항', f.coil === Infinity ? '∞ (끊어짐)' : f.coil.toFixed(2) + 'kΩ', f.coil < 1.9, '정상 1.3~1.8kΩ'], cur: ['소비 전류', f.volt < 1.2 ? '측정 불가' : f.cur.toFixed(2) + 'µA', f.cur <= 1.3 && f.volt > 1.2, '정상 1.3µA 이하'] }[id];
  v[2] ? snd.ok() : snd.bad(); refresh(); e.hidden = false; e.innerHTML = `<b>${v[0]}</b><p style="font-size:26px;font-weight:600" class="${v[2] ? 'good' : 'bad'}">${v[1]}</p><p class="q">${v[3]}</p><div class="acts"><button class="b w" data-x>확인</button></div>`; save();
}
// 시범: 지금 단계를 대신 해 보인다
function demo(n = 0) {
  const q = step; if (!q || !J || act && act.ty || tw.length && n === 0) return; if (q.btn) { const b = q.btn; if (b === 'wind') wnd = 2; else if (b === 'dtb') dtw = 2; else if (b === 'tgb') { $('tg').hidden && $('tgb').click(); if (!on('back') && nextStep(J).b === '오차 맞추기') { const f = perf(J); reg(J.reg - f.avg / 3, -J.beat * 10); $('rg').value = J.reg; $('sd').value = J.stud; toast('레귤레이터와 스터드를 0에 맞췄습니다'); refresh() } } else if (b !== 'dlv') $(b).click(); return }
  if (!q.tool) return; if (cur0() !== q.tool) { const k = q.tool; tool = /^dr/.test(k) ? 'dr' : /^oi/.test(k) ? 'oi' : k; if (tool === 'dr') dsz = +k[2]; if (tool === 'oi') oilT = +k[2]; refresh(); auto() }
  if (q.out) { takeOut(q.pt); toHome(q.pt); snd.pick(); return }
  if (q.to) { const k = q.pt, a = ob[k], f = fr(k); f.updateMatrixWorld(true); sc.attach(a); const p = f.localToWorld(new T.Vector3(0, 0, f === W && J.flip ? -4 : 4)); snd.pick(); move(a, p, f.getWorldQuaternion(new T.Quaternion()), 1, 12, () => putIn(k)); return }
  if (q.tool === 'lo') { inspect(q.pt); return } if (q.tool === 'bl') { blow(); return }
  if (q.hk && q.hk.ty === 'a') { const o = J.al[q.hk.k]; if (!o) return; act = { ty: 'x' }; const t0 = [...o]; let t = 0; const id = setInterval(() => { t += .06; o[0] = t0[0] * (1 - t); o[1] = t0[1] * (1 - t); if (t >= 1) { clearInterval(id); act = null; delete J.al[q.hk.k]; snd.seat(3); refresh(); save() } if (J) tilt() }, 30); return }
  const h = handles().find(x => q.hk && x.ty === q.hk.ty && (x.ty === 's' ? x.k === q.hk.k && x.i === q.hk.i : (x.id || x.q && x.q.id) === q.hk.id)); if (!h) { if (n < 8) setTimeout(() => demo(n + 1), 180); return }
  const dv = dir; dir = 'auto'; act = { ...h, t: 0, demo: 1 }; [cx, cy] = scrn(wp(h)); if (h.ty === 's') { if (J.p[h.k].sc[h.i] > .04) ld[h.k + h.i] = J.p[h.k].sc[h.i] < .95 && !(fixStep(J) || {}).at ? 1 : ld[h.k + h.i]; startScrew(act); if (act && !/풀기|빼기|열기/.test(q.b)) act.dir = 1; else if (act) act.dir = -1 } dir = dv;
}
// 폰: 지금 할 일을 엄지로 누르는 큰 버튼
const goBtn = q => { const hd = q.hk && /[som]/.test(q.hk.ty), t = q.btn === 'dlv' ? $('dlv').textContent : q.btn === 'wind' || q.btn === 'dtb' ? `꾹 눌러 ${q.btn === 'wind' ? '태엽 감기' : '시간 돌리기'}` : hd ? `꾹 눌러 ${q.b}` : q.btn ? { tgb: '타임그래퍼 열기' }[q.btn] || q.b : q.tool === 'lo' || q.tool === 'bl' || q.out ? q.b : ''; return t ? `<button class="b r go" data-go="${hd || q.btn === 'wind' || q.btn === 'dtb' ? 1 : 0}">${t}</button>` : `<p class="go tip">${q.hk && q.hk.ty === 'a' ? '화면 아무 데나 끌어서 고리를 구멍 가운데로' : '노란 고리의 부품을 끌어서 옮기세요'}</p>` };
let hg = 0, hb = 0, lh = 0; const goUp = () => { if (hb) { hb = 0; lh = performance.now() } if (!hg) return; hg = 0; $('hint').classList.remove('dn'); if (act && /^[soma]$/.test(act.ty)) { act = null; $('ga').hidden = true } refresh(); save() };
function press(e, el) {
  const q = step; if (!q || act && act.ty) return; e.preventDefault(); ac(); hb = 1; el.setPointerCapture(e.pointerId); if (q.btn === 'wind') { wnd = 1; return } if (q.btn === 'dtb') { dtw = 1; return }
  if (cur0() !== q.tool) kit(q.tool); const h = handles().find(x => same(x, q.hk)); if (!h) return; touch = e.pointerType === 'touch' ? 1 : 0; hg = 1; $('hint').classList.add('dn'); act = { ...h, t: 0 }; [cx, cy] = scrn(wp(h)); if (h.ty === 'a') { act.lp = 1; cx = e.clientX; cy = e.clientY; pt.set(e.pointerId, [cx, cy]) } if (h.ty === 's') { const d = dir; dir = /풀기|빼기|열기/.test(q.b) ? -1 : 1; startScrew(act); dir = d }
}
$('hint').addEventListener('pointerdown', e => { const b = e.target.closest('[data-go]'); if (b && b.dataset.go === '1') press(e, $('hint')) });
addEventListener('pointerup', goUp); addEventListener('pointercancel', goUp); $('hint').addEventListener('contextmenu', e => e.preventDefault());
$('mt').onclick = () => document.body.classList.toggle('to'); $('mf').onclick = () => flip(); $('mg').onclick = () => demo();
$('mm').onclick = () => {
  const l = [...document.querySelectorAll('#ac button'), $('dlv')].filter(b => !b.hidden && b.id !== 'flip' && !(b.id === 'dtb')), t = b => b.id === 'wind' ? '태엽 끝까지 감기' : b.textContent.replace(/ \([A-Z]\)/, ''), e = modal(`<h2>${$('tkt').textContent}</h2><p class="q">${$('tkq').textContent}</p>${$('spec').innerHTML}<div class="acts"><button class="b" data-dm2>시범 보기</button>${l.map(b => `<button class="b" data-mb="${b.id}" ${b.disabled ? 'disabled' : ''}>${t(b)}</button>`).join('')}${[...document.querySelectorAll('#cam button')].map((b, i) => `<button class="b" data-mc2="${i}">${b.textContent}</button>`).join('')}<button class="b" data-at>공구 자동 ${S.at === 0 ? '꺼짐' : '켜짐'}</button>${document.fullscreenEnabled ? '<button class="b" data-fs>전체 화면</button>' : ''}</div><button class="b p" id="go">닫기</button>`); $('go').onclick = closeM;
  e.querySelector('.acts').onclick = v => { const b = v.target.closest('button'); if (!b) return; const d = b.dataset; closeM(); if ('dm2' in d) demo(); else if (d.mb === 'wind') { ac(); wnd = 2 } else if (d.mb) $(d.mb).click(); else if (d.mc2) document.querySelectorAll('#cam button')[+d.mc2].click(); else if ('at' in d) { S.at = S.at === 0 ? 1 : 0; refresh(); save() } else if ('fs' in d) (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }) };
};
function tip(k) { (S.seen || (S.seen = {}))[k] = 1; const [n, l] = TIP[k]; modal(`<h2>${n}</h2><ol class="how">${l.map(t => `<li>${t}</li>`).join('')}</ol><div class="acts"><button class="b" id="tdm">시범 보기</button><button class="b p" id="go">알겠습니다</button></div>`); $('go').onclick = closeM; $('tdm').onclick = () => { closeM(); demo() } }
$('hint').onclick = e => { const b = e.target.closest('button'); if (!b) { if (mb && performance.now() - lh > 350) $('hint').classList.toggle('op'); return } const d = b.dataset; if ('go' in d) { if (d.go === '0' && step && !hb && performance.now() - lh > 350) { if (step.btn) $(step.btn).click(); else demo() } } else if ('eq' in d) step && kit(step.tool); else if ('dm' in d) demo(); else if (d.tip) tip(d.tip) };
$('dem').onclick = () => { tn(100, .5, .08); if (J.mag) { J.mag = 0; toast('자성을 뺐습니다') } else toast('자성이 없습니다'); refresh(); save() };
$('sit').onclick = () => preset();
addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName) || view || !$('md').hidden) return; const k = e.key.toLowerCase(), t = GRP[k] && GRP[k].filter(q => kits().some(z => z[0] === q)); if (e.code === 'KeyR' && !e.repeat) preset(); else if (e.code === 'Space') { e.preventDefault(); step && step.tool && kit(step.tool) } else if (e.code === 'KeyG') demo(); else if (t) t.length && kit(t[(t.indexOf(cur0()) + 1) % t.length]); else if (e.code === 'KeyE') cyc(1); else if (e.code === 'KeyQ') cyc(-1); else if (e.code === 'KeyF') flip(); else if (e.code === 'KeyR') { dir = dir === 'auto' ? 1 : dir > 0 ? -1 : 'auto'; refresh() } else if (e.code === 'KeyT') J && CAL[J.cal].ty === 'm' && $('tgb').click(); else if (e.key === 'Escape') $('ring').hidden = true });

// ---------- 타임그래퍼
let tp = 0, tv = [0, 0, 0], tb = [], tt = 0;
$('tgb').onclick = () => { $('tg').hidden = !$('tg').hidden; if (!$('tg').hidden) { $('rg').value = J.reg; $('sd').value = J.stud; tb = []; setTimeout(() => { if (J && !$('tg').hidden && !J.meas) { J.meas = 1; refresh(); save() } }, 2200) } }; $('tgx').onclick = () => $('tg').hidden = true;
$('tps').onclick = e => { if (e.target.dataset.i) { tp = +e.target.dataset.i; tb = [] } };
const reg = (a, b) => { if (on('back')) return toast('뒷뚜껑을 열어야 조정할 수 있습니다'); if (!on('balance')) return; J.reg = clamp(a, -100, 100); J.stud = clamp(b, -60, 60); };
$('rg').oninput = e => { reg(+e.target.value, J.stud); e.target.value = J.reg }; $('sd').oninput = e => { reg(J.reg, +e.target.value); e.target.value = J.stud };
$('rg').onchange = $('sd').onchange = () => { refresh(); save() };
$('tg').addEventListener('click', e => { const d = e.target.dataset; if (d.r || d.s) { e.preventDefault(); reg(J.reg + (+d.r || 0) * .3, J.stud + (+d.s || 0)); $('rg').value = J.reg; $('sd').value = J.stud; refresh() } });
function tgUp(dt) { if (!$('tg').hidden) TGT.needsUpdate = true;
  if ($('tg').hidden || !J) return; const p = perf(J), c = $('tc'), g = c.getContext('2d'), w = c.width = c.clientWidth * 2, h = c.height = c.clientHeight * 2;
  document.querySelectorAll('#tps button').forEach((b, i) => b.setAttribute('aria-pressed', i === tp));
  g.strokeStyle = 'rgba(120,220,170,.14)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, h * i / 6); g.lineTo(w, h * i / 6); g.stroke() }
  if (!p.run) { $('t1').textContent = $('t2').textContent = $('t3').textContent = '---'; $('tgn').textContent = '신호 없음 · ' + p.why; tb = []; return }
  const k = 1 - Math.exp(-dt * 1.6); tv[0] += (p.r[tp] - tv[0]) * k; tv[1] += (p.amp - tp * 6 - tv[1]) * k; tv[2] += (p.be - tv[2]) * k; tt += dt * 4;
  while (tt > 1) { tt--; const l = tb[tb.length - 1], y = (l ? l.y : .5) - tv[0] * .00045 * 2.4; tb.push({ y, e: tv[2] * .035, s: tb.n = !(tb.n), j: rnd(-1, 1) * (p.amp < 220 ? .02 : .004) }); if (tb.length > 170) tb.shift() }
  g.fillStyle = '#8df5b8'; tb.forEach((q, i) => { let y = q.y + (q.s ? q.e : -q.e) + q.j; y = ((y % 1) + 1) % 1; g.fillRect(i / 170 * w, y * h - 3, 6, 6) });
  if (Math.random() < dt * 5) { const r = tv[0] + rnd(-.7, .7); $('t1').textContent = (r > 0 ? '+' : '') + r.toFixed(0) + '초/일'; $('t2').textContent = tv[1].toFixed(0) + '°'; $('t3').textContent = tv[2].toFixed(1) + 'ms'; $('tgn').textContent = `${on('back') ? '뒷뚜껑을 열면 조정할 수 있습니다. ' : ''}${tv[1] < 220 ? '진폭이 낮습니다. 기름, 세척, 부품 상태를 의심하세요.' : Math.abs(tv[0]) > 180 ? '오차가 비정상적으로 큽니다. 자성을 의심하세요.' : '선이 수평이고 한 줄이면 정확한 시계입니다.'}` }
}

// ---------- 채점과 납품
function grade(j) {
  if (CAL[j.cal].ty !== 'm') {
    const f = perf(j), q = j.cal === 'qz', a = !f.run ? 0 : f.seg ? 15 : 45, b = f.volt > (q ? 1.45 : 2.8) ? 20 : 0, c = q ? Math.round(15 * clamp(1 - (f.cur - 1.3) / 1.5, 0, 1)) : f.bz ? 15 : 0, d = q ? clamp(10 - j.dust * 4, 0, 10) : 10, e = clamp(10 - j.scr * 3, 0, 10);
    return { f, sc: a + b + c + d + e, rows: [['작동', !f.run ? f.why + ' · 0/45' : f.seg ? '획이 빠짐 · 15/45' : `정상 · ${a}/45`], ['배터리', `${f.volt.toFixed(2)}V · ${b}/20`], q ? ['소비 전류', `${f.cur.toFixed(2)}µA · ${c}/15`] : ['알람 소리', `${f.bz ? '남' : '안 남'} · ${c}/15`], q ? ['유리 안 먼지', `${j.dust}개 · ${d}/10`] : ['방수 고무', `${d}/10`], ['나사 상처', `${j.scr}개 · ${e}/10`]] };
  }
  const f = perf(j), a = f.run ? Math.round(45 * clamp(1 - (f.worst - 5) / 45, 0, 1)) : 0, b = f.run ? Math.round(20 * clamp((f.amp - 200) / 70, 0, 1)) : 0, c = Math.round(10 * clamp(1 - (f.be - .4) / 2.5, 0, 1)), d = clamp(15 - j.dust * 5, 0, 15), e = clamp(10 - j.scr * 3, 0, 10);
  const dz = j.cal === 'auto' ? clamp(Math.round(((j.derr || 0) - .4) * 8), 0, 20) : 0; return { f, sc: Math.max(0, a + b + c + d + e - dz), rows: [...(j.cal === 'auto' ? [['날짜 넘어가는 시각', `자정에서 ${(j.derr || 0) < .1 ? '0' : (j.derr || 0).toFixed(1)}시간 · −${dz}`]] : []), ['세 자세 중 최대 오차', f.run ? `±${f.worst.toFixed(0)}초 · ${a}/45` : '멈춤 · 0/45'], ['진폭', f.run ? `${f.amp.toFixed(0)}° · ${b}/20` : '0/20'], ['비트 에러', `${f.be.toFixed(1)}ms · ${c}/10`], ['유리 안 먼지', `${j.dust}개 · ${d}/15`], ['나사 상처', `${j.scr}개 · ${e}/10`]] };
}
const tbl = r => `<table>${r.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
$('dlv').onclick = () => {
  const j = J, g = grade(j); S.jobs = S.jobs.filter(x => x !== j); $('tg').hidden = true;
  if (j.kind === 'tut') { S.tut = 1; S.cash += 150000; S.orders = [mkOrder('reg'), mkOrder('strap'), mkOrder('qbat')]; loadJob(null); snd.cash(); modal(`<h2>시계가 살아났습니다</h2><p>“손이 야무지네. 이제 이 가게는 네가 맡아라.”</p>${tbl(g.rows.slice(0, 3))}<p>스승님이 밑천 150,000원을 보태 주셨고, 첫 손님 셋이 기다리고 있습니다.</p><button class="b p" id="go">의뢰 보러 가기</button>`); $('go').onclick = () => { closeM(); morning() }; save(); return }
  if (j.kind === 'own') { S.shelf.push({ id: j.id, ext: j.ext, sc: g.sc, price: 0 }); loadJob(null); snd.ok(); modal(`<h2>내 시계 완성 · ${g.sc}점</h2>${pic(j.ext)}${tbl(g.rows)}<button class="b p" id="go">진열장에서 가격 정하기</button>`); $('go').onclick = () => { closeM(); go('show') }; save(); return }
  const o = j.ord, late = Math.max(0, S.day - o.due), miss = o.type === 'build' && Object.keys(o.spec).some(k => (o.spec[k] || '') !== (j.ext[k] || '')) || o.want && j.ext.strap !== o.want, okA = g.f.run && g.f.worst <= o.acc;
  let pay = o.pay * (g.f.run ? .55 + .45 * g.sc / 100 : .1); if (!okA) pay *= .75; if (miss) pay *= .6; if (late) pay *= .8; pay = Math.round(pay / 100) * 100;
  const tip = okA && !miss && !late && g.sc >= 92 ? Math.round(o.pay * .1 / 100) * 100 : 0, rp = !g.f.run ? -8 : miss || g.sc < 55 ? -4 : (g.sc >= 90 ? 4 : g.sc >= 75 ? 2 : 0) - late;
  S.cash += pay + tip; S.rep = clamp(S.rep + rp, 0, 100); S.done++; loadJob(null); if (!S.vs) snd.cash();
  const say = !g.f.run ? '안 가잖아요. 이걸 고쳤다고 주신 거예요?' : miss ? '제가 부탁한 것과 다른데요.' : late ? '기다리다 지쳤어요.' : j.dust ? '유리 안에 먼지가 보여요. 아쉽네요.' : !okA ? '아직 시간이 좀 틀리네요.' : g.sc >= 90 ? '새 시계 같아요. 친구들한테도 알려 줄게요.' : '잘 가네요. 고맙습니다.';
  const done = () => { modal(`<h2>${o.who} · ${g.sc}점</h2>${pic(j.ext, j.brand)}<p>“${say}”</p>${tbl([...g.rows, ['약속한 오차', okA ? '지킴' : `±${o.acc}초를 넘김`], ['받은 돈', won(pay) + (tip ? ` + 팁 ${won(tip)}` : '')], ['평판', (rp >= 0 ? '+' : '') + rp]])}<button class="b p" id="go">확인</button>`); $("go").onclick = () => { closeM(); go("ord") } }; save();
  S.vs ? SHOP.visit({ pick: { o, ext: j.ext, brand: j.brand, say, mood: rp > 0 ? 1 : rp < 0 ? -1 : 0, fin: done } }) : done();
};

// ---------- 가게 화면
// 설정 화면: 제목마다 카드 한 장으로 묶는다
function cards() { const r = $('pg').firstElementChild, w = document.createElement('div'); w.className = 'cds'; let c = null; for (const e of [...r.children]) { if (e.tagName === 'H3') { c = document.createElement('section'); w.append(c) } if (c) c.append(e) } r.append(w) }
function go(v) { view = v; $('pg').hidden = !v; if (v) { PG[v](); $('pg').scrollTop = 0; if (v === 'etc') cards() } refresh() }
document.querySelector('#bar nav').onclick = e => { const b = e.target.closest('button'); b && go(b.dataset.v) };
const pg = h => { $('pg').firstChild.innerHTML = h };
let cat = 'set', mc = 'man';
const have = k => S.inv[k] || 0, onway = k => S.mail.filter(m => m === k).length;
const PG = {
  ord() {
    pg(`<h2>의뢰</h2><p class="q">오늘 가게를 찾은 손님들입니다. 한 번에 네 건까지 맡을 수 있습니다.</p>
    ${S.jobs.length ? `<h3>맡은 시계</h3><div class="tks">${S.jobs.map(j => `<div class="tkc">${pic(j.ext, j.brand)}<div><b class="t">${j.kind === 'own' ? '내 시계' : j.kind === 'tut' ? '첫 수업' : j.ord.t}</b><p>${j.ord ? j.ord.who + ' · ' + (j.ord.due - S.day < 0 ? '<b class="bad">기한 지남</b>' : j.ord.due - S.day + '일 남음') : nmE(j.ext)}</p></div><footer><span>${j.id === S.cur ? '작업대 위' : '보관 중'}</span><button class="b p" data-w="${j.id}">${j.id === S.cur ? '이어서 하기' : '작업대에 올리기'}</button></footer></div>`).join('')}</div>` : ''}
    <h3>새 의뢰</h3>${unmet().length ? `<p><button class="b r" data-meet>문밖의 손님 ${unmet().length}명 맞이하기</button></p>` : S.orders.length ? "" : `<p class="q">기다리는 손님이 없습니다. 하루를 마감하면 새 손님이 옵니다.</p>`}<div class="tks">${S.orders.filter(o => !unmet().includes(o)).map(o => `<div class="tkc">${pic(o.spec || o.job.ext, o.job ? o.job.brand : S.brand)}<div><b class="t">${o.t}</b><p>“${o.q}”</p><p class="q">${o.who}</p><ul class="sp">${o.type === 'build' ? specL(o.spec) : ''}<li><span>오차</span>하루 ±${o.acc}초 안</li><li><span>기한</span>${o.due - S.day}일</li></ul></div><footer><span class="pay">${won(o.pay)}</span><button class="b p" data-a="${o.id}" ${S.jobs.length >= 4 ? 'disabled' : ''}>맡기</button></footer></div>`).join('')}</div>
    <h3>하루 마감</h3><p class="q">주문한 부품이 도착하고, 진열한 시계를 보러 손님이 옵니다. 가게세 12,000원이 나갑니다.</p><p style="margin-top:10px"><button class="b r" data-end>${S.day}일째 마감하기</button></p>`);
  },
  shop() {
    const t = { set: '무브먼트 세트', mv: '기계식 부품', qz: '쿼츠 부품', lcd: '디지털 부품', dial: '문자판', hand: '핸즈', case: '케이스', strap: '시곗줄', tool: '공구' };
    pg(`<h2>부품상</h2><p class="q">오늘 주문하면 내일 택배로 옵니다. 급하면 30%를 더 내고 바로 받을 수 있습니다.</p>${S.box.length ? `<p style="margin-top:12px"><button class="b r" data-ub>택배 상자 뜯기 · 부품 ${S.box.length}개</button></p>` : ""}<div class="tabs">${Object.entries(t).map(([k, n]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${n}</button>`).join('')}</div><div class="gr">${cat === 'tool' ? Object.entries(TOOLS).map(([k, [n, p, d]]) => `<div class="it"><span class="sw"><img alt="" src="${toolPic({ demag: 'dem', torque: 'dr1', oiler: 'oi1', sonic: 'wash' }[k])}"></span><div><b>${n}</b><small>${d}</small></div><div class="bt">${S.up[k] ? '<span class="good">보유</span>' : `<button class="b p" data-tool="${k}" ${S.cash < p ? 'disabled' : ''}>${won(p)}</button>`}</div></div>`).join('') : Object.entries(SKU).filter(([, v]) => v.g === cat).map(([k, v]) => `<div class="it"><span class="sw"><img alt="" data-sku="${k}"></span><div><b>${v.n}</b><small>${won(v.p)} · 보유 ${have(k)}${onway(k) ? ` · 내일 ${onway(k)}` : ''}</small></div><div class="bt"><button class="b" data-buy="${k}" ${S.cash < v.p ? 'disabled' : ''}>내일</button><button class="b p" data-now="${k}" ${S.cash < v.p * 1.3 ? 'disabled' : ''}>바로</button></div></div>`).join('')}</div>`);
  },
  show() {
    pg(`<h2>진열장</h2><p class="q">직접 고른 조합으로 시계를 만들어 팔 수 있습니다. 요즘 찾는 색은 <b>${CN[S.trend]}</b> 문자판입니다.</p><p style="margin-top:14px"><button class="b r" data-own>새 시계 만들기</button></p><h3>진열 중</h3>${S.shelf.length ? '' : '<p class="q">아직 진열한 시계가 없습니다.</p>'}<div class="tks">${S.shelf.map(w => { const v = value(w); return `<div class="tkc">${pic(w.ext)}<div><b class="t">${nmE(w.ext)}</b><ul class="sp">${specL(w.ext)}<li><span>완성도</span>${w.sc}점</li><li><span>재료값</span>${won(matCost(w.ext))}</li><li><span>어울리는 가격</span>${won(v)}</li></ul></div><footer><input type="number" id="pr${w.id}" value="${w.price || v}" step="1000" min="0" aria-label="판매 가격" style="width:140px"><button class="b p" data-pr="${w.id}">${w.price ? '가격 바꾸기' : '진열하기'}</button></footer></div>` }).join('')}</div>${S.log.length ? `<h3>판매 기록</h3>${tbl(S.log.slice(-8).reverse()).replace('<table', '<table style="width:100%;max-width:520px"')}` : ''}`);
  },
  man() {
    pg(`<h2>설명서</h2><p class="q">무브먼트마다 힘이 어떻게 흐르고 어떤 순서로 조립하는지 정리했습니다. 특정 제품의 도면이 아니라, 공개된 정비 자료의 구조와 순서를 따른 이 가게의 무브먼트입니다.</p><div class="tabs">${Object.entries(CAL).map(([k, c]) => `<button data-mc="${k}" aria-pressed="${k === mc}">${c.n}</button>`).join('')}</div>
    <h3>${CAL[mc].n}</h3><p>${CAL[mc].real}</p><p class="flow">${CAL[mc].flow}</p><h3>조립 순서 · 부품 ${CAL[mc].ord.length}개</h3><p class="q">분해는 이 순서를 거꾸로 하면 됩니다.</p><ol class="ol">${CAL[mc].ord.map(k => { const d = (CAL[mc].scr || {})[k] || SCR[k]; return `<li><b>${P[k].n}</b><span>${P[k].d}</span><small>${[P[k].pl ? '플라스틱 핀셋' : '핀셋', d && d.k !== undefined ? `${KN[fxT(d.k)]}${d.p.length > 1 ? ' ' + d.p.length + '곳' : ''}` : '', ...OP.filter(o => o.on === k && o.t >= 0).map(o => OILN[o.t])].filter(Boolean).join(' · ')}</small></li>` }).join('')}</ol>
    <h3>어려운 작업</h3><div class="tabs">${Object.entries(TIP).map(([k, [n]]) => `<button data-tp="${k}">${n}</button>`).join('')}</div><h3>단축키</h3><p>WASD 이동, Shift+WASD 회전, Z/X 확대와 축소, R 제자리, 1~8 공구, Q/E 같은 종류 안에서 바꾸기, F 뒤집기, T 타임그래퍼, Space 필요한 공구 쥐기, G 시범</p>`);
  },
  etc() {
    pg(`<h2>가게</h2><p class="q">문자판에는 여기서 정한 상호가 인쇄됩니다.</p><h3>상호</h3><div style="display:flex;gap:8px;max-width:420px"><input type="text" id="bn" maxlength="10" value="${esc(tr(S.brand))}" aria-label="상호"><button class="b p" data-bn style="flex:none">바꾸기</button></div><h3>언어</h3><div class="tabs" data-raw>${Object.entries(LANGS).map(([k, n]) => `<button data-lng="${k}" aria-pressed="${k === LNG}">${n}</button>`).join('')}</div><h3>화면</h3><p class="q">자동은 기기를 보고 고릅니다.</p><div class="tabs">${[['', '자동'], ['p', 'PC'], ['m', '폰']].map(([k, n]) => `<button data-ui="${k}" aria-pressed="${k === (S.ui || '')}">${n}</button>`).join('')}</div><h3>그래픽</h3><p class="q">접촉 그림자와 초점 흐림을 켭니다. 버벅이면 끄세요.</p><p style="margin-top:8px"><button class="b" data-gq>${HQ() ? '고품질 끄기' : '고품질 켜기'}</button></p><h3>손님과 택배 장면</h3><p class="q">손님이 직접 걸어 들어오고 택배 상자를 손으로 뜯습니다. 끄면 목록으로만 처리합니다.</p><p style="margin-top:8px"><button class="b" data-vs>${S.vs ? "장면 끄기" : "장면 켜기"}</button></p><h3>소리</h3><input type="range" data-vol min="0" max="100" step="5" value="${Math.round(VOL.v * 100)}" aria-label="소리" style="width:240px;max-width:100%;height:44px;accent-color:#1d5c46"><h3>저장</h3><p class="q">진행은 이 브라우저에만 자동 저장됩니다. 다른 기기로 옮기려면 코드를 복사하세요.</p><div style="display:flex;gap:8px;max-width:620px;margin-top:8px;flex-wrap:wrap"><input type="text" id="sv" placeholder="저장 코드" aria-label="저장 코드" style="flex:1 1 220px"><button class="b" data-cp>복사하기</button><button class="b" data-ld>불러오기</button></div><h3>처음부터</h3><button class="b r" data-rs>모두 지우고 다시 시작</button>`);
  }
};
const nmE = e => e.dial ? SKU[e.dial].n.replace(' 문자판', '') + ({ auto: ' 오토매틱', qz: ' 쿼츠' }[e.cal] || ' 수동') : SKU[e.case].n.replace(' 케이스', ' 디지털'), value = w => Math.round((matCost(w.ext) * 1.1 + { man: 170000, auto: 270000, qz: 85000, lcd: 30000 }[w.ext.cal || 'man']) * (.55 + .6 * w.sc / 100) * (1 + S.rep / 160) * ((w.ext.dial || '').endsWith(S.trend) ? 1.22 : 1) / 1000) * 1000;
function buy(k, now) { const c = SKU[k].p * (now ? 1.3 : 1); if (S.cash < c) return toast('돈이 모자랍니다', 1); S.cash -= c; if (now) S.vs ? S.box.push(k) : S.inv[k] = have(k) + 1; else S.mail.push(k); toast(`${SKU[k].n} · ${now ? S.vs ? "택배 상자에 담겼습니다" : "받았습니다" : "내일 도착합니다"}`); snd.set(); save(); refresh() }

// 제작 시작: 보유 부품에서 고르기
function builder(o, sel) {
  const w = o ? o.spec : sel || { cal: 'man', dial: 'dial:bar:navy', hand: 'hand:dauphine:steel', case: 'case:steel', strap: 'strap:brown' }, L0 = w.cal === 'lcd', G = L0 ? { case: '케이스', strap: '밴드' } : { dial: '문자판', hand: '핸즈', case: '케이스', strap: '시곗줄' }, set = setOf(w), all = [set, ...Object.keys(G).map(g => w[g])], okS = (g, k) => g === 'case' ? k.startsWith('res:') === L0 : g === 'strap' ? /^strap:r/.test(k) === L0 : true, lack = all.filter(k => !have(k)), c = lack.reduce((a, k) => a + SKU[k].p, 0);
  const m = modal(`<h2>${o ? o.t : '내 시계 구성'}</h2>${pic(w)}${o ? `<p>“${o.q}”</p>` : ''}<div class="f"><span>무브먼트</span>${o ? '' : `<select id="bcal">${Object.entries(CAL).map(([k, c]) => `<option value="${k}" ${k === (w.cal || 'man') ? 'selected' : ''}>${c.n} · ${have(c.sku) ? '보유' : won(SKU[c.sku].p)}</option>`).join('')}</select><span></span>`}<span>${o ? CAL[w.cal || 'man'].n : CAL[w.cal || 'man'].n + ' 세트'} ${have(set) ? '<b class="good">보유</b>' : '<b class="bad">없음</b>'}</span>${Object.entries(G).map(([g, n]) => `<label for="b${g}">${n}</label>${o ? `<span>${SKU[w[g]].n} ${have(w[g]) ? '<b class="good">보유</b>' : '<b class="bad">없음</b>'}</span>` : `<select id="b${g}">${Object.entries(SKU).filter(([k, v]) => v.g === g && okS(g, k)).map(([k, v]) => `<option value="${k}" ${k === w[g] ? 'selected' : ''}>${v.n} · ${have(k) ? '보유' : won(v.p)}</option>`).join('')}</select>`}`).join('')}</div>${lack.length ? `<p>없는 부품 ${lack.length}개 · ${won(c)}</p><div class="acts"><button class="b" id="b1" ${S.cash < c ? 'disabled' : ''}>내일 받기</button><button class="b" id="b2" ${S.cash < c * 1.3 ? 'disabled' : ''}>바로 받기 ${won(c * 1.3)}</button></div>${S.cash < c ? '<p class="bad">돈이 모자랍니다. 수리 의뢰로 먼저 벌어 오세요.</p>' : ''}` : ''}<div class="acts"><button class="b" id="bx">닫기</button><button class="b p" id="bs" ${lack.length || (!o && S.jobs.length >= 4) ? 'disabled' : ''}>조립 시작</button></div>`);
  m.onchange = e => { if (e.target.id === 'bcal') { const c = e.target.value; return builder(null, c === 'lcd' ? { cal: c, case: 'res:black', strap: 'strap:rblack' } : w.dial ? { ...w, cal: c } : { cal: c, dial: 'dial:bar:navy', hand: 'hand:dauphine:steel', case: 'case:steel', strap: 'strap:brown' }) } builder(null, { cal: w.cal, ...Object.fromEntries(Object.keys(G).map(g => [g, $('b' + g).value])) }) }; $('bx').onclick = closeM;
  if ($('b1')) { const f = now => { lack.forEach(k => buy(k, now)); now ? unbox(() => builder(o, w)) : (closeM(), go(view)) }; $('b1').onclick = () => f(0); $('b2').onclick = () => f(1) }
  $('bs').onclick = () => { all.forEach(k => S.inv[k]--); const j = blankJob(o ? 'build' : 'own', { ...w }); if (o) { j.ord = o; S.jobs = S.jobs.map(x => x.ord === o ? j : x); j.id = o.jid } else S.jobs.push(j); closeM(); start(j) };
}
// 의뢰를 맡는다. 제작 의뢰는 부품을 갖출 때까지 기다린다
function take(o) { S.orders = S.orders.filter(x => x !== o); let j = o.job; if (o.type === "build") { j = { id: S.id++, kind: "build", wait: 1, ord: o, ext: o.spec }; o.jid = j.id } else { delete o.job; j.ord = o } S.jobs.push(j); return j }
// 도착한 상자를 뜯고 보던 화면으로 돌아온다
function unbox(f) { const v = view; if (!S.vs || !S.box.length) return f && f(); SHOP.visit({ box: 1, end: () => { go(v); f && f() } }) }
function start(j) { loadJob(j); go(''); preset('all'); tool = 'tw'; W.sk = ''; dir = 'auto'; akey = ''; refresh(); save() }
$('pg').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, y = $('pg').scrollTop, re = () => { PG[view](); $('pg').scrollTop = y; refresh(); save() };
  if (d.w) { const j = JB(+d.w); if (j.wait) builder(j.ord); else start(j) }
  else if (d.a) { const o = S.orders.find(x => x.id === +d.a); const j = take(o); if (j.wait) { re(); builder(o) } else start(j) }
  else if (d.mc) { mc = d.mc; re() } else if (d.tp) { const [n, l] = TIP[d.tp]; modal(`<h2>${n}</h2><ol class="how">${l.map(t => `<li>${t}</li>`).join('')}</ol><button class="b p" id="go">닫기</button>`); $('go').onclick = closeM } else if ('end' in d) endDay(); else if (d.cat) { cat = d.cat; re() } else if (d.buy) { buy(d.buy); re() } else if (d.now) { buy(d.now, 1); re() }
  else if (d.tool) { S.cash -= TOOLS[d.tool][1]; S.up[d.tool] = 1; snd.cash(); re() } else if ("ub" in d) unbox(); else if ("meet" in d) SHOP.visit({ guests: 1 }); else if ("vs" in d) { S.vs = S.vs ? 0 : 1; if (!S.vs) SHOP.flush(); re() } else if ("own" in d) builder(null);
  else if (d.pr) { const w = S.shelf.find(x => x.id === +d.pr); w.price = Math.max(0, Math.round(+$('pr' + w.id).value) || 0); toast('진열했습니다. 마감하면 손님이 봅니다'); re() }
  else if ('bn' in d) { S.brand = $('bn').value.trim() || '골목'; if (J) loadJob(J); toast('상호를 바꿨습니다'); re() } else if ('ui' in d) { S.ui = d.ui; fit(); re() } else if ('gq' in d) { S.gq = HQ() ? 0 : 2; fit(); re() }
  else if ('cp' in d) { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $('sv').value = c; $('sv').select(); navigator.clipboard ? navigator.clipboard.writeText(c).then(() => toast('복사했습니다'), () => toast('코드를 직접 복사하세요')) : 0 }
  else if ('ld' in d) { try { const n = JSON.parse(decodeURIComponent(escape(atob($('sv').value.trim())))); if (!n.jobs || !n.inv) throw 0; S = Object.assign(fresh(), n); S.snd = 1; S.jobs.forEach(migrate); S.orders.forEach(o => o.job && migrate(o.job)); boot() } catch (x) { toast('코드가 올바르지 않습니다', 1) } }
  else if ('rs' in d) { if (b.ok) { S = fresh(); boot() } else { b.ok = 1; b.textContent = '한 번 더 누르면 지워집니다' } }
};
const unmet = () => S.vs ? S.orders.filter(o => !o.met) : [];
function morning() { S.vs && (S.box.length || unmet().length) ? SHOP.visit({ box: 1, guests: 1 }) : go("ord") }
function endDay() {
  const r = [['가게세', '−12,000원']]; S.cash -= 12000; S.day++; if (S.mail.length) r.push(['도착한 부품', S.mail.length + '개']); S.box.push(...S.mail); S.mail = []; if (!S.vs) SHOP.flush();
  for (const w of [...S.shelf]) if (w.price) { const q = w.price / value(w), c = clamp(1.32 - q, .02, .85); if (Math.random() < c) { S.cash += w.price; S.shelf = S.shelf.filter(x => x !== w); S.log.push([`${S.day - 1}일째 · ${nmE(w.ext)}`, won(w.price)]); r.push(['내 시계 판매', '+' + won(w.price)]); S.rep = clamp(S.rep + (w.sc >= 85 ? 2 : 0), 0, 100) } else r.push(['진열한 시계', q > 1.15 ? '비싸다며 돌아감' : '아직 안 팔림']) }
  S.orders = S.orders.filter(o => o.exp >= S.day); const n = 1 + (Math.random() < .4 + S.rep / 120 ? 1 : 0) + (S.rep > 45 ? 1 : 0); newOrders(n); if (S.day === 2 && !S.orders.some(o => o.type === 'build')) S.orders.push(mkOrder('build')); if (S.day % 6 === 0) { S.trend = pick(Object.keys(CN).filter(c => c !== S.trend)); r.push(['새 유행', CN[S.trend] + ' 문자판']) }
  if (!S.orders.length && !S.jobs.length) newOrders(1); r.push(['남은 돈', won(S.cash)]); snd.door(); save(); modal(`<h2>${S.day}일째 아침</h2>${tbl(r)}<button class="b p" id="go">가게 열기</button>`); $('go').onclick = () => { closeM(); morning() };
}

// ---------- 매 프레임
let bt = 0, amp = 0, lastN = -1, last = 0, fa = [];
const AXZ = new T.Vector3(0, 0, 1);
// LCD 화면 그리기
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function drawLCD(g, o) {
  const c = g.cv, x = c.getContext('2d'), t = o.t || new Date(), W0 = c.width, H = c.height; x.fillStyle = '#aebb9d'; x.fillRect(0, 0, W0, H); const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.16)'); gr.addColorStop(.2, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W0, H);
  const dg = (n, X, Y, w, h, th) => { const S = { a: [X + th * .6, Y, w - th * 1.2, th], b: [X + w - th, Y + th * .6, th, h / 2 - th * .9], c: [X + w - th, Y + h / 2 + th * .3, th, h / 2 - th * .9], d: [X + th * .6, Y + h - th, w - th * 1.2, th], e: [X, Y + h / 2 + th * .3, th, h / 2 - th * .9], f: [X, Y + th * .6, th, h / 2 - th * .9], g: [X + th * .6, Y + h / 2 - th / 2, w - th * 1.2, th] }; for (const k in S) { const lit = o.hang || !o.off && SEG[n].includes(k) && !(o.seg && (k === 'g' || k === 'e')); x.fillStyle = lit ? '#161b14' : 'rgba(30,38,26,.055)'; x.save(); x.transform(1, 0, -.07, 1, (Y + h) * .07, 0); x.fillRect(...S[k]); x.restore() } };
  const p2 = n => [n / 10 | 0, n % 10], [a, b] = p2(t.getHours()), [m, n] = p2(t.getMinutes()), [s, u] = p2(t.getSeconds()), [d, e] = p2(t.getDate());
  dg(a, 40, 190, 150, 280, 34); dg(b, 222, 190, 150, 280, 34); dg(m, 440, 190, 150, 280, 34); dg(n, 622, 190, 150, 280, 34); dg(s, 806, 300, 78, 170, 19); dg(u, 900, 300, 78, 170, 19); dg(d, 790, 44, 62, 116, 15); dg(e, 868, 44, 62, 116, 15);
  if (!o.off) { x.fillStyle = '#161b14'; x.fillRect(394, 262, 26, 30); x.fillRect(390, 372, 26, 30); x.font = '700 104px "Trebuchet MS",sans-serif'; x.textBaseline = 'middle'; x.fillText(({ ko: '일월화수목금토', ja: '日月火水木金土', zh: '日一二三四五六' }[LNG] || ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'])[t.getDay()], 440, 106); x.font = '600 58px sans-serif'; x.fillText('알람', 60, 106) } g.tx.needsUpdate = true;
}
let ra = 0, rv = 0, qs = -1;
function runQ(dt) {
  const p = perf(J), d = new Date(), t = d.getSeconds() + d.getMilliseconds() / 1000, n = Math.floor(t), e = clamp((t - n) * 11, 0, 1), I = k => J.p[k] && J.p[k].in;
  if (J.cal === 'lcd') { if (n !== qs || W.lk !== ob.dlcd) { qs = n; W.lk = ob.dlcd; const cn = ['dlcd', 'dguide', 'dzebra', 'dpcb', 'dbat', 'dclip'].every(I); drawLCD(ob.dlcd.g, { off: !cn || p.volt < 2.5, hang: J.hang && cn && p.volt > 2.5, seg: p.seg }) } return }
  if (p.run) { if (n !== qs) { qs = n; W.qn = (W.qn || 0) + 1; if (!view) nz(.012, .05, 2600, 5) } } const N = p.run ? (W.qn || 0) - 1 + e : W.qn || 0, a = N * PI / 30, z = (k, v) => { if (ob[k]) ob[k].g.rotation.z = I(k) ? v : 0 };
  z('qrotor', -N * PI); z('qw1', N * PI * 8 / 48); z('qw2', -N * PI * 8 / 48 * 10 / 50); z('qw3', a * 8 / 60); z('cannon', a / 60); z('minutew', rot0.minutew - a / 180); z('hourw', rot0.hourw + a / 720); z('setw', rot0.setw + a / 180 * 36 / 22);
  if (ob.hhand) { const c = I('case') && p.run, m = c ? d.getMinutes() + t / 60 : 0, h = c ? d.getHours() + m / 60 : 0; if (I('hhand')) ob.hhand.g.rot.rotation.z = -h * PI / 6; if (I('mhand')) ob.mhand.g.rot.rotation.z = -m * PI / 30; if (I('shand')) ob.shand.g.rot.rotation.z = -(c ? n - 1 + e : N) * PI / 30 }
}
let ms = new MECH.Sim(), slow = 0;
// 정상 진폭과 이스케이프 휠 토크의 관계. t/m4.js에서 시뮬레이션으로 맞춘 값
const TQ = a => (.2087 + a * a / 105303) * 1e-6, wornAt = t => J.p.escape.w ? (t % TAU) / TAU < .07 : J.p.third.w || J.p.fourth.w ? (t / 10 % TAU) / TAU < .05 : 0;
// 각혈차 이가 지나갈 때 클릭이 들리는 각
const RAT = MECH.gear(62, .169, 41, MECH.WH), RAT0 = .02, CT = [], CP = CLICKP; { const P = RAT.map(p => MECH.rot(p, RAT0)), near = Math.atan2(CLK[1] - 2 - XY.ratchet[1], CLK[0] - 1.3 - XY.ratchet[0]), s = TAU / 62; for (let i = 0; i < 24; i++) { const Q = P.map(p => MECH.rot(p, -i / 24 * s)).filter(p => Math.abs(Math.atan2(p[1], p[0]) - near) < .3).map(p => [p[0] + XY.ratchet[0], p[1] + XY.ratchet[1]]); Q.sort((a, b) => Math.atan2(a[1] - XY.ratchet[1], a[0] - XY.ratchet[0]) - Math.atan2(b[1] - XY.ratchet[1], b[0] - XY.ratchet[0])); Q.push([...XY.ratchet]); let a = -.08; for (; a < .4; a += .004) if (!MECH.hits(Q, CP.map(p => { const r = MECH.rot(p, a); return [r[0] + CLK[0], r[1] + CLK[1]] }))) break; CT.push(a) } }
const clickA = r => { const s = TAU / 62, x = ((-r % s + s) % s) / s * 24, i = x | 0; return CT[i % 24] };
function run(dt, now) {
  if (!J) return; if (dtw) turnT(dt); if (blk && (blk.t -= dt) <= 0) blk = null; if (CAL[J.cal].ty !== 'm') return runQ(dt); if (!ob.barrel) return; const p = perf(J), on = p.run, I = k => J.p[k].in, z = (k, a) => { if (ob[k]) ob[k].g.rotation.z = I(k) ? a : 0 };
  // 태엽 토크로 탈진기를 실제로 푼다. 모든 바퀴의 각은 이스케이프 휠에서 잇수비로 나온다
  if (W.mj !== J) { W.mj = J; ms = new MECH.Sim(); if (on && I('case')) { ms.q = p.amp * MECH.D; ms.v = 0 } } const live = I('balance') && I('pallet'), h = dt * (slow ? 1 / 30 : 1);
  ms.T = on ? TQ(p.amp) * (wornAt(ms.t) ? .3 : 1) : 0; ms.rk = 1 + (on ? p.avg : 0) / 43200; ms.off = (J.beat + J.stud * .1) * .015; ms.br = J.p.balance.br ? 3e-7 : 0; ms.Q = I('pcock') && I('shock') ? 260 : 60; if (live && (on || ms.idle < 1)) ms.step(h); if (!live) { ms.q = ms.v = 0; ms.f = MECH.E.bank; ms.g = 0 } amp = on || ms.idle < 1 ? ms.amp / MECH.D : 0;
  for (const [t, d] of ms.ev) if (t === 2 && !view && amp > 20) snd.tick(d > 0 ? 1 : 0, slow); ms.ev.length = 0;
  const e = ms.t, e4 = e / 10, wa = W.wa || 0; z('escape', -e); z('fourth', e4); z('third', -e4 / 7.5); z('center', e4 / 60); z('barrel', -e4 / 480); z('lid', -e4 / 480); z('mspring', -e4 / 480); z('arbor', -wa * .4 + RAT0); z('setw', rot0.setw + e4 / 180 * 36 / 22); z('cannon', e4 / 60); z('minutew', rot0.minutew - e4 / 180); z('hourw', (rot0.hourw || 0) + e4 / 720); z('ratchet', rot0.ratchet - wa * .4); z('crownw', rot0.crownw + wa * .4 * 62 / 41);
  const cr = wa * .4 * 62 / 41 * 1.45 / 1.3; if (ob.stem) ob.stem.g.rot.children.forEach((c, i) => { if (c.isMesh) c.rotation.z = -cr - (i > 1 ? rot0.wp : 0) }); if (ob.wpinion) ob.wpinion.g.rot.rotation.z = I('wpinion') ? rot0.wp + cr : 0; if (ob.clutch) ob.clutch.g.rot.rotation.z = I('clutch') ? rot0.wp + cr : 0; if (ob.click) ob.click.g.arm.rotation.z = I('click') && I('ratchet') ? clickA(-wa * .4) : 0;
  if (ob.rotor) { rv += (Math.abs(flipA - J.flip) > .02 ? 26 : 0) * dt - rv * dt * .7; ra += rv * dt; z('rotor', ra); z('rev1', -ra * 1.65); z('rev2', ra * 1.65); z('redw', ra * .4); if (I('rotor') && rv > .5 && J.wind < 1 && !p0w()) J.wind = Math.min(1, J.wind + rv * dt * .0022) }
  if (ob.dring) { const mt = J.mt || 0, day = I('case') ? new Date().getDate() - 1 : (J.dn || 0) % 31, pu = I('case') ? 0 : mt > 23 ? (mt - 23) ** 3 * .55 : 0; ob.dring.g.rot.rotation.z = I('dring') ? -(day + pu) / 31 * TAU : 0; z('dwheel', rot0.dw + mt / 24 * TAU); z('dint', rot0.dint - mt / 24 * TAU); if (!I('hhand') && I('hourw')) ob.hourw.g.rotation.z = rot0.hourw + mt / 12 * TAU }
  if (ob.balance) { const g = ob.balance.g, k = I('balance') ? ms.q : 0; g.wheel.rotation.z = k; g.hair.twist(k); g.reg.rotation.z = BD + J.reg * .0035; const pf = ob.pallet && ob.pallet.g.fork; if (pf) pf.rotation.z = LA - PI / 2 + (I('pallet') ? ms.f : 0) }
  if (ob.hhand) { const d = I('case') ? new Date() : null, s = d ? d.getSeconds() + d.getMilliseconds() / 1000 : 0, m = d && on ? d.getMinutes() + s / 60 : 0, h = d && on ? d.getHours() + m / 60 : 0; if (I('hhand')) ob.hhand.g.rot.rotation.z = -h * PI / 6; if (I('mhand')) ob.mhand.g.rot.rotation.z = -m * PI / 30; if (I('shand')) ob.shand.g.rot.rotation.z = -e4 }
}
const p0w = () => J.p.rev1.w || J.p.mspring.br;
// 작은 자리를 다룰 때 왼쪽 위 루페에 크게 비춘다. 작업대 시점은 그대로 둔다
const LP = (() => {
  const rt = new (R.capabilities.isWebGL2 ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(560, 560, { format: T.RGBAFormat, encoding: T.sRGBEncoding }); rt.texture.encoding = T.sRGBEncoding; const c = new T.PerspectiveCamera(32, 1, 2, 900), s = new T.Scene(), o = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); c.up.set(0, 0, 1); c.layers.enable(1);
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;vec2 q=.5+p*.5*(1.-.06*(1.-r*r));vec3 c=texture2D(t,q).rgb;c*=1.-.55*smoothstep(.72,1.,r);c+=.10*smoothstep(.25,0.,length(p-vec2(-.45,.55)));gl_FragColor=vec4(c,1.);}' })); s.add(m);
  const L = { on: 0, p: new T.Vector3(), d: 32, c };
  L.at = () => {
    if (!J || view || !$('tg').hidden || !$('ins').hidden || !$('md').hidden) return 0; let q, d = 30, n = ''; const m = act && act.ty;
    if (m === 'p') { if (!act.near || /^(strap|case|back|dcase|stem)$/.test(act.k)) return 0; q = tgt(act.k); d = clamp(Math.max(ob[act.k].sz.x, ob[act.k].sz.y) * 2.3 + 16, 26, 80); n = P[act.k].n }
    else if (tool === 'op' || tool === 'sb' || m === 'orb' || m === 'pan') return 0;
    else {
      const a = /^[soma]$/.test(m) ? act : mb || !over() ? null : hitH(cx, cy); if (a && /^(strap|back)$/.test(a.k)) return 0;
      if (a) { q = wp(a.ty === 'a' ? { x: XY[a.k][0], y: XY[a.k][1], z: a.z } : a).clone(); if (a.ty === 'a') d = 20; n = a.ty === 's' || a.ty === 'a' ? P[a.k].n : a.ty === 'o' ? ONM[a.q.id] : '접점' } else if (!mb && over()) { const p = hitP(cx, cy); q = p ? p.p.clone() : onZ(cx, cy, W.position.z + 3); n = p && p.k !== 'plate' ? P[p.k].n : '' } else return 0;
    }
    return [q, d, n];
  };
  L.draw = dt => {
    const a = L.at(), e = $('lp'); e.hidden = !a; if (!a) { L.on = 0; return } const k = L.on ? 1 - Math.exp(-dt * 12) : 1; L.on = 1; L.p.lerp(a[0], k); L.d += (a[1] / lpm - L.d) * k; if (e.lastChild.textContent !== a[2]) { e.lastChild.textContent = a[2]; e.lastChild.hidden = !a[2] }
    { const z = Math.min([1100, 1100, 800, 640, 520, 420][lv], Math.round(lpz * PR)); if (rt.width !== z) rt.setSize(z, z) } if (mb || nw) { const x = scrn(L.p)[0], M = document.body.classList.contains('ls') ? $('dk').getBoundingClientRect().left : innerWidth; if (!act || L.r === undefined) L.r = x < M * .47 ? 1 : x > M * .53 ? 0 : L.r; e.style.left = L.r ? M - lpz - 14 + 'px' : '' } else e.style.left = ''; const el = 1.2; c.position.set(L.p.x + Math.cos(C.az) * Math.cos(el) * L.d, L.p.y + Math.sin(C.az) * Math.cos(el) * L.d, L.p.z + Math.sin(el) * L.d); c.lookAt(L.p); const sa = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; HL.forEach(h => h.visible = false); const b = e.firstChild.getBoundingClientRect(), H = innerHeight; R.setRenderTarget(rt); R.render(sc, c); R.setRenderTarget(null); R.autoClear = false; R.setViewport(b.left, H - b.bottom, b.width, b.height); R.render(s, o); R.setViewport(0, 0, innerWidth, H); R.autoClear = true; R.shadowMap.autoUpdate = sa;
  }; return L;
})();
// 커서가 시계 위에 있는가
function over() { if (!hov || touch) return 0; const p = onZ(cx, cy, W.position.z + 2); return Math.hypot(p.x - W.position.x, p.y - W.position.y) < (on('case') || J.cal === 'lcd' ? 21 : 15.5) }
const same = (x, h) => x.ty === h.ty && (x.ty === 's' ? x.k === h.k && x.i === h.i : x.ty === 'a' ? x.k === h.k : (x.id || x.q && x.q.id) === h.id);
function hud(dt, now) {
  const hs = J && !view ? handles() : []; HR.forEach((r, i) => { const h = hs[i]; r.visible = !!h; if (h) { r.position.copy(wp(h)); r.quaternion.copy(cam.quaternion); if (h.k !== 'back' || h.r < 4) r.quaternion.copy(q0); r.scale.setScalar(h.r); r.material.color.setHex(h.c); r.material.opacity = .95 } });
  const pul = 1 + Math.sin(now / 220) * .07; HL.forEach(h => { h.visible = false; h.material.color.setHex(0xffc34d) }); if (blk && ob[blk.k] && J && !view) { const a = ob[blk.k], c = v1.copy(a.c).applyMatrix4(a.matrixWorld); HL[1].visible = true; HL[1].material.color.setHex(0xff3b2f); HL[1].position.set(c.x, c.y, c.z + 1); HL[1].scale.setScalar((Math.max(a.sz.x, a.sz.y) / 2 + 1.2) * pul) }
  if (step && !view && J) { if (step.pt && ob[step.pt] && !(act && act.k === step.pt)) { const a = ob[step.pt], c = v1.copy(a.c).applyMatrix4(a.matrixWorld); HL[0].visible = true; HL[0].position.set(c.x, c.y, step.out ? c.z + 1 : .5); HL[0].scale.setScalar((Math.max(a.sz.x, a.sz.y) / 2 + 1.4) * pul) } if (step.to && ob[step.to] && !gh && !blk) { const c = tgt(step.to); HL[1].visible = true; HL[1].position.set(c.x, c.y, 11); HL[1].scale.setScalar((Math.min(16, Math.max(ob[step.to].sz.x, ob[step.to].sz.y) / 2) + .8) * pul) } if (step.h && tool === 'oi') { HL[1].visible = true; HL[1].position.copy(wp({ x: step.h.xy[0], y: step.h.xy[1], z: step.h.z, fr: fr(step.h.on) })); HL[1].scale.setScalar(1.6 * pul) } }
  for (const k in TL) TL[k].visible = false; const lb = $('lb'); lb.hidden = true; cvs.style.cursor = '';
  if (!J || view || !hov && !act || touch && !act) return; const t = TL[tool] || TL.tw, hh = act && act.ty !== 'orb' && act.ty !== 'pan' && act.ty !== 'p' ? act : hitH(cx, cy);
  if (act && (act.ty === 'orb' || act.ty === 'pan')) return;
  let q; if (hh && hh.x !== undefined && hh.ty) { q = wp(hh.ty === 'a' && J.al[hh.k] ? { x: XY[hh.k][0] + J.al[hh.k][0], y: XY[hh.k][1] + J.al[hh.k][1], z: hh.z } : hh).clone(); lb.textContent = hh.ty === 's' ? `${P[hh.k].n} · ${KN[fxT(sco(J, hh.k).k, tool === 'hr')]}` : hh.ty === 'o' ? `${ONM[hh.q.id]} · ${OILN[hh.q.t] || '기름 금지'}` : hh.ty === 'm' ? { volt: '배터리 전압', coil: '코일 저항', cur: '소비 전류', ac: 'AC 접점' }[hh.id] : `${P[hh.k].n} 축` } else if (act && act.ty === 'p') { q = ob[act.k].c.clone().applyMatrix4(ob[act.k].matrixWorld); q.z += ob[act.k].sz.z * .3; lb.textContent = P[act.k].n } else { const h = hitP(cx, cy); q = h ? h.p : onZ(cx, cy, 0); lb.textContent = h ? h.k === 'plate' ? J.cal === 'lcd' ? '케이스' : '지판' : P[h.k].n : MN[hitM(cx, cy)] || '' }
  if (tool === 'dr') TL.dr.children[0].children.forEach((c, i) => c.visible = i === dsz);
  t.visible = true; if (tool === 'tw' || tool === 'pt') { const TW = TL[tool], g = act && act.ty === 'p' ? .012 : .04; TW.sq = (TW.sq || .04) + (g - (TW.sq || .04)) * Math.min(1, dt * 18); TW.children[0].arms.forEach(h => { h.rotation.y = h.sd * -TW.sq }) } if (tool === 'oi') TL.oi.children[0].drop.material.color.set(OILC[oilT]).convertSRGBToLinear(); { const k = clamp(C.d / 130, .2, 1); t.children[0].scale.set(k, k, Math.max(k, .62)) } t.position.copy(q); if (/^(hp|hr|mw)$/.test(tool) && act && act.ty === 's') t.position.z -= clamp(J.p[act.k].sc[act.i], 0, 1) * .4; if (tool === 'dr' || tool === 'op') { t.rotation.z = act && act.ty === 's' ? t.rotation.z - act.dir * dt * 9 : t.rotation.z } if (tool === 'bl') t.position.z += 4; cvs.style.cursor = 'none';
  if (lb.textContent && !touch && !(act && act.ty !== 'p')) { lb.hidden = false; lb.style.left = cx + 'px'; lb.style.top = cy + 'px' }
}
function setLv(n) { lv = n; try { sessionStorage.setItem('sigyebang_lv', n) } catch (e) { } PR = Math.min(PR0, LV[n][0]); hq = LV[n][1]; const z = lvS(n); for (const l of SUNS) if (l.shadow.mapSize.x !== z) { l.shadow.mapSize.set(z, z); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null } } shN = 1; R.setPixelRatio(PR); fit(); fa = [] }
// 45장마다 평균을 본다. 세 단계를 내려도 그대로면, 잰 것 가운데 충분히 빠르면서 화질이 제일 좋은 단계로 돌아가 그만둔다
const LQ = { m: 0, bad: 0, seen: {}, end: 0 }; function pace(d) {
  if (LQ.end || d > 250) return; fa.push(d); if (fa.length < 55 && (fa.length < 18 || fa.reduce((a, b) => a + b) < 1200)) return; const a = fa.slice(6).sort((x, y) => x - y).slice(0, -2), m = a.reduce((x, y) => x + y) / a.length; fa = []; if (m < 22) { LQ.seen = {}; LQ.m = LQ.bad = 0; return } LQ.seen[lv] = m;
  const done = () => { LQ.end = 1; const b = Math.min(...Object.values(LQ.seen)); setLv(+Object.keys(LQ.seen).find(k => LQ.seen[k] <= b * 1.06)) }; if (LQ.m) { LQ.bad = m > LQ.m * .95 ? LQ.bad + 1 : 0; if (LQ.bad > 2) return done() } let n = Math.min(LV.length - 1, lv + (m > 60 ? 2 : 1)); while (n < LV.length && lvK(n) === lvK(lv)) n++; if (n >= LV.length) return done(); LQ.m = m; setLv(n);
}
let fr0 = 0, shA = 0; const ticks = () => J && amp > 1 && CAL[J.cal].ty === 'm'; const live = () => performance.now() < awake || act && act.ty || tw.length || pops.length || wnd || dtw || C.gz || J && flipA !== J.flip || kv.some(v => v);
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return } const L = view ? SHOP.on : live() || ticks(); if (!L && now - last < 30) return; const d = now - last, dt = clamp(d / 1000, 0, .05); last = now; if (L && !fr0) pace(d); fr0 = L ? 0 : 1; if (view) { tick(dt, now, 0); if (SHOP.on) SHOP.draw(dt, now); return } tick(dt, now, 1);
}
function tick(dt, now, draw) {
  if (J) { twUp(dt); const f = J.flip; if (flipA !== f) { flipA += Math.sign(f - flipA) * Math.min(Math.abs(f - flipA), dt * 1.9); const e = flipA * flipA * (3 - 2 * flipA); W.rotation.y = e * PI; W.position.z = 7.4 + Math.sin(e * PI) * 16 } W.updateMatrixWorld(true); if (act && act.ty) hold(dt); if (J && wnd && CAL[J.cal].ty === 'm') winding(dt); run(dt, now); tgUp(dt) }
  if (!draw) return; keyCam(dt, shf); camUp(dt); cam.updateMatrixWorld(); window.room && room(now); hud(dt, now); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = !!(shN || live() || ++shA % (ticks() ? 4 : 20) === 0); shN = 0; HQ() ? PP.draw(C.d - 2, now) : R.render(sc, cam); LP.draw(dt); R.shadowMap.autoUpdate = true;
}
function tutorial() {
  const j = blankJob('tut', { cal: 'man', dial: 'dial:bar:white', hand: 'hand:baton:steel', case: 'case:steel', strap: 'strap:brown' }, { base: 42, beat: 1.4 }); for (const k of ['barrel', 'mspring', 'arbor', 'lid', 'third', 'escape', 'fourth', 'bbridge', 'ratchet', 'crownw', 'click', 'center']) { j.p[k].in = 1; j.p[k].sc = j.p[k].sc.map(() => 1.1) }
  j.p.center.in = j.p.bbridge.in = j.p.ratchet.in = j.p.crownw.in = 1; for (const k of ['center', 'third', 'fourth', 'spring', 'stone']) j.oil[k].a = .55; S.jobs.push(j); return j;
}
function boot() {
  view = ''; $('pg').hidden = true; closeM(); port = innerWidth < innerHeight ? 1 : 0; fit();
  if (!S.tut) { S.jobs = S.jobs.filter(j => j.kind !== 'tut'); const j = tutorial(); start(j); modal('<h2>시계방</h2><p>오래된 골목의 시계방을 물려받았습니다. 멈춘 시계를 고치고, 주문을 받아 만들고, 내 이름을 새긴 시계도 팔아 보세요.</p><p>먼저 스승님이 남긴 연습용 무브먼트를 완성하며 손을 풉니다. 3분쯤 걸립니다.</p>' + (matchMedia('(pointer:coarse)').matches ? '<ul class="sp"><li><span>부품 옮기기</span>한 손가락으로 끌기</li><li><span>나사와 기름</span>아래 빨간 버튼 꾹 누르기</li><li><span>돌려 보기</span>빈 곳 끌기</li><li><span>이동과 확대</span>두 손가락</li></ul><p>공구는 단계에 맞춰 저절로 바뀝니다.</p>' : '<ul class="sp"><li><span>부품 옮기기</span>핀셋으로 끌기</li><li><span>이동</span>WASD 또는 우클릭 끌기</li><li><span>회전</span>빈 곳 끌기 또는 Shift+WASD</li><li><span>확대</span>휠 또는 Z/X</li><li><span>루페</span>시계에 커서를 올리면 크게 보이고, 그때 휠로 배율 조절</li></ul>') + '<button class="b p" id="go">작업대 앞에 앉기</button>'); $('go').onclick = () => { ac(); closeM(); preset(port ? 'all' : 'all') } }
  else { const j = S.cur && JB(S.cur); if (j && !j.wait) start(j); else { loadJob(null); go('ord') } }
  save();
}
{ let s = null; try { s = JSON.parse(localStorage.getItem(KEY)) } catch (e) { } S = Object.assign(fresh(), s && s.jobs ? s : {}); VOL.old(S.snd === 0); S.snd = 1; for (const j of S.jobs) { if (j.ord) j.ord.jid = j.id; migrate(j) } for (const o of S.orders) if (o.job) migrate(o.job) }
// 예전 저장본에는 새 부품이 없다. 앞뒤 부품 상태에 맞춰 채운다
function migrate(j) {
  if (!j.p) return; j.cal = j.cal || 'man'; if (j.ext) j.ext.cal = j.ext.cal || j.cal; if (j.kind === 'rep' && !j.v2) j.guide = 1; j.v2 = 1;
  const f = { mspring: 'barrel', arbor: 'barrel', lid: 'barrel', click: 'ratchet', shock: 'balance', wpinion: 'cannon', clutch: 'cannon', setw: 'cannon', slever: 'cannon', yoke: 'cannon', kcover: 'cannon', clamp: 'stem' };
  for (const k in f) if (!j.p[k] && j.p[f[k]]) { const q = j.p[f[k]]; j.p[k] = { in: q.in, br: 0, d: q.d, w: 0, sc: [] } } if (j.cal === 'man' && j.p.barrel.br) { j.p.barrel.br = 0; j.p.mspring.br = 1 }
  for (const k of OD(j)) { const d = sco(j, k), q = j.p[k], n = d ? d.p.length : 0; if (q.sc.length !== n) q.sc = Array(n).fill(q.in ? 1.1 : -1) } if (j.cal === 'man' && !j.oil.spring) j.oil.spring = { a: j.p.barrel.in ? .55 : 0, t: 1 };
  if (j.p.lid && j.p.barrel && j.p.barrel.in) for (const k of ['mspring', 'arbor', 'lid']) j.p[k].in = 1;
}
for (const w of S.shelf) w.ext.cal = w.ext.cal || 'man'; for (const o of S.orders) if (o.spec) o.spec.cal = o.spec.cal || 'man'; for (const j of S.jobs) { if (j.ext) j.ext.cal = j.ext.cal || 'man'; if (j.ord && j.ord.spec) j.ord.spec.cal = j.ord.spec.cal || 'man' }
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save());
setTimeout(() => { fit(); boot(); C.d = 185; $('ld').remove(); last = performance.now(); requestAnimationFrame(frame) }, 30);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lng]'); if (b) { save(); setLang(b.dataset.lng) } });
{ const f = PG.shop; PG.shop = () => { f.call(PG); skuPics() } } // 목록이 바뀔 때마다 사진을 채운다
