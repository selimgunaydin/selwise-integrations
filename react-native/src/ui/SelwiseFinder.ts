import { createContext, createElement as h, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSelwise, useSelwiseHost } from '../react/context.js';
import { useConfigVersion, useLocale, useScreen, useSelwiseReady } from '../react/use-selwise-state.js';
import { FinderRun, placementOffered, type AppFinder, type AppFinderPlacement, type FinderRunState } from '../core/finder.js';
import {
  FINDER_ENTITY_TYPE,
  answerRequest,
  answersOnTap,
  budgetLabel,
  budgetRequest,
  cardEventMetadata,
  isAffirmativeValue,
  openRequest,
  parseBudgetCeiling,
  plainRequest,
  reasonLine,
  relaxRequest,
  removeRequest,
  screenOf,
  selectedValuesOf,
  skipRequest,
  toggleChoice,
  unitRequest,
  wireText,
  type FinderFlowWord,
} from '../vendor/finder-flow.js';
import type { FinderQuestionView, FinderResultCard, FinderStepRequest, FinderStepResponse } from '../vendor/finder-session.js';
import { finderString, sizeGroupWord, type FinderWord } from '../vendor/finder-strings.js';
import { FINDER_OPTION_IMAGE_PX, finderOptionImageSizeOf, type FinderLookBase } from '../vendor/finder-look.js';
import type { EntityType, SelwiseProduct } from '../types.js';
import { SelwiseImage, SelwiseText as Text, useSafeAreaInsets, useNavigate } from './host-hooks.js';
import { getThemeTokens } from './styles.js';
import { appLanguage } from './strings.js';
import {
  CardToastView,
  SurfaceCard,
  cardStateTexts,
  cardWishlist,
  nonEmpty,
  useCardChooser,
  useCardEnvironment,
  useCardStyleContext,
  useCardToast,
} from './card/card-surface.js';
import { VariantSheet } from './card/VariantSheet.js';
import type { CardActions, CardEnv } from './card/card-env.js';

/**
 * The product finder in an app — the storefront's panel, drawn natively.
 *
 * Mount it where the finder should be offered; the dashboard decides which finder is live and the
 * words around it, and until a live finder exists it draws nothing, exactly as the web's launcher:
 *
 * ```jsx
 * <SelwiseFinder />                          // a card: the title and a Start button
 * <SelwiseFinder variant="button" />         // one button
 * <SelwiseFinder variant="floating" />       // a launcher over the screen (mount it once, at the root)
 * <SelwiseFinder variant="none" open={open} onClose={() => setOpen(false)} />   // your own button opens it
 * ```
 *
 * `finderId` picks one when the channel has several; without it, the first live finder the dashboard offers on
 * the current screen's page kind (a finder with no placement is offered everywhere). The flow runs on the very wire format
 * and the very decisions the storefront uses (`vendor/finder-session`, `vendor/finder-flow`), so a
 * finder answers the same questions in the same order in both, and writes the same funnel
 * (`finder_started` … `finder_results`, `product_click`, `add_to_cart`; `impression` when the entry
 * point is drawn). A shopper's ANSWERS are never in an event.
 *
 * The result cards are the channel's product card, drawn by the same components a strip uses. "Add to
 * cart" needs `host.addToCart` (it is told `source: 'finder'`); with a size picked the stocked row's own
 * basket code is added with no question. Without `host.addToCart` a card opens the product instead.
 */
export interface SelwiseFinderProps {
  finderId?: string;
  /** What is drawn in the screen; the panel is the same for all. Default `card`. */
  variant?: 'card' | 'button' | 'floating' | 'none';
  style?: StyleProp<ViewStyle>;
  /** Controlled opening (any variant): the panel is open while this is true. */
  open?: boolean;
  /** The panel closed (the shopper dismissed it). */
  onClose?: () => void;
  /** A product went into the basket from a result card. */
  onAdded?: (product: SelwiseProduct) => void;
}

const FINDER_ENTITY = FINDER_ENTITY_TYPE as unknown as EntityType;
const MESSAGE_SECONDS = 6;

/**
 * What the merchant chose (`FinderSetup.look`, as a phone draws it) and reworded, handed down the panel. Absent keys are
 * the finder as it always was: black on white. Only colours, the text size, the option style and radius, the progress
 * style, the launcher and the panel's entrance are the app's to draw (`channel-fields`); the rest of the web's look is a
 * browser's (a drawer, a width, a shadow, a font family, a result grid).
 */
interface LookValue {
  look: FinderLookBase;
  ui: Record<string, string>;
  welcome: string;
}
const LookContext = createContext<LookValue>({ look: {}, ui: {}, welcome: '' });
const useLook = (): LookValue => useContext(LookContext);

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const color = (value: string | undefined, fallback: string): string => (typeof value === 'string' && HEX.test(value) ? value : fallback);

