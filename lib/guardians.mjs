// Telling a parent how their son or daughter is getting on.
//
// This is the feature with the least code and the most to get wrong, because it sends a
// person's academic record to someone else. Three rules shape everything below.
//
// 1. Nothing is sent until the link is confirmed, by the guardian, from a link they were
//    sent. An address typed into a form by a member of staff is a claim, not consent.
//
// 2. The student can always see exactly what was sent about them, word for word. Not a
//    count, not a summary — the message. A system that reports on someone behind their back
//    is a different product from this one, and the cost of this rule is one stored string.
//
// 3. What goes out is effort, not a league table. A parent is told what their child did and
//    where they are stuck. They are not told the class rank, not told how other people did,
//    and not sent an "at risk" label: that is a conversation for a tutor to have, not a
//    notification to receive on a phone at nine on a Sunday evening.
//
// Everything here is pure. The sending itself is a channel the caller provides, so the same
// composition runs for WhatsApp, SMS or email, and runs in tests with no channel at all.

import { campusDay, percentOf, submissionsOf, streaks } from './engagement.mjs';

export const CHANNELS = ['whatsapp', 'sms', 'email'];
export const LANGUAGES = ['en', 'te', 'hi'];

// How often a guardian may hear from us, at most. A weekly note gets read; three a week gets
// muted, and then the one that matters is muted too.
export const MIN_DAYS_BETWEEN = 6;

// Nothing goes out before this hour or after it, in the campus's own time.
export const QUIET_BEFORE_HOUR = 8;
export const QUIET_AFTER_HOUR = 20;

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

export const LINK_STATES = {
  INVITED: 'invited',       // the guardian has been asked and has not answered
  ACTIVE: 'active',         // they confirmed; updates are sent
  PAUSED: 'paused',         // the student or the college paused it
  DECLINED: 'declined',     // the guardian said no
  REVOKED: 'revoked'        // the student withdrew consent
};

/**
 * Checks a guardian link before it is saved.
 *
 * Deliberately strict about the contact details, because the cost of a typo here is a
 * student's marks going to a stranger's phone.
 */
export function validateLink(link) {
  const problems = [];
  if (!link?.studentId) problems.push('A guardian link must name a student.');
  if (!link?.guardianName) problems.push('Please give the guardian\'s name.');
  if (!link?.relationship) problems.push('Please say how they are related to the student.');

  const channel = link?.channel;
  if (!CHANNELS.includes(channel)) {
    problems.push(`How should they be contacted? One of: ${CHANNELS.join(', ')}.`);
  }

  const to = String(link?.sendTo || '').trim();
  if (!to) {
    problems.push('Please give a phone number or email address.');
  } else if (channel === 'email') {
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(to)) problems.push(`"${to}" is not an email address.`);
  } else if (channel === 'whatsapp' || channel === 'sms') {
    // E.164: a country code and up to fifteen digits. A ten-digit Indian mobile with no
    // country code is the single most common way this goes to the wrong person.
    if (!/^\+[1-9]\d{7,14}$/.test(to)) {
      problems.push(`"${to}" is not a phone number in international form, for example +919876543210.`);
    }
  }

  if (link?.language && !LANGUAGES.includes(link.language)) {
    problems.push(`Language must be one of: ${LANGUAGES.join(', ')}.`);
  }

  return { ok: problems.length === 0, problems };
}

/** The links that may actually be sent to right now, and why the others may not. */
export function sendableLinks(links, { now = Date.now() } = {}) {
  const sendable = [];
  const held = [];
  for (const link of links || []) {
    const reason = whyNot(link, { now });
    if (reason) held.push({ link, reason });
    else sendable.push(link);
  }
  return { sendable, held };
}

