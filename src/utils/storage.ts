import type { PersistedStore } from '../types/invoice';

const DB_NAME = 'invoice-finder';
const STORE_NAME = 'kv';
const STATE_KEY = 'state';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPersistedStore(): Promise<PersistedStore> {
  try {
    const db = await openDb();
    const val = await new Promise<Partial<PersistedStore> | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as Partial<PersistedStore> | undefined);
      req.onerror = () => reject(req.error);
    });
    return {
      datasets: val?.datasets ?? {},
      hideSample: Boolean(val?.hideSample),
    };
  } catch {
    return { datasets: {}, hideSample: false };
  }
}

export async function savePersistedStore(store: PersistedStore): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(
        { datasets: store.datasets, hideSample: store.hideSample },
        STATE_KEY,
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}
