// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/size-systems.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * SIZE SYSTEMS — what a feed's size text means, once, for everybody who reads it.
 *
 * ## Why this exists
 *
 * A catalogue's size column is free text and no two stores spell it alike:
 * One store writes "4 - M" (a numeric code in front of the letter), Under Armour
 * "SM / MD / LG", a shoe store "42,5" or "42 2/3", a children's store "6 Yaş"
 * or "74 cm", a home store "King Size" or "160x200". Three consumers need the
 * SAME answer to "which size is this and where does it sort":
 *
 *   - the product finder's size grid (a facet value, shown in natural order,
 *     matched against what a shopper picked);
 *   - the size advisor (a chart row's label must meet a feed row's size);
 *   - a product card's size chooser (`CardMediaService.sizeOptionsFor`).
 *
 * Until now the third had its own ordering (`compareSizes`, letters then
 * numbers) and the other two did not exist; two normalizers would disagree on
 * the first "4 - M", so this file is the only one. It has no dependency and no
 * DOM, so the widget, the app SDK (vendored) and the API all import it.
 *
 * ## What it does NOT do
 *
 * It never converts between systems. A UK 8 is not "an EU 42" — the table is
 * brand-specific — so a size keeps the system it was written in, and a chart
 * names the system it is written in. It never guesses a unit that the text
 * does not carry: a bare "42" is a NUMBER (shoe or garment, the caller knows
 * which through `hint`), a bare "6" is a number, not an age.
 */

export const SIZE_SYSTEMS = [
  'letter',
  'letter_cup',
  'numeric',
  'shoe_eu',
  'shoe_uk',
  'shoe_us',
  'age',
  'height_cm',
  'dimensions',
  'bed',
  'one_size',
  'text',
] as const;

export type SizeSystem = (typeof SIZE_SYSTEMS)[number];

/**
 * How systems order against each other when a list mixes them. Letters come
 * before numbers (a "M" is never "after 42"), numbers of every spelling sit
 * together on one axis (a shoe "42,5" sorts between a garment "42" and "44"),
 * and what cannot be ranked goes last, alphabetically.
 */
const FAMILY_ORDER: Readonly<Record<SizeSystem, number>> = {
  letter: 0,
  // A sports bra's "M A-C" sits right after its "M": the rank places the cup between two letters.
  letter_cup: 0,
  age: 1,
  height_cm: 2,
  numeric: 3,
  shoe_eu: 3,
  shoe_uk: 3,
  shoe_us: 3,
  dimensions: 4,
  bed: 5,
  one_size: 6,
  text: 7,
};

export interface NormalizedSize {
  system: SizeSystem;
  /**
   * The canonical spelling and the facet VALUE: "M", "42.5", "6Y", "9M",
   * "74cm", "160x200", "KING", "UK8", "ONE_SIZE". Stable across feeds, so two
   * stores writing "4 - M" and "Medium" produce the same key.
   */
  key: string;
  /** What to draw when nothing language-specific is needed (the key, except for free text). */
  label: string;
  /** The numeric reading (months for an age, cm for a height, area for dimensions), or null. */
  value: number | null;
  /** Position within the family; larger is later. */
  rank: number;
}

export interface NormalizeSizeOptions {
  /**
   * What the caller knows about the column. A bare integer is a shoe size on a
   * shoe catalogue and a garment size on an apparel one; only the store (the
   * facet's setup) can say.
   */
  system?: SizeSystem;
}

// --- letter sizes -----------------------------------------------------------

const LETTER_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'] as const;

