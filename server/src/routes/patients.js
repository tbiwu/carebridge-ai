import { Router } from 'express';
import { getStore } from '../db/store.js';
import { canAccessPatient, requirePatientAccess } from '../middleware/access.js';
import { requireAuth } from '../middleware/auth.js';

export const patientsRouter = Router();

patientsRouter.use(requireAuth);

function withNextAppointment(patient, appointments) {
  const upcoming = appointments.find((appt) => new Date(appt.datetime).getTime() >= Date.now() - 60 * 60 * 1000);
  return { ...patient, nextAppointment: upcoming || appointments[0] || null };
}

patientsRouter.get('/', async (req, res, next) => {
  try {
    const { store } = await getStore();
    const all = await store.getPatients();
    const visible = all.filter((patient) => canAccessPatient(req.user, patient.id));
    const enriched = await Promise.all(
      visible.map(async (patient) => {
        const appointments = await store.getAppointmentsByPatientId(patient.id);
        return withNextAppointment(patient, appointments);
      })
    );
    res.json({ patients: enriched });
  } catch (err) {
    next(err);
  }
});

patientsRouter.get('/:id', requirePatientAccess, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const patient = await store.getPatientById(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'That patient record was not found.', code: 'NOT_FOUND' });
    }
    const [instructions, appointments] = await Promise.all([
      store.getInstructionsByPatientId(patient.id),
      store.getAppointmentsByPatientId(patient.id)
    ]);
    res.json({
      patient: withNextAppointment(patient, appointments),
      instructions,
      appointments
    });
  } catch (err) {
    next(err);
  }
});

patientsRouter.get('/:id/instructions', requirePatientAccess, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const instructions = await store.getInstructionsByPatientId(req.params.id);
    if (!instructions) {
      return res.status(404).json({
        error: 'No approved discharge packet is on file for this record.',
        code: 'NOT_FOUND'
      });
    }
    res.json({ instructions });
  } catch (err) {
    next(err);
  }
});

patientsRouter.get('/:id/appointments', requirePatientAccess, async (req, res, next) => {
  try {
    const { store } = await getStore();
    const appointments = await store.getAppointmentsByPatientId(req.params.id);
    const now = Date.now();
    const mapped = appointments.map((appt) => {
      const when = new Date(appt.datetime).getTime();
      const hoursUntil = (when - now) / (1000 * 60 * 60);
      return {
        ...appt,
        isSoon: hoursUntil >= 0 && hoursUntil <= 48,
        isPast: when < now
      };
    });
    res.json({ appointments: mapped });
  } catch (err) {
    next(err);
  }
});
