// Tests for lib/guardians.mjs: telling a parent how their son or daughter is getting on.
//
// This feature sends one person's academic record to another person, so most of these tests
// are about what must NOT happen: nothing before consent, nothing a student cannot see, and
// nothing that turns a note about someone's fortnight into a judgement about where they came
// in the class.
//
// Run: node --test scripts/test-guardians.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateLink, sendableLinks, whyNot, withinSendingHours, studentWeek, composeMessage,
  planRun, recordDelivery, needingAttention, maskContact,
  LINK_STATES, CHANNELS, LANGUAGES, MIN_DAYS_BETWEEN
} from '../lib/guardians.mjs';

const NOW = Date.parse('2026-12-02T09:00:00.000Z');       // 14:30 in Asia/Kolkata
const ago = days => new Date(NOW - days * 86_400_000).toISOString();

const QUESTIONS = [
  { id: 'q1', title: 'Reverse a string', topic: 'Strings & Text Processing' },
  { id: 'q2', title: 'Balanced brackets', topic: 'Stack & Queue Data Structures' },
  { id: 'q3', title: 'Is it balanced', topic: 'Trees & Validation' }
];

const STUDENT = { id: 'u1', fullName: 'Priya Patel', role: 'STUDENT', active: true, tenantId: 'ten-1' };

const sub = (questionId, status, at, scorePct = status === 'Accepted' ? 100 : 20) =>
  ({ userId: 'u1', questionId, status, scorePct, submittedAt: at });

const storeWith = submissions => ({ users: [STUDENT], questions: QUESTIONS, submissions });

const LINK = {
  id: 'gl-1',
  studentId: 'u1',
  guardianName: 'Mr Patel',
  relationship: 'father',
  channel: 'whatsapp',
  sendTo: '+919876543210',
  language: 'en',
  state: LINK_STATES.ACTIVE,
  lastSentAt: null
};

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

test('nothing is sent until the guardian has confirmed', () => {
  // A phone number typed into a form by a member of staff is a claim, not consent.
  assert.match(whyNot({ ...LINK, state: LINK_STATES.INVITED }, { now: NOW }), /not confirmed yet/i);
  assert.equal(whyNot({ ...LINK, state: LINK_STATES.ACTIVE }, { now: NOW }), null);
});

test('a guardian who said no, and a student who withdrew consent, are both final', () => {
  assert.match(whyNot({ ...LINK, state: LINK_STATES.DECLINED }, { now: NOW }), /asked not to be contacted/i);
  assert.match(whyNot({ ...LINK, state: LINK_STATES.REVOKED }, { now: NOW }), /student withdrew consent/i);
  assert.match(whyNot({ ...LINK, state: LINK_STATES.PAUSED }, { now: NOW }), /paused/i);
  assert.match(whyNot({ ...LINK, state: 'something-else' }, { now: NOW }), /not active/i);
  assert.match(whyNot(null, { now: NOW }), /no link/i);
});

test('a guardian hears from us at most once a week, and is told when the next one is', () => {
  const recent = { ...LINK, lastSentAt: ago(2) };
  assert.match(whyNot(recent, { now: NOW }), /next one in \d+ days?/);
  assert.equal(whyNot({ ...LINK, lastSentAt: ago(MIN_DAYS_BETWEEN + 1) }, { now: NOW }), null);
});

test('the ones that cannot be sent are separated out, each with a reason', () => {
  const { sendable, held } = sendableLinks([
    LINK,
    { ...LINK, id: 'gl-2', state: LINK_STATES.INVITED },
    { ...LINK, id: 'gl-3', state: LINK_STATES.REVOKED }
  ], { now: NOW });
  assert.deepEqual(sendable.map(l => l.id), ['gl-1']);
  assert.equal(held.length, 2);
  assert.ok(held.every(h => typeof h.reason === 'string' && h.reason.length > 5));
});

test('nothing goes out in the middle of the night', () => {
  const at = iso => Date.parse(iso);
  assert.equal(withinSendingHours(at('2026-12-02T09:00:00Z')), true, '14:30 in India');
  assert.equal(withinSendingHours(at('2026-12-02T20:00:00Z')), false, '01:30, which is nobody\'s idea of an update');
  assert.equal(withinSendingHours(at('2026-12-02T01:00:00Z')), false, '06:30, still too early');
});

