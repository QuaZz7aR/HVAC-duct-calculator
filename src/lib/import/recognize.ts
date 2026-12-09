import type { FittingKind } from '../form/fields';

/**
 * Fitting kinds from the names and codes people put in their own spec tables (ADR 0061): the engineer's Excel codes
 * (КВ, ПО, КККр...), this site's Ukrainian and English designations, and plain words in Ukrainian and Russian
 * («Відвід», «Тройник»). A word only says the family (elbow, tee...); round or rect then comes from the sizes in the name.
 */

/** Size of a duct end read from a name: a diameter or width x height, in mm. */
export type NameSize = { d: number } | { w: number; h: number };

export interface NameParse {
  sizes: NameSize[];
  /** Elbow angle in degrees, when the name has one (90°, «КО 90 Д150»). */
  angle?: number;
  /** Part length in mm («l150мм», «L=300»). */
  length?: number;
  /** Offset (утка) shift in mm («подъем на 120мм», «зміщення 100»), ADR 0113. */
  offset?: number;
  /** Partitions of a box or adapter («6 перемычек», «3 перемички»), ADR 0115. */
  partitions?: number;
  /** A box under a slot diffuser («под щелевой диффузор»): one face is open (ADR 0116). */
  openFace?: boolean;
  /** Taps written in the name of an adapter or box («2 врезки Д150», «1 врезка - 400х150h»), ADR 0139; their sizes are not in `sizes`. */
  taps?: { size: NameSize; count: number }[];
}

type Family = 'straight' | 'elbow' | 'reducer' | 'cap' | 'tap' | 'tee' | 'cross' | 'offset' | 'box' | 'damper' | 'checkValve' | 'hood';

// codes, compared in upper case; the engineer's Excel first, then this site's designations (uk and en)
const codes: Record<string, FittingKind | Family> = {
  'КВ': 'roundStraight', 'СНВ': 'straight', 'КНІП': 'roundStraight', 'НІП': 'roundStraight', 'НІПЕЛЬ': 'roundStraight', 'КПВ': 'roundStraight',
  'ПВ': 'rectStraight', 'ППВ': 'rectStraight',
  'КО': 'roundElbow', 'КВД': 'roundElbow', 'ПО': 'rectElbow', 'ПВД': 'rectElbow',
  'КП': 'roundReducer', 'ПП': 'rectReducer', 'ППК': 'rectToRoundReducer', 'ПКП': 'rectToRoundReducer',
  'КЗ': 'roundCap', 'ПЗ': 'rectCap',
  'КВР': 'roundTap', 'ПВР': 'rectTap',
  // dampers and check valves (ADR 0122)
  'КДК': 'roundDamper', 'ПДК': 'rectDamper', 'КЗК': 'roundCheckValve', 'ПЗК': 'rectCheckValve',
  CDM: 'roundDamper', RDM: 'rectDamper', CCV: 'roundCheckValve', RCV: 'rectCheckValve',
  'КТ': 'roundTee', 'КПТ': 'roundTeeRectBranch', 'ПТ': 'rectTee', 'ПКТ': 'rectTeeRoundBranch',
  'ККХ': 'roundCross', 'КККР': 'roundCross', 'ККР': 'roundCross',
  'КПХ': 'roundCrossRectBranches', 'КПКР': 'roundCrossRectBranches',
  'ППХ': 'rectCross', 'ППКР': 'rectCross',
  'ПКХ': 'rectCrossRoundBranches', 'ПККР': 'rectCrossRoundBranches',
  CD: 'roundStraight', RD: 'rectStraight', CE: 'roundElbow', RE: 'rectElbow', CR: 'roundReducer', RR: 'rectReducer',
  RC: 'rectToRoundReducer', CTAP: 'roundTap', RTAP: 'rectTap', CAP: 'cap', CT: 'roundTee', CRT: 'roundTeeRectBranch',
  // BETA kinds (ADR 0113)
  'ПА': 'rectBox', 'КУ': 'roundOffset', 'ПУ': 'rectOffset', RA: 'rectBox', CO: 'roundOffset', RO: 'rectOffset',
  // BETA hoods (ADR 0125); a «зонт» in a name without these codes is a hood by its sizes too (ADR 0149)
  'ЗНП': 'rectHood', 'ЗНК': 'rectHoodRoundStub', RH: 'rectHood', RHC: 'rectHoodRoundStub',
  RT: 'rectTee', RCT: 'rectTeeRoundBranch', CX: 'roundCross', CRX: 'roundCrossRectBranches', RX: 'rectCross', RCX: 'rectCrossRoundBranches',
};

