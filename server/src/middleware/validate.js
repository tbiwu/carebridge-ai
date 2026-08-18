export function validateLogin(req, res, next) {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const errors = [];

  if (!email) errors.push('Please enter your email address.');
  else if (email.length > 254) errors.push('That email address is too long.');
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Enter a valid email address.');

  if (!password) errors.push('Please enter your password.');
  else if (password.length < 6) errors.push('Password must be at least 6 characters.');
  else if (password.length > 128) errors.push('That password is too long.');

  if (errors.length) {
    return res.status(400).json({ error: errors[0], details: errors, code: 'VALIDATION' });
  }

  req.body.email = email;
  req.body.password = password;
  next();
}

export function validateQuestion(req, res, next) {
  const question = String(req.body?.question || '').trim();
  const patientId = String(req.body?.patientId || '').trim();
  const errors = [];

  if (!patientId) errors.push('Select a patient record before asking a question.');
  if (!question) errors.push('Please enter a question before submitting.');
  else if (question.length < 5) errors.push('Please enter a question with at least 5 characters.');
  else if (question.length > 500) errors.push('Please keep questions under 500 characters.');

  if (errors.length) {
    return res.status(400).json({ error: errors[0], details: errors, code: 'VALIDATION' });
  }

  req.body.question = question;
  req.body.patientId = patientId;
  next();
}

export function validateFeedback(req, res, next) {
  const questionId = String(req.body?.questionId || '').trim();
  const rating = String(req.body?.rating || '').trim();
  const comment = String(req.body?.comment || '').trim();
  const errors = [];

  if (!questionId) errors.push('Feedback must be attached to a question.');
  if (!['up', 'down'].includes(rating)) errors.push('Choose thumbs up or thumbs down.');
  if (comment.length > 400) errors.push('Comments must be under 400 characters.');

  if (errors.length) {
    return res.status(400).json({ error: errors[0], details: errors, code: 'VALIDATION' });
  }

  req.body.questionId = questionId;
  req.body.rating = rating;
  req.body.comment = comment;
  next();
}