const LETTER_ALIASES: Readonly<Record<string, (typeof LETTER_ORDER)[number]>> = {
  XXS: 'XXS',
  '2XS': 'XXS',
  XS: 'XS',
  XSM: 'XS',
  XSMALL: 'XS',
  'X-SMALL': 'XS',
  'EXTRA SMALL': 'XS',
  S: 'S',
  SM: 'S',
  SMALL: 'S',
  M: 'M',
  MD: 'M',
  MED: 'M',
  MEDIUM: 'M',
  L: 'L',
  LG: 'L',
  LRG: 'L',
  LARGE: 'L',
  XL: 'XL',
  XLG: 'XL',
  XLARGE: 'XL',
  'X-LARGE': 'XL',
  'EXTRA LARGE': 'XL',
  XXL: 'XXL',
  '2XL': 'XXL',
  XXLG: 'XXL',
  '2XLG': 'XXL',
  'XX-LARGE': 'XXL',
  XXXL: '3XL',
  '3XL': '3XL',
  XXXLG: '3XL',
  '3XLG': '3XL',
  XXXXL: '4XL',
  '4XL': '4XL',
  '4XLG': '4XL',
  XXXXXL: '5XL',
  '5XL': '5XL',
  '6XL': '6XL',
};

function letterIndex(token: string): number {
  const canonical = LETTER_ALIASES[token];
  return canonical ? LETTER_ORDER.indexOf(canonical) : -1;
}

function letterSize(index: number): NormalizedSize {
  const key = LETTER_ORDER[index] ?? '';
  return { system: 'letter', key, label: key, value: null, rank: index * 10 };
}

/**
 * A letter with a cup range — a sports bra's "M A-C", "XS D-DD", "L (C/D)": Under Armour sells its bras this way.
 * Read as free text it sorted after every letter ("XXL, L A-C, M A-C, S A-C…") and split no group. The key is
 * `<letter> <cup>-<cup>`; the rank puts it right after its own letter (`M` 30, `M A-C` 31.0, `M D-DD` 31.3).
 */
const CUP = /^([A-Z0-9]{1,5})\s*\(?\s*([A-H]{1,2})(?:\s*[-/]\s*([A-H]{1,2}))?\s*\)?$/;

function cupOrdinal(cup: string): number {
  return (cup.charCodeAt(0) - 65) + (cup.length - 1) * 0.5;
}

