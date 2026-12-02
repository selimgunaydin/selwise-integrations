// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/delivery.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The delivery promise — ONE definition.
 *
 * "Order before 14:00, ships today" is a sentence about the STORE's calendar:
 * when its warehouse stops, which days it works, which days it is shut, and how
 * long the carrier takes. This file turns that calendar and a moment into the
 * facts a surface needs — does an order placed now leave today, how long is left
 * to make it, which day it leaves, and the window it is expected to arrive in —
 * and nothing else. Selwise does not DRAW delivery: a countdown campaign, a card
 * and an AI-designed bar read these facts through the `{delivery.*}`
 * placeholders (`dynamic-content.ts`) and the `fastDelivery` card flag.
 *
 * ## The rules
 *
 *  - The calendar is the CHANNEL's (`sites.delivery_calendar_json`), in the
 *    store's time zone. Every shopper, wherever they are, reads the same
 *    remaining time: nothing here fakes urgency per visitor.
 *  - A day ships when it is a working day and not a holiday.
 *  - An order placed on a shipping day BEFORE the cutoff leaves that day; one
 *    placed after it, or on a day the store is shut, leaves on the next shipping
 *    day. A product's preparation time (`shipDays`) pushes that by whole
 *    shipping days.
 *  - The countdown always counts to the cutoff of the day the order would leave
 *    (`cutoffAt`) — so on a Saturday it counts to Monday's cutoff, which is
 *    exactly the window in which an order still leaves on Monday.
 *  - The estimate is the ship day plus the channel's transit range, counted in
 *    the same working days (holidays skipped).
 *
 * The calendar day arithmetic is done on CIVIL dates (`YYYY-MM-DD`, days since
 * the epoch), never on a 24-hour millisecond step, so a daylight-saving change
 * in the store's zone cannot move a day; only the cutoff's instant is zone
 * work, through `wallClockToInstant`.
 *
 * The cutoff-time primitives (`CUTOFF_TIME_ZONES`, `parseDailyCutoff`,
 * `nextDailyCutoff`) live HERE and `dynamic-content.ts` re-exports them: the
 * daily-cutoff countdown and the calendar's next cutoff are one core, not two
 * copies that drift.
 *
 * Pure: no clock (callers pass `now`), no DOM. The SDK vendors this file
 * (`scripts/sync-vendored-page-targeting.js`). A subpath of its own — import
 *   `@selwise/widget-contract/delivery`
 * — never the barrel.
 */

import { instantToWallClock, wallClockToInstant, CAMPAIGN_SCHEDULE_TIMEZONE } from './campaign-schedule.js';
import { shopperString, SHOPPER_STRING_LOCALES } from './shopper-strings.js';

// ===========================================
// CUTOFF PRIMITIVES — shared with the daily-cutoff countdown
// ===========================================

/**
 * The store time zones the builder offers; the first is the default.
 *
 * ONE list for the delivery calendar, the daily-cutoff countdown and the API's
 * validators. It is the IANA zones of every market a merchant here sells to:
 * Türkiye first, all of Europe (the EU, the Balkans, the Baltics, the CIS
 * west), the Caucasus and Central Asia, the Gulf and the Levant, North Africa
 * and the Americas' main zones, plus UTC. Ordered by region, not alphabetically,
 * so the picker reads as a map. A zone's name is never translated: it is what
 * the merchant's own system calls it.
 */
