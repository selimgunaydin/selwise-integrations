// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/shopper-strings-core.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * What the widget says by ITSELF — the words a shopper reads when the merchant
 * left a field empty: the cookie notice's buttons, "no products found", the
 * look total, a social-proof line.
 *
 * Every one of these used to be an English literal, or a `tr ? … : …` decided
 * from `<html lang>` in five different places. They are one dictionary now,
 * read through `shopperString` with the language the bootstrap resolved
 * (`config.locale.resolved`), so a Turkish store's cookie notice is Turkish
 * without anybody typing it.
 *
 * Turkish and English are complete. Another account language falls back to
 * English for these words until it is added here — EXCEPT the words that are a
 * legal statement (`LEGAL_CAPTIONS`): the lowest-price caption is said in every
 * language an account can be given. The delivery words (`delivery.*`) of those
 * languages are not here: `deliveryCountdownText` / `deliveryShipDayText` ask the
 * platform's own `Intl` for them. The merchant's own text for a field always
 * wins over this dictionary.
 *
 * A subpath of its own (`@selwise/locale-contract/shopper-strings`): the
 * widget imports it from lazy chunks, and nothing else in the package needs
 * to come with it.
 */

export const EN = {
  'search.placeholder': 'Search products...',
  'search.empty': 'No products found',
  'search.error': 'Search is temporarily unavailable',
  'search.viewAll': 'View all results',
  'search.close': 'Close search',
  'search.clear': 'Clear search',
  'search.header': 'Search',
  'search.loading': 'Searching...',
  'search.didYouMean': 'Did you mean?',
  'search.inStock': 'In stock',
  'search.outOfStock': 'Out of stock',
  'search.categories': 'Categories',
  'search.all': 'All',
  'search.categoryRemove': 'Remove category filter',
  'search.footer': '{total} results',
  'search.showing': 'Showing {shown} of {total}',
  'search.refine': 'Try a shorter or more general term.',
  'search.recentSearches': 'Recent searches',
  'search.clearRecent': 'Clear',
  'search.popularSearches': 'Popular searches',
  'search.popularCategories': 'Popular categories',
  'search.popularProducts': 'Popular products',
  'cart.add': 'Add to cart',
  'cart.adding': 'Adding...',
  'cart.added': 'Added!',
  'cart.error': 'Could not add',
  // What the add-to-cart toast says (Design -> Recommendations -> Cart -> After add).
  'cart.toast.added': 'Added to your cart',
  'cart.toast.outOfStock': 'This option is out of stock',
  'cart.toast.chooseOption': 'Choose an option first',
  'cart.toast.limit': 'The limit for this product in your cart is reached',
  'cart.toast.network': 'Connection problem. Please try again',
  'cart.toast.failed': 'Could not add to your cart',
  // The store's own script took the add and cannot say how it went: not "added".
  'cart.toast.handedOver': 'Sent to the store',
  // The window a card opens to ask which option (size, number) goes in the basket.
  'cart.chooseOption': 'Choose an option',
  // The window that asks the sizes of several products at once (Shop the Look's "add all").
  'cart.chooseSizes': 'Choose your sizes',
  'cart.soldOut': 'Sold out',
  'cart.close': 'Close',
  // A campaign's close button and the name of its popup, for a screen reader.
  'campaign.close': 'Close',
  'campaign.dialog': 'Message',

  'consent.headline': 'We use cookies',
  'consent.description': 'We use cookies to run this site, measure how it is used and personalise what you see.',
  'consent.accept': 'Accept all',
  'consent.decline': 'Reject optional',
  'consent.customize': 'Customize',
  'consent.save': 'Save preferences',
  'consent.back': 'Back',
  'consent.customizeTitle': 'Customize your preferences',
  'consent.reopen': 'Cookie preferences',
  'consent.alwaysOn': 'always on',
  'consent.necessary.label': 'Essential',
  'consent.necessary.description': 'Required for the site to work',
  'consent.analytics.label': 'Analytics',
  'consent.analytics.description': 'How the site is used',
  'consent.marketing.label': 'Marketing',
  'consent.marketing.description': 'Personalised offers and ads',
  'consent.preferences.label': 'Preferences',
  'consent.preferences.description': 'Remembers your settings',

  'newsletter.success': 'You are subscribed.',
  'newsletter.pending': 'Please check your inbox and confirm your subscription.',
  'newsletter.invalidEmail': 'Please enter a valid email address.',
  'newsletter.invalidPhone': 'Enter a valid mobile number (e.g. {example}).',
  'newsletter.phoneNeedsCountry': 'Write the number with its country code (e.g. {example}).',
  // One sentence per reason a typed number is refused (`PhoneProblem`), each with the example of the country the form is pointed at.
  'newsletter.phoneTooShort': 'That number is too short. Enter a mobile number such as {example}.',
  'newsletter.phoneTooLong': 'That number is too long. Enter a mobile number such as {example}.',
  'newsletter.phoneLetters': 'A phone number has digits only, no letters (e.g. {example}).',
  'newsletter.phoneNotMobile': 'That looks like a landline. Enter a mobile number such as {example}.',
  'newsletter.phoneNotUsed': 'We did not use your phone number: tick the SMS or WhatsApp box to hear from us there.',
  // One sentence per reason a typed number is refused (`PhoneProblem`), each with the example of the country the form is pointed at.
  'newsletter.phoneLabel': 'Your phone number',
  'newsletter.emailPlaceholder': 'Your email address',
  'newsletter.phoneNationalPlaceholder': 'Phone number',
  'newsletter.countryLabel': 'Country code',
  'newsletter.successWhatsapp': 'You are subscribed. You will receive our offers on WhatsApp too.',
  'newsletter.phonePlaceholder': '0555 000 11 22',
  'newsletter.failed': 'Unable to subscribe right now.',
  'newsletter.privacyNotice': 'How we process your data',
  // The consent lines beside the phone field, when the merchant wrote none. WhatsApp's is the
  // platform's own wording for an EXPLICIT agreement to commercial messages and names the way out.
  'newsletter.smsConsent': 'I agree to receive SMS updates about offers and orders.',
  'newsletter.whatsappConsent':
    'I explicitly agree to receive commercial messages about offers and product updates on WhatsApp. I can opt out at any time by replying "STOP".',

  // The three games (spin_wheel, scratch_card, gift_box): what they say when the merchant wrote nothing.
  'game.spin': 'Spin',
  'game.scratch': 'Scratch',
  'game.open': 'Open the gift',
  'game.wheel': 'Prize wheel',
  'game.card': 'Scratch card',
  'game.box': 'Gift box',
  'game.reveal': 'Scratch to reveal your prize, or press Enter',
  'game.won': 'You won',
  'game.code': 'Your code',
  'game.copy': 'Copy code',
  'game.copied': 'Copied',
  'game.expires': 'Valid until {date}',
  'game.failed': 'Something went wrong. Please try again.',
  // Beside the e-mail field of a game: what the address is for (information, not a permission),
  // and the OPTIONAL, separate tick for marketing (never a condition of playing).
  'game.emailNotice': 'We use your e-mail address only to give you your prize.',
  'game.emailLabel': 'E-mail',
  'game.emailPlaceholder': 'you@example.com',
  'game.hint': 'Scratch the card to reveal your prize',
  'game.copyFailed': 'Select the code and copy it',
  'game.terms': 'Participation terms',
  'game.marketingConsent': 'I agree to receive offers and news by e-mail. (Optional; you can unsubscribe at any time.)',

  'look.total': 'Look total',
  'look.addAll': 'Add all to basket',
  'addAll.added': '{added} of {requested} added to the basket',
  'addAll.needsSize': 'choose a size for {count}',
  'addAll.failed': '{count} could not be added',
  'addAll.handedOver': '{count} sent to the store',

  // Shop the Look: the picture's accessible name and what a point announces.
  'shopLook.region': 'Shop the look',
  'shopLook.point': 'View product: {title}',
  'shopLook.hint': 'Tap the dots to see the products',
  'shopLook.prev': 'Previous look',
  'shopLook.next': 'Next look',

  'socialProof.cart': '{count} people added this to their basket',
  'socialProof.views': '{count} people viewed this product',

  'button.default': 'Click me',

  // A product card's buttons, when the card names none of its own.
  'card.addToCart': 'Add to Cart',
  'card.review': 'Review',
  'card.quickView': 'Quick View',
  'card.viewProduct': 'View Product',
  'card.view': 'View',
  'card.wishlist': 'Add to wishlist',
  // The caption of a card's lowest-price node: the lowest price of the 30 days before the discount.
  'card.lowestPrice30d': 'Lowest price in the last 30 days',
  // The delivery promise (`{delivery.*}`, `@selwise/widget-contract/delivery`): the day an order
  // leaves the warehouse, and the time left to order for it.
  'delivery.today': 'today',
  'delivery.tomorrow': 'tomorrow',
  'delivery.countdown.dh': '{days}d {hours}h',
  'delivery.countdown.hm': '{hours}h {minutes}m',
  'delivery.countdown.m': '{minutes}m',

  // A shared basket (`@selwise/tracking-contract/shared-cart`): the sender's button and share
  // sheet, and the result the person who opens the link reads.
  'sharedCart.button': 'Share my basket',
  'sharedCart.title': 'Shared basket',
  'sharedCart.added': '{added} of {requested} added to your basket',
  'sharedCart.soldOut': '{count} sold out',
  'sharedCart.needsSize': 'choose a size for {count}',
  'sharedCart.failed': '{count} could not be added',
  'sharedCart.expired': 'This basket link has expired.',
  'sharedCart.unknown': 'This basket link could not be found.',
  'sharedCart.unavailable': 'The shared basket could not be opened right now. Please try again.',
  'sharedCart.lineAdded': 'Added',
  'sharedCart.lineSoldOut': 'Sold out',
  'sharedCart.lineNeedsSize': 'No size chosen',
  'sharedCart.lineFailed': 'Could not be added',
  'sharedCart.unnamed': 'Product',
  'sharedCart.chooseSizes': 'Choose sizes for this shared basket',
  'sharedCart.close': 'Close',
  'sharedCart.shareTitle': 'My basket',
  'sharedCart.shareText': 'Take a look at my basket',
  'sharedCart.copied': 'Link copied',
  'sharedCart.empty': 'Your basket is empty',
  'sharedCart.unreadable': 'This basket cannot be shared',
  'sharedCart.shareFailed': 'Could not make the link',
  'sharedCart.unsupported': 'This store cannot open shared baskets.',
  'sharedCart.alreadyOpened': 'You already opened this basket link; its products were added to your basket on this device.',
  'sharedCart.goToBasket': 'Go to basket',
  'sharedCart.tooMany': 'Your basket is too big to share (up to {lines} products, {quantity} of each).',
  'sharedCart.unshareable': 'A personalised or subscription product in your basket cannot be shared.',
  'sharedCart.ready': 'Link ready: tap again to share',
  'sharedCart.rateLimited': 'Too many links were made just now. Try again in a minute.',
  'sharedCart.preparing': 'Preparing the link…',
  'sharedCart.copyLink': 'Copy link',
  'sharedCart.shareWhatsApp': 'Share on WhatsApp',
  'sharedCart.shareEmail': 'Send by email',
  'sharedCart.shareSms': 'Send by SMS',
  'sharedCart.shareTelegram': 'Share on Telegram',
  'sharedCart.copyBoxButton': 'Copy',
  'sharedCart.linkField': 'Basket link',
  'sharedCart.lineSize': 'Size {size}',
  // A coupon code's box in a campaign (`couponBox`): the copy and apply buttons and what they answer.
  'coupon.copy': 'Copy',
  'coupon.copied': 'Copied',
  'coupon.copyFailed': 'Select the code and copy it',
  'coupon.apply': 'Apply to cart',
  'coupon.applying': 'Applying...',
  'coupon.applied': 'Applied to your cart',
  'coupon.handedOver': 'It will be applied at checkout',
  'coupon.rejected': 'This code could not be applied',
  'coupon.failed': 'Could not apply the code. Please try again',
} as const;