/** The brand-coloured parts of the sheet, derived once from the look. */
function useAccent() {
  const { look } = useLook();
  const brand = color(look.colors?.brand, '#111');
  const brandText = color(look.colors?.brandText, '#fff');
  const text = color(look.colors?.text, '#111');
  const surface = color(look.colors?.surface, '#fff');
  const size = look.typography?.baseSize;
  const radius = look.options?.radius;
  const imageSize = finderOptionImageSizeOf(look.options);
  const cards = look.options?.style === 'cards';
  return useMemo(
    () => ({
      brand,
      brandText,
      text,
      surface,
      panel: { backgroundColor: surface },
      primary: { backgroundColor: brand },
      primaryText: { color: brandText },
      outline: { borderColor: brand },
      ink: { color: text },
      on: { borderColor: brand },
      option: radius !== undefined ? { borderRadius: radius } : null,
      cards: cards ? ({ flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: 76 } as const) : null,
      // A picture that names the choice is a tile over the word in a card; beside a chip's word it stays a hint.
      optionImage:
        imageSize === 'large' && cards
          ? ({ width: '100%', height: undefined, aspectRatio: 4 / 3, borderRadius: 6, marginRight: 0, marginBottom: 8 } as const)
          : { width: FINDER_OPTION_IMAGE_PX[imageSize], height: FINDER_OPTION_IMAGE_PX[imageSize], borderRadius: 6, marginRight: cards ? 0 : 8, marginBottom: cards ? 8 : 0 },
      body: size !== undefined ? { fontSize: size } : null,
    }),
    [brand, brandText, text, surface, size, radius, cards, imageSize]
  );
}

const LAUNCHER_GLYPHS: Record<string, string> = { sparkle: '✦', search: '⌕', hanger: '⌃', gift: '❖', chat: '✉', tag: '◈' };

/** The channel's finders, once `/config` is in. */
export function useSelwiseFinders(): AppFinder[] {
  const client = useSelwise();
  const ready = useSelwiseReady();
  const version = useConfigVersion();
  const [finders, setFinders] = useState<AppFinder[]>([]);
  useEffect(() => {
    if (!ready) return undefined;
    let current = true;
    void client.getFinders().then((answer) => {
      if (current) setFinders(answer);
    });
    return () => {
      current = false;
    };
  }, [client, ready, version]);
  return finders;
}

/** The merchant's rewording of a phrase when there is one (`{count}` kept), the dictionary's otherwise. */
function saidWith(ui: Record<string, string>, key: FinderWord, locale: string | undefined, params?: Record<string, string | number>): string {
  const reworded = ui[key];
  if (typeof reworded !== 'string' || reworded.trim() === '') return finderString(key, locale, params);
  return params ? reworded.replace(/\{(\w+)\}/g, (match, name: string) => (params[name] === undefined ? match : String(params[name]))) : reworded;
}

function pickFinder(finders: AppFinder[], id: string | undefined, pageType: string | null): { finder: AppFinder; placement: AppFinderPlacement | null } | null {
  // Named by the host: drawn wherever the host mounted it. Unnamed: the first finder the dashboard offers on this screen.
  const chosen = id ? finders.find((finder) => finder.id === id) : finders.find((finder) => finder.placements.length === 0 || finder.placements.some((p) => placementOffered(p, pageType)));
  if (!chosen) return null;
  return { finder: chosen, placement: chosen.placements.find((p) => placementOffered(p, pageType)) ?? null };
}

export function SelwiseFinder(props: SelwiseFinderProps): ReactElement | null {
  const finders = useSelwiseFinders();
  const screen = useScreen();
  const locale = useLocale();
  const [openState, setOpenState] = useState(false);
  const picked = pickFinder(finders, props.finderId, screen.pageType);
  const client = useSelwise();
  const controlled = props.open !== undefined;
  const open = controlled ? props.open === true : openState;
  const variant = props.variant ?? 'card';
  const found = picked?.finder.id ?? null;
  const placementId = picked?.placement?.id ?? variant;

  // The entry point counts as shown once per mount (basis `drawn`: native screens have no viewability signal of their own).
  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (!found || variant === 'none' || counted.current === found) return;
    counted.current = found;
    client.track('impression', { entityType: FINDER_ENTITY, entityId: found, metadata: { impressionBasis: 'drawn', surface: variant, placement: placementId } });
  }, [client, found, variant, placementId]);

  if (!picked) return null;
  const { finder, placement } = picked;
  const t = (key: FinderWord, params?: Record<string, string | number>) => saidWith(finder.ui, key, locale, params);
  const title = finder.title || t('title');
  const label = placement?.label || t('launcher');
  const close = () => {
    if (!controlled) setOpenState(false);
    props.onClose?.();
  };
  const lookValue: LookValue = { look: finder.look, ui: finder.ui, welcome: finder.welcome };
  const entry = h(LookContext.Provider, { value: lookValue }, h(FinderEntry, { variant, title, label, placement, style: props.style, intro: finder.welcome || t('inlineIntro'), start: t('start'), onOpen: () => setOpenState(true) }));
  return h(Fragment, null, entry, open ? h(FinderPanel, { finder, placementId, onClose: close, onAdded: props.onAdded }) : null);
}

/**
 * What the app draws to offer the finder: a card, one button or the floating launcher. The launcher takes the look's shape,
 * size and icon-only, the placement's icon, corner and gaps, and waits `delaySeconds` before it appears.
 */
