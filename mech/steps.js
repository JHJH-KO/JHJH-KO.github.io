// 구역: [이름, 한 줄, 켜질 빛]
const n7 = p => Array.from({ length: 7 }, (_, i) => p + i), n3 = p => [0, 1, 2].map(i => p + i), one = a => a.map(n => [n]);
const HOLD = '비치는 자리에 대고 들어갈 때까지 잡고 계세요';
// 장치 구역: 천을 걷고, 짜고, 태엽을 감아 돌려 본다
const org = k => { const O = ORG[k], v = 10 + k; return [[O.name, O.desc, ['o' + k]], [{ k: 'cloth', v, org: k, t: '천을 당겨 걷으세요' }, ...O.list.map(l => ({ k: 'place', v, org: k, ...l })), { k: 'wind', v, org: k, t: '태엽을 감으세요' }]] };
// k 방식, v 작업대 번호, u 부품 묶음들, rest 손으로 끼울 개수(나머지는 저절로), c 시점[방위각, 올려본 각, 거리, 높이]
const CH = [
  [['심핵', '스스로 열을 내는 돌', ['core']], [
    { v: 0, k: 'place', u: [['cradle']], t: '받침을 지그 위에 놓으세요', h: HOLD },
    { v: 0, k: 'place', u: [['core']], t: '심핵을 받침에 앉히세요' },
    { v: 0, k: 'place', u: one(n3('claw')), same: 1, name: '집게', t: '집게 세 개로 심핵을 붙드세요' },
    { v: 0, k: 'place', u: [['cap']], t: '윗덮개를 얹으세요' },
    { v: 0, k: 'test', t: '심핵이 깨어납니다', c: [.7, .12, 3.6, .1], spin: 0 }]],
  [['유성 기어', '회전을 느리고 세게 바꾸는 톱니', ['gear']], [
    { v: 1, k: 'place', u: [['shaft']], t: '주축을 덮개 구멍에 세우세요' },
    { v: 1, k: 'place', u: [['ringgear']], t: '내접 기어를 얹으세요' },
    { v: 1, k: 'place', u: [['sun']], t: '태양 기어를 축에 물리세요' },
    { v: 1, k: 'place', u: one(n3('planet')), same: 1, name: '유성 기어', t: '유성 기어 세 개를 사이에 물리세요' },
    { v: 1, k: 'place', u: [['carrier']], t: '운반대를 덮으세요' },
    { v: 1, k: 'test', t: '유성 기어 시운전', c: [.6, .8, 5, 1.6], spin: 2.6 }]],
  org(0),
  [['방사형 피스톤', '실린더 일곱 개가 축 하나를 밉니다', ['pist']], [
    { v: 2, k: 'place', u: ['deck'], lift: 1, name: '조립한 기관', t: '지금까지 짠 것을 통째로 들어 기둥에 얹으세요' },
    { v: 2, k: 'place', u: [['crank']], t: '크랭크를 옆에서 밀어 넣으세요' },
    { v: 2, k: 'place', u: one(n7('cyl')), same: 1, rest: 2, name: '실린더', t: '실린더를 둘러 꽂으세요' },
    { v: 2, k: 'place', u: n7('pis').map((n, i) => [n, 'rod' + i]), same: 1, rest: 1, name: '피스톤', t: '피스톤을 실린더에 밀어 넣으세요' },
    { v: 2, k: 'place', u: one(n7('head')), same: 1, rest: 1, name: '실린더 머리', t: '실린더 머리를 닫으세요' },
    { v: 2, k: 'place', u: [['cam']], t: '캠을 얹으세요' },
    { v: 2, k: 'place', u: one(n3('yoke')), same: 1, name: '요크', t: '요크 세 개로 크랭크와 주축을 이으세요' },
    { v: 2, k: 'test', t: '피스톤 시운전', c: [.8, .42, 8.2, -.9], spin: 3.2 }]],
  org(1), org(2),
  [['압력 계통', '압력을 고르게 나눠 주는 고리', ['pipe']], [
    { v: 3, k: 'place', u: [['mani']], t: '압력 고리를 내리세요' },
    { v: 3, k: 'place', u: one(n7('pipe')), same: 1, rest: 2, name: '배관', t: '실린더에 배관을 이으세요' },
    { v: 3, k: 'place', u: one(n3('hose')), rest: 1, name: '호스', t: '호스를 기어 상자에 꽂으세요' },
    { v: 3, k: 'test', t: '압력 시험', c: [1.1, .3, 9, -.4], spin: 3.4 }]],
  org(3),
  [['압축탑', '위로 갈수록 공기를 조이는 날개', ['tower']], [
    { v: 4, k: 'place', u: [0, 1, 2, 3, 4].map(i => i < 4 ? ['rotor' + i, 'stator' + i] : ['rotor' + i]), order: 1, name: '날개판', t: '날개판 다섯 장을 쌓으세요' },
    { v: 4, k: 'place', u: one(n3('strut')), same: 1, rest: 1, name: '탑 기둥', t: '탑 기둥 세 개를 세우세요' },
    { v: 4, k: 'place', u: [['crown']], t: '첨탑을 꼭대기에 올리세요' },
    { v: 4, k: 'place', u: [['weight']], t: '균형추를 다세요' },
    { v: 4, k: 'test', t: '압축탑 시운전', c: [1, .15, 11.5, 2.8], spin: 4 }]],
  org(4), org(5),
  [['사판 고리', '파도처럼 오르내리는 고리', ['ring']], [
    { v: 5, k: 'place', u: [['base']], t: '바닥 고리를 전체 둘레로 내리세요' },
    { v: 5, k: 'place', u: one(n7('fol')), same: 1, rest: 1, name: '받침대', t: '받침대를 세우세요' },
    { v: 5, k: 'place', u: [['hoop0']], t: '안쪽 고리를 내리세요' },
    { v: 5, k: 'place', u: [['hoop1']], t: '가운데 고리를 내리세요' },
    { v: 5, k: 'place', u: [['hoop2']], t: '바깥 고리를 받침대에 얹으세요' },
    { v: 5, k: 'test', t: '사판 고리 시운전', c: [2, .2, 16, .8], spin: 4.4 }]],
  org(6),
  [['뼈대', '모두를 붙드는 기둥', ['rib']], [
    { v: 6, k: 'place', u: one(n7('rib')), same: 1, rest: 2, name: '뼈대', t: '뼈대를 세우세요' },
    { v: 6, k: 'place', u: [['collar']], t: '목 고리로 뼈대를 모으세요' },
    { v: 6, k: 'place', u: n7('sh').map((n, i) => [n, 'ua' + i, 'fa' + i]), same: 1, rest: 2, name: '팔대', t: '팔대를 뼈대에 다세요' },
    { v: 6, k: 'place', u: n7('hinge').map((n, i) => [n, 'petal' + i, 'shin' + i]), same: 1, rest: 1, name: '받침 다리', t: '받침 다리를 접은 채로 다세요' }]],
  [['연결', '짜 둔 장치를 팔대 끝에 답니다', []], [
    ...ORG.map((O, k) => ({ v: 70 + k, k: 'place', graft: k, lift: 2, u: [Object.keys(P).filter(n => P[n].org === O && !/_(base|key)$/.test(n))], name: O.name, t: O.name + ('파쇄기글쇠풀무'.includes(O.name) ? '를 ' : O.name === '집게' || O.name === '펌프' || O.name === '렌즈 뭉치' ? '를 ' : '을 ') + '팔대에 다세요' })),
    { v: 9, k: 'start', t: '시동 단추를 누르세요', c: [1.1, .1, 21, .4] },
    { v: 9, k: 'finale', t: '' }]],
];
const ZONE = CH.map(c => c[0]), STEPS = CH.flatMap((c, z) => c[1].map(s => ({ ...s, z })));
const NAME = { cradle: '받침', core: '심핵', cap: '윗덮개', shaft: '주축', sun: '태양 기어', carrier: '운반대', crank: '크랭크', cam: '캠', ringgear: '내접 기어', mani: '압력 고리', crown: '첨탑', weight: '균형추', base: '바닥 고리', hoop0: '안쪽 고리', hoop1: '가운데 고리', hoop2: '바깥 고리', collar: '목 고리' };
