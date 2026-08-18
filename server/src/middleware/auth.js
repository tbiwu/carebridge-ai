import { config } from '../config.js';
import { getStore } from '../db/store.js';

const sessions = new Map();

export function createSession(user) {
  const token = `${user.id}.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 12)}`;
  sessions.set(token, {
    userId: user.id,
    expiresAt: Date.now() + config.tokenTtlMs
  });
  return token;
}

export function destroySession(token) {
  sessions.delete(token);
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return '';
}

export async function requireAuth(req, res, next) {
  try {
    const token = readToken(req);
    const session = token ? sessions.get(token) : null;
    if (!session || session.expiresAt < Date.now()) {
      if (token) sessions.delete(token);
      return res.status(401).json({
        error: 'Please sign in again to continue.',
        code: 'UNAUTHENTICATED'
      });
    }

    const { store } = await getStore();
    const user = await store.getUserById(session.userId);
    if (!user) {
      return res.status(401).json({
        error: 'Please sign in again to continue.',
        code: 'UNAUTHENTICATED'
      });
    }

    const { password, ...safeUser } = user;
    req.user = safeUser;
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

export function publicUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}
