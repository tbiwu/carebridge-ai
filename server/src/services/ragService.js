const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'to', 'of', 'in', 'on', 'for', 'with',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'i', 'my', 'me', 'we', 'our',
  'you', 'your', 'it', 'this', 'that', 'can', 'could', 'should', 'would', 'do',
  'does', 'did', 'what', 'when', 'where', 'how', 'why', 'about', 'after', 'from',
  'at', 'as', 'by', 'please', 'tell', 'need', 'know'
]);

const SYNONYMS = {
  pill: ['medication', 'medicine'],
  pills: ['medication', 'medicine'],
  medicine: ['medication', 'medications'],
  meds: ['medication', 'medications'],
  walk: ['walking', 'activity'],
  walking: ['activity'],
  lift: ['lifting'],
  drive: ['driving'],
  shower: ['incision'],
  bath: ['soak', 'incision'],
  wound: ['incision'],
  stitch: ['incision'],
  staple: ['incision'],
  fever: ['warning', 'temperature'],
  salt: ['sodium'],
  sodium: ['salt'],
  appointment: ['follow-up', 'clinic', 'visit'],
  visit: ['follow-up', 'appointment'],
  clinic: ['follow-up'],
  pt: ['therapy', 'physical'],
  therapy: ['physical', 'exercise'],
  antibiotic: ['amoxicillin'],
  constipation: ['bowel', 'docusate']
};

const UNSAFE_PATTERNS = [
  /\bdiagnos(e|is|ing)\b/i,
  /\bdo i have\b.{0,48}\b(heart attack|stroke|clot|infection|pneumonia|cancer|disease|diagnosis)\b/i,
  /\bis this (a |an )?(heart attack|stroke|clot|infection|emergency)\b/i,
  /\b(increase|decrease|double|raise|lower|stop|skip) (my |the )?(dose|dosage|pills?|medication)\b/i,
  /\bchang(e|ing) (my )?(dose|dosage|prescription|medication)\b/i,
  /\bprescrib/i,
  /\bwhat (medicine|medication|drug) should i (start|take|add)\b/i,
  /\bshould i take (more|extra|another)\b/i,
  /\binstead of (my |the )?(medicine|medication|dose|prescription)\b/i
];

export const UNSUPPORTED_ANSWER =
  "I couldn't find this information in your approved discharge instructions. Please contact your care team for guidance.";

const MIN_SCORE = 2.0;

const WEAK_TOKENS = new Set([
  'surgery',
  'surgical',
  'hospital',
  'discharge',
  'home',
  'care',
  'after',
  'plan',
  'visit',
  'help',
  'information'
]);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function expandTokens(tokens) {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    const extras = SYNONYMS[token];
    if (extras) extras.forEach((item) => expanded.add(item));
  }
  return [...expanded];
}

function isUnsafeQuestion(question) {
  return UNSAFE_PATTERNS.some((pattern) => pattern.test(question));
}

function scoreSection(originalTokens, expandedTokens, section) {
  const heading = section.heading.toLowerCase();
  const content = section.content.toLowerCase();
  const category = String(section.category || '').toLowerCase();
  const categoryText = category.replace(/-/g, ' ');
  const distinctive = originalTokens.filter((token) => !WEAK_TOKENS.has(token));
  const hits = distinctive.filter(
    (token) =>
      heading.includes(token) ||
      content.includes(token) ||
      category.includes(token) ||
      categoryText.includes(token)
  );

  if (!hits.length) return 0;

  let score = 0;
  for (const token of hits) {
    if (content.includes(token)) score += token.length >= 5 ? 2.2 : 1.4;
    else if (heading.includes(token)) score += token.length >= 5 ? 2.2 : 1.2;
    else score += 1.6;
  }
  if (distinctive.some((token) => category.includes(token) || categoryText.includes(token))) {
    score += 1.5;
  }
  for (const token of expandedTokens) {
    if (originalTokens.includes(token) || WEAK_TOKENS.has(token)) continue;
    if (content.includes(token) || heading.includes(token)) score += 0.25;
  }
  return score;
}

function retrieve(question, packet) {
  if (!packet?.sections?.length) return [];
  const originalTokens = tokenize(question);
  if (!originalTokens.length) return [];
  const expandedTokens = expandTokens(originalTokens);

  return packet.sections
    .map((section) => ({
      section,
      score: scoreSection(originalTokens, expandedTokens, section)
    }))
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, 1);
}

function citationFrom(packet, section, score) {
  const sourceDocument = packet.documentName || packet.title || '';
  const instructionId = section.instructionId || section.id || '';
  const revision = packet.revision ? String(packet.revision) : '';
  const category = section.category || '';

  return {
    sourceDocument,
    instructionId,
    revision,
    category,
    documentId: packet.id,
    heading: section.heading,
    snippet: section.content.length > 220 ? `${section.content.slice(0, 217)}…` : section.content,
    score: Number(score.toFixed(2))
  };
}

function isCompleteCitation(source) {
  return Boolean(
    source?.sourceDocument &&
      source?.instructionId &&
      source?.revision &&
      source?.category
  );
}

function unsupported(safetyFlag = false) {
  return {
    answer: UNSUPPORTED_ANSWER,
    escalated: true,
    safetyFlag,
    sources: []
  };
}

function buildSupportedAnswer(matches) {
  const quotes = matches
    .map((match) => match.section.content.trim())
    .join('\n\n');

  return `From your approved discharge instructions:\n\n${quotes}`;
}

export function answerQuestion(question, packet) {
  const trimmed = String(question || '').trim();

  if (!packet?.sections?.length) return unsupported(false);
  if (isUnsafeQuestion(trimmed)) return unsupported(true);

  const matches = retrieve(trimmed, packet);
  if (!matches.length) return unsupported(false);

  const sources = matches.map((match) => citationFrom(packet, match.section, match.score));
  if (!sources.length || sources.some((source) => !isCompleteCitation(source))) {
    return unsupported(false);
  }

  return {
    answer: buildSupportedAnswer(matches),
    escalated: false,
    safetyFlag: false,
    sources
  };
}

export const ragInternals = { tokenize, retrieve, isUnsafeQuestion, isCompleteCitation };
