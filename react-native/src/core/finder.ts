import { asRecord, isRecord } from './records.js';
import {
  FINDER_ENTITY_TYPE,
  finderEventsOf,
  startRequest,
  type FinderEventDraft,
} from '../vendor/finder-flow.js';
import type { FinderStepRequest, FinderStepResponse } from '../vendor/finder-session.js';
import { resolveFinderLook, type FinderLookBase } from '../vendor/finder-look.js';

/**
 * The product finder in an app: which finders the channel offers (`/config` `finders`), and one
 * shopper's run through one of them.
 *
 * The questions, the counts, the cards and the reasons come from the step endpoint, in the
 * storefront's own wire format (`vendor/finder-session`); what a tap sends, how a reason is worded and
 * which events a step raises are the shared contract's (`vendor/finder-flow`, `vendor/finder-strings`).
 * This file is only the part that is the app's: a tolerant reader of the config entry and the session
 * state machine — the web's `modules/finder/controller.ts`, minus the browser.
 *
 * The session id is held in MEMORY: a native screen is not a page, so there is no "back from a product
 * page" to survive, and nothing about the shopper's answers is written to the device.
 */

/** The kinds of placement a finder has (`FINDER_PLACEMENT_KINDS`); an app draws all three where its host mounts them. */
export type AppFinderPlacementKind = 'inline' | 'button' | 'floating';

export interface AppFinderPlacement {
  id: string;
  kind: AppFinderPlacementKind;
  /** The launcher's own words (`button`, `floating`), already in the app's language. */
  label?: string;
  /** A launcher's icon, corner, gaps from the screen's edge and the seconds it waits before it appears. */
  icon?: string;
  corner?: 'bottom_right' | 'bottom_left' | 'bottom_center';
  offsetX?: number;
  offsetY?: number;
  delaySeconds?: number;
  /** Page kinds (`PAGE_TYPES`) this placement is offered on; empty is every screen. */
  pageTypes: string[];
}

export interface AppFinder {
  id: string;
  version: number;
  /** The finder's title, in the app's language. */
  title: string;
  /** The line under the heading, in the app's language; empty when the merchant wrote none. */
  welcome: string;
  /** The phrases the merchant reworded (`texts.ui`), in the app's language. */
  ui: Record<string, string>;
  /** The look as a PHONE draws it (the app is always one): the desktop's document with the phone's layer laid over it. */
  look: FinderLookBase;
  placements: AppFinderPlacement[];
}

const KINDS: readonly string[] = ['inline', 'button', 'floating'];

/**
 * `/config`'s `finders`, read tolerantly: an entry with no id is dropped, a placement with an unknown
 * kind is dropped, anything missing is empty. A finder with no placement stays: the host may mount it
 * by id (`<SelwiseFinder finderId>`) whether or not the dashboard placed it.
 */
export function readFinders(payload: unknown): AppFinder[] {
  if (!Array.isArray(payload)) return [];
  const out: AppFinder[] = [];
  for (const raw of payload) {
    const entry = asRecord(raw);
    const id = typeof entry.id === 'string' ? entry.id : '';
    if (!id) continue;
    const placements: AppFinderPlacement[] = [];
    for (const item of Array.isArray(entry.placements) ? entry.placements : []) {
      const placement = asRecord(item);
      const kind = typeof placement.kind === 'string' && KINDS.includes(placement.kind) ? (placement.kind as AppFinderPlacementKind) : null;
      const placementId = typeof placement.id === 'string' ? placement.id : '';
      if (!kind || !placementId) continue;
      placements.push({
        id: placementId,
        kind,
        ...(typeof placement.label === 'string' && placement.label ? { label: placement.label } : {}),
        ...(typeof placement.icon === 'string' ? { icon: placement.icon } : {}),
        ...(placement.corner === 'bottom_left' || placement.corner === 'bottom_center' || placement.corner === 'bottom_right' ? { corner: placement.corner } : {}),
        ...(typeof placement.offsetX === 'number' ? { offsetX: placement.offsetX } : {}),
        ...(typeof placement.offsetY === 'number' ? { offsetY: placement.offsetY } : {}),
        ...(typeof placement.delaySeconds === 'number' ? { delaySeconds: placement.delaySeconds } : {}),
        pageTypes: Array.isArray(placement.pageTypes) ? placement.pageTypes.filter((type): type is string => typeof type === 'string') : [],
      });
    }
    out.push({
      id,
      version: typeof entry.version === 'number' ? entry.version : 0,
      title: typeof entry.title === 'string' ? entry.title : '',
      welcome: typeof entry.welcome === 'string' ? entry.welcome.trim() : '',
      ui: Object.fromEntries(Object.entries(asRecord(entry.ui)).filter((pair): pair is [string, string] => typeof pair[1] === 'string' && pair[1].trim() !== '')),
      look: resolveFinderLook(isRecord(entry.look) ? (entry.look as never) : null, 'mobile'),
      placements,
    });
  }
  return out;
}

