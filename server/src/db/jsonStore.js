import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.join(__dirname, '..', 'data', 'seed.json');
const runtimePath = path.join(__dirname, '..', 'data', 'runtime.json');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createJsonStore() {
  let db = null;

  async function load() {
    if (db) return db;
    const seedRaw = await fs.readFile(seedPath, 'utf8');
    const seed = JSON.parse(seedRaw);
    let runtime = { questions: [], feedback: [] };
    try {
      const runtimeRaw = await fs.readFile(runtimePath, 'utf8');
      runtime = JSON.parse(runtimeRaw);
    } catch {
      /* first run */
    }
    db = {
      users: seed.users,
      patients: seed.patients,
      instructions: seed.instructions,
      appointments: seed.appointments,
      questions: runtime.questions || [],
      feedback: runtime.feedback || []
    };
    return db;
  }

  async function persistRuntime() {
    const data = {
      questions: db.questions,
      feedback: db.feedback
    };
    await fs.writeFile(runtimePath, JSON.stringify(data, null, 2), 'utf8');
  }

  return {
    async getUsers() {
      const data = await load();
      return clone(data.users);
    },
    async getUserByEmail(email) {
      const data = await load();
      return clone(data.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null);
    },
    async getUserById(id) {
      const data = await load();
      return clone(data.users.find((u) => u.id === id) || null);
    },
    async getPatients() {
      const data = await load();
      return clone(data.patients);
    },
    async getPatientById(id) {
      const data = await load();
      return clone(data.patients.find((p) => p.id === id) || null);
    },
    async getInstructionsByPatientId(patientId) {
      const data = await load();
      return clone(data.instructions.find((i) => i.patientId === patientId) || null);
    },
    async getAppointmentsByPatientId(patientId) {
      const data = await load();
      return clone(
        data.appointments
          .filter((a) => a.patientId === patientId)
          .sort((a, b) => a.datetime.localeCompare(b.datetime))
      );
    },
    async createQuestion(record) {
      const data = await load();
      data.questions.unshift(record);
      await persistRuntime();
      return clone(record);
    },
    async getQuestionsByUserId(userId) {
      const data = await load();
      return clone(data.questions.filter((q) => q.userId === userId));
    },
    async getQuestionById(id) {
      const data = await load();
      return clone(data.questions.find((q) => q.id === id) || null);
    },
    async addFeedback(record) {
      const data = await load();
      data.feedback = data.feedback.filter((f) => f.questionId !== record.questionId || f.userId !== record.userId);
      data.feedback.push(record);
      await persistRuntime();
      return clone(record);
    },
    async getFeedbackByQuestionIds(ids) {
      const data = await load();
      return clone(data.feedback.filter((f) => ids.includes(f.questionId)));
    }
  };
}