function FinderEntry(props: {
  variant: 'card' | 'button' | 'floating' | 'none';
  title: string;
  label: string;
  intro: string;
  start: string;
  placement: AppFinderPlacement | null;
  style?: StyleProp<ViewStyle>;
  onOpen: () => void;
}): ReactElement | null {
  const accent = useAccent();
  const { look } = useLook();
  const { placement, variant } = props;
  const [waited, setWaited] = useState((placement?.delaySeconds ?? 0) <= 0);
  useEffect(() => {
    const wait = placement?.delaySeconds ?? 0;
    if (variant !== 'floating' || wait <= 0) return undefined;
    const timer = setTimeout(() => setWaited(true), wait * 1000);
    return () => clearTimeout(timer);
  }, [variant, placement?.delaySeconds]);

  if (variant === 'card') {
    return h(
      View,
      { style: [sheet.card, props.style], accessibilityRole: 'summary' },
      h(Text, { style: [sheet.cardTitle, accent.ink], accessibilityRole: 'header' }, props.title),
      h(Text, { style: [sheet.note, accent.body] }, props.intro),
      h(Pressable, { onPress: props.onOpen, accessibilityRole: 'button', style: [sheet.primary, accent.primary] }, h(Text, { style: [sheet.primaryText, accent.primaryText] }, props.start))
    );
  }
  if (variant === 'button') {
    return h(Pressable, { onPress: props.onOpen, accessibilityRole: 'button', accessibilityLabel: props.label, style: [sheet.button, accent.outline, props.style] }, h(Text, { style: [sheet.buttonText, accent.ink] }, props.label));
  }
  if (variant !== 'floating' || !waited) return null;
  const glyph = placement?.icon ? LAUNCHER_GLYPHS[placement.icon] : undefined;
  const iconOnly = look.launcher?.iconOnly === true && Boolean(glyph);
  const corner = placement?.corner ?? 'bottom_right';
  const size = look.launcher?.size === 'sm' ? 40 : look.launcher?.size === 'lg' ? 56 : 48;
  const shape = look.launcher?.shape ?? 'pill';
  const gapX = placement?.offsetX && placement.offsetX > 0 ? placement.offsetX : 16;
  const gapY = placement?.offsetY && placement.offsetY > 0 ? placement.offsetY : 16;
  const host: ViewStyle = { position: 'absolute', bottom: gapY, ...(corner === 'bottom_left' ? { left: gapX, alignItems: 'flex-start' } : corner === 'bottom_center' ? { left: 0, right: 0, alignItems: 'center' } : { right: gapX, alignItems: 'flex-end' }) };
  const button: ViewStyle = {
    minHeight: size,
    minWidth: iconOnly || shape === 'round' ? size : undefined,
    paddingHorizontal: iconOnly ? 0 : 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    borderRadius: shape === 'square' ? 8 : 999,
  };
  return h(
    View,
    { pointerEvents: 'box-none', style: host },
    h(
      Pressable,
      { onPress: props.onOpen, accessibilityRole: 'button', accessibilityLabel: props.label, style: [sheet.floating, accent.primary, button, props.style] },
      glyph ? h(Text, { style: [sheet.floatingText, accent.primaryText, { fontSize: 18, marginRight: iconOnly ? 0 : 8 }] }, glyph) : null,
      iconOnly ? null : h(Text, { style: [sheet.floatingText, accent.primaryText] }, props.label)
    )
  );
}

// --- the panel ----------------------------------------------------------------

