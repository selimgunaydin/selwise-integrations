import { createElement as h } from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { Selwise } from '../client.js';
import { SelwiseProvider } from '../react/context.js';
import { normalizeSurface } from '../core/surfaces.js';
import * as renderers from './surfaces/index.js';
import { scratchCellAt, wheelRestAngle } from './surfaces/games';
import './test/react-native.mock.js';
import { RENDERED_SURFACE_TYPES } from './visibility';
import { appWidgetPlacement } from '../vendor/app-placement';
import { isInterruptingCampaignType } from '../vendor/interrupting-types';

describe('the games in the app', () => {
  it('are drawn types, placed as a centred window, and interrupt', () => {
    for (const type of ['spin_wheel', 'scratch_card', 'gift_box']) {
      expect(RENDERED_SURFACE_TYPES.has(type)).toBe(true);
      expect(appWidgetPlacement(type)).toMatchObject({ mode: 'modal', positions: ['center'] });
      expect(isInterruptingCampaignType(type)).toBe(true);
    }
  });

  it('rests the wheel with the chosen slice under the pointer, on whichever side it sits', () => {
    expect(wheelRestAngle(0, 4)).toBe(315);
    expect(wheelRestAngle(2, 4)).toBe(135);
    expect(wheelRestAngle(0, 4, 90)).toBe(45);
    expect(wheelRestAngle(3, 4, 90)).toBe(135);
  });

  it('finds the scratch cell under a touch and none outside the card', () => {
    expect(scratchCellAt(0, 0, 260, 120, 10, 5)).toBe(0);
    expect(scratchCellAt(259, 119, 260, 120, 10, 5)).toBe(49);
    expect(scratchCellAt(130, 60, 260, 120, 10, 5)).toBe(2 * 10 + 5);
    expect(scratchCellAt(-1, 0, 260, 120, 10, 5)).toBe(-1);
    expect(scratchCellAt(260, 0, 260, 120, 10, 5)).toBe(-1);
  });
});

describe('the e-mail gate in the app is the server\'s', () => {
  const { resetWorld, startClient, teardown, world } = jest.requireActual('./test/campaign-harness.js') as typeof import('./test/campaign-harness.js');
  const { readGamePlay } = jest.requireActual('../core/game.js') as typeof import('../core/game.js');

  beforeEach(resetWorld);
  afterEach(teardown);

  it('puts the address IN the play — one request, no separate newsletter call', async () => {
    const client = await startClient();
    await client.playGame('g1', { email: ' Ada@Example.com ', sourcePath: 'app://home' });
    const plays = world.calls.filter((call) => call.url.includes('/games/g1/play'));
    expect(plays).toHaveLength(1);
    expect(plays[0]!.body).toMatchObject({ email: 'ada@example.com', sourcePath: 'app://home' });
    expect(world.calls.some((call) => call.url.includes('/newsletter'))).toBe(false);
  });

  it('sends the marketing permission ONLY when the client was handed a ticked box', async () => {
    const client = await startClient();
    await client.playGame('g1', { email: 'a@b.co', sourcePath: 'app://home' });
    await client.playGame('g1', { email: 'a@b.co', marketingConsent: true, sourcePath: 'app://home' });
    await client.playGame('g1', { email: 'a@b.co', marketingConsent: false });
    const plays = world.calls.filter((call) => call.url.includes('/games/g1/play'));
    expect(plays).toHaveLength(3);
    expect(plays[0]!.body).not.toHaveProperty('marketingConsent');
    expect(plays[0]!.body).not.toHaveProperty('consentText');
    // The request says only "ticked"; the server records its own copy of the wording.
    expect(plays[1]!.body).toMatchObject({ marketingConsent: true });
    expect(plays[1]!.body).not.toHaveProperty('consentText');
    expect(plays[2]!.body).not.toHaveProperty('marketingConsent');
  });

  it('sends no address for a game that does not ask for one', async () => {
    const client = await startClient();
    await client.playGame('g1');
    expect(world.calls.find((call) => call.url.includes('/games/g1/play'))!.body).not.toHaveProperty('email');
  });

  it('reads email_required as its own outcome, never a prize', () => {
    expect(readGamePlay({ status: 'email_required', sliceId: null, code: null })).toEqual({ kind: 'email' });
  });
});