// word stems, Ukrainian and Russian, matched at the start of a word in lower case
const words: [RegExp, Family][] = [
  [/^(повітропров|воздуховод|ніпел|нипел|duct)/, 'straight'],
  [/^(відвід|відвод|отвод|elbow|bend)/, 'elbow'],
  [/^(перехід|переход|reducer|transition)/, 'reducer'],
  [/^(заглуш|cap)/, 'cap'],
  [/^(врізк|врезк|tap)/, 'tap'],
  [/^(трійник|тройник|tee)/, 'tee'],
  [/^(хрестовин|крестовин|cross)/, 'cross'],
  [/^(утк|offset)/, 'offset'],
  [/^(дросел|дроссел|damper)/, 'damper'],
  [/^(зворотн|обратн|check)/, 'checkValve'],
  [/^(короб|адаптер|адаптор|plenum|adapter)/, 'box'],
];

// parts a name word never matches (ADR 0061); adapters, boxes and offsets are matched by their words since ADR 0113
const notOurs = /дифуз|диффуз|решітк|решетк|клапан|шумоглуш/i;

// a damper or a check valve is ours although it is a «клапан» (ADR 0122); a fire or air valve is not
const ourValve = /дросел|дроссел|damper|(зворотн|обратн)\S*[\s-]+клапан|клапан\S*[\s-]+(зворотн|обратн)|check\s+valve/iu;

// flexible duct is out of scope for v1 (CLAUDE.md): never read as a straight (ADR 0115)
const flexible = /гнучк|гибк|flex/i;

// an exhaust hood named without its code ЗнП / ЗнК (ADR 0149, replaced the cap of ADR 0079); the name wins over a code such as ПП
// at the start of a word, so «горизонтальний» is not a hood
const hood = /(?<!\p{L})(зонт|парасольк|hood)/iu;

const isHoodKind = (k: FittingKind | Family | undefined) => k === 'rectHood' || k === 'rectHoodRoundStub';

/** True when the code cell or the first word of the name is a hood code (ЗнП, ЗнК, RH, RHC). */
export function hasHoodCode(code: string | undefined, name: string | undefined): boolean {
  const first = name?.trim().split(/[\s,;()]+/)[0];
  return isHoodKind(code ? codeOf(code) : undefined) || isHoodKind(first ? codeOf(first) : undefined);
}

/** True when a row's hood kind comes from «зонт» in its name, not from a hood code: the import marks it «перевірте» (ADR 0149). */
export function hoodByName(code: string | undefined, name: string | undefined): boolean {
  return !!name && hood.test(name) && !hasHoodCode(code, name);
}

// Latin letters typed in place of their Cyrillic look-alikes (KB, ПO) in a code
const lookAlike: Record<string, string> = { A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', I: 'І', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х' };

/** The kind or family of one code, or undefined. */
function codeOf(token: string): FittingKind | Family | undefined {
  const t = token.trim().toUpperCase().replace(/[.:]$/, '');
  if (!t) return undefined;
  if (codes[t]) return codes[t];
  const cyr = [...t].map((c) => lookAlike[c] ?? c).join('');
  return codes[cyr];
}

const num = String.raw`(\d+(?:[.,]\d+)?)`;
// a diameter letter only at the start of a word («Д150», not the «д» ending «Переход 400»)
const sizeRe = new RegExp(String.raw`(?:(?<!\p{L})[ДдDdØø⌀Ф]\s*${num})|(?:${num}\s*[xXхХ×*]\s*${num})|(?:(?<=[ДдDdØø⌀Ф]\s*\d+(?:[.,]\d+)?\s*\/\s*)${num}(?![\d.,]*\s*[xXхХ×*]))`, 'gu');
const toNum = (s: string) => Number(s.replace(',', '.'));