function FinderPanel(props: { finder: AppFinder; placementId: string; onClose: () => void; onAdded?: (product: SelwiseProduct) => void }): ReactElement {
  const client = useSelwise();
  const locale = useLocale();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<FinderRunState>({ response: null, loading: true, error: false, notice: null });
  const run = useMemo(
    () =>
      new FinderRun({
        finderId: props.finder.id,
        placementId: props.placementId,
        pageProduct: () => client.getProduct()?.itemCode?.trim() || null,
        step: (request, sessionId) => client.finderStep(props.finder.id, request, sessionId),
        track: (name, metadata) => client.track(name, { entityType: FINDER_ENTITY, entityId: props.finder.id, metadata }),
      }),
    [client, props.finder.id, props.placementId]
  );
  useEffect(() => {
    const stop = run.subscribe(setState);
    void run.begin();
    return () => {
      stop();
      run.dispose();
    };
  }, [run]);

  const t = useCallback((key: FinderWord, params?: Record<string, string | number>) => saidWith(props.finder.ui, key, locale, params), [locale, props.finder.ui]);
  const say = useCallback((key: FinderFlowWord, params: Record<string, string | number>) => saidWith(props.finder.ui, key, locale, params), [locale, props.finder.ui]);
  const lookValue = useMemo<LookValue>(() => ({ look: props.finder.look, ui: props.finder.ui, welcome: props.finder.welcome }), [props.finder.look, props.finder.ui, props.finder.welcome]);
  const panelLook = props.finder.look;
  const surface = color(panelLook.colors?.surface, '#fff');
  const animation = panelLook.panel?.animation === 'none' ? 'none' : panelLook.panel?.animation === 'fade' ? 'fade' : 'slide';
  const send = useCallback((request: FinderStepRequest) => void run.send(request), [run]);
  const response = state.response;
  const card = useFinderCard({ response, finderId: props.finder.id, onAdded: props.onAdded });

  return h(
    LookContext.Provider,
    { value: lookValue },
    h(
    Modal,
    { visible: true, animationType: animation, onRequestClose: props.onClose },
    h(
      View,
      { style: [sheet.panel, { backgroundColor: surface, paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) }], accessibilityViewIsModal: true },
      h(
        View,
        { style: sheet.header },
        h(Text, { style: [sheet.title, { color: color(panelLook.colors?.text, '#111') }], accessibilityRole: 'header' }, props.finder.title || t('title')),
        h(Pressable, { onPress: props.onClose, accessibilityRole: 'button', accessibilityLabel: t('close'), hitSlop: 12 }, h(Text, { style: sheet.close }, '×'))
      ),
      h(
        View,
        { style: { flex: 1 } },
        h(
          ScrollView,
          { keyboardShouldPersistTaps: 'handled', contentContainerStyle: { paddingBottom: 16 } },
          response ? h(Chips, { response, send, t, say }) : null,
          h(Status, { state, t }),
          state.error ? h(ErrorView, { t, onRetry: () => void run.retry() }) : response ? h(Screen, { response, send, t, say, card }) : h(Text, { style: sheet.note }, t('loading'))
        ),
        card.overlay
      ),
      response && !state.error ? h(Footer, { response, send, t, loading: state.loading }) : null
    )
    )
  );
}

function Status(props: { state: FinderRunState; t: (key: FinderWord, params?: Record<string, string | number>) => string }): ReactElement | null {
  const { state, t } = props;
  const response = state.response;
  if (!response) return null;
  const parts: string[] = [];
  const accent = useAccent();
  const style = useLook().look.progress ?? 'text';
  const asking = response.phase === 'question' && response.progress.limit > 0;
  const place = Math.min(response.progress.answered + 1, Math.max(response.progress.limit, 1));
  if (asking && style !== 'none') {
    parts.push(t('progress', { answered: place, limit: response.progress.limit }));
  }
  if (response.phase !== 'opening') {
    parts.push(response.candidates === 0 ? t('matchingNone') : response.candidates === 1 ? t('matchingOne') : t('matching', { count: response.candidates }));
  }
  return h(
    View,
    null,
    asking && style === 'bar'
      ? h(
          View,
          { accessible: false, style: sheet.progressTrack },
          h(View, { style: [sheet.progressFill, { backgroundColor: accent.brand, width: `${Math.round(((place - 0.5) / Math.max(response.progress.limit, 1)) * 100)}%` }] })
        )
      : null,
    h(Text, { style: [sheet.note, accent.body], accessibilityLiveRegion: 'polite' }, parts.join(' · ')),
    state.notice === 'expired' ? h(Text, { style: sheet.notice, accessibilityLiveRegion: 'polite' }, t('expired')) : null
  );
}

function Chips(props: { response: FinderStepResponse; send: (request: FinderStepRequest) => void; t: (key: FinderWord, params?: Record<string, string | number>) => string; say: (key: FinderFlowWord, params: Record<string, string | number>) => string }): ReactElement | null {
  const { response, send, t, say } = props;
  const accent = useAccent();
  if (!response.start && response.selections.length === 0) return null;
  return h(
    View,
    { style: sheet.chips, accessibilityLabel: t('chips') },
    // Where the shopper started ("Kadın"): context, not a choice to take off — "Back" leaves it (the web's `drawChips`).
    response.start
      ? h(View, { key: 'start', style: [sheet.chip, accent.outline, accent.primary] }, h(Text, { style: [sheet.chipText, accent.primaryText] }, wireText(response.start.label)))
      : null,
    ...response.selections.map((selection) => {
      const text = selection.budget ? budgetLabel(selection.budget, say, (amount) => money(amount, response.currency)) : selection.values.join(', ') || wireText(selection.label);
      return h(
        Pressable,
        { key: selection.question, onPress: () => send(removeRequest(selection)), accessibilityRole: 'button', accessibilityLabel: t('removeChip', { choice: text }), style: [sheet.chip, accent.outline] },
        h(Text, { style: [sheet.chipText, accent.ink] }, `${text} ×`)
      );
    })
  );
}