/** Whether a placement is offered on a screen of this page kind; a screen whose kind is unknown is not guessed at. */
export function placementOffered(placement: Pick<AppFinderPlacement, 'pageTypes'>, screenPageType: string | null): boolean {
  return placement.pageTypes.length === 0 || (screenPageType !== null && placement.pageTypes.includes(screenPageType));
}

export interface FinderRunState {
  response: FinderStepResponse | null;
  loading: boolean;
  /** The last step could not be taken; the screen offers a retry. */
  error: boolean;
  /** Said once: this visit's session ended and a new one began. */
  notice: 'expired' | null;
}

export interface FinderRunDeps {
  finderId: string;
  /** The code of the product the shopper is looking at (`Selwise.setProduct`), read when a session starts: the finder opens that product's branch. */
  pageProduct?: () => string | null;
  /** One call of the step endpoint; throws on a failure, and `expired` (HTTP 410) must be recognisable. */
  step: (request: FinderStepRequest, sessionId: string | null) => Promise<FinderStepResponse>;
  /** Records one event (`track` of the client, entity `finder`). */
  track: (name: string, metadata: FinderEventDraft['metadata']) => void;
  /** Which placement the shopper came through; carried on `finder_started`. */
  placementId?: string;
}

/** The status a failed step carries when the session is gone (`GoneException`, 410). */
export function isExpired(error: unknown): boolean {
  return isRecord(error) && (error.status === 410 || error.statusCode === 410);
}

/** One shopper's run: the web controller's behaviour, with the same words for what it does. */
export class FinderRun {
  private state: FinderRunState = { response: null, loading: false, error: false, notice: null };
  private sessionId: string | null = null;
  private last: FinderStepRequest | null = null;
  private disposed = false;
  private readonly listeners = new Set<(state: FinderRunState) => void>();

  constructor(private readonly deps: FinderRunDeps) {}

  getState(): FinderRunState {
    return this.state;
  }

  subscribe(listener: (state: FinderRunState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private start(): FinderStepRequest {
    return startRequest(this.deps.pageProduct?.() ?? null);
  }

  /** Open the finder: start a session. */
  async begin(): Promise<void> {
    if (this.state.loading || this.state.response) return;
    await this.run(this.start());
  }

  /** One shopper action. A second one while a step is in flight is ignored: it would answer a screen that is gone. */
  async send(request: FinderStepRequest): Promise<void> {
    if (this.state.loading) return;
    if (!this.sessionId && request.action !== 'start') return this.run(this.start(), true);
    await this.run(request);
  }

  async retry(): Promise<void> {
    if (this.state.loading || !this.last) return;
    await this.run(this.last);
  }

  dispose(): void {
    this.disposed = true;
    this.listeners.clear();
  }

  private set(patch: Partial<FinderRunState>): void {
    this.state = { ...this.state, ...patch };
    if (!this.disposed) this.listeners.forEach((listener) => listener(this.state));
  }

  private async run(request: FinderStepRequest, restarting = false): Promise<void> {
    this.last = request;
    const before = this.state.response;
    this.set({ loading: true, error: false });
    try {
      const response = await this.deps.step(request, request.action === 'start' ? null : this.sessionId);
      this.sessionId = response.sessionId;
      if (this.disposed) return;
      if (request.action !== 'view') {
        for (const event of finderEventsOf(request, restarting ? null : before, response)) {
          const metadata = event.name === 'finder_started' && this.deps.placementId ? { ...event.metadata, placement: this.deps.placementId } : event.metadata;
          this.deps.track(event.name, metadata);
        }
      }
      this.set({ response, loading: false });
    } catch (error) {
      if (this.disposed) return;
      if (isExpired(error) && !restarting && request.action !== 'start') {
        this.sessionId = null;
        this.set({ response: null, notice: 'expired' });
        await this.run(this.start(), true);
        return;
      }
      this.set({ loading: false, error: true });
    }
  }
}

export { FINDER_ENTITY_TYPE };