/** Sizes, angle and length written in a name such as «КО 90 Д150», «ППК Д200/400х200», «550х350/500х300 l150мм». */
export function parseName(name: string, withTaps = true, hoodRow = false): NameParse {
  const sizes: NameSize[] = [];
  let rest = name;
  // the taps of an adapter or box (ADR 0139): «[N] врезк… [-] Д150 | 400х150h»; a name that starts with the tap word is a standalone tap
  // and keeps its size («Врезка Д150 в короб»); the count is a number of its own, never the end of a size («660х153 врезка»)
  let taps: NameParse['taps'];
  if (withTaps && /короб|адапт|adapt|box/iu.test(name) && !/^\s*(?:врез|вріз|tap)/iu.test(name)) {
    const tapRe = new RegExp(String.raw`(?:(?<=^|[\s,;(+])(?<![xXхХ×*]\s*)(\d+)\s*)?(?:врез|вріз|tap)\p{L}*\s*[-–—:]?\s*(?:[ДдDdØø⌀Ф]\s*${num}|${num}\s*[xXхХ×*]\s*${num}\s*[hHнН]?)`, 'giu');
    for (const m of name.matchAll(tapRe)) {
      const size: NameSize = m[2] !== undefined ? { d: toNum(m[2]) } : { w: toNum(m[3]), h: toNum(m[4]) };
      (taps ??= []).push({ size, count: m[1] !== undefined ? Number(m[1]) : 1 });
      rest = rest.replace(m[0], ' ');
    }
  }
  // a box written as three sizes («3010х95х220Н»): the longest is its length, the other two its cross-section (ADR 0115);
  // a hood («Зонт 810х350х300н») is its bottom A x B and then its height (ADR 0149)
  const box = new RegExp(String.raw`${num}\s*[xXхХ×*]\s*${num}\s*[xXхХ×*]\s*${num}`).exec(rest);
  let boxLength: number | undefined;
  if (box) {
    const v = [box[1], box[2], box[3]].map(toNum);
    const i = hoodRow || hood.test(name) || hasHoodCode(undefined, name) ? 2 : v.indexOf(Math.max(...v));
    boxLength = v[i];
    const [w, h] = v.filter((_, k) => k !== i);
    sizes.push({ w, h });
    rest = rest.replace(box[0], ' ');
  }
  const src = rest;
  for (const m of src.matchAll(sizeRe)) {
    if (m[1] !== undefined) sizes.push({ d: toNum(m[1]) });
    else if (m[2] !== undefined) sizes.push({ w: toNum(m[2]), h: toNum(m[3]) });
    // a bare number after a diameter and a slash is a second diameter («Д200/160»)
    else sizes.push({ d: toNum(m[4]) });
    rest = rest.replace(m[0], ' ');
  }
  const out: NameParse = { sizes };
  if (taps) out.taps = taps;
  if (/(щел|щіл|slot)\S*\s+(диффуз|дифуз|diffus)/iu.test(name)) out.openFace = true;
  if (boxLength !== undefined) out.length = boxLength;
  const parts = /(\d+)\s*(?:перемыч|перемич|перегород|partition)/iu.exec(rest);
  if (parts) { out.partitions = Number(parts[1]); rest = rest.replace(parts[0], ' '); }
  const length = new RegExp(String.raw`(?:^|[\s,(])[lLлЛ]\s*=?\s*${num}\s*(?:мм|mm)?`).exec(rest);
  if (length && out.length === undefined) { out.length = toNum(length[1]); rest = rest.replace(length[0], ' '); }
  const shift = new RegExp(String.raw`(?:подъ[её]м|підйом|підйому|смещени[ея]|зміщення|offset)\s*(?:на\s*)?=?\s*${num}`, 'iu').exec(rest);
  if (shift) { out.offset = toNum(shift[1]); rest = rest.replace(shift[0], ' '); }
  // an angle with its sign, or a bare common elbow angle («КО 90 Д150»); another bare number is a type or a count, not an angle
  const marked = new RegExp(String.raw`${num}\s*(?:°|град|deg)`).exec(rest);
  const bare = new RegExp(String.raw`(?:^|\s)(15|30|45|60|75|90)(?=\s|$)`).exec(rest);
  const a = marked ? toNum(marked[1]) : bare ? toNum(bare[1]) : undefined;
  if (a !== undefined && a > 0 && a <= 180) out.angle = a;
  return out;
}