function Screen(props: {
  response: FinderStepResponse;
  send: (request: FinderStepRequest) => void;
  t: (key: FinderWord, params?: Record<string, string | number>) => string;
  say: (key: FinderFlowWord, params: Record<string, string | number>) => string;
  card: FinderCard;
}): ReactElement {
  const { response, send, t, say } = props;
  const accent = useAccent();
  const { welcome } = useLook();
  const screen = screenOf(response);
  if (screen === 'opening') {
    return h(
      View,
      null,
      welcome ? h(Text, { style: [sheet.note, accent.body] }, welcome) : null,
      // The opening asks like every other screen (the web's `drawOpening`): a question over its buttons.
      h(Text, { style: [sheet.question, accent.ink, accent.body], accessibilityRole: 'header' }, t('openingPrompt')),
      ...(response.opening ?? []).map((opening) =>
        h(Pressable, { key: opening.id, onPress: () => send(openRequest(opening.id)), accessibilityRole: 'button', style: [sheet.option, accent.option, accent.cards] }, h(Text, { style: [sheet.optionText, accent.ink, accent.body] }, wireText(opening.label)))
      )
    );
  }
  if (screen === 'question' && response.question) return h(QuestionView, { response, question: response.question, send, t, say });
  if (screen === 'results') return h(ResultsView, { response, send, t, say, card: props.card });
  return h(
    View,
    null,
    h(Text, { style: [sheet.question, accent.ink, accent.body], accessibilityRole: 'header' }, t('noMatchTitle')),
    h(Text, { style: sheet.note }, t('noMatchBody')),
    ...(response.relaxations ?? []).map((relaxation) => {
      const choice = wireText(relaxation.label);
      const text = relaxation.action === 'widen' ? t('relaxWiden', { count: relaxation.count }) : t('relaxRemove', { choice, count: relaxation.count });
      return h(Pressable, { key: `${relaxation.question}:${relaxation.action}`, onPress: () => send(relaxRequest(relaxation)), accessibilityRole: 'button', style: [sheet.secondary, accent.outline] }, h(Text, { style: [sheet.secondaryText, accent.ink] }, text));
    })
  );
}

function QuestionView(props: {
  response: FinderStepResponse;
  question: FinderQuestionView;
  send: (request: FinderStepRequest) => void;
  t: (key: FinderWord, params?: Record<string, string | number>) => string;
  say: (key: FinderFlowWord, params: Record<string, string | number>) => string;
}): ReactElement {
  const { response, question, send, t, say } = props;
  const accent = useAccent();
  // The choice being built belongs to THIS screen (the server's answer object), not to the question's id: kept by id,
  // a size answered on tap left its empty draft behind, and "Back" to it drew the recalled answer unpicked.
  const [draft, setDraft] = useState<{ of: FinderQuestionView; values: string[] }>({ of: question, values: selectedValuesOf(question) });
  const values = draft.of === question ? draft.values : selectedValuesOf(question);
  const [ceiling, setCeiling] = useState('');
  const [invalid, setInvalid] = useState(false);
  const tapAnswers = answersOnTap(question);

  const header = h(Text, { style: [sheet.question, accent.ink, accent.body], accessibilityRole: 'header' }, wireText(question.label));
  if (question.type === 'budget') {
    const currency = question.budget?.currency ?? response.currency;
    return h(
      View,
      null,
      header,
      ...(question.budget?.ranges ?? []).map((range, index) => {
        const label = budgetLabel(range, say, (amount) => money(amount, currency));
        return h(
          Pressable,
          { key: `${index}:${label}`, onPress: () => send(budgetRequest(question, { ...(range.min !== undefined ? { min: range.min } : {}), ...(range.max !== undefined ? { max: range.max } : {}) })), accessibilityRole: 'button', accessibilityState: { selected: range.selected }, style: [sheet.option, accent.option, accent.cards, range.selected ? [sheet.optionOn, accent.on] : null] },
          h(Text, { style: [sheet.optionText, accent.ink, accent.body] }, label),
          h(Text, { style: sheet.optionCount }, String(range.count))
        );
      }),
      h(Text, { style: sheet.label }, t('budgetCeiling', { currency: currency ?? '' })),
      h(TextInput, {
        value: ceiling,
        onChangeText: (value: string) => {
          setCeiling(value);
          setInvalid(false);
        },
        keyboardType: 'decimal-pad',
        placeholder: t('budgetCeilingHint'),
        accessibilityLabel: t('budgetCeiling', { currency: currency ?? '' }),
        style: sheet.input,
      }),
      invalid ? h(Text, { style: sheet.error, accessibilityRole: 'alert' }, t('budgetInvalid')) : null,
      h(
        Pressable,
        {
          onPress: () => {
            const max = parseBudgetCeiling(ceiling);
            if (max === null) setInvalid(true);
            else send(budgetRequest(question, { max }));
          },
          accessibilityRole: 'button',
          style: [sheet.secondary, accent.outline],
        },
        h(Text, { style: [sheet.secondaryText, accent.ink] }, t('budgetApply'))
      )
    );
  }
  const helpText = wireText(question.help);
  const optionView = (option: FinderQuestionView['options'][number]) => {
        const label = question.type === 'flag' && isAffirmativeValue(option.value) ? t('yes') : option.label;
        const selected = values.includes(option.value);
        return h(
          Pressable,
          {
            key: option.value,
            onPress: () => {
              if (tapAnswers) send(answerRequest(question, [option.value]));
              else setDraft({ of: question, values: toggleChoice(question, values, option.value) });
            },
            accessibilityRole: question.multiple ? 'checkbox' : 'button',
            accessibilityState: { selected },
            accessibilityLabel: `${label}, ${t('optionCount', { count: option.count })}`,
            style: [sheet.option, accent.option, accent.cards, question.type === 'size_grid' ? sheet.optionGrid : null, selected ? [sheet.optionOn, accent.on] : null],
          },
          // The merchant's own picture for the option replaces the colour dot; the label beside it names the option.
          option.image
            ? h(SelwiseImage, { uri: option.image, style: [sheet.optionImage, accent.optionImage], resizeMode: 'cover' })
            : option.swatch
              ? h(View, { style: [sheet.swatch, { backgroundColor: option.swatch }] })
              : null,
          h(Text, { style: [sheet.optionText, accent.ink, accent.body] }, label),
          h(Text, { style: sheet.optionCount }, String(option.count))
        );
  };
  // A grid that spans several KINDS of size (clothes, shoes, ages…) is one labelled group per kind.
  const groups = question.options.some((option) => option.group) ? Array.from(new Set(question.options.map((option) => option.group ?? 'other'))) : null;
  const gridStyle = question.type === 'size_grid' || question.type === 'color_swatch' ? sheet.grid : null;
  return h(
    View,
    { accessibilityRole: question.multiple ? undefined : 'radiogroup' },
    header,
    helpText ? h(Text, { style: [sheet.note, accent.body] }, helpText) : null,
    groups
      ? h(
          View,
          null,
          ...groups.map((group) =>
            h(
              View,
              { key: group },
              h(Text, { style: [sheet.label, accent.ink], accessibilityRole: 'header' }, t(sizeGroupWord(group))),
              h(View, { style: gridStyle }, ...question.options.filter((option) => (option.group ?? 'other') === group).map(optionView))
            )
          )
        )
      : h(View, { style: gridStyle }, ...question.options.map(optionView)),
    question.ranksOnly ? h(Text, { style: sheet.note }, t('rankingHint')) : null,
    !tapAnswers
      ? h(
          Pressable,
          { onPress: () => send(answerRequest(question, values)), disabled: values.length === 0, accessibilityRole: 'button', accessibilityState: { disabled: values.length === 0 }, style: [sheet.primary, accent.primary, values.length === 0 ? sheet.disabled : null] },
          h(Text, { style: [sheet.primaryText, accent.primaryText] }, t('continue'))
        )
      : null
  );
}