function letterCupSize(text: string): NormalizedSize | null {
  const match = CUP.exec(text);
  if (!match || !/\s|\(/.test(text)) return null;
  const index = letterIndex(match[1] ?? '');
  if (index === -1) return null;
  const from = match[2] ?? '';
  const to = match[3];
  if (to !== undefined && cupOrdinal(to) <= cupOrdinal(from)) return null;
  const key = `${LETTER_ORDER[index]} ${to === undefined ? from : `${from}-${to}`}`;
  return { system: 'letter_cup', key, label: key, value: null, rank: index * 10 + 1 + cupOrdinal(from) / 10 };
}

// --- helpers ----------------------------------------------------------------

/** Fold the text a shopper or a feed writes into one comparable spelling. */
function clean(raw: string): string {
  return raw
    .replace(/[   ]/g, ' ')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Upper-case with the Turkish dotted/dotless i folded, so "yaş", "YAŞ" and "yas" compare equal. */
function fold(text: string): string {
  return text
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/gi, 'l')
    .toUpperCase();
}

const FRACTIONS: Readonly<Record<string, number>> = {
  '1/2': 0.5,
  '1/3': 1 / 3,
  '2/3': 2 / 3,
  '1/4': 0.25,
  '3/4': 0.75,
  '½': 0.5,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 0.25,
  '¾': 0.75,
};

/** "42", "42,5", "42.5", "42 1/2", "42 2/3", "42⅔" → 42, 42.5, 42.5, 42.5, 42.67, 42.67 — or null. */
function parseNumber(text: string): number | null {
  const t = text.trim();
  let match = /^(\d{1,3})(?:\s+(1\/2|1\/3|2\/3|1\/4|3\/4)|\s*([½⅓⅔¼¾]))$/.exec(t);
  if (match) {
    return Number(match[1]) + (FRACTIONS[match[2] ?? match[3] ?? ''] ?? 0);
  }
  match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(t);
  if (match) {
    return Number(match[2] === undefined ? match[1] : `${match[1]}.${match[2]}`);
  }
  return null;
}

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function numberKey(value: number): string {
  const rounded = roundTo(value, 2);
  return String(rounded);
}

function isFractional(value: number): boolean {
  return Math.abs(value - Math.round(value)) > 1e-9;
}

// --- one-size and bed words -------------------------------------------------

const ONE_SIZE_WORDS = new Set([
  'STANDART',
  'STANDARD',
  'STD',
  'TEK EBAT',
  'TEK BEDEN',
  'TEK',
  'ONE SIZE',
  'ONESIZE',
  'OS',
  'U',
  'UNIVERSAL',
  'UNI',
  'STANDARDOWY',
  'UNIWERSALNY',
  'TEK OLCU',
  'STD.',
]);

/** The one-size words as a list (upper case, as `ONE_SIZE_WORDS` keeps them), for a reader that asks the database the same question. */
export const ONE_SIZE_WORD_LIST: readonly string[] = [...ONE_SIZE_WORDS];

const BED_WORDS: Readonly<Record<string, { key: string; rank: number }>> = {
  'TEK KISILIK': { key: 'SINGLE', rank: 1 },
  'TEK KISI': { key: 'SINGLE', rank: 1 },
  SINGLE: { key: 'SINGLE', rank: 1 },
  'SINGLE SIZE': { key: 'SINGLE', rank: 1 },
  JEDNOOSOBOWE: { key: 'SINGLE', rank: 1 },
  'CIFT KISILIK': { key: 'DOUBLE', rank: 2 },
  'CIFT KISI': { key: 'DOUBLE', rank: 2 },
  DOUBLE: { key: 'DOUBLE', rank: 2 },
  'DOUBLE SIZE': { key: 'DOUBLE', rank: 2 },
  DWUOSOBOWE: { key: 'DOUBLE', rank: 2 },
  QUEEN: { key: 'QUEEN', rank: 3 },
  'QUEEN SIZE': { key: 'QUEEN', rank: 3 },
  KING: { key: 'KING', rank: 4 },
  'KING SIZE': { key: 'KING', rank: 4 },
  'SUPER KING': { key: 'SUPER_KING', rank: 5 },
  'SUPER KING SIZE': { key: 'SUPER_KING', rank: 5 },
};

// --- the normalizer ---------------------------------------------------------

const FRACTION_TAIL = '(?:\\s+(?:1\\/2|1\\/3|2\\/3|1\\/4|3\\/4)|\\s*[½⅓⅔¼¾])?';

/**
 * Read one size text. Returns null for an empty value only — anything else is
 * a size of SOME system (`text` when nothing recognizes it), so a caller never
 * loses a value it was given.
 */
export function normalizeSize(raw: unknown, options: NormalizeSizeOptions = {}): NormalizedSize | null {
  if (raw === null || raw === undefined) return null;
  const original = clean(typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw : '');
  if (!original) return null;

  const text = fold(original);

  // Shoe prefixes and suffixes: "EU 42,5", "42.5 EU", "UK 8", "US 9½", "EUR 40".
  {
    const prefixed = new RegExp(`^(EU|EUR|UK|US)\\s*[:.]?\\s*(\\d{1,3}(?:[.,]\\d{1,2})?${FRACTION_TAIL})$`).exec(text);
    const suffixed = new RegExp(`^(\\d{1,3}(?:[.,]\\d{1,2})?${FRACTION_TAIL})\\s*(EU|EUR|UK|US)$`).exec(text);
    const hit = prefixed ?? (suffixed ? [suffixed[0], suffixed[2], suffixed[1]] : null);
    if (hit) {
      const value = parseNumber(hit[2] ?? '');
      if (value !== null) {
        const region = hit[1] === 'EUR' ? 'EU' : hit[1];
        const system = region === 'EU' ? 'shoe_eu' : region === 'UK' ? 'shoe_uk' : 'shoe_us';
        const key = system === 'shoe_eu' ? numberKey(value) : `${region}${numberKey(value)}`;
        return { system, key, label: key, value, rank: value };
      }
    }
  }

  // "4 - M": a numeric code in front of a letter size (a fashion store). "M (4)" too.
  {
    const coded = /^\d{1,2}\s*-\s*([A-Z0-9][A-Z0-9 -]*)$/.exec(text);
    if (coded && letterIndex((coded[1] ?? '').trim()) !== -1) {
      return letterSize(letterIndex((coded[1] ?? '').trim()));
    }
    const trailing = /^([A-Z0-9][A-Z0-9 -]*)\s*\(\s*\d{1,2}\s*\)$/.exec(text);
    if (trailing && letterIndex((trailing[1] ?? '').trim()) !== -1) {
      return letterSize(letterIndex((trailing[1] ?? '').trim()));
    }
  }

  // Ages: "6 Yaş", "6-7 Yaş", "6Y", "6 years", "12 Ay", "9M", "9 mies.".
  {
    const years = /^(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*(?:YAS|YASINDA|Y|YR|YRS|YEAR|YEARS|LAT|LATA)\.?$/.exec(text);
    if (years) {
      const from = Number(years[1]);
      const to = years[2] === undefined ? from : Number(years[2]);
      if (to >= from && to <= 18) {
        const key = to === from ? `${from}Y` : `${from}-${to}Y`;
        const value = from * 12;
        return { system: 'age', key, label: key, value, rank: ((from + to) / 2) * 12 };
      }
    }
    const months = /^(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*(?:AY|AYLIK|M|MO|MOS|MONTH|MONTHS|MIES|MIESIECY)\.?$/.exec(text);
    if (months) {
      const from = Number(months[1]);
      const to = months[2] === undefined ? from : Number(months[2]);
      if (to >= from && to <= 36) {
        const key = to === from ? `${from}M` : `${from}-${to}M`;
        return { system: 'age', key, label: key, value: from, rank: (from + to) / 2 };
      }
    }
  }

  // Heights: "74 cm", "74cm", "74-80 cm".
  {
    const height = /^(\d{2,3})(?:\s*-\s*(\d{2,3}))?\s*CM$/.exec(text);
    if (height) {
      const from = Number(height[1]);
      const to = height[2] === undefined ? from : Number(height[2]);
      if (to >= from && (to <= 230 || from <= 230)) {
        const key = to === from ? `${from}cm` : `${from}-${to}cm`;
        return { system: 'height_cm', key, label: key, value: from, rank: (from + to) / 2 };
      }
    }
  }

  // Dimensions: "160x200", "45 x 45 cm", "160*200".
  {
    const dims = /^(\d{1,4}(?:[.,]\d)?)\s*[X*×]\s*(\d{1,4}(?:[.,]\d)?)(?:\s*[X*×]\s*(\d{1,4}(?:[.,]\d)?))?\s*(?:CM|MM|M)?$/.exec(text);
    if (dims) {
      const parts = [dims[1], dims[2], dims[3]]
        .filter((part): part is string => part !== undefined)
        .map((part) => Number(part.replace(',', '.')));
      const key = parts.map((part) => numberKey(part)).join('x');
      return { system: 'dimensions', key, label: key, value: parts.reduce((area, part) => area * part, 1), rank: parts.reduce((area, part) => area * part, 1) };
    }
  }

  // Bed sizes by name, and one-size words. A KEY this file wrote (`ONE_SIZE`, `SUPER_KING`) is read back
  // as the same size: the facet index stores the key and every reader normalizes the stored value again.
  {
    const spoken = text.replace(/_/g, ' ');
    const bed = BED_WORDS[spoken];
    if (bed) {
      return { system: 'bed', key: bed.key, label: bed.key, value: null, rank: bed.rank };
    }
    if (ONE_SIZE_WORDS.has(spoken)) {
      return { system: 'one_size', key: 'ONE_SIZE', label: 'ONE_SIZE', value: null, rank: 0 };
    }
  }

  // Letters, including a combined "S/M" or "M-L" (a size that fits two steps).
  {
    const single = letterIndex(text);
    if (single !== -1) {
      return letterSize(single);
    }
    const pair = /^([A-Z0-9]{1,5})\s*[/-]\s*([A-Z0-9]{1,5})$/.exec(text);
    if (pair) {
      const a = letterIndex(pair[1] ?? '');
      const b = letterIndex(pair[2] ?? '');
      if (a !== -1 && b !== -1 && b > a) {
        const key = `${LETTER_ORDER[a]}/${LETTER_ORDER[b]}`;
        return { system: 'letter', key, label: key, value: null, rank: ((a + b) / 2) * 10 };
      }
    }
    const cup = letterCupSize(text);
    if (cup) return cup;
  }

  // Numbers. A fraction or a decimal can only be a shoe size; a bare integer is
  // whatever the caller says, else a plain number. A range "38-40" is a number
  // range of the same kind.
  {
    const value = parseNumber(text);
    if (value !== null) {
      const system: SizeSystem = options.system && FAMILY_ORDER[options.system] === FAMILY_ORDER.numeric
        ? options.system
        : isFractional(value)
          ? 'shoe_eu'
          : 'numeric';
      const key = numberKey(value);
      return { system, key, label: key, value, rank: value };
    }
    const range = /^(\d{2,3})\s*[-/]\s*(\d{2,3})$/.exec(text);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2]);
      if (to > from) {
        const system: SizeSystem = options.system && FAMILY_ORDER[options.system] === FAMILY_ORDER.numeric ? options.system : 'numeric';
        const key = `${from}-${to}`;
        return { system, key, label: key, value: from, rank: (from + to) / 2 };
      }
    }
  }

  // Nothing recognised: keep the text, drawn as written.
  return { system: 'text', key: original.slice(0, 80), label: original.slice(0, 80), value: null, rank: Number.POSITIVE_INFINITY };
}