/** Why this guardian is not being written to, in words a member of staff can act on. */
export function whyNot(link, { now = Date.now() } = {}) {
  if (!link) return 'There is no link.';
  if (link.state === LINK_STATES.INVITED) return 'They have not confirmed yet.';
  if (link.state === LINK_STATES.DECLINED) return 'They asked not to be contacted.';
  if (link.state === LINK_STATES.REVOKED) return 'The student withdrew consent.';
  if (link.state === LINK_STATES.PAUSED) return 'Updates are paused.';
  if (link.state !== LINK_STATES.ACTIVE) return 'The link is not active.';

  if (link.lastSentAt) {
    const days = (now - Date.parse(link.lastSentAt)) / 86_400_000;
    if (days < MIN_DAYS_BETWEEN) {
      const wait = Math.ceil(MIN_DAYS_BETWEEN - days);
      return `Already written to this week — next one in ${wait} day${wait === 1 ? '' : 's'}.`;
    }
  }
  return null;
}

/** Is now a reasonable hour to send? Nobody wants this at midnight. */
export function withinSendingHours(now = Date.now(), zone = 'Asia/Kolkata') {
  const hour = Number(new Date(now).toLocaleString('en-GB', { timeZone: zone, hour: '2-digit', hour12: false }));
  return hour >= QUIET_BEFORE_HOUR && hour < QUIET_AFTER_HOUR;
}

// ---------------------------------------------------------------------------
// What there is to say
// ---------------------------------------------------------------------------

/**
 * A fortnight of a student's work, as a parent would want it: what they did, what went well,
 * and what they are stuck on.
 *
 * No rank. No class average. No comparison with anyone. Those turn a note about one person's
 * week into a judgement about where they came, which is not what this is for and not
 * something a parent can act on.
 */
export function studentWeek(store, studentId, { now = Date.now(), days = 14 } = {}) {
  const student = (store.users || []).find(u => u.id === studentId) || null;
  const since = now - days * 86_400_000;

  const all = submissionsOf(store, studentId);
  const recent = all.filter(s => {
    const at = Date.parse(s.submittedAt || s.createdAt);
    return Number.isFinite(at) && at >= since;
  });

  const solved = recent.filter(s => s.status === 'Accepted');
  const daysPractised = new Set(recent.map(s => campusDay(s.submittedAt || s.createdAt)).filter(Boolean));

  // What they kept trying and have not got yet — the one genuinely useful thing a parent can
  // act on, because it turns "how are you doing" into "how is the Trees one going".
  const byQuestion = new Map();
  for (const s of recent) {
    const entry = byQuestion.get(s.questionId) || { tries: 0, solved: false };
    entry.tries++;
    if (s.status === 'Accepted') entry.solved = true;
    byQuestion.set(s.questionId, entry);
  }
  const stuck = [...byQuestion.entries()]
    .filter(([, e]) => !e.solved && e.tries >= 3)
    .map(([questionId, e]) => {
      const question = (store.questions || []).find(q => q.id === questionId);
      return { questionId, title: question?.title || 'a problem', topic: question?.topic || null, tries: e.tries };
    })
    .sort((a, b) => b.tries - a.tries)
    .slice(0, 3);

  const scores = recent.map(percentOf).filter(n => Number.isFinite(n));
  const streak = streaks(all, new Date(now));

  return {
    studentId,
    studentName: student?.fullName || null,
    days,
    attempts: recent.length,
    solvedCount: solved.length,
    daysPractised: daysPractised.size,
    currentStreak: streak?.current ?? 0,
    averagePct: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    stuck,
    // Said plainly so the caller never has to guess from a zero.
    nothingToReport: recent.length === 0
  };
}

// ---------------------------------------------------------------------------
// The message
// ---------------------------------------------------------------------------