export const CUTOFF_TIME_ZONES = [
  'Europe/Istanbul',
  // Western and central Europe.
  'Europe/London',
  'Europe/Dublin',
  'Europe/Lisbon',
  'Atlantic/Reykjavik',
  'Europe/Madrid',
  'Europe/Paris',
  'Europe/Brussels',
  'Europe/Amsterdam',
  'Europe/Luxembourg',
  'Europe/Berlin',
  'Europe/Zurich',
  'Europe/Vienna',
  'Europe/Rome',
  'Europe/Malta',
  'Europe/Copenhagen',
  'Europe/Oslo',
  'Europe/Stockholm',
  'Europe/Helsinki',
  // Central and eastern Europe, the Balkans, the Baltics.
  'Europe/Warsaw',
  'Europe/Prague',
  'Europe/Bratislava',
  'Europe/Budapest',
  'Europe/Ljubljana',
  'Europe/Zagreb',
  'Europe/Sarajevo',
  'Europe/Belgrade',
  'Europe/Podgorica',
  'Europe/Skopje',
  'Europe/Tirane',
  'Europe/Sofia',
  'Europe/Bucharest',
  'Europe/Chisinau',
  'Europe/Athens',
  'Europe/Vilnius',
  'Europe/Riga',
  'Europe/Tallinn',
  'Europe/Kiev',
  'Europe/Minsk',
  'Europe/Moscow',
  'Asia/Nicosia',
  // Caucasus and Central Asia.
  'Asia/Baku',
  'Asia/Tbilisi',
  'Asia/Yerevan',
  'Asia/Almaty',
  'Asia/Tashkent',
  // The Gulf, the Levant and Iran.
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Qatar',
  'Asia/Kuwait',
  'Asia/Bahrain',
  'Asia/Muscat',
  'Asia/Baghdad',
  'Asia/Amman',
  'Asia/Beirut',
  'Asia/Jerusalem',
  'Asia/Tehran',
  // Africa.
  'Africa/Cairo',
  'Africa/Casablanca',
  'Africa/Tunis',
  'Africa/Algiers',
  'Africa/Lagos',
  'Africa/Johannesburg',
  // The Americas.
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Mexico_City',
  'America/Sao_Paulo',
  'UTC',
] as const;

