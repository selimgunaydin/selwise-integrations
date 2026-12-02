// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/finder-report.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * THE FINDER'S REPORT — what the dashboard's "Report" tab of a finder shows, and
 * the event metadata it reads.
 *
 * The finder keeps TWO records of what a shopper did, and the report draws them
 * side by side without mixing them:
 *
 *  - its own FUNNEL, read from the `finder_*` events (started → answered → results,
 *    plus the clicks and the baskets that came from a result card). Those events are
 *    consent `marketing` and an unconsented shopper leaves none, so every funnel
 *    figure counts the CONSENTING sessions only — the report says so beside the
 *    numbers; and
 *  - the LEDGER's figures (`ModuleConversionService`, module `finder`): how many
 *    shoppers saw it, clicked a card, and the orders and revenue attributed to it.
 *    The ledger counts every shopper; it is the only place money appears.
 *
 * A figure that was not measured is `null`, never 0 (a window before the widget
 * sent the events, a ledger read that failed): the screen draws a dash.
 *
 * ## The event metadata the report reads (the widget and the app SDK send it)
 *
 * Events carry `entity_type = 'finder'` and `entity_id = <finder id>`; the funnel counts
 * distinct `session_id`s (the storefront session, not the finder's own session id).
 *
 *   finder_started   { branch?: string }
 *   finder_answered  { question: string, kind: 'answer' | 'skip' }   the question's id
 *   finder_results   { candidates?: number, path?: string }   `path` as in `finder_no_match`; written
 *                                         where the shopper ARRIVED, so an order can be traced to it
 *   finder_no_match  { path?: string }   what the shopper had chosen, `question=value`
 *                                         pairs joined by `|`, at most 240 characters
 *   product_click, add_to_cart, impression   as every surface sends them
   finder_answered also carries `step` (the finder's own step counter, rising with every answer): the funnel's "left after"
                                         reads the LAST question from it, because the events of one flush share a stored instant
 *
 * `question` is what makes "where do shoppers leave" possible: without it a session that
 * left is counted as having left at the opening.
 */

export const FINDER_FUNNEL_EVENTS = {
  started: 'finder_started',
  answered: 'finder_answered',
  results: 'finder_results',
  noMatch: 'finder_no_match',
} as const;

/** Longest `path` a `finder_no_match` event may carry (the report truncates beyond it). */
export const FINDER_PATH_MAX_LENGTH = 240;

/** Dead-end paths the report lists. */
export const FINDER_REPORT_DEAD_ENDS = 10;

export interface FinderReportFunnel {
  /** Sessions that started the finder. */
  started: number;
  /** … of those, sessions that answered or skipped at least one question. */
  answered: number;
  /** … sessions that saw a result list. */
  results: number;
  /** … sessions that ended on "no product left". */
  noMatch: number;
  /**
   * … sessions that engaged with a result: opened a card OR added its product to the basket (an add needs no click, so a
   * count of clicks alone would sit BELOW the adds under it and the funnel would run uphill).
   */
  clicked: number;
  /** … sessions that added a result card's product to the basket. */
  addedToCart: number;
}

export interface FinderReportQuestion {
  /** The setup's question id. */
  question: string;
  /** Sessions that answered it. */
  answered: number;
  /** Sessions that skipped it ("does not matter"). */
  skipped: number;
  /** Sessions whose LAST answered question was this one and that never reached results. */
  leftAfter: number;
}

export interface FinderReportDeadEnd {
  /** `question=value` pairs joined by `|`, as the widget sent it. */
  path: string;
  sessions: number;
}

export interface FinderReportLedgerRevenue {
  currency: string;
  orders: number;
  revenue: number;
}

/** The ledger's figures for the finder (every shopper, consent or not). */
export interface FinderReportLedger {
  shown: number;
  clicked: number;
  addToCart: number;
  purchasers: number;
  orders: number;
  revenueByCurrency: FinderReportLedgerRevenue[];
  /** The clicked products' own lines; absent when not measured. */
  direct?: { orders: number; revenueByCurrency: FinderReportLedgerRevenue[] };
}

/**
 * How current the catalogue feed behind a finder is, by the feed's own promise (the feed screen's rule,
 * `feedFreshness`: one cadence late is fine, two is stale). Null in a report where the catalogue has no
 * feed. A feed the merchant pushes has no cadence, so it is never `stale` for its age (`judged: false`).
 */
export interface FinderFeedFreshness {
  /** The last successful read; null when the feed was never read. */
  lastSyncAt: string | null;
  ageMinutes: number | null;
  /** How often the feed should be read, from its interval or its scheduled hours. */
  expectedRefreshMinutes: number;
  judged: boolean;
  stale: boolean;
  /** The feed's own status ("error" when its last read failed). */
  status: string;
}

/**
 * One answer path and what became of it. `sessions` is the consenting sessions that reached a result
 * list by this path (the finder's own events); `orders` and `revenueByCurrency` are the LEDGER's —
 * orders `ModuleConversionService` credited to this finder whose visit's last result list carried this
 * path. A path is a way of reaching products, not a person: it never names a visitor.
 */
export interface FinderReportPath {
  /** `question=value` pairs joined by `|` (`finderPathOf`), as the widget sent it. */
  path: string;
  /** Null when the funnel was not measured, or the path is not among the 200 most reached. */
  sessions: number | null;
  orders: number;
  revenueByCurrency: FinderReportLedgerRevenue[];
}

/**
 * "Which answer path became an order". Built from the ledger's own orders for the finder — never a second
 * attribution — each labelled with the path of the finder's last result list in the order's visit.
 *
 * Not every credited order has a path, and the report says how many do not: an order credited for a
 * clicked product in a LATER visit (the ledger's `clicked_product` credit) has no finder events in its own
 * visit; a result list shown before the widget wrote paths has none; and the ledger is read for at most
 * `FINDER_REPORT_PATH_ORDERS` orders, `truncated` saying when it held more.
 */
export interface FinderReportPaths {
  /** Orders the ledger credited to the finder in the window (every shopper, consent or not). */
  ordersCredited: number;
  /** … of those, how many were read for a path (the ledger's order list is bounded). */
  ordersRead: number;
  /** … and how many of those read carry a path. */
  ordersWithPath: number;
  /** True when the ledger credited more orders than were read. */
  truncated: boolean;
  /** Paths by orders, then sessions; at most `FINDER_REPORT_PATH_ROWS`. */
  rows: FinderReportPath[];
}

/** Orders the path breakdown reads from the ledger (the ledger's own list is capped at 500). */
export const FINDER_REPORT_PATH_ORDERS = 500;
/** Paths whose session counts the funnel keeps for the breakdown. */
export const FINDER_REPORT_PATH_SESSIONS = 200;
/** Paths the report lists. */
export const FINDER_REPORT_PATH_ROWS = 10;

export interface FinderReport {
  startDate: string;
  endDate: string;
  /** False when the window holds no `finder_*` event at all: nothing here was measured. */
  measured: boolean;
  /** Null when `measured` is false. */
  funnel: FinderReportFunnel | null;
  questions: FinderReportQuestion[];
  /** Sessions that started and left without answering anything. */
  leftAtOpening: number | null;
  deadEnds: FinderReportDeadEnd[];
  /** Null when the ledger could not be read. */
  ledger: FinderReportLedger | null;
  /**
   * Which answer paths became orders. Null when it could not be read (the ledger or the events failed):
   * a dash, never an empty table that reads as "no path converted".
   */
  paths?: FinderReportPaths | null;
  /**
   * How current the catalogue behind the finder is. A live finder over a feed that stopped being read
   * keeps offering sizes that sold out, so the report says so beside the numbers; null when unread.
   */
  feed?: FinderFeedFreshness | null;
}

/** A path as the widget sends it: what the shopper chose, in the order they chose it. */
export function finderPathOf(selections: ReadonlyArray<{ question: string; values: readonly string[] }>): string {
  const text = selections
    .filter((selection) => selection.values.length > 0)
    .map((selection) => `${selection.question}=${selection.values.join(',')}`)
    .join('|');
  return text.length > FINDER_PATH_MAX_LENGTH ? text.slice(0, FINDER_PATH_MAX_LENGTH) : text;
}

/** A path read back into its pairs (the dashboard words them with the question labels). */
export function readFinderPath(path: string): Array<{ question: string; values: string[] }> {
  return path
    .split('|')
    .map((part) => {
      const at = part.indexOf('=');
      if (at <= 0) return null;
      const values = part
        .slice(at + 1)
        .split(',')
        .filter((value) => value !== '');
      return values.length > 0 ? { question: part.slice(0, at), values } : null;
    })
    .filter((pair): pair is { question: string; values: string[] } => pair !== null);
}