const TEXT = {
  en: {
    greeting: name => `Namaste ${name},`,
    quiet: student => `${student} has not practised on SmartCompile in the last two weeks.`,
    did: (student, solved, days) =>
      `${student} solved ${solved} problem${solved === 1 ? '' : 's'} on SmartCompile, practising on ${days} day${days === 1 ? '' : 's'} over the last two weeks.`,
    tried: (student, attempts) =>
      `${student} made ${attempts} attempt${attempts === 1 ? '' : 's'} on SmartCompile over the last two weeks, and has not finished a problem yet.`,
    streak: n => `They have practised ${n} day${n === 1 ? '' : 's'} in a row.`,
    stuckOne: title => `They are still working on "${title}".`,
    stuckMany: titles => `They are still working on ${titles.join(', ')}.`,
    close: 'Nothing is needed from you — this is just so you know how it is going.',
    stop: 'Reply STOP to stop receiving these.'
  },
  te: {
    greeting: name => `నమస్కారం ${name} గారు,`,
    quiet: student => `గత రెండు వారాల్లో ${student} SmartCompile లో సాధన చేయలేదు.`,
    did: (student, solved, days) =>
      `గత రెండు వారాల్లో ${student} SmartCompile లో ${solved} సమస్యలు పరిష్కరించారు, ${days} రోజులు సాధన చేశారు.`,
    tried: (student, attempts) =>
      `గత రెండు వారాల్లో ${student} SmartCompile లో ${attempts} సార్లు ప్రయత్నించారు, ఇంకా ఏ సమస్యనూ పూర్తి చేయలేదు.`,
    streak: n => `వరుసగా ${n} రోజులు సాధన చేశారు.`,
    stuckOne: title => `"${title}" పై ఇంకా కృషి చేస్తున్నారు.`,
    stuckMany: titles => `${titles.join(', ')} వీటిపై ఇంకా కృషి చేస్తున్నారు.`,
    close: 'మీరు ఏమీ చేయనవసరం లేదు — ఇది కేవలం మీ సమాచారం కోసం.',
    stop: 'ఈ సందేశాలు ఆపాలంటే STOP అని రిప్లై చేయండి.'
  },
  hi: {
    greeting: name => `नमस्ते ${name},`,
    quiet: student => `पिछले दो हफ़्तों में ${student} ने SmartCompile पर अभ्यास नहीं किया।`,
    did: (student, solved, days) =>
      `पिछले दो हफ़्तों में ${student} ने SmartCompile पर ${solved} सवाल हल किए, और ${days} दिन अभ्यास किया।`,
    tried: (student, attempts) =>
      `पिछले दो हफ़्तों में ${student} ने SmartCompile पर ${attempts} बार कोशिश की, और अभी कोई सवाल पूरा नहीं हुआ।`,
    streak: n => `लगातार ${n} दिन से अभ्यास कर रहे हैं।`,
    stuckOne: title => `वे अभी "${title}" पर काम कर रहे हैं।`,
    stuckMany: titles => `वे अभी ${titles.join(', ')} पर काम कर रहे हैं।`,
    close: 'आपको कुछ करने की ज़रूरत नहीं है — यह बस जानकारी के लिए है।',
    stop: 'ये संदेश बंद करने के लिए STOP लिखकर भेजें।'
  }
};

/**
 * Writes the message for one guardian.
 *
 * Short on purpose. This arrives on a phone, and a parent who has to scroll reads the first
 * line and nothing else, so the first line is the one that matters.
 */
export function composeMessage(week, link, { student } = {}) {
  const language = LANGUAGES.includes(link?.language) ? link.language : 'en';
  const t = TEXT[language];
  const studentName = week.studentName || student?.fullName || 'your son/daughter';
  const firstName = studentName.split(' ')[0];

  const lines = [t.greeting(link?.guardianName || '')];

  if (week.nothingToReport) {
    lines.push(t.quiet(firstName));
  } else if (week.solvedCount > 0) {
    lines.push(t.did(firstName, week.solvedCount, week.daysPractised));
    if (week.currentStreak >= 3) lines.push(t.streak(week.currentStreak));
  } else {
    // Said without dressing it up and without calling it a failure. A parent reading "0
    // problems solved" with a cheerful sentence around it learns nothing.
    lines.push(t.tried(firstName, week.attempts));
  }

  if (week.stuck.length === 1) lines.push(t.stuckOne(week.stuck[0].title));
  else if (week.stuck.length > 1) lines.push(t.stuckMany(week.stuck.map(s => s.title)));

  lines.push(t.close);
  lines.push(t.stop);

  return {
    language,
    body: lines.filter(Boolean).join('\n\n'),
    // Kept with the message so the student can see exactly what was said about them.
    summary: {
      attempts: week.attempts,
      solved: week.solvedCount,
      daysPractised: week.daysPractised,
      stuck: week.stuck.map(s => s.title)
    }
  };
}