function ResultsView(props: {
  response: FinderStepResponse;
  send: (request: FinderStepRequest) => void;
  t: (key: FinderWord, params?: Record<string, string | number>) => string;
  say: (key: FinderFlowWord, params: Record<string, string | number>) => string;
  card: FinderCard;
}): ReactElement {
  const { response, send, t, say, card } = props;
  const accent = useAccent();
  const products = response.products ?? [];
  return h(
    View,
    null,
    h(Text, { style: [sheet.question, accent.ink, accent.body], accessibilityRole: 'header' }, t('resultsTitle')),
    response.total !== undefined && response.total > products.length ? h(Text, { style: sheet.note }, t('resultsCount', { shown: products.length, total: response.total })) : null,
    ...products.map((item, index) =>
      h(
        View,
        { key: item.unit, style: sheet.result },
        card.renderCard(item, index),
        h(
          View,
          { accessibilityLabel: t('reasons') },
          ...item.reasons.map((reason, i) => {
            const line = reasonLine(reason, say, (amount) => money(amount, response.currency));
            return h(Text, { key: i, style: [sheet.reason, line.kind === 'miss' ? sheet.reasonMiss : line.kind === 'match' ? null : sheet.reasonSoft] }, `${line.mark} ${line.text}`);
          })
        ),
        h(
          View,
          { style: sheet.row },
          h(Pressable, { onPress: () => send(unitRequest('exclude', item)), accessibilityRole: 'button', hitSlop: 8 }, h(Text, { style: [sheet.link, accent.ink] }, t('hide'))),
          h(Pressable, { onPress: () => send(unitRequest('similar', item)), accessibilityRole: 'button', hitSlop: 8 }, h(Text, { style: [sheet.link, accent.ink] }, t('similar')))
        )
      )
    ),
    response.canShowMore
      ? h(Pressable, { onPress: () => send(plainRequest('more')), accessibilityRole: 'button', style: [sheet.secondary, accent.outline] }, h(Text, { style: [sheet.secondaryText, accent.ink] }, t('showMore')))
      : null,
    response.listUrl ? h(ListLink, { url: response.listUrl, label: t('seeAll') }) : null,
    card.overlay
  );
}

function ListLink(props: { url: string; label: string }): ReactElement {
  const navigate = useNavigate();
  const accent = useAccent();
  return h(Pressable, { onPress: () => void navigate({ url: props.url, source: 'finder' }), accessibilityRole: 'link' }, h(Text, { style: [sheet.link, accent.ink] }, props.label));
}

