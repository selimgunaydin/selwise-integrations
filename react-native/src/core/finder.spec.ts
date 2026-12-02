import { FinderRun, isExpired, placementOffered, readFinders } from './finder.js';
import type { FinderStepRequest, FinderStepResponse } from '../vendor/finder-session.js';

function response(patch: Partial<FinderStepResponse> = {}): FinderStepResponse {
  return {
    sessionId: 's1',
    finderId: 'f1',
    version: 1,
    step: 1,
    phase: 'opening',
    candidates: 100,
    opening: [{ id: 'men', label: 'Men' }],
    selections: [],
    progress: { answered: 0, limit: 3 },
    autoSkipped: [],
    canShowResults: false,
    canGoBack: false,
    currency: 'TRY',
    ...patch,
  };
}

describe('readFinders', () => {
  it('reads the live finders and where each is offered, dropping what it cannot use', () => {
    const finders = readFinders([
      { id: 'f1', version: 2, title: 'Find shoes', placements: [{ id: 'a', kind: 'inline', selector: '#x' }, { id: 'b', kind: 'floating', label: 'Pick', pageTypes: ['home', 7] }, { id: 'c', kind: 'teleport' }, { kind: 'button' }] },
      { title: 'no id' },
      'junk',
    ]);
    expect(finders).toEqual([
      {
        id: 'f1',
        version: 2,
        title: 'Find shoes',
        welcome: '',
        ui: {},
        look: {},
        placements: [
          { id: 'a', kind: 'inline', pageTypes: [] },
          { id: 'b', kind: 'floating', label: 'Pick', pageTypes: ['home'] },
        ],
      },
    ]);
    expect(readFinders(undefined)).toEqual([]);
    expect(readFinders({})).toEqual([]);
  });

  it('reads the merchant\'s look as a PHONE draws it, the reworded phrases, the welcome line and a launcher\'s corner, icon, gaps and delay', () => {
    const finder = readFinders([
      {
        id: 'f1',
        title: 'T',
        welcome: ' Three questions. ',
        ui: { start: 'Hadi', continue: '', bad: 7 },
        look: { colors: { brand: '#c2410c' }, launcher: { iconOnly: false }, devices: { mobile: { launcher: { iconOnly: true } } } },
        placements: [{ id: 'l', kind: 'floating', icon: 'gift', corner: 'bottom_left', offsetX: 24, offsetY: 90, delaySeconds: 5 }],
      },
    ])[0]!;
    expect(finder.welcome).toBe('Three questions.');
    expect(finder.ui).toEqual({ start: 'Hadi' });
    expect(finder.look).toEqual({ colors: { brand: '#c2410c' }, launcher: { iconOnly: true } });
    expect(finder.placements[0]).toEqual({ id: 'l', kind: 'floating', icon: 'gift', corner: 'bottom_left', offsetX: 24, offsetY: 90, delaySeconds: 5, pageTypes: [] });
  });

  it('keeps a finder that has no placement: the host may mount it by id', () => {
    expect(readFinders([{ id: 'f1' }])).toEqual([{ id: 'f1', version: 0, title: '', welcome: '', ui: {}, look: {}, placements: [] }]);
  });
});

describe('placementOffered', () => {
  it('is every screen when no kind is named, and never guesses at a screen whose kind is unknown', () => {
    expect(placementOffered({ pageTypes: [] }, null)).toBe(true);
    expect(placementOffered({ pageTypes: ['product'] }, 'product')).toBe(true);
    expect(placementOffered({ pageTypes: ['product'] }, 'home')).toBe(false);
    expect(placementOffered({ pageTypes: ['product'] }, null)).toBe(false);
  });
});