// ---------------------------------------------------------------------------
// Contact details
// ---------------------------------------------------------------------------

test('a phone number without a country code is refused, because that is how it reaches a stranger', () => {
  const out = validateLink({ ...LINK, sendTo: '9876543210' });
  assert.equal(out.ok, false);
  assert.ok(out.problems.some(p => /international form/i.test(p)));
  assert.ok(out.problems.some(p => /\+919876543210/.test(p)), 'and shows what one looks like');

  assert.equal(validateLink({ ...LINK, sendTo: '+919876543210' }).ok, true);
  assert.equal(validateLink({ ...LINK, sendTo: '+0123456789' }).ok, false, 'a country code does not start with 0');
  assert.equal(validateLink({ ...LINK, sendTo: 'not a number' }).ok, false);
});

test('an email guardian is checked as an email, not as a phone number', () => {
  assert.equal(validateLink({ ...LINK, channel: 'email', sendTo: 'dad@example.com' }).ok, true);
  assert.equal(validateLink({ ...LINK, channel: 'email', sendTo: '+919876543210' }).ok, false);
});

test('a link with nothing filled in names everything missing at once', () => {
  const out = validateLink({});
  assert.equal(out.ok, false);
  assert.ok(out.problems.length >= 4);
  assert.ok(out.problems.some(p => /name/i.test(p)));
  assert.ok(out.problems.some(p => /related/i.test(p)));
});

test('every channel and language that is offered is actually accepted', () => {
  for (const channel of CHANNELS) {
    const sendTo = channel === 'email' ? 'dad@example.com' : '+919876543210';
    assert.equal(validateLink({ ...LINK, channel, sendTo }).ok, true, `${channel} was refused`);
  }
  for (const language of LANGUAGES) {
    assert.equal(validateLink({ ...LINK, language }).ok, true, `${language} was refused`);
  }
  assert.equal(validateLink({ ...LINK, language: 'fr' }).ok, false);
  assert.equal(validateLink({ ...LINK, channel: 'telegram' }).ok, false);
});

// ---------------------------------------------------------------------------
// What there is to say
// ---------------------------------------------------------------------------

test('a fortnight of work is summarised as effort, with no rank in it anywhere', () => {
  const week = studentWeek(storeWith([
    sub('q1', 'Accepted', ago(1)),
    sub('q2', 'Accepted', ago(3)),
    sub('q3', 'Wrong Answer', ago(3))
  ]), 'u1', { now: NOW });

  assert.equal(week.solvedCount, 2);
  assert.equal(week.attempts, 3);
  assert.equal(week.daysPractised, 2);

  const keys = JSON.stringify(Object.keys(week));
  assert.ok(!/rank|position|percentile|classAverage|comparedTo|topper/i.test(keys),
    'nothing here invites a comparison with other students');
});

test('work older than the fortnight is not counted as this fortnight', () => {
  const week = studentWeek(storeWith([
    sub('q1', 'Accepted', ago(1)),
    sub('q2', 'Accepted', ago(40))
  ]), 'u1', { now: NOW });
  assert.equal(week.solvedCount, 1);
  assert.equal(week.attempts, 1);
});

test('what they are stuck on is reported, because it is the one thing a parent can act on', () => {
  const week = studentWeek(storeWith([
    sub('q3', 'Wrong Answer', ago(1)),
    sub('q3', 'Wrong Answer', ago(2)),
    sub('q3', 'Wrong Answer', ago(3)),
    sub('q1', 'Wrong Answer', ago(1))      // one try is not being stuck
  ]), 'u1', { now: NOW });

  assert.equal(week.stuck.length, 1);
  assert.equal(week.stuck[0].title, 'Is it balanced');
  assert.equal(week.stuck[0].tries, 3);
});