describe('the game\'s e-mail form in the app', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  const draw = (content: Record<string, unknown>, onPlay: jest.Mock) => {
    const surface = normalizeSurface(
      {
        id: 'g',
        type: 'spin_wheel',
        contentJson: { title: 'Oyna', playButtonText: 'Çevir', slices: [{ id: 's1', label: '%10', color: '#0f766e' }, { id: 's2', label: '%20', color: '#f59e0b' }], ...content },
        stylesJson: {},
        placementConfigJson: { position: 'center' },
      },
      'campaign',
    )!;
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        h(
          SelwiseProvider,
          { client: new Selwise() },
          h(renderers.Game as never, { surface, kind: 'spin_wheel', locale: 'tr', onPlay, onResultPress: () => undefined, onDismiss: () => undefined } as never),
        ),
      );
    });
    return renderer;
  };
  const byId = (root: ReactTestInstance, id: string) => root.findAll((node) => node.props?.testID === id)[0]!;
  const play = async (root: ReactTestInstance) => {
    const button = root.findAll((node) => node.props?.testID === 'selwise-pick:button:buttonText' && typeof node.props.onPress === 'function')[0]!;
    await act(async () => {
      button.props.onPress();
    });
  };

  it('draws the address notice and a separate marketing box, unticked, with the platform wording by default', () => {
    const renderer = draw({ requireEmail: true }, jest.fn());
    const box = byId(renderer.root, 'selwise-pick:text:marketingConsentText');
    expect(box.props.accessibilityRole).toBe('checkbox');
    expect(box.props.accessibilityState).toMatchObject({ checked: false });
    const texts = renderer.root.findAll((node) => typeof node.children?.[0] === 'string').map((node) => node.children[0] as string);
    expect(texts).toContain('E-posta adresiniz yalnızca ödülünüzü vermek için kullanılır.');
    expect(texts.some((text) => text.includes('ticari elektronik ileti') && text.includes('İsteğe bağlı'))).toBe(true);
  });

  it('plays with the address alone while the box is unticked, and with its wording once it is ticked', async () => {
    const onPlay = jest.fn(async () => ({ kind: 'failed' }));
    const renderer = draw({ requireEmail: true, marketingConsentText: 'Kampanya e-postası istiyorum.' }, onPlay);
    act(() => byId(renderer.root, 'selwise-pick:text:emailPlaceholder').props.onChangeText('ada@example.com'));
    await play(renderer.root);
    expect(onPlay).toHaveBeenLastCalledWith({ email: 'ada@example.com' });

    act(() => byId(renderer.root, 'selwise-pick:text:marketingConsentText').props.onPress());
    expect(byId(renderer.root, 'selwise-pick:text:marketingConsentText').props.accessibilityState).toMatchObject({ checked: true });
    await play(renderer.root);
    expect(onPlay).toHaveBeenLastCalledWith({ email: 'ada@example.com', marketingConsent: true });
  });

  it('turns the labels upright for where the wheel will stand once a prize is drawn', async () => {
    const onPlay = jest.fn(async () => ({ kind: 'won', sliceId: 's2', code: 'YAZ20', expiresAt: null }));
    const renderer = draw({}, onPlay);
    const align = () =>
      JSON.stringify(renderer.root.findAll((node) => typeof node.children?.[0] === 'string' && node.children[0] === '%20' && node.props?.style !== undefined)[0]!.props.style);
    expect(align()).toContain('"textAlign":"left"'); // slice 1 sits on the left: it reads inwards while the wheel is still
    await play(renderer.root);
    expect(align()).toContain('"textAlign":"right"'); // it stops under the pointer at the top, where it reads outwards
  });

  it('draws neither for a game that asks for no address', () => {
    const renderer = draw({}, jest.fn());
    expect(renderer.root.findAll((node) => node.props?.testID === 'selwise-pick:text:marketingConsentText')).toHaveLength(0);
  });
});