const HH_MM = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** `'14:00'` → minutes after midnight, or null for anything else. */
export function parseDailyCutoff(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = HH_MM.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

// ===========================================
// CIVIL DATES — days, with no zone and no clock
// ===========================================

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Days since 1970-01-01 of a `YYYY-MM-DD` that is a real date, or null. */
function civilDay(date: string): number | null {
  const match = ISO_DATE.exec(date);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return Math.round(ms / DAY_MS);
}

function civilString(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** ISO weekday of a civil day: Monday 1 … Sunday 7 (1970-01-01 was a Thursday). */
function isoWeekday(day: number): number {
  return ((((day + 3) % 7) + 7) % 7) + 1;
}

// ===========================================
// THE CALENDAR
// ===========================================

/** How many shipping days a promise looks ahead before it gives up (a calendar that is all holidays). */
const SEARCH_HORIZON_DAYS = 400;

export const DELIVERY_HOLIDAYS_MAX = 150;
export const DELIVERY_EARLY_CUTOFFS_MAX = 50;
export const DELIVERY_TRANSIT_MAX_DAYS = 30;
export const DELIVERY_FAST_MAX_DAYS = 30;
export const DEFAULT_DELIVERY_CUTOFF = '14:00';
export const DEFAULT_DELIVERY_WORKING_DAYS: readonly number[] = [1, 2, 3, 4, 5];
export const DEFAULT_DELIVERY_TRANSIT = { min: 1, max: 3 } as const;
export const DEFAULT_FAST_DELIVERY_MAX_DAYS = 1;

/**
 * A channel's delivery calendar (`sites.delivery_calendar_json`), as every
 * reader sees it — through `normalizeDeliveryCalendar`, never as stored.
 */
export interface DeliveryCalendar {
  /** `HH:MM` on the store's clock: orders up to this time ship the same day. */
  cutoff: string;
  /** One of `CUTOFF_TIME_ZONES`. */
  timeZone: string;
  /** ISO weekdays the warehouse ships on and the carrier delivers on: Monday 1 … Sunday 7, ascending. */
  workingDays: number[];
  /** `YYYY-MM-DD` days nothing ships or arrives (public holidays, the warehouse's closures), ascending. */
  holidays: string[];
  /**
   * Days the warehouse closes EARLY (a half-day eve): on that civil day the cutoff is this time
   * instead of `cutoff`. Ascending by date, one per date; a day need not be a working day (a
   * holiday wins over it). Empty when there are none.
   */
  earlyCutoffs: Array<{ date: string; cutoff: string }>;
  /** The carrier's range after the ship day, in working days. `min` ≤ `max`. */
  transitMinDays: number;
  transitMaxDays: number;
  /**
   * A product whose preparation time (`products.ship_days`) is at most this many
   * days is "fast delivery" (`isFastDelivery`). Null: the channel names no
   * threshold, so no product is called fast.
   */
  fastDeliveryMaxDays: number | null;
}

export type DeliveryCalendarIssue =
  | 'shape'
  | 'cutoff'
  | 'timeZone'
  | 'workingDays'
  | 'holidays'
  | 'earlyCutoffs'
  | 'transit'
  | 'fastDelivery';

export type DeliveryCalendarVerdict =
  | { ok: true; value: DeliveryCalendar }
  | { ok: false; issue: DeliveryCalendarIssue };

function wholeNumber(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return null;
  return value;
}

function normalizedCutoff(value: unknown): string | null {
  const minutes = parseDailyCutoff(value);
  if (minutes === null) return null;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * The strict reader, for a WRITE: the calendar a merchant typed, or the first
 * thing wrong with it. The API refuses on the issue and the dashboard shows it
 * beside the field, so the two can never disagree about what is valid.
 */
export function validateDeliveryCalendar(raw: unknown): DeliveryCalendarVerdict {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, issue: 'shape' };
  const record = raw as Record<string, unknown>;

  const cutoff = normalizedCutoff(record.cutoff);
  if (cutoff === null) return { ok: false, issue: 'cutoff' };

  const timeZone = record.timeZone;
  if (typeof timeZone !== 'string' || !(CUTOFF_TIME_ZONES as readonly string[]).includes(timeZone)) {
    return { ok: false, issue: 'timeZone' };
  }

  const days = record.workingDays;
  if (!Array.isArray(days) || days.length === 0) return { ok: false, issue: 'workingDays' };
  const workingDays = new Set<number>();
  for (const day of days) {
    const valid = wholeNumber(day, 1, 7);
    if (valid === null) return { ok: false, issue: 'workingDays' };
    workingDays.add(valid);
  }

  const rawHolidays = record.holidays === undefined || record.holidays === null ? [] : record.holidays;
  if (!Array.isArray(rawHolidays) || rawHolidays.length > DELIVERY_HOLIDAYS_MAX) {
    return { ok: false, issue: 'holidays' };
  }
  const holidays = new Set<string>();
  for (const day of rawHolidays) {
    if (typeof day !== 'string' || civilDay(day) === null) return { ok: false, issue: 'holidays' };
    holidays.add(day);
  }

  const rawEarly = record.earlyCutoffs === undefined || record.earlyCutoffs === null ? [] : record.earlyCutoffs;
  if (!Array.isArray(rawEarly) || rawEarly.length > DELIVERY_EARLY_CUTOFFS_MAX) {
    return { ok: false, issue: 'earlyCutoffs' };
  }
  const early = new Map<string, string>();
  for (const entry of rawEarly) {
    const item = entry as { date?: unknown; cutoff?: unknown } | null;
    const earlyCutoff = item && typeof item === 'object' ? normalizedCutoff(item.cutoff) : null;
    if (!item || typeof item.date !== 'string' || civilDay(item.date) === null || earlyCutoff === null || early.has(item.date)) {
      return { ok: false, issue: 'earlyCutoffs' };
    }
    early.set(item.date, earlyCutoff);
  }

  const transitMin = wholeNumber(record.transitMinDays, 0, DELIVERY_TRANSIT_MAX_DAYS);
  const transitMax = wholeNumber(record.transitMaxDays, 0, DELIVERY_TRANSIT_MAX_DAYS);
  if (transitMin === null || transitMax === null || transitMin > transitMax) return { ok: false, issue: 'transit' };

  let fast: number | null = null;
  if (record.fastDeliveryMaxDays !== undefined && record.fastDeliveryMaxDays !== null) {
    fast = wholeNumber(record.fastDeliveryMaxDays, 0, DELIVERY_FAST_MAX_DAYS);
    if (fast === null) return { ok: false, issue: 'fastDelivery' };
  }

  return {
    ok: true,
    value: {
      cutoff,
      timeZone,
      workingDays: [...workingDays].sort((a, b) => a - b),
      holidays: [...holidays].sort(),
      earlyCutoffs: [...early.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, cutoff]) => ({ date, cutoff })),
      transitMinDays: transitMin,
      transitMaxDays: transitMax,
      fastDeliveryMaxDays: fast,
    },
  };
}

