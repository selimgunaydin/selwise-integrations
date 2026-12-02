import { useEffect } from 'react';
import { Alert, Linking } from 'react-native';
import { sharedCartSummary, type SelwiseProduct } from '@selwise/react-native';
import { CURRENCY, LOCALE, STORE_URL, selwise } from './selwise';
import { useStore } from './store';

/**
 * A shared basket in the app: a friend's link (`<store>/?sw_cart=<key>`, opened as a universal link or a
 * deep link) puts the same products, in the same quantities, into THIS app's basket.
 *
 * `Selwise.openSharedCart` reads the key, asks Selwise for the lines (with today's stock) and calls
 * `addToCart` once per line with the real quantity; what came of it is the result, which
 * `sharedCartSummary` words in the shopper's language (the same sentences the storefront says). A size
 * that is gone is reported, or offered through `chooseOptions` when the app draws its own sheet.
 * The link also reaches a link the app was cold-started with (`getInitialURL`).
 */

/** The app's basket takes the catalogue's item code, which is what the link carries. */
async function productByCode(code: string): Promise<SelwiseProduct | null> {
  try {
    const res = await fetch(`${STORE_URL}/api/products/${encodeURIComponent(code)}`);
    if (!res.ok) return null;
    const body = (await res.json()) as { code: string; title: string; price: number; image?: string };
    return {
      id: body.code,
      itemCode: body.code,
      title: body.title,
      price: body.price,
      currency: CURRENCY,
      imageUrl: body.image ? `${STORE_URL}${body.image}` : null,
    };
  } catch {
    return null;
  }
}

export function useSharedCartLinks() {
  const { add } = useStore();

  useEffect(() => {
    const open = async (url: string | null) => {
      if (!url) return;
      const result = await selwise.openSharedCart(url, {
        addToCart: async ({ code, quantity }) => {
          const product = await productByCode(code);
          if (!product) return { success: false };
          // The result is the one the shopper sees: the add is not a button press, so it is not reported as one.
          add(product, quantity ?? 1, { report: false });
          return { success: true };
        },
      });
      // `null`: the link names no shared basket. A link this install already opened answers
      // `already_opened`, which the summary says in words.
      if (!result) return;
      const summary = sharedCartSummary(result, LOCALE.slice(0, 2));
      const detail = summary.lines.map((line) => `${line.title} × ${line.quantity}: ${line.stateText}`).join('\n');
      Alert.alert(summary.title, detail ? `${summary.summary}\n\n${detail}` : summary.summary);
    };

    void Linking.getInitialURL().then(open);
    const subscription = Linking.addEventListener('url', ({ url }) => void open(url));
    return () => subscription.remove();
  }, [add]);
}
