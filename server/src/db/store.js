import { config } from '../config.js';
import { createJsonStore } from './jsonStore.js';
import { createPostgresStore } from './postgresStore.js';

let storePromise = null;

export async function getStore() {
  if (!storePromise) {
    storePromise = initStore();
  }
  return storePromise;
}

async function initStore() {
  if (config.dataStore === 'postgres') {
    if (!config.databaseUrl) {
      throw new Error('DATA_STORE=postgres requires DATABASE_URL');
    }
    const store = createPostgresStore(config.databaseUrl);
    await store.ping();
    return { store, mode: 'postgres' };
  }
  return { store: createJsonStore(), mode: 'json' };
}
