/**
 * A shared basket in an app — `Selwise.openSharedCart` / `Selwise.shareCart`
 * without the client: what the link names, what the API answers, and the one
 * loop that puts the lines into the HOST's basket.
 *
 * ## The same rules as the storefront's landing
 *
 * (`apps/client/src/core/cart-share`, the browser twin; the two must agree.)
 * Lines go into the basket one after another with their real quantity
 * (`host.addToCart({ code, quantity })` is called once per line). A line the
 * catalogue says is sold out is not sent; a line whose size is gone but whose
 * product has other sizes in stock is ASKED about, once, after everything else —
 * through `chooseOptions` when the host gives one (a sheet), otherwise it is
 * reported as `needsSize` and never guessed. A refusal is reported as what it was.
 *
 * ## Nothing about the shopper is stored or sent
 *
 * A link names a basket, not a person. The keys this install has opened are kept
 * in MEMORY (`SharedCartOpened`) so a re-render calling `openSharedCart` twice is
 * one landing; nothing reaches the device. What the link did is recorded through
 * the SDK's ordinary event pipe, which is where consent is judged.
 *
 * Plain TypeScript with no `react-native` import.
 */

import { addAllLines } from '../ui/card/card-cart.js';
import type { SelwiseCartItem, SelwiseCartResult } from '../react/host.js';
import type { CardVariant } from '../vendor/product-card-variant-logic.js';
import { readSharedCartKey } from './deep-link.js';
import { sharedCartKeyOf } from '../vendor/shared-cart.js';
import { shopperString } from '../vendor/shopper-strings.js';

/** What `GET …/shared-carts/:key` answers (`SharedCartReadResponseSchema` in the API's contract). */
export interface SharedCartAnswerLine {
  code: string;
  quantity: number;
  title: string | null;
  imageUrl: string | null;
  known: boolean;
  inStock: boolean | null;
  options: CardVariant[];
}

export interface SharedCartAnswer {
  status: 'found' | 'expired' | 'unknown';
  lines: SharedCartAnswerLine[];
  expiresAt: string | null;
  /** The `share_cart` campaign whose button made the link: what the opener's events are written under. */
  campaignId: string | null;
}

export type SharedCartLineState = 'added' | 'soldOut' | 'needsSize' | 'failed';

export interface SharedCartLineOutcome {
  code: string;
  quantity: number;
  title: string | null;
  state: SharedCartLineState;
}

/** What opening a link came to. `lines` is empty unless `status` is `opened`. */
export interface SharedCartOpenResult {
  /** `already_opened`: this install opened the link before (the basket has its products); nothing was added again. */
  status: 'opened' | 'already_opened' | 'expired' | 'unknown' | 'unavailable';
  requested: number;
  added: number;
  soldOut: number;
  needsSize: number;
  failed: number;
  lines: SharedCartLineOutcome[];
}

/** The host's door into its own basket — `SelwiseHost.addToCart`, nothing more. */
export interface SharedCartHost {
  addToCart(item: SelwiseCartItem): SelwiseCartResult | void | Promise<SelwiseCartResult | void>;
  /**
   * Ask the shopper which option of each product whose size is gone (the host
   * draws it — `VariantLinesSheet` is the SDK's own). Resolve `{ code: variantCode }`
   * for the lines they confirmed, or `null` when they closed it. Without this a
   * gone size is `needsSize`.
   */
  chooseOptions?(
    lines: Array<{ code: string; title: string | null; imageUrl: string | null; variants: CardVariant[] }>
  ): Promise<Record<string, string> | null>;
}

export const NO_SHARED_CART_LINES: Omit<SharedCartOpenResult, 'status'> = {
  requested: 0,
  added: 0,
  soldOut: 0,
  needsSize: 0,
  failed: 0,
  lines: [],
};

/** A link, or a bare key, as a key. */
export function sharedCartKeyOfSource(source: string): string | null {
  if (typeof source !== 'string') return null;
  return sharedCartKeyOf(source) ?? readSharedCartKey(source);
}

function buyable(line: SharedCartAnswerLine): CardVariant[] {
  return (line.options ?? []).filter((option) => option && typeof option.variantCode === 'string' && option.inStock !== false);
}

/**
 * Put a found basket's lines into the host's basket. Never throws: a host whose
 * `addToCart` throws or answers `{ success: false }` has refused that line.
 */