/**
 * Everything that would go out in one run, without sending any of it.
 *
 * A member of staff can look at this before anything leaves the building, which is the only
 * way to catch a wrong number before it is a wrong number someone received.
 */
export function planRun(store, links, { now = Date.now(), days = 14 } = {}) {
  const { sendable, held } = sendableLinks(links, { now });
  const outbox = [];

  for (const link of sendable) {
    const week = studentWeek(store, link.studentId, { now, days });
    const student = (store.users || []).find(u => u.id === link.studentId);

    if (!student) {
      held.push({ link, reason: 'That student is no longer on SmartCompile.' });
      continue;
    }
    if (student.active === false) {
      held.push({ link, reason: 'That student\'s account is not active.' });
      continue;
    }

    const message = composeMessage(week, link, { student });
    outbox.push({
      linkId: link.id,
      studentId: link.studentId,
      studentName: student.fullName,
      guardianName: link.guardianName,
      channel: link.channel,
      sendTo: link.sendTo,
      language: message.language,
      body: message.body,
      summary: message.summary,
      // A fortnight with nothing in it is still worth sending, once: silence from the
      // college reads as "all fine", and it is the one case where it is not.
      quiet: week.nothingToReport
    });
  }

  return {
    outbox,
    held,
    sendingHours: withinSendingHours(now),
    counts: { toSend: outbox.length, held: held.length, quiet: outbox.filter(o => o.quiet).length }
  };
}

/**
 * Records what happened to one message.
 *
 * A failure is kept and shown, never swallowed. A college that believes a parent was told
 * something they were not told is worse off than one that knows the message bounced.
 */
export function recordDelivery(link, result, { now = Date.now() } = {}) {
  const at = new Date(now).toISOString();
  if (result?.ok) {
    return {
      link: { ...link, lastSentAt: at, lastError: null, failureCount: 0 },
      delivery: { ...result, at, delivered: true }
    };
  }
  return {
    // lastSentAt is NOT moved on: nothing was sent, so nothing should stop the next attempt.
    link: { ...link, lastError: result?.error || 'Could not send it.', lastFailureAt: at,
            failureCount: (link.failureCount || 0) + 1 },
    delivery: { ...result, at, delivered: false }
  };
}

/** Links that keep failing, for someone to look at rather than for a retry loop to hide. */
export function needingAttention(links, { threshold = 3 } = {}) {
  return (links || [])
    .filter(l => (l.failureCount || 0) >= threshold)
    .map(l => ({
      id: l.id,
      studentId: l.studentId,
      guardianName: l.guardianName,
      channel: l.channel,
      failureCount: l.failureCount,
      lastError: l.lastError,
      // The number itself is not repeated back into a screen a whole department can read.
      sendToHint: maskContact(l.sendTo, l.channel)
    }));
}

/** Enough of a contact detail to recognise it, not enough to use it. */
export function maskContact(value, channel) {
  const text = String(value || '');
  if (!text) return '';
  if (channel === 'email') {
    const at = text.lastIndexOf('@');
    return at > 0 ? `${text.slice(0, 2)}***${text.slice(at)}` : '***';
  }
  return text.length > 4 ? `${text.slice(0, 3)}***${text.slice(-3)}` : '***';
}