function ErrorView(props: { t: (key: FinderWord) => string; onRetry: () => void }): ReactElement {
  const accent = useAccent();
  return h(
    View,
    null,
    h(Text, { style: [sheet.question, accent.ink, accent.body], accessibilityRole: 'header' }, props.t('errorTitle')),
    h(Text, { style: sheet.note }, props.t('errorBody')),
    h(Pressable, { onPress: props.onRetry, accessibilityRole: 'button', style: [sheet.primary, accent.primary] }, h(Text, { style: [sheet.primaryText, accent.primaryText] }, props.t('retry')))
  );
}

function Footer(props: { response: FinderStepResponse; send: (request: FinderStepRequest) => void; t: (key: FinderWord, params?: Record<string, string | number>) => string; loading: boolean }): ReactElement {
  const { response, send, t, loading } = props;
  const accent = useAccent();
  const question = response.phase === 'question' ? response.question : undefined;
  return h(
    View,
    { style: sheet.footer, pointerEvents: loading ? 'none' : 'auto' },
    response.canGoBack ? h(Pressable, { onPress: () => send(plainRequest('back')), accessibilityRole: 'button', style: [sheet.secondary, accent.outline] }, h(Text, { style: [sheet.secondaryText, accent.ink] }, t('back'))) : null,
    question?.skippable
      ? h(Pressable, { onPress: () => send(skipRequest(question)), accessibilityRole: 'button', style: [sheet.secondary, accent.outline] }, h(Text, { style: [sheet.secondaryText, accent.ink] }, question.type === 'budget' || question.type === 'flag' ? t('noPreference') : t('skip')))
      : null,
    response.phase === 'question' && response.canShowResults
      ? h(Pressable, { onPress: () => send(plainRequest('show')), accessibilityRole: 'button', style: [sheet.primaryFlex, accent.primary] }, h(Text, { style: [sheet.primaryText, accent.primaryText] }, t('showResultsCount', { count: response.candidates })))
      : null,
    response.phase === 'results' || response.phase === 'no_match'
      ? h(Pressable, { onPress: () => send(plainRequest('reset')), accessibilityRole: 'button', style: response.phase === 'no_match' ? [sheet.primaryFlex, accent.primary] : [sheet.secondary, accent.outline] }, h(Text, { style: response.phase === 'no_match' ? [sheet.primaryText, accent.primaryText] : [sheet.secondaryText, accent.ink] }, t('startOver')))
      : null
  );
}

// --- the result cards -----------------------------------------------------------

interface FinderCard {
  renderCard: (item: FinderResultCard, index: number) => ReactElement;
  overlay: ReactElement;
}

/**
 * The channel's product card, with what a press MEANS for a finder: a tap reports `product_click` and
 * opens the product; an add goes to `host.addToCart` as `source: 'finder'` — the size the shopper picked
 * by that row's own basket code — and is reported with `add_to_cart`. The plumbing is the strip's and
 * the search results' (`card/card-surface.ts`).
 */
function useFinderCard(input: { response: FinderStepResponse | null; finderId: string; onAdded?: ((product: SelwiseProduct) => void) | undefined }): FinderCard {
  const { response, finderId } = input;
  const client = useSelwise();
  const host = useSelwiseHost();
  const navigate = useNavigate();
  const locale = useLocale();
  const tokens = getThemeTokens();
  const language = appLanguage(locale);
  const ctx = useCardStyleContext(host.fontFamily, tokens);
  const { toast, show } = useCardToast();
  const { request, choose } = useCardChooser();
  const card = (response?.productCard ?? null) as Record<string, unknown> | null;
  const products = response?.products;
  const onAdded = useRef(input.onAdded);
  onAdded.current = input.onAdded;

  const cardOf = useCallback(
    (product: SelwiseProduct) => products?.find((item) => (item.product as { itemCode?: string }).itemCode === product.itemCode),
    [products]
  );
  const report = useCallback(
    (name: string, item: FinderResultCard, index: number, extra: Record<string, string | number | boolean> = {}) =>
      client.track(name, { entityType: FINDER_ENTITY, entityId: finderId, metadata: cardEventMetadata(item, index, extra) }),
    [client, finderId]
  );
  const say = useCallback((message: string, kind: 'success' | 'error') => {
    if (message) show(message, kind, MESSAGE_SECONDS);
  }, [show]);

  const add = useCallback<CardActions['add']>(
    async (product, index, code) => {
      if (!host.addToCart) return false;
      const item = cardOf(product);
      // The size the shopper picked: that row's own code, final. Otherwise what the card's own chooser resolved.
      const exact = item?.size?.variantCode ?? null;
      let answer: { success?: boolean; message?: string } | void | undefined;
      try {
        answer = await host.addToCart({ code: exact ?? code, quantity: 1, source: 'finder', product });
      } catch {
        answer = { success: false };
      }
      if (!(answer && answer.success === false)) {
        if (item) report('add_to_cart', item, index, exact ? { variantCode: exact } : {});
        onAdded.current?.(product);
        return true;
      }
      const reason = typeof answer.message === 'string' ? answer.message.trim() : '';
      say(reason || finderString('addFailed', locale), 'error');
      return false;
    },
    [host, cardOf, report, say, locale]
  );

  const wishlist = useMemo(() => cardWishlist(host, { source: 'recommendation', surfaceId: finderId }), [host, finderId]);
  const actions = useMemo<CardActions>(
    () => ({
      open: (product, index, url) => {
        const item = cardOf(product);
        if (item) report('product_click', item, index);
        const target = url || product.url;
        if (target) void navigate({ url: target, source: 'finder', entityId: finderId });
      },
      add,
      choose,
      say,
      ...(wishlist ? { wishlist } : {}),
    }),
    [cardOf, report, navigate, finderId, add, choose, say, wishlist]
  );

  const cardTexts = useMemo(() => cardStateTexts(card), [card]);
  const canAdd = typeof host.addToCart === 'function';
  const cart = useMemo<CardEnv['cart']>(
    () => ({
      ctaMode: 'add_to_cart',
      addToCartEnabled: true,
      canAdd,
      reviewButtonText: undefined,
      texts: { default: nonEmpty(finderString('addToCart', locale)), loading: nonEmpty(finderString('adding', locale)), success: nonEmpty(finderString('added', locale)), error: nonEmpty(finderString('addFailed', locale)) },
      cardTexts: { loading: nonEmpty(cardTexts['loading']), success: nonEmpty(cardTexts['success']), error: nonEmpty(cardTexts['error']) },
    }),
    [canAdd, locale, cardTexts]
  );
  const { env, defaultCardEnv } = useCardEnvironment({ card, cart, actions, ctx, hostFont: host.fontFamily, tokens, currency: response?.currency ?? undefined, locale, language });

  const renderCard = useCallback(
    (item: FinderResultCard, index: number) => {
      // A picked size is added by its own code: the card needs no chooser for it.
      const product = (item.size ? { ...(item.product as unknown as SelwiseProduct), variants: [] } : item.product) as unknown as SelwiseProduct;
      return h(SurfaceCard, { product, index, env, defaultCardEnv, actions });
    },
    [env, defaultCardEnv, actions]
  );
  const overlay = h(
    Fragment,
    null,
    h(CardToastView, { toast, tokens }),
    h(VariantSheet, { request, window: env?.tree.variantModal ?? null, chooser: env?.tree.variantChooser ?? null, ctx, currency: response?.currency ?? undefined, locale, language })
  );
  return { renderCard, overlay };
}

