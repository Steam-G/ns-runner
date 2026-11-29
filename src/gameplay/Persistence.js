import { ALL_ENDINGS_META } from './EndingResolver.js';

export const ENDINGS_STORAGE_KEY = 'naruto_sasuke_endings_v1';

const VALID_ENDING_IDS = new Set(ALL_ENDINGS_META.map((e) => e.id));
const memoryFallbackStore = new Map();

function resolveBrowserStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined') {
      if (globalThis.window && globalThis.window.localStorage) {
        return globalThis.window.localStorage;
      }
      if (globalThis.localStorage) {
        return globalThis.localStorage;
      }
    }
  } catch {
    // Access to localStorage can throw SecurityError in sandboxed contexts
  }
  return null;
}

function safeReadRaw(key, explicitStorage) {
  const storage = resolveBrowserStorage(explicitStorage);
  if (storage && typeof storage.getItem === 'function') {
    try {
      const val = storage.getItem(key);
      if (val !== null && val !== undefined) {
        return val;
      }
    } catch {
      // Fall back to in-memory store
    }
  }
  return memoryFallbackStore.has(key) ? memoryFallbackStore.get(key) : null;
}

function safeWriteRaw(key, value, explicitStorage) {
  memoryFallbackStore.set(key, value);
  const storage = resolveBrowserStorage(explicitStorage);
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(key, value);
    } catch {
      // Ignore quota / security errors; memoryFallbackStore stays updated
    }
  }
}

function safeRemoveRaw(key, explicitStorage) {
  memoryFallbackStore.delete(key);
  const storage = resolveBrowserStorage(explicitStorage);
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Safe localStorage wrapper for unlocked endings under key 'naruto_sasuke_endings_v1'.
 * Supports both instance usage (`new EndingsPersistence()`) and static singleton calls
 * (`EndingsPersistence.unlock(...)`), working seamlessly in browsers and Node/Vitest.
 */
export class EndingsPersistence {
  constructor({ storage = null, storageKey = ENDINGS_STORAGE_KEY } = {}) {
    this._storage = storage;
    this._storageKey = storageKey;
  }

  getUnlocked() {
    const raw = safeReadRaw(this._storageKey, this._storage);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const seen = new Set();
      const valid = [];
      for (const id of parsed) {
        if (typeof id === 'string' && VALID_ENDING_IDS.has(id) && !seen.has(id)) {
          seen.add(id);
          valid.push(id);
        }
      }
      return valid;
    } catch {
      return [];
    }
  }

  unlock(endingId) {
    const current = this.getUnlocked();
    if (typeof endingId !== 'string' || !VALID_ENDING_IDS.has(endingId)) {
      return current;
    }
    if (!current.includes(endingId)) {
      current.push(endingId);
    }
    safeWriteRaw(this._storageKey, JSON.stringify(current), this._storage);
    return [...current];
  }

  isUnlocked(endingId) {
    return this.getUnlocked().includes(endingId);
  }

  getUnlockedCount() {
    return this.getUnlocked().length;
  }

  getAllEndingsMeta() {
    return ALL_ENDINGS_META.map((meta) => ({ ...meta }));
  }

  reset() {
    safeRemoveRaw(this._storageKey, this._storage);
    return [];
  }

  static getUnlocked() {
    return defaultPersistence.getUnlocked();
  }

  static unlock(endingId) {
    return defaultPersistence.unlock(endingId);
  }

  static isUnlocked(endingId) {
    return defaultPersistence.isUnlocked(endingId);
  }

  static getUnlockedCount() {
    return defaultPersistence.getUnlockedCount();
  }

  static getAllEndingsMeta() {
    return defaultPersistence.getAllEndingsMeta();
  }

  static reset() {
    return defaultPersistence.reset();
  }
}

const defaultPersistence = new EndingsPersistence();