test('something they struggled with and then got is not reported as stuck', () => {
  const week = studentWeek(storeWith([
    sub('q3', 'Wrong Answer', ago(4)),
    sub('q3', 'Wrong Answer', ago(3)),
    sub('q3', 'Wrong Answer', ago(2)),
    sub('q3', 'Accepted', ago(1))
  ]), 'u1', { now: NOW });
  assert.equal(week.stuck.length, 0, 'they got there, which is the opposite of stuck');
  assert.equal(week.solvedCount, 1);
});

test('a fortnight with nothing in it says so, rather than reading as zero of everything', () => {
  const week = studentWeek(storeWith([]), 'u1', { now: NOW });
  assert.equal(week.nothingToReport, true);
  assert.equal(week.averagePct, null, 'not 0, which would read as "scored nothing"');
});

// ---------------------------------------------------------------------------
// The message
// ---------------------------------------------------------------------------

test('a good fortnight reads as a plain account of what they did', () => {
  const week = studentWeek(storeWith([
    sub('q1', 'Accepted', ago(1)), sub('q2', 'Accepted', ago(2))
  ]), 'u1', { now: NOW });
  const message = composeMessage(week, LINK, { student: STUDENT });

  assert.match(message.body, /Mr Patel/);
  assert.match(message.body, /Priya/);
  assert.match(message.body, /2 problems/);
  assert.match(message.body, /Nothing is needed from you/);
  assert.match(message.body, /STOP/, 'and a way to stop it');
});

test('a bad fortnight is said plainly, and is never dressed up or called a failure', () => {
  const week = studentWeek(storeWith([
    sub('q1', 'Wrong Answer', ago(1)), sub('q1', 'Wrong Answer', ago(2)), sub('q1', 'Wrong Answer', ago(3))
  ]), 'u1', { now: NOW });
  const message = composeMessage(week, LINK, { student: STUDENT });

  assert.match(message.body, /3 attempts/);
  assert.match(message.body, /has not finished a problem yet/);
  assert.ok(!/fail|poor|weak|behind|worried|concern|risk/i.test(message.body),
    'none of which is a word to put on a parent\'s phone about their child');
});

test('no message ever carries a rank, a class average or another student', () => {
  for (const submissions of [
    [],
    [sub('q1', 'Accepted', ago(1))],
    [sub('q1', 'Wrong Answer', ago(1)), sub('q1', 'Wrong Answer', ago(2)), sub('q1', 'Wrong Answer', ago(3))]
  ]) {
    const week = studentWeek(storeWith(submissions), 'u1', { now: NOW });
    for (const language of LANGUAGES) {
      const message = composeMessage(week, { ...LINK, language }, { student: STUDENT });
      assert.ok(!/rank|top \d|out of \d+ students|class average|percentile/i.test(message.body),
        `${language}: a comparison got into the message`);
    }
  }
});

test('the message is written in the language the guardian asked for', () => {
  const week = studentWeek(storeWith([sub('q1', 'Accepted', ago(1))]), 'u1', { now: NOW });

  const telugu = composeMessage(week, { ...LINK, language: 'te' }, { student: STUDENT });
  assert.equal(telugu.language, 'te');
  assert.match(telugu.body, /నమస్కారం/);
  assert.match(telugu.body, /Priya/, 'but the name is still their name');

  const hindi = composeMessage(week, { ...LINK, language: 'hi' }, { student: STUDENT });
  assert.match(hindi.body, /नमस्ते/);

  // An unknown language is English rather than an empty message.
  assert.equal(composeMessage(week, { ...LINK, language: 'fr' }, { student: STUDENT }).language, 'en');
});

test('every language says the same things, including how to stop', () => {
  const week = studentWeek(storeWith([sub('q1', 'Accepted', ago(1))]), 'u1', { now: NOW });
  for (const language of LANGUAGES) {
    const message = composeMessage(week, { ...LINK, language }, { student: STUDENT });
    assert.match(message.body, /STOP/, `${language} does not say how to stop`);
    assert.ok(message.body.split('\n\n').length >= 3, `${language} is missing parts of the message`);
  }
});