function money(amount: number, currency: string | null): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'EUR', maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
  } catch {
    return `${amount} ${currency ?? ''}`.trim();
  }
}

const sheet = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#d4d4d4', borderRadius: 8, padding: 14, marginVertical: 12 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: '#111' },
  button: { alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: '#111', borderRadius: 8 },
  buttonText: { fontSize: 14, color: '#111' },
  floatingHost: { position: 'absolute', right: 16, bottom: 16, left: 16, alignItems: 'flex-end' },
  floating: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999, backgroundColor: '#111' },
  floatingText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  panel: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 18, fontWeight: '600', color: '#111', flex: 1 },
  close: { fontSize: 28, lineHeight: 28, color: '#111' },
  note: { fontSize: 13, color: '#555', marginVertical: 6 },
  notice: { fontSize: 13, color: '#111', backgroundColor: '#f0f0f0', padding: 8, borderRadius: 6, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  chip: { borderWidth: 1, borderColor: '#111', borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10, marginRight: 6, marginBottom: 6 },
  chipText: { fontSize: 13, color: '#111' },
  question: { fontSize: 17, fontWeight: '600', color: '#111', marginTop: 8, marginBottom: 10 },
  label: { fontSize: 13, color: '#111', marginTop: 14, marginBottom: 4 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#bbb', borderRadius: 8, marginBottom: 8 },
  optionGrid: { width: 72, marginRight: 8, justifyContent: 'center' },
  optionOn: { borderColor: '#111', borderWidth: 2 },
  optionText: { fontSize: 15, color: '#111', flexShrink: 1 },
  optionCount: { fontSize: 12, color: '#666', marginLeft: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  swatch: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#999', marginRight: 8 },
  optionImage: { width: 32, height: 32, borderRadius: 6, marginRight: 8 },
  input: { borderWidth: 1, borderColor: '#bbb', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 10, fontSize: 16, color: '#111' },
  error: { color: '#b00020', fontSize: 13, marginTop: 6 },
  primary: { alignSelf: 'stretch', alignItems: 'center', marginTop: 14, paddingVertical: 14, borderRadius: 8, backgroundColor: '#111' },
  primaryFlex: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 8, backgroundColor: '#111', marginLeft: 8 },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  secondary: { alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#111', marginTop: 8 },
  secondaryText: { color: '#111', fontSize: 15 },
  disabled: { opacity: 0.4 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.1)', overflow: 'hidden', marginTop: 6 },
  progressFill: { height: 4, borderRadius: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', paddingTop: 8 },
  result: { marginBottom: 20 },
  reason: { fontSize: 12, color: '#111', marginTop: 2 },
  reasonSoft: { color: '#666' },
  reasonMiss: { color: '#b00020' },
  row: { flexDirection: 'row', marginTop: 6 },
  link: { fontSize: 13, color: '#111', textDecorationLine: 'underline', marginRight: 16, marginTop: 4 },
});