/**
 * The tolerant reader, for everything that READS a stored or delivered
 * calendar: the calendar, or null when it cannot be honoured (no cutoff the
 * clock can read, no working day). A row written by an older shape never
 * reaches a surface as a guess.
 */
export function normalizeDeliveryCalendar(raw: unknown): DeliveryCalendar | null {
  const verdict = validateDeliveryCalendar(raw);
  return verdict.ok ? verdict.value : null;
}

/** The calendar a merchant starts from when they switch delivery on. */
export function defaultDeliveryCalendar(): DeliveryCalendar {
  return {
    cutoff: DEFAULT_DELIVERY_CUTOFF,
    timeZone: CAMPAIGN_SCHEDULE_TIMEZONE,
    workingDays: [...DEFAULT_DELIVERY_WORKING_DAYS],
    holidays: [],
    earlyCutoffs: [],
    transitMinDays: DEFAULT_DELIVERY_TRANSIT.min,
    transitMaxDays: DEFAULT_DELIVERY_TRANSIT.max,
    fastDeliveryMaxDays: DEFAULT_FAST_DELIVERY_MAX_DAYS,
  };
}

// ===========================================
// THE PROMISE
// ===========================================

/** What the promise needs to know about one product. */
export interface DeliveryProduct {
  /** The product's preparation time in days (`products.ship_days`); absent or null reads as 0. */
  shipDays?: number | null;
}

export interface DeliveryPromise {
  /** The civil day (`YYYY-MM-DD`, store zone) an order placed now leaves. */
  shipDate: string;
  /** True when that day is today. */
  shipsToday: boolean;
  /** Civil days from today (store zone) to the ship day: 0 today, 1 tomorrow. */
  shipDayOffset: number;
  /** The ship day's ISO weekday, Monday 1 … Sunday 7. */
  shipWeekday: number;
  /** The instant the order window for that ship day closes (epoch ms): the cutoff on the ship day's base day. */
  cutoffAt: number;
  /** `cutoffAt - now`; always above zero. */
  remainingMs: number;
  /** The expected arrival window, civil days, `from` ≤ `to`. */
  estimate: { from: string; to: string };
}

/** Whether a day is one the store ships on. */
function shipsOn(calendar: DeliveryCalendar, holidays: ReadonlySet<string>, day: number): boolean {
  return calendar.workingDays.includes(isoWeekday(day)) && !holidays.has(civilString(day));
}

/** `count` shipping days after `day` (`count` 0 is `day` itself, which must ship — callers pass a shipping day). */
function addShippingDays(
  calendar: DeliveryCalendar,
  holidays: ReadonlySet<string>,
  day: number,
  count: number,
): number | null {
  let current = day;
  let left = count;
  for (let step = 0; left > 0 && step < SEARCH_HORIZON_DAYS; step += 1) {
    current += 1;
    if (shipsOn(calendar, holidays, current)) left -= 1;
  }
  return left === 0 ? current : null;
}

/**
 * The next instant the store's clock reads `minutes` on a day `ships` accepts —
 * today's if it is still ahead, else the next accepted day's. Null for a zone
 * the platform does not know, or when no day within the horizon qualifies.
 *
 * The shared core: `nextDailyCutoff` calls it with "every day", the calendar's
 * promise with "a shipping day". Computed from the zone's own wall clock, so a
 * daylight-saving change between now and the cutoff is honoured.
 */
