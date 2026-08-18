import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getStore } from '../db/store.js';
import { requireAuth } from '../middleware/auth.js';
import { validateFeedback } from '../middleware/validate.js';

export const feedbackRouter = Router();

feedbackRouter.post('/', requireAuth, validateFeedback, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const question = await store.getQuestionById(req.body.questionId);
    if (!question || question.userId !== req.user.id) {
      return res.status(404).json({
        error: 'That question was not found in your history.',
        code: 'NOT_FOUND'
      });
    }

    const record = {
      id: uuid(),
      questionId: req.body.questionId,
      userId: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment,
      createdAt: new Date().toISOString()
    };

    await store.addFeedback(record);
    res.json({ feedback: record });
  } catch (err) {
    next(err);
  }
});
