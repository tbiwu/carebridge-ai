const STAFF_ROLES = new Set(['nurse', 'coordinator']);

export function canAccessPatient(user, patientId) {
  if (!user || !patientId) return false;
  if (STAFF_ROLES.has(user.role)) return true;
  return user.patientId === patientId;
}

export function requirePatientAccess(req, res, next) {
  const patientId = req.params.id || req.params.patientId || req.body.patientId;
  if (!canAccessPatient(req.user, patientId)) {
    return res.status(403).json({
      error: 'You do not have access to that patient record.',
      code: 'FORBIDDEN'
    });
  }
  next();
}
