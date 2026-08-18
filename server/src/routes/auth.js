import { Router } from 'express';
import { getStore } from '../db/store.js';
import { createSession, destroySession, publicUser, requireAuth } from '../middleware/auth.js';
import { validateLogin } from '../middleware/validate.js';

export const authRouter = Router();

authRouter.post('/login', validateLogin, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const user = await store.getUserByEmail(req.body.email);
    if (!user || user.password !== req.body.password) {
      return res.status(401).json({
        error: 'We could not sign you in with that email and password. Try a demo account from the list.',
        code: 'INVALID_CREDENTIALS'
      });
    }

    const token = createSession(user);
    res.json({
      token,
      user: publicUser(user),
      message: 'Signed in to the CareBridge educational prototype.'
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  destroySession(req.token);
  res.json({ message: 'Signed out.' });
});
