// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/finder-strings-pl.ts by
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
 * (`registerFinderWords`), not every table: the webpack build swaps this file for an empty patch there.
 */
import type { FinderWord } from './finder-strings.js';

export const PL_PATCH: Partial<Record<FinderWord, string>> = {
  title: 'Wyszukiwarka produktów',
  close: 'Zamknij',
  loading: 'Ładowanie…',
  start: 'Zacznij',
  startOver: 'Zacznij od nowa',
  back: 'Wstecz',
  skip: 'Pomiń',
  noPreference: 'Bez znaczenia',
  yes: 'Tak',
  continue: 'Dalej',
  progress: 'Pytanie {answered} z {limit}',
  matching: 'Pasujących produktów: {count}',
  matchingOne: '1 pasujący produkt',
  matchingNone: 'Brak pasujących produktów',
  showResults: 'Pokaż wyniki',
  showResultsCount: 'Pokaż wyniki ({count})',
  chips: 'Twoje wybory',
  budgetUpTo: 'Do {max}',
  budgetFrom: 'Od {min}',
  budgetAny: 'Dowolna cena',
  resultsTitle: 'Wybrane dla Ciebie',
  seeAll: 'Zobacz wszystko w sklepie',
  hide: 'Nie pokazuj tego',
  similar: 'Pokaż podobne',
  addToCart: 'Dodaj do koszyka',
  addSize: 'Dodaj rozmiar {size} do koszyka',
  added: 'Dodano do koszyka',
  reasonSize: 'Rozmiar {size} jest dostępny',
  reasonBudgetMax: 'Poniżej {max}',
  noMatchTitle: 'Nie znaleźliśmy produktu dla tych wyborów',
  errorTitle: 'Nie możemy teraz załadować produktów',
  retry: 'Spróbuj ponownie',
  launcher: 'Znajdź odpowiedni produkt',
  showMore: 'Pokaż więcej',
  sizeGroupLetter: 'Rozmiary odzieży',
  sizeGroupShoe: 'Rozmiary butów',
  sizeGroupAge: 'Wiek',
  sizeGroupCup: 'Rozmiary biustonoszy',
  sizeGroupOther: 'Inne',
  openingPrompt: 'Czego szukasz?',
};