function nextCutoffInstant(
  now: number,
  minutesOf: (civilDayNumber: number) => number,
  timeZone: string,
  ships: (civilDayNumber: number) => boolean = () => true,
): { at: number; day: number } | null {
  try {
    const today = civilDay(instantToWallClock(new Date(now), timeZone).slice(0, 10));
    if (today === null) return null;
    for (let step = 0; step < SEARCH_HORIZON_DAYS; step += 1) {
      const day = today + step;
      if (!ships(day)) continue;
      const minutes = minutesOf(day);
      const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      const instant = wallClockToInstant(`${civilString(day)}T${time}`, timeZone)?.getTime();
      if (instant !== undefined && Number.isFinite(instant) && instant > now) return { at: instant, day };
    }
    return null;
  } catch {
    // An unknown time zone throws from Intl; "cannot say" is the answer.
    return null;
  }
}

/**
 * The next instant the store's clock reads `cutoff` — today's if it is still
 * ahead, tomorrow's otherwise. Null for an unreadable cutoff or time zone.
 */
export function nextDailyCutoff(now: number, cutoff: unknown, timeZone: string): number | null {
  const minutes = parseDailyCutoff(cutoff);
  if (minutes === null) return null;
  return nextCutoffInstant(now, () => minutes, timeZone)?.at ?? null;
}

/**
 * The delivery promise for an order placed at `now`, or null when the calendar
 * cannot say (no shipping day within the horizon, an unknown zone).
 *
 * `calendar` is the NORMALIZED calendar; `product` adds the product's own
 * preparation time. See the file's header for the rules.
 */
export function deliveryPromise(
  now: number,
  calendar: DeliveryCalendar | null | undefined,
  product?: DeliveryProduct | null,
): DeliveryPromise | null {
  if (!calendar || !Number.isFinite(now)) return null;
  const minutes = parseDailyCutoff(calendar.cutoff);
  if (minutes === null) return null;
  const holidays = new Set(calendar.holidays);

  // The first shipping day whose cutoff is still ahead: today before the
  // cutoff, otherwise the next shipping day. Its cutoff closes the window.
  const early = new Map((calendar.earlyCutoffs ?? []).map((entry) => [entry.date, parseDailyCutoff(entry.cutoff)] as const));
  const next = nextCutoffInstant(
    now,
    (day) => early.get(civilString(day)) ?? minutes,
    calendar.timeZone,
    (day) => shipsOn(calendar, holidays, day),
  );
  if (!next) return null;

  const prep = product && typeof product.shipDays === 'number' && product.shipDays > 0 ? Math.floor(product.shipDays) : 0;
  const shipDay = addShippingDays(calendar, holidays, next.day, prep);
  if (shipDay === null) return null;
  const from = addShippingDays(calendar, holidays, shipDay, calendar.transitMinDays);
  const to = addShippingDays(calendar, holidays, shipDay, calendar.transitMaxDays);
  if (from === null || to === null) return null;

  const today = civilDay(instantToWallClock(new Date(now), calendar.timeZone).slice(0, 10));
  if (today === null) return null;
  return {
    shipDate: civilString(shipDay),
    shipsToday: shipDay === today,
    shipDayOffset: shipDay - today,
    shipWeekday: isoWeekday(shipDay),
    cutoffAt: next.at,
    remainingMs: next.at - now,
    estimate: { from: civilString(from), to: civilString(to) },
  };
}

/**
 * Whether a product is "fast delivery" on this channel: its preparation time is
 * known and at most the channel's threshold. An unknown preparation time or no
 * threshold is "no", never a guess — a badge is a claim.
 */
export function isFastDelivery(
  shipDays: number | null | undefined,
  calendar: Pick<DeliveryCalendar, 'fastDeliveryMaxDays'> | null | undefined,
): boolean {
  const threshold = calendar?.fastDeliveryMaxDays;
  return (
    typeof shipDays === 'number' &&
    Number.isFinite(shipDays) &&
    shipDays >= 0 &&
    typeof threshold === 'number' &&
    shipDays <= threshold
  );
}