export type ShopperStringKey = keyof typeof EN;


/**
 * A caption the law asks for is said in the shopper's own language whichever
 * language the account's surfaces speak (`ACCOUNT_LOCALE_OPTIONS`, every one):
 * "the lowest price in the last 30 days" is the Omnibus Directive's sentence
 * and an English one on a Polish store is the failure it exists to prevent.
 * Turkish and English are the dictionaries' own words, above.
 */
const LEGAL_CAPTIONS: Partial<Record<ShopperStringKey, Record<string, string>>> = {
  'card.lowestPrice30d': {
    de: 'Niedrigster Preis der letzten 30 Tage',
    fr: 'Prix le plus bas des 30 derniers jours',
    es: 'Precio más bajo de los últimos 30 días',
    it: 'Prezzo più basso degli ultimi 30 giorni',
    nl: 'Laagste prijs van de afgelopen 30 dagen',
    pt: 'Preço mais baixo dos últimos 30 dias',
    pl: 'Najniższa cena z ostatnich 30 dni',
    ro: 'Cel mai mic preț din ultimele 30 de zile',
    bg: 'Най-ниска цена за последните 30 дни',
    el: 'Χαμηλότερη τιμή των τελευταίων 30 ημερών',
    ru: 'Минимальная цена за последние 30 дней',
    uk: 'Мінімальна ціна за останні 30 днів',
    az: 'Son 30 gündə ən aşağı qiymət',
    ka: 'ბოლო 30 დღის ყველაზე დაბალი ფასი',
    ar: 'أدنى سعر خلال آخر 30 يومًا',
    fa: 'کمترین قیمت در ۳۰ روز گذشته',
  },
};

