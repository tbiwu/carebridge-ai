import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password: row.password,
    role: row.role,
    patientId: row.patient_id
  };
}

function mapPatient(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    preferredName: row.preferred_name,
    mrn: row.mrn,
    dateOfBirth: row.date_of_birth,
    age: row.age,
    dischargeDate: row.discharge_date,
    hospital: row.hospital,
    unit: row.unit,
    reasonForStay: row.reason_for_stay,
    attending: row.attending,
    careCoordinator: row.care_coordinator,
    emergencyContact: row.emergency_contact,
    clinicName: row.clinic_name,
    clinicPhone: row.clinic_phone,
    nurseLine: row.nurse_line,
    afterHoursPhone: row.after_hours_phone,
    status: row.status
  };
}

export function createPostgresStore(databaseUrl) {
  const pool = new pg.Pool({ connectionString: databaseUrl });

  return {
    async ping() {
      await pool.query('SELECT 1');
    },
    async getUsers() {
      const { rows } = await pool.query('SELECT * FROM users ORDER BY name');
      return rows.map(mapUser);
    },
    async getUserByEmail(email) {
      const { rows } = await pool.query('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
      return mapUser(rows[0]);
    },
    async getUserById(id) {
      const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
      return mapUser(rows[0]);
    },
    async getPatients() {
      const { rows } = await pool.query('SELECT * FROM patients ORDER BY name');
      return rows.map(mapPatient);
    },
    async getPatientById(id) {
      const { rows } = await pool.query('SELECT * FROM patients WHERE id = $1', [id]);
      return mapPatient(rows[0]);
    },
    async getInstructionsByPatientId(patientId) {
      const { rows } = await pool.query('SELECT * FROM instructions WHERE patient_id = $1', [patientId]);
      const row = rows[0];
      if (!row) return null;
      return {
        id: row.id,
        patientId: row.patient_id,
        title: row.title,
        approvedBy: row.approved_by,
        approvedOn: row.approved_on,
        revision: row.revision,
        documentName: row.document_name || row.title,
        summary: row.summary,
        sections: row.sections
      };
    },
    async getAppointmentsByPatientId(patientId) {
      const { rows } = await pool.query(
        'SELECT * FROM appointments WHERE patient_id = $1 ORDER BY datetime',
        [patientId]
      );
      return rows.map((row) => ({
        id: row.id,
        patientId: row.patient_id,
        title: row.title,
        provider: row.provider,
        datetime: row.datetime,
        location: row.location,
        instructions: row.instructions,
        status: row.status
      }));
    },
    async createQuestion(record) {
      await pool.query(
        `INSERT INTO questions (id, user_id, patient_id, question, answer, sources, escalated, safety_flag, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          record.id,
          record.userId,
          record.patientId,
          record.question,
          record.answer,
          JSON.stringify(record.sources),
          record.escalated,
          record.safetyFlag,
          record.createdAt
        ]
      );
      return record;
    },
    async getQuestionsByUserId(userId) {
      const { rows } = await pool.query(
        'SELECT * FROM questions WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
      );
      return rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        patientId: row.patient_id,
        question: row.question,
        answer: row.answer,
        sources: row.sources,
        escalated: row.escalated,
        safetyFlag: row.safety_flag,
        createdAt: row.created_at
      }));
    },
    async getQuestionById(id) {
      const { rows } = await pool.query('SELECT * FROM questions WHERE id = $1', [id]);
      const row = rows[0];
      if (!row) return null;
      return {
        id: row.id,
        userId: row.user_id,
        patientId: row.patient_id,
        question: row.question,
        answer: row.answer,
        sources: row.sources,
        escalated: row.escalated,
        safetyFlag: row.safety_flag,
        createdAt: row.created_at
      };
    },
    async addFeedback(record) {
      await pool.query('DELETE FROM feedback WHERE question_id = $1 AND user_id = $2', [
        record.questionId,
        record.userId
      ]);
      await pool.query(
        `INSERT INTO feedback (id, question_id, user_id, rating, comment, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [record.id, record.questionId, record.userId, record.rating, record.comment, record.createdAt]
      );
      return record;
    },
    async getFeedbackByQuestionIds(ids) {
      if (!ids.length) return [];
      const { rows } = await pool.query('SELECT * FROM feedback WHERE question_id = ANY($1)', [ids]);
      return rows.map((row) => ({
        id: row.id,
        questionId: row.question_id,
        userId: row.user_id,
        rating: row.rating,
        comment: row.comment,
        createdAt: row.created_at
      }));
    }
  };
}

export async function readSchemaSql() {
  return fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
}
