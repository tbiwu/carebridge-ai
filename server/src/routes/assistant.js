import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getStore } from '../db/store.js';
import { canAccessPatient } from '../middleware/access.js';
import { requireAuth } from '../middleware/auth.js';
import { validateQuestion } from '../middleware/validate.js';
import { answerQuestion, UNSUPPORTED_ANSWER } from '../services/ragService.js';

export const assistantRouter = Router();

assistantRouter.post('/ask', requireAuth, validateQuestion, async (req, res, next) => {
  try {
    const { patientId, question } = req.body;
    if (!canAccessPatient(req.user, patientId)) {
      return res.status(403).json({
        error: 'You do not have access to that patient record.',
        code: 'FORBIDDEN'
      });
    }

    const { store } = await getStore();
    const [patient, packet] = await Promise.all([
      store.getPatientById(patientId),
      store.getInstructionsByPatientId(patientId)
    ]);

    if (!patient || !packet) {
      return res.status(404).json({
        error: 'No approved discharge instructions are available for this record.',
        code: 'NOT_FOUND'
      });
    }

    const recent = await store.getQuestionsByUserId(req.user.id);
    const last = recent[0];
    if (
      last &&
      last.patientId === patientId &&
      last.question.trim().toLowerCase() === question.trim().toLowerCase() &&
      Date.now() - new Date(last.createdAt).getTime() < 30000
    ) {
      return res.status(409).json({
        error: 'That question was just submitted. Please wait a moment before sending it again.',
        code: 'DUPLICATE'
      });
    }

    const result = answerQuestion(question, packet);
    if (!result.escalated) {
      const incomplete = !result.sources?.length || result.sources.some(
        (source) =>
          !source.sourceDocument || !source.instructionId || !source.revision || !source.category
      );
      if (incomplete) {
        result.answer = UNSUPPORTED_ANSWER;
        result.escalated = true;
        result.sources = [];
      }
    }
    const record = {
      id: uuid(),
      userId: req.user.id,
      patientId,
      question,
      answer: result.answer,
      sources: result.sources,
      escalated: result.escalated,
      safetyFlag: result.safetyFlag,
      createdAt: new Date().toISOString()
    };

    await store.createQuestion(record);
    res.json({
      ...record,
      patientName: patient.name
    });
  } catch (err) {
    next(err);
  }
});