/** A language's phrases: every key, in that language. */
export type ShopperDictionary = Record<ShopperStringKey, string>;

/**
 * The reader over a set of dictionaries. The product reads English and Turkish
 * (`./shopper-strings`); the app preview's frame is built with English alone and
 * is HANDED the one language its channel speaks (`register`) — the Turkish table
 * is ~3KB gzip of a bundle with a hard budget, and a frame shows one language.
 */
export function createShopperStrings(initial: Record<string, ShopperDictionary>) {
  const dictionaries: Record<string, ShopperDictionary> = { ...initial };
  /** The languages this dictionary is complete in (live: `register` adds to it). */
  const locales = Object.keys(dictionaries);

  /**
   * One of the widget's own phrases in `locale` — its primary subtag if the
   * full tag is not here (`en-gb` → `en`), English if neither is. `{name}`
   * placeholders are filled from `params`.
   */
  function shopperString(
    key: ShopperStringKey,
    locale: string | null | undefined,
    params?: Record<string, string | number>,
  ): string {
    const tag = String(locale ?? '').toLowerCase();
    const primary = tag.split('-')[0] ?? '';
    const dictionary = dictionaries[tag] ?? dictionaries[primary];
    const legal = LEGAL_CAPTIONS[key];
    const text = dictionary ? (dictionary[key] ?? EN[key]) : (legal?.[tag] ?? legal?.[primary] ?? EN[key]);
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name: string) =>
      params[name] === undefined ? match : String(params[name]),
    );
  }

  /** Hand a language's phrases over (a patch over English), keyed by its primary subtag. */
  function register(locale: string, words: Partial<ShopperDictionary>): void {
    const primary = locale.toLowerCase().split('-')[0] ?? '';
    if (!primary) return;
    dictionaries[primary] = { ...EN, ...words };
    if (!locales.includes(primary)) locales.push(primary);
  }

  /** The phrases of `locale` (its primary subtag), or null for a language with no table (English is read). */
  function wordsOf(locale: string): ShopperDictionary | null {
    return dictionaries[locale.toLowerCase().split('-')[0] ?? ''] ?? null;
  }

  return { shopperString, locales, register, wordsOf };
}