describe('FinderRun', () => {
  function run(steps: Array<FinderStepResponse | { status: number }>) {
    const calls: Array<{ request: FinderStepRequest; sessionId: string | null }> = [];
    const events: Array<[string, Record<string, unknown>]> = [];
    const queue = [...steps];
    const finder = new FinderRun({
      finderId: 'f1',
      placementId: 'launcher',
      step: async (request, sessionId) => {
        calls.push({ request, sessionId });
        const next = queue.shift();
        if (!next) throw new Error('script ran out');
        if ('status' in next) throw next;
        return next;
      },
      track: (name, metadata) => events.push([name, metadata]),
    });
    return { finder, calls, events };
  }

  it('starts a session, carries its id and says finder_started once, with the placement', async () => {
    const { finder, calls, events } = run([response(), response({ phase: 'question', step: 2 })]);
    await finder.begin();
    await finder.send({ action: 'open', openingId: 'men' });
    expect(calls.map((call) => call.sessionId)).toEqual([null, 's1']);
    expect(events.map(([name]) => name)).toEqual(['finder_started']);
    expect(events[0]?.[1]).toMatchObject({ placement: 'launcher' });
  });

  it('writes the answered event with the question and never the value', async () => {
    const answered = response({ phase: 'question', step: 3, selections: [{ question: 'color', facet: 'color', label: 'Colour', values: ['Black'] }] });
    const { finder, events } = run([response(), answered]);
    await finder.begin();
    await finder.send({ action: 'answer', question: 'color', values: ['black'] });
    expect(events[1]?.[0]).toBe('finder_answered');
    expect(JSON.stringify(events[1]?.[1])).not.toMatch(/black/i);
  });

  it('starts over once, and says so, when a session expires mid-visit', async () => {
    const { finder } = run([response(), { status: 410 }, response({ sessionId: 's2' })]);
    await finder.begin();
    await finder.send({ action: 'open', openingId: 'men' });
    expect(finder.getState().notice).toBe('expired');
    expect(finder.getState().response?.sessionId).toBe('s2');
  });

  it('turns a failure into an error state and retries the same request', async () => {
    const { finder, calls } = run([response(), { status: 503 }, response({ phase: 'question', step: 2 })]);
    await finder.begin();
    await finder.send({ action: 'open', openingId: 'men' });
    expect(finder.getState().error).toBe(true);
    await finder.retry();
    expect(calls[2]?.request).toEqual({ action: 'open', openingId: 'men' });
    expect(finder.getState().error).toBe(false);
  });

  it('raises finder_results once on arrival, not on a redraw', async () => {
    const results = response({ phase: 'results', opening: undefined, products: [] });
    const { finder, events } = run([response(), results, results]);
    await finder.begin();
    await finder.send({ action: 'show' });
    await finder.send({ action: 'exclude', unit: 'u1' });
    expect(events.map(([name]) => name)).toEqual(['finder_started', 'finder_results']);
  });

  it('writes what the report reads: the answered kind, and the dead end’s path of choices', async () => {
    const chosen = [{ question: 'size', facet: 'size', label: 'Size', values: ['42'] }];
    const { finder, events } = run([
      response(),
      response({ phase: 'question', step: 2, selections: chosen }),
      response({ phase: 'no_match', opening: undefined, step: 3, selections: chosen }),
    ]);
    await finder.begin();
    await finder.send({ action: 'skip', question: 'color' });
    await finder.send({ action: 'answer', question: 'size', values: ['eu_42'] });
    expect(events.find(([name]) => name === 'finder_answered')?.[1]).toMatchObject({ question: 'color', kind: 'skip' });
    expect(events.find(([name]) => name === 'finder_no_match')?.[1]).toMatchObject({ path: 'size=42' });
  });

  it('ignores a second tap while a step is in flight', async () => {
    const { finder, calls } = run([response(), response({ step: 2 })]);
    await finder.begin();
    const first = finder.send({ action: 'open', openingId: 'men' });
    await finder.send({ action: 'open', openingId: 'women' });
    await first;
    expect(calls).toHaveLength(2);
  });

  it('knows a gone session by its status', () => {
    expect(isExpired({ status: 410 })).toBe(true);
    expect(isExpired({ statusCode: 410 })).toBe(true);
    expect(isExpired({ status: 500 })).toBe(false);
    expect(isExpired(new Error('x'))).toBe(false);
  });
});
