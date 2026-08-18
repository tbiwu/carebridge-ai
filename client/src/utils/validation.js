export const QUESTION_MAX = 500;
export const QUESTION_MIN = 5;
export const EMAIL_MAX = 254;
export const PASSWORD_MAX = 128;

export function validateQuestionInput(value) {
  const text = String(value || '').trim();
  if (!text) {
    return { ok: false, error: 'Please enter a question before submitting.' };
  }
  if (text.length < QUESTION_MIN) {
    return { ok: false, error: `Please enter a question with at least ${QUESTION_MIN} characters.` };
  }
  if (text.length > QUESTION_MAX) {
    return { ok: false, error: `Please keep questions under ${QUESTION_MAX} characters.` };
  }
  return { ok: true, value: text };
}

export function validateLoginInput(email, password) {
  const nextEmail = String(email || '').trim();
  const nextPassword = String(password || '');

  if (!nextEmail) {
    return { ok: false, error: 'Please enter your email address.' };
  }
  if (nextEmail.length > EMAIL_MAX) {
    return { ok: false, error: 'That email address is too long.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (!nextPassword) {
    return { ok: false, error: 'Please enter your password.' };
  }
  if (nextPassword.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (nextPassword.length > PASSWORD_MAX) {
    return { ok: false, error: 'That password is too long.' };
  }
  return { ok: true, email: nextEmail, password: nextPassword };
}

export function isDuplicateQuestion(previous, next) {
  return Boolean(previous && next && previous.trim().toLowerCase() === next.trim().toLowerCase());
}
