// 준비된 곡. 모두 저작권이 끝난 가락을 서른 음 오르골에 맞게 새로 편곡했다
const NM = ['C3', 'D3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4', 'C5', 'C#5', 'D5', 'D#5', 'E5', 'F5', 'F#5', 'G5', 'G#5', 'A5', 'A#5', 'B5', 'C6', 'D6', 'E6'], MAX = 1024;
const midi = n => { const [, a, s, o] = n.match(/^(.)(#?)(\d)$/); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[a] + (s ? 1 : 0) + 12 * (+o + 1) };
const KO = NM.map(n => ({ ko: '도레미파솔라시', ja: 'ドレミファソラシ', es: 'Do Re Mi Fa Sol La Si' }[LNG] || 'CDEFGAB').match(LNG === 'es' ? /\w+/g : LNG === 'ja' ? /ファ|./g : /./g)['CDEFGAB'.indexOf(n[0])] + (n[1] === '#' ? '#' : ''));
// 'C5:2 E4+G4 R:3' 처럼 적는다. 쌍점 뒤는 길이, R은 쉼, +는 함께 울림
const lay = (H, at, str) => { for (const w of str.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== 'R') for (const x of n.split('+')) { const i = NM.indexOf(x); if (i < 0) throw Error('없는 음 ' + x); H[at] |= 1 << i } at += +(l || 1) } return at };
// r: 자동으로 돌 때의 호흡. [악구 길이, 첫 악구가 시작하는 칸, 깊이, (느려지는 곳 시작, 끝, 배수)...]
const song = (t, s, b, r, f) => { const H = new Int32Array(MAX); f((at, str) => lay(H, at, str)); return { t, s, b, r, H } };
const SONGS = [
  song('생일 축하합니다', 7.4, 12, [24, 8, .1, 75, 80, .58], p => {
    p(0, 'R:8 G4:3 G4 A4:4 G4:4 C5:4 B4:8 G4:3 G4 A4:4 G4:4 D5:4 C5:8 G4:3 G4 G5:4 E5:4 C5:4 B4:4 A4:4 F5:3 F5 E5:4 C5:4 D5:4 C5:2 E5:2 G5:2 C6:2');
    const C = 'C3:4 G3+E4:4 G3+E4:4 ', G = 'G3:4 B3+D4:4 B3+D4:4 ', F = 'A3:4 C4+F4:4 C4+F4:4 '; p(12, C + G + G + C + C + F + 'G3:4 C4+E4:4 B3+F4:4 C3+G3+C4');
  }),
  song('작은 별', 4.2, 8, [16, 0, .07], p => {
    const A = 'C5:2 C5:2 G5:2 G5:2 A5:2 A5:2 G5:4 F5:2 F5:2 E5:2 E5:2 D5:2 D5:2 C5:4 ', B = 'G5:2 G5:2 F5:2 F5:2 E5:2 E5:2 D5:4 '; p(0, A + B + B + A);
    const C = 'C4 G4 E4 G4 ', F = 'C4 A4 F4 A4 ', G = 'B3 G4 D4 G4 ', a = C + C + F + C + F + C + G + C, b = C + F + C + G; const e = p(0, a + b + b + a); p(e, 'C4+E4+C5');
  }),
  song('엘리제를 위하여', 5.8, 6, [24, 4, .15, 79, 90, .76], p => {
    const a = 'E5 D#5 E5 B4 D5 C5 ', b = 'A4:3 C4 E4 A4 ', c = 'B4:3 E4 G#4 B4 ', d = 'C5:3 E4 E5 D#5 ', e = 'B4:3 E4 C5 B4 ', T = a + b + c + d + a + b + e, r = 'R:6 ', am = 'A3 E4 R:4 ', em = 'B3 E4 R:4 ', L = r + am + em + am + r + am + em;
    const x = p(0, 'R:4 E5 D#5 ' + T + 'A4:3 B4 C5 D5 E5:3 G4 F5 E5 D5:3 F4 E5 D5 C5:3 E4 D5 C5 B4:2 E4 E5:3 E5 E6:3 D#5:2 E5:3 E5 D#5 '.replace('E5:3 E5 E6:3 D#5:2 E5:3 E5 D#5', 'E5 R:3 E5 E6 R:2 D#5 E5 R:2 D#5 E5 D#5') + T + 'A4:2 E4 A4 C5 E5 A5');
    p(6, L + 'A3 C4 R:4 C3 G3 C4 R:3 G3 B3 D4 R:3 A3 C4 R:4 B3 R:17 ' + L + 'A3');
  }),
  song('캐논', 7.6, 16, [32, 0, .07], p => {
    const L = [['C3', 'G3', 'C4', 'E4'], ['G3', 'B3', 'D4', 'G4'], ['A3', 'C4', 'E4', 'A4'], ['B3', 'E4', 'G4', 'E4'], ['A3', 'C4', 'F4', 'A4'], ['G3', 'C4', 'E4', 'G4'], ['A3', 'C4', 'F4', 'A4'], ['G3', 'B3', 'D4', 'G4']].map(c => c.map(n => n + ':2').join(' ')).join(' ') + ' '; p(0, L + L + L + L + 'C3+G3+C4');
    p(64, 'E6:8 D6:8 C6:8 B5:8 A5:8 G5:8 A5:8 B5:8 C6:4 E6:4 B5:4 D6:4 A5:4 C6:4 G5:4 B5:4 F5:4 A5:4 E5:4 G5:4 F5:4 A5:4 G5:4 B5:4 '
      + 'G5:2 E5 F5 G5:2 E5 F5 G5 G4 A4 B4 C5 D5 E5 F5 E5:2 C5 D5 E5:2 E4 F4 G4 A4 G4 F4 G4 C5 B4 C5 A4:2 C5 B4 A4:2 G4 F4 G4 F4 E4 F4 G4 A4 B4 C5 A4:2 C5 B4 C5:2 B4 C5 B4 C5 D5 C5 B4 C5 A4 B4 E5+C5+G5');
  }),
  song('환희의 송가', 4.6, 8, [32, 0, .06], p => {
    const a = 'E5:2 E5:2 F5:2 G5:2 G5:2 F5:2 E5:2 D5:2 C5:2 C5:2 D5:2 E5:2 ', x = a + 'E5:3 D5 D5:4 ', y = a + 'D5:3 C5 C5:4 ', m = 'D5:2 D5:2 E5:2 C5:2 D5:2 E5 F5 E5:2 C5:2 D5:2 E5 F5 E5:2 D5:2 C5:2 D5:2 G4:4 '; p(0, x + y + m + y + 'C5+E5+G5');
    const C = 'C3:2 C4+E4:2 G3:2 C4+E4:2 ', G = 'G3:2 B3+D4:2 G3:2 B3+F4:2 ', E = 'G3:2 B3+F4:2 C3:2 C4+E4:2 '; p(0, C + G + C + G + C + G + C + E + G + G + G + G + C + G + C + E + 'C3+G3+C4');
  }),
  song('고요한 밤', 5.2, 12, [24, 0, .13, 102, 105, .72, 114, 120, .8], p => {
    const a = 'G4:3 A4 G4:2 E4:6 ', f = 'A4:4 A4:2 C5:3 B4 A4:2 '; p(0, a + a + 'D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 ' + f + a + f + a + 'D5:4 D5:2 F5:3 D5 B4:2 C5:6 E5:6 C5:3 G4 E4:2 G4:3 F4 D4:2 C4:2 E4:2 G4:2 C5');
    const C = 'C3:2 G3:2 C4:2 ', G = 'G3:2 B3:2 D4:2 ', F = 'A3:2 C4:2 F4:2 ', d = c => c + c; p(0, d(C) + d(C) + d(G) + d(C) + d(F) + d(C) + d(F) + d(C) + d(G) + d(C) + C + G + 'C3');
  }),
  song('석별의 정', 4, 8, [32, 6, .11], p => {
    const v = 'D5:3 C5 D5:2 E5:2 ', z = 'C5:3 A4 A4:2 G4:2 '; p(0, 'R:6 G4:2 C5:3 C5 C5:2 E5:2 ' + v + 'C5:3 C5 E5:2 G5:2 A5:6 A5:2 G5:3 E5 E5:2 C5:2 ' + v + z + 'C5:6 A5:2 G5:3 E5 E5:2 C5:2 D5:3 C5 D5:2 A5:2 G5:3 E5 E5:2 G5:2 A5:6 C6:2 G5:3 E5 E5:2 C5:2 ' + v + z + 'C5:2 E5:2 G5:2 C6');
    const C = 'C3:2 G3:2 C4+E4:2 G3:2 ', G = 'G3:2 B3:2 D4+F4:2 B3:2 ', F = 'A3:2 C4:2 F4:2 C4:2 ', X = 'A3:2 C4:2 G3:2 B3+D4:2 ', q = C + G + C + F + C + G + X + C; p(8, q + q);
  })
];