test('what was said is kept with the message, so the student can see it', () => {
  const week = studentWeek(storeWith([sub('q1', 'Accepted', ago(1)), sub('q2', 'Wrong Answer', ago(1))]), 'u1', { now: NOW });
  const message = composeMessage(week, LINK, { student: STUDENT });
  assert.equal(message.summary.solved, 1);
  assert.equal(message.summary.attempts, 2);
  assert.ok(Array.isArray(message.summary.stuck));
});

// ---------------------------------------------------------------------------
// A run
// ---------------------------------------------------------------------------

test('a run can be looked at in full before anything leaves the building', () => {
  const store = storeWith([sub('q1', 'Accepted', ago(1))]);
  const plan = planRun(store, [
    LINK,
    { ...LINK, id: 'gl-2', guardianName: 'Mrs Patel', state: LINK_STATES.INVITED }
  ], { now: NOW });

  assert.equal(plan.outbox.length, 1);
  assert.equal(plan.held.length, 1);
  assert.equal(plan.counts.toSend, 1);
  assert.ok(plan.outbox[0].body.length > 20, 'the actual words, not a count');
  assert.equal(plan.outbox[0].sendTo, '+919876543210');
});

test('a guardian of a student who has left, or been deactivated, is held back', () => {
  const gone = planRun({ users: [], questions: QUESTIONS, submissions: [] }, [LINK], { now: NOW });
  assert.equal(gone.outbox.length, 0);
  assert.match(gone.held[0].reason, /no longer on SmartCompile/i);

  const off = planRun({ users: [{ ...STUDENT, active: false }], questions: QUESTIONS, submissions: [] },
    [LINK], { now: NOW });
  assert.equal(off.outbox.length, 0);
  assert.match(off.held[0].reason, /not active/i);
});

test('a quiet fortnight is still sent, and marked as quiet', () => {
  // Silence from the college reads as "all fine", and this is the one case where it is not.
  const plan = planRun(storeWith([]), [LINK], { now: NOW });
  assert.equal(plan.outbox.length, 1);
  assert.equal(plan.outbox[0].quiet, true);
  assert.equal(plan.counts.quiet, 1);
  assert.match(plan.outbox[0].body, /has not practised/i);
});

// ---------------------------------------------------------------------------
// What happened to it
// ---------------------------------------------------------------------------

test('a message that was sent sets the clock for the next one', () => {
  const out = recordDelivery(LINK, { ok: true, id: 'wamid.1' }, { now: NOW });
  assert.equal(out.link.lastSentAt, new Date(NOW).toISOString());
  assert.equal(out.link.failureCount, 0);
  assert.equal(out.delivery.delivered, true);
});

test('a message that failed does not pretend to have been sent', () => {
  const out = recordDelivery(LINK, { ok: false, error: 'Number not on WhatsApp' }, { now: NOW });
  assert.equal(out.link.lastSentAt, null, 'nothing was sent, so nothing blocks the next attempt');
  assert.equal(out.link.failureCount, 1);
  assert.match(out.link.lastError, /not on WhatsApp/);
  assert.equal(out.delivery.delivered, false);
});

test('failures add up and are put in front of a person rather than retried for ever', () => {
  let link = LINK;
  for (let i = 0; i < 3; i++) link = recordDelivery(link, { ok: false, error: 'unreachable' }).link;
  assert.equal(link.failureCount, 3);

  const attention = needingAttention([link, { ...LINK, id: 'gl-ok', failureCount: 0 }]);
  assert.equal(attention.length, 1);
  assert.equal(attention[0].id, 'gl-1');
  assert.match(attention[0].lastError, /unreachable/);
});

test('a contact detail on a screen is recognisable without being usable', () => {
  const shown = needingAttention([{ ...LINK, failureCount: 5 }])[0];
  assert.ok(!shown.sendToHint.includes('9876543210'), 'the whole number is not put on a departmental screen');
  assert.match(shown.sendToHint, /\+91/, 'but there is enough to recognise which one it is');

  assert.match(maskContact('dad@example.com', 'email'), /^da\*\*\*@example\.com$/);
  assert.equal(maskContact('', 'email'), '');
  assert.equal(maskContact('+911', 'whatsapp'), '***', 'too short to show any of');
});