// ===========================================
// THE WORDS — what `{delivery.*}` says
// ===========================================

/** The values of the three `{delivery.*}` placeholders, each null when it cannot be said. */
export type DeliveryPlaceholderValues = {
  'delivery.countdown': string | null;
  'delivery.shipDay': string | null;
  'delivery.estimate': string | null;
};

function dateFormatter(locale: string | null | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(locale || undefined, { ...options, timeZone: 'UTC' });
  } catch {
    return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' });
  }
}

function dateOf(civil: string): Date | null {
  const day = civilDay(civil);
  return day === null ? null : new Date(day * DAY_MS);
}

/**
 * The language the dictionary (`delivery.*` in `shopper-strings`, Turkish and
 * English) speaks, or null. Every other account language is spoken by the
 * platform's own `Intl`, so one sentence is never half in one language and half
 * in English: the weekday and the date were always `Intl`, and now "today",
 * "tomorrow" and the units of the countdown are too.
 */
function dictionaryLocale(locale: string | null | undefined): string | null {
  const primary = String(locale ?? '').toLowerCase().split('-')[0] ?? '';
  return SHOPPER_STRING_LOCALES.includes(primary) ? primary : null;
}

/** The script the language is written in ("Latn", "Arab", "Cyrl"…), or null where the engine cannot say. */
function scriptOf(locale: string): string | null {
  try {
    return new Intl.Locale(locale).maximize().script ?? null;
  } catch {
    return null;
  }
}

/**
 * One unit in the narrowest written form of the language ("2 Std.", "14 min"), or null where the engine has no unit formatting.
 *
 * Where the engine has no NARROW unit for a language it answers with the root's Latin letters
 * beside the language's own digits ("۲h ۱۴m" for Persian). Written in a non-Latin script a Latin
 * letter is that fallback and nothing else, so the short form (which the same engine does have)
 * is said instead.
 */
function unitText(value: number, unit: 'day' | 'hour' | 'minute', locale: string): string | null {
  try {
    const narrow = new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' }).format(value);
    const script = scriptOf(locale);
    if (script && script !== 'Latn' && /[A-Za-z]/.test(narrow)) {
      return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value);
    }
    return narrow;
  } catch {
    return null;
  }
}

/** "today" / "tomorrow" in the language, from the engine's relative-time words, or null. */
function relativeDayWord(offset: 0 | 1, locale: string): string | null {
  try {
    const word = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(offset, 'day');
    return word.toLocaleLowerCase(locale);
  } catch {
    return null;
  }
}

/**
 * "2h 14m" in the shopper's language: days and hours past a day, hours and
 * minutes past an hour, else minutes. Rounded UP: 30 seconds left is "1m".
 */
export function deliveryCountdownText(remainingMs: number, locale: string | null | undefined): string {
  const total = Math.max(1, Math.ceil(remainingMs / 60_000));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  const tag = locale || '';
  if (!dictionaryLocale(tag) && tag) {
    const parts =
      days >= 1
        ? [unitText(days, 'day', tag), unitText(hours, 'hour', tag)]
        : hours >= 1
          ? [unitText(hours, 'hour', tag), unitText(minutes, 'minute', tag)]
          : [unitText(minutes, 'minute', tag)];
    if (parts.every((part): part is string => part !== null)) return parts.join(' ');
  }
  if (days >= 1) return shopperString('delivery.countdown.dh', locale, { days, hours });
  if (hours >= 1) return shopperString('delivery.countdown.hm', locale, { hours, minutes });
  return shopperString('delivery.countdown.m', locale, { minutes });
}

/**
 * Languages that write a weekday with a capital letter even inside a sentence
 * ("Monday", "Montag" — a German noun). `Intl` already answers in that form, so
 * they are the ones left alone; every other language is lower-cased so the word
 * sits inside a sentence ("pazartesi", "lundi").
 */