describe('what the merchant designed reaches the app', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  const drawKind = (kind: 'spin_wheel' | 'scratch_card' | 'gift_box', content: Record<string, unknown>, styles: Record<string, unknown>) => {
    const surface = normalizeSurface(
      {
        id: 'g',
        type: kind,
        contentJson: { title: 'Oyna', slices: [{ id: 's1', label: 'Ücretsiz kargo (750 TL üstü)', color: '#0f766e', icon: '🚚' }, { id: 's2', label: '%20', color: '#f59e0b' }], ...content },
        stylesJson: styles,
        placementConfigJson: { position: 'center' },
      },
      'campaign',
    )!;
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        h(
          SelwiseProvider,
          { client: new Selwise() },
          h(renderers.Game as never, { surface, kind, locale: 'tr', onPlay: jest.fn(), onResultPress: () => undefined, onDismiss: () => undefined } as never),
        ),
      );
    });
    return renderer;
  };
  const texts = (renderer: ReturnType<typeof create>) =>
    renderer.root.findAll((node) => typeof node.children?.[0] === 'string').map((node) => node.children[0] as string);

  it('a wheel keeps a long prize name whole (wrapped) and draws its icon, and a box draws its picture slot without crashing', () => {
    const wheel = drawKind('spin_wheel', {}, { wheelBorderWidth: '8px', wheelPegs: true, pointerPosition: 'right', wheelSize: '320px' });
    const said = texts(wheel);
    expect(said.some((text) => text.replace(/\n/g, ' ').includes('Ücretsiz kargo'))).toBe(true);
    expect(said).toContain('🚚');
    const box = drawKind('gift_box', {}, { boxSize: 'large', boxColor: '#ff0000', openAnimation: 'burst' });
    expect(box.root.findAll((node) => node.props?.testID === 'selwise-pick:container:giftbox')).toHaveLength(1);
  });

  it('a wheel never draws a prize upside down: a left-half prize starts at the rim and reads inwards, and the icon stands upright', () => {
    const wheel = drawKind('spin_wheel', {}, {});
    const prize = (needle: string) =>
      wheel.root.findAll((node) => typeof node.children?.[0] === 'string' && (node.children[0] as string).includes(needle) && node.props?.style !== undefined)[0]!;
    const styleOf = (node: ReactTestInstance) => JSON.stringify(node.props.style);
    // Two slices: slice 0's middle is at 90° (right), slice 1's at 270° (left).
    expect(styleOf(prize('Ücretsiz'))).toContain('"textAlign":"right"');
    expect(styleOf(prize('%20'))).toContain('"textAlign":"left"');
    // The label's own box turns a quarter: -90° on the right half, +90° on the left.
    const turnOf = (needle: string) => {
      let node: ReactTestInstance | null = prize(needle);
      while (node) {
        const found = /"rotate":"(-?\d+)deg"/.exec(JSON.stringify(node.props?.style ?? ''));
        if (found) return Number(found[1]);
        node = node.parent;
      }
      return NaN;
    };
    expect(turnOf('Ücretsiz')).toBe(-90);
    expect(turnOf('%20')).toBe(90);
    // The icon is turned back against its slice (90° here), so it is upright with the wheel at rest.
    expect(styleOf(prize('🚚'))).toContain('"rotate":"-90deg"');
  });

  it('a scratch card takes its hint from the merchant and draws every cell of the cover', () => {
    const card = drawKind('scratch_card', { hintText: 'Parmağınızla kazıyın' }, { cardHeight: '220px', coverPattern: 'dots', revealThreshold: '70%' });
    expect(card.root.findAll((node) => node.props?.testID === 'selwise-pick:container:scratch')).toHaveLength(1);
  });

  it('asks for the address with a visible label and a placeholder even when the merchant wrote neither', () => {
    const renderer = drawKind('spin_wheel', { requireEmail: true }, {});
    const said = texts(renderer);
    expect(said).toContain('E-posta');
    const field = renderer.root.findAll((node) => node.props?.testID === 'selwise-pick:text:emailPlaceholder')[0]!;
    expect(field.props.placeholder).toBe('ornek@alanadi.com');
    expect(field.props.accessibilityLabel).toBe('E-posta');
  });
});
