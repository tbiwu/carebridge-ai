import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const isProduction = process.env.NODE_ENV === 'production';

function resolveCorsOrigin() {
  const raw = process.env.CLIENT_ORIGIN;
  if (!raw) return isProduction ? true : 'http://localhost:5173';
  if (raw === '*' || raw === 'true') return true;
  const origins = raw.split(',').map((item) => item.trim()).filter(Boolean);
  return origins.length === 1 ? origins[0] : origins;
}

export const config = {
  port: Number(process.env.PORT) || (isProduction ? 8080 : 4000),
  clientOrigin: resolveCorsOrigin(),
  dataStore: (process.env.DATA_STORE || 'json').toLowerCase(),
  databaseUrl: process.env.DATABASE_URL || '',
  sessionSecret: process.env.SESSION_SECRET || 'carebridge-academic-prototype-change-me',
  tokenTtlMs: 12 * 60 * 60 * 1000,
  isProduction
};