const WEEKDAY_KEEPS_CASE: ReadonlySet<string> = new Set(['en', 'de']);

/**
 * The ship day as a word: "today", "tomorrow", a weekday within the week
 * ("monday" in the shopper's language, as it is written inside a sentence), and
 * a date beyond it where a weekday would be ambiguous.
 */
export function deliveryShipDayText(promise: DeliveryPromise, locale: string | null | undefined): string | null {
  if (promise.shipDayOffset <= 1) {
    const offset = promise.shipDayOffset <= 0 ? 0 : 1;
    const tag = locale || '';
    const spoken = !dictionaryLocale(tag) && tag ? relativeDayWord(offset, tag) : null;
    if (spoken) return spoken;
    return shopperString(offset === 0 ? 'delivery.today' : 'delivery.tomorrow', locale);
  }
  const date = dateOf(promise.shipDate);
  if (!date) return null;
  if (promise.shipDayOffset >= 7) return dateFormatter(locale, { day: 'numeric', month: 'long' }).format(date);
  const weekday = dateFormatter(locale, { weekday: 'long' }).format(date);
  const primary = String(locale ?? '').toLowerCase().split('-')[0] ?? '';
  if (WEEKDAY_KEEPS_CASE.has(primary)) return weekday;
  try {
    return weekday.toLocaleLowerCase(locale || undefined);
  } catch {
    return weekday.toLowerCase();
  }
}

/**
 * The arrival window: "24–26 November" (the locale's own order and month name),
 * a single date when both ends are one day. Composed from the formatter's parts
 * rather than `formatRange`, which not every engine has — the widget and the app
 * must say the same words for the same moment.
 */
export function deliveryEstimateText(
  estimate: { from: string; to: string },
  locale: string | null | undefined,
): string | null {
  const from = dateOf(estimate.from);
  const to = dateOf(estimate.to);
  if (!from || !to) return null;
  const formatter = dateFormatter(locale, { day: 'numeric', month: 'long' });
  if (estimate.from === estimate.to) return formatter.format(from);
  // The day and the month are BOTH the formatter's, in the language's own calendar and numerals: a
  // Persian month is not the Gregorian one, so "same month" is asked of the formatted month, never
  // of the civil date (Gregorian day numbers beside a Persian month name said the wrong day).
  const fromParts = formatter.formatToParts(from);
  const toParts = formatter.formatToParts(to);
  const monthOf = (parts: Intl.DateTimeFormatPart[]) => parts.find((part) => part.type === 'month')?.value;
  const dayOf = (parts: Intl.DateTimeFormatPart[]) => parts.find((part) => part.type === 'day')?.value;
  const fromDay = dayOf(fromParts);
  const toDay = dayOf(toParts);
  if (!fromDay || !toDay || monthOf(fromParts) === undefined || monthOf(fromParts) !== monthOf(toParts)) {
    return `${formatter.format(from)} – ${formatter.format(to)}`;
  }
  return fromParts.map((part) => (part.type === 'day' ? `${fromDay}–${toDay}` : part.value)).join('');
}

/**
 * The three `{delivery.*}` values for `now`, all null without a calendar.
 * `product` is optional: a campaign speaks for the CHANNEL's promise, and a
 * caller that knows the product on screen may pass its preparation time.
 */
export function deliveryPlaceholderValues(
  now: number,
  calendar: DeliveryCalendar | null | undefined,
  locale: string | null | undefined,
  product?: DeliveryProduct | null,
): DeliveryPlaceholderValues {
  const promise = deliveryPromise(now, calendar, product);
  if (!promise) return { 'delivery.countdown': null, 'delivery.shipDay': null, 'delivery.estimate': null };
  return {
    'delivery.countdown': deliveryCountdownText(promise.remainingMs, locale),
    'delivery.shipDay': deliveryShipDayText(promise, locale),
    'delivery.estimate': deliveryEstimateText(promise.estimate, locale),
  };
}
