import "@testing-library/jest-dom";
// jsdom (the test DOM environment) doesn't implement IndexedDB — polyfill it so Dexie-backed
// code (offline-db.ts / offline-sync-engine.ts) can run under vitest.
import "fake-indexeddb/auto";