/**
 * Order two normalized sizes: by family, then rank, then text. Total and
 * stable, so a mixed list always sorts the same way.
 */
export function compareNormalizedSizes(a: NormalizedSize, b: NormalizedSize): number {
  const family = FAMILY_ORDER[a.system] - FAMILY_ORDER[b.system];
  if (family !== 0) return family;
  if (a.rank !== b.rank && Number.isFinite(a.rank) && Number.isFinite(b.rank)) return a.rank - b.rank;
  return a.key.localeCompare(b.key, 'tr');
}

/** Order two raw size texts the way a shopper expects (S, M, L, XL; 38, 38.5, 40). */
export function compareSizes(a: string, b: string): number {
  const na = normalizeSize(a);
  const nb = normalizeSize(b);
  if (!na || !nb) return na ? -1 : nb ? 1 : 0;
  return compareNormalizedSizes(na, nb);
}

/** A copy of `sizes`, in wearing order. */
export function sortSizes<T extends string>(sizes: readonly T[]): T[] {
  return [...sizes].sort(compareSizes);
}

// --- display ----------------------------------------------------------------

const AGE_WORDS: Readonly<Record<string, { year: string; month: string }>> = {
  tr: { year: 'Yaş', month: 'Ay' },
  en: { year: 'yrs', month: 'mo' },
  pl: { year: 'lat', month: 'mies.' },
};

