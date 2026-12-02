// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/own-value.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * A table's value for a key, or `undefined` when the key is not the table's own
 * — or the `fallback`, when one is given.
 *
 * `@selwise/widget-contract/own-value` — dependency-free, vendored into the app
 * SDK. `TABLE[storedValue] ?? fallback` on a plain object reads the prototype
 * too: a stored `'constructor'` answers with a function, and the style that
 * wanted a number gets one that is not. Every lookup of a stored or user-typed
 * name in a name→value table goes through this.
 */
export function ownValue<T>(table: Readonly<Record<string, T>>, key: unknown, fallback: NoInfer<T>): T;
export function ownValue<T>(table: Readonly<Record<string, T>>, key: unknown): T | undefined;
export function ownValue<T>(table: Readonly<Record<string, T>>, key: unknown, fallback?: NoInfer<T>): T | undefined {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : fallback;
}