export async function addSharedCartLines(lines: readonly SharedCartAnswerLine[], host: SharedCartHost): Promise<SharedCartOpenResult> {
  const states = new Map<string, SharedCartLineState>();
  const asking: SharedCartAnswerLine[] = [];
  const addable: SharedCartAnswerLine[] = [];
  for (const line of lines) {
    if (line.known && line.inStock === false) {
      if (buyable(line).length > 0) asking.push(line);
      else states.set(line.code, 'soldOut');
    } else {
      addable.push(line);
    }
  }

  const addOne = async (line: SharedCartAnswerLine, code: string, quantity: number): Promise<boolean> => {
    let answer: SelwiseCartResult | void;
    try {
      answer = await host.addToCart({ code, quantity, source: 'shared_cart' });
    } catch {
      answer = { success: false };
    }
    const ok = !(answer && answer.success === false);
    // A refusal is the line's, in the host's words and no guess at why: the catalogue's stock answer is what
    // routes a line to the sheet, and a host's message is not a code to switch on.
    states.set(line.code, ok ? 'added' : 'failed');
    return ok;
  };

  const addAll = (entries: Array<{ line: SharedCartAnswerLine; code: string }>) =>
    addAllLines(
      entries.map((entry) => ({ item: entry.line, code: entry.code, quantity: entry.line.quantity })),
      addOne
    );

  await addAll(addable.map((line) => ({ line, code: line.code })));

  if (asking.length > 0) {
    let chosen: Record<string, string> | null = null;
    if (host.chooseOptions) {
      try {
        chosen = await host.chooseOptions(
          asking.map((line) => ({ code: line.code, title: line.title, imageUrl: line.imageUrl, variants: buyable(line) }))
        );
      } catch {
        chosen = null;
      }
    }
    const picked = asking.filter((line) => chosen?.[line.code]);
    for (const line of asking) if (!picked.includes(line)) states.set(line.code, 'needsSize');
    await addAll(picked.map((line) => ({ line, code: (chosen as Record<string, string>)[line.code] as string })));
  }

  const outcomes: SharedCartLineOutcome[] = lines.map((line) => ({
    code: line.code,
    quantity: line.quantity,
    // The catalogue's own name only: nothing a link's author wrote reaches the host's result screen.
    title: line.known ? line.title : null,
    state: states.get(line.code) ?? 'failed',
  }));
  const count = (state: SharedCartLineState) => outcomes.filter((outcome) => outcome.state === state).length;
  return {
    status: 'opened',
    requested: outcomes.length,
    added: count('added'),
    soldOut: count('soldOut'),
    needsSize: count('needsSize'),
    failed: count('failed'),
    lines: outcomes,
  };
}

/** The keys an install has opened, in memory: a re-render is one landing, a restart is a new one. */
export class SharedCartOpened {
  private readonly keys = new Set<string>();

  /** `true` the first time a key is seen. */
  first(key: string): boolean {
    if (this.keys.has(key)) return false;
    this.keys.add(key);
    return true;
  }

  forget(key: string): void {
    this.keys.delete(key);
  }

  clear(): void {
    this.keys.clear();
  }
}

/** What a host shows for an opened link: a heading, the one-line outcome and a line per product, in the shopper's words. */
export interface SharedCartSummary {
  title: string;
  /** "3/4 ürün sepetinize eklendi · 1 ürün tükendi", or why the link did not open. */
  summary: string;
  /** `true` when at least one product went in. */
  ok: boolean;
  lines: Array<{ title: string; quantity: number; state: SharedCartLineState; stateText: string }>;
}

/**
 * The words for `Selwise.openSharedCart`'s result — the SAME sentences the storefront's result card
 * says (`sharedCart.*` in the one dictionary), so a host (an Alert, a toast, a sheet) need not write them
 * and cannot word them differently. A line the catalogue does not know is "Product": nothing a link's
 * author wrote is shown. Never throws.
 */
export function sharedCartSummary(result: SharedCartOpenResult, locale?: string | null): SharedCartSummary {
  const say = (name: Parameters<typeof shopperString>[0], params?: Record<string, string | number>) => shopperString(name, locale, params);
  const title = say('sharedCart.title');
  if (result.status !== 'opened') {
    // Said like the storefront's landing says it ("you already opened this link"), not in silence (R-17).
    const word =
      result.status === 'already_opened'
        ? 'sharedCart.alreadyOpened'
        : result.status === 'expired'
          ? 'sharedCart.expired'
          : result.status === 'unknown'
            ? 'sharedCart.unknown'
            : 'sharedCart.unavailable';
    return { title, summary: say(word), ok: false, lines: [] };
  }
  const parts = [say('sharedCart.added', { added: result.added, requested: result.requested })];
  if (result.soldOut > 0) parts.push(say('sharedCart.soldOut', { count: result.soldOut }));
  if (result.needsSize > 0) parts.push(say('sharedCart.needsSize', { count: result.needsSize }));
  if (result.failed > 0) parts.push(say('sharedCart.failed', { count: result.failed }));
  const word = (state: SharedCartLineState) =>
    say(state === 'added' ? 'sharedCart.lineAdded' : state === 'soldOut' ? 'sharedCart.lineSoldOut' : state === 'needsSize' ? 'sharedCart.lineNeedsSize' : 'sharedCart.lineFailed');
  return {
    title,
    summary: parts.join(' · '),
    ok: result.added > 0,
    lines: result.lines.map((line) => ({ title: line.title || say('sharedCart.unnamed'), quantity: line.quantity, state: line.state, stateText: word(line.state) })),
  };
}