/**
 * What to draw for a size in a language. Letters, numbers, dimensions and bed
 * names are the same everywhere; an age carries a unit word and a bed or
 * one-size key a translated name. Other languages fall back to English.
 */
export function formatSizeLabel(size: NormalizedSize, lang = 'en'): string {
  const base = lang.toLowerCase().split('-')[0] ?? 'en';
  if (size.system === 'age') {
    const words = AGE_WORDS[base] ?? AGE_WORDS.en!;
    const isMonths = size.key.endsWith('M');
    return `${size.key.slice(0, -1)} ${isMonths ? words.month : words.year}`;
  }
  if (size.system === 'height_cm') {
    return size.key.replace(/cm$/, ' cm');
  }
  if (size.system === 'one_size') {
    return base === 'tr' ? 'Tek beden' : base === 'pl' ? 'Uniwersalny' : 'One size';
  }
  if (size.system === 'bed') {
    const names: Record<string, Record<string, string>> = {
      tr: { SINGLE: 'Tek kişilik', DOUBLE: 'Çift kişilik', QUEEN: 'Queen', KING: 'King', SUPER_KING: 'Süper king' },
      en: { SINGLE: 'Single', DOUBLE: 'Double', QUEEN: 'Queen', KING: 'King', SUPER_KING: 'Super king' },
      pl: { SINGLE: 'Pojedyncze', DOUBLE: 'Podwójne', QUEEN: 'Queen', KING: 'King', SUPER_KING: 'Super king' },
    };
    return (names[base] ?? names.en!)[size.key] ?? size.key;
  }
  return size.label;
}

