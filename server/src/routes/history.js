import { Router } from 'express';
import { getStore } from '../db/store.js';
import { requireAuth } from '../middleware/auth.js';

export const historyRouter = Router();

historyRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const questions = await store.getQuestionsByUserId(req.user.id);
    const feedback = await store.getFeedbackByQuestionIds(questions.map((q) => q.id));
    const feedbackByQuestion = new Map(feedback.map((item) => [item.questionId, item]));
    res.json({
      questions: questions.map((item) => ({
        ...item,
        feedback: feedbackByQuestion.get(item.id) || null
      }))
    });
  } catch (err) {
    next(err);
  }
});