const isRound = (s: NameSize | undefined) => s !== undefined && 'd' in s;

/** A family resolved to a kind by the shapes of the sizes (main end first, then the small end or the branch). */
function byShape(family: Family, sizes: NameSize[]): FittingKind | undefined {
  if (!sizes.length) return undefined;
  const main = sizes[0];
  const other = sizes[1];
  switch (family) {
    case 'straight': return isRound(main) ? 'roundStraight' : 'rectStraight';
    case 'elbow': return isRound(main) ? 'roundElbow' : 'rectElbow';
    case 'cap': return isRound(main) ? 'roundCap' : 'rectCap';
    case 'tap': return isRound(main) ? 'roundTap' : 'rectTap';
    case 'offset': return isRound(main) ? 'roundOffset' : 'rectOffset';
    case 'box': return isRound(main) ? undefined : 'rectBox';
    case 'damper': return isRound(main) ? 'roundDamper' : 'rectDamper';
    case 'checkValve': return isRound(main) ? 'roundCheckValve' : 'rectCheckValve';
    // a hood has a rect bottom: a round size beside it is the stub (ЗнК), rect sizes only are ЗнП; a round «зонт» alone is a round cap
    case 'hood':
      if (!sizes.some((s) => !isRound(s))) return 'roundCap';
      return sizes.some(isRound) ? 'rectHoodRoundStub' : 'rectHood';
    case 'reducer':
      if (!other) return undefined;
      if (isRound(main) && isRound(other)) return 'roundReducer';
      if (!isRound(main) && !isRound(other)) return 'rectReducer';
      return 'rectToRoundReducer';
    case 'tee':
      if (isRound(main)) return !other || isRound(other) ? 'roundTee' : 'roundTeeRectBranch';
      return !other || !isRound(other) ? 'rectTee' : 'rectTeeRoundBranch';
    case 'cross':
      if (isRound(main)) return !other || isRound(other) ? 'roundCross' : 'roundCrossRectBranches';
      return !other || !isRound(other) ? 'rectCross' : 'rectCrossRoundBranches';
  }
}

const isFamily = (k: FittingKind | Family): k is Family => !/^(round|rect)/.test(k);

/**
 * The kind of a row from its code cell and its name. The code cell wins; a bare family code (СНВ, Cap) or a word in
 * the name is resolved by the sizes. Undefined when nothing is recognised: the row is shown for a manual choice.
 */
export function recognizeKind(code: string | undefined, name: string | undefined, sizes: NameSize[]): FittingKind | undefined {
  const hoodCode = code ? codeOf(code) : undefined;
  if (hoodCode === 'rectHood' || hoodCode === 'rectHoodRoundStub') return hoodCode;
  if (name && hood.test(name)) return byShape('hood', sizes);
  if ((code && codeOf(code) === undefined && /^(ГВ|ГНВ)$/i.test(code.trim())) || (name && flexible.test(name))) return undefined;
  const fromCode = code ? codeOf(code) : undefined;
  if (fromCode && !isFamily(fromCode)) return fromCode;
  if (fromCode) return byShape(fromCode, sizes);
  if (!name) return undefined;
  // an adapter «под щелевой диффузор» is a box; a diffuser or grille alone is not ours (ADR 0115)
  const boxFirst = name.split(/[\s,;()]+/).slice(0, 4).some((t) => /^(короб|адаптер|адаптор|plenum|adapter)/.test(t.toLowerCase()));
  if (notOurs.test(name) && !boxFirst && !ourValve.test(name)) return undefined;
  // an adapter or box names its taps later («Адаптер ..., 2 врізки»): the first family word decides
  const tokens = name.split(/[\s,;()]+/).filter(Boolean);
  // the first token may be a code («КО 90 Д150»); a code anywhere else is too risky (a «ПП» inside a description)
  const first = tokens[0] && codeOf(tokens[0]);
  if (first) return isFamily(first) ? byShape(first, sizes) : first;
  // the family word comes early («Кругла заглушка», «Прямокутний на круглий перехід»); later words describe the part
  for (const t of tokens.slice(0, 4)) {
    const w = t.toLowerCase();
    const family = words.find(([re]) => re.test(w))?.[1];
    if (family) return byShape(family, sizes);
  }
  return undefined;
}