/**
 * The KINDS of size a grid must not mix: a garment's letter, a plain number, a shoe's number, an age,
 * a height, a measurement, a bed. A catalogue whose branch spans a store's whole range (clothes and
 * shoes and children's wear) holds several, and one grid of "XS … XL, 26 … 41, ONE_SIZE" tells the
 * shopper nothing about which row is theirs — the finder draws one labelled group per kind.
 * A one-size or free-text value is `other`.
 */
export const SIZE_GROUPS = ['letter', 'cup', 'number', 'shoe', 'age', 'height', 'dimensions', 'bed', 'other'] as const;
export type SizeGroup = (typeof SIZE_GROUPS)[number];

const GROUP_OF_SYSTEM: Readonly<Record<SizeSystem, SizeGroup>> = {
  letter: 'letter',
  letter_cup: 'cup',
  numeric: 'number',
  shoe_eu: 'shoe',
  shoe_uk: 'shoe',
  shoe_us: 'shoe',
  age: 'age',
  height_cm: 'height',
  dimensions: 'dimensions',
  bed: 'bed',
  one_size: 'other',
  text: 'other',
};

export function sizeGroupOf(size: Pick<NormalizedSize, 'system'>): SizeGroup {
  return GROUP_OF_SYSTEM[size.system];
}

/**
 * The kind of each size in ONE grid, read together. A bare whole number is a garment's number on its own, but a
 * grid that also holds EU shoe half sizes ("35.5 … 47.5") is a shoe grid: its "36 … 47" are the same shoes. Read one
 * by one they split into "Shoe sizes" and "Numeric sizes" (Under Armour's women's running shoes, 2026-12-12). A whole
 * number joins the shoes only inside the shoe sizes' own span (one size either side), so a waist "30" beside
 * "40.5 … 45" stays a number. A caller that knows the column (`options.system`) needs none of this.
 */
export function sizeGroupsByValue(values: readonly string[], options: NormalizeSizeOptions = {}): SizeGroup[] {
  const sizes = values.map((value) => normalizeSize(value, options));
  const shoe = sizes.filter((size): size is NormalizedSize => size?.system === 'shoe_eu' && size.value !== null).map((size) => size.value as number);
  const low = shoe.length > 0 ? Math.min(...shoe) - 1 : Number.POSITIVE_INFINITY;
  const high = shoe.length > 0 ? Math.max(...shoe) + 1 : Number.NEGATIVE_INFINITY;
  return sizes.map((size) => {
    if (!size) return 'other';
    if (size.system === 'numeric' && size.value !== null && size.value >= low && size.value <= high) return 'shoe';
    return sizeGroupOf(size);
  });
}

/**
 * The kinds a list of size texts spans, in grid order (read as one grid, `sizeGroupsByValue`). One entry is a clean
 * grid; more is a mixed one (`mixed_size_systems` in the health report). `other` alone never counts as a second kind:
 * a one-size row beside letters is ordinary.
 */
export function sizeGroupsOf(values: readonly string[], options: NormalizeSizeOptions = {}): SizeGroup[] {
  const seen = new Set<SizeGroup>(sizeGroupsByValue(values, options));
  return SIZE_GROUPS.filter((group) => seen.has(group));
}

export function isSizeSystem(value: unknown): value is SizeSystem {
  return typeof value === 'string' && (SIZE_SYSTEMS as readonly string[]).includes(value);
}
