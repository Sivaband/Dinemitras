/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DB_NAME = 'DinemitrasOfflineDB';
const DB_VERSION = 1;

export interface OfflineAction {
  id: string;
  type: 'CREATE_SESSION' | 'ADD_ITEMS' | 'UPDATE_ITEM' | 'SETTLE_BILL' | 'PRINT_LOG' | 'TABLE_UPDATE';
  data: any;
  timestamp: string;
  offline_uuid?: string;
}

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('IndexedDB open error:', event);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = request.result;
      
      // Create master data caches
      const cacheStores = ['menu_categories', 'menu_items', 'restaurants', 'tables', 'coupons'];
      cacheStores.forEach((store) => {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store);
        }
      });

      // Create offline outbox store
      if (!db.objectStoreNames.contains('offline_outbox')) {
        db.createObjectStore('offline_outbox', { keyPath: 'id' });
      }

      // Create state backups store
      if (!db.objectStoreNames.contains('backups')) {
        db.createObjectStore('backups');
      }
    };
  });
}

export async function saveCache(storeName: string, data: any): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.put(data, 'all');

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getCache(storeName: string): Promise<any> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.get('all');

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function saveBackup(key: string, value: any): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('backups', 'readwrite');
    const store = transaction.objectStore('backups');
    const request = store.put(value, key);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getBackup(key: string): Promise<any> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('backups', 'readonly');
    const store = transaction.objectStore('backups');
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function queueAction(
  type: OfflineAction['type'],
  data: any,
  offlineUuid?: string
): Promise<string> {
  const db = await initDB();
  const id = `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const action: OfflineAction = {
    id,
    type,
    data,
    timestamp: new Date().toISOString(),
    offline_uuid: offlineUuid,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('offline_outbox', 'readwrite');
    const store = transaction.objectStore('offline_outbox');
    const request = store.put(action);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(request.error);
  });
}

export async function getPendingActions(): Promise<OfflineAction[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('offline_outbox', 'readonly');
    const store = transaction.objectStore('offline_outbox');
    const request = store.getAll();

    request.onsuccess = () => {
      const actions = request.result || [];
      // Sort chronologically by timestamp
      actions.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      resolve(actions);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function removeAction(id: string): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('offline_outbox', 'readwrite');
    const store = transaction.objectStore('offline_outbox');
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getStorageSize(): Promise<number> {
  const db = await initDB();
  const storeNames = Array.from(db.objectStoreNames);
  let totalBytes = 0;

  for (const storeName of storeNames) {
    const bytes = await new Promise<number>((resolve) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        const json = JSON.stringify(request.result);
        resolve(new Blob([json]).size);
      };
      request.onerror = () => resolve(0);
    });
    totalBytes += bytes;
  }

  return totalBytes;
}
