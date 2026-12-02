// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/size-advisor-strings-pl.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * Polish, as a PATCH over English (every phrase it does not name reads English). Its own file because the app preview's frame
 * (`apps/client` → `preview-app.js`) is under a gzip gate and is handed ONE language by the dashboard
 * (`registerAdvisorWords`), not every table: the webpack build swaps this file for an empty patch there.
 */
import type { SizeAdvisorWord } from './size-advisor-strings.js';

export const PL_PATCH: Partial<Record<SizeAdvisorWord, string>> = {
  button: 'Dobierz mój rozmiar',
  title: 'Dobierz mój rozmiar',
  close: 'Zamknij',
  intro: 'Podaj swoje wymiary. Zostają na tym urządzeniu.',
  heightCm: 'Wzrost (cm)',
  weightKg: 'Waga (kg)',
  chestCm: 'Klatka piersiowa (cm)',
  waistCm: 'Talia (cm)',
  hipCm: 'Biodra (cm)',
  footCm: 'Długość stopy (cm)',
  optional: 'opcjonalnie',
  preference: 'Jak ma leżeć?',
  snug: 'Obcisło',
  regular: 'Normalnie',
  loose: 'Luźno',
  submit: 'Zaproponuj rozmiar',
  missing: 'Brakuje: {fields}',
  suggest: 'Proponujemy rozmiar {size}',
  fitsBest: 'Najlepiej pasuje Ci rozmiar {size}',
  inStock: 'Rozmiar {size} jest dostępny.',
  soldOut: 'Rozmiar {size} jest wyprzedany.',
  add: 'Dodaj rozmiar {size} do koszyka',
  adding: 'Dodawanie…',
  added: 'Dodano do koszyka',
  addFailed: 'Nie udało się dodać. Wybierz rozmiar na stronie.',
  handedOver: 'Przekazano do sklepu. Sprawdź swój koszyk.',
  privacy: 'Nie wysyłamy Twoich wymiarów nigdzie.',
};
