// Random fun nicknames ("졸린 코알라") so nobody has to type their real name.
// Shared by the server (auto-assign on join) and the phone (preview + reroll).
// Each word is ≤5 characters so "형용사 명사" always fits the 12-character nickname limit.

const ADJECTIVES = [
  "졸린", "배고픈", "춤추는", "수줍은", "용감한", "엉뚱한", "느긋한", "반짝이는", "눈치빠른", "야근하는",
  "퇴근하는", "커피먹는", "흥많은", "지각하는", "열일하는", "간식훔친", "점프하는", "도망치는", "웃참하는", "심심한",
  "당당한", "허둥대는", "노래하는", "낮잠자는", "수다쟁이", "헐레벌떡", "깜짝놀란", "신나는", "말랑한", "바삭한",
  "폭풍먹방", "비밀많은", "뒹구는", "눈웃음", "씩씩한", "화려한", "새침한", "능청스런", "두근대는", "방긋웃는",
];

const NOUNS = [
  "판다", "코알라", "햄스터", "오리", "고슴도치", "수달", "펭귄", "감자", "호떡", "붕어빵",
  "떡볶이", "라면", "김밥", "두더지", "너구리", "하마", "낙타", "알파카", "카피바라", "다람쥐",
  "병아리", "문어", "고등어", "쿼카", "미어캣", "토끼", "곰돌이", "앵무새", "오징어", "만두",
  "치타", "거북이", "여우", "강아지", "고양이", "도토리", "마카롱", "토마토", "호랑이", "참새",
];

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

/** e.g. "졸린 코알라". Never longer than 11 characters. */
export function randomNick(): string {
  return `${pick(ADJECTIVES)} ${pick(NOUNS)}`;
}

export const NICK_COMBOS = ADJECTIVES.length * NOUNS.length;
export const NICK_MAX_WORD = Math.max(...ADJECTIVES.map((w) => Array.from(w).length), ...NOUNS.map((w) => Array.from(w).length));
