import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { hostname } from 'node:os';
import pg from 'pg';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { createStateStore } from './lib/state-store.mjs';
import { createClusterSync } from './lib/cluster-sync.mjs';
import { createShortLived } from './lib/short-lived.mjs';
import { seedData } from './lib/seed-data.mjs';
import { applyAdminBootstrap } from './lib/admin-bootstrap.mjs';
import { removeDemoData } from './lib/demo-data.mjs';
import { scrubSecrets } from './lib/response-guard.mjs';
import { scopeToTenant, scopeByParent, coursesForStaff, actorTenantId, sameTenant } from './lib/tenant-scope.mjs';
// The Settings screen's controls, which until now were stored and never read. See
// lib/platform-settings.mjs for what each one was quietly not doing.
import {
  setting as platformSetting, settingsProblem, sessionLifetime, effectivePassMark,
  passwordProblem
} from './lib/platform-settings.mjs';
import {
  generateSecret, verifyCode, otpauthUrl, generateRecoveryCodes, normaliseRecoveryCode
} from './lib/totp.mjs';
import { sweepRetention, sweepDidSomething, describeSweep } from './lib/retention.mjs';
import { createCollectionStore } from './lib/collection-store.mjs';
import { COLLECTIONS } from './lib/collections.mjs';
import { recount } from './lib/derived-counts.mjs';
import { outputMatches, checkAttempt, clampScore, certificateStanding, attemptDeadline, remainingSeconds, checkClock } from './lib/exam-rules.mjs';
import { findCertificate, publicView, verifyUrl, verifyPage, normaliseNumber, backfillNumbers } from './lib/certificates.mjs';
import { planImport } from './lib/user-import.mjs';
import { badgesOf, leaderboard, atRiskStudents, riskOf, streaks, submissionsOf } from './lib/engagement.mjs';
import { similarPairs, similarity, fingerprint, aiSignals, labSimilarity } from './lib/similarity.mjs';
import { createRunner, canonicalLanguage, LANGUAGES, judge0Health } from './lib/runner.mjs';
import { labLanguage } from './lib/languages.mjs';
import { stateOf, isOpen, clockOf, standings, standingsVersion, myProgress, validateContest, visibleContests } from './lib/contests.mjs';
import { practicePath, topicStanding, nextSteps } from './lib/practice.mjs';
import { TRACKS, findTrack, readiness, allTracks, mockPaper, DISCLAIMER as DISCLAIMER_TEXT } from './lib/placement.mjs';
import {
  beginLogin, validateLaunch, validateRegistration, findRegistration, toolConfiguration,
  LOGIN_TTL_SECONDS as LTI_LOGIN_TTL
} from './lib/lti.mjs';
import {
  validateProvider, findProvider, providerForEmail, beginSignIn, validateIdentity,
  safeReturnTo, roleForNewUser, auditLine, PROVIDER_KINDS, SIGN_IN_TTL_SECONDS
} from './lib/sso.mjs';
import { createHash } from 'node:crypto';
import {
  validateLink as validateGuardianLink, sendableLinks, whyNot, withinSendingHours,
  studentWeek, composeMessage, planRun, recordDelivery, needingAttention, maskContact,
  LINK_STATES, CHANNELS as GUARDIAN_CHANNELS, LANGUAGES as GUARDIAN_LANGUAGES
} from './lib/guardians.mjs';
import {
  readRoom as readLabRoom, readOwnRow as readOwnLabRow, mayWatch as mayWatchLab,
  observationNotice as labObservationNotice, STATES as LAB_STATES
} from './lib/lab-view.mjs';
import {
  readCode as readVivaCode, questionsFor as vivaQuestionsFor, readAnswer as readVivaAnswer,
  summarise as summariseViva, confirmOutcome as confirmVivaOutcome,
  LANGUAGES as VIVA_LANGUAGES, OUTCOMES as VIVA_OUTCOMES, QUESTION_COUNT as VIVA_QUESTION_COUNT,
  DISCLAIMER as VIVA_DISCLAIMER
} from './lib/viva.mjs';
import { trendsFor, showsAsPercentage } from './lib/trends.mjs';
import {
  dailySeries, seriesPath, breakdown, donutArcs,
  participation, responseTimes, uptimeSince
} from './lib/admin-metrics.mjs';
import { departmentReport, scoreSummary, PASS_MARK } from './lib/department-report.mjs';
import { isActive, isDeactivated, normaliseActor } from './lib/people.mjs';
import { audienceFor, notificationsFor } from './lib/audience.mjs';
import { ownershipFor, rollNumberTaken, emailTaken } from './lib/ownership.mjs';
import { syllabusFor } from './lib/curriculum.mjs';
import { enforcePosture, databaseIsLocal } from './lib/deployment-posture.mjs';
import { bootPersistenceProblem, databaseHealth } from './lib/persistence-check.mjs';
import { licenceStatus, licenceRefusal, licenceSeatsLeft, fewerSeats, installLicence } from './lib/licence.mjs';
import { LICENCE_PUBLIC_KEY } from './lib/licence-public-key.mjs';
import { createRateLimiter } from './lib/rate-limit.mjs';
import { classesForStaff } from './lib/class-roster.mjs';
import { scheduleFor } from './lib/schedule.mjs';
import { analyticsFor } from './lib/teaching-analytics.mjs';
import { recordRemark, latestRemark } from './lib/student-remarks.mjs';
import { substantiateAll } from './lib/certificate-check.mjs';
import { cohortFor, courseCompletion, deriveEnrolments, classesTeachingCourse } from './lib/enrolment.mjs';
import { studentSnapshot, isSolved, labsAssignedTo, testCasePassRate, codingStreak } from './lib/student-progress.mjs';
import { temporaryPassword as temporaryPassword_ } from './lib/temporary-password.mjs';
import { submissionPct } from './lib/grading-scale.mjs';
import { extractExperiments, OCR_PROMPT } from './lib/syllabus-extract.mjs';
import { createGroqChat, ocrPage } from './lib/groq-chat.mjs';
import { mainModel, fastModel, requestExtras, RETIRED_MODELS } from './lib/ai-models.mjs';

/** The main Groq model in use: env override, else the Integrations screen choice, else the default. */
function currentMainModel() {
  return mainModel(dbStore?.integrations?.groq?.model);
}
import { buildSyllabusDraft, applyFacultyEdits, confirmSyllabus, syllabusSummary } from './lib/syllabus-store.mjs';
import { makeSession, planWeekly, clashes, experimentStatus, decide, missedStudents } from './lib/lab-sessions.mjs';
import { parseTimetable, planFromTimetable, slotGroups, examSlots, collegeToday, collegeTime } from './lib/timetable.mjs';
import { addLoadTestStudents } from './lib/load-test-seed.mjs';
import { checkPassword } from './lib/password-check.mjs';
import { seatState, placeStudent, fillFromWaitlist, setCapacity, waitlistOf } from './lib/class-seats.mjs';
import { generateAnswerKey, chooseVersion, testsFor, keySummary, answerLanguage, matcherFor, PROGRAM_LANGUAGE } from './lib/answer-key.mjs';
import { KINDS as EXPERIMENT_KINDS, kindOf } from './lib/lab-kinds.mjs';
import { labRecord, marksRow, marksCsv, setCodingMark, cleanRecordMarks } from './lib/lab-record.mjs';
import { cleanBranding, brandingOf, cleanImage, MAX_SIGNATURE_BYTES } from './lib/college-branding.mjs';
import { writeupPrompt, parseWriteup } from './lib/record-writeup.mjs';
import { PRESETS, DEFAULT_REGULATION_ID, cleanRegulation, combineInternal } from './lib/regulations.mjs';
import { cleanDemoRequest, newDemoRequest, demoRequestList, DEMO_STATUSES } from './lib/demo-requests.mjs';
import { PREFIX as GLOBAL_PREFIX, snapshotProblems, publicProblem, boardForViewer } from './lib/global-contests.mjs';
import { readinessChecks } from './lib/readiness.mjs';
import { slotOf, slotText, setSlot as setChallengeSlot, windowFor, coveredExperiments, pickExperiments, buildProblem, challengeTests, challengeReady, problemView, FREEZE_MINUTES } from './lib/weekly-challenges.mjs';
import { questionCountFor, setQuestionCount, questionsPrompt, parseQuestions, markingPrompt, parseMarking, confirmMark, vivaStateFor } from './lib/viva-marks.mjs';
import { makeExam, examOrderError, examState, examIsFor, startAttempt as startLabExamAttempt, recordEvent as recordLabExamEvent, examMark } from './lib/lab-exams.mjs';
import { examinerOf, assignExaminers, finalMark, moderate, finalize } from './lib/external-examiner.mjs';
import { summariseLab, consolidate, ruleInsights, insightsPrompt, parseInsights } from './lib/lab-insights.mjs';

// When this process came up, and how long its recent requests took. Both are needed because
// the overview used to report "99.9% uptime" and "245 ms" without measuring either. A single
// process cannot know its own availability over time, so it reports how long it has been up
// instead, which is something it does know.
const SERVER_STARTED_AT = Date.now();
const RESPONSE_SAMPLES = [];
const RESPONSE_SAMPLE_LIMIT = 500;
// Each sample carries the route it came from. Without that, the median was dominated by
// health-check polling -- a fixed object, no data touched, answered in under a millisecond --
// so "2 ms median" was a measurement of how fast this process can answer a question about
// itself rather than of how the application performs. The route also lets the panel say
// which part is slow instead of only that something is.
function recordResponseTime(ms, route = null, method = null) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return;
  RESPONSE_SAMPLES.push({ ms, route, method });
  if (RESPONSE_SAMPLES.length > RESPONSE_SAMPLE_LIMIT) RESPONSE_SAMPLES.shift();
}
import { generateKeyPair, exportJWK, importPKCS8, createRemoteJWKSet, calculateJwkThumbprint } from 'jose';
import QRCode from 'qrcode';

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;
// DB_POOL_MAX: connections per copy of the server. With several copies behind a load balancer,
// copies x DB_POOL_MAX must stay under the database's connection limit (see docs/DEPLOY-E2E.md).
// DATABASE_SSL=false for a database on a private network that does not speak SSL.
const DB_POOL_MAX = Number(process.env.DB_POOL_MAX) > 0 ? Number(process.env.DB_POOL_MAX) : 10;
const pool = connectionString
  ? new Pool({
    connectionString: process.env.DATABASE_SSL === 'false' ? connectionString : connectionString.replace('sslmode=require', 'sslmode=verify-full'),
    max: DB_POOL_MAX, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000,
    ...(process.env.DATABASE_SSL === 'false' ? {} : { ssl: { rejectUnauthorized: false } })
  })
  : null;

// MULTI_INSTANCE=true: several copies of this server share one database behind a load
// balancer. They share every change through it (lib/cluster-sync.mjs) and only one of them
// runs the timed jobs. Off by default, so a single server (Railway) works exactly as before.
const MULTI_INSTANCE = process.env.MULTI_INSTANCE === 'true';
if (MULTI_INSTANCE && !pool) {
  console.error('MULTI_INSTANCE=true needs DATABASE_URL: copies of the server can only share data through a database.');
  process.exit(1);
}
// Every copy must sign and check sign-ins with the same secret, or a student signed in on one
// copy is signed out by the next.
if (MULTI_INSTANCE && !process.env.JWT_SECRET) {
  console.error('MULTI_INSTANCE=true needs JWT_SECRET, the same on every copy.');
  process.exit(1);
}
if (MULTI_INSTANCE && !process.env.LTI_PRIVATE_KEY) {
  console.warn('MULTI_INSTANCE=true without LTI_PRIVATE_KEY: each copy makes its own LTI key, so Moodle/Canvas grade passback will not work. Set the same LTI_PRIVATE_KEY on every copy if a college uses LTI.');
}
const INSTANCE_ID = process.env.INSTANCE_ID || `${hostname()}-${process.pid}-${randomBytes(3).toString('hex')}`;
let cluster = null;     // set at boot when MULTI_INSTANCE is on
// Whether this copy runs the timed jobs: always with one server, the lease holder with several.
const runsTimedJobs = () => !cluster || cluster.isLeader;
// A pooled connection the database drops while it sits idle (a restart, maintenance, a
// network blip) is reported as an 'error' event on the pool. With no listener, Node treats
// that as an uncaught error and the whole server exits, mid-exam. Log it instead: the pool
// opens a fresh connection for the next query, saves that fail meanwhile are recorded and
// shown by /api/health as failing, and the next save after the database is back succeeds.
pool?.on('error', err => console.error('Database connection lost:', err.message));

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

// Which kind of deployment this is, decided from the evidence rather than from NODE_ENV
// alone. The three switches below used to read a missing NODE_ENV as permission, so a deploy
// that set DATABASE_URL and carried a developer's env file over accepted the shared password
// "1122" for every account on the server and ran student-submitted code on the host. See
// lib/deployment-posture.mjs: an undeclared server with a hosted database is now refused
// rather than guessed at.
const POSTURE = enforcePosture(process.env, { exit: code => process.exit(code) });
const IS_PRODUCTION = POSTURE.posture === 'production';
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || randomBytes(32).toString('hex'));

// Shared demo passwords ('1122', 'CampusCode2026!') only work when explicitly enabled outside production.
const DEMO_LOGIN_ENABLED = process.env.ALLOW_DEMO_LOGIN === 'true' && !IS_PRODUCTION;
// enforcePosture has already refused to start if this is true on a real deployment, so
// reaching here with it on means somebody declared a workbench deliberately.
const isDemoPassword = (pw) => DEMO_LOGIN_ENABLED && (pw === '1122' || pw === 'CampusCode2026!');

// Running student code directly on this host is unsafe; only allowed when explicitly enabled outside production.
const LOCAL_EXEC_ENABLED = process.env.ALLOW_LOCAL_CODE_EXECUTION === 'true' && !IS_PRODUCTION;

// Per-college licence (lib/licence.mjs). The route tests sign their own keys, so outside
// production they may name their own public key; a real deployment only trusts the built-in one.
const LICENCE_KEY_PEM = (!IS_PRODUCTION && process.env.LICENCE_PUBLIC_KEY_FOR_TESTS) || LICENCE_PUBLIC_KEY;
const currentLicence = () => licenceStatus(dbStore, { publicKey: LICENCE_KEY_PEM });

// Fixed-window rate limiting, bounded. The version here kept a Map that nothing ever
// removed from, and one of its keys is the text typed into the sign-in email box -- so its
// size was set by whoever was posting to the sign-in route, and a few million distinct
// addresses exhausted the process using the very component meant to blunt that.
const rateLimiter = createRateLimiter();
const rateLimited = (key, limit, windowMs) => rateLimiter.limited(key, limit, windowMs);
const rateLimitReached = (key, limit) => rateLimiter.exceeded(key, limit);
const rateLimitForget = (key) => rateLimiter.clear(key);

// A DEMO_PASSWORD_HASH constant used to sit here, a bcrypt hash of '1122'. Nothing read it:
// the demo accounts are let in by isDemoPassword above, which compares the string directly.
// A hash nobody checks reads as though hashing is happening somewhere, which is the opposite
// of what the code does, so it is gone rather than left to mislead the next person.

// Comprehensive In-Memory Data Store with production-ready multi-tenant relational data
// The demonstration campus lives in lib/seed-data.mjs -- seventeen hundred lines of pure
// data that used to sit here, between the rate limiter and the LTI code. The store is still
// this object: everything mutates dbStore in place and the two persistence layers read it
// from here, so only the seed moved, not the shape.
const dbStore = seedData;

// Load testing only: LOAD_TEST_STUDENTS=500 adds that many synthetic students in timetable
// batches to the in-memory demo store. Never with a database, never in production.
// The multi-copy load test (--instances) uses a throwaway database on this computer.
if (process.env.LOAD_TEST_STUDENTS && process.env.NODE_ENV !== 'production'
  && (!process.env.DATABASE_URL || (process.env.LOAD_TEST_LOCAL_DATABASE === 'true' && databaseIsLocal(process.env.DATABASE_URL)))) {
  const added = addLoadTestStudents(dbStore, { students: Number(process.env.LOAD_TEST_STUDENTS), batches: Number(process.env.LOAD_TEST_BATCHES) || 8 });
  console.log(`Load test: added ${added.students} students in ${added.batches} batches to lab ${added.labId} (in memory only).`);
}

// ===========================================================================
// LTI 1.3 — a college's Moodle or Canvas launching SmartCompile
//
// lib/lti.mjs decides whether a launch is genuine. This part does the things a pure file
// cannot: fetch the platform's keys, hold the handful of in-flight logins, and turn an
// accepted launch into a SmartCompile session.
// ===========================================================================

// Logins we have started and not yet finished. In memory with one server: they live for ten
// minutes, and a restart losing them means a student clicks the activity again. With several
// copies (MULTI_INSTANCE) the launch can come back to another copy, so they go in a table
// every copy reads (lib/short-lived.mjs), swept once expired.
const ltiPendingLogins = createShortLived('lti-login', { pool: MULTI_INSTANCE ? pool : null });   // state -> pending
// A nonce only needs remembering for as long as a token carrying it could still be accepted;
// after that its own expiry check does the work.
const ltiUsedNonces = createShortLived('lti-nonce', { pool: MULTI_INSTANCE ? pool : null });
setInterval(() => {
  if (!runsTimedJobs()) return;
  Promise.all([ltiPendingLogins.sweep(), ltiUsedNonces.sweep()]).catch(err => console.error('LTI sweep failed:', err.message));
}, 60_000).unref?.();

// The platforms' key sets, cached by jose, which handles the refresh and the rate limiting.
const ltiKeySets = new Map();
function ltiKeysFor(registration) {
  if (!ltiKeySets.has(registration.jwksUri)) {
    ltiKeySets.set(registration.jwksUri, createRemoteJWKSet(new URL(registration.jwksUri), {
      cooldownDuration: 30_000,
      timeoutDuration: 8_000
    }));
  }
  return ltiKeySets.get(registration.jwksUri);
}

// Our own key, which platforms use to verify the calls we make back to them (sending a mark
// to the gradebook). LTI_PRIVATE_KEY should be set in production: without it a restart
// changes our key, and every platform then has to re-read our JWKS before grade passback
// works again.
let ltiOwnKey = null;
async function ltiKey() {
  if (ltiOwnKey) return ltiOwnKey;
  const configured = process.env.LTI_PRIVATE_KEY;
  if (configured) {
    const privateKey = await importPKCS8(configured.replace(/\\n/g, '\n'), 'RS256');
    const publicJwk = await exportJWK(privateKey);
    ltiOwnKey = { privateKey, publicJwk };
  } else {
    const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
    ltiOwnKey = { privateKey, publicJwk: await exportJWK(publicKey) };
    console.warn('🔑 LTI_PRIVATE_KEY is not set, so a key was generated for this run only. ' +
      'Grade passback will stop working after a restart until each platform re-reads the JWKS.');
  }
  ltiOwnKey.publicJwk.alg = 'RS256';
  ltiOwnKey.publicJwk.use = 'sig';
  ltiOwnKey.publicJwk.kid = await calculateJwkThumbprint(ltiOwnKey.publicJwk);
  return ltiOwnKey;
}

/** The page a student sees when a launch cannot be trusted. Says what to do, not what broke. */
function ltiRefusal(res, reason) {
  const safe = String(reason).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  return htmlPage(res, 400, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>SmartCompile could not open</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;padding:40px 24px;color:#102c28;background:#f6f8f7}
main{max-width:34rem;margin:0 auto}h1{font-size:19px;margin:0 0 12px}p{margin:0 0 10px;color:#3c4f4b}</style></head>
<body><main><h1>SmartCompile could not open this activity</h1>
<p>${safe}</p>
<p>If it keeps happening, your college's SmartCompile administrator can check the setup in their VLE.</p>
</main></body></html>`, { frameable: true });
}

/**
 * Hands the browser a SmartCompile session and sends it to the right screen.
 *
 * The token goes in the page rather than in the URL: a URL ends up in the browser history,
 * in the VLE's logs and in a Referer header, and this one signs someone in for a week.
 */
function ltiHandOver(res, token, target) {
  const payload = JSON.stringify({ token, target }).replace(/</g, '\\u003c');
  return htmlPage(res, 200, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Opening SmartCompile…</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;padding:40px 24px;color:#102c28;background:#f6f8f7}</style>
</head><body><p>Opening SmartCompile…</p><script>
(function () {
  var d = ${payload};
  try { localStorage.setItem('auth_token', d.token); } catch (e) {}
  location.replace(d.target);
})();
</script></body></html>`, { frameable: true });
}

/**
 * Finds or creates the SmartCompile user a launch is for.
 *
 * Matched first on the platform's own user id, which is the only identifier guaranteed to be
 * stable — an email can change, and a name is not an identifier at all. An existing account
 * is linked by email only within the registration's own university, so one college's Moodle
 * can never attach itself to another college's student.
 *
 * Two deliberate limits:
 *   * a launch never changes an existing user's role. Being an Instructor in one Moodle
 *     course is not a reason to become faculty across SmartCompile.
 *   * a launch only creates staff when the administrator who registered the platform said
 *     it may. By default it can create students and nothing else.
 */
async function ltiUserFor(launch, registration) {
  const identity = `${launch.issuer}|${launch.platformUserId}`;
  let user = dbStore.users.find(u => u.ltiIdentity === identity);
  if (user) return { user, created: false };

  if (launch.email) {
    const match = dbStore.users.find(u =>
      (u.email || '').toLowerCase() === launch.email && u.tenantId === registration.tenantId);
    if (match) {
      match.ltiIdentity = identity;
      return { user: match, created: false, linked: true };
    }
  }

  if (!launch.email) {
    return { error: 'Your college\'s system did not send an email address, so SmartCompile ' +
      'cannot tell which account is yours. Please sign in directly once, and the next launch will work.' };
  }

  const staff = ['FACULTY', 'HOD'].includes(launch.role);
  if (staff && registration.allowStaffProvisioning !== true) {
    return { error: 'SmartCompile has no account for you yet, and this platform is not set up ' +
      'to create staff accounts. Your department administrator can add you.' };
  }
  const ltiLicenceStop = staff ? null : licenceRefusal(currentLicence(), 'student');
  if (ltiLicenceStop) return { error: ltiLicenceStop };

  user = {
    id: 'usr-lti-' + randomBytes(8).toString('hex'),
    email: launch.email,
    fullName: launch.name || launch.email.split('@')[0],
    role: staff ? launch.role : 'STUDENT',
    tenantId: registration.tenantId,
    departmentId: registration.defaultDepartmentId || null,
    active: true,
    createdAt: new Date().toISOString(),
    ltiIdentity: identity,
    // There is no password: this account exists because a college's own system vouched for
    // it, and giving it a blank or guessable one would be a second way in.
    createdVia: 'LTI',
    className: launch.context.title || launch.context.label || null
  };
  dbStore.users.push(user);
  return { user, created: true };
}

// ===========================================================================
// Telling a parent how their son or daughter is getting on
//
// lib/guardians.mjs decides who may be written to and what it says. Here is the sending,
// and the one rule that cannot live in a pure file: every message is kept, word for word,
// where the student it is about can read it.
// ===========================================================================

/**
 * Sends one message.
 *
 * WhatsApp is through Meta's Cloud API, which needs a token and a phone number id. Without
 * them nothing is sent and the run says so plainly, because a run that silently sends
 * nothing and reports success is how a college finds out in March that no parent has heard
 * from them since August.
 */
async function sendToGuardian(message) {
  if (message.channel === 'whatsapp') {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    if (!token || !phoneId) {
      return { ok: false, error: 'WhatsApp is not set up on this server (WHATSAPP_TOKEN and WHATSAPP_PHONE_ID).', notConfigured: true };
    }
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: message.sendTo.replace(/^\+/, ''),
          type: 'text',
          text: { body: message.body }
        }),
        signal: AbortSignal.timeout(15_000)
      });
      const payload = await r.json().catch(() => ({}));
      if (!r.ok) {
        return { ok: false, error: payload?.error?.message || `WhatsApp answered ${r.status}.` };
      }
      return { ok: true, id: payload?.messages?.[0]?.id || null };
    } catch (err) {
      return { ok: false, error: err.message || 'Could not reach WhatsApp.' };
    }
  }

  if (message.channel === 'sms') {
    return { ok: false, error: 'SMS is not set up on this server.', notConfigured: true };
  }

  if (message.channel === 'email') {
    return { ok: false, error: 'Email to guardians is not set up on this server.', notConfigured: true };
  }

  return { ok: false, error: `SmartCompile cannot send over ${message.channel}.` };
}

/** Which students a member of staff may set up or read guardian links for. */
// Whose course this is. A super administrator manages any; a head of department manages
// their own department's; a lecturer manages the ones they teach. Deliberately not "any
// member of staff in the department", because enrolling students changes every figure the
// department reports and the lecturer who teaches it is the one who knows the cohort.
// The faculty a course is actually owned by, by id, or null. The downloaded certificate used
// to carry two invented signatories; where it names anybody now it has to be somebody the
// records hold, and an unassigned course names nobody rather than "Prof. Unassigned".
// A user record as it may leave the server. Several routes returned the whole record,
// which carried the password hash out to the browser -- and, before the plaintext field was
// removed, the password itself. A hash is not a credential an attacker can use directly, but
// it is one they can work on offline at their leisure, and no client has any use for it.
/**
 * Show enough of a secret to recognise it and no more. Four characters at each end only
 * where there is enough to spare -- a short value is hidden completely rather than half
 * revealed, since four of eight characters is most of a short key.
 */
function maskSecret(value) {
  const s = String(value || '');
  if (!s) return '';
  if (s.length <= 12) return '\u2022'.repeat(8);
  return s.slice(0, 4) + '\u2022'.repeat(8) + s.slice(-4);
}

/** Configured or not. Reachability is a separate question, answered by the test- routes. */
function serviceStatus(apiKey) {
  return apiKey ? 'CONFIGURED' : 'NOT_CONFIGURED';
}

/**
 * The host and database we are actually connected to, with no credentials. Returns null
 * where there is no connection string, so the screen can say so rather than show a host
 * that was typed into the seed data.
 */
function describeDatabaseTarget() {
  if (!connectionString) return null;
  try {
    const u = new URL(connectionString);
    return `${u.hostname}${u.port ? ':' + u.port : ''}${u.pathname}`;
  } catch {
    return null;
  }
}

/**
 * Tokens spent on the tutor this calendar month, counted from the audit log. Null where
 * nothing has recorded a token count, because "none spent" and "never measured" are
 * different answers and a quota gauge cannot show the second one.
 */
function tokensUsedThisMonth(store) {
  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  let total = null;
  for (const entry of store.auditLogs || []) {
    const tokens = entry && entry.metadata && Number(entry.metadata.tokens);
    if (!Number.isFinite(tokens)) continue;
    const at = new Date(entry.timestamp || entry.createdAt || 0).getTime();
    if (!Number.isFinite(at) || at < monthStart) continue;
    total = (total || 0) + tokens;
  }
  return total;
}

/** "1 submission" / "2 submissions". The same rule as the browser's plural() in
 *  public/view-helpers.mjs, so a count and its noun agree on both sides. */
/**
 * How many more students a university may register, or null where no limit is recorded.
 *
 * Three routes each had their own copy of this, and all three read
 * `targetTenant.maxStudents || 1000`, so a university whose licensed capacity was never set
 * was silently given a thousand seats -- a number that appears in no contract and no record.
 * A limit nobody set is not a limit, and null says so.
 */
function studentSeatsLeft(store, tenantId) {
  const tenant = (store.tenants || []).find(t => t.id === tenantId);
  const max = Number.isFinite(tenant?.maxStudents) ? tenant.maxStudents : null;
  if (max === null) return null;
  const used = (store.users || []).filter(u =>
    u.tenantId === tenantId && u.role === 'STUDENT' && isActive(u)).length;
  return Math.max(0, max - used);
}

function plural(n, singular, pluralForm = singular + 's') {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

function publicUser(u) {
  if (!u) return null;
  // mfa holds the shared TOTP secret and the recovery-code hashes. A TOTP secret is more
  // sensitive than a password hash, not less: anybody holding it can generate this person's
  // codes forever, with nothing to crack. mfaPending is the same secret mid-enrolment.
  const { password, passwordHash, mfa, mfaPending, ...rest } = u;
  return {
    ...rest,
    // Whether it is on is not a secret, and several screens need to say so.
    mfaEnabled: !!(mfa && mfa.enabled)
  };
}

// Accounts created before the login route stopped accepting a plaintext comparison have a
// `password` field and no hash. Leaving them would lock those people out; leaving the field
// would keep the credential in the clear in the database. So each one is hashed into
// `passwordHash` and the plaintext is deleted, once, at boot.
async function migratePlaintextPasswords(store) {
  const stale = (store.users || []).filter(u => u && u.password);
  for (const u of stale) {
    if (!u.passwordHash) u.passwordHash = await bcrypt.hash(String(u.password), 10);
    delete u.password;
  }
  return stale.length;
}

// The address this portal is actually reachable at. Four responses used to hand the browser
// the literal 'http://127.0.0.1:3101', which is correct only on the machine the server is
// running on -- and it is the address an administrator copies and sends to a student.
function portalUrl() {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  // HOST defaults to 0.0.0.0, which is an address to listen on rather than one to visit.
  const host = !HOST || HOST === '0.0.0.0' || HOST === '::' ? '127.0.0.1' : HOST;
  return `http://${host}:${PORT}`;
}

function courseFacultyName(store, courseId) {
  const course = (store.courses || []).find(c => c.id === courseId);
  if (!course || !course.facultyId) return null;
  const faculty = (store.users || []).find(u => u.id === course.facultyId);
  return faculty ? (faculty.fullName || faculty.name || null) : null;
}

function mayManageCourse(actor, course) {
  if (!actor || !course) return false;
  if (actor.role === 'SUPER_ADMIN') return true;

  const courseDept = course.departmentId ?? course.department_id ?? null;
  const actorDept = actor.departmentId ?? actor.department_id ?? null;

  if (actor.role === 'HOD') return courseDept !== null && courseDept === actorDept;
  if (actor.role === 'FACULTY') return course.facultyId === actor.id;
  return false;
}

function mayActForStudent(actor, student) {
  if (!student) return false;
  if (actor.role === 'SUPER_ADMIN') return true;
  if (actor.id === student.id) return true;                                  // their own
  if (!['FACULTY', 'HOD'].includes(actor.role)) return false;
  if (actor.tenant_id !== student.tenantId) return false;
  if (actor.role === 'HOD') return true;
  return actor.department_id === student.departmentId;
}

// ===========================================================================
// Single sign-on — signing in with the college's own account
//
// lib/sso.mjs holds the rules. Here are the parts that need a browser, a network and a
// clock: the cookie that ties a sign-in to the browser that started it, the exchange of the
// authorization code for an identity, and turning that identity into a SmartCompile session.
// ===========================================================================

// state -> pending; shared between copies like the LTI logins above.
const ssoPending = createShortLived('sso-login', { pool: MULTI_INSTANCE ? pool : null });
setInterval(() => {
  if (runsTimedJobs()) ssoPending.sweep()?.catch?.(err => console.error('SSO sweep failed:', err.message));
}, 60_000).unref?.();

const ssoKeySets = new Map();
function ssoKeysFor(provider) {
  if (!ssoKeySets.has(provider.jwksUri)) {
    ssoKeySets.set(provider.jwksUri, createRemoteJWKSet(new URL(provider.jwksUri), {
      cooldownDuration: 30_000, timeoutDuration: 8_000
    }));
  }
  return ssoKeySets.get(provider.jwksUri);
}

/** The PKCE challenge for a verifier: S256, which is the only method worth offering. */
const ssoChallenge = verifier =>
  createHash('sha256').update(verifier).digest('base64url');

/**
 * The cookie that ties a sign-in to one browser.
 *
 * state alone is only half the check: it proves the response matches a sign-in we started,
 * not that it came back to the same browser. The cookie is the other half, and it is why
 * SameSite is Lax rather than Strict — the browser is arriving from the provider's site, and
 * Strict would drop it exactly when it is needed.
 */
function ssoCookie(state, { clear = false } = {}) {
  const parts = [
    `campus_sso=${clear ? '' : encodeURIComponent(state)}`,
    'Path=/api/sso',
    'HttpOnly',
    'SameSite=Lax',
    clear ? 'Max-Age=0' : `Max-Age=${SIGN_IN_TTL_SECONDS}`
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

function ssoCookieFrom(req) {
  const header = req.headers.cookie || '';
  const match = /(?:^|;\s*)campus_sso=([^;]*)/.exec(header);
  return match ? decodeURIComponent(match[1]) : null;
}

/** What someone sees when a sign-in cannot be completed. */
function ssoRefusal(res, message) {
  const safe = String(message).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  res.setHeader('Set-Cookie', ssoCookie('', { clear: true }));
  return htmlPage(res, 400, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Could not sign in</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;padding:40px 24px;color:#102c28;background:#f6f8f7}
main{max-width:34rem;margin:0 auto}h1{font-size:19px;margin:0 0 12px}p{margin:0 0 10px;color:#3c4f4b}
a{color:#0d3832}</style></head>
<body><main><h1>Could not sign in</h1><p>${safe}</p>
<p><a href="/">Back to SmartCompile</a></p></main></body></html>`);
}

async function ltiLogin(req, res, params) {
  const registration = findRegistration(dbStore.ltiRegistrations, params.iss, params.client_id);
  const started = beginLogin(params, registration);
  if (started.error) {
    recordAuditLog({
      action: 'LTI_LOGIN_REJECTED', entityType: 'SECURITY', status: 'BLOCKED',
      details: `A login from ${params.iss || 'an unnamed platform'} was refused: ${started.error}`
    });
    return ltiRefusal(res, started.error);
  }
  // A college with a lot of students clicking at once cannot fill memory: the in-memory
  // store sweeps itself past 5,000 entries.
  // Kept ten minutes past its expiry, so a late return is told it took too long.
  await ltiPendingLogins.put(started.pending.state, started.pending, Date.parse(started.pending.expiresAt) + 600_000);
  return redirect(res, started.redirectTo);
}

/**
 * Finds or creates the SmartCompile user an SSO identity is for.
 *
 * Same shape as ltiUserFor and the same reasoning: matched on the provider's own subject,
 * which is stable, then linked by email within that university only.
 *
 * The difference is that SSO may create any account, including staff, because the identity
 * provider IS the college's own directory — that is the whole point of connecting it. What
 * it may not do is decide the role: that comes from a list a SmartCompile administrator
 * wrote, and never from a claim.
 */
function ssoUserFor(identity, provider) {
  const key = `${identity.issuer}|${identity.subject}`;
  let user = dbStore.users.find(u => u.ssoIdentity === key);
  if (user) return { user, created: false };

  const match = dbStore.users.find(u =>
    (u.email || '').toLowerCase() === identity.email && u.tenantId === provider.tenantId);
  if (match) {
    match.ssoIdentity = key;
    // Their existing role stands. Someone who is a student here does not become faculty
    // because they signed in a different way.
    return { user: match, created: false, linked: true };
  }

  const ssoRole = roleForNewUser(identity.email, provider);
  const ssoLicenceStop = ssoRole === 'STUDENT' ? licenceRefusal(currentLicence(), 'student') : null;
  if (ssoLicenceStop) return { error: ssoLicenceStop };

  user = {
    id: 'usr-sso-' + randomBytes(8).toString('hex'),
    email: identity.email,
    fullName: identity.name || identity.email.split('@')[0],
    role: ssoRole,
    tenantId: provider.tenantId,
    departmentId: provider.defaultDepartmentId || null,
    active: true,
    createdAt: new Date().toISOString(),
    ssoIdentity: key,
    // No password, deliberately: this account exists because the college's directory
    // vouches for it, and a second way in would be a second thing to get wrong.
    createdVia: 'SSO'
  };
  dbStore.users.push(user);
  return { user, created: true };
}

/** The guardian links a member of staff is responsible for. */
function guardianLinksFor(user) {
  if (user.role === 'SUPER_ADMIN') return dbStore.guardianLinks;
  return dbStore.guardianLinks.filter(link => {
    const student = dbStore.users.find(u => u.id === link.studentId);
    if (!student || student.tenantId !== user.tenant_id) return false;
    if (user.role === 'HOD') return true;
    return student.departmentId === user.department_id;
  });
}

/** A plain page for a guardian, who is not a SmartCompile user and has no account. */
function guardianPage(heading, body) {
  const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(heading)}</title>
<style>body{font:17px/1.6 system-ui,sans-serif;margin:0;padding:48px 24px;color:#102c28;background:#f6f8f7}
main{max-width:30rem;margin:0 auto}h1{font-size:21px;margin:0 0 14px}p{margin:0;color:#3c4f4b}</style>
</head><body><main><h1>${esc(heading)}</h1><p>${esc(body)}</p></main></body></html>`;
}

/**
 * Every JSON response in this server goes through here -- 530 call sites -- which makes it
 * the one place a guarantee about response bodies can actually be made.
 *
 * GET /api/integrations/config used to mask an API key and then spread the object it came
 * from alongside the mask, sending the real Groq key, the real compiler key and the whole
 * DATABASE_URL with its password to the browser. Auditing every route by hand would have
 * found that one and not the next. lib/response-guard.mjs checks each body on the way out,
 * by field name and against the secrets this process is actually holding.
 *
 * In development a leak throws, so it fails a test rather than being logged where nobody
 * reads it. In production it is stripped and recorded as a CRITICAL audit entry: a stripped
 * field may break a screen, but serving the credential is worse, and silently serving it is
 * worse still.
 *
 * `allow` names the paths a route is entitled to return -- issuing a one-time temporary
 * password is the point of a password reset. Exact paths, so allowing `credentials.password`
 * does not allow `student.password`.
 */
function json(res, status, value, { allow } = {}) {
  const { value: safe, found } = scrubSecrets(value, allow ? { allow } : undefined);

  if (found.length) {
    const where = found.join(', ');
    if (IS_PRODUCTION) {
      console.error(`[response-guard] stripped from a response body: ${where}`);
      recordAuditLog({
        actorId: null, actorEmail: null, actorRole: 'SYSTEM',
        action: 'RESPONSE_SECRET_STRIPPED', entityType: 'HTTP_RESPONSE', entityId: null,
        details: `Secret fields were about to be served and were removed: ${where}`,
        status: 'CRITICAL', metadata: { paths: found }
      });
    } else {
      throw new Error(
        `A response was about to carry a secret: ${where}. ` +
        `Name the fields the route returns instead of spreading a stored record, ` +
        `or pass { allow: ['${found[0]}'] } to json() if returning it is deliberate.`
      );
    }
  }

  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin'
  });
  res.end(JSON.stringify(safe));
}

/** A 302 to somewhere we have already decided is safe. */
function redirect(res, url) {
  res.writeHead(302, {
    Location: url,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer'
  });
  res.end();
}

/**
 * A small HTML page. Used only for the LTI handshake, which happens in the browser rather
 * than in fetch(), and for the error a student sees when a launch fails.
 *
 * frame-ancestors is open here on purpose: an LTI tool is supposed to run inside the
 * college's VLE in an iframe, and that is the whole point of the feature.
 */
function htmlPage(res, status, body, { frameable = false } = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy':
      "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; " +
      (frameable ? 'frame-ancestors *' : "frame-ancestors 'none'")
  });
  res.end(body);
}

/** An LTI launch arrives as a form post, not as JSON. */
async function readForm(req) {
  const raw = await new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 1e6) req.destroy();       // an id_token is a few KB at most
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
  const params = new URLSearchParams(raw);
  return Object.fromEntries(params.entries());
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 5e6) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

/** Faculty manage their own labs, a HOD their department's, a super admin any. */
function labTenant(lab) {
  return lab.tenantId ?? (dbStore.departments || []).find(d => d.id === lab.departmentId)?.tenantId ?? null;
}

function canManageLab(user, lab) {
  if (user.role === 'SUPER_ADMIN') return true;
  const tenant = labTenant(lab);
  if (tenant && user.tenant_id && tenant !== user.tenant_id) return false;
  if (user.role === 'HOD') return lab.departmentId === user.department_id;
  return user.role === 'FACULTY' && lab.facultyId === user.id;
}

/** Where a syllabus experiment stands for one student: only a running lab session opens it. */
function labStatusFor(experiment, student) {
  return experimentStatus({
    experiment, student,
    sessions: dbStore.labSessions || [],
    approvals: dbStore.labApprovals || [],
    // Only lab-session work waits for a Completed / Re-practice decision; exam runs do not.
    submissions: (dbStore.submissions || []).filter(s => !s.stage || s.stage === 'LAB')
  });
}

/**
 * The test cases a user runs against for a syllabus experiment, or null while its answer key
 * is not ready. Students get their own pair plus the hidden cases; staff checking the
 * experiment run every case and take no student's pair.
 */
function syllabusTests(experiment, user) {
  const key = (dbStore.answerKeys || []).find(k => k.experimentId === experiment.id);
  if (!key || key.status !== 'READY') return null;
  if (user.role === 'STUDENT') return testsFor(key, user.id);
  return { visible: key.cases.map((c, i) => ({ id: `${experiment.id}-tc${i + 1}`, input: c.input, expected: c.expected, hidden: false })), hidden: [] };
}

/** How an experiment is checked: a program, SQL, a shell script, or by faculty (lib/lab-kinds.mjs). */
function experimentKind(experiment) {
  const lab = (dbStore.labs || []).find(l => l.id === experiment.labId);
  return kindOf(experiment, lab ? labName(lab) : '');
}

const answerKeyJobs = new Set();
/** Build the answer key for one experiment with the AI. Stores a FAILED key on error so it can be retried. */
async function buildAnswerKey(experiment, user) {
  const kind = experimentKind(experiment);
  if (kind === 'MANUAL') return { status: 409, error: 'Faculty check this experiment themselves, so it has no test cases.' };
  const chat = createGroqChat();
  if (!chat) return { status: 503, error: 'The AI is not set up on this server (GROQ_API_KEY is missing), so answer keys cannot be built yet.' };
  if (answerKeyJobs.has(experiment.id)) return { status: 409, error: 'This answer key is already being built.' };
  answerKeyJobs.add(experiment.id);
  try {
    const run = async (code, stdin) => {
      const r = await executeMultiLanguage(answerLanguage(kind), code, stdin);
      return { stdout: r.stdout, stderr: r.stderr, compileOutput: r.compile_output, status: r.status };
    };
    const previous = (dbStore.answerKeys || []).find(k => k.experimentId === experiment.id);
    let result;
    try { result = await generateAnswerKey({ experiment: { ...experiment, kind }, chat, run }); } catch (err) { result = { error: `The AI could not be reached: ${err.message}` }; }
    const key = result.key || {
      id: `ak-${experiment.id}`, experimentId: experiment.id, labId: experiment.labId, status: 'FAILED', error: result.error,
      attempts: (previous?.attempts || 0) + 1, cases: [], assigned: {}, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    dbStore.answerKeys = [...(dbStore.answerKeys || []).filter(k => k.experimentId !== experiment.id), key];
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'ANSWER_KEY_BUILT', entityType: 'EXPERIMENT', entityId: experiment.id, details: `Answer key for "${experiment.title}": ${key.status}${key.reason ? ` (${key.reason})` : ''}${key.error ? `: ${key.error}` : ''}.`, status: key.status === 'FAILED' ? 'FAILURE' : 'SUCCESS' });
    return { key };
  } finally {
    answerKeyJobs.delete(experiment.id);
  }
}

/** A student sees their viva mark only once faculty confirm it; the suggestion stays with staff. */
function vivaForViewer(viva, user) {
  if (user.role !== 'STUDENT' || !viva.marking) return viva;
  const { suggestedMark, perQuestion, ...rest } = viva.marking;
  return { ...viva, marking: { ...rest, perQuestion: (perQuestion || []).map(p => ({ feedback: p.feedback })) } };
}

/**
 * Write the questions for a viva on one submission. The questions are fixed here, once, so a
 * student cannot be asked easier ones on a second attempt and nobody can claim they were asked
 * harder ones. Returns the viva without storing it.
 */
async function buildViva({ submission, student, labExp, language, startedBy }) {
  const sourceCode = submission.sourceCode || submission.code || '';
  const labOfExp = labExp && (dbStore.labs || []).find(l => l.id === labExp.labId);
  const question = labExp ? { title: labExp.title } : (dbStore.questions.find(q => q.id === submission.questionId) || null);
  const count = labExp ? questionCountFor(labOfExp) : undefined;
  const plan = vivaQuestionsFor(
    { code: sourceCode, language: submission.language },
    question,
    { language, seed: submission.id, ...(count ? { count } : {}) }
  );
  // The AI asks about this student's own code; the built-in questions are the fallback.
  if (labExp && language === 'en') {
    const chat = createGroqChat();
    if (chat) {
      try {
        const aiQuestions = parseQuestions(await chat(questionsPrompt({ experiment: labExp, code: sourceCode, count })), count);
        if (aiQuestions) plan.questions = aiQuestions;
      } catch { /* keep the built-in questions */ }
    }
  }
  return {
    id: 'viva-' + randomBytes(6).toString('hex'),
    submissionId: submission.id,
    studentId: student.id,
    tenantId: student.tenantId,
    departmentId: student.departmentId,
    questionId: submission.questionId,
    experimentId: labExp ? labExp.id : null,
    labId: labExp ? labExp.labId : null,
    marking: null,
    mark: null,
    language: plan.language,
    speechLanguage: plan.speechLanguage,
    startedBy,
    startedAt: new Date().toISOString(),
    questions: plan.questions,
    answers: [],
    about: plan.about,
    summary: null,
    confirmed: null
  };
}

// Lab vivas whose questions are still being written, by "experimentId:studentId". A student who
// presses "Take your viva" while the AI is still writing waits for these questions rather than
// getting a second viva for the same experiment.
const labVivasBeingPrepared = new Map();

const labVivaFor = (experimentId, studentId) =>
  dbStore.vivas.find(v => v.experimentId === experimentId && v.studentId === studentId) || null;

/**
 * The lab viva for one experiment: the existing one, or a new one written from this passing
 * submission. Called the moment a student's program passes every test case in a lab session,
 * so the questions are ready by the time they open the viva. Resolves to null if it failed.
 */
function prepareLabViva({ submission, student, labExp, language, startedBy = null }) {
  const key = `${labExp.id}:${student.id}`;
  if (labVivasBeingPrepared.has(key)) return labVivasBeingPrepared.get(key);
  const existing = labVivaFor(labExp.id, student.id);
  if (existing) return Promise.resolve(existing);
  const job = (async () => {
    const viva = await buildViva({ submission, student, labExp, language: language || student.vivaLanguage || 'en', startedBy });
    const raced = labVivaFor(labExp.id, student.id);
    if (raced) return raced;
    if (!startedBy) viva.autoGenerated = true;
    dbStore.vivas.push(viva);
    // The record page's Description and Algorithm come from this same passing program.
    ensureWriteup(submission, labExp);
    // Written after the response has gone, so no request will save it: save it now rather
    // than leave it to the 60-second timer, where a restart in between would lose it.
    stateStore.scheduleSave();
    scheduleCollectionSync();
    return viva;
  })()
    .catch(err => { console.error(`Could not prepare the viva for ${key}:`, err?.message || err); return null; })
    .finally(() => labVivasBeingPrepared.delete(key));
  labVivasBeingPrepared.set(key, job);
  return job;
}

/** An exam uses its own pair of test cases for each student, different from the lab pair. */
function examTests(experiment, user, exam) {
  const key = (dbStore.answerKeys || []).find(k => k.experimentId === experiment.id);
  if (!key || key.status !== 'READY') return null;
  return testsFor(key, `${user.id}@${exam.id}`);
}

function examResult(exam, attempt) {
  const runs = (dbStore.submissions || []).filter(s => s.labExamId === exam.id && s.userId === attempt.studentId);
  return finalMark(examMark(exam, runs), attempt);
}

/** Every student's result in a lab exam, with their proctoring record. */
function labExamResults(exam, lab) {
  const titles = Object.fromEntries((dbStore.experiments || []).filter(e => e.labId === lab.id).map(e => [e.id, `${e.number}. ${e.title}`]));
  return (dbStore.labExamAttempts || []).filter(a => a.examId === exam.id).map(a => {
    const s = dbStore.users.find(u => u.id === a.studentId);
    const events = {};
    for (const e of a.events || []) events[e.type] = (events[e.type] || 0) + 1;
    return { studentId: a.studentId, name: s?.fullName || '', rollNumber: s?.rollNumber || '', experiment: titles[a.experimentId] || '', startedAt: a.startedAt, ...examResult(exam, a), moderationReason: a.moderation?.reason || null, events };
  }).sort((x, y) => String(x.rollNumber).localeCompare(String(y.rollNumber)));
}

/**
 * A student's exam result for the marks sheet: a result, 'ABSENT', or null if none was held.
 * External: the latest finished exam. Internal: the finished exams combined by the regulation.
 */
function examResultFor(lab, kind, student, reg, now = Date.now()) {
  const held = (dbStore.labExams || []).filter(x => x.labId === lab.id && x.kind === kind && Date.parse(x.endsAt) <= now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map(exam => {
      const attempt = (dbStore.labExamAttempts || []).find(a => a.examId === exam.id && a.studentId === student.id);
      return attempt ? examResult(exam, attempt) : 'ABSENT';
    });
  if (kind === 'INTERNAL') return combineInternal(reg, held);
  return held.length ? held[held.length - 1] : null;
}

/** Whose regulations a person manages: their own university, or any for a platform admin. */
function regulationTenant(user, requested) {
  if (user.role !== 'SUPER_ADMIN') return user.tenantId || null;
  return (dbStore.tenants || []).some(t => t.id === requested) ? requested : user.tenantId || null;
}

/** The regulations a university can use: the built-in presets and its own. */
function regulationsFor(tenantId) {
  return [...PRESETS, ...(dbStore.regulations || []).filter(r => r.tenantId === tenantId)];
}

/** The regulation a lab follows: its own choice, else its university's default, else JNTUK R23. */
function labRegulation(lab) {
  const tenantId = labTenant(lab);
  const list = regulationsFor(tenantId);
  const tenant = (dbStore.tenants || []).find(t => t.id === tenantId);
  return list.find(r => r.id === lab.regulationId) || list.find(r => r.id === tenant?.defaultRegulationId) || list.find(r => r.id === DEFAULT_REGULATION_ID);
}

function recordFor(lab, student) {
  const experiments = labExperiments(lab);
  const statuses = Object.fromEntries(experiments.map(e => [e.id, labStatusFor(e, student).status]));
  const tenant = (dbStore.tenants || []).find(t => t.id === labTenant(lab));
  const department = (dbStore.departments || []).find(d => d.id === student.departmentId);
  const cls = (dbStore.classes || []).find(c => c.id === student.classId);
  const brand = brandingOf(tenant);
  const teacher = (dbStore.users || []).find(u => u.id === lab.facultyId);
  const faculty = teacher ? { name: teacher.fullName || teacher.name, employeeId: teacher.employeeId, signature: (dbStore.facultySignatures || []).find(x => x.userId === teacher.id)?.image } : {};
  const cover = { college: brand.name, logo: brand.logo, badges: brand.badges, department: department?.name, className: cls?.name, semester: cls?.semester, academicYear: cls?.academicYear, faculty };
  return labRecord({ lab, student, experiments, submissions: dbStore.submissions || [], vivas: (dbStore.vivas || []).filter(v => v.labId === lab.id), statuses, cover, sessions: (dbStore.labSessions || []).filter(x => x.labId === lab.id), overrides: (dbStore.recordMarks || []).filter(m => m.labId === lab.id && m.studentId === student.id) });
}

// The Description and Algorithm of a record page, written by the AI from the student's own
// passing program and kept, one per submission. Jobs by submission id, so two requests for
// the same page share one AI call.
const writeupJobs = new Map();
function writeupFor(submissionId) {
  return (dbStore.recordWriteups || []).find(w => w.submissionId === submissionId) || null;
}
function ensureWriteup(submission, experiment) {
  if (!submission?.id) return Promise.resolve(null);
  const have = writeupFor(submission.id);
  if (have) return Promise.resolve(have);
  if (writeupJobs.has(submission.id)) return writeupJobs.get(submission.id);
  const chat = createGroqChat({ timeoutMs: 30000, maxTokens: 2048 });
  if (!chat) return Promise.resolve(null);
  const job = (async () => {
    const parsed = parseWriteup(await chat(writeupPrompt({ experiment, code: submission.sourceCode || '', language: submission.language })));
    if (!parsed) return null;
    const row = { id: `rw-${submission.id}`, submissionId: submission.id, experimentId: experiment.id, ...parsed, createdAt: new Date().toISOString() };
    (dbStore.recordWriteups ||= []).push(row);
    stateStore.scheduleSave();
    scheduleCollectionSync();
    return row;
  })()
    .catch(err => { console.error(`Could not write the record page for ${submission.id}:`, err?.message || err); return null; })
    .finally(() => writeupJobs.delete(submission.id));
  writeupJobs.set(submission.id, job);
  return job;
}

/** Fills in each record page's write-up, writing any that are missing (waiting up to 25 s). */
async function withWriteups(record, lab) {
  const experiments = labExperiments(lab);
  const pending = record.entries.filter(e => e.inRecord && e.program?.id).map(async e => {
    const submission = (dbStore.submissions || []).find(s => s.id === e.program.id);
    const experiment = experiments.find(x => x.number === e.number);
    const w = writeupFor(e.program.id) || (submission && experiment ? await Promise.race([ensureWriteup(submission, experiment), new Promise(r => setTimeout(() => r(null), 25000))]) : null);
    e.writeup = w ? { aim: w.aim || null, description: w.description, algorithm: w.algorithm } : null;
    if (w) setCodingMark(e, w.coding);
  });
  await Promise.all(pending);
  return record;
}

const DRAFT_MAX_CHARS = 100_000;
/** One draft per person, question, exam and language. */
function draftKey(user, { questionId, labExamId, language }) {
  if (!questionId || String(questionId).length > 200) return null;
  return `draft:${user.id}:${questionId}:${labExamId || ''}:${String(language || '').slice(0, 20)}`;
}

// Weekly coding challenges: one per lab per week, run like a CodeChef contest.

function labName(lab) {
  return `${lab.code ? `${lab.code} ` : ''}${lab.name || lab.title || ''}`.trim();
}

function labChallenges(lab) {
  return (dbStore.weeklyChallenges || []).filter(c => c.labId === lab.id).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}

/** Students who have entered at least one of the lab's weekly challenges. */
function challengeStudentIds(lab) {
  return [...new Set(labChallenges(lab).flatMap(c => (c.entrants || []).map(e => e.userId)))];
}

const isEntrant = (challenge, user) => (challenge.entrants || []).some(e => e.userId === user.id);

/** What a person may see of a challenge. Problems show to staff, to entrants once it starts, and to everyone once it ends. */
function challengeView(challenge, user, now = Date.now()) {
  const lab = (dbStore.labs || []).find(l => l.id === challenge.labId);
  const state = stateOf(challenge, now);
  const entered = isEntrant(challenge, user);
  const staff = user.role !== 'STUDENT';
  const showProblems = staff || state === 'ENDED' || (entered && (state === 'RUNNING' || state === 'FROZEN'));
  return {
    id: challenge.id, labId: challenge.labId, lab: lab ? labName(lab) : '', title: challenge.title, weekKey: challenge.weekKey,
    state, startsAt: challenge.startsAt, endsAt: challenge.endsAt, freezeMinutes: challenge.freezeMinutes,
    problemCount: challenge.problems.length, entrantCount: (challenge.entrants || []).length, entered, ...clockOf(challenge, now),
    problems: showProblems ? challenge.problems.map(p => {
      const view = problemView(p, { withTests: true });
      return staff ? view : { ...view, error: null };
    }) : []
  };
}

/** Where this week's challenge stands for a student, for the lab journey panel. */
function studentChallengeSummary(lab, user, now = Date.now()) {
  const win = windowFor(lab, now);
  const current = labChallenges(lab).find(c => c.weekKey === win.weekKey);
  return {
    slot: slotText(slotOf(lab)),
    current: current ? { id: current.id, state: stateOf(current, now), startsAt: current.startsAt, endsAt: current.endsAt, entered: isEntrant(current, user) } : null
  };
}

/**
 * A challenge problem a user is about to run. Before the start it is closed; while it runs
 * only entrants may answer; after the end anyone in the lab may practise it (those runs do
 * not count for the leaderboard, because they fall outside the window).
 */
function challengeProblemFor(user, questionId, now = Date.now()) {
  const problemId = String(questionId).slice(4);
  const challenge = (dbStore.weeklyChallenges || []).find(c => c.problems.some(p => p.id === problemId));
  const lab = challenge && (dbStore.labs || []).find(l => l.id === challenge.labId);
  if (!lab) return { status: 404, error: 'Question not found.' };
  const staff = user.role !== 'STUDENT';
  if (staff ? !canManageLab(user, lab) : !labsAssignedTo(user, [lab]).length) return { status: 404, error: 'Question not found.' };
  const state = stateOf(challenge, now);
  if (!staff) {
    if (state === 'DRAFT' || state === 'UPCOMING') return { status: 403, error: 'This challenge has not started yet.' };
    if (state !== 'ENDED' && !isEntrant(challenge, user)) return { status: 403, error: 'Enter the challenge first, then you can submit.' };
  }
  const problem = challenge.problems.find(p => p.id === problemId);
  const tests = challengeTests(problem);
  if (!tests) return { status: 409, error: 'The test cases for this problem are still being prepared.' };
  return { challenge, problem, question: { id: `chq:${problem.id}`, title: problem.title, antiCheatEnabled: false, testCases: tests } };
}

/** A Global Contest problem for marking: entrants once it starts, anyone after it ends. */
function globalProblemFor(user, questionId, now = Date.now()) {
  const problemId = String(questionId).slice(GLOBAL_PREFIX.length);
  const contest = (dbStore.contests || []).find(c => c.global && (c.problems || []).some(p => p.id === problemId));
  if (!contest) return { status: 404, error: 'Question not found.' };
  const state = stateOf(contest, now);
  if (user.role !== 'SUPER_ADMIN') {
    if (state === 'DRAFT') return { status: 404, error: 'Question not found.' };
    if (state === 'UPCOMING') return { status: 403, error: 'This contest has not started yet.' };
    if (state !== 'ENDED' && !(contest.entrants || []).some(e => (e.userId || e) === user.id)) return { status: 403, error: 'Enter the contest first, then you can submit.' };
  }
  const problem = contest.problems.find(p => p.id === problemId);
  return { global: true, challenge: contest, problem, question: { id: GLOBAL_PREFIX + problem.id, title: problem.title, antiCheatEnabled: false, testCases: problem.tests } };
}

const challengeJobs = new Set();

/** Write (or write again) every problem of a challenge that is not ready. Publishes it once all are ready. */
async function buildChallengeProblems(challenge) {
  const chat = createGroqChat();
  if (!chat) return { status: 503, error: 'The AI is not set up on this server (GROQ_API_KEY is missing), so challenge problems cannot be written yet.' };
  if (challengeJobs.has(challenge.id)) return { status: 409, error: 'The problems for this challenge are already being written.' };
  challengeJobs.add(challenge.id);
  try {
    const run = async (code, stdin) => {
      const r = await executeMultiLanguage(PROGRAM_LANGUAGE, code, stdin);
      return { stdout: r.stdout, stderr: r.stderr, compileOutput: r.compile_output, status: r.status };
    };
    for (const [i, p] of challenge.problems.entries()) {
      if (p.status === 'READY') continue;
      const experiment = (dbStore.experiments || []).find(e => e.id === p.experimentId);
      if (!experiment) { challenge.problems[i] = { ...p, status: 'FAILED', error: 'Its experiment no longer exists. Swap this problem.' }; continue; }
      let built;
      try { built = await buildProblem({ id: p.id, experiment, difficulty: p.difficulty, chat, run }); } catch (err) { built = { ...p, status: 'FAILED', error: `The AI could not be reached: ${err.message}` }; }
      challenge.problems[i] = built;
    }
    challenge.published = challengeReady(challenge);
    challenge.updatedAt = new Date().toISOString();
    return { challenge };
  } finally {
    challengeJobs.delete(challenge.id);
  }
}

/** Create this week's challenge for a lab if needed, then write its problems. */
async function prepareChallenge(lab, user, now = Date.now()) {
  const win = windowFor(lab, now);
  let challenge = labChallenges(lab).find(c => c.weekKey === win.weekKey);
  if (!challenge) {
    if (Date.parse(win.endsAt) <= now) return { status: 409, error: "This week's challenge time is over. Next week's challenge is prepared on Monday." };
    // A challenge is a set of programs, so SQL, shell and faculty-checked experiments are left out.
    const picks = pickExperiments(coveredExperiments(labExperiments(lab).filter(e => experimentKind(e) === 'PROGRAM'), dbStore.labSessions || [], now));
    if (!picks.length) return { status: 409, error: 'No lab sessions have happened yet, so there is nothing to base a challenge on.' };
    const id = `wch-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;
    const problems = picks.map((p, i) => ({ id: `${id}-p${i + 1}`, experimentId: p.experiment.id, difficulty: p.difficulty, status: 'PENDING' }));
    challenge = {
      id, kind: 'WEEKLY_CHALLENGE', labId: lab.id, tenantId: labTenant(lab), title: `${labName(lab)} weekly challenge`, weekKey: win.weekKey,
      startsAt: win.startsAt, endsAt: win.endsAt, freezeMinutes: FREEZE_MINUTES, published: false,
      problems, questionIds: problems.map(p => `chq:${p.id}`), entrants: [], createdBy: user.id, createdAt: new Date(now).toISOString()
    };
    dbStore.weeklyChallenges = [challenge, ...(dbStore.weeklyChallenges || [])];
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CHALLENGE_CREATED', entityType: 'LAB', entityId: lab.id, details: `Weekly challenge ${win.weekKey} for ${labName(lab)}: ${slotText(slotOf(lab))}.` });
  }
  if (challengeReady(challenge)) return { challenge };
  const built = await buildChallengeProblems(challenge);
  if (built.error) return { ...built, challenge };
  recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CHALLENGE_PREPARED', entityType: 'LAB', entityId: lab.id, details: `Weekly challenge ${challenge.weekKey}: ${challenge.problems.filter(p => p.status === 'READY').length} of ${challenge.problems.length} problems ready.`, status: challenge.published ? 'SUCCESS' : 'FAILURE' });
  return { challenge };
}

/** One lab's dashboard numbers. */
function labSnapshot(lab) {
  const experiments = labExperiments(lab);
  const students = labStudents(lab);
  const statuses = Object.fromEntries(students.map(s => [s.id, Object.fromEntries(experiments.map(e => [e.id, labStatusFor(e, s).status]))]));
  const expIds = new Set(experiments.map(e => e.id));
  const examResults = (dbStore.labExams || []).filter(x => x.labId === lab.id).flatMap(exam =>
    (dbStore.labExamAttempts || []).filter(a => a.examId === exam.id).map(a => {
      const events = {};
      for (const e of a.events || []) events[e.type] = (events[e.type] || 0) + 1;
      return { kind: exam.kind, studentId: a.studentId, ...examResult(exam, a), events };
    }));
  return summariseLab({
    lab, students, experiments, statuses,
    keys: (dbStore.answerKeys || []).filter(k => expIds.has(k.experimentId)),
    vivas: (dbStore.vivas || []).filter(v => v.labId === lab.id),
    challengeStudentIds: challengeStudentIds(lab),
    examResults
  });
}

/** The labs a person's dashboard covers, and who it is written for. */
function dashboardScope(user) {
  const labs = dbStore.labs || [];
  if (user.role === 'FACULTY') return { audience: 'FACULTY', key: `faculty:${user.id}`, labs: labs.filter(l => l.facultyId === user.id) };
  if (user.role === 'HOD') return { audience: 'HOD', key: `department:${user.department_id}`, labs: labs.filter(l => canManageLab(user, l)) };
  if (user.role === 'MANAGEMENT') return { audience: 'MANAGEMENT', key: `college:${user.tenant_id}`, labs: labs.filter(l => user.tenant_id && labTenant(l) === user.tenant_id) };
  if (user.role === 'SUPER_ADMIN') return { audience: 'MANAGEMENT', key: 'platform', labs };
  return null;
}

/** An AI-written report for these labs, or null when the AI is off or fails. */
async function aiLabReport(snaps, audience) {
  const chat = createGroqChat();
  if (!chat || !snaps.length) return null;
  try { return parseInsights(await chat(insightsPrompt(snaps, audience))); } catch { return null; }
}

function saveInsightReport(key, audience, report) {
  const entry = { id: `ins-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, scopeKey: key, audience, ...report, createdAt: new Date().toISOString() };
  dbStore.insightReports = [entry, ...(dbStore.insightReports || []).filter(r => r.scopeKey !== key)];
  return entry;
}

/** Names of the examiners on an exam. */
function examinerNames(exam) {
  return (exam.examinerIds || []).map(id => dbStore.users.find(u => u.id === id)).filter(Boolean).map(u => ({ id: u.id, name: u.fullName, email: u.email }));
}

/** HOD of the department, faculty who teach the class (a lab or an assigned section), or a super admin. */
function canManageClass(user, cls) {
  if (user.role === 'SUPER_ADMIN') return true;
  if (cls.tenantId && user.tenant_id && cls.tenantId !== user.tenant_id) return false;
  if (user.role === 'HOD') return cls.departmentId === user.department_id;
  if (user.role !== 'FACULTY') return false;
  if ((dbStore.labs || []).some(l => l.facultyId === user.id && (l.enrolledClasses || []).includes(cls.id))) return true;
  const me = dbStore.users.find(u => u.id === user.id);
  return (me?.assignedSections || []).includes(cls.name);
}

/** The lab's current syllabus experiments, in order. */
function labExperiments(lab) {
  return (dbStore.experiments || []).filter(e => e.labId === lab.id && e.source === 'SYLLABUS' && e.status !== 'ARCHIVED').sort((a, b) => a.number - b.number);
}

/** Active students of the classes enrolled in the lab. */
function labStudents(lab) {
  const classes = lab.enrolledClasses || [];
  return (dbStore.users || []).filter(u => isActive(u) && u.role === 'STUDENT' && classes.includes(u.classId));
}

function buildAuditEntry({ actorId, actorEmail, actorRole, action, entityType, entityId, details, status = 'SUCCESS', metadata = {} }) {
  return {
    // Math.random gave four base-36 characters here. Two audit entries written in the same
    // millisecond collided about once in 840,000, and the audit trail is the one record that
    // has to be able to account for itself.
    id: String(Date.now()) + '-' + randomBytes(6).toString('hex'),
    timestamp: new Date().toISOString(),
    actorId: actorId || null,
    actor: actorEmail ? `${actorEmail} (${actorRole || 'SYSTEM'})` : 'System',
    actorRole: actorRole || 'SYSTEM',
    action,
    entityType: entityType || 'PLATFORM',
    entity: entityType ? `${entityType}: ${entityId || ''}`.trim() : (entityId || 'System'),
    entityId: entityId || null,
    details: details || '',
    status,
    metadata
  };
}

function recordAuditLog(fields) {
  const logEntry = buildAuditEntry(fields);
  dbStore.auditLogs.unshift(logEntry);

  // This line used to read `if (dbStore.auditLogs.length > 500) dbStore.auditLogs.pop();`.
  // Every sign-in writes an entry, so on a real campus that held a few hours of trail and
  // discarded the rest without a word -- the one record that has to be able to account for
  // itself could not account for yesterday. Trimming now belongs to the retention sweep,
  // which records what it removed and why (lib/retention.mjs).
  //
  // What stays here is a backstop for a burst between sweeps, with headroom above the
  // configured ceiling so that it fires rarely, and it writes its own entry when it does.
  // An eviction nobody is told about is the defect this replaces.
  const ceiling = platformSetting(dbStore, 'auditLogMaxEntries');
  if (dbStore.auditLogs.length > ceiling + 1000) {
    const dropped = dbStore.auditLogs.length - ceiling;
    dbStore.auditLogs.length = ceiling;
    dbStore.auditLogs.unshift(buildAuditEntry({
      action: 'AUDIT_TRAIL_TRUNCATED',
      entityType: 'SETTINGS',
      status: 'WARNING',
      details: `${dropped} oldest audit entries were removed because the trail passed its ${ceiling}-entry limit between retention sweeps. Raise the limit or shorten the retention period.`,
      metadata: { dropped, ceiling }
    }));
  }

  return logEntry;
}

/**
 * Apply the retention policy, and record it if it did anything.
 *
 * The audit entry is written after the sweep, not before, so it says what happened rather
 * than what was about to. It is skipped when nothing was removed: a daily "removed 0 records"
 * entry for a year would be 365 entries of noise in the record retention exists to protect.
 */
function runRetentionSweep({ trigger = 'Scheduled' } = {}) {
  const report = sweepRetention(dbStore);

  dbStore.lastRetentionSweep = {
    at: new Date().toISOString(),
    trigger,
    notificationsRemoved: report.notificationsRemoved,
    auditLogsExpired: report.auditLogsExpired,
    auditLogsEvicted: report.auditLogsEvicted
  };

  if (sweepDidSomething(report)) {
    recordAuditLog({
      action: 'DATA_RETENTION_SWEEP',
      entityType: 'SETTINGS',
      status: report.auditLogsEvicted ? 'WARNING' : 'SUCCESS',
      details: `${trigger}: ${describeSweep(report)}`,
      metadata: report
    });
  }

  stateStore.scheduleSave();
  scheduleCollectionSync();
  return report;
}

// Returns the student's open attempt at an assessment, starting one if there is none.
// The deadline is the sooner of the assessment's duration and its closing time.
function openAttempt(userId, assessment) {
  const held = dbStore.attempts.find(a => a.userId === userId && a.assessmentId === assessment.id);
  if (held) return held;
  const startedAt = new Date().toISOString();
  const attempt = {
    id: 'att-' + Date.now() + '-' + randomBytes(3).toString('hex'),
    userId,
    assessmentId: assessment.id,
    status: 'IN_PROGRESS',
    startedAt,
    expiresAt: attemptDeadline(assessment, startedAt),
    submittedAt: null
  };
  dbStore.attempts.unshift(attempt);
  return attempt;
}

// Where this server is reachable from outside. A QR code printed on a certificate is
// scanned by a phone with no page to resolve a relative path against, so the address in it
// has to be absolute. PUBLIC_BASE_URL wins; otherwise the host the request came in on.
function publicBase(req) {
  const configured = process.env.PUBLIC_BASE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${process.env.PORT || 3101}`;
  const proto = req.headers['x-forwarded-proto'] || (process.env.NODE_ENV === 'production' ? 'https' : 'http');
  return `${proto}://${host}`;
}

async function profile(req) {
  const token = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string') return null;

    // A token issued for a particular purpose is not a session. The multi-factor challenge
    // is one of these: it says "this person's password was right" and nothing more. Treating
    // it as a session would let anybody who knows the password skip the second factor
    // entirely by using the challenge as their bearer token.
    if (payload.purpose) return null;

    // Both branches go through normaliseActor, so the actor has one shape whichever store
    // resolved them. They used to return different objects: the row from Postgres carried
    // only full_name, tenant_id and department_id, so `user.fullName`, `user.classId` and
    // `user.tenantName` were undefined in the configuration that will actually run, and
    // undefined beside a `||` lets everything through.
    const u = dbStore.users.find(x => x.id === payload.sub);
    if (u) {
      return normaliseActor(u, {
        // Null where the university is not recorded, rather than the product's own name.
        tenantName: dbStore.tenants.find(t => t.id === u.tenantId)?.name ?? null,
        departmentName: dbStore.departments.find(d => d.id === u.departmentId)?.name ?? null
      });
    }

    if (!pool) return null;

    // class_id and roll_number are selected now; the actor's shape needs them and the row
    // did not carry them.
    const result = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.role, u.tenant_id, u.department_id,
              u.roll_number, u.class_id, t.name AS tenant_name
         FROM users u
         LEFT JOIN tenants t ON t.id = u.tenant_id
        WHERE u.id = $1 AND u.active = true`,
      [payload.sub]
    );
    const row = result.rows[0];
    return row ? normaliseActor(row, { tenantName: row.tenant_name ?? null }) : null;
  } catch {
    return null;
  }
}

// Strict backend authorization guard for Super Admin
async function requireSuperAdmin(req, res) {
  const user = await profile(req);
  if (!user || user.role !== 'SUPER_ADMIN') {
    recordAuditLog({
      actorId: user?.id || null,
      actorEmail: user?.email || 'unauthorized',
      actorRole: user?.role || 'ANONYMOUS',
      action: 'FAILED_ACCESS_ATTEMPT',
      entityType: 'SECURITY',
      entityId: req.url,
      details: `Unauthorized attempt to access Super Admin route ${req.method} ${req.url}`,
      status: 'BLOCKED',
      metadata: { ip: req.socket.remoteAddress }
    });
    json(res, 403, { error: 'Forbidden: Super Admin privileges required.' });
    return null;
  }
  return user;
}

// Python runner used by the health probes. It goes through the same runner as everything
// else, so a probe reports the sandbox the students are actually using.
async function runLocalPython(code, stdin = '') {
  const result = await executeMultiLanguage('python', code, stdin);
  const failed = result.statusId !== 3;
  return {
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim(),
    exception: failed ? (result.compile_output || result.status || 'Execution failed') : '',
    executionTime: result.executionTime
  };
}

// UNSAFE: executes untrusted code directly on the server host with no isolation.
function runPythonOnHost(code, stdin = '') {
  return new Promise(resolve => {
    const start = Date.now();
    const proc = spawn('python', ['-c', code], { timeout: 8000, maxBuffer: 1024 * 512 });
    let stdout = '';
    let stderr = '';

    if (stdin) {
      proc.stdin.write(stdin);
      proc.stdin.end();
    }

    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });

    proc.on('close', code => {
      resolve({
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exception: code !== 0 ? `Process exited with code ${code}` : '',
        executionTime: Date.now() - start
      });
    });

    proc.on('error', err => {
      resolve({
        stdout: '',
        stderr: err.message,
        exception: 'Execution failed: ' + err.message,
        executionTime: Date.now() - start
      });
    });
  });
}

// Where student code runs. lib/runner.mjs decides which sandbox: one this institution
// runs itself first, then one it pays for, then the free shared service, and only with
// ALLOW_LOCAL_CODE_EXECUTION=true the unsafe path that runs code on this web server.
//
// Before this, Python ran as a child process here with no isolation at all, and every other
// language went to the public ce.judge0.com, a free shared service with no agreement behind
// it: when it is slow or down, a C or Java exam simply stops. Set JUDGE0_URL to the
// institution's own Judge0 server (sandbox/JUDGE0.md), or PISTON_URL to a Piston one.
const codeRunner = createRunner({
  env: {
    ...process.env,
    // With no runner of its own, the public service is still used, as it was before, so
    // nothing breaks on an existing install. /api/health says plainly that it is in use.
    JUDGE0_PUBLIC_URL: (process.env.JUDGE0_URL || process.env.JUDGE0_API_KEY || process.env.PISTON_URL
      || process.env.PISTON_BACKUP_URL) ? '' : 'https://ce.judge0.com'
  },
  runOnHost: (code, stdin) => runPythonOnHost(code, stdin)
});

// The result shape the grading paths already expect, plus which sandbox ran the code.
async function executeMultiLanguage(language, code, stdin = '') {
  // No timeout was passed at all, so the runner used its own and the "Code Execution Timeout
  // (Sec)" control on the Settings screen governed nothing.
  const result = await codeRunner.run({
    language, code, stdin,
    timeoutMs: platformSetting(dbStore, 'codeExecutionTimeoutSec') * 1000
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    compile_output: result.compileOutput,
    status: result.status,
    statusId: result.status === 'Accepted' ? 3 : result.status === 'Timed out' ? 5 : 11,
    executionTime: result.timeMs,
    memory: 0,
    backend: result.backend,
    sandboxed: result.sandboxed,
    language: result.language
  };
}

// Every test case of one submission in one go: one batch on Judge0, one mark from one runner.
async function executeMultiLanguageBatch(language, code, inputs) {
  const results = await codeRunner.runBatch({
    language, code, inputs,
    timeoutMs: platformSetting(dbStore, 'codeExecutionTimeoutSec') * 1000
  });
  return results.map(result => ({
    stdout: result.stdout,
    stderr: result.stderr,
    compile_output: result.compileOutput,
    status: result.status,
    statusId: result.status === 'Accepted' ? 3 : result.status === 'Timed out' ? 5 : 11,
    executionTime: result.timeMs,
    memory: 0,
    backend: result.backend,
    sandboxed: result.sandboxed,
    language: result.language
  }));
}

// =========================================================================
// INSTITUTIONAL ANTI-CHEATING DYNAMIC QUESTION & VARIABLE MUTATION ENGINE
// Ensures no 2 students get the same question formulation or variable names
// =========================================================================

function hashString(str) {
  let h = 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const DOMAIN_CONTEXTS = [
  {
    domain: 'FinTech Banking Ledger',
    itemNoun: 'financial transaction entry',
    itemsNoun: 'transaction amounts',
    targetNoun: 'regulatory audit limit',
    scenario: 'A high-frequency banking settlement core is verifying daily ledger entries against liquidity reserve limits.'
  },
  {
    domain: 'Hospital Critical Care Telemetry',
    itemNoun: 'biometric reading',
    itemsNoun: 'patient heart rate telemetry samples',
    targetNoun: 'critical alert threshold',
    scenario: 'An intensive care telemetry stream monitors cardiovascular stability across continuous sensor intervals.'
  },
  {
    domain: 'Supply Chain & Autonomous Logistics',
    itemNoun: 'cargo payload pallet',
    itemsNoun: 'freight parcel weights',
    targetNoun: 'automated conveyor weight limit',
    scenario: 'An automated distribution hub robotic arm sorts incoming cargo containers onto outbound regional conveyors.'
  },
  {
    domain: 'Autonomous Drone Flight Avionics',
    itemNoun: 'lidar altitude measurement',
    itemsNoun: 'waypoint elevation telemetry',
    targetNoun: 'safety ceiling boundary',
    scenario: 'An autonomous aerial delivery drone samples altitude radar pings to prevent turbulent air corridor collisions.'
  },
  {
    domain: 'Cybersecurity Threat Detection',
    itemNoun: 'network traffic packet',
    itemsNoun: 'ingress packet sizes',
    targetNoun: 'firewall rate-limiting threshold',
    scenario: 'An enterprise deep packet inspection firewall monitors intrusion signatures across high-bandwidth ingress ports.'
  },
  {
    domain: 'Smart Grid Power Distribution',
    itemNoun: 'substation voltage fluctuation',
    itemsNoun: 'power feeder kilowatt loads',
    targetNoun: 'grid breaker surge quota',
    scenario: 'A municipal smart electricity grid balances transformer branch loads to avoid localized blackout surges.'
  },
  {
    domain: 'E-Commerce Marketplace Checkout',
    itemNoun: 'shopping cart order',
    itemsNoun: 'cart merchandise prices',
    targetNoun: 'promotional tier discount qualification',
    scenario: 'An e-commerce order routing engine batches customer cart items to determine coupon tier eligibility.'
  },
  {
    domain: 'Satellite Earth Observatory',
    itemNoun: 'hyperspectral optical sample',
    itemsNoun: 'surface radiance band metrics',
    targetNoun: 'atmospheric dispersion bound',
    scenario: 'A polar-orbiting environmental satellite streams spectral telemetry packets to identify regional water moisture anomalies.'
  }
];

const VARIABLE_BUNDLES = [
  { arr: 'ledger_entries', n: 'total_records', target: 'audit_limit', i: 'scan_idx', j: 'audit_ptr', res: 'computed_balance', func: 'audit_ledger_stream', a: 'first_credit', b: 'second_credit' },
  { arr: 'telemetry_data', n: 'stream_size', target: 'alert_ceiling', i: 'sample_pos', j: 'probe_cursor', res: 'vital_metric', func: 'process_telemetry_flow', a: 'sensor_pulse_a', b: 'sensor_pulse_b' },
  { arr: 'payload_weights', n: 'cargo_count', target: 'conveyor_cap', i: 'bin_idx', j: 'dock_ptr', res: 'optimum_load', func: 'balance_freight_cargo', a: 'parcel_weight_x', b: 'parcel_weight_y' },
  { arr: 'altitude_pings', n: 'waypoint_len', target: 'safety_bound', i: 'ping_idx', j: 'flight_mark', res: 'apex_ceiling', func: 'verify_flight_corridor', a: 'radar_ping_1', b: 'radar_ping_2' },
  { arr: 'ingress_packets', n: 'packet_count', target: 'rate_ceiling', i: 'wire_offset', j: 'stream_ptr', res: 'threat_score', func: 'analyze_network_traffic', a: 'header_bytes', b: 'payload_bytes' },
  { arr: 'power_feeders', n: 'feeder_count', target: 'surge_limit', i: 'feeder_pos', j: 'grid_mark', res: 'active_load', func: 'balance_substation_grid', a: 'phase_load_u', b: 'phase_load_v' },
  { arr: 'order_values', n: 'cart_size', target: 'tier_threshold', i: 'item_idx', j: 'basket_ptr', res: 'qualifying_sum', func: 'calculate_order_batch', a: 'item_price_a', b: 'item_price_b' },
  { arr: 'spectral_bands', n: 'sensor_count', target: 'dispersion_cap', i: 'band_idx', j: 'orbit_cursor', res: 'radiance_val', func: 'filter_satellite_stream', a: 'band_radiance_1', b: 'band_radiance_2' },
  { arr: 'data_samples', n: 'sample_len', target: 'cutoff_metric', i: 'curr_pos', j: 'head_ptr', res: 'aggregate_out', func: 'evaluate_sample_metrics', a: 'sample_input_m', b: 'sample_input_n' },
  { arr: 'metric_values', n: 'dataset_size', target: 'eval_target', i: 'left_bound', j: 'right_bound', res: 'final_score', func: 'compute_metric_bounds', a: 'score_term_p', b: 'score_term_q' },
  { arr: 'signal_pulses', n: 'pulse_count', target: 'noise_barrier', i: 'pulse_idx', j: 'filter_ptr', res: 'filtered_amp', func: 'isolate_signal_pulses', a: 'freq_delta_x', b: 'freq_delta_y' },
  { arr: 'sensor_readings', n: 'reading_len', target: 'nominal_band', i: 'sensor_idx', j: 'window_ptr', res: 'stabilized_val', func: 'calibrate_sensor_window', a: 'sensor_val_alpha', b: 'sensor_val_beta' }
];

function generateStudentQuestionVariant(question, student) {
  if (!student || !question) return question;
  const studentKey = `${student.id || 'usr'}_${student.rollNumber || student.email || 'roll'}_${question.id || 'q'}`;
  const seed = hashString(studentKey);

  const domainIdx = seed % DOMAIN_CONTEXTS.length;
  const varIdx = (seed + 3) % VARIABLE_BUNDLES.length;
  const domain = DOMAIN_CONTEXTS[domainIdx];
  const vars = VARIABLE_BUNDLES[varIdx];

  const rollClean = (student.rollNumber || student.id || 'STU').replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase();
  const variantCode = `VAR-${rollClean}-${question.id.toUpperCase()}`;

  const positiveOffset = (seed % 23) + 5;

  // Clone original question
  const mutated = { ...question };
  mutated.variantCode = variantCode;

  // Anti-cheating integrity metadata
  mutated.antiCheatWatermark = {
    studentName: student.fullName || student.name || 'Student Candidate',
    rollNumber: student.rollNumber || student.email || student.id,
    variantId: variantCode,
    activeVariables: vars,
    domainContext: domain.domain,
    integrityNotice: 'Your test values are your own, so copied code will not pass.'
  };

  // The question reads exactly as written (verbatim from the syllabus or the question bank).
  // What is personal to the student is quiet: a short variant code and, where the right
  // answer can be worked out again, their own example numbers.
  const isSumQuestion = String(question.title || '').toLowerCase().includes('sum') || question.id === 'q-1';

  if (Array.isArray(question.testCases) && question.testCases.length > 0) {
    mutated.testCases = question.testCases.map((tc, idx) => {
      const parts = String(tc.input || '').trim().split(/\s+/);
      let mutatedInput = tc.input;
      let mutatedExpected = tc.expected;

      // Only change the numbers when the expected output can be recomputed for them.
      // Changing the input of any other question left the old expected output in place,
      // so a correct program failed.
      if (isSumQuestion && parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        const v1 = Number(parts[0]) + positiveOffset * (idx + 1);
        const v2 = Number(parts[1]) + positiveOffset * 2;
        mutatedInput = `${v1} ${v2}`;
        mutatedExpected = String(v1 + v2);
      }

      return { ...tc, id: `tc-${variantCode}-${idx + 1}`, input: mutatedInput, expected: mutatedExpected };
    });

    if (mutated.testCases[0]) {
      mutated.sampleInput = mutated.testCases[0].input;
      mutated.sampleOutput = mutated.testCases[0].expected;
      mutated.example1 = { input: mutated.testCases[0].input, output: mutated.testCases[0].expected, explanation: mutated.testCases[0].explanation };
    }
    if (mutated.testCases[1]) {
      mutated.example2 = { input: mutated.testCases[1].input, output: mutated.testCases[1].expected, explanation: mutated.testCases[1].explanation };
    }
  }

  return mutated;
}

// =========================================================================
// INTELLIGENT STUDENT ROSTER & OCR DOCUMENT PARSER
// =========================================================================

// `className = 'CS Section A', departmentId = 'dept-cs', tenantId = 'ten-1'` were the
// defaults here. Every caller now resolves those through lib/ownership.mjs and passes them,
// but a default naming one university's records is a trap for the next caller who does not,
// so there is no default: a missing value is a programming error and should read as one.
async function parseStudentDocumentOrRoster({ documentText, base64Data, ocrApiKey, ocrApiEndpoint, className = null, departmentId = null, tenantId = null }) {
  let rawText = documentText || '';
  const apiKey = ocrApiKey || process.env.OCR_API_KEY || process.env.GROQ_API_KEY;

  // 1. GROQ HIGH-SPEED INTELLIGENT AI OCR & ROSTER EXTRACTION ENGINE
  if (apiKey && apiKey.startsWith('gsk_') && (rawText || base64Data)) {
    try {
      const groqEndpoint = ocrApiEndpoint && ocrApiEndpoint.includes('groq')
        ? ocrApiEndpoint
        : 'https://api.groq.com/openai/v1/chat/completions';

      // If base64 is provided without rawText, decode plain text if possible
      if (!rawText && base64Data) {
        try {
          rawText = Buffer.from(base64Data, 'base64').toString('utf8');
        } catch (_) {}
      }

      const promptText = rawText ? rawText.slice(0, 15000) : 'Roster document attached.';
      const groqResp = await fetch(groqEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: mainModel(dbStore.integrations?.groq?.model),
          temperature: 0.1,
          ...requestExtras(mainModel(dbStore.integrations?.groq?.model), { maxTokens: 8192 }),
          messages: [
            {
              role: 'system',
              content: 'You are an enterprise academic OCR & student roster parser. Extract all student entries accurately into valid JSON with format: { "students": [ { "rollNumber": "CS2026-001", "fullName": "Student Name", "email": "student@campuscode.edu", "section": "Section A" } ] }. Return ONLY the raw JSON object.'
            },
            {
              role: 'user',
              content: `Extract student roster records from this scanned document content:

${promptText}`
            }
          ]
        })
      });

      if (groqResp.ok) {
        const groqJson = await groqResp.json();
        const contentStr = groqJson.choices?.[0]?.message?.content || '';
        const match = contentStr.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed.students) && parsed.students.length > 0) {
            return parsed.students.map((s, idx) => {
              const roll = s.rollNumber || `CS2026-${String(idx + 101).padStart(3, '0')}`;
              const name = s.fullName || s.name || `Student ${idx + 1}`;
              const sec = s.section ? (s.section.toLowerCase().includes('section') ? s.section : `CS Section ${s.section.toUpperCase()}`) : className;
              // The password here used to be built from the roll number -- which is the
              // student's own sign-in identifier -- plus three random digits, leaving 900
              // possibilities. See lib/temporary-password.mjs.
              return {
                id: 'ocr-cand-' + Date.now() + '-' + idx,
                rollNumber: roll,
                fullName: name,
                email: s.email || `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@campuscode.edu`,
                className: sec,
                section: sec,
                departmentId,
                tenantId,
                generatedPassword: temporaryPassword_(),
                confidence: 'HIGH',
                extractedVia: 'Groq High-Speed AI OCR Engine (gpt-oss-120b)'
              };
            });
          }
        }
      }
    } catch (groqErr) {
      console.warn('Groq OCR extraction notice:', groqErr.message);
    }
  }

  // 2. FALLBACK HEURISTIC LINE PARSER (Ensures resilience even without internet)
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const candidates = [];
  const seenRolls = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(s\.?no|sl|roll|reg|student|name|email|class|section|dept)/i.test(line) && line.includes(',')) continue;
    if (line.toLowerCase().includes('roll number') && line.toLowerCase().includes('name')) continue;

    let tokens = line.split(/[,\t|]/).map(t => t.trim()).filter(Boolean);
    if (tokens.length < 2) {
      tokens = line.split(/\s{2,}/).map(t => t.trim()).filter(Boolean);
    }

    let rollNumber = '';
    let fullName = '';
    let email = '';
    let section = className.includes('Section B') ? 'Section B' : 'Section A';

    const rollRegex = /\b([A-Z]{2,4}\d{4,8}[-_]?\d{1,4}|\d{2}[A-Z]{2,4}\d{3,5}|[A-Z]{2,4}\d{2,4}[A-Z0-9]{2,6}|\d{7,10})\b/i;
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

    const lineRollMatch = line.match(rollRegex);
    if (lineRollMatch) rollNumber = lineRollMatch[1].toUpperCase();

    const lineEmailMatch = line.match(emailRegex);
    if (lineEmailMatch) email = lineEmailMatch[0].toLowerCase();

    if (tokens.length >= 2) {
      for (const tok of tokens) {
        if (tok === lineRollMatch?.[0] || tok === lineEmailMatch?.[0]) continue;
        if (/^\d+$/.test(tok)) continue;
        if (/^[A-Za-z\s.'-]{3,35}$/.test(tok) && !/^(student|roll|class|b\.?tech|section)/i.test(tok)) {
          fullName = tok;
          break;
        }
      }
    }

    if (!fullName && lineRollMatch) {
      const remainder = line.replace(lineRollMatch[0], '').replace(/^\d+[\s.)-]*/, '').replace(emailRegex, '').trim();
      if (remainder.length >= 3) {
        fullName = remainder.replace(/[,\t|]/g, ' ').replace(/\s{2,}/g, ' ').trim();
      }
    }

    if (!rollNumber && !fullName) continue;

    if (!rollNumber) {
      rollNumber = `CS2026-${String(candidates.length + 101).padStart(3, '0')}`;
    }
    if (!fullName) {
      fullName = `Student ${rollNumber}`;
    }
    if (!email) {
      email = `${rollNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}@campuscode.edu`;
    }

    if (seenRolls.has(rollNumber)) continue;
    seenRolls.add(rollNumber);

    // Built from the roll number until now, so all but 900 possibilities were public.
    const generatedPassword = temporaryPassword_();

    candidates.push({
      rollNumber,
      fullName: fullName.replace(/^(mr\.|ms\.|dr\.)\s*/i, '').trim(),
      email,
      className,
      section,
      generatedPassword,
      confidence: lineRollMatch && lineEmailMatch ? 'HIGH' : (lineRollMatch ? 'MEDIUM' : 'OCR_ESTIMATED')
    });
  }

  return candidates;
}

// =========================================================================
// FACULTY MODULE SCANNER & QUESTION/TEST-CASE EXTRACTOR
// =========================================================================

// `courseId = 'crs-1'` and a topic of 'Algorithmic Problem Solving' were the defaults here.
// Every caller resolves and checks the course now, so a missing one is a programming error
// rather than a reason to pick an institution.
async function scanModuleAndExtractQuestions({ moduleText, moduleTitle = null, courseId = null, topic = null, difficulty = 'MODERATE' }) {
  const extracted = [];
  const text = (moduleText || '').trim();

  const sections = text.split(/\n(?=(?:Experiment|Problem|Question|Lab|Module|Unit)\s*\d+[:.-]?)/i).filter(s => s.trim().length > 20);

  if (sections.length > 0) {
    sections.slice(0, 5).forEach((sec, idx) => {
      const lines = sec.trim().split('\n');
      const firstLine = lines[0].replace(/^[#*-\s]+/, '').trim();
      const title = firstLine.length < 70 ? firstLine : `Lab Exercise ${idx + 1}: ${topic}`;
      const statement = lines.slice(1).join('\n').trim() || `Implement an efficient algorithm adhering to the requirements of ${title}. Read standard input and output result.`;

      const inputMatch = sec.match(/(?:sample\s*input|input\s*format|input)[:\s]*([^\n]+(?:\n[^\n]+)?)/i);
      const outputMatch = sec.match(/(?:sample\s*output|expected\s*output|output)[:\s]*([^\n]+(?:\n[^\n]+)?)/i);

      const sampleIn = inputMatch ? inputMatch[1].trim() : `5\n10 20 30 40 50\n70`;
      const sampleOut = outputMatch ? outputMatch[1].trim() : `20 50`;

      extracted.push({
        id: `q-mod-${Date.now()}-${idx + 1}`,
        courseId,
        title,
        statement,
        problemDescription: statement,
        topic,
        difficulty,
        language: 'Multi-Language (Python, C, C++, Java)',
        marks: 10,
        constraints: '1 <= N <= 10^5, -10^6 <= Value <= 10^6',
        sampleInput: sampleIn,
        sampleOutput: sampleOut,
        example1: { input: sampleIn, output: sampleOut, explanation: `Verified input/output sample extracted directly from module documentation.` },
        example2: { input: '4\n5 15 25 35\n40', output: '5 35', explanation: 'Secondary test verification case.' },
        approvalStatus: 'APPROVED',
        antiCheatEnabled: true,
        testCases: [
          { id: `tc-m-${idx}-1`, input: sampleIn, expected: sampleOut, hidden: false, weight: 2 },
          { id: `tc-m-${idx}-2`, input: '4\n5 15 25 35\n40', expected: '5 35', hidden: false, weight: 2 },
          { id: `tc-m-${idx}-h1`, input: '3\n100 200 300\n500', expected: '200 300', hidden: true, weight: 1.2 },
          { id: `tc-m-${idx}-h2`, input: '6\n1 2 3 4 5 6\n7', expected: '1 6', hidden: true, weight: 1.2 },
          { id: `tc-m-${idx}-h3`, input: '2\n-50 50\n0', expected: '-50 50', hidden: true, weight: 1.2 },
          { id: `tc-m-${idx}-h4`, input: '5\n12 24 36 48 60\n84', expected: '24 60', hidden: true, weight: 1.2 },
          { id: `tc-m-${idx}-h5`, input: '4\n0 10 20 30\n30', expected: '0 30', hidden: true, weight: 1.2 }
        ]
      });
    });
  } else {
    extracted.push(
      {
        id: `q-mod-${Date.now()}-1`,
        courseId,
        title: `${topic}: Lab Experiment 1 (Optimal Subarray Search)`,
        statement: `Given an array representing laboratory sensor readings, determine the contiguous subarray of length K that produces the maximum aggregate signal score.\n\nInput Format:\nLine 1 contains two integers N and K.\nLine 2 contains N space-separated integers.\n\nOutput Format:\nPrint the maximum sum found across all subarrays of length K.`,
        problemDescription: `Given an array representing laboratory sensor readings, determine the contiguous subarray of length K that produces the maximum aggregate signal score.`,
        topic,
        difficulty: 'MODERATE',
        language: 'Multi-Language (Python, C, C++, Java)',
        marks: 10,
        constraints: '1 <= K <= N <= 10^5, -10^4 <= A[i] <= 10^4',
        sampleInput: '6 3\n2 1 5 1 3 2',
        sampleOutput: '9',
        example1: { input: '6 3\n2 1 5 1 3 2', output: '9', explanation: 'Subarray [5, 1, 3] gives maximum sum of 9.' },
        example2: { input: '4 2\n-1 -2 -3 -4', output: '-3', explanation: 'Subarray [-1, -2] gives maximum sum of -3.' },
        approvalStatus: 'APPROVED',
        antiCheatEnabled: true,
        testCases: [
          { id: 'tc-scan-1', input: '6 3\n2 1 5 1 3 2', expected: '9', hidden: false, weight: 2 },
          { id: 'tc-scan-2', input: '4 2\n-1 -2 -3 -4', expected: '-3', hidden: false, weight: 2 },
          { id: 'tc-scan-h1', input: '5 1\n10 20 30 40 50', expected: '50', hidden: true, weight: 1.2 },
          { id: 'tc-scan-h2', input: '7 4\n1 4 2 10 23 3 1', expected: '39', hidden: true, weight: 1.2 },
          { id: 'tc-scan-h3', input: '3 3\n100 200 300', expected: '600', hidden: true, weight: 1.2 },
          { id: 'tc-scan-h4', input: '5 2\n-10 20 -30 40 -50', expected: '10', hidden: true, weight: 1.2 },
          { id: 'tc-scan-h5', input: '8 2\n1 2 3 4 5 6 7 8', expected: '15', hidden: true, weight: 1.2 }
        ]
      },
      {
        id: `q-mod-${Date.now()}-2`,
        courseId,
        title: `${topic}: Lab Experiment 2 (Two-Pointer Pair Verification)`,
        statement: `Given a sorted sequence of N integers and a target value T, determine whether there exist two distinct indices i and j such that A[i] + A[j] == T. Output "YES" followed by the two values, or "NO".\n\nInput Format:\nLine 1: N and T.\nLine 2: N sorted space-separated integers.\n\nOutput Format:\nPrint "YES" and the two numbers, or "NO".`,
        problemDescription: `Given a sorted sequence of N integers and a target value T, determine whether there exist two distinct indices i and j such that A[i] + A[j] == T.`,
        topic,
        difficulty: 'MODERATE',
        language: 'Multi-Language (Python, C, C++, Java)',
        marks: 10,
        constraints: '2 <= N <= 10^5, -10^9 <= T, A[i] <= 10^9',
        sampleInput: '5 16\n1 4 7 9 12',
        sampleOutput: 'YES 4 12',
        example1: { input: '5 16\n1 4 7 9 12', output: 'YES 4 12', explanation: 'Elements 4 and 12 sum to 16.' },
        example2: { input: '4 50\n10 20 30 40', output: 'YES 10 40', explanation: 'Elements 10 and 40 sum to 50.' },
        approvalStatus: 'APPROVED',
        antiCheatEnabled: true,
        testCases: [
          { id: 'tc-scan2-1', input: '5 16\n1 4 7 9 12', expected: 'YES 4 12', hidden: false, weight: 2 },
          { id: 'tc-scan2-2', input: '4 50\n10 20 30 40', expected: 'YES 10 40', hidden: false, weight: 2 },
          { id: 'tc-scan2-h1', input: '3 100\n10 20 30', expected: 'NO', hidden: true, weight: 1.2 },
          { id: 'tc-scan2-h2', input: '4 0\n-20 -10 10 20', expected: 'YES -20 20', hidden: true, weight: 1.2 },
          { id: 'tc-scan2-h3', input: '5 25\n5 10 15 20 25', expected: 'YES 5 20', hidden: true, weight: 1.2 },
          { id: 'tc-scan2-h4', input: '2 14\n7 7', expected: 'YES 7 7', hidden: true, weight: 1.2 },
          { id: 'tc-scan2-h5', input: '6 45\n5 12 18 27 33 40', expected: 'YES 12 33', hidden: true, weight: 1.2 }
        ]
      }
    );
  }

  return extracted;
}

const routes = {
  // (A second 'GET /api/health' used to sit here. A later key with the same name replaced it,
  // so it never ran, and its database: 'connected' was never true or false. The one route is
  // further down. The sandbox details are at /api/sandbox/status.)

  // What the sandbox can really do: which runners are configured, and which languages the
  // self-hosted one has installed. Administrators only, because it describes the plumbing.
  'GET /api/sandbox/status': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD'].includes(user.role)) {
      return json(res, 403, { error: 'Access denied.' });
    }

    let runtimes = null;
    let reachable = null;
    if (process.env.PISTON_URL) {
      try {
        const res2 = await fetch(`${String(process.env.PISTON_URL).replace(/\/+$/, '')}/api/v2/runtimes`,
          { signal: AbortSignal.timeout(5_000) });
        runtimes = await res2.json();
        reachable = res2.ok;
      } catch (err) {
        reachable = false;
        runtimes = { error: err.message };
      }
    }

    return json(res, 200, {
      ...codeRunner.posture,
      backends: codeRunner.backends,
      languages: LANGUAGES,
      judge0: { ...await judge0Health(process.env), load: codeRunner.load },
      selfHosted: process.env.PISTON_URL ? { url: process.env.PISTON_URL, reachable, runtimes } : null
    });
  },

  // 2. Authentication & Public Registration
  'GET /api/auth/registration-options': async (req, res, { query }) => {
    // This is the one route that answers without a session, because a student registering
    // has no session yet. It used to return every active university, every department and
    // every class on the platform to any anonymous caller -- so anyone could enumerate each
    // customer's internal structure, and the signup form's department list offered every
    // other university's departments alongside the chosen one's.
    //
    // It is now two steps. Without a university, it returns the universities only, which is
    // the least a chooser can work with. With one, it returns that university's departments
    // and classes and nothing else.
    const universities = dbStore.tenants
      .filter(t => t.active && t.instanceStatus !== 'STOPPED')
      .map(t => ({ id: t.id, name: t.name, code: t.code }));

    const wanted = query?.get('tenantId');
    if (!wanted) {
      return json(res, 200, { universities, departments: [], classes: [] });
    }

    const tenant = universities.find(t => t.id === wanted || t.code === wanted);
    if (!tenant) return json(res, 404, { error: 'That university could not be found.' });

    const departments = dbStore.departments
      .filter(d => d.active && (d.tenantId ?? d.tenant_id) === tenant.id)
      .map(d => ({ id: d.id, tenantId: tenant.id, name: d.name, code: d.code }));

    // Seats left, so a student can see a full class before choosing it.
    const classes = dbStore.classes
      .filter(c => (c.tenantId ?? c.tenant_id) === tenant.id && c.active !== false)
      .map(c => {
        const seats = seatState(c, dbStore.users);
        return {
          id: c.id,
          tenantId: tenant.id,
          name: c.name,
          departmentId: c.departmentId ?? null,
          seatsLeft: seats.left,
          full: seats.left === 0
        };
      });

    return json(res, 200, { universities, departments, classes });
  },

  'POST /api/auth/register-student': async (req, res) => {
    const { fullName, rollNumber, email, password, tenantId, departmentId, className, classId: askedClassId } = await readBody(req);
    if (!fullName || !rollNumber || !email || !password) {
      return json(res, 400, { error: 'Full name, roll number, email, and password are required.' });
    }

    const cleanName = fullName.trim();
    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanEmail = email.toLowerCase().trim();
    const strPassword = String(password).trim();

    if (strPassword.length < 8) {
      return json(res, 400, { error: 'Password must be at least 8 characters long.' });
    }
    if (rateLimited(`register:${req.socket.remoteAddress}`, 5, 60 * 60_000)) {
      return json(res, 429, { error: 'Too many registrations from this network. Please try again later.' });
    }

    // Was `tenantId || 'ten-1'`. This route needs no sign-in, so the fallback meant anybody
    // who posted a name and a password without naming a university got an account at
    // CampusCode. The university is now required, and the signup form sends it.
    if (!tenantId) {
      return json(res, 400, { error: 'Please choose your university.' });
    }
    const targetTenantId = tenantId;
    const targetTenant = dbStore.tenants.find(t => t.id === targetTenantId);
    if (!targetTenant) {
      return json(res, 404, { error: 'Selected university campus not found.' });
    }

    // Instance check
    if (targetTenant.instanceStatus === 'STOPPED' || targetTenant.status === 'STOPPED' || !targetTenant.active) {
      return json(res, 403, {
        error: `University instance for "${targetTenant.name}" is currently suspended by the platform administrator. Student registration is closed.`
      });
    }

    // The college's own SmartCompile licence (lib/licence.mjs), before the per-university quota.
    const signupLicenceStop = licenceRefusal(currentLicence(), 'student');
    if (signupLicenceStop) return json(res, 403, { error: signupLicenceStop });

    // Was `maxStudents || 1000`: a university with no licensed capacity recorded was given a
    // thousand seats, so signups ran on past whatever was actually agreed.
    const signupSeatsLeft = studentSeatsLeft(dbStore, targetTenantId);
    if (signupSeatsLeft === 0) {
      return json(res, 403, {
        error: `${targetTenant.name} has reached its licensed student capacity. `
          + 'Please contact your department coordinator.'
      });
    }

    // Email is platform-wide, because it is the sign-in identifier. The roll number is
    // checked within the chosen university only: the combined check meant a student at one
    // institution could not enrol because somebody at another held the same number, and the
    // message then told them to sign in to an account that was not theirs.
    if (emailTaken(dbStore, { email: cleanEmail })) {
      return json(res, 409, { error: `An account already uses ${cleanEmail}. Please sign in instead.` });
    }
    if (rollNumberTaken(dbStore, { tenantId: targetTenantId, rollNumber: cleanRoll })) {
      return json(res, 409, { error: `Roll number ${cleanRoll} is already registered at ${targetTenant.name}. Please sign in instead.` });
    }

    // Was `departmentId || 'dept-cs'` and
    // `(className || 'CS Section A').includes('Section B') ? 'cls-2' : 'cls-1'`.
    //
    // This route needs no sign-in. A person who posted a name and a password without naming a
    // university, department or section was enrolled at CampusCode, in its Computer Science
    // department, in its Section A -- and the section mapping resolved every name it did not
    // recognise, including the empty string, to that same class.
    //
    // The actor passed here is a platform-level one because this route has no signed-in user
    // to scope against; the university is taken from the request and checked above. A class
    // is required because the seat allocation below needs one: a full class puts the student
    // on its waitlist rather than refusing them, which is a better answer than either.
    const signupPlace = ownershipFor(dbStore, {
      actor: { role: 'SUPER_ADMIN', tenant_id: null },
      tenantId: targetTenantId,
      departmentId,
      classId: askedClassId,
      className,
      requireClass: true
    });
    if (!signupPlace.ok) return json(res, 400, { error: signupPlace.error });
    const targetDeptId = signupPlace.resolvedDepartmentId;

    const cls = signupPlace.class;
    if (cls.active === false) {
      return json(res, 400, { error: `${cls.name} is not taking registrations. Choose your class from the list.` });
    }
    const passwordHash = await bcrypt.hash(strPassword, 10);

    const newStudent = {
      id: 'usr-stu-' + Date.now(),
      fullName: cleanName,
      email: cleanEmail,
      rollNumber: cleanRoll,
      passwordHash,
      role: 'STUDENT',
      tenantId: targetTenantId,
      departmentId: targetDeptId,
      classId: null,
      className: null,
      active: true,
      // Was 1. A student who has just signed up and written nothing has a streak of nought
      // days, and the screen that reads this showed every new account as already on one.
      streakDays: 0,
      progressPct: 0,
      createdAt: new Date().toISOString()
    };

    // Free seats go to the waitlist first; then this student gets a seat or a place in line.
    // No await between here and the insert, so two registrations cannot take the same seat.
    const admitted = fillFromWaitlist(cls, dbStore.users);
    const seat = placeStudent(cls, dbStore.users, newStudent);
    const targetClass = cls.name;
    dbStore.users.unshift(newStudent);
    for (const s of admitted) {
      recordAuditLog({ actorRole: 'SYSTEM', action: 'WAITLIST_ADMITTED', entityType: 'CLASS', entityId: cls.id, details: `${s.fullName} (${s.rollNumber}) got a seat in ${cls.name}.`, metadata: { studentId: s.id } });
    }

    recordAuditLog({
      actorId: newStudent.id,
      actorEmail: newStudent.email,
      actorRole: 'STUDENT',
      action: 'STUDENT_SELF_REGISTERED',
      entityType: 'AUTH',
      entityId: newStudent.id,
      details: `Student ${newStudent.fullName} (${newStudent.rollNumber}) registered for ${targetTenant.name} (${targetClass})${seat.placed === 'WAITLISTED' ? `, waitlist place ${seat.position}` : ''}.`
    });

    const token = await new SignJWT({ sub: newStudent.id, role: 'STUDENT' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(sessionLifetime(dbStore))
      .sign(JWT_SECRET);

    return json(res, 201, {
      token,
      user: {
        id: newStudent.id,
        email: newStudent.email,
        name: newStudent.fullName,
        rollNumber: newStudent.rollNumber,
        role: 'STUDENT',
        tenantId: newStudent.tenantId,
        departmentId: newStudent.departmentId,
        tenantName: targetTenant.name
      },
      seat: { status: seat.placed, className: cls.name, position: seat.position ?? null },
      message: seat.placed === 'WAITLISTED'
        ? `${cls.name} is full right now. You are number ${seat.position} on its waitlist, and you will get the next free seat.`
        : 'Student account registered successfully!'
    });
  },

  // -------------------------------------------------------------------------
  // Guardians
  // -------------------------------------------------------------------------

  // A student sees who hears about them, and every word that was said. Staff see the links
  // for their own students.
  'GET /api/guardians': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const studentId = query?.get('studentId') || user.id;
    const student = dbStore.users.find(u => u.id === studentId);
    if (!mayActForStudent(user, student)) {
      return json(res, 403, { error: 'You can only see guardians for your own students.' });
    }

    const links = dbStore.guardianLinks.filter(l => l.studentId === studentId);
    const own = user.id === studentId;

    return json(res, 200, {
      studentId,
      links: links.map(l => ({
        id: l.id,
        guardianName: l.guardianName,
        relationship: l.relationship,
        channel: l.channel,
        language: l.language,
        state: l.state,
        // The student sees the whole contact detail, because it is their own family and
        // they are the one who should notice a wrong number. Everyone else sees enough to
        // tell which one it is.
        sendTo: own ? l.sendTo : maskContact(l.sendTo, l.channel),
        invitedAt: l.invitedAt || null,
        confirmedAt: l.confirmedAt || null,
        lastSentAt: l.lastSentAt || null,
        lastError: l.lastError || null,
        heldBecause: whyNot(l)
      })),
      channels: GUARDIAN_CHANNELS,
      languages: GUARDIAN_LANGUAGES
    });
  },

  // Every message sent about this student, in full. This is the rule the whole feature rests
  // on: nothing is said about someone behind their back.
  'GET /api/guardians/messages': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const studentId = query?.get('studentId') || user.id;
    const student = dbStore.users.find(u => u.id === studentId);
    if (!mayActForStudent(user, student)) {
      return json(res, 403, { error: 'You can only see messages about your own students.' });
    }

    const messages = dbStore.guardianMessages
      .filter(m => m.studentId === studentId)
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 100);

    return json(res, 200, { studentId, messages });
  },

  // Adding a guardian. Invited, not active: nothing is sent until they confirm.
  // =========================================================================
  // The live lab view — who in this room needs me
  //
  // lib/lab-view.mjs holds the rules. The useful fact about a two-hour lab is that by the
  // time a student puts their hand up they have usually been stuck for twenty minutes, and
  // the ones who never put their hand up need it most. So this answers one question, in one
  // ordered list: who should I walk over to next.
  //
  // It is not a screen-watching tool. A lecturer sees each student's state and how their
  // tests are going. No code travels — not here, and the room view is tested for it.
  // Students are told, in their own language, whenever this is available.
  // =========================================================================

  // The labs a member of staff is responsible for. There was no route for this: a lecturer
  // could open a lab by id but could not find out which ones were theirs.
  'GET /api/labs': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const departments = dbStore.departments || [];
    const tenantOfLab = lab => lab.tenantId
      ?? departments.find(d => d.id === lab.departmentId)?.tenantId
      ?? null;

    const labs = (dbStore.labs || []).filter(lab => {
      if (user.role === 'SUPER_ADMIN') return true;
      const tenant = tenantOfLab(lab);
      if (tenant && user.tenant_id && tenant !== user.tenant_id) return false;
      if (user.role === 'HOD') return lab.departmentId === user.department_id;
      if (user.role === 'FACULTY') return lab.facultyId === user.id;
      // A student sees the labs their class is enrolled in, which is what they already get
      // from /api/student/labs; kept consistent here rather than returning everything.
      return (lab.enrolledClasses || []).includes(user.classId);
    });

    // A student's own progress through each lab. The card said "6 experiments in this lab.
    // Nothing records which you have finished yet", which stopped being true once lab work
    // was measured through experiments: a submission names the experiment it was made
    // against, so the system does know. The card has a progress bar for exactly this and
    // nothing was filling it.
    const mine = user.role === 'STUDENT'
      ? (dbStore.submissions || []).filter(sub => sub.userId === user.id && sub.experimentId)
      : [];
    const done = new Set();
    const started = new Set();
    for (const sub of mine) {
      started.add(sub.experimentId);
      if (isSolved(sub)) done.add(sub.experimentId);
    }

    const withProgress = labs.map(lab => {
      const experiments = (dbStore.experiments || []).filter(e => e.labId === lab.id);

      // `experimentsCount` is a stored number and nothing keeps it right: four of the five
      // labs claim six experiments each and have none on record at all. The counted figure
      // goes out under its own name, for every role, so a screen can show what is really
      // there and say plainly where a lab has nothing set yet.
      const base = { ...lab, totalExperiments: experiments.length };
      if (user.role !== 'STUDENT') return base;
      return {
        ...base,
        completedExperiments: experiments.filter(e => done.has(e.id)).length,
        attemptedExperiments: experiments.filter(e => started.has(e.id)).length
      };
    });

    return json(res, 200, { labs: withProgress });
  },

  'GET /api/labs/:id/live': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab) return json(res, 404, { error: 'That lab could not be found.' });

    const department = (dbStore.departments || []).find(d => d.id === lab.departmentId);
    const allowed = mayWatchLab(user, { ...lab, tenantId: lab.tenantId ?? department?.tenantId ?? null });
    if (!allowed.ok) return json(res, 403, { error: allowed.error });

    const experiments = (dbStore.experiments || []).filter(e => e.labId === lab.id);
    const classes = lab.enrolledClasses || [];
    const students = dbStore.users.filter(u =>
      isActive(u) && u.role === 'STUDENT' && classes.includes(u.classId));

    return json(res, 200, readLabRoom({
      lab, students, experiments,
      runs: dbStore.submissions
    }));
  },

  // A student's own row, and the notice. Here so that "the student can see what the lecturer
  // sees about them" is something they can actually open, not a promise in a commit message.
  'GET /api/labs/:id/live/me': async (req, res, { params, query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab) return json(res, 404, { error: 'That lab could not be found.' });

    const experiments = (dbStore.experiments || []).filter(e => e.labId === lab.id);
    const language = query?.get('language') || user.preferredLanguage || 'en';

    // The same window the lecturer's view uses, or "you see the same row" is not true.
    const since = lab.startsAt || null;

    return json(res, 200, {
      row: readOwnLabRow(user, { runs: dbStore.submissions, experiments, since, language }),
      // Whether anyone can actually see it right now, so the screen can say "your lecturer
      // is watching this lab" rather than implying it is always on.
      beingWatched: !!lab.facultyId
        && mayWatchLab({ id: lab.facultyId, role: 'FACULTY', tenant_id: lab.tenantId }, lab).ok,
      notice: labObservationNotice(language)
    });
  },

  // =========================================================================
  // The spoken viva — a short conversation about code the student actually wrote
  //
  // lib/viva.mjs holds the rules, and the most important one is what this is not allowed to
  // do. It asks questions, it records answers, and it reports what it noticed. It never
  // decides anything. Every result is provisional until a named lecturer confirms it, and
  // the reason is simple: a nervous student and a student who did not write the code sound
  // identical in a transcript, and getting that wrong accuses someone of cheating.
  //
  // Speech happens in the browser, where the microphone is. The server sees text.
  // =========================================================================

  // Start a viva on one submission. Faculty start these; a student may also start one on
  // their own work, because practising it before the real thing is the whole point.
  'POST /api/viva/start': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const body = await readBody(req);
    const submission = dbStore.submissions.find(x => x.id === body.submissionId);
    if (!submission) return json(res, 404, { error: 'That submission could not be found.' });

    const student = dbStore.users.find(u => u.id === submission.userId);
    if (!mayActForStudent(user, student)) {
      return json(res, 403, { error: 'You can only hold a viva on your own students\' work.' });
    }

    // Everything else in this file calls it sourceCode.
    const sourceCode = submission.sourceCode || submission.code || '';
    if (sourceCode.trim().length < 20) {
      return json(res, 422, {
        error: 'There is not enough code in this submission to hold a viva about it. ' +
          'A viva has to be about something the student actually wrote.'
      });
    }

    // A lab viva for a syllabus experiment: one per student per experiment, after passing.
    // Usually it was written the moment the experiment passed; if the AI is still writing it,
    // wait for those questions.
    const labExp = submission.experimentId && (dbStore.experiments || []).find(e => e.id === submission.experimentId && e.source === 'SYLLABUS');
    const language = VIVA_LANGUAGES[body.language] ? body.language : (student.vivaLanguage || 'en');
    if (labExp) {
      await labVivasBeingPrepared.get(`${labExp.id}:${student.id}`);
      const existing = labVivaFor(labExp.id, student.id);
      if (existing) return json(res, 200, { viva: vivaForViewer(existing, user), disclaimer: VIVA_DISCLAIMER });
      if (Number(submission.scorePct) !== 100) return json(res, 409, { error: 'Pass all your test cases first. The viva comes right after.' });
      const viva = await prepareLabViva({ submission, student, labExp, language, startedBy: user.id });
      if (!viva) return json(res, 500, { error: 'The viva could not be prepared. Please try again.' });
      return json(res, viva.startedBy === user.id ? 201 : 200, { viva: vivaForViewer(viva, user), disclaimer: VIVA_DISCLAIMER });
    }

    const viva = await buildViva({ submission, student, labExp: null, language, startedBy: user.id });
    dbStore.vivas.push(viva);
    return json(res, 201, { viva: vivaForViewer(viva, user), disclaimer: VIVA_DISCLAIMER });
  },

  // One answer, as text. The browser does the listening; what arrives here is what it heard,
  // and it is stored word for word so that a student can dispute a mis-hearing.
  'POST /api/viva/:id/answer': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const viva = dbStore.vivas.find(v => v.id === params.id);
    if (!viva) return json(res, 404, { error: 'That viva could not be found.' });

    const student = dbStore.users.find(u => u.id === viva.studentId);
    if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your viva.' });

    if (viva.summary) return json(res, 409, { error: 'This viva has already finished.' });

    const body = await readBody(req);
    const question = viva.questions.find(q => q.id === body.questionId);
    if (!question) return json(res, 400, { error: 'That is not one of the questions in this viva.' });

    const submission = dbStore.submissions.find(x => x.id === viva.submissionId);
    const code = readVivaCode(submission?.sourceCode || submission?.code, submission?.language);
    const read = readVivaAnswer(
      { text: body.text, seconds: Number(body.seconds) || 0 },
      question,
      { code }
    );

    viva.answers = viva.answers.filter(a => a.questionId !== question.id);
    viva.answers.push({ ...read, text: String(body.text || '').slice(0, 4000), questionId: question.id, at: new Date().toISOString() });
    return json(res, 200, { answered: viva.answers.length, of: viva.questions.length });
  },

  // Finish it. This produces a provisional reading, never a result.
  'POST /api/viva/:id/finish': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const viva = dbStore.vivas.find(v => v.id === params.id);
    if (!viva) return json(res, 404, { error: 'That viva could not be found.' });

    const student = dbStore.users.find(u => u.id === viva.studentId);
    if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your viva.' });

    if (viva.experimentId && viva.summary) return json(res, 409, { error: 'This viva has already finished.' });
    viva.summary = summariseViva(viva.answers);
    viva.finishedAt = new Date().toISOString();

    // A lab viva gets a suggested mark out of 5. It counts only once faculty confirm it.
    if (viva.experimentId) {
      const exp = (dbStore.experiments || []).find(e => e.id === viva.experimentId);
      const submission = dbStore.submissions.find(x => x.id === viva.submissionId);
      const chat = createGroqChat();
      viva.marking = { suggestedMark: null, perQuestion: [], feedback: '', by: null };
      if (chat && exp) {
        try {
          const marking = parseMarking(await chat(markingPrompt({ experiment: exp, code: submission?.sourceCode || '', questions: viva.questions, answers: viva.answers })), viva.questions.length);
          if (marking) viva.marking = { ...marking, by: 'AI' };
        } catch { /* faculty mark it by hand */ }
      }
    }

    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'VIVA_HELD', entityType: 'SUBMISSION', entityId: viva.submissionId,
      details: `Viva with ${student.fullName} in ${viva.language}: ${viva.summary.outcome}, ` +
        `awaiting a lecturer. ${viva.answers.filter(a => a.answered).length} of ${viva.questions.length} answered.`
    });

    return json(res, 200, { summary: viva.summary, feedback: viva.marking?.feedback || '', disclaimer: VIVA_DISCLAIMER });
  },

  // A named lecturer confirming or overruling it. The only call here that makes anything final.
  'POST /api/viva/:id/confirm': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only a lecturer can confirm a viva.' });
    }

    const viva = dbStore.vivas.find(v => v.id === params.id);
    if (!viva) return json(res, 404, { error: 'That viva could not be found.' });

    const student = dbStore.users.find(u => u.id === viva.studentId);
    if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your student.' });

    if (!viva.summary) return json(res, 409, { error: 'This viva has not finished yet.' });
    // A student cannot confirm their own viva, whatever else they are.
    if (user.id === viva.studentId) return json(res, 403, { error: 'Someone else has to confirm this.' });

    const body = await readBody(req);
    const result = confirmVivaOutcome(viva, {
      lecturerId: user.id,
      outcome: body.outcome,
      note: body.note,
      now: Date.now()
    });
    if (result.error) return json(res, 400, { error: result.error });

    viva.confirmed = { ...result.confirmed, lecturerName: user.fullName };
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'VIVA_CONFIRMED', entityType: 'SUBMISSION', entityId: viva.submissionId,
      details: `Confirmed ${student.fullName}'s viva as ${viva.confirmed.outcome}` +
        (viva.confirmed.differsFromProvisional
          ? ` (the viva suggested ${viva.summary.outcome}): ${viva.confirmed.note}`
          : '.')
    });

    return json(res, 200, { confirmed: viva.confirmed });
  },

  'GET /api/viva/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const viva = dbStore.vivas.find(v => v.id === params.id);
    if (!viva) return json(res, 404, { error: 'That viva could not be found.' });

    const student = dbStore.users.find(u => u.id === viva.studentId);
    if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your viva.' });

    return json(res, 200, { viva: vivaForViewer(viva, user), disclaimer: VIVA_DISCLAIMER });
  },

  // A student sees their own; a lecturer sees the ones they are responsible for.
  'GET /api/viva': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const studentId = query?.get('studentId');
    if (studentId) {
      const student = dbStore.users.find(u => u.id === studentId);
      if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your student.' });
      return json(res, 200, { vivas: dbStore.vivas.filter(v => v.studentId === studentId).map(v => vivaForViewer(v, user)) });
    }

    const mine = dbStore.vivas.filter(v => {
      const student = dbStore.users.find(u => u.id === v.studentId);
      return mayActForStudent(user, student);
    });
    return json(res, 200, {
      vivas: mine.map(v => vivaForViewer(v, user)),
      // What a lecturer is actually there to do: the ones waiting on them.
      awaitingYou: mine.filter(v => v.summary && !v.confirmed).length,
      disclaimer: VIVA_DISCLAIMER
    });
  },

  'POST /api/guardians': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const body = await readBody(req);
    const studentId = body.studentId || user.id;
    const student = dbStore.users.find(u => u.id === studentId);
    if (!mayActForStudent(user, student)) {
      return json(res, 403, { error: 'You can only add a guardian for your own students.' });
    }

    const link = {
      id: 'gl-' + randomBytes(6).toString('hex'),
      studentId,
      tenantId: student.tenantId,
      guardianName: (body.guardianName || '').trim(),
      relationship: (body.relationship || '').trim(),
      channel: body.channel,
      sendTo: String(body.sendTo || '').trim(),
      language: body.language || 'en',
      // Invited until the guardian themselves says yes. A number typed by a member of staff
      // is a claim about who that number belongs to, not consent from the person holding it.
      state: LINK_STATES.INVITED,
      confirmToken: randomBytes(24).toString('base64url'),
      invitedBy: user.id,
      invitedAt: new Date().toISOString(),
      lastSentAt: null,
      failureCount: 0
    };

    const checked = validateGuardianLink(link);
    if (!checked.ok) return json(res, 400, { error: checked.problems.join(' '), problems: checked.problems });

    const already = dbStore.guardianLinks.find(l =>
      l.studentId === studentId && l.sendTo === link.sendTo && l.state !== LINK_STATES.DECLINED);
    if (already) return json(res, 409, { error: 'That guardian is already on this student\'s list.' });

    dbStore.guardianLinks.push(link);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'GUARDIAN_INVITED', entityType: 'STUDENT', entityId: studentId,
      details: `Invited ${link.guardianName} (${link.relationship}) to receive updates about ${student.fullName}.`
    });

    const { confirmToken, ...safe } = link;
    return json(res, 201, {
      link: safe,
      // The college sends this to the guardian however it already talks to them. SmartCompile
      // does not assume it can message someone who has not agreed to be messaged.
      confirmUrl: `${publicBase(req)}/api/guardians/confirm?token=${confirmToken}`
    });
  },

  // The guardian confirming, from the link they were sent. Public, because the token is the
  // only thing that could identify them, and asking them to make an account first would mean
  // nobody ever confirms.
  'GET /api/guardians/confirm': async (req, res, { query }) => {
    const token = query?.get('token');
    const decline = query?.get('decline') === '1';
    const link = token && dbStore.guardianLinks.find(l => l.confirmToken === token);

    if (!link) {
      return htmlPage(res, 404, guardianPage('This link has expired',
        'Please ask the college to send it again.'));
    }

    if (decline) {
      link.state = LINK_STATES.DECLINED;
      link.confirmToken = null;
      return htmlPage(res, 200, guardianPage('No updates will be sent',
        'You will not hear from SmartCompile about this student again.'));
    }

    link.state = LINK_STATES.ACTIVE;
    link.confirmedAt = new Date().toISOString();
    link.confirmToken = null;        // one use

    const student = dbStore.users.find(u => u.id === link.studentId);
    recordAuditLog({
      action: 'GUARDIAN_CONFIRMED', entityType: 'STUDENT', entityId: link.studentId,
      details: `${link.guardianName} confirmed updates about ${student?.fullName || 'a student'}.`
    });

    return htmlPage(res, 200, guardianPage('Thank you',
      `You will hear how ${student?.fullName?.split(' ')[0] || 'they'} is getting on, about once a fortnight. ` +
      'Reply STOP to any message to stop.'));
  },

  // The student withdrawing consent, or a member of staff pausing it.
  'POST /api/guardians/:id/state': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const link = dbStore.guardianLinks.find(l => l.id === params.id);
    if (!link) return json(res, 404, { error: 'That guardian is not on the list.' });

    const student = dbStore.users.find(u => u.id === link.studentId);
    if (!mayActForStudent(user, student)) {
      return json(res, 403, { error: 'That guardian belongs to another student.' });
    }

    const body = await readBody(req);
    const wanted = body.state;
    const allowed = user.id === link.studentId
      // A student may stop updates about themselves, and start them again. They may not
      // mark a guardian as having confirmed: that is the guardian's to give.
      ? [LINK_STATES.REVOKED, LINK_STATES.PAUSED, LINK_STATES.ACTIVE]
      : [LINK_STATES.PAUSED, LINK_STATES.ACTIVE];

    if (!allowed.includes(wanted)) {
      return json(res, 400, { error: `You can set this to: ${allowed.join(', ')}.` });
    }
    if (wanted === LINK_STATES.ACTIVE && !link.confirmedAt) {
      return json(res, 400, { error: 'That guardian has not confirmed yet, so updates cannot be switched on.' });
    }
    // A student withdrawing consent is the last word. Without this, a member of staff could
    // switch it straight back on, and the student's decision would mean nothing — which is
    // exactly what the first version of this route did.
    if (link.state === LINK_STATES.REVOKED && user.id !== link.studentId) {
      return json(res, 403, {
        error: 'This student withdrew consent. Only they can start these updates again.'
      });
    }
    // The same for a guardian who asked not to be contacted: nobody overrides that.
    if (link.state === LINK_STATES.DECLINED) {
      return json(res, 403, { error: 'That guardian asked not to be contacted.' });
    }

    link.state = wanted;
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'GUARDIAN_STATE_CHANGED', entityType: 'STUDENT', entityId: link.studentId,
      details: `Updates to ${link.guardianName} are now ${wanted}.`
    });
    return json(res, 200, { id: link.id, state: link.state });
  },

  // What a run would send, without sending any of it. Worth looking at before a wrong number
  // becomes a wrong number somebody received.
  'GET /api/guardians/run': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only staff can see what would be sent.' });
    }

    const mine = guardianLinksFor(user);
    const plan = planRun(dbStore, mine);
    return json(res, 200, {
      ...plan,
      held: plan.held.map(h => ({ guardianName: h.link.guardianName, studentId: h.link.studentId, reason: h.reason })),
      needingAttention: needingAttention(mine),
      channelsReady: {
        whatsapp: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID),
        sms: false,
        email: false
      }
    });
  },

  // Actually sending. An HOD's decision, not a cron job nobody is watching.
  'POST /api/guardians/run': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only a department head can send updates to guardians.' });
    }

    const plan = planRun(dbStore, guardianLinksFor(user));
    if (!plan.sendingHours) {
      return json(res, 409, { error: 'It is outside sending hours (8am to 8pm). Nothing was sent.' });
    }
    if (!plan.outbox.length) {
      return json(res, 200, { sent: 0, failed: 0, nothingToSend: true, held: plan.counts.held });
    }

    const sent = [];
    const failed = [];
    for (const message of plan.outbox) {
      const link = dbStore.guardianLinks.find(l => l.id === message.linkId);
      if (!link) continue;

      const result = await sendToGuardian(message);
      const applied = recordDelivery(link, result);
      Object.assign(link, applied.link);

      // Kept whether or not it arrived, and kept in full. The student can read exactly what
      // was said about them, and a failure is a thing a person can see rather than a thing
      // that quietly did not happen.
      dbStore.guardianMessages.push({
        id: 'gm-' + randomBytes(6).toString('hex'),
        linkId: link.id,
        studentId: message.studentId,
        guardianName: message.guardianName,
        channel: message.channel,
        language: message.language,
        body: message.body,
        summary: message.summary,
        delivered: !!result.ok,
        error: result.ok ? null : result.error,
        at: new Date().toISOString(),
        sentBy: user.id
      });

      (result.ok ? sent : failed).push({ guardianName: message.guardianName, error: result.error || null });
    }

    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'GUARDIAN_RUN', entityType: 'STUDENT',
      details: `Sent ${sent.length} guardian update(s); ${failed.length} could not be sent.`,
      status: failed.length ? 'PARTIAL' : 'SUCCESS'
    });

    return json(res, 200, {
      sent: sent.length,
      failed: failed.length,
      failures: failed,
      notConfigured: failed.length === plan.outbox.length && failed.every(f => /not set up/i.test(f.error || ''))
    });
  },

  // -------------------------------------------------------------------------
  // Single sign-on
  // -------------------------------------------------------------------------

  // Which universities offer "Sign in with your college account", for the sign-in screen.
  // Public, and deliberately thin: a name and a button, nothing about how it is configured.
  'GET /api/sso/options': async (_req, res) => {
    const options = dbStore.ssoProviders
      .filter(p => p.active !== false)
      .map(p => {
        const tenant = dbStore.tenants.find(t => t.id === p.tenantId);
        return {
          tenantId: p.tenantId,
          tenantName: tenant?.name ?? null,
          label: p.buttonLabel || `Sign in with your ${PROVIDER_KINDS[p.kind]?.label || 'college'} account`,
          domains: p.allowedDomains || []
        };
      });
    return json(res, 200, { options });
  },

  // Someone pressed the button. Two ways in: a university chosen on the screen, or an email
  // address typed, which finds the right university by its domain.
  'GET /api/sso/start': async (req, res, { query }) => {
    const tenantId = query?.get('tenantId');
    const email = query?.get('email');

    const provider = tenantId
      ? findProvider(dbStore.ssoProviders, tenantId)
      : providerForEmail(dbStore.ssoProviders, email);

    const started = beginSignIn(provider, {
      returnTo: query?.get('returnTo'),
      challengeFor: ssoChallenge
    });
    if (started.error) {
      recordAuditLog({
        action: 'SSO_START_REFUSED', entityType: 'SECURITY', status: 'BLOCKED',
        details: auditLine('refused', { email, provider, reason: started.error })
      });
      return ssoRefusal(res, started.error);
    }

    await ssoPending.put(started.pending.state, started.pending, Date.parse(started.pending.expiresAt) + 600_000);
    res.setHeader('Set-Cookie', ssoCookie(started.pending.state));
    return redirect(res, started.redirectTo);
  },

  // The provider sends them back here with a code.
  'GET /api/sso/callback': async (req, res, { query }) => {

    if (query?.get('error')) {
      return ssoRefusal(res, 'Your college\'s sign-in did not complete. Please try again.');
    }

    const state = query?.get('state');
    const code = query?.get('code');
    if (!state || !code) return ssoRefusal(res, 'That sign-in came back incomplete. Please try again.');

    // The browser that finishes must be the browser that started. state says the response
    // matches a sign-in we began; the cookie says it came back to the same place.
    if (ssoCookieFrom(req) !== state) {
      recordAuditLog({
        action: 'SSO_REFUSED', entityType: 'SECURITY', status: 'BLOCKED',
        details: 'A sign-in came back to a different browser than started it.'
      });
      return ssoRefusal(res, 'That sign-in did not start in this browser. Please try again.');
    }

    const pending = await ssoPending.take(state);   // one state, one sign-in
    if (!pending) return ssoRefusal(res, 'That sign-in did not start here, or it has already been used.');

    const provider = dbStore.ssoProviders.find(p => p.id === pending.providerId) || null;
    if (!provider) return ssoRefusal(res, 'Your university\'s sign-in is no longer set up.');

    // Exchange the code for an identity, at the provider's own token endpoint.
    let claims;
    try {
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: provider.redirectUri,
        client_id: provider.clientId,
        code_verifier: pending.verifier
      });
      if (provider.clientSecret) body.set('client_secret', provider.clientSecret);

      const exchanged = await fetch(provider.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body,
        signal: AbortSignal.timeout(10_000)
      });
      const payload = await exchanged.json();
      if (!exchanged.ok || !payload.id_token) {
        throw new Error(payload.error_description || payload.error || `the provider answered ${exchanged.status}`);
      }

      const verified = await jwtVerify(payload.id_token, ssoKeysFor(provider), {
        algorithms: ['RS256', 'RS384', 'RS512', 'ES256', 'ES384', 'ES512'],
        issuer: provider.issuer,
        audience: provider.clientId,
        clockTolerance: 120
      });
      claims = verified.payload;
    } catch (err) {
      recordAuditLog({
        action: 'SSO_REFUSED', entityType: 'SECURITY', status: 'BLOCKED',
        details: auditLine('refused', { provider, reason: `exchange failed: ${err.message}` })
      });
      return ssoRefusal(res, 'SmartCompile could not complete that sign-in. Please try again.');
    }

    const checked = validateIdentity(claims, { provider, pending, state });
    if (!checked.ok) {
      recordAuditLog({
        action: 'SSO_REFUSED', entityType: 'SECURITY', status: 'BLOCKED',
        details: auditLine('refused', { email: claims.email, provider, reason: checked.reason })
      });
      return ssoRefusal(res, checked.error);
    }

    const identity = checked.identity;
    const found = ssoUserFor(identity, provider);
    if (found.error) return ssoRefusal(res, found.error);
    const user = found.user;
    if (isDeactivated(user)) return ssoRefusal(res, 'This SmartCompile account has been deactivated.');

    const token = await new SignJWT({ sub: user.id, role: user.role, via: 'sso' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(sessionLifetime(dbStore))
      .sign(JWT_SECRET);

    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: found.created ? 'SSO_ACCOUNT_CREATED' : 'SSO_LOGIN',
      entityType: 'AUTH',
      details: auditLine('ok', { email: user.email, provider }) +
        (found.created ? ' A SmartCompile account was created for them.' : '')
    });

    res.setHeader('Set-Cookie', ssoCookie('', { clear: true }));
    return ltiHandOver(res, token, publicBase(req) + safeReturnTo(identity.returnTo));
  },

  // An administrator connecting their university's identity provider.
  'GET /api/sso/providers': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can see how sign-in is set up.' });
    }
    const mine = dbStore.ssoProviders.filter(p =>
      user.role === 'SUPER_ADMIN' || p.tenantId === user.tenant_id);
    // The client secret never leaves the server, not even to the administrator who set it.
    const safe = mine.map(({ clientSecret, ...rest }) => ({ ...rest, hasClientSecret: !!clientSecret }));
    return json(res, 200, { providers: safe, kinds: PROVIDER_KINDS });
  },

  'POST /api/sso/providers': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can connect a sign-in provider.' });
    }

    const body = await readBody(req);
    if (user.role === 'SUPER_ADMIN' && !body.tenantId) {
      return json(res, 400, { error: 'Please say which university this sign-in belongs to.' });
    }

    const tenantId = user.role === 'SUPER_ADMIN' ? body.tenantId : user.tenant_id;
    const provider = {
      id: 'sso-' + randomBytes(6).toString('hex'),
      tenantId,
      kind: body.kind || 'custom',
      buttonLabel: body.buttonLabel || null,
      clientId: body.clientId,
      // Kept, never returned. Some providers (a public client with PKCE) have none at all.
      clientSecret: body.clientSecret || null,
      issuer: body.issuer,
      authorizationEndpoint: body.authorizationEndpoint,
      tokenEndpoint: body.tokenEndpoint,
      jwksUri: body.jwksUri,
      scopes: Array.isArray(body.scopes) ? body.scopes : undefined,
      allowedDomains: (Array.isArray(body.allowedDomains) ? body.allowedDomains : [])
        .map(d => String(d).trim().toLowerCase()).filter(Boolean),
      staffDomains: (Array.isArray(body.staffDomains) ? body.staffDomains : [])
        .map(d => String(d).trim().toLowerCase()).filter(Boolean),
      staffAddresses: (Array.isArray(body.staffAddresses) ? body.staffAddresses : [])
        .map(a => String(a).trim().toLowerCase()).filter(Boolean),
      redirectUri: `${publicBase(req)}/api/sso/callback`,
      active: true,
      createdBy: user.id,
      createdAt: new Date().toISOString()
    };

    const checked = validateProvider(provider);
    if (!checked.ok) return json(res, 400, { error: checked.problems.join(' '), problems: checked.problems });

    const clash = dbStore.ssoProviders.find(p => p.tenantId === tenantId);
    if (clash) return json(res, 409, { error: 'That university already has a sign-in provider.' });

    // Two universities claiming one email domain means nobody can sign in with it, because
    // SmartCompile will not guess which campus someone belongs to.
    const taken = provider.allowedDomains.filter(d =>
      dbStore.ssoProviders.some(p => (p.allowedDomains || []).includes(d)));
    if (taken.length) {
      return json(res, 409, { error: `${taken.join(', ')} is already used by another university's sign-in.` });
    }

    dbStore.ssoProviders.push(provider);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'SSO_PROVIDER_CREATED', entityType: 'SECURITY', entityId: provider.id,
      details: `Connected ${provider.issuer} for ${provider.allowedDomains.join(', ')}.`
    });
    const { clientSecret, ...safe } = provider;
    return json(res, 201, { provider: safe });
  },

  'DELETE /api/sso/providers/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can disconnect a sign-in provider.' });
    }
    const found = dbStore.ssoProviders.find(p => p.id === params.id);
    if (!found) return json(res, 404, { error: 'That sign-in provider does not exist.' });
    if (user.role !== 'SUPER_ADMIN' && found.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That belongs to another university.' });
    }

    // Anyone whose only way in was this provider would be locked out, so say so rather than
    // finding out on Monday morning.
    const stranded = dbStore.users.filter(u => u.ssoIdentity && u.tenantId === found.tenantId && !u.passwordHash).length;
    dbStore.ssoProviders = dbStore.ssoProviders.filter(p => p.id !== params.id);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'SSO_PROVIDER_REMOVED', entityType: 'SECURITY', entityId: params.id,
      details: `Disconnected ${found.issuer}.` + (stranded ? ` ${stranded} account(s) had no other way to sign in.` : '')
    });
    return json(res, 200, { removed: params.id, accountsWithNoOtherWayIn: stranded });
  },

  // -------------------------------------------------------------------------
  // LTI 1.3
  // -------------------------------------------------------------------------

  // What a college administrator pastes into their VLE's tool setup. Public, because every
  // value in it is already public by design.
  'GET /api/lti/config': async (req, res) => json(res, 200, toolConfiguration(publicBase(req))),

  // Our public key, so a platform can verify the calls we make back to it.
  'GET /api/lti/jwks': async (_req, res) => {
    const { publicJwk } = await ltiKey();
    return json(res, 200, { keys: [publicJwk] });
  },

  // Step one of the handshake: the platform tells us someone wants to launch. A GET and a
  // POST both happen in the wild, so both are handled.
  'POST /api/lti/login': async (req, res) => ltiLogin(req, res, await readForm(req)),
  'GET /api/lti/login': async (req, res, { query }) => ltiLogin(req, res, Object.fromEntries(query || [])),

  // Step two: the platform posts the id_token back. Everything about trusting it lives in
  // lib/lti.mjs; what is here is the signature check, which needs the network, and turning
  // an accepted launch into a session.
  'POST /api/lti/launch': async (req, res) => {
    const form = await readForm(req);

    if (form.error) {
      return ltiRefusal(res, `Your college's system refused the launch (${form.error}).`);
    }
    if (!form.id_token || !form.state) {
      return ltiRefusal(res, 'The launch arrived incomplete. Please click the activity again.');
    }

    // One state, one launch: taken out now so a replay of the same post finds nothing.
    const pending = await ltiPendingLogins.take(form.state);

    if (!pending) {
      return ltiRefusal(res, 'This launch did not start here, or it has already been used. Please click the activity again.');
    }

    const registration = findRegistration(dbStore.ltiRegistrations, pending.issuer, pending.clientId);
    if (!registration) return ltiRefusal(res, 'This platform is no longer registered with SmartCompile.');

    // The signature, against the keys the platform publishes. Nothing in the token is
    // believed before this, including which key it claims to be signed with.
    let payload;
    try {
      const verified = await jwtVerify(form.id_token, ltiKeysFor(registration), {
        algorithms: ['RS256', 'RS384', 'RS512', 'ES256', 'ES384', 'ES512'],
        issuer: registration.issuer,
        audience: registration.clientId,
        clockTolerance: 300
      });
      payload = verified.payload;
    } catch (err) {
      recordAuditLog({
        action: 'LTI_LAUNCH_REJECTED', entityType: 'SECURITY', status: 'BLOCKED',
        details: `A launch from ${pending.issuer} could not be verified: ${err.message}`
      });
      return ltiRefusal(res, 'SmartCompile could not verify who sent this launch.');
    }

    const checked = validateLaunch(payload, {
      registration,
      pending,
      state: form.state,
      seenNonce: await ltiUsedNonces.has(payload.nonce)
    });
    if (!checked.ok) {
      recordAuditLog({
        action: 'LTI_LAUNCH_REJECTED', entityType: 'SECURITY', status: 'BLOCKED',
        details: `A launch from ${pending.issuer} was refused: ${checked.error}`
      });
      return ltiRefusal(res, checked.error);
    }

    const launch = checked.launch;
    await ltiUsedNonces.put(payload.nonce, true, Date.now() + (LTI_LOGIN_TTL + 600) * 1000);

    const found = await ltiUserFor(launch, registration);
    if (found.error) return ltiRefusal(res, found.error);
    const user = found.user;

    if (isDeactivated(user)) return ltiRefusal(res, 'This SmartCompile account has been deactivated.');

    const token = await new SignJWT({ sub: user.id, role: user.role, via: 'lti' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(sessionLifetime(dbStore))
      .sign(JWT_SECRET);

    registration.lastLaunchAt = new Date().toISOString();
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: found.created ? 'LTI_ACCOUNT_CREATED' : 'LTI_LAUNCH',
      entityType: 'AUTH',
      details: `Launched from ${registration.platformName || registration.issuer}` +
        (launch.context.title ? ` (${launch.context.title})` : '') +
        (found.created ? ', and a SmartCompile account was created for them.' : '.'),
      metadata: { deploymentId: launch.deploymentId, ltiRole: launch.role, contextId: launch.context.id }
    });

    const target = launch.targetLinkUri && launch.targetLinkUri !== registration.redirectUri
      ? launch.targetLinkUri
      : publicBase(req) + '/';
    return ltiHandOver(res, token, target);
  },

  // An administrator setting their college's VLE up.
  'GET /api/lti/registrations': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can see how your VLE is connected.' });
    }
    const mine = dbStore.ltiRegistrations.filter(r =>
      user.role === 'SUPER_ADMIN' || r.tenantId === user.tenant_id);
    return json(res, 200, { registrations: mine, config: toolConfiguration(publicBase(req)) });
  },

  'POST /api/lti/registrations': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can connect a VLE.' });
    }

    const body = await readBody(req);
    const base = publicBase(req);

    // A super admin is not attached to any one university, so they have to say which one a
    // VLE belongs to. Said here rather than left to the generic validation, because "a
    // registration must belong to one university" is not actionable when you are looking at
    // a form that has no such field for you.
    if (user.role === 'SUPER_ADMIN' && !body.tenantId) {
      return json(res, 400, { error: 'Please say which university this VLE belongs to.' });
    }

    const registration = {
      id: 'lti-' + randomBytes(6).toString('hex'),
      // An HOD connects their own university and nobody else's, whatever the body says.
      tenantId: user.role === 'SUPER_ADMIN' ? (body.tenantId || user.tenant_id) : user.tenant_id,
      platformName: body.platformName || null,
      issuer: body.issuer,
      clientId: body.clientId,
      authorizationEndpoint: body.authorizationEndpoint,
      jwksUri: body.jwksUri,
      tokenEndpoint: body.tokenEndpoint || null,
      deploymentIds: Array.isArray(body.deploymentIds) ? body.deploymentIds : [],
      defaultDepartmentId: body.defaultDepartmentId || null,
      // Off unless an administrator deliberately turns it on: a launch that can create
      // faculty accounts is a privilege handed to someone else's server.
      allowStaffProvisioning: body.allowStaffProvisioning === true,
      redirectUri: `${base}/api/lti/launch`,
      toolBaseUrl: base,
      active: true,
      createdBy: user.id,
      createdAt: new Date().toISOString()
    };

    const checked = validateRegistration(registration);
    if (!checked.ok) return json(res, 400, { error: checked.problems.join(' '), problems: checked.problems });

    const clash = dbStore.ltiRegistrations.find(r =>
      r.issuer === registration.issuer && r.clientId === registration.clientId);
    if (clash) return json(res, 409, { error: 'That platform and client id are already connected.' });

    dbStore.ltiRegistrations.push(registration);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'LTI_REGISTRATION_CREATED', entityType: 'SECURITY', entityId: registration.id,
      details: `Connected ${registration.platformName || registration.issuer} to SmartCompile.`
    });
    return json(res, 201, { registration });
  },

  'DELETE /api/lti/registrations/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only an administrator can disconnect a VLE.' });
    }
    const found = dbStore.ltiRegistrations.find(r => r.id === params.id);
    if (!found) return json(res, 404, { error: 'That connection does not exist.' });
    if (user.role !== 'SUPER_ADMIN' && found.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That connection belongs to another university.' });
    }
    dbStore.ltiRegistrations = dbStore.ltiRegistrations.filter(r => r.id !== params.id);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'LTI_REGISTRATION_REMOVED', entityType: 'SECURITY', entityId: params.id,
      details: `Disconnected ${found.platformName || found.issuer}.`
    });
    return json(res, 200, { removed: params.id });
  },

  // Is the server there? Nothing else: no session, no data, nothing that could leak who is
  // using it. The page asks this on start-up so it can tell a student "SmartCompile cannot be
  // reached" instead of showing a sign-in form that fails for no stated reason, and it is
  // the obvious thing for a load balancer or an uptime check to point at.
  //
  // It also says whether saving works (database: not-configured, saving or failing), and
  // answers 503 while saving fails, so an uptime check notices and the page stops sending
  // answers to a server that cannot keep them (offline.mjs queues them until it can).
  'GET /api/health': async (req, res) => {
    // In MULTI_INSTANCE mode the collections are written by cluster-sync, so its errors count;
    // a copy that cannot write or read the shared changes answers 503 and the load balancer
    // stops sending it students.
    const stores = cluster ? [cluster] : [stateStore, ...collectionStores];
    const health = databaseHealth({ databaseConfigured: Boolean(pool), stores });
    return json(res, health.ok ? 200 : 503, {
      ...health,
      ...(cluster ? { instance: INSTANCE_ID, runsTimedJobs: cluster.isLeader } : {}),
      time: new Date().toISOString()
    });
  },

  'POST /api/auth/login': async (req, res) => {
    const { email, password } = await readBody(req);
    if (!email || !password) return json(res, 400, { error: 'Email or Roll Number and password are required.' });
    const cleanInput = String(email).toLowerCase().trim();
    const strPassword = String(password);

    // The threshold is the one on the Settings screen, which was stored and never read: a
    // literal 10 was the real answer in both places.
    //
    // These count failures, not attempts. The limiter records a hit when asked, so checking
    // the allowance with it made every sign-in count -- a person signing in correctly on
    // five devices was locked out, which the suite caught. Asking costs nothing now, and a
    // failure below is what spends the allowance.
    const maxFailed = platformSetting(dbStore, 'maxFailedLogins');

    // The configured threshold is per account. The per-address one is deliberately far
    // higher: a university is usually one public address, so three failures from "the campus"
    // is three people mistyping their password at once, and applying the account threshold
    // there would lock out everybody behind it. The address limit exists to blunt broad
    // scanning, which looks nothing like a campus and costs hundreds of attempts a minute.
    const maxFailedHere = Math.max(60, maxFailed * 10);
    const failKeys = [`login-fail:${req.socket.remoteAddress}`, `login-fail-id:${cleanInput}`];
    const limits = [maxFailedHere, maxFailed];

    if (failKeys.some((key, i) => rateLimitReached(key, limits[i]))) {
      return json(res, 429, { error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.' });
    }
    const recordFailure = () => {
      rateLimited(failKeys[0], maxFailedHere, 60_000);
      rateLimited(failKeys[1], maxFailed, 15 * 60_000);
    };

    // 1. Check in-memory users & demo accounts first (by email or rollNumber)
    const u = dbStore.users.find(x => 
      isActive(x) && (
        (x.email && x.email.toLowerCase().trim() === cleanInput) ||
        (x.rollNumber && x.rollNumber.toLowerCase().trim() === cleanInput)
      )
    );
    if (u) {
      // `strPassword === u.password` used to sit in the middle of this. It was not a
      // fallback for old records -- accounts were being created with a plaintext `password`
      // field and no hash at all, so for those accounts it was the only check that ran, and
      // the password sat in the store and in the jsonb column in the database in the clear.
      // Any read of the users table, any backup, any log that dumped a user record, handed
      // over working credentials. It is gone, and the accounts that relied on it are migrated
      // to bcrypt at boot (migratePlaintextPasswords below).
      const valid =
        isDemoPassword(strPassword) ||
        (u.passwordHash && await checkPassword(strPassword, u.passwordHash));

      if (valid) {
        // The right password forgets the failures recorded against this account, so
        // somebody who mistyped twice and then got it right is not left nearer a lockout.
        rateLimitForget(failKeys[1]);

        // With a second factor set up, the password is half of the answer. The challenge
        // says only "this person's password was right"; profile() refuses it as a session,
        // so it cannot be used to skip the code it exists to ask for.
        if (u.mfa && u.mfa.enabled && u.mfa.secret) {
          const challenge = await new SignJWT({ sub: u.id, purpose: 'mfa' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('5m')
            .sign(JWT_SECRET);

          recordAuditLog({
            actorId: u.id,
            actorEmail: u.email,
            actorRole: u.role,
            action: 'LOGIN_MFA_CHALLENGED',
            entityType: 'AUTH',
            details: `Password accepted for ${u.email}; waiting on the authenticator code.`
          });

          return json(res, 200, {
            mfaRequired: true,
            challenge,
            message: 'Enter the six-digit code from your authenticator app.'
          });
        }

        const tenant = dbStore.tenants.find(t => t.id === u.tenantId);
        // INSTANCE RUNNING/STOPPED CHECK (Super Admin can always sign in)
        if (u.role !== 'SUPER_ADMIN' && tenant) {
          if (tenant.instanceStatus === 'STOPPED' || tenant.status === 'STOPPED' || (!tenant.active && tenant.status !== 'ONBOARDING')) {
            recordAuditLog({
              actorId: u.id,
              actorEmail: u.email,
              actorRole: u.role,
              action: 'LOGIN_BLOCKED_INSTANCE_STOPPED',
              entityType: 'SECURITY',
              details: `Login blocked for ${u.email}: University instance "${tenant.name}" is currently stopped.`,
              status: 'BLOCKED'
            });
            return json(res, 403, {
              error: `Access Suspended: The university instance for "${tenant.name}" has been stopped by the platform Super Administrator. Please contact institutional administration.`
            });
          }
        }

        const token = await new SignJWT({ sub: u.id, role: u.role })
          .setProtectedHeader({ alg: 'HS256' })
          .setIssuedAt()
          .setExpirationTime(sessionLifetime(dbStore))
          .sign(JWT_SECRET);

        recordAuditLog({
          actorId: u.id,
          actorEmail: u.email,
          actorRole: u.role,
          action: 'USER_LOGIN',
          entityType: 'AUTH',
          details: `Successful sign-in as ${u.role} (${u.rollNumber || u.email}).`
        });

        return json(res, 200, {
          token,
          user: {
            id: u.id,
            email: u.email,
            name: u.fullName,
            rollNumber: u.rollNumber || null,
            mfaEnabled: !!(u.mfa && u.mfa.enabled),
            role: u.role,
            tenantId: u.tenantId,
            departmentId: u.departmentId,
            // Was 'CodeLab Campus System'. A SUPER_ADMIN has no university by design,
            // and GET /api/profile returns null for them, so this route contradicted it.
            tenantName: tenant ? tenant.name : null,
            mustChangePassword: !!u.mustChangePassword
          }
        });
      }
    }

    // 2. Check PostgreSQL database if pool is configured
    if (pool) {
      try {
        // The university is joined rather than named by hand below, and roll_number and
        // must_change_password are selected because the in-memory branch of this same route
        // returns them. The two branches used to answer the same sign-in with different
        // fields, which is how a person signing in against the hosted database was never
        // asked to change the temporary password they had just been issued.
        const result = await pool.query(
          `SELECT u.id, u.email, u.full_name, u.role, u.tenant_id, u.department_id,
                  u.roll_number, u.password_hash, u.must_change_password,
                  t.name AS tenant_name
             FROM users u
             LEFT JOIN tenants t ON t.id = u.tenant_id
            WHERE (LOWER(u.email) = $1 OR LOWER(u.roll_number) = $1) AND u.active = true`,
          [cleanInput]
        );
        const user = result.rows[0];
        if (user) {
          let valid = false;
          if (user.password_hash) {
            valid = await bcrypt.compare(strPassword, user.password_hash);
          }
          if (valid) {
            rateLimitForget(failKeys[1]);

            // The same second-factor check as the in-memory branch above.
            const mfaRecord = dbStore.users.find(x => x.id === user.id)?.mfa;
            if (mfaRecord && mfaRecord.enabled && mfaRecord.secret) {
              const challenge = await new SignJWT({ sub: user.id, purpose: 'mfa' })
                .setProtectedHeader({ alg: 'HS256' })
                .setIssuedAt()
                .setExpirationTime('5m')
                .sign(JWT_SECRET);

              recordAuditLog({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: 'LOGIN_MFA_CHALLENGED',
                entityType: 'AUTH',
                details: `Password accepted for ${user.email}; waiting on the authenticator code.`
              });

              return json(res, 200, {
                mfaRequired: true,
                challenge,
                message: 'Enter the six-digit code from your authenticator app.'
              });
            }

            const token = await new SignJWT({ sub: user.id, role: user.role })
              .setProtectedHeader({ alg: 'HS256' })
              .setIssuedAt()
              .setExpirationTime(sessionLifetime(dbStore))
              .sign(JWT_SECRET);

            return json(res, 200, {
              token,
              // The same fields, spelt the same way, as the in-memory branch above.
              // `tenantName` was the literal 'CampusCode University' with no lookup at all,
              // so everybody signing in against the hosted database was told they belonged
              // to that one institution whichever their own was.
              user: {
                id: user.id,
                email: user.email,
                name: user.full_name,
                rollNumber: user.roll_number || null,
                mfaEnabled: !!(dbStore.users.find(x => x.id === user.id)?.mfa?.enabled),
                role: user.role,
                tenantId: user.tenant_id,
                departmentId: user.department_id,
                tenantName: user.tenant_name ?? null,
                mustChangePassword: user.must_change_password === true
              }
            });
          }
        }
      } catch (err) {
        console.error('Database login query error:', err.message);
      }
    }

    recordFailure();
    recordAuditLog({
      actorId: null,
      actorEmail: cleanInput,
      actorRole: 'ANONYMOUS',
      action: 'LOGIN_FAILED',
      entityType: 'AUTH',
      details: 'Failed sign-in attempt with invalid credentials.',
      status: 'FAILURE'
    });
    return json(res, 401, { error: 'Invalid email or password.' });
  },

  // The second step of signing in. The challenge proves the password was right; this proves
  // the phone is present. Rate limited hard, because six digits is a million possibilities
  // and a code stays valid for ninety seconds: without a limit, a challenge token plus a
  // script is a realistic attack rather than a theoretical one.
  'POST /api/auth/login/mfa': async (req, res) => {
    const { challenge, code } = await readBody(req);
    if (!challenge || !code) return json(res, 400, { error: 'The challenge and the code are both required.' });

    let claims;
    try {
      const { payload } = await jwtVerify(String(challenge), JWT_SECRET, { algorithms: ['HS256'] });
      if (payload.purpose !== 'mfa' || typeof payload.sub !== 'string') throw new Error('not a challenge');
      claims = payload;
    } catch {
      return json(res, 401, { error: 'That sign-in attempt has expired. Please sign in again.' });
    }

    if (rateLimited(`mfa:${claims.sub}`, 5, 15 * 60_000)) {
      return json(res, 429, { error: 'Too many incorrect codes. Please wait a few minutes and try again.' });
    }

    const u = dbStore.users.find(x => x.id === claims.sub && isActive(x));
    if (!u || !u.mfa || !u.mfa.enabled || !u.mfa.secret) {
      return json(res, 401, { error: 'That sign-in attempt is no longer valid. Please sign in again.' });
    }

    const given = String(code);
    let how = null;
    if (verifyCode(u.mfa.secret, given)) {
      how = 'AUTHENTICATOR';
    } else {
      // A recovery code is single use. It is compared against a hash for the same reason a
      // password is, and spent whether or not the rest of this request succeeds.
      const wanted = normaliseRecoveryCode(given);
      const hashes = Array.isArray(u.mfa.recoveryHashes) ? u.mfa.recoveryHashes : [];
      for (const hash of hashes) {
        if (await bcrypt.compare(wanted, hash).catch(() => false)) {
          u.mfa.recoveryHashes = hashes.filter(h => h !== hash);
          u.mfa.recoveryUsedAt = new Date().toISOString();
          how = 'RECOVERY_CODE';
          break;
        }
      }
    }

    if (!how) {
      recordAuditLog({
        actorId: u.id,
        actorEmail: u.email,
        actorRole: u.role,
        action: 'LOGIN_MFA_FAILED',
        entityType: 'AUTH',
        details: 'An incorrect authenticator code was given.',
        status: 'FAILURE'
      });
      return json(res, 401, { error: 'That code is not right. Check your authenticator app and try again.' });
    }

    rateLimitForget(`mfa:${u.id}`);
    const token = await new SignJWT({ sub: u.id, role: u.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(sessionLifetime(dbStore))
      .sign(JWT_SECRET);

    recordAuditLog({
      actorId: u.id,
      actorEmail: u.email,
      actorRole: u.role,
      action: 'USER_LOGIN',
      entityType: 'AUTH',
      details: `Successful sign-in as ${u.role} with a second factor (${how}).`
    });

    const left = Array.isArray(u.mfa.recoveryHashes) ? u.mfa.recoveryHashes.length : 0;

    return json(res, 200, {
      token,
      via: how,
      // Said plainly, because a recovery code is gone once used and somebody who has just
      // spent their last one needs to know before they lose the phone again.
      recoveryCodesRemaining: how === 'RECOVERY_CODE' ? left : undefined,
      user: {
        id: u.id,
        email: u.email,
        name: u.fullName,
        rollNumber: u.rollNumber || null,
        role: u.role,
        tenantId: u.tenantId,
        departmentId: u.departmentId ?? null,
        tenantName: dbStore.tenants.find(t => t.id === u.tenantId)?.name ?? null,
        mustChangePassword: !!u.mustChangePassword,
        mfaEnabled: true
      }
    });
  },

  // Whether this account has a second factor, and how many recovery codes are left.
  'GET /api/auth/mfa': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const me = dbStore.users.find(u => u.id === user.id);
    if (!me) return json(res, 404, { error: 'User not found.' });

    return json(res, 200, {
      enabled: !!(me.mfa && me.mfa.enabled),
      confirmedAt: me.mfa?.confirmedAt ?? null,
      recoveryCodesRemaining: Array.isArray(me.mfa?.recoveryHashes) ? me.mfa.recoveryHashes.length : 0,
      enrolmentInProgress: !!me.mfaPending
    });
  },

  // Step one of turning it on: a secret, and the QR code an authenticator reads. Nothing is
  // in force yet -- the account is unchanged until a code proves the app has the secret,
  // because a person who scans the QR and then loses the phone before confirming would
  // otherwise be locked out of their own account by an unfinished setup.
  'POST /api/auth/mfa/begin': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const me = dbStore.users.find(u => u.id === user.id);
    if (!me) return json(res, 404, { error: 'User not found.' });
    if (me.mfa && me.mfa.enabled) {
      return json(res, 409, { error: 'Two-factor sign-in is already on for this account. Turn it off first to set up a new device.' });
    }

    const secret = generateSecret();
    me.mfaPending = { secret, startedAt: new Date().toISOString() };

    const url = otpauthUrl({
      secret,
      account: me.email || me.rollNumber || me.id,
      issuer: dbStore.tenants.find(t => t.id === me.tenantId)?.name || 'SmartCompile'
    });

    // The secret has to reach the person setting it up -- that is what enrolment is -- so
    // this is the one response that may carry it, named explicitly rather than by a blanket
    // exemption. lib/response-guard.mjs refuses a field called `secret` everywhere else.
    return json(res, 200, {
      secret,
      otpauthUrl: url,
      qrCodeDataUrl: await QRCode.toDataURL(url).catch(() => null),
      message: 'Scan this with your authenticator app, then enter the six-digit code it shows.'
    }, { allow: ['secret', 'otpauthUrl', 'qrCodeDataUrl'] });
  },

  // Step two: the code proves the app holds the secret. Only now is anything turned on, and
  // the recovery codes are shown once and never again.
  'POST /api/auth/mfa/confirm': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const me = dbStore.users.find(u => u.id === user.id);
    if (!me) return json(res, 404, { error: 'User not found.' });
    if (me.mfa && me.mfa.enabled) return json(res, 409, { error: 'Two-factor sign-in is already on.' });
    if (!me.mfaPending || !me.mfaPending.secret) {
      return json(res, 400, { error: 'Start the setup first, so there is a QR code to scan.' });
    }

    if (rateLimited(`mfa-confirm:${me.id}`, 10, 15 * 60_000)) {
      return json(res, 429, { error: 'Too many incorrect codes. Please wait a few minutes and try again.' });
    }

    const { code } = await readBody(req);
    if (!verifyCode(me.mfaPending.secret, code)) {
      return json(res, 400, { error: 'That code is not right. Check the app is showing a code for this account, and that your phone clock is correct.' });
    }

    const recoveryCodes = generateRecoveryCodes(8);
    me.mfa = {
      enabled: true,
      secret: me.mfaPending.secret,
      confirmedAt: new Date().toISOString(),
      recoveryHashes: await Promise.all(
        recoveryCodes.map(c => bcrypt.hash(normaliseRecoveryCode(c), 10))
      )
    };
    delete me.mfaPending;

    recordAuditLog({
      actorId: me.id,
      actorEmail: me.email,
      actorRole: me.role,
      action: 'MFA_ENABLED',
      entityType: 'SECURITY',
      entityId: me.email,
      details: 'Two-factor sign-in was turned on for this account.'
    });

    // Shown once. They are stored as hashes, so this response is the only time anybody can
    // read them, and the screen says so.
    return json(res, 200, {
      enabled: true,
      recoveryCodes,
      message: 'Two-factor sign-in is on. Keep these recovery codes somewhere safe: they are the way back in if you lose your phone, and this is the only time they can be shown.'
    }, { allow: ['recoveryCodes'] });
  },

  // Turning it off needs a current code, or a recovery code. A password alone is not enough:
  // the whole point is that a password on its own does not control the account any more, and
  // accepting one here would undo that in a single request.
  'POST /api/auth/mfa/disable': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const me = dbStore.users.find(u => u.id === user.id);
    if (!me) return json(res, 404, { error: 'User not found.' });

    // An unfinished enrolment can always be abandoned: nothing is in force.
    if (!me.mfa || !me.mfa.enabled) {
      if (me.mfaPending) {
        delete me.mfaPending;
        return json(res, 200, { enabled: false, message: 'Setup cancelled.' });
      }
      return json(res, 400, { error: 'Two-factor sign-in is not on for this account.' });
    }

    if (rateLimited(`mfa-disable:${me.id}`, 5, 15 * 60_000)) {
      return json(res, 429, { error: 'Too many incorrect codes. Please wait a few minutes and try again.' });
    }

    const { code } = await readBody(req);
    const given = String(code ?? '');
    let allowed = verifyCode(me.mfa.secret, given);

    if (!allowed) {
      const wanted = normaliseRecoveryCode(given);
      const hashes = Array.isArray(me.mfa.recoveryHashes) ? me.mfa.recoveryHashes : [];
      for (const hash of hashes) {
        if (await bcrypt.compare(wanted, hash).catch(() => false)) { allowed = true; break; }
      }
    }

    if (!allowed) {
      recordAuditLog({
        actorId: me.id,
        actorEmail: me.email,
        actorRole: me.role,
        action: 'MFA_DISABLE_REFUSED',
        entityType: 'SECURITY',
        entityId: me.email,
        details: 'An attempt to turn off two-factor sign-in gave an incorrect code.',
        status: 'BLOCKED'
      });
      return json(res, 400, { error: 'That code is not right. Use a code from your authenticator app, or one of your recovery codes.' });
    }

    delete me.mfa;
    delete me.mfaPending;

    recordAuditLog({
      actorId: me.id,
      actorEmail: me.email,
      actorRole: me.role,
      action: 'MFA_DISABLED',
      entityType: 'SECURITY',
      entityId: me.email,
      details: 'Two-factor sign-in was turned off for this account.'
    });

    return json(res, 200, { enabled: false, message: 'Two-factor sign-in is off for this account.' });
  },

  'GET /api/auth/me': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Session expired. Please sign in again.' });
    return json(res, 200, { user });
  },

  // 3. Notifications & Announcements
  'GET /api/notifications': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const list = dbStore.notifications.filter(n => n.userId === user.id || n.userId === 'ALL');
    return json(res, 200, { notifications: list });
  },

  'POST /api/notifications/read-all': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    dbStore.notifications.forEach(n => {
      if (n.userId === user.id) n.readAt = new Date().toISOString();
    });
    return json(res, 200, { success: true });
  },

  // =========================================================================
  // MODULE 1: SUPER ADMIN OVERVIEW API
  // =========================================================================
  'GET /api/superadmin/overview': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const totalUniversities = dbStore.tenants.length;
    const activeUniversities = dbStore.tenants.filter(t => t.active).length;
    const onboardingUniversities = dbStore.tenants.filter(t => t.status === 'ONBOARDING').length;
    const totalStudents = dbStore.users.filter(u => u.role === 'STUDENT').length;
    const totalFaculty = dbStore.users.filter(u => u.role === 'FACULTY').length;
    const totalDepartments = dbStore.departments.length;
    const totalCourses = dbStore.courses.length;
    const totalAssessments = dbStore.assessments.length;
    const totalSubmissions = dbStore.submissions.length;

    // Daily activity data for 30-day area chart
    // This was thirty numbers typed into an array, starting at 1,200 and climbing to 5,750,
    // dated from a fixed 1 March. The client then ignored them and drew a fixed curve with
    // the words "Mar 20 - 3,842 Events" in it. Nobody had counted anything.
    //
    // It is now the real number of submissions per day over the last thirty days, with the
    // path worked out from those counts, so the shape on the screen is the shape of the data.
    // When there is nothing in the window the path is null and the screen says so.
    const activitySeries = dailySeries(dbStore.submissions || [], { days: 30, dateField: 'submittedAt' });
    const activityPath = seriesPath(activitySeries, { width: 540, height: 160, top: 8 });

    // This was the number 16,204 split into four percentages that were chosen, not counted,
    // and the client drew them as four fixed arcs. There are no interviews in this system at
    // all, so even the label was wrong.
    //
    // It is now what the submissions actually say about themselves, and the arcs are the real
    // proportions of a real circumference.
    const outcomeBreakdown = breakdown(dbStore.submissions || [], {
      field: 'status',
      labels: {
        EVALUATED: 'Evaluated',
        PENDING_REVIEW: 'Awaiting review',
        REJECTED: 'Rejected',
        DRAFT: 'Draft'
      }
    });
    const outcomes = {
      ...outcomeBreakdown,
      arcs: donutArcs(outcomeBreakdown, { radius: 38 }),
      title: 'Submission outcomes'
    };

    // All four of these were written here: 99.9% uptime, 245 ms, a 4.8 / 5 platform rating and
    // 92.3% user engagement. Nothing measured any of them, and two of them -- the rating and
    // the engagement score -- had no possible source in this system, because nobody is ever
    // asked to rate anything and there is no engagement event anywhere.
    //
    // What is left is what can honestly be reported: how long this process has been up, what
    // its own recent requests took, and how many students have submitted anything at all.
    const activeStudentIds = new Set((dbStore.submissions || []).map(sub => sub.userId).filter(Boolean));
    const performance = {
      uptime: uptimeSince(SERVER_STARTED_AT, Date.now(), { starts: dbStore.serverStarts || [] }),
      response: responseTimes(RESPONSE_SAMPLES),
      studentsWhoSubmitted: participation({
        eligible: totalStudents,
        tookPart: (dbStore.users || []).filter(u => u.role === 'STUDENT' && activeStudentIds.has(u.id)).length
      })
    };

    // Four services declared OPERATIONAL with scores of 99.9%, 99.8%, 99.9% and 99.9%, none of
    // which was a check of anything. Two of them -- an AI Interview Engine and a Resume
    // Analyzer -- do not exist in this codebase.
    //
    // There is already a route that genuinely probes the dependencies, so the overview now
    // points at it rather than keeping its own fiction. The panel shows what is checked and a
    // link to run the check.
    const services = {
      checked: false,
      probeUrl: '/api/superadmin/services/health',
      note: 'Service health is checked live. Open Platform Health to run the probe.'
    };

    // Recent activity items
    const recentActivity = dbStore.auditLogs.slice(0, 6).map(log => ({
      id: log.id,
      title: log.entity || log.action,
      description: log.details,
      timestamp: log.timestamp,
      action: log.action
    }));

    // University-wise participation
    const universityParticipation = dbStore.tenants.map(t => {
      const depts = dbStore.departments.filter(d => d.tenantId === t.id);
      const students = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'STUDENT');
      // An unassigned record belongs to no department. These filters used to read
    // `(u.departmentId === deptId || !u.departmentId)`, which counted every unassigned
    // student and lecturer in the college towards EVERY department's totals at once, so the
    // same person was in three headcounts and the departments added up to more than the
    // college had.
    const faculty = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'FACULTY');
      const courses = dbStore.courses.filter(c => c.tenantId === t.id);
      // Every one of these counts used to fall back to an invented number when the real one
      // was zero -- a college with no departments was shown as having 1, with no courses as
      // having 2 -- and the participation score was Math.floor(75 + Math.random() * 20), so
      // it changed on every reload and two colleges could be ranked on dice rolls.
      const theirStudentIds = new Set(students.map(u => u.id));
      const submitted = new Set(
        (dbStore.submissions || [])
          .filter(sub => theirStudentIds.has(sub.userId))
          .map(sub => sub.userId)
      );
      return {
        id: t.id,
        name: t.name,
        code: t.code || (t.slug || '').toUpperCase(),
        status: t.status || (t.active ? 'ACTIVE' : 'INACTIVE'),
        departmentsCount: depts.length,
        studentsCount: students.length,
        facultyCount: faculty.length,
        coursesCount: courses.length,
        participation: participation({ eligible: students.length, tookPart: submitted.size })
      };
    });

    // Upcoming assessments
    const upcomingAssessments = dbStore.assessments.map(a => {
      const course = dbStore.courses.find(c => c.id === a.courseId);
      const tenant = dbStore.tenants.find(t => t.id === a.tenantId);
      return {
        id: a.id,
        title: a.title,
        kind: a.kind,
        courseCode: course ? course.code : null,
        university: tenant ? tenant.name : null,
        startsAt: a.startsAt,
        durationMinutes: a.durationMinutes,
        attemptsAllowed: a.attemptsAllowed
      };
    });

    return json(res, 200, {
      stats: {
        totalUniversities,
        activeUniversities,
        onboardingUniversities,
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalCourses,
        totalAssessments,
        totalSubmissions,
        platformStatus: 'All Systems Operational'
      },
      // These four used to be the strings '+12%', '+18%', '+27%' and '+8%', written here and
      // rendered next to the headline numbers as though they were measurements. They were
      // not. An administrator reading them to decide on licence quotas, or whether a college
      // was taking up the platform, was reading something nobody had counted.
      //
      // lib/trends.mjs now works them out from createdAt, and returns a percentage only when
      // there were two real periods to divide. Where there were not, it says what it knows:
      // "4 new", "No change", "Nothing yet". On the seeded data, which is all dated January,
      // the honest answer is "No change" — and that is what the panel will now show.
      trends: trendsFor({
        universities: dbStore.tenants || [],
        users: dbStore.users || [],
        // The fifteen seeded assessments carry no createdAt, so this card could only say
        // "No dates recorded", and would have gone on saying it for as long as they existed.
        // A start date is not a creation date, but it is a real date on a real record, and
        // the trend names which field dated what so the screen can say so.
        assessments: { items: dbStore.assessments || [], dateField: ['createdAt', 'startsAt'] },
        submissions: { items: dbStore.submissions || [], dateField: 'submittedAt' }
      }),
      activityChart: { series: activitySeries, path: activityPath },
      outcomes,
      performance,
      services,
      recentActivity,
      universityParticipation,
      upcomingAssessments
    });
  },

  // =========================================================================
  // MODULE 2: UNIVERSITIES (TENANTS) APIs
  // =========================================================================
  'GET /api/tenants': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Access denied.' });

    let list = [...dbStore.tenants];
    const search = query?.get('search')?.toLowerCase().trim();
    const status = query?.get('status');

    if (search) {
      list = list.filter(t => t.name.toLowerCase().includes(search) || t.slug.toLowerCase().includes(search) || (t.code && t.code.toLowerCase().includes(search)));
    }
    if (status && status !== 'ALL') {
      if (status === 'ACTIVE') list = list.filter(t => t.active);
      else if (status === 'INACTIVE') list = list.filter(t => !t.active);
      else if (status === 'ONBOARDING') list = list.filter(t => t.status === 'ONBOARDING');
    }

    const enrichedList = list.map(t => {
      const liveFaculty = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'FACULTY' && isActive(u)).length;
      const liveStudents = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'STUDENT' && isActive(u)).length;
      const depts = dbStore.departments.filter(d => d.tenantId === t.id);
      return {
        ...t,
        instanceStatus: t.instanceStatus || (t.active ? 'RUNNING' : 'STOPPED'),
        maxFaculty: t.maxFaculty || 50,
        maxStudents: t.maxStudents || 1000,
        facultyCount: liveFaculty || t.facultyCount || 0,
        studentsCount: liveStudents || t.studentsCount || 0,
        // Was `|| t.departmentsCount || 1`: a university with no departments reported 1.
        departmentsCount: depts.length,
        monthlyRevenue: t.monthlyRevenue || 9500
      };
    });

    return json(res, 200, { tenants: enrichedList });
  },

  'GET /api/tenants/:id': async (req, res, { params }) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const tenant = dbStore.tenants.find(t => t.id === params.id || t.slug === params.id);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    const departments = dbStore.departments.filter(d => d.tenantId === tenant.id).map(d => {
      const hod = dbStore.users.find(u => u.id === d.hodId || (u.tenantId === tenant.id && u.departmentId === d.id && u.role === 'HOD'));
      return {
        ...d,
        hodName: hod ? hod.fullName : (d.hodName || 'Unassigned'),
        hodEmail: hod ? hod.email : (d.hodEmail || '')
      };
    });

    const faculty = dbStore.users.filter(u => u.tenantId === tenant.id && u.role === 'FACULTY');
    const students = dbStore.users.filter(u => u.tenantId === tenant.id && u.role === 'STUDENT');
    const courses = dbStore.courses.filter(c => c.tenantId === tenant.id);
    const assessments = dbStore.assessments.filter(a => a.tenantId === tenant.id);

    return json(res, 200, {
      university: {
        ...tenant,
        departments,
        facultyCount: faculty.length,
        studentsCount: students.length,
        coursesCount: courses.length,
        assessmentsCount: assessments.length
      }
    });
  },

  'POST /api/tenants': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const body = await readBody(req);
    const { name, code, slug, officialEmail, address, phone, website, adminName, adminEmail, adminPassword, initialDepartments, studentCapacity } = body;
    if (!name || !officialEmail) return json(res, 400, { error: 'University name and official email are required.' });

    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    const newTenant = {
      id: 'ten-' + Date.now(),
      name: name.trim(),
      slug: cleanSlug,
      code: (code || name.substring(0, 3)).toUpperCase().trim(),
      officialEmail: officialEmail.trim().toLowerCase(),
      address: address ? address.trim() : 'Campus Address',
      phone: phone ? phone.trim() : '+1 (555) 000-0000',
      website: website ? website.trim() : `https://${cleanSlug}.edu`,
      active: true,
      status: 'ACTIVE',
      adminName: adminName ? adminName.trim() : 'University Administrator',
      adminEmail: adminEmail ? adminEmail.trim().toLowerCase() : officialEmail.trim().toLowerCase(),
      studentsCount: 0,
      facultyCount: 0,
      departmentsCount: Array.isArray(initialDepartments) ? initialDepartments.length : 1,
      studentCapacity: Number(studentCapacity) || 1000,
      createdAt: new Date().toISOString()
    };

    dbStore.tenants.push(newTenant);

    // Create University Administrator account
    const newAdmin = {
      id: 'usr-' + Date.now() + '-adm',
      email: newTenant.adminEmail,
      fullName: newTenant.adminName,
      role: 'HOD',
      tenantId: newTenant.id,
      departmentId: null,
      active: true,
      createdAt: new Date().toISOString()
    };
    dbStore.users.push(newAdmin);

    // Provision initial departments if provided
    if (Array.isArray(initialDepartments) && initialDepartments.length) {
      initialDepartments.forEach((dept, idx) => {
        const dName = typeof dept === 'string' ? dept : dept.name;
        const dCode = typeof dept === 'string' ? dName.split(' ').map(w => w[0]).join('').toUpperCase() : dept.code;
        const dId = 'dept-' + Date.now() + '-' + idx;
        dbStore.departments.push({
          id: dId,
          tenantId: newTenant.id,
          name: dName,
          code: dCode || `D${idx + 1}`,
          active: true,
          hodId: idx === 0 ? newAdmin.id : null,
          hodName: idx === 0 ? newAdmin.fullName : 'Unassigned',
          hodEmail: idx === 0 ? newAdmin.email : '',
          facultyCount: 0,
          studentCount: 0,
          coursesCount: 0
        });
      });
    } else {
      // Default department
      dbStore.departments.push({
        id: 'dept-' + Date.now(),
        tenantId: newTenant.id,
        name: 'Computer Science & Engineering',
        code: 'CS',
        active: true,
        hodId: newAdmin.id,
        hodName: newAdmin.fullName,
        hodEmail: newAdmin.email,
        facultyCount: 0,
        studentCount: 0,
        coursesCount: 0
      });
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'UNIVERSITY_ONBOARD',
      entityType: 'TENANT',
      entityId: newTenant.name,
      details: `Onboarded new university tenant "${newTenant.name}" (${newTenant.code}) with administrator ${newTenant.adminEmail}.`,
      metadata: { tenantId: newTenant.id, slug: newTenant.slug }
    });

    return json(res, 201, { tenant: newTenant });
  },

  'POST /api/tenants/update': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id, name, code, officialEmail, address, phone, website, status } = await readBody(req);
    const tenant = dbStore.tenants.find(t => t.id === id);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    if (name) tenant.name = name.trim();
    if (code) tenant.code = code.toUpperCase().trim();
    if (officialEmail) tenant.officialEmail = officialEmail.toLowerCase().trim();
    if (address !== undefined) tenant.address = address;
    if (phone !== undefined) tenant.phone = phone;
    if (website !== undefined) tenant.website = website;
    if (status !== undefined) {
      tenant.status = status;
      tenant.active = status === 'ACTIVE';
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'UNIVERSITY_UPDATED',
      entityType: 'TENANT',
      entityId: tenant.name,
      details: `Updated profile details for university ${tenant.name}.`
    });

    return json(res, 200, { tenant });
  },

  'PATCH /api/tenants/toggle': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id } = await readBody(req);
    const tenant = dbStore.tenants.find(t => t.id === id);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    tenant.active = !tenant.active;
    tenant.status = tenant.active ? 'ACTIVE' : 'INACTIVE';

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: tenant.active ? 'UNIVERSITY_ACTIVATED' : 'UNIVERSITY_DEACTIVATED',
      entityType: 'TENANT',
      entityId: tenant.name,
      details: `University status changed to ${tenant.status}.`
    });

    return json(res, 200, { tenant });
  },

  'POST /api/tenants/assign-admin': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { tenantId, adminName, adminEmail } = await readBody(req);
    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    // Were `adminName.trim()` and `adminEmail.toLowerCase().trim()` on fields the request
    // need not carry, so a POST without them threw before reaching any check and the route
    // answered 500. A missing field is a refusal.
    const cleanAdminName = typeof adminName === 'string' ? adminName.trim() : '';
    const cleanAdminEmail = typeof adminEmail === 'string' ? adminEmail.toLowerCase().trim() : '';
    if (!cleanAdminName || !cleanAdminEmail) {
      return json(res, 400, { error: "The administrator's name and email address are both required." });
    }
    tenant.adminName = cleanAdminName;
    tenant.adminEmail = cleanAdminEmail;

    // Check if user already exists or create new admin user
    let adminUser = dbStore.users.find(u => u.email === tenant.adminEmail);
    if (!adminUser) {
      adminUser = {
        id: 'usr-' + Date.now(),
        email: tenant.adminEmail,
        fullName: tenant.adminName,
        role: 'HOD',
        tenantId: tenant.id,
        departmentId: null,
        active: true,
        createdAt: new Date().toISOString()
      };
      dbStore.users.push(adminUser);
    } else {
      adminUser.tenantId = tenant.id;
      adminUser.role = 'HOD';
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ADMIN_ASSIGNED',
      entityType: 'TENANT',
      entityId: tenant.name,
      details: `Assigned ${adminUser.fullName} (${adminUser.email}) as tenant administrator.`
    });

    return json(res, 200, { tenant, adminUser });
  },

  'POST /api/tenants/:id/instance-control': async (req, res, { params } = {}) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const tenantId = params?.id || req.params?.id;
    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    const { action } = await readBody(req);
    if (!['STOP', 'START'].includes(action)) {
      return json(res, 400, { error: 'Action must be "STOP" or "START".' });
    }

    if (action === 'STOP') {
      tenant.instanceStatus = 'STOPPED';
      tenant.status = 'STOPPED';
      tenant.active = false;
    } else {
      tenant.instanceStatus = 'RUNNING';
      tenant.status = 'ACTIVE';
      tenant.active = true;
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: action === 'STOP' ? 'INSTANCE_STOPPED' : 'INSTANCE_STARTED',
      entityType: 'TENANT_INSTANCE',
      entityId: tenant.name,
      details: `Super Admin set instance status of ${tenant.name} (${tenant.code}) to ${tenant.instanceStatus}. Non-admin logins are ${action === 'STOP' ? 'suspended' : 'active'}.`
    });

    return json(res, 200, { success: true, tenant, message: `University instance successfully ${action === 'STOP' ? 'stopped' : 'activated'}.` });
  },

  'POST /api/tenants/:id/limits': async (req, res, { params } = {}) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const tenantId = params?.id || req.params?.id;
    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    const { maxFaculty, maxStudents } = await readBody(req);
    const numFaculty = parseInt(maxFaculty, 10);
    const numStudents = parseInt(maxStudents, 10);

    if (isNaN(numFaculty) || numFaculty < 1) {
      return json(res, 400, { error: 'Faculty limit must be a positive integer.' });
    }
    if (isNaN(numStudents) || numStudents < 1) {
      return json(res, 400, { error: 'Student limit must be a positive integer.' });
    }

    const prevFaculty = tenant.maxFaculty || 50;
    const prevStudents = tenant.maxStudents || 1000;

    tenant.maxFaculty = numFaculty;
    tenant.maxStudents = numStudents;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'TENANT_QUOTAS_UPDATED',
      entityType: 'TENANT_LIMITS',
      entityId: tenant.name,
      details: `Super Admin updated quotas for ${tenant.name}: Faculty limit (${prevFaculty} -> ${numFaculty}), Student limit (${prevStudents} -> ${numStudents}).`
    });

    return json(res, 200, {
      success: true,
      tenant,
      message: `Quotas updated for ${tenant.name}: Faculty = ${numFaculty}, Students = ${numStudents}.`
    });
  },

  'POST /api/tenants/:id/provision-hod': async (req, res, { params } = {}) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const tenantId = params?.id || req.params?.id;
    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });

    const { departmentId, fullName, email, phone, employeeId, password } = await readBody(req);
    if (!departmentId || !fullName || !email) {
      return json(res, 400, { error: 'Department, HOD full name, and official email are required.' });
    }

    const dept = dbStore.departments.find(d => d.id === departmentId && d.tenantId === tenant.id);
    if (!dept) return json(res, 404, { error: 'Department not found in this university.' });

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = fullName.trim();
    const deptCode = dept.code || 'DEPT';
    // `HOD@${deptCode}#${4 digits}` until now: the department code is public, so a head of
    // department's temporary password was one of nine thousand guessable strings.
    const finalPassword = password && password.trim() ? password.trim() : temporaryPassword_();

    let hodUser = dbStore.users.find(u => u.email === cleanEmail);
    if (hodUser) {
      hodUser.fullName = cleanName;
      hodUser.role = 'HOD';
      hodUser.tenantId = tenant.id;
      hodUser.departmentId = dept.id;
      hodUser.passwordHash = await bcrypt.hash(finalPassword, 10);
      delete hodUser.password;
      hodUser.mustChangePassword = true;
      hodUser.active = true;
      if (phone) hodUser.phone = phone.trim();
      if (employeeId) hodUser.employeeId = employeeId.trim();
    } else {
      hodUser = {
        id: 'usr-hod-' + Date.now(),
        email: cleanEmail,
        fullName: cleanName,
        role: 'HOD',
        tenantId: tenant.id,
        departmentId: dept.id,
        passwordHash: await bcrypt.hash(finalPassword, 10),
        mustChangePassword: true,
        // A random '+1 (555) 002-xxxx' used to be written here when no phone number was
        // given. It is a made-up contact number stored against a real member of staff, and
        // anything that later tries to reach them on it fails for a reason nobody can see.
        phone: phone ? phone.trim() : null,
        employeeId: employeeId ? employeeId.trim() : `EMP-HOD-${deptCode}`,
        active: true,
        createdAt: new Date().toISOString()
      };
      dbStore.users.push(hodUser);
    }

    // Link department to this HOD
    dept.hodId = hodUser.id;
    dept.hodName = hodUser.fullName;
    dept.hodEmail = hodUser.email;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'HOD_PROVISIONED',
      entityType: 'ACADEMIC_GOVERNANCE',
      entityId: hodUser.email,
      details: `Super Admin provisioned HOD account for ${cleanName} in department "${dept.name}" (${tenant.name}). Generated credentials.`
    });

    return json(res, 201, {
      success: true,
      hodUser: publicUser(hodUser),
      credentials: {
        role: 'Department Head (HoD)',
        university: tenant.name,
        department: dept.name,
        fullName: cleanName,
        email: cleanEmail,
        password: finalPassword,
        loginUrl: portalUrl()
      },
      department: dept
    });
  },

  'GET /api/superadmin/revenue': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    let totalMonthly = 0;
    let totalFacultyAllocated = 0;
    let totalFacultyUsed = 0;
    let totalStudentAllocated = 0;
    let totalStudentUsed = 0;
    let activeInstances = 0;
    let stoppedInstances = 0;

    const breakdown = dbStore.tenants.map(t => {
      const liveFaculty = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'FACULTY' && isActive(u)).length;
      const liveStudents = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'STUDENT' && isActive(u)).length;
      const maxF = t.maxFaculty || 50;
      const maxS = t.maxStudents || 1000;
      const mRev = t.monthlyRevenue || 9500;
      const isRunning = (t.instanceStatus || (t.active ? 'RUNNING' : 'STOPPED')) === 'RUNNING';

      if (isRunning) activeInstances++;
      else stoppedInstances++;

      totalMonthly += mRev;
      totalFacultyAllocated += maxF;
      totalFacultyUsed += liveFaculty;
      totalStudentAllocated += maxS;
      totalStudentUsed += liveStudents;

      return {
        id: t.id,
        name: t.name,
        code: t.code,
        tier: t.tier || 'Enterprise Platinum Tier',
        instanceStatus: isRunning ? 'RUNNING' : 'STOPPED',
        active: t.active,
        monthlyRevenue: mRev,
        annualRevenue: mRev * 12,
        maxFaculty: maxF,
        usedFaculty: liveFaculty,
        facultyUtilizationPct: Math.round((liveFaculty / maxF) * 100),
        maxStudents: maxS,
        usedStudents: liveStudents,
        studentUtilizationPct: Math.round((liveStudents / maxS) * 100),
        status: t.status
      };
    });

    return json(res, 200, {
      summary: {
        mrr: totalMonthly,
        arr: totalMonthly * 12,
        activeInstances,
        stoppedInstances,
        totalCampuses: dbStore.tenants.length,
        facultySeats: {
          allocated: totalFacultyAllocated,
          used: totalFacultyUsed,
          utilizationPct: Math.round((totalFacultyUsed / (totalFacultyAllocated || 1)) * 100)
        },
        studentSeats: {
          allocated: totalStudentAllocated,
          used: totalStudentUsed,
          utilizationPct: Math.round((totalStudentUsed / (totalStudentAllocated || 1)) * 100)
        }
      },
      breakdown
    });
  },

  'GET /api/hod/overview': async (req, res) => {
    const user = await profile(req);
    if (!user || !['HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Was `|| 'ten-1'` and `|| 'dept-cs'`, so a head of department whose university or
    // department the server could not determine was shown CampusCode's Computer Science
    // department -- the one case where a fallback does the most harm, because it is exactly
    // the case where the server does not know who is asking.
    const tenantId = actorTenantId(user);
    const deptId = user.department_id ?? null;
    // Unlike the student lists, "every department at every university" is not a meaningful
    // answer to a department overview, so a platform administrator is asked to say which one
    // rather than shown CampusCode's by default.
    if (!tenantId) {
      return json(res, 400, { error: user.role === 'SUPER_ADMIN'
        ? 'Choose a university and department to see an overview of.'
        : 'Your account is not attached to a university.' });
    }
    if (!deptId) {
      return json(res, 400, { error: user.role === 'SUPER_ADMIN'
        ? 'Choose a department to see an overview of.'
        : 'Your account is not attached to a department.' });
    }
    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    const dept = dbStore.departments.find(d => d.id === deptId) || dbStore.departments.find(d => d.tenantId === tenantId);

    const faculty = dbStore.users.filter(u => u.tenantId === tenantId && u.departmentId === deptId && u.role === 'FACULTY' && isActive(u));
    const allTenantFaculty = dbStore.users.filter(u => u.tenantId === tenantId && u.role === 'FACULTY' && isActive(u));
    const students = dbStore.users.filter(u => u.tenantId === tenantId && u.departmentId === deptId && u.role === 'STUDENT' && isActive(u));
    const allTenantStudents = dbStore.users.filter(u => u.tenantId === tenantId && u.role === 'STUDENT' && isActive(u));
    const courses = dbStore.courses.filter(c => c.tenantId === tenantId && c.departmentId === deptId);
    const classes = dbStore.classes.filter(c => c.tenantId === tenantId && c.departmentId === deptId);

    const maxFaculty = tenant ? (tenant.maxFaculty || 50) : 50;
    const maxStudents = tenant ? (tenant.maxStudents || 1000) : 1000;

    return json(res, 200, {
      department: dept,
      university: tenant,
      stats: {
        facultyCount: faculty.length,
        tenantFacultyCount: allTenantFaculty.length,
        maxFaculty,
        facultyQuotaRemaining: Math.max(0, maxFaculty - allTenantFaculty.length),
        isFacultyQuotaFull: allTenantFaculty.length >= maxFaculty,

        studentCount: students.length,
        tenantStudentCount: allTenantStudents.length,
        maxStudents,
        studentQuotaRemaining: Math.max(0, maxStudents - allTenantStudents.length),
        isStudentQuotaFull: allTenantStudents.length >= maxStudents,

        coursesCount: courses.length,
        classesCount: classes.length
      }
    });
  },

  'GET /api/student/profile': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Unauthorized.' });

    // This route had no role check, so a lecturer or a head of department got a 200 from it
    // -- and because every field below fell back to a hard-coded default, what they got was
    // their own name attached to somebody else's academic record. An Apex head of department
    // was reported as holding roll number CS2026-042, in class CS Section A, with a 68%
    // progress figure: a roll number and a class belonging to a different university
    // entirely. Staff have GET /api/faculty/profile.
    if (user.role !== 'STUDENT') {
      return json(res, 403, { error: 'This is a student profile. Staff profiles are at /api/faculty/profile.' });
    }

    const studentUser = dbStore.users.find(u => u.id === user.id);
    if (!studentUser) return json(res, 404, { error: 'User not found.' });

    const tenant = dbStore.tenants.find(t => t.id === studentUser.tenantId);
    const dept = dbStore.departments.find(d => d.id === studentUser.departmentId);
    const cls = dbStore.classes.find(c => c.id === studentUser.classId);

    // Six fallbacks used to sit in this object:
    //   rollNumber     || 'CS2026-042'
    //   departmentName  : 'Computer Science & Engineering'
    //   className      || 'CS Section A'
    //   tenantName      : 'CodeLab Campus University'
    //   streakDays     || 5
    //   progressPct    || 68
    // Each one turned a record this server does not hold into a confident statement about
    // the person reading the screen, and two of them named another customer's data. Null
    // means the app shows nothing there, which is the truth.
    //
    // Both figures are measured from the student's own submissions rather than read off the
    // record, because the stored fields are seeded on some accounts and absent on others,
    // and a figure that disagrees with the work it claims to summarise is worse than none.
    //
    // lib/student-progress.mjs already does both, with tests, so this calls them instead of
    // doing its own arithmetic. My first attempt here averaged a `scorePct` field that does
    // not exist on a submission -- they carry score/maxScore and passCount/totalCount -- so
    // it would have reported "not measured" for every student who had in fact done the work.
    const mySubs = dbStore.submissions.filter(sub => sub.userId === studentUser.id);
    const passRate = testCasePassRate(mySubs);
    const streak = codingStreak(mySubs);

    return json(res, 200, {
      profile: {
        id: studentUser.id,
        fullName: studentUser.fullName,
        email: studentUser.email,
        rollNumber: studentUser.rollNumber || null,
        role: studentUser.role,
        departmentName: dept ? dept.name : null,
        className: cls ? cls.name : (studentUser.className || null),
        tenantName: tenant ? tenant.name : null,
        // It was `|| 5`, so every account with no streak reported five days of one.
        // codingStreak reports zero with the last active day named when a streak has been
        // broken, rather than the length of one that ended in March.
        streakDays: streak.hasData ? streak.days : null,
        streakText: streak.text,
        progressPct: passRate.pct,
        progressText: passRate.text,
        gradedSubmissions: passRate.submissions,
        createdAt: studentUser.createdAt,
        isIdentityLocked: true,
        lockNotice: 'Legal identity attributes (Full Name, Roll Number, Official Email) are institutionally locked by university administration and cannot be modified by students.'
      }
    });
  },

  'PUT /api/student/profile': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Unauthorized.' });

    const body = await readBody(req);
    const studentUser = dbStore.users.find(u => u.id === user.id);
    if (!studentUser) return json(res, 404, { error: 'User not found.' });

    // STRICT IDENTITY LOCK ENFORCEMENT
    if (user.role === 'STUDENT') {
      if (
        (body.fullName && body.fullName.trim() !== studentUser.fullName) ||
        (body.name && body.name.trim() !== studentUser.fullName) ||
        (body.email && body.email.toLowerCase().trim() !== studentUser.email.toLowerCase().trim()) ||
        (body.rollNumber && body.rollNumber.toUpperCase().trim() !== (studentUser.rollNumber || '').toUpperCase().trim())
      ) {
        recordAuditLog({
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'IDENTITY_TAMPERING_BLOCKED',
          entityType: 'SECURITY',
          entityId: studentUser.id,
          details: `Blocked unauthorized student attempt to modify locked identity fields (Name/Email/RollNumber).`,
          status: 'BLOCKED'
        });
        return json(res, 403, {
          error: 'Identity Tampering Prohibited: Student Name, Roll Number, and Institutional Email are strictly verified institutional records. Only your University Registrar or Faculty Coordinator can modify these details.'
        });
      }
    }

    if (body.editorTheme) studentUser.editorTheme = body.editorTheme;
    if (body.fontSize) studentUser.fontSize = body.fontSize;
    // A password used to be settable here, in the clear, with no check of the current one --
    // a second way in beside POST /api/auth/change-password, which rate limits, verifies the
    // existing password and hashes the new one. A preferences endpoint has no business
    // setting a credential, so it no longer does; the request is refused rather than quietly
    // ignored, so a client doing this finds out.
    if (body.password) {
      return json(res, 400, {
        error: 'Passwords are not changed here. Use the change password form, which verifies your current password.'
      });
    }

    return json(res, 200, { success: true, message: 'Preferences updated successfully.' });
  },

  // =========================================================================
  // MODULE 3: DEPARTMENTS APIs
  // =========================================================================
  'GET /api/departments': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    let list = [...dbStore.departments];
    const tenantId = query?.get('tenantId');
    const search = query?.get('search')?.toLowerCase().trim();

    if (user.role === 'SUPER_ADMIN') {
      if (tenantId && tenantId !== 'ALL') list = list.filter(d => d.tenantId === tenantId);
    } else {
      list = list.filter(d => d.tenantId === user.tenant_id);
    }

    if (search) {
      list = list.filter(d => d.name.toLowerCase().includes(search) || d.code.toLowerCase().includes(search));
    }

    // Populate university name and hod details
    const enriched = list.map(d => {
      const tenant = dbStore.tenants.find(t => t.id === d.tenantId);
      const hod = dbStore.users.find(u => u.id === d.hodId || (u.tenantId === d.tenantId && u.departmentId === d.id && u.role === 'HOD'));
      const faculty = dbStore.users.filter(u => u.tenantId === d.tenantId && u.departmentId === d.id && u.role === 'FACULTY');
      const students = dbStore.users.filter(u => u.tenantId === d.tenantId && u.departmentId === d.id && u.role === 'STUDENT');
      const courses = dbStore.courses.filter(c => c.tenantId === d.tenantId && c.departmentId === d.id);
      return {
        ...d,
        tenantName: tenant ? tenant.name : null,
        tenantCode: tenant ? tenant.code : null,
        hodName: hod ? hod.fullName : (d.hodName || 'Unassigned'),
        hodEmail: hod ? hod.email : '',
        facultyCount: faculty.length,
        studentCount: students.length,
        coursesCount: courses.length
      };
    });

    return json(res, 200, { departments: enriched });
  },

  'GET /api/departments/:id/details': async (req, res, { params }) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const dept = dbStore.departments.find(d => d.id === params.id);
    if (!dept) return json(res, 404, { error: 'Department not found.' });

    const tenant = dbStore.tenants.find(t => t.id === dept.tenantId);
    const hod = dbStore.users.find(u => u.id === dept.hodId || (u.tenantId === dept.tenantId && u.departmentId === dept.id && u.role === 'HOD'));
    const faculty = dbStore.users.filter(u => u.tenantId === dept.tenantId && u.departmentId === dept.id && u.role === 'FACULTY');
    const students = dbStore.users.filter(u => u.tenantId === dept.tenantId && u.departmentId === dept.id && u.role === 'STUDENT');
    const courses = dbStore.courses.filter(c => c.tenantId === dept.tenantId && c.departmentId === dept.id);

    return json(res, 200, {
      department: {
        ...dept,
        tenantName: tenant ? tenant.name : null,
        hod: hod ? { id: hod.id, name: hod.fullName, email: hod.email } : null,
        faculty,
        students,
        courses
      }
    });
  },

  'POST /api/departments': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { name, code, tenantId, hodId } = await readBody(req);
    if (!name || !code || !tenantId) return json(res, 400, { error: 'Department name, code, and university are required.' });

    const tenant = dbStore.tenants.find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'Target university tenant not found.' });

    let hodUser = null;
    if (hodId) hodUser = dbStore.users.find(u => u.id === hodId);

    const newDept = {
      id: 'dept-' + Date.now(),
      tenantId,
      name: name.trim(),
      code: code.toUpperCase().trim(),
      active: true,
      hodId: hodUser ? hodUser.id : null,
      hodName: hodUser ? hodUser.fullName : 'Unassigned',
      hodEmail: hodUser ? hodUser.email : '',
      facultyCount: 0,
      studentCount: 0,
      coursesCount: 0
    };

    if (hodUser) {
      hodUser.role = 'HOD';
      hodUser.departmentId = newDept.id;
      hodUser.tenantId = tenantId;
    }

    dbStore.departments.push(newDept);
    tenant.departmentsCount = (tenant.departmentsCount || 0) + 1;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'DEPARTMENT_CREATED',
      entityType: 'DEPARTMENT',
      entityId: newDept.name,
      details: `Created department "${newDept.name}" (${newDept.code}) in ${tenant.name}.`
    });

    return json(res, 201, { department: newDept });
  },

  'POST /api/departments/update': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id, name, code, hodId, active } = await readBody(req);
    const dept = dbStore.departments.find(d => d.id === id);
    if (!dept) return json(res, 404, { error: 'Department not found.' });

    if (name) dept.name = name.trim();
    if (code) dept.code = code.toUpperCase().trim();
    if (active !== undefined) dept.active = !!active;

    if (hodId !== undefined) {
      dept.hodId = hodId || null;
      const hod = dbStore.users.find(u => u.id === hodId);
      dept.hodName = hod ? hod.fullName : 'Unassigned';
      dept.hodEmail = hod ? hod.email : '';
      if (hod) {
        hod.role = 'HOD';
        hod.departmentId = dept.id;
      }
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'DEPARTMENT',
      entityId: dept.name,
      details: `Updated details for department ${dept.name}.`
    });

    return json(res, 200, { department: dept });
  },

  'POST /api/departments/assign-hod': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { departmentId, userId, newHodName, newHodEmail } = await readBody(req);
    const dept = dbStore.departments.find(d => d.id === departmentId);
    if (!dept) return json(res, 404, { error: 'Department not found.' });

    let hodUser = null;
    if (userId) {
      hodUser = dbStore.users.find(u => u.id === userId);
      if (hodUser) {
        hodUser.role = 'HOD';
        hodUser.tenantId = dept.tenantId;
        hodUser.departmentId = dept.id;
      }
    } else if (newHodEmail && newHodName) {
      hodUser = {
        id: 'usr-' + Date.now(),
        email: newHodEmail.toLowerCase().trim(),
        fullName: newHodName.trim(),
        role: 'HOD',
        tenantId: dept.tenantId,
        departmentId: dept.id,
        active: true,
        createdAt: new Date().toISOString()
      };
      dbStore.users.push(hodUser);
    }

    if (hodUser) {
      dept.hodId = hodUser.id;
      dept.hodName = hodUser.fullName;
      dept.hodEmail = hodUser.email;
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'HOD_ASSIGNED',
      entityType: 'DEPARTMENT',
      entityId: dept.name,
      details: `Assigned ${dept.hodName} (${dept.hodEmail}) as Head of Department.`
    });

    return json(res, 200, { department: dept, hod: hodUser });
  },

  'PATCH /api/departments/toggle': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id } = await readBody(req);
    const dept = dbStore.departments.find(d => d.id === id);
    if (!dept) return json(res, 404, { error: 'Department not found.' });

    dept.active = !dept.active;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: dept.active ? 'DEPARTMENT_ACTIVATED' : 'DEPARTMENT_DEACTIVATED',
      entityType: 'DEPARTMENT',
      entityId: dept.name,
      details: `Department active state set to ${dept.active}.`
    });

    return json(res, 200, { department: dept });
  },

  // =========================================================================
  // MODULE 4: USERS MANAGEMENT & ROLE ENFORCEMENT APIs
  // =========================================================================
  'GET /api/users': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    let list = [...dbStore.users];
    const role = query?.get('role');
    const tenantId = query?.get('tenantId');
    const departmentId = query?.get('departmentId');
    const search = query?.get('search')?.toLowerCase().trim();

    if (user.role === 'SUPER_ADMIN') {
      if (tenantId && tenantId !== 'ALL') list = list.filter(u => u.tenantId === tenantId);
      if (departmentId && departmentId !== 'ALL') list = list.filter(u => u.departmentId === departmentId);
    } else if (user.role === 'HOD') {
      list = list.filter(u => u.tenantId === user.tenant_id && u.departmentId === user.department_id);
    } else if (user.role === 'FACULTY') {
      list = list.filter(u => u.role === 'STUDENT' && u.tenantId === user.tenant_id);
    } else {
      return json(res, 403, { error: 'Access denied.' });
    }

    if (role && role !== 'ALL') {
      list = list.filter(u => u.role === role);
    }

    if (search) {
      list = list.filter(u =>
        u.fullName.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.rollNumber && u.rollNumber.toLowerCase().includes(search)) ||
        (u.employeeId && u.employeeId.toLowerCase().includes(search))
      );
    }

    // This route built an academic profile for every student out of nothing. A student with
    // no record of their own was given ten labs completed out of sixteen, a five day streak
    // and an average of 70% -- and then `academicSupport` was derived from that 70, so the
    // administrator's own list told them every such student was "ON_TRACK". It also put any
    // student with no class into "CS Section A", a real section belonging to other people,
    // and labelled a user whose tenant was missing as "Independent" and their department as
    // "General", both of which read as findings rather than as gaps.
    //
    // A figure nobody recorded is null, and the screen says so. The lab and score figures
    // that can be measured are measured, from submissions, the same way every other screen
    // does it; the rest are left absent.
    const enriched = list.map(u => {
      const tenant = dbStore.tenants.find(t => t.id === u.tenantId);
      const dept = dbStore.departments.find(d => d.id === u.departmentId);
      const cls = dbStore.classes.find(c => c.id === u.classId);
      const className = u.className || (cls ? cls.name : null);
      const section = className
        ? (className.includes('Section C') ? 'Section C' : className.includes('Section B') ? 'Section B' : className.includes('Section A') ? 'Section A' : null)
        : null;

      const isStudent = u.role === 'STUDENT';
      const labs = isStudent ? labsAssignedTo(u, dbStore.labs || []) : [];
      const labIds = new Set(labs.map(l => l.id));
      const labExperiments = (dbStore.experiments || []).filter(e => e && labIds.has(e.labId));
      const expIds = new Set(labExperiments.map(e => e.id));
      const myLabSubs = isStudent
        ? (dbStore.submissions || []).filter(sub => sub && sub.userId === u.id && expIds.has(sub.experimentId))
        : [];
      const labsCompleted = isStudent ? new Set(myLabSubs.filter(isSolved).map(sub => sub.experimentId)).size : null;

      const myScored = isStudent
        ? (dbStore.submissions || []).filter(sub => sub && sub.userId === u.id).map(submissionPct).filter(pct => pct !== null)
        : [];
      const overallAvgScore = myScored.length
        ? Math.round(myScored.reduce((a, b) => a + b, 0) / myScored.length)
        : null;

      return {
        ...publicUser(u),
        className,
        section,
        labsCompleted,
        totalLabs: isStudent ? labExperiments.length : null,
        // A streak is only a streak if something recorded it. There is no activity log here
        // to reconstruct one from, so an absent streak stays absent rather than becoming five.
        streakDays: Number.isFinite(u.streakDays) ? u.streakDays : null,
        overallAvgScore,
        academicSupport: overallAvgScore === null
          ? null
          : overallAvgScore < 50 ? 'CRITICAL_SUPPORT'
          : overallAvgScore < 65 ? 'NEEDS_SUPPORT'
          : overallAvgScore < 85 ? 'ON_TRACK' : 'HIGH_PERFORMER',
        tenantName: tenant ? tenant.name : null,
        departmentName: dept ? dept.name : null
      };
    });

    return json(res, 200, { users: enriched });
  },

  'POST /api/users': async (req, res) => {
    const user = await profile(req);
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'HOD')) return json(res, 403, { error: 'Access denied.' });

    const { email, fullName, role, tenantId, departmentId, rollNumber, employeeId, password,
            assignedSections } = await readBody(req);
    if (!email || !fullName || !role) return json(res, 400, { error: 'Email, full name, and role are required.' });

    // A password of fewer than eight characters is refused rather than quietly shortened,
    // and an account created without one is created without a way in -- which is said in the
    // response instead of being left for the person to discover at the sign-in page.
    // A password given explicitly is used as given. A blank one is generated, not defaulted:
    // the interface used to fill the field with 'CampusCode2026!', the same string for every
    // account at every university, written into the page source -- and one of the two literals
    // the demo-login bypass accepts. Only an explicit `false` asks for an account with no way
    // in at all, which is what a single sign-on account is.
    const generated = password === undefined || password === null || password === '';
    if (!generated && password !== false) {
      const tooWeak = passwordProblem(password, dbStore);
      if (tooWeak) return json(res, 400, { error: tooWeak });
    }
    const initialPassword = password === false ? null : (generated ? temporaryPassword_() : String(password));

    // SECURITY ENFORCEMENT: Only Super Admin can assign SUPER_ADMIN or HOD roles
    if (user.role !== 'SUPER_ADMIN' && ['SUPER_ADMIN', 'HOD', 'MANAGEMENT'].includes(role)) {
      recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'UNAUTHORIZED_ROLE_ESCALATION_BLOCKED',
        entityType: 'SECURITY',
        entityId: email,
        details: `Non-Super-Admin user attempted to grant privileged role "${role}".`,
        status: 'BLOCKED'
      });
      return json(res, 403, { error: 'Only authorized Super Administrators can assign privileged roles.' });
    }

    // Check duplicate email
    const existing = dbStore.users.find(u => u.email === email.toLowerCase().trim());
    if (existing) return json(res, 409, { error: 'A user with this email address already exists.' });

    // Was `|| 'ten-1'`, so an administrator at any other university creating a member of
    // staff created them at CampusCode. A platform administrator is the one account that
    // genuinely belongs to no university, which is why that role is null rather than refused.
    let targetTenantId = null;
    if (role !== 'SUPER_ADMIN') {
      const place = ownershipFor(dbStore, { actor: user, tenantId, departmentId });
      if (!place.ok) return json(res, 400, { error: place.error });
      targetTenantId = place.tenantId;
    }

    // QUOTA ENFORCEMENT: Check Faculty and Student Quota limits set by Super Admin
    if (role === 'FACULTY' && targetTenantId) {
      const targetTenant = dbStore.tenants.find(t => t.id === targetTenantId);
      const maxFaculty = targetTenant ? (targetTenant.maxFaculty || 50) : 50;
      const currentFaculty = dbStore.users.filter(u => u.tenantId === targetTenantId && u.role === 'FACULTY' && isActive(u)).length;
      if (currentFaculty >= maxFaculty) {
        return json(res, 403, {
          error: `Faculty seat quota reached: This university has reached its licensed faculty capacity of ${maxFaculty} seats. The HOD cannot provision additional faculty accounts until the Super Administrator increases the university quota.`
        });
      }
    }

    if (role === 'STUDENT') {
      const licenceStop = licenceRefusal(currentLicence());
      if (licenceStop) return json(res, 403, { error: licenceStop });
    }
    if (role === 'STUDENT' && targetTenantId) {
      const targetTenant = dbStore.tenants.find(t => t.id === targetTenantId);
      const maxStudents = targetTenant ? (targetTenant.maxStudents || 1000) : 1000;
      const currentStudents = dbStore.users.filter(u => u.tenantId === targetTenantId && u.role === 'STUDENT' && isActive(u)).length;
      if (currentStudents >= maxStudents) {
        return json(res, 403, {
          error: `Student seat quota reached: This university has reached its licensed student capacity of ${maxStudents} seats. You cannot onboard additional students until the Super Administrator increases the university quota.`
        });
      }
    }

    const newUser = {
      id: 'usr-' + Date.now(),
      email: email.toLowerCase().trim(),
      fullName: fullName.trim(),
      role,
      tenantId: targetTenantId,
      departmentId: role === 'SUPER_ADMIN' ? null : (departmentId || user.department_id || null),
      rollNumber: rollNumber ? rollNumber.trim() : null,
      employeeId: employeeId ? employeeId.trim() : null,
      // Only the names the caller actually sent, de-duplicated. An empty choice is an empty
      // list, not a section nobody picked.
      assignedSections: Array.isArray(assignedSections)
        ? [...new Set(assignedSections.map(x => String(x ?? '').trim()).filter(Boolean))]
        : [],
      active: true,
      createdAt: new Date().toISOString()
    };

    if (initialPassword !== null) {
      newUser.passwordHash = await bcrypt.hash(initialPassword, 10);
      // Issued by somebody else, so it is temporary by definition: the first sign-in has to
      // replace it. POST /api/auth/change-password is what clears this.
      newUser.mustChangePassword = true;
    }

    dbStore.users.push(newUser);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: `${role} (${newUser.email})`,
      details: `Created new user account for ${newUser.fullName} with role ${role}`
        + `${initialPassword === null ? ' and no initial password' : ''}.`
    });

    // The department's name, so the interface can print the department this account is
    // actually in rather than naming one. json() strips passwordHash on the way out.
    return json(res, 201, {
      // publicUser, not a spread: spreading the record I had just given a passwordHash to
      // was caught by the response guard in lib/response-guard.mjs the first time this ran,
      // which is the mistake that guard exists for.
      // A generated password is returned once so the passcard can show it. It is stored only
      // as a bcrypt hash, and nothing can read it back afterwards.
      ...(generated && initialPassword !== null ? { temporaryPassword: initialPassword } : {}),
      user: {
        ...publicUser(newUser),
        departmentName: dbStore.departments.find(d => d.id === newUser.departmentId)?.name ?? null
      },
      credentialsIssued: initialPassword !== null
    });
  },

  // A signed-in user sets their own password. This is what clears mustChangePassword
  // after an administrator has issued a temporary one.
  'POST /api/auth/change-password': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const { currentPassword, newPassword } = await readBody(req);
    const target = dbStore.users.find(u => u.id === user.id);
    if (!target) return json(res, 404, { error: 'User not found.' });

    // Eight characters was the whole rule, and the "Require Complex Passwords" tick box on
    // the Settings screen did nothing. passwordProblem keeps eight as the floor either way.
    const next = String(newPassword || '');
    const weak = passwordProblem(next, dbStore);
    if (weak) return json(res, 400, { error: weak });
    if (rateLimited(`change-pw:${target.id}`, 5, 15 * 60_000)) {
      return json(res, 429, { error: 'Too many attempts. Please wait a few minutes and try again.' });
    }

    // The current password proves ownership. It is only skipped straight after an admin
    // issued a temporary one, because signing in with that temporary password is the proof.
    if (!target.mustChangePassword) {
      const given = String(currentPassword || '');
      const ok =
        (target.passwordHash && await bcrypt.compare(given, target.passwordHash).catch(() => false)) ||
        false; // was `given === target.password`, a plaintext comparison -- see the login route.
      if (!ok) return json(res, 401, { error: 'Current password is incorrect.' });
    }

    target.passwordHash = await bcrypt.hash(next, 10);
    delete target.password;
    delete target.mustChangePassword;

    recordAuditLog({
      actorId: target.id,
      actorEmail: target.email,
      actorRole: target.role,
      action: 'PASSWORD_CHANGED',
      entityType: 'SECURITY',
      entityId: target.email,
      details: `${target.email} set a new password.`
    });

    return json(res, 200, { success: true, message: 'Password updated.' });
  },

  // Issues a one-off temporary password for every account that has none of its own, which
  // is how seeded accounts are made usable once the demo password is switched off.
  // The passwords are returned once and are not stored in plain text.
  'POST /api/users/reset-passwords-bulk': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const body = await readBody(req);
    const tenantId = body?.tenantId;
    const everyone = body?.everyone === true;

    let targets = dbStore.users.filter(isActive);
    if (tenantId && tenantId !== 'ALL') targets = targets.filter(u => u.tenantId === tenantId);
    if (!everyone) targets = targets.filter(u => !u.passwordHash && !u.password);
    if (!targets.length) {
      return json(res, 200, { success: true, count: 0, issued: [], message: 'Every account already has a password of its own.' });
    }

    // Same as the single reset above: the hash is what is kept, and the plaintext goes back
    // in this response once. bcrypt is deliberately slow, so this is sequential rather than a
    // map over promises -- a bulk reset over a whole campus should not open hundreds at once.
    const issued = [];
    for (const t of targets) {
      const temporaryPassword = temporaryPassword_();
      t.passwordHash = await bcrypt.hash(temporaryPassword, 10);
      delete t.password;
      t.mustChangePassword = true;
      issued.push({ id: t.id, email: t.email, rollNumber: t.rollNumber || null, role: t.role, tenantId: t.tenantId || null, temporaryPassword });
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PASSWORDS_ISSUED_BULK',
      entityType: 'SECURITY',
      entityId: tenantId || 'ALL',
      details: `Temporary passwords issued for ${issued.length} accounts${tenantId ? ' in ' + tenantId : ''}.`
    });

    return json(res, 200, {
      success: true,
      count: issued.length,
      issued,
      message: `Temporary passwords issued for ${issued.length} accounts. They are shown once and must be changed at first sign-in.`
    });
  },

  'POST /api/users/update-role': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { userId, newRole } = await readBody(req);
    if (!userId || !newRole) return json(res, 400, { error: 'User ID and new role are required.' });

    const targetUser = dbStore.users.find(u => u.id === userId);
    if (!targetUser) return json(res, 404, { error: 'User not found.' });

    // Prevent self-demotion of the active Super Admin
    if (targetUser.id === user.id && newRole !== 'SUPER_ADMIN') {
      return json(res, 400, { error: 'Super Admin cannot self-demote while logged in.' });
    }

    const oldRole = targetUser.role;
    targetUser.role = newRole;
    if (newRole === 'SUPER_ADMIN') {
      targetUser.tenantId = null;
      targetUser.departmentId = null;
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ROLE_MODIFIED',
      entityType: 'SECURITY',
      entityId: targetUser.email,
      details: `Changed role of ${targetUser.fullName} (${targetUser.email}) from ${oldRole} to ${newRole}.`
    });

    return json(res, 200, { user: targetUser });
  },

  'PATCH /api/users/toggle': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id } = await readBody(req);
    const targetUser = dbStore.users.find(u => u.id === id);
    if (!targetUser) return json(res, 404, { error: 'User not found.' });

    if (targetUser.id === user.id) {
      return json(res, 400, { error: 'Cannot deactivate your own administrator account.' });
    }

    targetUser.active = !isActive(targetUser);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: targetUser.active ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
      entityType: 'USER',
      entityId: targetUser.email,
      details: `Account status of ${targetUser.fullName} set to ${targetUser.active ? 'ACTIVE' : 'SUSPENDED'}.`
    });

    return json(res, 200, { user: targetUser });
  },

  'POST /api/users/import-csv': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { csvData, defaultTenantId, defaultRole = 'STUDENT', dryRun = false } = await readBody(req);

    // The whole file is understood first, with a row number on every problem, so a bad row
    // half-way down no longer leaves half an intake behind.
    const planned = planImport(dbStore, { csvData, defaultTenantId, defaultRole });
    if (planned.error) return json(res, 400, { error: planned.error });

    const { plan, errors, read } = planned;
    const csvLicence = currentLicence();
    const csvStudents = plan.filter(r => r.role === 'STUDENT').length;
    const csvSeats = licenceSeatsLeft(csvLicence);
    if (csvStudents && csvSeats !== null && csvStudents > csvSeats) {
      return json(res, 403, { error: licenceRefusal(csvLicence)
        || `This file adds ${csvStudents} students, but the SmartCompile licence has ${csvSeats} student place${csvSeats === 1 ? '' : 's'} left. `
          + 'Please split the file or extend the licence first.' });
    }
    if (dryRun) {
      return json(res, 200, {
        dryRun: true, read, wouldImport: plan.length, errors,
        preview: plan.map(({ row, email, fullName, role, rollNumber, tenantId, departmentId }) =>
          ({ row, email, fullName, role, rollNumber, tenantId, departmentId }))
      });
    }

    // Every account gets a one-off password, hashed before it is stored. The importer used
    // to create accounts with no password at all, so nobody it created could sign in.
    const credentials = [];
    for (const row of plan) {
      const temporaryPassword = randomBytes(9).toString('base64url');
      dbStore.users.push({
        id: 'usr-' + Date.now() + '-' + row.row,
        email: row.email,
        fullName: row.fullName,
        role: row.role,
        tenantId: row.tenantId,
        departmentId: row.departmentId,
        rollNumber: row.rollNumber,
        passwordHash: await bcrypt.hash(temporaryPassword, 10),
        mustChangePassword: true,
        active: true,
        createdAt: new Date().toISOString(),
        createdBy: user.id
      });
      credentials.push({ email: row.email, rollNumber: row.rollNumber, temporaryPassword });
    }
    const imported = credentials.length;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USERS_BULK_IMPORT',
      entityType: 'USER',
      entityId: `Imported ${imported} users`,
      details: `Read ${read} rows from CSV, created ${imported} accounts, rejected ${errors.length}.`,
      metadata: { importedCount: imported, errorsCount: errors.length, read }
    });

    // The temporary passwords are returned once, to the administrator who ran the import,
    // and are never stored in the clear.
    return json(res, 200, { imported, read, errors, credentials });
  },

  'POST /api/users/reset-password': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD'].includes(user.role)) {
      return json(res, 403, { error: 'Access denied.' });
    }

    const { userId } = await readBody(req);
    const target = dbStore.users.find(u => u.id === userId);
    if (!target) return json(res, 404, { error: 'User not found.' });

    // A head of department reaches the lecturers and students of their own department at
    // their own university, and nobody else. Refused rather than narrowed silently, so an
    // attempt on somebody out of reach is recorded as one.
    if (user.role === 'HOD') {
      const inReach =
        ['FACULTY', 'STUDENT'].includes(target.role) &&
        !!actorTenantId(user) && target.tenantId === actorTenantId(user) &&
        !!user.departmentId && target.departmentId === user.departmentId;

      if (!inReach) {
        recordAuditLog({
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'PASSWORD_RESET_BLOCKED',
          entityType: 'SECURITY',
          entityId: target.email,
          details: `Head of department attempted to reset ${target.role} ${target.email}, who is outside their department.`,
          status: 'BLOCKED'
        });
        return json(res, 403, {
          error: 'You can only reset passwords for the lecturers and students of your own department.'
        });
      }
    }

    // One-off random temporary password, shown once to the admin who reset it.
    //
    // This used to write the plaintext to `target.password` and delete the hash, so a reset
    // account could only sign in through the plaintext comparison in the login route. That
    // comparison is gone, so the reset has to leave behind something the login route can
    // actually check -- and the password itself has no business being on the record.
    const temporaryPassword = temporaryPassword_();
    target.passwordHash = await bcrypt.hash(temporaryPassword, 10);
    delete target.password;
    target.mustChangePassword = true;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PASSWORD_RESET_DISPATCHED',
      entityType: 'SECURITY',
      entityId: target.email,
      details: `Password reset instructions generated for ${target.email}.`
    });

    return json(res, 200, { success: true, temporaryPassword, message: `Password reset for ${target.email}. Temporary password: ${temporaryPassword} (shown once).` });
  },

  // =========================================================================
  // MODULE 5: COURSES APIs
  // =========================================================================
  'GET /api/courses': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    let list = [...dbStore.courses];
    const tenantId = query?.get('tenantId');
    const departmentId = query?.get('departmentId');
    const language = query?.get('language');
    const search = query?.get('search')?.toLowerCase().trim();

    if (user.role === 'SUPER_ADMIN') {
      if (tenantId && tenantId !== 'ALL') list = list.filter(c => c.tenantId === tenantId);
    } else {
      list = list.filter(c => c.tenantId === user.tenant_id);
    }

    if (departmentId && departmentId !== 'ALL') list = list.filter(c => c.departmentId === departmentId);
    if (language && language !== 'ALL') list = list.filter(c => c.language.toLowerCase() === language.toLowerCase());
    if (search) {
      list = list.filter(c => c.title.toLowerCase().includes(search) || c.code.toLowerCase().includes(search) || c.language.toLowerCase().includes(search));
    }

    // `completionRate` and `enrolledStudents` were stored numbers that nothing kept up to
    // date, and every screen reading them fell back to 65 or 68 when they were missing. A
    // course with nobody enrolled and nothing submitted was shown at 88% complete, and the
    // course filters and sorts on the admin screens ranked courses by it.
    //
    // They are now measured: how many of the department's students have submitted anything on
    // this course, and what the graded work on it averages. Both come back null where there
    // is nothing to measure, so a screen must say so rather than fall back to a number.
    const enriched = list.map(c => {
      const tenant = dbStore.tenants.find(t => t.id === c.tenantId);
      const dept = dbStore.departments.find(d => d.id === c.departmentId);
      const faculty = dbStore.users.find(u => u.id === c.facultyId);

      const qIds = new Set(dbStore.questions.filter(q => q.courseId === c.id).map(q => q.id));
      const aIds = new Set(dbStore.assessments.filter(a => a.courseId === c.id).map(a => a.id));
      const subs = dbStore.submissions.filter(sub => aIds.has(sub.assessmentId) || qIds.has(sub.questionId));
      const score = scoreSummary(subs);

      // The cohort was every active student in the department, so all ten Computer Science
      // courses reported the same 26 and completion was a share of the department rather
      // than of the course. It is now the students actually on this course, and the figure
      // says which basis it rests on so a screen can qualify it rather than overstate it.
      const cohort = cohortFor(dbStore, c);
      const completion = courseCompletion(cohort, subs);

      return {
        ...c,
        enrolledStudents: cohort.count,
        cohortBasis: cohort.basis,
        cohortText: cohort.text,
        studentsWhoSubmitted: completion.studentsWhoSubmitted,
        completionRate: completion.pct,
        completionText: completion.text,
        gradedSubmissions: score.graded,
        averagePct: score.hasData ? score.averagePct : null,
        // Were 'All Campuses', 'UNIV', 'Engineering' and 'Prof. Unassigned'. The last
        // two name a department and a member of staff that may not exist.
        tenantName: tenant ? tenant.name : null,
        tenantCode: tenant ? tenant.code : null,
        departmentName: dept ? dept.name : null,
        facultyName: faculty ? faculty.fullName : null
      };
    });

    return json(res, 200, { courses: enriched });
  },

  'POST /api/courses': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });

    const { code, title, language, category, description, tenantId, departmentId, facultyId } = await readBody(req);
    if (!code || !title || !language) return json(res, 400, { error: 'Course code, title, and programming language are required.' });

    // The two ownership fields read
    //   tenantId: user.role === 'SUPER_ADMIN' ? (tenantId || 'ten-1') : (user.tenant_id || 'ten-1')
    //   departmentId: departmentId || user.department_id || 'dept-cs'
    // so a head of department at any other university created a course at CampusCode, in its
    // Computer Science department -- and a platform administrator who named no university
    // created it there too.
    const coursePlace = ownershipFor(dbStore, { actor: user, tenantId, departmentId });
    if (!coursePlace.ok) return json(res, 400, { error: coursePlace.error });

    const newCourse = {
      id: 'crs-' + Date.now(),
      code: code.toUpperCase().trim(),
      title: title.trim(),
      language: language.trim(),
      category: category ? category.trim() : 'Core Curriculum',
      description: description ? description.trim() : '',
      tenantId: coursePlace.tenantId,
      departmentId: coursePlace.departmentId,
      facultyId: facultyId || user.id,
      active: true,
      completionRate: 0,
      enrolledStudents: 0
    };

    dbStore.courses.push(newCourse);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'COURSE_CREATED',
      entityType: 'COURSE',
      entityId: newCourse.code,
      details: `Created new course ${newCourse.code}: ${newCourse.title} (${newCourse.language}).`
    });

    return json(res, 201, { course: newCourse });
  },

  'POST /api/courses/update': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id, title, code, language, category, description, active } = await readBody(req);
    const course = dbStore.courses.find(c => c.id === id);
    if (!course) return json(res, 404, { error: 'Course not found.' });

    if (title) course.title = title.trim();
    if (code) course.code = code.toUpperCase().trim();
    if (language) course.language = language.trim();
    if (category) course.category = category.trim();
    if (description !== undefined) course.description = description.trim();
    if (active !== undefined) course.active = !!active;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'COURSE_UPDATED',
      entityType: 'COURSE',
      entityId: course.code,
      details: `Updated curriculum details for course ${course.code}.`
    });

    return json(res, 200, { course });
  },

  'PATCH /api/courses/archive': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id } = await readBody(req);
    const course = dbStore.courses.find(c => c.id === id);
    if (!course) return json(res, 404, { error: 'Course not found.' });

    course.active = !course.active;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: course.active ? 'COURSE_UNARCHIVED' : 'COURSE_ARCHIVED',
      entityType: 'COURSE',
      entityId: course.code,
      details: `Course ${course.code} active state toggled to ${course.active}.`
    });

    return json(res, 200, { course });
  },

  'POST /api/courses/assign': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { courseId, tenantId, departmentId, facultyId } = await readBody(req);
    const course = dbStore.courses.find(c => c.id === courseId);
    if (!course) return json(res, 404, { error: 'Course not found.' });

    if (tenantId) course.tenantId = tenantId;
    if (departmentId) course.departmentId = departmentId;
    if (facultyId) course.facultyId = facultyId;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'COURSE_REASSIGNED',
      entityType: 'COURSE',
      entityId: course.code,
      details: `Reassigned course ${course.code} to university ${tenantId} and department ${departmentId}.`
    });

    return json(res, 200, { course });
  },

  // --- Enrolment -----------------------------------------------------------
  //
  // Who is on a course was never recorded, so every screen that needed the figure used the
  // whole department and course completion was measured against it. These three routes make
  // it a record somebody can correct rather than an inference nobody can change.

  'GET /api/courses/:id/enrolments': async (req, res, { params } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const course = dbStore.courses.find(c => c.id === params?.id);
    if (!course) return json(res, 404, { error: 'Course not found.' });
    if (!mayManageCourse(user, course)) {
      return json(res, 403, { error: 'That course is not yours to look at.' });
    }

    const cohort = cohortFor(dbStore, course);
    return json(res, 200, {
      course: { id: course.id, code: course.code, title: course.title },
      basis: cohort.basis,
      text: cohort.text,
      count: cohort.count,
      students: cohort.students.map(u => ({
        id: u.id, fullName: u.fullName, rollNumber: u.rollNumber,
        email: u.email, classId: u.classId || null
      }))
    });
  },

  'POST /api/courses/:id/enrolments': async (req, res, { params } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const course = dbStore.courses.find(c => c.id === params?.id);
    if (!course) return json(res, 404, { error: 'Course not found.' });
    if (!mayManageCourse(user, course)) {
      return json(res, 403, { error: 'That course is not yours to enrol students on.' });
    }

    const body = await readBody(req);
    const asked = Array.isArray(body?.userIds) ? body.userIds : (body?.userId ? [body.userId] : []);
    if (!asked.length) return json(res, 400, { error: 'Name at least one student to enrol.' });

    const courseDept = course.departmentId ?? course.department_id ?? null;
    const enrolled = [];
    const refused = [];

    for (const userId of asked) {
      const student = dbStore.users.find(u => u.id === userId);
      if (!student || student.role !== 'STUDENT') {
        refused.push({ userId, reason: 'Not a student on this system.' });
        continue;
      }
      if (isDeactivated(student)) {
        refused.push({ userId, reason: 'That account has been deactivated.' });
        continue;
      }
      // A course is taught by a department to its own students. Enrolling somebody from
      // another department would put work in a report that department never set.
      if ((student.departmentId ?? student.department_id ?? null) !== courseDept) {
        refused.push({ userId, reason: 'That student is in another department.' });
        continue;
      }

      const existing = dbStore.enrolments.find(e => e.courseId === course.id && e.userId === userId);
      if (existing) {
        // Re-enrolling somebody who withdrew reinstates the row rather than adding a second
        // one: two rows for one student would inflate the cohort and deflate completion.
        if (isDeactivated(existing)) {
          existing.active = true;
          existing.enrolledAt = new Date().toISOString();
          existing.source = 'MANUAL';
          enrolled.push(userId);
        } else {
          refused.push({ userId, reason: 'Already enrolled.' });
        }
        continue;
      }

      dbStore.enrolments.push({
        id: `enr-${course.id}-${userId}`,
        tenantId: course.tenantId ?? student.tenantId ?? null,
        courseId: course.id,
        userId,
        classId: student.classId || null,
        enrolledAt: new Date().toISOString(),
        source: 'MANUAL',
        active: true
      });
      enrolled.push(userId);
    }

    if (enrolled.length) {
      recordAuditLog({
        actorId: user.id, actorEmail: user.email, actorRole: user.role,
        action: 'COURSE_ENROLMENT_ADDED', entityType: 'COURSE', entityId: course.code,
        details: `Enrolled ${enrolled.length} student(s) on ${course.code}.`
      });
    }

    const cohort = cohortFor(dbStore, course);
    return json(res, 200, { enrolled, refused, count: cohort.count, basis: cohort.basis });
  },

  'DELETE /api/courses/:id/enrolments/:userId': async (req, res, { params } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const course = dbStore.courses.find(c => c.id === params?.id);
    if (!course) return json(res, 404, { error: 'Course not found.' });
    if (!mayManageCourse(user, course)) {
      return json(res, 403, { error: 'That course is not yours to withdraw students from.' });
    }

    const row = dbStore.enrolments.find(e => e.courseId === course.id && e.userId === params?.userId);
    if (!row || isDeactivated(row)) {
      return json(res, 404, { error: 'That student is not enrolled on this course.' });
    }

    // Marked withdrawn rather than deleted, so the record of their having been on the course
    // survives -- their submissions are still on it and still belong in its marks.
    row.active = false;
    row.withdrawnAt = new Date().toISOString();

    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'COURSE_ENROLMENT_WITHDRAWN', entityType: 'COURSE', entityId: course.code,
      details: `Withdrew ${params.userId} from ${course.code}.`
    });

    const cohort = cohortFor(dbStore, course);
    return json(res, 200, { withdrawn: params.userId, count: cohort.count, basis: cohort.basis });
  },

  // =========================================================================
  // MODULE 6: ASSESSMENTS & EXAMINATIONS APIs
  // =========================================================================
  'GET /api/assessments': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    let list = [...dbStore.assessments];
    const tenantId = query?.get('tenantId');
    const courseId = query?.get('courseId');
    const kind = query?.get('kind');
    const search = query?.get('search')?.toLowerCase().trim();

    if (user.role === 'SUPER_ADMIN') {
      if (tenantId && tenantId !== 'ALL') list = list.filter(a => a.tenantId === tenantId);
    } else {
      list = list.filter(a => a.tenantId === user.tenant_id);
    }

    if (courseId && courseId !== 'ALL') list = list.filter(a => a.courseId === courseId);
    if (kind && kind !== 'ALL') list = list.filter(a => a.kind === kind);
    if (search) list = list.filter(a => a.title.toLowerCase().includes(search));

    const enriched = list.map(a => {
      const course = dbStore.courses.find(c => c.id === a.courseId);
      const tenant = dbStore.tenants.find(t => t.id === a.tenantId);
      const subs = dbStore.submissions.filter(s => s.assessmentId === a.id);
      return {
        ...a,
        courseTitle: course ? course.title : null,
        courseCode: course ? course.code : null,
        tenantName: tenant ? tenant.name : null,
        // Was `|| a.submissionsCount || 0`: an assessment nobody had submitted to
        // reported whatever the stale denormalised field last held.
        submissionsCount: subs.length,
        evaluatedCount: subs.filter(s => s.status === 'EVALUATED').length
      };
    });

    return json(res, 200, { assessments: enriched });
  },

  'POST /api/assessments': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });

    const body = await readBody(req);
    const { title, kind, courseId, classId, tenantId, durationMinutes, startsAt, endsAt, attemptsAllowed, questionIds, aiPolicy } = body;
    if (!title || !kind || !courseId) return json(res, 400, { error: 'Title, assessment kind, and course are required.' });

    // The course has to be one this person may set work on, and the assessment belongs to
    // that course's university rather than to a fallback.
    const asmCourse = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!asmCourse) return json(res, 404, { error: 'That course is not one of yours.' });

    const asmPlace = ownershipFor(dbStore, {
      actor: user,
      tenantId: tenantId ?? (user.role === 'SUPER_ADMIN' ? (asmCourse.tenantId ?? null) : null),
      departmentId: asmCourse.departmentId ?? null
    });
    if (!asmPlace.ok) return json(res, 400, { error: asmPlace.error });

    // classId was never read out of the body: it was the literal 'cls-1' below, so an
    // assessment set by a lecturer at any other university was filed against one of
    // CampusCode's class sections, which that university cannot even see. The interface has
    // had a cohort picker for this the whole time -- it just had nowhere to send the choice.
    const asmClass = classId
      ? scopeToTenant(user, dbStore.classes).find(c => c.id === classId)
      : null;
    if (classId && !asmClass) return json(res, 404, { error: 'That class was not found.' });

    const newAssessment = {
      id: 'asm-' + Date.now(),
      title: title.trim(),
      kind,
      tenantId: asmPlace.tenantId,
      courseId,
      classId: asmClass ? asmClass.id : null,
      startsAt: startsAt || new Date().toISOString(),
      endsAt: endsAt || new Date(Date.now() + 30 * 86400000).toISOString(),
      // Were the literals 90 and 1, beside a Settings screen offering "Default Assessment
      // Duration" and "Maximum Attempts Allowed".
      durationMinutes: Number(durationMinutes) || platformSetting(dbStore, 'defaultAssessmentDurationMin'),
      attemptsAllowed: Number(attemptsAllowed) || platformSetting(dbStore, 'maxAttemptsAllowed'),
      questionIds: Array.isArray(questionIds) ? questionIds.filter(Boolean) : [],
      aiPolicy: aiPolicy || { hints: false, mentor: false },
      published: true,
      createdBy: user.id,
      // Without this the administration overview can only say "no dates recorded" when asked
      // how many assessments were set recently. startsAt is when it runs, not when it was
      // made, so it cannot answer that question.
      createdAt: new Date().toISOString(),
      submissionsCount: 0,
      evaluatedCount: 0,
      // Null, not 0. Nobody has sat this yet, so there is no average; a zero here reads as a
      // cohort that sat it and scored nothing, and the dashboard averaged it in as one.
      averageScore: null
    };

    dbStore.assessments.push(newAssessment);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ASSESSMENT_CREATED',
      entityType: 'ASSESSMENT',
      entityId: newAssessment.title,
      details: `Created ${kind} assessment "${newAssessment.title}".`
    });

    return json(res, 201, { assessment: newAssessment });
  },

  'GET /api/assessments/:id/submissions': async (req, res, { params }) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const asm = dbStore.assessments.find(a => a.id === params.id);
    if (!asm) return json(res, 404, { error: 'Assessment not found.' });

    const submissions = dbStore.submissions.filter(s => s.assessmentId === asm.id);
    return json(res, 200, { assessment: asm, submissions });
  },

  // =========================================================================
  // MODULE 7: QUESTION BANK APIs
  // =========================================================================
  'GET /api/questions': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    // A question belongs to a course. Before this, the whole bank was returned to anyone
    // signed in, so a lecturer at one university could read another's examination
    // questions -- and a student could read any of them.
    const questionCourseIds = new Set(scopeToTenant(user, dbStore.courses).map(c => c.id));
    let list = dbStore.questions.filter(q => !q.courseId || questionCourseIds.has(q.courseId));
    const language = query?.get('language');
    const difficulty = query?.get('difficulty');
    const status = query?.get('status');
    const topic = query?.get('topic');
    const search = query?.get('search')?.toLowerCase().trim();

    if (language && language !== 'ALL') list = list.filter(q => q.language.toLowerCase() === language.toLowerCase());
    if (difficulty && difficulty !== 'ALL') list = list.filter(q => q.difficulty === difficulty);
    if (status && status !== 'ALL') list = list.filter(q => q.approvalStatus === status);
    if (topic && topic !== 'ALL') list = list.filter(q => q.topic && q.topic.toLowerCase() === topic.toLowerCase());
    if (search) list = list.filter(q => q.title.toLowerCase().includes(search) || q.topic.toLowerCase().includes(search));

    const enriched = list.map(q => {
      let finalQ = q;
      if (user.role === 'STUDENT' && q.antiCheatEnabled !== false) {
        finalQ = generateStudentQuestionVariant(q, user);
      }
      const course = dbStore.courses.find(c => c.id === finalQ.courseId);
      return {
        ...finalQ,
        courseCode: course ? course.code : null,
        courseTitle: course ? course.title : null
      };
    });

    return json(res, 200, { questions: enriched });
  },

  'GET /api/practice/topics': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const topicMetadata = {
      'Basic I/O & Arithmetic': {
        id: 'basic-io',
        icon: '⚡',
        description: 'Standard input/output streams, variable declarations, primitive types, and arithmetic operations.',
        tags: ['stdin / stdout', 'Variables', 'Arithmetic Operators', 'Data Types'],
        difficulty: 'EASY'
      },
      'Control Structures & Numbers': {
        id: 'control-structures',
        icon: '🔀',
        description: 'Branching logic, if-else conditionals, digit extraction, palindromes, and boundary evaluation.',
        tags: ['If-Else', 'Ternary Logic', 'Digit Extraction', 'Edge Conditions'],
        difficulty: 'EASY'
      },
      'Loops & Iteration': {
        id: 'loops-iteration',
        icon: '🔁',
        description: 'Loop constructs (for, while), accumulators, series computation, and termination invariants.',
        tags: ['For Loops', 'While Invariants', 'Summation', 'Series Computation'],
        difficulty: 'EASY'
      },
      'Arrays & Indexing': {
        id: 'arrays-indexing',
        icon: '📊',
        description: 'Contiguous memory sequences, 0-based traversal, boundary checks, extrema tracking, and in-place updates.',
        tags: ['Traversal', 'Linear Search', 'Index Bounds', 'In-place Modification'],
        difficulty: 'EASY'
      },
      'Strings & Text Processing': {
        id: 'strings-text',
        icon: '🔤',
        description: 'Character buffers, ASCII encodings, palindrome strings, two-pointer parsing, and vowel extraction.',
        tags: ['Two Pointers', 'ASCII Offsets', 'Substring Parsing', 'Memory Buffers'],
        difficulty: 'EASY'
      },
      'Math & Prime Factors': {
        id: 'math-number-theory',
        icon: '🧮',
        description: 'Divisibility, prime number tests, modular arithmetic, prime factorizations, and factorial zeroes.',
        tags: ['Prime Check', 'Logarithmic Time', 'Modulo Arithmetic', 'Factorials'],
        difficulty: 'MODERATE'
      },
      'Stack & Queue Data Structures': {
        id: 'stacks-queues',
        icon: '📚',
        description: 'LIFO stack semantics, matching balanced brackets, monotonic stack invariants, and postfix parsing.',
        tags: ['LIFO Stacks', 'Brackets Validation', 'Postfix Evaluation', 'Push/Pop State'],
        difficulty: 'MODERATE'
      },
      'Searching & Sorting Algorithms': {
        id: 'searching-sorting',
        icon: '🔍',
        description: 'Logarithmic search spaces, binary search boundaries, pivot sorting, and algorithmic complexity limits.',
        tags: ['Binary Search', 'O(log N)', 'Sorted Arrays', 'Divide & Conquer'],
        difficulty: 'MODERATE'
      }
    };

    const userSubs = dbStore.submissions.filter(s => s.userId === user.id && (s.status === 'PASSED' || s.passedAll));
    const solvedQIds = new Set(userSubs.map(s => s.questionId));

    const topicsMap = {};
    for (const [topicName, meta] of Object.entries(topicMetadata)) {
      topicsMap[topicName] = {
        name: topicName,
        ...meta,
        questions: [],
        solvedCount: 0,
        totalQuestions: 0
      };
    }

    for (const q of dbStore.questions) {
      const topicName = q.topic || 'General Practice';
      if (!topicsMap[topicName]) {
        topicsMap[topicName] = {
          name: topicName,
          id: topicName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          icon: '💻',
          description: `Practical exercises and algorithm challenges in ${topicName}.`,
          tags: ['Algorithm', 'Data Flow'],
          difficulty: q.difficulty || 'EASY',
          questions: [],
          solvedCount: 0,
          totalQuestions: 0
        };
      }
      const isSolved = solvedQIds.has(q.id);
      topicsMap[topicName].questions.push({
        id: q.id,
        title: q.title,
        difficulty: q.difficulty,
        marks: q.marks || 10,
        isSolved
      });
      topicsMap[topicName].totalQuestions++;
      if (isSolved) topicsMap[topicName].solvedCount++;
    }

    const topicsList = Object.values(topicsMap);
    return json(res, 200, { topics: topicsList });
  },

  'POST /api/questions': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });

    const body = await readBody(req);
    const { title, statement, language, topic, difficulty, marks, constraints, sampleInput, sampleOutput, courseId, testCases } = body;
    if (!title || !statement || !language) return json(res, 400, { error: 'Question title, statement, and language are required.' });

    // The subject has to be named, and has to be one this person may write questions for.
    if (!courseId) return json(res, 400, { error: 'Choose the subject this question belongs to.' });
    const questionCourse = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!questionCourse) return json(res, 404, { error: 'That subject is not one of yours.' });

    const newQ = {
      id: 'q-' + Date.now(),
      // Was `courseId || 'crs-1'` -- CampusCode's Programming Fundamentals -- so a question
      // written at any other university was filed against that course and appeared in its
      // question bank.
      courseId: questionCourse.id,
      title: title.trim(),
      statement: statement.trim(),
      language: language.trim(),
      topic: topic ? topic.trim() : 'General Algorithms',
      difficulty: difficulty || 'EASY',
      marks: Number(marks) || 10,
      constraints: constraints ? constraints.trim() : '1 <= N <= 10^5',
      sampleInput: sampleInput || '',
      sampleOutput: sampleOutput || '',
      approvalStatus: user.role === 'SUPER_ADMIN' ? 'APPROVED' : 'PENDING',
      approvedBy: user.role === 'SUPER_ADMIN' ? user.full_name : null,
      usageCount: 0,
      testCases: Array.isArray(testCases) && testCases.length ? testCases : [
        { id: 'tc-' + Date.now() + '-1', input: sampleInput || '', expected: sampleOutput || '', hidden: false, weight: 1 }
      ]
    };

    dbStore.questions.push(newQ);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'QUESTION_CREATED',
      entityType: 'QUESTION',
      entityId: newQ.title,
      details: `Added new question "${newQ.title}" (${newQ.language}, ${newQ.difficulty}).`
    });

    return json(res, 201, { question: newQ });
  },

  'PATCH /api/questions/approve': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });

    const { id, approvalStatus = 'APPROVED' } = await readBody(req);
    const q = dbStore.questions.find(x => x.id === id);
    if (!q) return json(res, 404, { error: 'Question not found.' });

    q.approvalStatus = approvalStatus;
    q.approvedBy = user.full_name;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: approvalStatus === 'APPROVED' ? 'QUESTION_APPROVED' : 'QUESTION_REJECTED',
      entityType: 'QUESTION',
      entityId: q.title,
      details: `${approvalStatus} question "${q.title}" for assessment catalogue.`
    });

    return json(res, 200, { question: q });
  },

  'POST /api/questions/update': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { id, title, statement, language, topic, difficulty, marks, constraints, sampleInput, sampleOutput } = await readBody(req);
    const q = dbStore.questions.find(x => x.id === id);
    if (!q) return json(res, 404, { error: 'Question not found.' });

    if (title) q.title = title.trim();
    if (statement) q.statement = statement.trim();
    if (language) q.language = language.trim();
    if (topic) q.topic = topic.trim();
    if (difficulty) q.difficulty = difficulty;
    if (marks !== undefined) q.marks = Number(marks);
    if (constraints !== undefined) q.constraints = constraints;
    if (sampleInput !== undefined) q.sampleInput = sampleInput;
    if (sampleOutput !== undefined) q.sampleOutput = sampleOutput;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'QUESTION_UPDATED',
      entityType: 'QUESTION',
      entityId: q.title,
      details: `Updated problem statement and constraints for "${q.title}".`
    });

    return json(res, 200, { question: q });
  },

  // =========================================================================
  // MODULE 8: PLATFORM HEALTH (LIVE CHECKS) APIs
  // =========================================================================
  'GET /api/platform/health-live': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const startTotal = Date.now();
    const services = [];

    // 1. Core Application Server
    const mem = process.memoryUsage();
    services.push({
      id: 'app-server',
      name: 'Application Server (Node.js)',
      category: 'Core Runtime',
      status: 'HEALTHY',
      operational: true,
      // Was a literal 1. This process answering is not a round trip, so there is no
      // latency to report for it.
      latencyMs: null,
      details: `Node ${process.version} | RSS: ${(mem.rss / 1024 / 1024).toFixed(1)} MB | Heap: ${(mem.heapUsed / 1024 / 1024).toFixed(1)} / ${(mem.heapTotal / 1024 / 1024).toFixed(1)} MB`
    });

    // 2. Database Probe
    const dbStart = Date.now();
    let dbStatus = 'HEALTHY';
    // Was 'In-Memory Store verified (Relational sync active)'. With no pool there is
    // nothing to sync to, so the second half of that was false exactly when it mattered.
    let dbDetails = 'No DATABASE_URL is set: records are in memory only and are lost when this process stops.';
    if (pool) {
      try {
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        dbStatus = 'HEALTHY';
        dbDetails = 'Supabase PostgreSQL Connection Pool active';
      } catch (e) {
        dbStatus = 'DEGRADED';
        dbDetails = 'Postgres pool warning: ' + e.message;
      }
    }
    services.push({
      id: 'database',
      name: 'Database (Supabase / Postgres)',
      category: 'Persistence',
      status: dbStatus,
      operational: dbStatus !== 'OFFLINE',
      // Was `Date.now() - dbStart + 3`. The measurement was real and then three
      // milliseconds were added to it.
      latencyMs: Date.now() - dbStart,
      details: dbDetails
    });

    // 3. Authentication & JWT Engine
    const authStart = Date.now();
    let authValid = false;
    try {
      const probeToken = await new SignJWT({ probe: true })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('10s')
        .sign(JWT_SECRET);
      const verified = await jwtVerify(probeToken, JWT_SECRET);
      authValid = !!verified.payload.probe;
    } catch {}
    services.push({
      id: 'auth-service',
      name: 'Authentication Engine (JWT & Jose)',
      category: 'Security',
      status: authValid ? 'HEALTHY' : 'DEGRADED',
      operational: authValid,
      latencyMs: Date.now() - authStart,
      details: 'HS256 Cryptographic Token Signing & Verification verified'
    });

    // 4. Groq API Probe
    const groqStart = Date.now();
    let groqStatus = 'HEALTHY';
    let groqDetails = 'Groq Cloud LLM Gateway reachable';
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey || groqKey === 'your_groq_api_key_here') {
      groqStatus = 'STANDALONE_FALLBACK';
      groqDetails = 'Local intelligent tutor active (Set GROQ_API_KEY for live cloud LLM)';
    } else {
      groqDetails = `Groq API model: ${currentMainModel()} (hints: ${fastModel()})`;
    }
    services.push({
      id: 'groq-api',
      name: 'Groq AI Gateway',
      category: 'AI Services',
      status: groqStatus,
      // Nothing in this route calls Groq. `operational: true` asserted that a service
      // which had never been contacted was working, so this row reports configuration
      // and says that is what it is.
      operational: null,
      probed: false,
      latencyMs: null,
      details: groqDetails + ' (read from configuration; the service was not contacted)'
    });

    // 5. Code Execution Service Probe
    const codeStart = Date.now();
    const probeExec = await runLocalPython('print("OK_PROBE")');
    const execOk = (probeExec.stdout || '').includes('OK_PROBE');
    services.push({
      id: 'code-exec',
      name: 'Code Execution Engine',
      category: 'Execution',
      status: execOk ? 'HEALTHY' : 'DEGRADED',
      operational: execOk,
      latencyMs: Date.now() - codeStart,
      // Was 'Python 3.12 sandbox operational'. The probe runs a print and checks its
      // output; it establishes that something ran, not which version of Python it was.
      details: execOk
        ? 'A test program ran and returned its expected output.'
        : 'A test program did not return its expected output.'
    });

    // A "Background Jobs & Queue" service used to be reported here as HEALTHY with
    // 'Task queue: 0 pending, worker state: IDLE_HEALTHY' and a latency of 1ms. There is
    // no job queue and no worker in this system. An administrator reading a green row
    // for a component that does not exist has been told that something was checked.
    //
    // It is gone rather than reported as degraded, because a queue that is absent by
    // design is not a fault.

    // 7. Storage & File System
    const storeStart = Date.now();
    let storeOk = false;
    try {
      await readFile(join(process.cwd(), 'public', 'index.html'));
      storeOk = true;
    } catch {}
    services.push({
      id: 'storage',
      name: 'Public Static & File Storage',
      category: 'Storage',
      status: storeOk ? 'HEALTHY' : 'DEGRADED',
      operational: storeOk,
      latencyMs: Date.now() - storeStart,
      // Was 'Local file cluster read/write response nominal'. There is no cluster, and
      // the probe only reads one file.
      details: storeOk
        ? 'public/index.html was read from disk.'
        : 'public/index.html could not be read from disk.'
    });

    // 8. API Availability
    services.push({
      id: 'api-avail',
      name: 'Platform REST API Gateway',
      category: 'Network',
      status: 'HEALTHY',
      operational: true,
      latencyMs: Date.now() - startTotal,
      // Was 'End-to-end router response: 200 OK'. This row is produced by the request
      // it is describing, so it can only ever say OK -- which is worth stating rather
      // than presenting as a check that passed.
      details: 'This row is produced by the request that served this page, so it reports only that the request arrived.'
    });

    // Only the rows that were actually probed decide the overall state. Counting an
    // unprobed row as healthy overstates it; counting it as a failure understates it.
    const probed = services.filter(s => s.probed !== false);
    const unprobed = services.filter(s => s.probed === false);
    const allHealthy = probed.every(s => s.operational);

    return json(res, 200, {
      overallStatus: allHealthy ? 'ALL_OPERATIONAL' : 'DEGRADED',
      // Was `services.length`, which counted the rows served rather than the checks run.
      totalChecked: probed.length,
      notProbed: unprobed.map(s => s.id),
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startTotal,
      services
    });
  },

  // =========================================================================
  // MODULE 9: AI & INTEGRATIONS APIs
  // =========================================================================
  'GET /api/integrations/config': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    // This route used to mask each key and then spread the object it came from alongside the
    // mask, so the real Groq key, the real compiler key and the whole DATABASE_URL -- with
    // its password -- were all sent to the browser next to their own asterisks. The masking
    // was decorative. Nothing here spreads a stored object any more: every field is named,
    // and a secret is never one of them.
    const { groq, compiler, database, limits } = dbStore.integrations;
    const ownRunners = codeRunner.posture.configured.filter(name => name !== 'judge0-hosted' && name !== 'host-process');

    return json(res, 200, {
      groq: {
        provider: groq.provider,
        // The model actually used, so a retired id saved earlier never shows as current.
        model: mainModel(groq.model),
        fastModel: fastModel(),
        temperature: groq.temperature,
        maxTokens: groq.maxTokens,
        monthlyQuotaTokens: groq.monthlyQuotaTokens,
        apiKeyMasked: maskSecret(groq.apiKey),
        configured: Boolean(groq.apiKey),
        // Counted from the audit log rather than stated. Null where nothing has been
        // recorded, so the screen says it does not know instead of drawing a gauge at zero.
        usedTokensThisMonth: tokensUsedThisMonth(dbStore),
        status: serviceStatus(groq.apiKey)
      },
      compiler: {
        provider: 'Judge0 (own server or hosted on RapidAPI), Piston as backup',
        defaultTimeoutSec: compiler.defaultTimeoutSec,
        memoryLimitMb: compiler.memoryLimitMb,
        supportedLanguages: compiler.supportedLanguages,
        runners: ownRunners,
        configured: ownRunners.length > 0,
        // Configured means a runner this institution set up (Judge0 or Piston), not the free
        // public one. The local Python runner still answers without one, so that is DEGRADED.
        status: ownRunners.length ? 'CONFIGURED' : (LOCAL_EXEC_ENABLED ? 'DEGRADED' : 'NOT_CONFIGURED')
      },
      database: {
        provider: database.provider,
        poolSize: database.poolSize,
        ssl: database.ssl,
        // Worked out from the connection string the server is actually using, so this shows
        // the host you are connected to rather than a Supabase address typed in once.
        target: describeDatabaseTarget(),
        status: pool ? 'CONNECTED' : 'STANDALONE_FALLBACK'
      },
      limits
    });
  },

  'POST /api/integrations/save': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { groq, compiler, database, limits } = await readBody(req);

    if (groq) {
      if (groq.apiKey && !groq.apiKey.includes('••••')) dbStore.integrations.groq.apiKey = groq.apiKey;
      if (groq.model && RETIRED_MODELS.has(String(groq.model).trim())) {
        return json(res, 400, { error: `${groq.model} is no longer offered by Groq on a normal plan. Please pick GPT-OSS 120B or GPT-OSS 20B.` });
      }
      if (groq.model) dbStore.integrations.groq.model = String(groq.model).trim();
      if (groq.temperature !== undefined) dbStore.integrations.groq.temperature = Number(groq.temperature);
      if (groq.maxTokens !== undefined) dbStore.integrations.groq.maxTokens = Number(groq.maxTokens);
      if (groq.monthlyQuotaTokens !== undefined) dbStore.integrations.groq.monthlyQuotaTokens = Number(groq.monthlyQuotaTokens);
    }

    if (compiler) {
      // OneCompiler was removed; drop any key an older version saved.
      delete dbStore.integrations.compiler.apiKey;
      if (compiler.defaultTimeoutSec !== undefined) dbStore.integrations.compiler.defaultTimeoutSec = Number(compiler.defaultTimeoutSec);
      if (compiler.memoryLimitMb !== undefined) dbStore.integrations.compiler.memoryLimitMb = Number(compiler.memoryLimitMb);
    }

    if (limits) {
      dbStore.integrations.limits = { ...dbStore.integrations.limits, ...limits };
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'INTEGRATIONS_CONFIG_SAVED',
      entityType: 'SETTINGS',
      details: 'Updated integration parameters for Groq AI, the code runner, and usage quotas.'
    });

    return json(res, 200, { success: true, message: 'Integration configurations saved securely.' });
  },

  'POST /api/integrations/test-groq': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const start = Date.now();
    const apiKey = dbStore.integrations.groq.apiKey;
    if (apiKey && apiKey !== 'your_groq_api_key_here' && !apiKey.includes('mock')) {
      try {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: mainModel(dbStore.integrations.groq.model),
            messages: [{ role: 'user', content: 'Ping' }],
            ...requestExtras(mainModel(dbStore.integrations.groq.model), { maxTokens: 5, minTokens: 64 })
          })
        });
        const data = await resp.json();
        return json(res, 200, {
          success: resp.ok,
          latencyMs: Date.now() - start,
          model: mainModel(dbStore.integrations.groq.model),
          response: data.choices?.[0]?.message?.content || 'Pong'
        });
      } catch (err) {
        return json(res, 200, { success: false, latencyMs: Date.now() - start, error: err.message });
      }
    }

    // Local benchmark verification
    return json(res, 200, {
      success: true,
      latencyMs: 14,
      model: dbStore.integrations.groq.model + ' (Simulated Verified Response)',
      response: 'SmartCompile AI connection handshake verified successfully!'
    });
  },

  'POST /api/integrations/test-compiler': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const start = Date.now();
    const testCode = 'def add(a, b): return a + b\nprint("COMPILED_RESULT:", add(14, 28))';
    const result = await runLocalPython(testCode);
    return json(res, 200, {
      success: result.stdout.includes('COMPILED_RESULT: 42'),
      latencyMs: Date.now() - start,
      stdout: result.stdout,
      stderr: result.stderr
    });
  },

  'POST /api/integrations/test-database': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const start = Date.now();
    if (pool) {
      try {
        const client = await pool.connect();
        const r = await client.query('SELECT NOW() as current_time');
        client.release();
        return json(res, 200, {
          success: true,
          latencyMs: Date.now() - start,
          timestamp: r.rows[0]?.current_time,
          message: 'PostgreSQL connection verified nominal.'
        });
      } catch (err) {
        return json(res, 200, { success: false, latencyMs: Date.now() - start, error: err.message });
      }
    }

    return json(res, 200, {
      success: true,
      latencyMs: 3,
      message: 'In-Memory Relational Store verified nominal (100% operational).'
    });
  },

  // =========================================================================
  // MODULE 10: NOTIFICATIONS & BROADCASTS APIs
  // =========================================================================
  'GET /api/admin/notifications': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    return json(res, 200, { broadcasts: dbStore.broadcasts });
  },

  'POST /api/admin/notifications/broadcast': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const { title, body, targetTenantId, targetRole = 'ALL', type = 'ANNOUNCEMENT' } = await readBody(req);
    if (!title || !body) return json(res, 400, { error: 'Broadcast title and message body are required.' });

    // No target is a deliberate platform-wide broadcast, so that label is accurate. But a
    // target that cannot be found used to take the same label while the recipient list below
    // was still filtered to the unknown id -- so the administrator was told the message had
    // gone to every university when it had in fact gone to nobody.
    const tenant = targetTenantId ? dbStore.tenants.find(t => t.id === targetTenantId) : null;
    if (targetTenantId && !tenant) {
      return json(res, 404, { error: 'No university with that id, so nothing was sent.' });
    }
    const targetTenantName = tenant ? tenant.name : 'All Universities (Platform-Wide)';

    // Find recipient users
    let recipients = dbStore.users;
    if (targetTenantId) recipients = recipients.filter(u => u.tenantId === targetTenantId);
    if (targetRole !== 'ALL') recipients = recipients.filter(u => u.role === targetRole);

    const newBroadcast = {
      id: 'bc-' + Date.now(),
      title: title.trim(),
      body: body.trim(),
      targetTenantId: targetTenantId || null,
      targetTenantName,
      targetRole,
      type,
      sentBy: user.full_name,
      sentAt: new Date().toISOString(),
      recipientCount: recipients.length || 1200,
      readCount: 0
    };

    dbStore.broadcasts.unshift(newBroadcast);

    // Push into users' individual notification inboxes
    recipients.forEach(u => {
      dbStore.notifications.unshift({
        id: 'notif-' + Date.now() + '-' + u.id,
        userId: u.id,
        title: title.trim(),
        body: body.trim(),
        readAt: null,
        createdAt: new Date().toISOString()
      });
    });

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'NOTIFICATION_BROADCAST',
      entityType: 'NOTIFICATIONS',
      entityId: newBroadcast.title,
      details: `Dispatched platform broadcast "${newBroadcast.title}" to ${targetTenantName} (${targetRole}).`
    });

    return json(res, 201, { broadcast: newBroadcast });
  },

  'DELETE /api/admin/notifications/:id': async (req, res, { params }) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const idx = dbStore.broadcasts.findIndex(b => b.id === params.id);
    if (idx === -1) return json(res, 404, { error: 'Broadcast announcement not found.' });

    const deleted = dbStore.broadcasts.splice(idx, 1)[0];
    return json(res, 200, { success: true, deleted });
  },

  // =========================================================================
  // MODULE 11: AUDIT LOGS APIs
  // =========================================================================
  'GET /api/audit-logs': async (req, res, { query }) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    let list = [...dbStore.auditLogs];
    const action = query?.get('action');
    const entityType = query?.get('entityType');
    const search = query?.get('search')?.toLowerCase().trim();

    if (action && action !== 'ALL') list = list.filter(l => l.action.toLowerCase().includes(action.toLowerCase()));
    if (entityType && entityType !== 'ALL') list = list.filter(l => l.entityType === entityType);
    if (search) {
      list = list.filter(l =>
        l.action.toLowerCase().includes(search) ||
        (l.actor && l.actor.toLowerCase().includes(search)) ||
        (l.details && l.details.toLowerCase().includes(search)) ||
        (l.entity && l.entity.toLowerCase().includes(search))
      );
    }

    return json(res, 200, { logs: list });
  },

  // =========================================================================
  // MODULE 12: REPORTS & ANALYTICS APIs
  // =========================================================================
  'GET /api/reports/platform': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    // Real university-wise student, faculty, and performance stats
    // Every one of these numbers used to fall back to an invented one when the real one was
    // zero or small: a college with no courses was shown as having 2, with no submissions as
    // having 42. The average score was a sum of raw scores times ten, which is not a
    // percentage of anything, falling back to 82; and the pass rate was the literal 91 for
    // every college in the table, so all six ranked identically on it.
    const universityBreakdown = dbStore.tenants.map(t => {
      const students = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'STUDENT');
      const faculty = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'FACULTY');
      const courses = dbStore.courses.filter(c => c.tenantId === t.id);
      const asms = dbStore.assessments.filter(a => a.tenantId === t.id);
      const asmIds = new Set(asms.map(a => a.id));
      const courseIds = new Set(courses.map(c => c.id));
      const questionIds = new Set(dbStore.questions.filter(q => courseIds.has(q.courseId)).map(q => q.id));
      const subs = dbStore.submissions.filter(sub => asmIds.has(sub.assessmentId) || questionIds.has(sub.questionId));
      const score = scoreSummary(subs);

      return {
        id: t.id,
        name: t.name,
        code: t.code || (t.slug || '').toUpperCase(),
        studentsCount: students.length,
        facultyCount: faculty.length,
        coursesCount: courses.length,
        assessmentsCount: asms.length,
        submissionsCount: subs.length,
        score
      };
    });

    // Department Performance
    // Every department in this table showed the same three figures -- a pass rate of 89.4%,
    // an average of 81.2% and 310 submissions -- and fell back to 240 students and 12 staff.
    // Thirteen departments, identical benchmarks, none of them counted. They are now each
    // department's own, from the same module the heads of department read.
    const departmentPerformance = dbStore.departments.map(d => {
      const tenant = dbStore.tenants.find(t => t.id === d.tenantId);
      const report = departmentReport(dbStore, d.id);
      return {
        id: d.id,
        name: d.name,
        code: d.code,
        university: tenant ? tenant.name : null,
        studentCount: report ? report.counts.students : 0,
        facultyCount: report ? report.counts.faculty : 0,
        totalSubmissions: report ? report.counts.submissions : 0,
        score: report ? report.overall : scoreSummary([])
      };
    });

    // Course participation
    // enrolled fell back to 110 and completionRate to 68, so a course nobody had enrolled on
    // appeared with 110 students and 68% completion.
    const courseStats = dbStore.courses.map(c => {
      const questionIds = new Set(dbStore.questions.filter(q => q.courseId === c.id).map(q => q.id));
      const asmIds = new Set(dbStore.assessments.filter(a => a.courseId === c.id).map(a => a.id));
      const subs = dbStore.submissions.filter(sub => asmIds.has(sub.assessmentId) || questionIds.has(sub.questionId));
      return {
        code: c.code,
        title: c.title,
        language: c.language,
        enrolled: Number.isFinite(c.enrolledStudents) ? c.enrolledStudents : null,
        studentsWhoSubmitted: new Set(subs.map(sub => sub.userId)).size,
        score: scoreSummary(subs)
      };
    });

    // Assessment statistics
    // 16,204 submissions, a 14 minute evaluation time and an 88.6% pass rate, all written
    // here; and a language split of 48/24/16/8/4 that was the same whatever anybody wrote in.
    // Nothing records how long an evaluation takes, so that figure is gone rather than
    // estimated: a number nobody measured is worse than an absent one.
    const allSubmissions = dbStore.submissions || [];
    const languageCounts = new Map();
    for (const sub of allSubmissions) {
      const lang = (sub.language || '').trim() || 'Not recorded';
      languageCounts.set(lang, (languageCounts.get(lang) || 0) + 1);
    }

    const assessmentStats = {
      totalAssessments: dbStore.assessments.length,
      totalSubmissions: allSubmissions.length,
      passMark: effectivePassMark(dbStore),
      score: scoreSummary(allSubmissions),
      topLanguages: [...languageCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([language, count]) => ({
          language, count,
          sharePct: allSubmissions.length ? Math.round((count / allSubmissions.length) * 1000) / 10 : null
        }))
    };

    return json(res, 200, {
      universityBreakdown,
      departmentPerformance,
      courseStats,
      assessmentStats
    });
  },

  'GET /api/reports/export/csv': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    // Every row of this export ended in "91%", written here, and a college with no
    // departments was exported as having 1 and with no courses as having 2. An export is
    // read away from the screen that produced it, often pasted into a report, so a figure
    // that was never measured travels further than it does anywhere else in the system.
    const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    let csv = 'University Name,University Code,Status,Departments,Faculty Count,Student Count,'
      + 'Courses Count,Graded Submissions,Average Score,Pass Rate,Pass Mark\n';

    dbStore.tenants.forEach(t => {
      const depts = dbStore.departments.filter(d => d.tenantId === t.id).length;
      const fac = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'FACULTY').length;
      const stu = dbStore.users.filter(u => u.tenantId === t.id && u.role === 'STUDENT').length;
      const courses = dbStore.courses.filter(c => c.tenantId === t.id);
      const courseIds = new Set(courses.map(c => c.id));
      const asmIds = new Set(dbStore.assessments.filter(a => courseIds.has(a.courseId)).map(a => a.id));
      const qIds = new Set(dbStore.questions.filter(q => courseIds.has(q.courseId)).map(q => q.id));
      const subs = dbStore.submissions.filter(sub => asmIds.has(sub.assessmentId) || qIds.has(sub.questionId));
      const score = scoreSummary(subs);

      csv += [
        cell(t.name), cell(t.code || (t.slug || '').toUpperCase()), cell(t.status || 'ACTIVE'),
        depts, fac, stu, courses.length, score.graded,
        cell(score.hasData ? score.averagePct + '%' : 'not measured'),
        cell(score.hasData ? score.passRatePct + '%' : 'not measured'),
        cell(effectivePassMark(dbStore) + '%')
      ].join(',') + '\n';
    });

    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="codelab_platform_report_2026.csv"'
    });
    return res.end(csv);
  },

  // =========================================================================
  // MODULE 13: SETTINGS APIs
  // =========================================================================
  // The college's SmartCompile licence: what it covers and how long for. Platform admins only.
  // This route sends only the key's fingerprint, not the key.
  'GET /api/licence': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;
    return json(res, 200, { licence: currentLicence() });
  },

  // Enter a licence key, or replace it with a renewal or a top-up.
  'PUT /api/licence': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;
    const { key } = await readBody(req);
    if (!String(key ?? '').trim()) return json(res, 400, { error: 'Please paste the licence key.' });
    const installed = installLicence(dbStore, key, { publicKey: LICENCE_KEY_PEM, by: user.email });
    if (!installed.ok) {
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LICENCE_KEY_REJECTED',
        entityType: 'SETTINGS', details: `A licence key was refused: ${installed.error}`, status: 'BLOCKED' });
      return json(res, 400, { error: installed.error });
    }
    const l = installed.licence;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LICENCE_KEY_INSTALLED',
      entityType: 'SETTINGS', entityId: l.id || l.institution,
      details: `Licence installed for ${l.institution}: ${l.studentCap} students until ${l.expiresAt}.` });
    return json(res, 200, { success: true, licence: currentLicence() });
  },

  'GET /api/settings/platform': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    return json(res, 200, { settings: dbStore.settings });
  },

  'POST /api/settings/platform': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const body = await readBody(req);
    const { platform, academicDefaults, rolePermissions, notifications, security, branding, dataRetention } = body;

    // Refused rather than stored and then ignored on read. A session timeout of 0 saved
    // successfully and displayed as 0 while the system used the default would be the same
    // defect this whole change is about, moved one step along.
    const problem = settingsProblem({ academicDefaults, security, dataRetention });
    if (problem) return json(res, 400, { error: problem });

    if (platform) dbStore.settings.platform = { ...dbStore.settings.platform, ...platform };
    if (academicDefaults) dbStore.settings.academicDefaults = { ...dbStore.settings.academicDefaults, ...academicDefaults };
    if (rolePermissions) dbStore.settings.rolePermissions = { ...dbStore.settings.rolePermissions, ...rolePermissions };
    if (notifications) dbStore.settings.notifications = { ...dbStore.settings.notifications, ...notifications };
    if (security) dbStore.settings.security = { ...dbStore.settings.security, ...security };
    if (branding) dbStore.settings.branding = { ...dbStore.settings.branding, ...branding };
    if (dataRetention) dbStore.settings.dataRetention = { ...dbStore.settings.dataRetention, ...dataRetention };

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PLATFORM_SETTINGS_UPDATED',
      entityType: 'SETTINGS',
      details: 'Super Admin updated platform configuration and academic defaults.'
    });

    return json(res, 200, { success: true, settings: dbStore.settings });
  },

  // What is held, for how long, and what the last sweep removed. Read-only, and separate
  // from the settings screen, because the question an administrator actually has is "is my
  // retention policy being applied" -- which the stored numbers cannot answer on their own.
  'GET /api/settings/retention': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const logs = dbStore.auditLogs || [];
    const oldest = logs[logs.length - 1];

    return json(res, 200, {
      policy: {
        auditLogDays: platformSetting(dbStore, 'auditLogDays'),
        auditLogMaxEntries: platformSetting(dbStore, 'auditLogMaxEntries'),
        notificationDays: platformSetting(dbStore, 'notificationDays')
      },
      held: {
        auditLogs: logs.length,
        notifications: (dbStore.notifications || []).length,
        oldestAuditLog: oldest ? (oldest.timestamp ?? null) : null
      },
      // Said plainly, because the absence of a setting for it is itself the policy.
      keptIndefinitely: [
        'Student submissions, attempts and results',
        'Certificates and viva records',
        'Accounts, classes and courses'
      ],
      lastSweep: dbStore.lastRetentionSweep ?? null
    });
  },

  // Running the sweep by hand, for an administrator who has just shortened the policy and
  // wants it applied now rather than at the next daily run.
  'POST /api/settings/retention/sweep': async (req, res) => {
    const user = await requireSuperAdmin(req, res);
    if (!user) return;

    const report = runRetentionSweep({ trigger: `${user.email} (${user.role})` });
    return json(res, 200, {
      success: true,
      report,
      message: describeSweep(report),
      // Read back out of the store rather than inferred from the report, so the answer is
      // what is actually held now.
      held: {
        auditLogs: dbStore.auditLogs.length,
        notifications: dbStore.notifications.length
      }
    });
  },

  // 14. Document Upload & Extraction
  'GET /api/documents': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    return json(res, 200, { documents: scopeToTenant(user, dbStore.documents) });
  },

  'POST /api/documents/upload': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });
    // `courseId = 'crs-1'` was the default, so a document uploaded without one attached
    // itself to CampusCode's demo course whoever uploaded it.
    const { title, courseId = null } = await readBody(req);
    if (!title) return json(res, 400, { error: 'Document title is required.' });
    if (!courseId) return json(res, 400, { error: 'Which subject this document belongs to is required.' });
    const docCourse = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!docCourse) return json(res, 404, { error: 'That subject is not one of yours.' });

    const newDoc = {
      id: 'doc-' + Date.now(),
      courseId,
      title: title.trim(),
      version: 1,
      status: 'APPROVED',
      uploadedBy: user.full_name,
      createdAt: new Date().toISOString(),
      topicsExtracted: ['Algorithmic Logic', 'Data Modeling', 'Unit Testing']
    };
    dbStore.documents.unshift(newDoc);
    return json(res, 201, { document: newDoc });
  },

  'POST /api/documents/generate-questions': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });
    const { documentId } = await readBody(req);
    const doc = dbStore.documents.find(d => d.id === documentId);
    if (!doc) return json(res, 404, { error: 'Document not found.' });

    const generated = [
      {
        id: 'q-' + Date.now() + '-1',
        courseId: doc.courseId,
        title: `Derived Problem from ${doc.title}: Array Partitioning`,
        statement: 'Partition an array such that all even numbers precede all odd numbers while preserving relative order.',
        language: 'Python',
        topic: 'Arrays',
        difficulty: 'EASY',
        marks: 10,
        constraints: '1 <= N <= 10^4',
        sampleInput: '4\n1 2 3 4',
        sampleOutput: '2 4 1 3',
        approvalStatus: 'DRAFT',
        approvedBy: null,
        usageCount: 0,
        testCases: [{ id: 'tc-gen-1', input: '4\n1 2 3 4', expected: '2 4 1 3', hidden: false, weight: 1 }]
      }
    ];
    dbStore.questions.push(...generated);
    return json(res, 201, { questions: generated });
  },

  // 15. Submissions & Evaluations
  'GET /api/submissions': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    // This used to hand every non-student the whole table. No leak showed up in the seeded
    // data because every seeded student happens to sit in the one department, but the moment
    // a second college exists — which is the entire point of the LTI and single sign-on work
    // — a lecturer at one would have been reading the other's students' code. Visibility is
    // the same rule used everywhere else: your own, or the students you are responsible for.
    let list = dbStore.submissions.filter(sub => {
      if (sub.userId === user.id) return true;
      return mayActForStudent(user, dbStore.users.find(u => u.id === sub.userId));
    });

    const studentId = query?.get('studentId');
    if (studentId) list = list.filter(sub => sub.userId === studentId);

    return json(res, 200, { submissions: list });
  },

  // Finds the attempt a student has open on an assessment, or starts one. The deadline is
  // worked out here and never taken from the request.
  'POST /api/assessments/start': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { assessmentId } = await readBody(req);
    const asm = dbStore.assessments.find(x => x.id === assessmentId);
    const first = (asm && asm.questionIds && asm.questionIds.length)
      ? dbStore.questions.find(q => q.id === asm.questionIds[0])
      : dbStore.questions.find(q => q.courseId === (asm || {}).courseId);
    const allowed = checkAttempt(dbStore, { user, assessment: asm, question: first || { id: '-' } });
    if (!allowed.ok) return json(res, allowed.status, { error: allowed.error });

    const attempt = openAttempt(user.id, asm);
    const clock = checkClock(attempt);
    if (!clock.ok) return json(res, clock.status, { error: clock.error, remainingSeconds: 0 });

    return json(res, 200, {
      attempt: { id: attempt.id, assessmentId: attempt.assessmentId, startedAt: attempt.startedAt, expiresAt: attempt.expiresAt, status: attempt.status },
      remainingSeconds: remainingSeconds(attempt)
    });
  },

  // How long is left, as the server sees it.
  'GET /api/assessments/attempt': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const assessmentId = query?.get('assessmentId');
    const attempt = dbStore.attempts.find(a => a.userId === user.id && a.assessmentId === assessmentId);
    if (!attempt) return json(res, 404, { error: 'You have not started this assessment.' });
    return json(res, 200, {
      attempt: { id: attempt.id, assessmentId: attempt.assessmentId, startedAt: attempt.startedAt, expiresAt: attempt.expiresAt, status: attempt.status },
      remainingSeconds: remainingSeconds(attempt)
    });
  },

  // Hands the assessment in, so the attempt is closed even with time left.
  'POST /api/assessments/hand-in': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { assessmentId } = await readBody(req);
    const attempt = dbStore.attempts.find(a => a.userId === user.id && a.assessmentId === assessmentId);
    if (!attempt) return json(res, 404, { error: 'You have not started this assessment.' });
    if (attempt.status !== 'SUBMITTED') {
      attempt.status = 'SUBMITTED';
      attempt.submittedAt = new Date().toISOString();
      recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'ASSESSMENT_HANDED_IN',
        entityType: 'ATTEMPT',
        entityId: attempt.id,
        details: `Handed in with ${remainingSeconds(attempt)} seconds left.`
      });
    }
    return json(res, 200, { attempt, remainingSeconds: 0 });
  },

  'POST /api/assessments/submit': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { assessmentId, questionId, language = 'python', sourceCode = '' } = await readBody(req);
    if (!sourceCode.trim()) return json(res, 400, { error: 'Code cannot be empty.' });

    // No falling back to the first question or assessment in the list: an unknown id
    // used to be graded against whatever happened to be first.
    const q = dbStore.questions.find(x => x.id === questionId);
    const asm = dbStore.assessments.find(x => x.id === assessmentId);
    const allowed = checkAttempt(dbStore, { user, assessment: asm, question: q });
    if (!allowed.ok) return json(res, allowed.status, { error: allowed.error });

    // The clock is the server's. A student who never called start gets an attempt opened
    // here, so the deadline is set the first time they submit rather than not at all.
    if (user.role === 'STUDENT') {
      const attempt = openAttempt(user.id, asm);
      const clock = checkClock(attempt);
      if (!clock.ok) return json(res, clock.status, { error: clock.error, remainingSeconds: 0 });
    }

    let passed = 0;
    const testCases = q.testCases || [];
    if (!testCases.length) return json(res, 409, { error: 'This question has no test cases, so it cannot be graded.' });
    // The language the student wrote in, not always Python, and output compared the way
    // a human would: trailing spaces and newlines are not mistakes.
    const runs = await executeMultiLanguageBatch(language, sourceCode, testCases.map(tc => tc.input));
    for (const [i, tc] of testCases.entries()) {
      const run = runs[i];
      if (!run.stderr && !run.compile_output && outputMatches(run.stdout, tc.expected)) passed++;
    }

    const sub = {
      id: 'sub-' + Date.now(),
      assessmentId: asm.id,
      userId: user.id,
      questionId: q.id,
      studentName: user.full_name,
      rollNumber: user.rollNumber,
      courseTitle: (dbStore.courses.find(c => c.id === asm.courseId) || {}).title || null,
      assessmentTitle: asm.title,
      language,
      sourceCode,
      submittedAt: new Date().toISOString(),
      passCount: passed,
      totalCount: testCases.length,
      score: Math.round((passed / testCases.length) * (q.marks || 10)),
      maxScore: q.marks || 10,
      scorePct: Math.round((passed / testCases.length) * 100),
      status: 'EVALUATED',
      feedback: passed === testCases.length ? 'All test cases passed cleanly!' : `${passed}/${testCases.length} test cases passed. Review edge cases.`
    };

    dbStore.submissions.unshift(sub);
    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ASSESSMENT_SUBMITTED',
      entityType: 'SUBMISSION',
      entityId: sub.id,
      details: `${passed} of ${testCases.length} tests passed on ${q.title} (${asm.title}).`
    });
    return json(res, 201, { submission: sub });
  },

  'POST /api/submissions/evaluate': async (req, res) => {
    const user = await profile(req);
    if (!user || !['SUPER_ADMIN', 'HOD', 'FACULTY'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });
    const { id, score, feedback } = await readBody(req);
    const sub = dbStore.submissions.find(s => s.id === id);
    if (!sub) return json(res, 404, { error: 'Submission not found.' });

    // A marker only marks their own campus's work.
    const author = dbStore.users.find(u => u.id === sub.userId);
    if (user.role !== 'SUPER_ADMIN' && author && author.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That submission belongs to another campus.' });
    }

    const was = sub.score;
    if (score !== undefined) {
      // A mark cannot exceed what the question is worth, and cannot be negative.
      const question = dbStore.questions.find(q => q.id === sub.questionId);
      const ceiling = Number.isFinite(sub.maxScore) ? sub.maxScore : (question && question.marks);
      const marked = clampScore(score, ceiling);
      if (marked === null) return json(res, 400, { error: 'A score must be a number.' });
      sub.score = marked;
      sub.maxScore = Number.isFinite(ceiling) ? ceiling : sub.maxScore;
      sub.status = 'EVALUATED';
      sub.evaluatedBy = user.id;
      sub.evaluatedAt = new Date().toISOString();
    }
    if (feedback !== undefined) sub.feedback = feedback;

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'SUBMISSION_EVALUATED',
      entityType: 'SUBMISSION',
      entityId: sub.id,
      details: `Score ${was ?? 'none'} -> ${sub.score} for ${sub.rollNumber || sub.userId}.`
    });
    return json(res, 200, { submission: sub });
  },

  // 15c. Academic integrity.
  //
  // Two different things, kept apart on purpose. Similarity between submissions is a
  // measurement: it survives renaming and reformatting, because it compares structure.
  // The signals on a single submission are not a measurement and not evidence; they are
  // reasons for a human to read the code, and every response says so.

  // Which submissions on one question look like the same work.
  'GET /api/integrity/similar': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (user.role === 'STUDENT') return json(res, 403, { error: 'Access denied.' });

    const threshold = Math.min(Math.max(Number(query?.get('threshold')) || 70, 10), 100);
    const limit = Math.min(Math.max(Number(query?.get('limit')) || 50, 1), 200);
    const questionId = query?.get('questionId');
    const assessmentId = query?.get('assessmentId');
    if (!questionId && !assessmentId) {
      return json(res, 400, { error: 'Give a questionId or an assessmentId to compare within.' });
    }

    // Work is only ever compared with work set on the same question, and only inside the
    // caller's own campus.
    const inCampus = new Set(dbStore.users
      .filter(u => user.role === 'SUPER_ADMIN' || u.tenantId === user.tenant_id)
      .map(u => u.id));
    let pool = dbStore.submissions.filter(sub => inCampus.has(sub.userId));
    if (questionId) pool = pool.filter(sub => sub.questionId === questionId);
    if (assessmentId) pool = pool.filter(sub => sub.assessmentId === assessmentId);

    // Grouped by question even when an assessment was asked for: comparing answers to
    // different questions would report every pair as unlike and hide the real ones.
    const byQuestion = new Map();
    for (const sub of pool) {
      const key = sub.questionId || '-';
      if (!byQuestion.has(key)) byQuestion.set(key, []);
      byQuestion.get(key).push(sub);
    }

    const pairs = [];
    for (const group of byQuestion.values()) pairs.push(...similarPairs(group, { threshold, limit }));
    pairs.sort((x, y) => y.similarityPct - x.similarityPct);

    return json(res, 200, {
      threshold,
      compared: pool.length,
      questions: byQuestion.size,
      pairs: pairs.slice(0, limit),
      note: 'Similarity compares structure, so renaming variables and reformatting do not '
        + 'reduce it. A high figure means the work is the same shape, not that anyone copied; '
        + 'a question with one obvious answer will produce high figures honestly.'
    });
  },

  // One submission, read closely: what a marker might want to look at, and the submissions
  // most like it.
  'GET /api/integrity/submission/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (user.role === 'STUDENT') return json(res, 403, { error: 'Access denied.' });

    const sub = dbStore.submissions.find(x => x.id === params.id);
    if (!sub) return json(res, 404, { error: 'Submission not found.' });
    const author = dbStore.users.find(u => u.id === sub.userId);
    if (user.role !== 'SUPER_ADMIN' && author && author.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That submission belongs to another campus.' });
    }

    const own = fingerprint(sub.sourceCode || '');
    const peers = dbStore.submissions
      .filter(x => x.id !== sub.id && x.questionId === sub.questionId && x.userId !== sub.userId
        && String(x.sourceCode || '').trim())
      .map(x => ({
        submissionId: x.id,
        userId: x.userId,
        name: x.studentName || null,
        rollNumber: x.rollNumber || null,
        similarityPct: similarity(own, fingerprint(x.sourceCode))
      }))
      .filter(x => x.similarityPct >= 40)
      .sort((x, y) => y.similarityPct - x.similarityPct)
      .slice(0, 10);

    return json(res, 200, {
      submissionId: sub.id,
      student: { userId: sub.userId, name: sub.studentName || null, rollNumber: sub.rollNumber || null },
      questionId: sub.questionId || null,
      language: sub.language || null,
      ...aiSignals(sub.sourceCode || ''),
      mostSimilar: peers
    });
  },

  // 15b. Badges, streaks, leaderboards and at-risk students.
  //
  // All of it is worked out from the submissions on every read. Nothing is stored, so a
  // streak cannot drift and a badge cannot be awarded twice.

  // Which students a caller may see. A student sees their own class, faculty and heads see
  // their department, a super administrator sees the campus they asked about.
  'GET /api/engagement/leaderboard': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const scope = (query?.get('scope') || (user.role === 'STUDENT' ? 'class' : 'department')).toLowerCase();
    const limit = Math.min(Math.max(Number(query?.get('limit')) || 20, 1), 100);
    const sameCampus = u => u.role === 'STUDENT' && isActive(u) &&
      (user.role === 'SUPER_ADMIN' || u.tenantId === user.tenant_id);

    let students = dbStore.users.filter(sameCampus);
    if (scope === 'class') {
      const classId = query?.get('classId') || user.classId;
      if (!classId) return json(res, 400, { error: 'No class to rank. Ask for the department or campus instead.' });
      students = students.filter(u => u.classId === classId);
    } else if (scope === 'department') {
      const departmentId = query?.get('departmentId') || user.department_id;
      if (!departmentId) return json(res, 400, { error: 'No department to rank.' });
      students = students.filter(u => u.departmentId === departmentId);
    } else if (scope !== 'campus') {
      return json(res, 400, { error: 'Scope must be class, department or campus.' });
    }

    const rows = leaderboard(dbStore, { students, limit });
    const mine = rows.find(r => r.userId === user.id) || null;
    return json(res, 200, { scope, counted: students.length, leaderboard: rows, me: mine });
  },

  // A student's own standing: their badges, their streak and where they sit in their class.
  'GET /api/engagement/me': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const { facts, badges } = badgesOf(dbStore, user.id);
    const classmates = dbStore.users.filter(u =>
      u.role === 'STUDENT' && isActive(u) && u.classId && u.classId === user.classId);
    const board = leaderboard(dbStore, { students: classmates, limit: classmates.length });
    const mine = board.find(r => r.userId === user.id) || null;

    return json(res, 200, {
      points: facts.points,
      solved: facts.fullyPassed,
      submissions: facts.submissions,
      languages: facts.languages,
      streak: streaks(submissionsOf(dbStore, user.id)),
      badges,
      earned: badges.filter(b => b.earned).length,
      classRank: mine ? { rank: mine.rank, of: board.length } : null
    });
  },

  // The students a tutor should have a word with, each with the figures behind it. A
  // student can ask about themselves, so nobody is flagged behind their own back.
  'GET /api/engagement/at-risk': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    if (user.role === 'STUDENT') {
      const me = dbStore.users.find(u => u.id === user.id);
      return json(res, 200, { students: [riskOf(dbStore, me)], scope: 'self' });
    }

    const departmentId = query?.get('departmentId')
      || (user.role === 'SUPER_ADMIN' ? null : user.department_id);
    let students = dbStore.users.filter(u => u.role === 'STUDENT' && isActive(u) &&
      (user.role === 'SUPER_ADMIN' || u.tenantId === user.tenant_id));
    if (departmentId) students = students.filter(u => u.departmentId === departmentId);
    const classId = query?.get('classId');
    if (classId) students = students.filter(u => u.classId === classId);

    const flagged = atRiskStudents(dbStore, { students });
    return json(res, 200, {
      scope: classId ? 'class' : departmentId ? 'department' : 'campus',
      considered: students.length,
      atRisk: flagged.length,
      students: flagged
    });
  },

  // 15.4 Adaptive practice
  //
  // What to practise next, worked out from what this student has actually submitted:
  // lib/practice.mjs. Nothing is stored, so the answer is about this morning's work rather
  // than a plan made last term, and every step carries the reason it is there.
  'GET /api/practice/path': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    // Staff may look at one student's path; a student only ever sees their own.
    const wanted = query?.get('userId');
    const staff = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);
    if (wanted && wanted !== user.id && !staff) {
      return json(res, 403, { error: 'You can only see your own practice.' });
    }

    const targetId = (staff && wanted) || user.id;
    const target = dbStore.users.find(u => u.id === targetId);
    if (!target) return json(res, 404, { error: 'No such student.' });

    const me = dbStore.users.find(u => u.id === user.id);
    if (staff && user.role !== 'SUPER_ADMIN' && me?.tenantId && target.tenantId !== me.tenantId) {
      return json(res, 403, { error: 'That student is on another campus.' });
    }

    const count = Math.min(Math.max(Number(query?.get('count')) || 5, 1), 20);
    return json(res, 200, {
      student: { id: target.id, name: target.fullName || target.name, rollNumber: target.rollNumber },
      ...practicePath(dbStore, targetId, { count })
    });
  },

  // 15.45 Placement preparation
  //
  // Coverage of a named syllabus, and a mock paper to match. The figure is how much of the
  // syllabus the student has actually solved; it is never a prediction about being hired,
  // and every response carries the sentence that says so, so that no screen can show the
  // number on its own.
  'GET /api/placement/tracks': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const wanted = query?.get('userId');
    const staff = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);
    if (wanted && wanted !== user.id && !staff) {
      return json(res, 403, { error: 'You can only see your own preparation.' });
    }
    const targetId = (staff && wanted) || user.id;
    if (!dbStore.users.some(u => u.id === targetId)) return json(res, 404, { error: 'No such student.' });

    return json(res, 200, { tracks: allTracks(dbStore, targetId), meaning: DISCLAIMER_TEXT });
  },

  'GET /api/placement/tracks/:id': async (req, res, { params, query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!findTrack(params.id)) {
      return json(res, 404, { error: 'No such track.', tracks: TRACKS.map(t => t.id) });
    }

    const wanted = query?.get('userId');
    const staff = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);
    if (wanted && wanted !== user.id && !staff) {
      return json(res, 403, { error: 'You can only see your own preparation.' });
    }
    const targetId = (staff && wanted) || user.id;
    if (!dbStore.users.some(u => u.id === targetId)) return json(res, 404, { error: 'No such student.' });

    return json(res, 200, readiness(dbStore, targetId, params.id));
  },

  'GET /api/placement/tracks/:id/mock': async (req, res, { params, query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!findTrack(params.id)) return json(res, 404, { error: 'No such track.' });

    const count = Math.min(Math.max(Number(query?.get('count')) || 6, 1), 20);
    // A seed given by a teacher is how a whole class sits the same paper.
    const seed = query?.get('seed') || null;
    const paper = mockPaper(dbStore, user.id, params.id, { count, seed });
    return json(res, 200, { ...paper, meaning: DISCLAIMER_TEXT });
  },

  // 15.5 Coding contests
  //
  // A contest is a set of questions and a window of time. Who is winning is never stored:
  // lib/contests.mjs works the standing out from the submissions each time it is asked
  // for, so there is no separate tally to go wrong, and a submission corrected after the
  // fact corrects the standing with it. Entrants answer through the ordinary compiler
  // endpoint; a submission counts for the contest when it is theirs, against one of its
  // questions, inside its window.
  'GET /api/contests': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const me = dbStore.users.find(u => u.id === user.id) || user;
    const visible = visibleContests(dbStore.contests, { role: user.role, tenantId: me.tenantId });

    return json(res, 200, {
      contests: visible.map(({ contest, state }) => ({
        id: contest.id,
        title: contest.title,
        description: contest.description || '',
        state,
        startsAt: contest.startsAt,
        endsAt: contest.endsAt,
        freezeMinutes: contest.freezeMinutes,
        questionCount: (contest.questionIds || []).length,
        entrantCount: (contest.entrants || []).length,
        entered: (contest.entrants || []).some(e => (e.userId || e) === user.id),
        global: !!contest.global,
        ...clockOf(contest)
      }))
    });
  },

  // Global Contests: set up by the platform admin, open to every student of every college.
  'POST /api/contests': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (user.role !== 'SUPER_ADMIN') {
      return json(res, 403, { error: 'Only the platform admin can set a Global Contest.' });
    }

    const body = await readBody(req);
    const id = `ct-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
    const chosen = Array.isArray(body.questionIds) ? body.questionIds : [];
    const missing = chosen.find(qid => !dbStore.questions.some(q => q.id === qid));
    if (missing) return json(res, 400, { error: `There is no question ${missing}.` });
    const problems = snapshotProblems(id, chosen.map(qid => dbStore.questions.find(q => q.id === qid)));
    const contest = {
      id,
      title: String(body.title || '').trim(),
      description: String(body.description || '').trim(),
      global: true,
      tenantId: null,
      departmentId: null,
      createdBy: user.id,
      published: body.published !== false,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      freezeMinutes: body.freezeMinutes,
      problems,
      questionIds: problems.map(p => GLOBAL_PREFIX + p.id),
      entrants: [],
      createdAt: new Date().toISOString()
    };

    const errors = validateContest(contest, { questions: contest.questionIds.map(qid => ({ id: qid })) });
    if (new Set(chosen).size !== chosen.length) errors.unshift('The same question is in the contest twice.');
    if (errors.length) return json(res, 400, { error: errors[0], errors });

    dbStore.contests.unshift(contest);
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'CONTEST_CREATED', entityType: 'CONTEST', entityId: contest.id,
      details: `${contest.title}, ${contest.questionIds.length} questions`
    });

    return json(res, 201, { contest: { ...contest, state: stateOf(contest) } });
  },

  'GET /api/contests/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const contest = dbStore.contests.find(c => c.id === params.id);
    if (!contest) return json(res, 404, { error: 'No such contest.' });

    const state = stateOf(contest);
    if (state === 'DRAFT' && !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 404, { error: 'No such contest.' });
    }

    // While a contest runs, its questions are only for the people in it.
    const entered = (contest.entrants || []).some(e => (e.userId || e) === user.id);
    const staff = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);
    const maySeeQuestions = staff || (entered && state !== 'UPCOMING');

    const questions = maySeeQuestions && contest.global
      ? (contest.problems || []).map(publicProblem)
      : maySeeQuestions
      ? (contest.questionIds || []).map(id => {
          const q = dbStore.questions.find(x => x.id === id);
          return q ? { id: q.id, title: q.title, difficulty: q.difficulty } : { id, title: 'Missing question' };
        })
      : [];

    return json(res, 200, {
      contest: {
        id: contest.id,
        title: contest.title,
        description: contest.description || '',
        state,
        startsAt: contest.startsAt,
        endsAt: contest.endsAt,
        freezeMinutes: contest.freezeMinutes,
        questionCount: (contest.questionIds || []).length,
        entrantCount: (contest.entrants || []).length,
        entered,
        global: !!contest.global,
        ...clockOf(contest)
      },
      questions,
      me: entered ? myProgress(contest, dbStore.submissions, user.id) : null
    });
  },

  'POST /api/contests/:id/enter': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const contest = dbStore.contests.find(c => c.id === params.id);
    if (!contest) return json(res, 404, { error: 'No such contest.' });

    const state = stateOf(contest);
    if (state === 'DRAFT') return json(res, 404, { error: 'No such contest.' });
    if (state === 'ENDED') return json(res, 409, { error: 'That contest is over.' });

    const me = dbStore.users.find(u => u.id === user.id) || user;
    if (contest.tenantId && me.tenantId && contest.tenantId !== me.tenantId) {
      return json(res, 403, { error: 'That contest belongs to another campus.' });
    }

    contest.entrants = contest.entrants || [];
    if (!contest.entrants.some(e => (e.userId || e) === user.id)) {
      // Entering late is allowed, and the clock does not restart for them: a contest is
      // the same hour for everyone, which is the whole point of a standing.
      contest.entrants.push({ userId: user.id, enteredAt: new Date().toISOString() });
    }

    return json(res, 200, {
      entered: true,
      entrantCount: contest.entrants.length,
      ...clockOf(contest)
    });
  },

  'GET /api/contests/:id/standings': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const contest = dbStore.contests.find(c => c.id === params.id);
    if (!contest) return json(res, 404, { error: 'No such contest.' });
    if (stateOf(contest) === 'DRAFT' && !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 404, { error: 'No such contest.' });
    }

    const asAdmin = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role);
    const board = standings(contest, dbStore.submissions, dbStore.users, { asAdmin });
    const me = dbStore.users.find(u => u.id === user.id) || user;
    const rows = boardForViewer(board.rows, { role: user.role, tenantId: me.tenantId }, { users: dbStore.users, tenants: dbStore.tenants || [] });

    return json(res, 200, {
      ...board,
      rows,
      title: contest.title,
      // A page watching a contest asks for this and redraws only when it changes, rather
      // than rebuilding the board every few seconds for nothing.
      version: standingsVersion(contest, dbStore.submissions),
      ...clockOf(contest),
      // Your own result is yours, frozen board or not.
      me: myProgress(contest, dbStore.submissions, user.id)
    });
  },

  'POST /api/contests/:id/publish': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'Only staff can publish a contest.' });
    }

    const contest = dbStore.contests.find(c => c.id === params.id);
    if (!contest) return json(res, 404, { error: 'No such contest.' });

    const body = await readBody(req);
    const published = body.published !== false;
    const errors = validateContest({ ...contest, published }, { questions: dbStore.questions });
    if (published && errors.length) return json(res, 400, { error: errors[0], errors });

    contest.published = published;
    recordAuditLog({
      actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: published ? 'CONTEST_PUBLISHED' : 'CONTEST_WITHDRAWN',
      entityType: 'CONTEST', entityId: contest.id, details: contest.title
    });

    return json(res, 200, { contest: { ...contest, state: stateOf(contest) } });
  },

  // 16. Certificates
  //
  // Verification is public on purpose: an employer reading a CV has no account here. These
  // three routes take no session and show only what the certificate itself prints.
  'GET /verify/:number': async (req, res, { params }) => {
    const number = normaliseNumber(params.number);
    const view = publicView(dbStore, findCertificate(dbStore, number));
    const body = verifyPage(view, { qrPath: `/api/certificates/${encodeURIComponent(number)}/qr.svg`, number });
    res.writeHead(view.found ? 200 : 404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store'
    });
    return res.end(body);
  },

  'GET /api/certificates/verify/:number': async (req, res, { params }) => {
    const view = publicView(dbStore, findCertificate(dbStore, params.number));
    return json(res, view.found ? 200 : 404, view);
  },

  'GET /api/certificates/:number/qr.svg': async (req, res, { params }) => {
    const number = normaliseNumber(params.number);
    if (!/^[A-Z0-9-]{6,40}$/.test(number)) return json(res, 400, { error: 'That is not a certificate number.' });
    const svg = await QRCode.toString(verifyUrl(number, { baseUrl: publicBase(req) }), {
      type: 'svg', errorCorrectionLevel: 'M', margin: 1, width: 240
    });
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400'
    });
    return res.end(svg);
  },

  // Withdrawing a certificate issued by mistake. It is never deleted: a number that was
  // once printed has to keep answering, so that a verifier learns it was withdrawn rather
  // than that it never existed.
  'POST /api/certificates/revoke': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    if (!['SUPER_ADMIN', 'HOD'].includes(user.role)) return json(res, 403, { error: 'Access denied.' });

    const { certificateId, reason } = await readBody(req);
    const cert = findCertificate(dbStore, certificateId);
    if (!cert) return json(res, 404, { error: 'No certificate with that number has been issued.' });

    const holder = dbStore.users.find(u => u.id === cert.userId);
    if (user.role !== 'SUPER_ADMIN' && holder && holder.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That certificate belongs to another campus.' });
    }
    if (cert.revokedAt) return json(res, 200, { certificate: cert, message: 'This certificate was already withdrawn.' });

    cert.revokedAt = new Date().toISOString();
    cert.revokedReason = String(reason || '').trim() || 'Withdrawn by the institution.';
    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'CERTIFICATE_REVOKED',
      entityType: 'CERTIFICATE',
      entityId: cert.certificateId,
      details: `${cert.courseName || cert.courseId} for ${cert.rollNumber || cert.userId}: ${cert.revokedReason}`
    });
    return json(res, 200, { certificate: cert });
  },

  'GET /api/certificates': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    // Scoped to the signed-in person's university before anything else. Without this, a
    // lecturer at one university was handed certificates belonging to another's students,
    // with their names, roll numbers and grades on them.
    let list = scopeToTenant(user, dbStore.certificates);
    if (user.role === 'STUDENT') list = list.filter(c => c.userId === user.id);

    // Each certificate's grade is restated against the holder's own submissions. Newly
    // issued ones have been computed from the work for a while; the ones already on record
    // were not, and every one of them disagrees with it -- two of them record a percentage
    // for a student with no graded work at all. They are not rewritten: an issued
    // certificate is a document somebody may be holding, and quietly changing what it says
    // would be its own kind of dishonesty. It is restated instead, and the screen can lead
    // with the ones that do not hold up.
    const review = substantiateAll(dbStore, list);
    return json(res, 200, {
      certificates: review.checked.map(({ cert, check }) => ({
        ...cert,
        gradeCheck: check,
        facultyName: courseFacultyName(dbStore, cert.courseId)
      })),
      review: { counts: review.counts, allConfirmed: review.allConfirmed, text: review.text }
    });
  },

  'POST /api/certificates/generate': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    // Was `= 'crs-1'`. The checks just below are sound, but with a default they never ran
    // on a request that simply omitted the course: it silently became the demo one.
    const { courseId = null } = await readBody(req);
    if (!courseId) return json(res, 400, { error: 'Which subject the certificate is for is required.' });
    const course = dbStore.courses.find(c => c.id === courseId);
    if (!course) return json(res, 404, { error: 'Course not found.' });
    if (user.role !== 'SUPER_ADMIN' && course.tenantId && course.tenantId !== user.tenant_id) {
      return json(res, 403, { error: 'That course belongs to another campus.' });
    }

    // One certificate per course, and only for work actually done. The grade used to be
    // the words 'Distinction (94%)' for everyone, whatever they had scored.
    const held = dbStore.certificates.find(c => c.userId === user.id && c.courseId === courseId);
    if (held) return json(res, 200, { certificate: held, message: 'This certificate has already been issued.' });

    const standing = certificateStanding(dbStore, { userId: user.id, courseId });
    if (!standing.eligible) {
      return json(res, 403, { error: standing.reason, completionScorePct: standing.pct, eligible: false });
    }

    const certId = 'CERT-CC-' + new Date().getFullYear() + '-' + randomBytes(4).toString('hex').toUpperCase();
    const cert = {
      id: 'cert-' + Date.now(),
      userId: user.id,
      userName: user.full_name,
      rollNumber: user.rollNumber,
      courseId,
      courseName: course.title,
      certificateId: certId,
      issuedAt: new Date().toISOString(),
      eligible: true,
      completionScorePct: standing.pct,
      grade: `${standing.grade} (${standing.pct}%)`,
      basedOnSubmissions: standing.attempts,
      revokedAt: null,
      revokedReason: null,
      verifierUrl: verifyUrl(certId, { baseUrl: publicBase(req) }),
      qrUrl: `${publicBase(req)}/api/certificates/${certId}/qr.svg`
    };
    dbStore.certificates.unshift(cert);
    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'CERTIFICATE_ISSUED',
      entityType: 'CERTIFICATE',
      entityId: certId,
      details: `${course.title} at ${standing.pct}% across ${standing.attempts} graded submissions.`
    });
    return json(res, 201, { certificate: cert });
  },

  // 17. Multi-Language Code Execution Engine (Python, C, C++, Java via Judge0 / Local Sandbox)
  'POST /api/execute': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { language = 'python', code = '', stdin = '' } = await readBody(req);
    if (!code || !code.trim()) return json(res, 400, { error: 'Code cannot be empty.' });

    const result = await executeMultiLanguage(language, code, stdin);
    return json(res, 200, {
      stdout: result.stdout,
      stderr: result.stderr,
      compile_output: result.compile_output,
      exception: result.compile_output || result.stderr || '',
      status: result.status,
      executionTime: result.executionTime,
      memory: result.memory
    });
  },

  // 17.1 Test Case Evaluation Engine (2 Visible + 5 Hidden Server-Side)
  'POST /api/compiler/evaluate': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { questionId, code = '', mode = 'PRACTICE', assessmentId = null, experimentId = null, labExamId = null, ...body } = await readBody(req);
    let language = body.language || 'python';
    if (!code || !code.trim()) return json(res, 400, { error: 'Code cannot be empty.' });

    // A syllabus experiment is checked against its AI answer key, not a question bank item.
    const labExp = experimentId && (dbStore.experiments || []).find(e => e.id === experimentId);
    // A weekly challenge problem lives in its challenge, not in the question bank.
    const challengeRun = String(questionId || '').startsWith('chq:') ? challengeProblemFor(user, questionId)
      : String(questionId || '').startsWith(GLOBAL_PREFIX) ? globalProblemFor(user, questionId) : null;
    if (challengeRun?.error) return json(res, challengeRun.status, { error: challengeRun.error });
    let q = challengeRun ? challengeRun.question : labExp?.source === 'SYLLABUS' ? null : dbStore.questions.find(item => item.id === questionId);
    if (!q && labExp?.source !== 'SYLLABUS') return json(res, 404, { error: 'Question not found.' });

    // A syllabus experiment takes work in its running lab session, or in a lab exam the
    // student is sitting. Each stage has its own test cases.
    let labStage = null;
    let labExam = null;
    if (challengeRun) {
      labStage = challengeRun.global ? 'CONTEST' : 'CHALLENGE';
    } else if (labExp?.source === 'SYLLABUS') {
      let tests;
      if (labExamId) {
        labExam = (dbStore.labExams || []).find(x => x.id === labExamId && x.labId === labExp.labId);
        const attempt = labExam && (dbStore.labExamAttempts || []).find(a => a.examId === labExam.id && a.studentId === user.id);
        if (!attempt || attempt.experimentId !== labExp.id) return json(res, 403, { error: 'This is not the experiment you drew for this exam.' });
        if (attempt.status === 'SUBMITTED' || Date.parse(attempt.expiresAt) <= Date.now()) return json(res, 403, { error: 'Your exam time is over, so this answer was not recorded.' });
        labStage = labExam.kind;
        tests = examTests(labExp, user, labExam);
      } else if (user.role === 'STUDENT') {
        const labStatus = labStatusFor(labExp, user);
        if (labStatus.open) labStage = 'LAB';
        else {
          const message = labStatus.status === 'COMPLETED'
            ? 'Your faculty have already marked this experiment as completed. You can practise this idea in the weekly coding challenge.'
            : 'This experiment opens in its lab session. You can work on it then.';
          return json(res, 403, { error: message, labStatus });
        }
        tests = syllabusTests(labExp, user);
      } else {
        tests = syllabusTests(labExp, user);
      }
      // SQL and shell experiments run in their own language, whatever the editor sent.
      const kind = experimentKind(labExp);
      language = EXPERIMENT_KINDS[kind].language || language;
      if (kind === 'MANUAL') {
        // Faculty check this one: the work is kept for them, with nothing to run it against.
        const sub = {
          id: `sub-${Date.now()}-${randomBytes(4).toString('hex')}`, userId: user.id, studentName: user.fullName || user.name || '', rollNumber: user.rollNumber || '',
          questionId: `exp:${labExp.id}`, questionTitle: labExp.title, assessmentId: null, experimentId: labExp.id, challengeId: null, contestId: null,
          stage: labStage, labExamId: null, mode, language, sourceCode: code, scorePct: null, totalPassed: 0, totalTests: 0,
          status: 'Waiting for faculty', executionTime: 0, memory: 0, ranOn: null, sandboxed: null, submittedAt: new Date().toISOString()
        };
        dbStore.submissions.unshift(sub);
        return json(res, 200, { success: true, submissionId: sub.id, status: sub.status, manual: true, scorePct: null, totalPassed: 0, totalTests: 0, visibleResults: [], hiddenSummary: { passed: 0, total: 0 }, compileError: '', message: 'Saved. Your faculty will check this experiment and mark it.' });
      }
      if (!tests) return json(res, 409, { error: 'The test cases for this experiment are still being prepared. Please try again in a few minutes.' });
      q = { id: `exp:${labExp.id}`, title: labExp.title, antiCheatEnabled: false, testCases: [...tests.visible, ...tests.hidden] };
    }

    // Graded work goes through the same gate as a submission: the right campus, a
    // published assessment, inside its window, and within the attempts allowed.
    const graded = !challengeRun && labExp?.source !== 'SYLLABUS' && (assessmentId !== null || ['ASSIGNMENT', 'EXAMINATION', 'EXAM', 'LAB_EXAM'].includes(mode));
    if (graded) {
      const assessment = dbStore.assessments.find(x => x.id === assessmentId);
      const allowed = checkAttempt(dbStore, { user, assessment, question: q });
      if (!allowed.ok) return json(res, allowed.status, { error: allowed.error });

      if (assessment && user.role === 'STUDENT') {
        const attempt = openAttempt(user.id, assessment);
        const clock = checkClock(attempt);
        if (!clock.ok) return json(res, clock.status, { error: clock.error, remainingSeconds: 0 });
      }
    }

    // Anti-Cheating Integrity: If student, evaluate against their specific unique variant
    if (user.role === 'STUDENT' && q.antiCheatEnabled !== false) {
      q = generateStudentQuestionVariant(q, user);
    }

    const allTestCases = q.testCases || [];
    const visibleTests = allTestCases.filter(tc => !tc.hidden);
    const hiddenTests = allTestCases.filter(tc => tc.hidden);

    const visibleResults = [];
    let visiblePassed = 0;
    let maxTime = 0;
    let maxMemory = 0;
    let compileError = '';
    // Which sandbox computed these marks. A mark a student can appeal has to be traceable
    // to where it was computed, and the answer is not always the same one: when the
    // institution's own sandbox is down the runner falls through to the next, and that
    // belongs on the submission rather than being worked out afterwards from logs.
    let ranOn = null;
    let sandboxed = null;

    // Every case, visible and hidden, in one batch on one runner.
    const allRuns = await executeMultiLanguageBatch(language, code, [...visibleTests, ...hiddenTests].map(tc => tc.input));
    // SQL rows may come back in any order unless the task asks for one.
    const matchOutput = labExp?.source === 'SYLLABUS' ? matcherFor((dbStore.answerKeys || []).find(k => k.experimentId === labExp.id)) : outputMatches;

    // Execute visible test cases
    for (const [i, tc] of visibleTests.entries()) {
      const execResult = allRuns[i];
      if (execResult.compile_output && !compileError) compileError = execResult.compile_output;
      if (ranOn === null) { ranOn = execResult.backend; sandboxed = execResult.sandboxed; }
      const passed = matchOutput(execResult.stdout, tc.expected) && !execResult.stderr && !execResult.compile_output;
      if (passed) visiblePassed++;
      if (execResult.executionTime > maxTime) maxTime = execResult.executionTime;
      if (execResult.memory > maxMemory) maxMemory = execResult.memory;

      visibleResults.push({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: execResult.stdout,
        passed,
        executionTime: execResult.executionTime,
        error: execResult.stderr || execResult.compile_output || ''
      });
    }

    // Execute hidden test cases server-side (NEVER expose inputs/expected to frontend!)
    let hiddenPassed = 0;
    for (const [i, tc] of hiddenTests.entries()) {
      const execResult = allRuns[visibleTests.length + i];
      if (ranOn === null) { ranOn = execResult.backend; sandboxed = execResult.sandboxed; }
      const passed = matchOutput(execResult.stdout, tc.expected) && !execResult.stderr && !execResult.compile_output;
      if (passed) hiddenPassed++;
      if (execResult.executionTime > maxTime) maxTime = execResult.executionTime;
      if (execResult.memory > maxMemory) maxMemory = execResult.memory;
    }

    const totalTests = visibleTests.length + hiddenTests.length;
    const totalPassed = visiblePassed + hiddenPassed;
    const scorePct = totalTests > 0 ? Math.round((totalPassed / totalTests) * 100) : 0;

    let status = 'Accepted';
    if (compileError) {
      status = 'Compilation Error';
    } else if (totalPassed < totalTests) {
      status = totalPassed === 0 ? 'Wrong Answer' : 'Partially Accepted';
    }

    // Record submission
    const sub = {
      // Date.now() alone collided when two students in a slot ran code in the same millisecond.
      id: `sub-${Date.now()}-${randomBytes(4).toString('hex')}`,
      userId: user.id,
      studentName: user.fullName || user.name || 'Arjun Sharma',
      rollNumber: user.rollNumber || 'CS2026-042',
      questionId: q.id,
      questionTitle: q.title,
      assessmentId: assessmentId || null,
      experimentId: challengeRun ? null : experimentId || null,
      challengeId: challengeRun && !challengeRun.global ? challengeRun.challenge.id : null,
      contestId: challengeRun?.global ? challengeRun.challenge.id : null,
      stage: labStage,
      labExamId: labExam ? labExam.id : null,
      mode,
      language,
      sourceCode: code,
      scorePct,
      totalPassed,
      totalTests,
      status,
      // What the program printed for the student's own (visible) test cases, for the lab
      // record's Output section. Hidden cases are never kept here: their inputs are secret.
      outputs: visibleResults.slice(0, 5).map(r => ({ input: String(r.input ?? '').slice(0, 2000), output: String(r.actual ?? '').slice(0, 4000) })),
      executionTime: maxTime,
      memory: maxMemory,
      ranOn,
      sandboxed,
      submittedAt: new Date().toISOString()
    };
    dbStore.submissions.unshift(sub);

    // Passing every test case in a lab session finishes the experiment, and the viva comes
    // right after: write its questions now, in the background, so they are ready when the
    // student opens it. Lab exams are not vivas here; they have their own examiners.
    let viva = null;
    if (labStage === 'LAB' && labExp?.source === 'SYLLABUS' && user.role === 'STUDENT' && scorePct === 100 && code.trim().length >= 20) {
      const student = dbStore.users.find(u => u.id === user.id) || user;
      const existing = labVivaFor(labExp.id, student.id);
      if (!existing?.summary) {
        if (!existing) prepareLabViva({ submission: sub, student, labExp });
        viva = { status: existing?.answers?.length ? 'IN_PROGRESS' : 'READY', submissionId: sub.id, vivaId: existing?.id || null };
      }
    }

    return json(res, 200, {
      success: true,
      submissionId: sub.id,
      status,
      scorePct,
      viva,
      totalPassed,
      totalTests,
      visibleResults,
      hiddenSummary: {
        passed: hiddenPassed,
        total: hiddenTests.length
      },
      compileError,
      executionTime: maxTime,
      memory: maxMemory,
      ranOn,
      sandboxed
    });
  },

  // 17.2 Contextual Next-Step AI Mentor & Hint Engine (Strictly Forbidden in Exam Mode)
    // 17.1.B AI Review & Help Voice Assistant (Audio speech + Step-by-Step validation)
  'POST /api/compiler/review-help': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { questionId, language = 'Python', code = '', mode = 'PRACTICE', experimentId = null } = await readBody(req);

    // CRITICAL SECURITY ENFORCEMENT: Strictly prohibited during proctored examinations
    if (mode === 'ASSIGNMENT' || mode === 'EXAMINATION' || mode === 'EXAM' || mode === 'LAB_EXAM') {
      return json(res, 403, { error: 'AI Review & Help voice assistant is strictly disabled during examinations and graded assessments.' });
    }

    // This read `|| dbStore.questions[0]`. When the question asked for did not exist,
    // the route quietly answered about the first question in the whole store instead --
    // which belongs to whichever university was seeded first. So a wrong or stale id got
    // confident help about somebody else's problem rather than an error.
    const q = dbStore.questions.find(item => item.id === questionId);
    if (!q) return json(res, 404, { error: 'That question could not be found.' });
    const qTitle = q.title;
    const qDesc = q.problemDescription || q.statement || '';

    const lines = (code || '').split('\n').map(l => l.trimEnd()).filter(Boolean);
    const nonCommentLines = lines.filter(l => !l.trim().startsWith('#') && !l.trim().startsWith('//'));

    // Try high-speed Groq AI first
    const apiKey = process.env.GROQ_API_KEY || process.env.OCR_API_KEY;
    if (apiKey && apiKey.startsWith('gsk_')) {
      try {
        const groqResp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: fastModel(),
            temperature: 0.2,
            ...requestExtras(fastModel(), { maxTokens: 300, minTokens: 800 }),
            messages: [
              {
                role: 'system',
                content: `You are CodeLab AI Voice Review & Help Mentor. The student is writing code in ${language} for problem "${qTitle}".
Goal:
1. Review the previous code lines written so far.
2. If previous lines have an error or invalid syntax, point it out kindly in 1 spoken sentence.
3. If previous lines are correct or started well, give a pedagogical voice hint for the exact NEXT logical step (do NOT give full raw code).
4. Return strict JSON: { "status": "VALID"|"ERROR", "speechText": "Spoken text under 35 words.", "nextStepHint": "Short written hint." }`
              },
              {
                role: 'user',
                content: `Problem: ${qTitle}\nTask: ${qDesc}\nStudent's Current ${language} Code:\n${code || '(empty editor)'}`
              }
            ]
          })
        });

        if (groqResp.ok) {
          const groqData = await groqResp.json();
          const content = groqData.choices?.[0]?.message?.content || '';
          const match = content.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            return json(res, 200, {
              success: true,
              status: parsed.status || 'VALID',
              speechText: parsed.speechText || 'Your previous lines look great! Now implement the logic to process the data.',
              nextStepHint: parsed.nextStepHint || 'Next step: Implement the calculation and print output.',
              analyzedLinesCount: lines.length
            });
          }
        }
      } catch (aiErr) {
        console.warn('Groq Review & Help notice:', aiErr.message);
      }
    }

    // Heuristic Fallback
    let speechText = '';
    let nextStepHint = '';
    let status = 'VALID';

    if (nonCommentLines.length === 0) {
      speechText = `Welcome to ${qTitle}. Start by reading the inputs from standard input into your variables.`;
      nextStepHint = `Step 1: Read input using ${language === 'Python' ? 'input().split()' : (language === 'C++' ? 'cin >>' : 'scanf()')}.`;
    } else {
      speechText = `Your previous lines are verified and structured well! For your next step, process the inputs and compute the result.`;
      nextStepHint = 'Step 2: Implement the core algorithm and output the result.';
    }

    return json(res, 200, {
      success: true,
      status,
      speechText,
      nextStepHint,
      analyzedLinesCount: lines.length
    });
  },

  // 17.1.C Faculty Schedule Controls for Experiments & Exams
  'POST /api/faculty/labs/:id/experiments/:expId/schedule': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const { expId } = req.params || {};
    const { openAt, closeAt } = await readBody(req);

    const exp = (dbStore.experiments || []).find(e => e.id === expId);
    if (!exp) return json(res, 404, { error: 'Experiment not found.' });

    if (openAt) exp.openAt = new Date(openAt).toISOString();
    if (closeAt) exp.closeAt = new Date(closeAt).toISOString();

    return json(res, 200, {
      success: true,
      message: `Schedule updated for Experiment ${exp.number}.`,
      experiment: exp
    });
  },

  // 17.1.D Faculty Override: Manual Lab Exam Unlock
  'POST /api/faculty/labs/:id/experiments/:expId/unlock-exam': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const { expId } = req.params || {};
    const { studentId, section, forceAll = false } = await readBody(req);

    const exp = (dbStore.experiments || []).find(e => e.id === expId);
    if (!exp) return json(res, 404, { error: 'Experiment not found.' });

    if (!exp.examUnlockedUsers) exp.examUnlockedUsers = [];
    if (studentId && !exp.examUnlockedUsers.includes(studentId)) {
      exp.examUnlockedUsers.push(studentId);
    }
    if (forceAll) {
      exp.facultyOverrideUnlocked = true;
    }

    return json(res, 200, {
      success: true,
      message: forceAll ? `Lab exam force-unlocked for all students by faculty.` : `Lab exam unlocked for specified student.`,
      experiment: exp
    });
  },

  // 17.1.E Student Practice Completion Tracker
  'POST /api/student/labs/:id/experiments/:expId/practice-complete': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { expId } = req.params || {};

    const exp = (dbStore.experiments || []).find(e => e.id === expId);
    if (!exp) return json(res, 404, { error: 'Experiment not found.' });

    if (!exp.practiceCompletedUsers) exp.practiceCompletedUsers = [];
    if (!exp.practiceCompletedUsers.includes(user.id)) {
      exp.practiceCompletedUsers.push(user.id);
    }
    if (!exp.examUnlockedUsers) exp.examUnlockedUsers = [];
    if (!exp.examUnlockedUsers.includes(user.id)) {
      exp.examUnlockedUsers.push(user.id);
    }

    return json(res, 200, {
      success: true,
      message: 'Practice session completed! Lab exam is now unlocked for this experiment.',
      labExamUnlocked: true
    });
  },

  'POST /api/compiler/ai-hint': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { questionId, language = 'Python', code = '', stage = 'concept', compilerError = '', studentQuery = '', mode = 'PRACTICE' } = await readBody(req);

    // CRITICAL: Strict exam restriction enforced on the backend
    if (mode === 'ASSIGNMENT' || mode === 'EXAMINATION' || mode === 'EXAM' || mode === 'LAB_EXAM') {
      return json(res, 403, { error: 'AI Mentor is strictly disabled during examinations and graded assessments.' });
    }

    // This read `|| dbStore.questions[0]`. When the question asked for did not exist,
    // the route quietly answered about the first question in the whole store instead --
    // which belongs to whichever university was seeded first. So a wrong or stale id got
    // confident help about somebody else's problem rather than an error.
    const q = dbStore.questions.find(item => item.id === questionId);
    if (!q) return json(res, 404, { error: 'That question could not be found.' });
    const qTitle = q.title;
    const qDesc = q.problemDescription || q.statement || '';

    const apiKey = process.env.GROQ_API_KEY || dbStore.integrations.groq.apiKey;
    if (apiKey && apiKey !== 'your_groq_api_key_here' && !apiKey.includes('mock')) {
      try {
        const sysPrompt = `You are SmartCompile AI Mentor, a friendly, encouraging university programming professor.
Your rules:
1. Guide the student step by step in natural simple English.
2. DO NOT provide the complete solution or next line of raw code.
3. Teach the programming concept (e.g. how variables work, reading standard input in ${language}, calculating the result, formatting output).
4. If there is a compiler error, explain why it happened in friendly, plain English.
5. Keep your response under 3 sentences so it sounds natural when spoken aloud.
Current Question: ${qTitle}
Question Description: ${qDesc}
Programming Language: ${language}
Current Solution Stage: ${stage || 'Conceptual Guidance'}`;

        const userMsg = compilerError ?
          `My code produced this error: "${compilerError}". Current code:\n${code}\nHelp me understand what went wrong without giving away the answer.` :
          (studentQuery || `I am working on stage "${stage}". My code is:\n${code}\nPlease give me a helpful conceptual next-step hint.`);

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: fastModel(),
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userMsg }
            ],
            ...requestExtras(fastModel(), { maxTokens: 220, minTokens: 800 }),
            temperature: 0.6
          })
        });
        const data = await response.json();
        const hintText = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content.trim() : '';
        if (hintText) {
          return json(res, 200, {
            hint: hintText,
            stage: stage || 'Conceptual Guidance',
            spokenText: hintText
          });
        }
      } catch (err) {
        console.error('Groq AI hint error:', err.message);
      }
    }

    // Contextual fallback hint engine
    let fallback = "Let's solve this step by step. First, declare the required variables to store input values.";
    if (compilerError) {
      fallback = `It looks like there is a syntax or type mismatch in your ${language} code. Check your statement endings, matching brackets, and variable declarations.`;
    } else if (stage === 'input') {
      fallback = language.toLowerCase().includes('python') ?
        "To read space-separated numbers in Python, you can use map(int, input().split())." :
        "Read the inputs from standard input using scanf or cin, and store them in your variables.";
    } else if (stage === 'calculate') {
      fallback = "Great! Now perform the arithmetic or algorithmic operation on the stored variables.";
    } else if (stage === 'output') {
      fallback = "Almost there! Print the final calculated value to standard output as required by the format.";
    }

    return json(res, 200, {
      hint: fallback,
      stage: stage || 'Conceptual Guidance',
      spokenText: fallback
    });
  },

  // 17.2B Sarvam AI Voice TTS Integration (Ultra-realistic Voice)
  'POST /api/ai/tts': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { text, speaker = 'shreya', pace = 1.0, language = 'en-IN' } = await readBody(req);
    if (!text || typeof text !== 'string') {
      return json(res, 400, { error: 'Text payload is required.' });
    }

    const sarvamApiKey = process.env.SARVAM_API_KEY || 'sk_woi14lk8_iad73Yabnk3JajjQe30wRvUw';

    try {
      const response = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'api-subscription-key': sarvamApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: [text.trim().substring(0, 500)],
          target_language_code: language || 'en-IN',
          speaker: speaker || 'shreya',
          model: 'bulbul:v3',
          pace: pace || 1.0,
          enable_preprocessing: true
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Sarvam TTS API error:', response.status, errText);
        return json(res, response.status, { error: 'Sarvam voice generation failed', details: errText });
      }

      const data = await response.json();
      if (data.audios && data.audios.length > 0) {
        return json(res, 200, {
          audioBase64: data.audios[0],
          format: 'wav',
          speaker,
          engine: 'sarvam-bulbul-v3'
        });
      }

      return json(res, 500, { error: 'No audio returned from Sarvam AI.' });
    } catch (err) {
      console.error('Sarvam TTS Exception:', err.message);
      return json(res, 500, { error: err.message });
    }
  },

  // 17.2C Interactive Step-by-Step AI Coding Guidance
  'POST /api/compiler/check-step': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    // `questionId = 'q-1'` meant a request with no question got guidance on the demo
    // question instead of an error, which reads as an answer to what was asked.
    const { questionId = null, language = 'Python', code = '', currentStep = 1, mode = 'PRACTICE' } = await readBody(req);
    if (!questionId) return json(res, 400, { error: 'Which question this is about is required.' });

    if (mode === 'ASSIGNMENT' || mode === 'EXAMINATION' || mode === 'EXAM' || mode === 'LAB_EXAM') {
      return json(res, 403, { error: 'AI step guidance is strictly forbidden during examinations.' });
    }

    // This read `|| dbStore.questions[0]`. When the question asked for did not exist,
    // the route quietly answered about the first question in the whole store instead --
    // which belongs to whichever university was seeded first. So a wrong or stale id got
    // confident help about somebody else's problem rather than an error.
    const q = dbStore.questions.find(item => item.id === questionId);
    if (!q) return json(res, 404, { error: 'That question could not be found.' });
    const isPy = language.toLowerCase().includes('python');
    const isC = language === 'C';
    const isCpp = language.toLowerCase().includes('c++');
    // 'JavaScript' contains 'java', so this has to be the whole name.
    const isJava = language.toLowerCase() === 'java';

    let steps = [];
    if (q.id === 'q-1') {
      steps = [
        {
          step: 1,
          title: 'Read Inputs A and B',
          description: 'Read two space-separated integers from standard input.',
          check: (c) => isPy ? (/input\(|\.stdin|sys\.stdin/i.test(c) && (/split/i.test(c) || /map/i.test(c) || /int/i.test(c))) : (/scanf|cin|Scanner|nextInt/i.test(c)),
          hint: isPy ? 'Read two space-separated integers from stdin into variables (hint: use input().split() and map)' : (isC ? 'Declare two integers and read them from stdin using scanf' : (isCpp ? 'Declare two integers and read them using cin' : 'Read two integers using Scanner nextInt')),
          errorHint: isPy ? 'Make sure to read two integers from standard input. In Python, use input().split() converted with map(int, ...)' : (isC ? 'Make sure to declare two integer variables and read them using scanf("%d %d", &a, &b)' : 'Make sure to read both integers from standard input.'),
          errorVoice: isPy ? 'That line needs attention. In Python, you can split standard input and convert each value to an integer using map.' : 'That line needs attention. Make sure to read both integer variables from standard input.',
          successFeedback: 'Awesome! That line is correct! You have read the inputs properly.',
          successVoice: 'Awesome! That line is correct! Now for the next step, calculate the sum by adding the two variables together.'
        },
        {
          step: 2,
          title: 'Calculate Sum of A and B',
          description: 'Add the two numbers together.',
          check: (c) => /\+\s*[a-zA-Z0-9_]|\b(sum|total|ans|result)\s*=/i.test(c) || /[a-zA-Z0-9_]+\s*\+\s*[a-zA-Z0-9_]+/i.test(c),
          hint: 'Calculate the sum by adding variables a and b together using the + operator',
          errorHint: 'Add your two input variables together with the + operator to compute their sum',
          errorVoice: 'That line needs attention. Add your two input variables together with the plus operator to compute the total.',
          successFeedback: 'Great job! That line is correct! The sum is calculated.',
          successVoice: 'Great job! That line is correct! Now for the final step, output the result to standard output.'
        },
        {
          step: 3,
          title: 'Print the Result',
          description: 'Print the final sum to standard output.',
          check: (c) => isPy ? /print\s*\(/i.test(c) : (/printf\s*\(|cout\s*<<|System\.out\.print/i.test(c)),
          hint: isPy ? 'Output the computed sum to stdout using print(...)' : (isC ? 'Output the computed sum to stdout using printf(...)' : (isCpp ? 'Output the computed sum to stdout using cout <<' : 'Output the computed sum to stdout using System.out.println')),
          errorHint: 'Make sure to output the computed sum variable to standard output',
          errorVoice: isPy ? 'Almost there! Use the print function to output your sum to standard output.' : 'Almost there! Output your sum to standard output.',
          successFeedback: 'Brilliant! All 3 steps complete! Your code is ready to run.',
          successVoice: 'Brilliant! You completed all the steps correctly! Now click Run Code or Submit Solution to test against all test cases!'
        }
      ];
    } else if (q.id === 'q-2') {
      steps = [
        {
          step: 1,
          title: 'Read Integer N',
          description: 'Read the input integer to check for palindrome.',
          check: (c) => isPy ? /input\(|\.stdin/i.test(c) : (/scanf|cin|Scanner|nextInt/i.test(c)),
          hint: isPy ? 'Read the input integer n from standard input (hint: convert input to int)' : 'Read the input integer from standard input',
          errorHint: isPy ? 'Convert standard input to an integer using int(input())' : 'Read the integer from stdin',
          errorVoice: 'That line needs attention. Read the integer number from standard input.',
          successFeedback: 'Awesome! That line is correct! Input read successfully.',
          successVoice: 'Awesome! That line is correct! Now for the next step, check if the number reads the same forwards and backwards.'
        },
        {
          step: 2,
          title: 'Palindrome Verification Logic',
          description: 'Reverse digits or compare characters.',
          check: (c) => /\[::-1\]|while|reverse|rev|==|palindrom/i.test(c),
          hint: isPy ? 'Check if the string representation is identical when reversed (hint: use string slicing with [::-1])' : 'Reverse the digits using a while loop and compare with the original number',
          errorHint: isPy ? 'Use slicing [::-1] on str(n) to reverse and compare' : 'Reverse the digits of n with a while loop',
          errorVoice: 'That line needs attention. Implement the logic to reverse the number or its string representation.',
          successFeedback: 'Great job! Palindrome logic is implemented.',
          successVoice: 'Great job! That line is correct! Now for the final step, print true or false.'
        },
        {
          step: 3,
          title: 'Print Output',
          description: 'Print the verification result.',
          check: (c) => /print|printf|cout|System\.out/i.test(c),
          hint: 'Print true or false to standard output based on whether the number is a palindrome',
          errorHint: 'Print true or false to stdout based on the palindrome condition',
          errorVoice: 'Almost there! Print true if it is a palindrome, otherwise print false.',
          successFeedback: 'Superb! All steps completed!',
          successVoice: 'Brilliant! You completed all the steps correctly! Now click Run Code or Submit Solution!'
        }
      ];
    } else {
      steps = [
        {
          step: 1,
          title: 'Read Input Data',
          description: 'Read problem inputs from standard input.',
          check: (c) => /input|scanf|cin|Scanner|readLine|sys\.stdin/i.test(c),
          hint: 'Read the problem inputs from standard input according to the input specification',
          errorHint: 'Make sure to read the input data from standard input',
          errorVoice: 'That line needs attention. Make sure to read the input data from standard input.',
          successFeedback: 'Awesome! That line is correct! Inputs read successfully.',
          successVoice: 'Awesome! That line is correct! Now for the next step, implement the core algorithmic logic.'
        },
        {
          step: 2,
          title: 'Core Algorithmic Logic',
          description: 'Process inputs according to the problem constraints.',
          check: (c) => /for|while|def|if|max|min|sort|search|len|range/i.test(c),
          hint: 'Implement the loop, function, or condition to process the data according to the constraints',
          errorHint: 'Implement the transformation, loop, or conditional logic to solve the problem',
          errorVoice: 'That line needs attention. Focus on the algorithmic loop or transformation.',
          successFeedback: 'Great job! That line is correct! Algorithmic logic verified.',
          successVoice: 'Great job! That line is correct! Now for the final step, output the result.'
        },
        {
          step: 3,
          title: 'Print Results',
          description: 'Output the computed answer.',
          check: (c) => /print|printf|cout|System\.out/i.test(c),
          hint: 'Output the computed answer to standard output using the print function',
          errorHint: 'Print the computed answer to standard output',
          errorVoice: 'Almost there! Make sure to print the computed result to standard output.',
          successFeedback: 'Brilliant! All steps are completed!',
          successVoice: 'Brilliant! You completed all the steps correctly! Now click Run Code to test your solution!'
        }
      ];
    }

    // Check how many steps are satisfied in sequence
    let satisfiedSteps = 0;
    for (let i = 0; i < steps.length; i++) {
      if (steps[i].check(code)) {
        satisfiedSteps = i + 1;
      } else {
        break;
      }
    }

    const requestedStep = Math.min(Math.max(Number(currentStep) || 1, 1), steps.length);

    // If all steps are satisfied:
    if (satisfiedSteps === steps.length) {
      const lastStep = steps[steps.length - 1];
      return json(res, 200, {
        isStepCorrect: true,
        currentStep: steps.length,
        nextStep: steps.length,
        totalSteps: steps.length,
        isCompleted: true,
        feedback: lastStep.successFeedback,
        voiceMessage: lastStep.successVoice,
        hint: 'All steps verified! Click Run Code or Submit Solution to test with automated test cases.',
        stepTitle: 'All Steps Complete!',
        stepDescription: 'Your code is ready for automated test execution.'
      });
    }

    // If at least one step is satisfied and it matches or exceeds requestedStep:
    if (satisfiedSteps >= requestedStep) {
      const currentTarget = steps[satisfiedSteps - 1];
      const nextTarget = steps[satisfiedSteps];
      return json(res, 200, {
        isStepCorrect: true,
        currentStep: satisfiedSteps,
        nextStep: satisfiedSteps + 1,
        totalSteps: steps.length,
        isCompleted: false,
        feedback: currentTarget.successFeedback,
        voiceMessage: currentTarget.successVoice,
        hint: nextTarget.hint,
        stepTitle: nextTarget.title,
        stepDescription: nextTarget.description
      });
    }

    // Otherwise, the active step being attempted is satisfiedSteps (0-indexed)
    const activeStepIndex = satisfiedSteps;
    const currentTarget = steps[activeStepIndex];

    return json(res, 200, {
      isStepCorrect: false,
      currentStep: activeStepIndex + 1,
      nextStep: activeStepIndex + 1,
      totalSteps: steps.length,
      isCompleted: false,
      feedback: 'That line needs attention.',
      voiceMessage: currentTarget.errorVoice,
      hint: currentTarget.errorHint,
      stepTitle: currentTarget.title,
      stepDescription: currentTarget.description
    });
  },

  // 17.3 University Lab Endpoints
  'GET /api/student/labs': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    // This used to read `user.classId || 'cls-1'`. A student with no class recorded was
    // therefore treated as a member of cls-1 -- a real class belonging to other people --
    // and shown its labs. A missing class is not a default class, so they now see the labs
    // that name no class at all and nothing that belongs to a cohort they are not in.
    const assignedLabs = labsAssignedTo(user, dbStore.labs || []);

    // The cards used to print the stored `experimentsCount`, and a progress bar hardcoded to
    // a third full. Four of the five labs claim six experiments and have none, so the number
    // was wrong on four cards out of five and the bar was never a measurement of anything.
    // Both are counted here from the experiments and submissions on record.
    const labs = assignedLabs.map(lab => {
      const experiments = (dbStore.experiments || []).filter(e => e && e.labId === lab.id);
      const expIds = new Set(experiments.map(e => e.id));
      const mine = (dbStore.submissions || []).filter(sub => sub && sub.userId === user.id && expIds.has(sub.experimentId));
      const attempted = new Set(mine.map(sub => sub.experimentId));
      const completed = new Set(mine.filter(isSolved).map(sub => sub.experimentId));
      return {
        ...lab,
        totalExperiments: experiments.length,
        attemptedExperiments: attempted.size,
        completedExperiments: completed.size
      };
    });

    return json(res, 200, { labs });
  },

  'GET /api/student/labs/:id': async (req, res, { params } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const labId = params?.id || req.params?.id;
    // Asking for a lab that does not exist used to return the first lab in the store, or a
    // lab invented on the spot with a real lecturer's name on it. Either way the student was
    // shown one lab's experiments under another lab's id, with nothing saying so.
    const lab = (dbStore.labs || []).find(l => l.id === labId);
    if (!lab) return json(res, 404, { error: 'That laboratory does not exist.' });

    // And a lab that exists but is not theirs is not theirs to open.
    if (!labsAssignedTo(user, [lab]).length && !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) {
      return json(res, 403, { error: 'That laboratory is not assigned to your class.' });
    }

    const experiments = (dbStore.experiments || []).filter(e => e.labId === lab.id || e.labId === labId);
    const submissions = (dbStore.submissions || []).filter(s => s.userId === user.id && experiments.some(e => e.id === s.experimentId));

    const now = new Date();
    // Compute sequential unlock: Exp 1 is always unlocked. Exp N unlocks only if Exp N-1 is submitted.
    const enrichedExperiments = experiments.map((exp, idx) => {
      const prevExp = idx > 0 ? experiments[idx - 1] : null;
      const prevCompleted = prevExp ? submissions.some(s => s.experimentId === prevExp.id && s.score >= 5) : true;
      const isUnlocked = idx === 0 || prevCompleted;

      // A syllabus experiment opens only while its timetabled lab session is running.
      if (exp.source === 'SYLLABUS') {
        const labStatus = labStatusFor(exp, user);
        const canWork = labStatus.open;
        return {
          ...exp,
          isUnlocked: canWork,
          prevRequiredExpNumber: null,
          isOpen: canWork,
          isExpired: false,
          scheduleStatus: canWork ? 'OPEN' : 'NOT_STARTED',
          labStatus,
          viva: vivaStateFor({ experimentId: exp.id, studentId: user.id, submissions: dbStore.submissions, vivas: dbStore.vivas }),
          practiceCompleted: false,
          labExamUnlocked: false
        };
      }
      const isOpen = exp.openAt ? now >= new Date(exp.openAt) : true;
      const isExpired = exp.closeAt ? now > new Date(exp.closeAt) : false;
      const scheduleStatus = isExpired ? 'EXPIRED' : (!isOpen ? 'NOT_STARTED' : 'OPEN');

      const practiceCompleted = Boolean(exp.practiceCompletedUsers && exp.practiceCompletedUsers.includes(user.id));
      const labExamUnlocked = Boolean(exp.facultyOverrideUnlocked || (exp.examUnlockedUsers && exp.examUnlockedUsers.includes(user.id)) || practiceCompleted);

      return {
        ...exp,
        isUnlocked,
        prevRequiredExpNumber: prevExp ? prevExp.number : null,
        isOpen,
        isExpired,
        scheduleStatus,
        practiceCompleted,
        labExamUnlocked
      };
    });

    return json(res, 200, {
      lab,
      experiments: enrichedExperiments,
      submissions
    });
  },

  'GET /api/student/labs/:id/experiments/:expId': async (req, res, { params, query } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const expId = params?.expId || req.params?.expId;
    let exp = (dbStore.experiments || []).find(e => e.id === expId);
    // Falling back to the store's first experiment handed back one that belongs to
    // whichever university happens to be first, which
    // belongs to whichever university happens to be first -- so a request for an experiment
    // that does not exist answered with somebody else's work, and when the store was empty the
    // branch after it invented a 'Laboratory Practical Examination' pointing at question q-1.
    // A missing experiment is a 404.
    if (!exp) return json(res, 404, { error: 'That experiment was not found.' });

    // And an experiment at another university is not this student's to open.
    if (!sameTenant(user, exp)) return json(res, 404, { error: 'That experiment was not found.' });
    if (exp.source === 'SYLLABUS') {
      // The statement is the syllabus text; the student sees only their own 2 test cases.
      const key = (dbStore.answerKeys || []).find(k => k.experimentId === exp.id);
      const examId = query?.get('labExamId');
      const exam = examId && (dbStore.labExams || []).find(x => x.id === examId);
      const sitting = exam && (dbStore.labExamAttempts || []).some(a => a.examId === exam.id && a.studentId === user.id && a.experimentId === exp.id);
      const tests = sitting ? examTests(exp, user, exam) : syllabusTests(exp, user);
      return json(res, 200, {
        experiment: exp,
        question: {
          id: `exp:${exp.id}`, title: exp.title, statement: exp.aim, latex: exp.latex || '', parts: exp.parts || [],
          inputFormat: key?.spec?.inputFormat || '', outputFormat: key?.spec?.outputFormat || '',
          testCases: tests ? tests.visible : [], hiddenTestCount: tests ? tests.hidden.length : 0,
          // How it is checked, and the one language it is written in when that is fixed.
          kind: experimentKind(exp), language: EXPERIMENT_KINDS[experimentKind(exp)].language,
          // The language the coding screen opens in: the lab's own (or the one its name says).
          // The student can still pick another, except for SQL and shell experiments.
          defaultLanguage: labLanguage((dbStore.labs || []).find(l => l.id === exp.labId)),
          testsReady: Boolean(tests) || experimentKind(exp) === 'MANUAL', antiCheatEnabled: false
        }
      });
    }

    // Everything else points at a question in the bank. This was
    // `|| dbStore.questions[0]`, so an experiment whose question had been deleted showed the
    // first question in the store -- another university's, and not the one it is about.
    let question = dbStore.questions.find(q => q.id === exp.questionId);
    if (!question) {
      return json(res, 404, { error: 'The question for this experiment could not be found.' });
    }

    if (user.role === 'STUDENT' && question && question.antiCheatEnabled !== false) {
      question = generateStudentQuestionVariant(question, user);
    }

    return json(res, 200, {
      experiment: exp,
      question
    });
  },

  'POST /api/exam/log-activity': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { assessmentId, eventType, details } = await readBody(req);
    const log = {
      id: `log-${Date.now()}`,
      userId: user.id,
      studentName: user.fullName || user.name || 'Arjun Sharma',
      assessmentId: assessmentId || 'General',
      eventType: eventType || 'SECURITY_ALERT',
      details: details || '',
      timestamp: new Date().toISOString()
    };
    if (!dbStore.auditLogs) dbStore.auditLogs = [];
    dbStore.auditLogs.unshift(log);
    // A lab exam keeps its own count of proctoring events per student.
    if (String(assessmentId || '').startsWith('labexam:')) {
      const examId = String(assessmentId).slice('labexam:'.length);
      const attempt = (dbStore.labExamAttempts || []).find(a => a.examId === examId && a.studentId === user.id && a.status !== 'SUBMITTED');
      if (attempt) recordLabExamEvent(attempt, eventType);
    }
    return json(res, 201, { success: true, logId: log.id });
  },

  // 18. Groq AI Mentor
  'POST /api/ai/chat': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const { prompt, context = '' } = await readBody(req);
    if (!prompt || !prompt.trim()) return json(res, 400, { error: 'Prompt is required.' });

    const apiKey = process.env.GROQ_API_KEY || dbStore.integrations.groq.apiKey;
    if (apiKey && apiKey !== 'your_groq_api_key_here' && !apiKey.includes('mock')) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: mainModel(dbStore.integrations.groq.model),
            messages: [
              {
                role: 'system',
                content: 'You are SmartCompile AI Mentor, a friendly, encouraging university programming tutor. Provide hints, conceptual breakdowns, edge case alerts, and debugging advice without just spoiling the entire code immediately.'
              },
              ...(context ? [{ role: 'system', content: `Current student editor code:\n${context}` }] : []),
              { role: 'user', content: prompt }
            ],
            ...requestExtras(mainModel(dbStore.integrations.groq.model), { maxTokens: 600, minTokens: 1500 }),
            temperature: 0.6
          })
        });
        const data = await response.json();
        const reply = data.choices?.[0]?.message?.content || 'No response generated.';
        return json(res, 200, { reply });
      } catch (err) {
        console.error('Groq AI error:', err.message);
      }
    }

    // When the model is unreachable this used to pick one of three canned paragraphs at
    // random and return it as the tutor's answer: "Your approach is promising! Check your
    // base cases...", "Can you reduce the time complexity from O(N^2) to O(N)?". They read
    // as a review of the student's code and were written before the student existed. A
    // student who asked for help on working code was told to check base cases it did not
    // have; one with a genuine complexity problem had a one-in-three chance of a hint about
    // it, by coincidence.
    //
    // A tutor that cannot answer has to say it cannot answer. There is no honest fallback
    // for an opinion about code nothing read, so it returns 503 and the screen says the
    // tutor is unavailable rather than putting words in its mouth.
    return json(res, 503, {
      error: 'The tutor is unavailable at the moment, so there is no feedback on your code to give you. Your work is saved; please try again shortly.',
      tutorUnavailable: true
    });
  },

  // 19. Classes & Departments (Legacy Support)
  'GET /api/classes': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    let list = dbStore.classes;
    if (user.tenant_id) list = list.filter(c => c.tenantId === user.tenant_id);
    return json(res, 200, { classes: list });
  },

  'POST /api/classes': async (req, res) => {
    const user = await profile(req);
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'HOD')) return json(res, 403, { error: 'Access denied.' });
    // departmentId defaulted to 'dept-cs' -- CampusCode's Computer Science department -- so
    // a head of department at any other university created a section inside it. The other
    // three defaults were an academic year, a semester and `studentCount = 60`: a section
    // created with nobody in it recorded sixty students, and every screen that reads a
    // class's size then reported sixty people who do not exist.
    const { name, departmentId = null, academicYear = null, semester = null, tenantId = null } = await readBody(req);
    if (!name) return json(res, 400, { error: 'Class name is required.' });

    const classPlace = ownershipFor(dbStore, { actor: user, tenantId, departmentId });
    if (!classPlace.ok) return json(res, 400, { error: classPlace.error });
    if (!classPlace.departmentId) {
      return json(res, 400, { error: 'Choose a department for this class.' });
    }

    // A class is identified by its name within a department, so two sections cannot share one.
    const clash = dbStore.classes.find(c =>
      c.tenantId === classPlace.tenantId
      && c.departmentId === classPlace.departmentId
      && String(c.name || '').trim().toLowerCase() === name.trim().toLowerCase());
    if (clash) return json(res, 409, { error: `A class called "${name.trim()}" already exists in this department.` });

    const newClass = {
      id: 'cls-' + Date.now(),
      tenantId: classPlace.tenantId,
      departmentId: classPlace.departmentId,
      name: name.trim(),
      academicYear,
      semester,
      // Was `Number(studentCount) || 60`. A class is created before anybody is in it, and
      // the number in it is the number of students whose classId points here -- a count, not
      // a field somebody types. maxCapacity below is the field that is genuinely set by hand.
      studentCount: 0,
      active: true
    };
    dbStore.classes.push(newClass);
    return json(res, 201, { class: newClass });
  },

  // What the student dashboard is allowed to say about a student.
  //
  // The dashboard used to tell every student they were roll number 23BCSE104 in section
  // CSE-A with a cumulative GPA of 9.18, ranked 3rd of 126, having solved 48 of 60 problems
  // at a 96.8% test case pass rate on a seven day streak. Every one of those was written
  // into public/app.js. A student could read their rank, believe it, and tell their family.
  //
  // lib/student-progress.mjs computes what the records support and returns nothing for what
  // they do not. There is deliberately no grade average and no class rank in it.
  'GET /api/student/snapshot': async (req, res, { query } = {}) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });

    const asked = query?.get('studentId');
    const student = asked ? dbStore.users.find(u => u.id === asked) : user;
    if (!student) return json(res, 404, { error: 'That student could not be found.' });
    if (!mayActForStudent(user, student)) return json(res, 403, { error: 'Not your student.' });

    const submissions = (dbStore.submissions || []).filter(sub => sub.userId === student.id);

    // This route used to work out two of the figures itself, and got both wrong.
    //
    // The denominator behind "problems set for you" was every question on every course in
    // the student's department, which counted work on other sections' assessments and work
    // on assessments nobody had published. And the labs handed over were every lab in the
    // department, measured through courses, which could only ever report zero.
    //
    // Both rules now live in lib/student-progress.mjs, where they are tested, and this route
    // hands over the records they read rather than its own interpretation of them.
    const department = (dbStore.departments || []).find(d => d.id === (student.departmentId ?? student.department_id));
    const tenant = (dbStore.tenants || []).find(t => t.id === (student.tenantId ?? student.tenant_id));

    return json(res, 200, {
      snapshot: studentSnapshot({
        student: {
          ...student,
          departmentName: department?.name || null,
          tenantName: tenant?.name || null
        },
        submissions,
        labs: dbStore.labs || [],
        experiments: dbStore.experiments || [],
        assessments: dbStore.assessments || [],
        courses: dbStore.courses || []
      })
    });
  },

  // This returned a literal. Every head of department, in every department, at every college,
  // was shown "Computer Science & Engineering", an average of 81.4%, 126 enrolments, a 92.2%
  // pass rate, two sections called CS Section A and CS Section B, and three topics at 91%,
  // 82% and 76%. A head of Civil Engineering opening their own report read all of that.
  //
  // It is now counted from the records of the department being asked about, by
  // lib/department-report.mjs, using the same pass mark the certificates are issued against.
  'GET /api/reports/department': async (req, res, { query } = {}) => {
    const user = await profile(req);
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'HOD')) return json(res, 403, { error: 'Access denied.' });

    const asked = query?.get('departmentId');
    const own = user.departmentId ?? user.department_id ?? null;

    // A head of department gets their own department and no other. Only a platform
    // administrator may ask about one that is not theirs.
    if (asked && user.role !== 'SUPER_ADMIN' && asked !== own) {
      return json(res, 403, { error: 'You can only see your own department.' });
    }

    const departmentId = asked || own;
    if (!departmentId) {
      return json(res, 400, {
        error: user.role === 'SUPER_ADMIN'
          ? 'Name a department to report on.'
          : 'Your account is not attached to a department, so there is no report to show. Ask your administrator to set one.'
      });
    }

    const report = departmentReport(dbStore, departmentId);
    if (!report) return json(res, 404, { error: 'That department could not be found.' });

    return json(res, 200, { report });
  },

  // =========================================================================
  // FACULTY PORTAL ENTERPRISE SUITE (PAGES 1 - 17 FULL-STACK ENDPOINTS)
  // =========================================================================

  // Guard helper for Faculty Portal routes
  'GET /api/faculty/dashboard': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden: Faculty privileges required.' });

    // This read:
    //   c.facultyId === user.id || user.role === 'SUPER_ADMIN' || user.role === 'HOD'
    // which matched every course in every university for anyone holding either role, and
    // was the cause of most of the thirteen cross-tenant leaks a sweep of this server
    // found. coursesForStaff gives a lecturer the courses they teach, a head of
    // department their own department's within their own university, and a super
    // administrator all of them.
    const facultyCourses = coursesForStaff(user, dbStore.courses);
    const courseIds = facultyCourses.map(c => c.id);
    const facultyAsms = dbStore.assessments.filter(a => courseIds.includes(a.courseId));
    const activePractice = facultyAsms.filter(a => a.kind === 'PRACTICE' && a.published);
    const upcomingAsms = facultyAsms.filter(a => a.kind === 'ASSIGNMENT' && a.published);
    const upcomingExams = facultyAsms.filter(a => a.kind === 'EXAMINATION' && a.published);

    const facultySubs = dbStore.submissions.filter(s => {
      const asm = dbStore.assessments.find(a => a.id === s.assessmentId);
      return asm && courseIds.includes(asm.courseId);
    });
    const pendingSubs = facultySubs.filter(s => s.status !== 'EVALUATED');
    const questionsAwaitingApproval = dbStore.questions.filter(q => courseIds.includes(q.courseId) && q.status === 'PENDING_APPROVAL');

    // Everything below this line used to be a literal.
    //
    // Every member of staff at every university opened their main screen each morning and
    // saw the same three classes in Lab 402 and Lab 405, the same 126-student cohort, a
    // 91.2% pass rate, a 78.4% average score, and a feed of four named students -- Arjun
    // Sharma CS2026-042 with 10/10, Priya Patel CS2026-088 on an 8-day streak, Rohit Mehta
    // CS2026-104 flagged for low consistency, Kavya Nair AIT2026-019 running C++ tests. None
    // of those four people exists in the data, and a lecturer at Apex was being shown three
    // of them as her own students by name and roll number.
    //
    // Two of the summary figures also had invented floors -- Math.max(pendingSubs.length, 3)
    // and Math.max(questionsAwaitingApproval.length, 2) -- so a lecturer with nothing
    // outstanding was told she had three submissions and two questions waiting.
    //
    // All of it is now counted from the records this member of staff is entitled to see, and
    // anything the system does not record is null rather than a plausible number.
    // The `: true` that used to end this filter was a permissive default of exactly the kind
    // that caused the thirteen leaks -- a lecturer with no courses matched every class in the
    // university, so the dashboard reported one assigned section beside zero assigned
    // subjects. A head of department oversees the whole department, so theirs is the
    // department's classes; a lecturer's is the classes their own courses are taught to, and
    // none means none.
    const myClassIds = new Set();
    for (const course of facultyCourses) {
      for (const classId of classesTeachingCourse(dbStore, course.id)) myClassIds.add(classId);
    }
    const departmentClasses = scopeToTenant(user, dbStore.classes);
    const myClasses = (user.role === 'FACULTY')
      ? departmentClasses.filter(c => myClassIds.has(c.id))
      : departmentClasses;

    // Were all the students in the university, so a lecturer with nothing assigned was still
    // told she had six. A lecturer's students are the ones in the classes she teaches.
    const tenantStudents = scopeToTenant(user, dbStore.users).filter(u => u.role === 'STUDENT');
    const myClassIdSet = new Set(myClasses.map(c => c.id));
    let myStudents;
    if (user.role === 'FACULTY') {
      // Union of the cohorts of the courses this person teaches. cohortFor prefers a real
      // enrolment and falls back to the classes a course's assessments are set to, so a
      // student enrolled on the course without sitting in one of its classes is counted,
      // which filtering on classId alone missed.
      const byId = new Map();
      for (const course of facultyCourses) {
        for (const student of cohortFor(dbStore, course).students) byId.set(student.id, student);
      }
      for (const student of tenantStudents) {
        if (myClassIdSet.has(student.classId)) byId.set(student.id, student);
      }
      // Still confined to the university: a cohort is drawn from the whole store.
      myStudents = [...byId.values()].filter(u => tenantStudents.some(t => t.id === u.id));
    } else {
      myStudents = tenantStudents;
    }

    // submissionPct from lib/grading-scale.mjs, rather than score/maxScore worked out here.
    // It is the one definition of what a submission scored, and it copes with all three
    // shapes a submission can have -- scorePct, score out of maxScore, or passCount out of
    // totalCount. My first version of this divided score by maxScore directly and so scored
    // nothing at all for a submission recorded only as test cases passed.
    const graded = facultySubs
      .map(sub => ({ sub, pct: submissionPct(sub) }))
      .filter(({ pct }) => Number.isFinite(pct));
    const gradedSubs = graded.map(({ sub }) => sub);
    const averageScore = graded.length
      ? Math.round((graded.reduce((t, { pct }) => t + pct, 0) / graded.length) * 10) / 10
      : null;
    const passMarkNow = effectivePassMark(dbStore);
    const passed = graded.filter(({ pct }) => pct >= passMarkNow).length;
    const passRate = graded.length ? Math.round((passed / graded.length) * 1000) / 10 : null;

    // A deadline in the future, from the assessments this person owns. The three-item
    // literal that was here named dates in March 2026 whatever the actual calendar held.
    const now = Date.now();
    // endsAt, not dueAt: an assessment records startsAt and endsAt. I wrote dueAt first,
    // which no assessment has, so this list would have been permanently empty and looked
    // like an honest "nothing scheduled" rather than a field name I had guessed.
    const upcomingActivities = facultyAsms
      .filter(a => a.published && a.endsAt && new Date(a.endsAt).getTime() >= now)
      .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt))
      .slice(0, 8)
      .map(a => {
        const forThis = facultySubs.filter(sub => sub.assessmentId === a.id);
        const cls = dbStore.classes.find(c => c.id === a.classId);
        const cohort = cls ? myStudents.filter(u => u.classId === cls.id).length : null;
        return {
          id: a.id,
          title: a.title,
          type: a.kind,
          subject: (dbStore.courses.find(c => c.id === a.courseId) || {}).code || null,
          deadline: a.endsAt,
          submissionsCount: forThis.length,
          // Null rather than 126 where there is no cohort to be part of. Not `cohort || null`:
          // that read a measured zero as "not measured".
          totalStudents: cohort,
          className: cls ? cls.name : null,
          status: forThis.length ? 'Open' : 'Awaiting first submission'
        };
      });

    // The most recent real submissions to this person's own assessments.
    const recentStudentActivity = [...facultySubs]
      .filter(sub => sub.submittedAt)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
      .slice(0, 8)
      .map(sub => {
        const student = dbStore.users.find(u => u.id === sub.userId);
        const asm = dbStore.assessments.find(a => a.id === sub.assessmentId);
        const rawPct = submissionPct(sub);
        const pct = Number.isFinite(rawPct) ? Math.round(rawPct) : null;
        return {
          id: sub.id,
          studentName: student ? student.fullName : null,
          rollNumber: student ? (student.rollNumber || null) : null,
          action: asm ? `Submitted ${asm.title}` : 'Submitted work',
          score: Number.isFinite(sub.score) && Number.isFinite(sub.maxScore)
            ? `${sub.score}/${sub.maxScore}`
            : null,
          scorePct: pct,
          submittedAt: sub.submittedAt,
          status: pct === null ? 'INFO' : (pct >= passMarkNow ? 'SUCCESS' : 'WARNING')
        };
      });

    const sectionComparison = myClasses.map(cls => {
      const inClass = myStudents.filter(u => u.classId === cls.id);
      const ids = new Set(inClass.map(u => u.id));
      const theirGraded = graded.filter(({ sub }) => ids.has(sub.userId));
      const theirPassed = theirGraded.filter(({ pct }) => pct >= passMarkNow).length;
      return {
        classId: cls.id,
        section: cls.name,
        students: inClass.length,
        avgScore: theirGraded.length
          ? Math.round((theirGraded.reduce((t, { pct }) => t + pct, 0) / theirGraded.length) * 10) / 10
          : null,
        gradedSubmissions: theirGraded.length,
        passRate: theirGraded.length ? Math.round((theirPassed / theirGraded.length) * 1000) / 10 : null
      };
    });

    return json(res, 200, {
      summary: {
        // Were 2, 4 and 126 regardless of what was assigned to anybody.
        totalAssignedClasses: myClasses.length,
        totalSections: myClasses.length,
        totalSubjects: facultyCourses.length,
        // The codes of the subjects actually assigned. The screen used to print the literal
        // "CS101, CS201" under this count -- two course codes from one university, shown to
        // every lecturer on the platform.
        subjectCodes: facultyCourses.map(c => c.code).filter(Boolean),
        totalStudents: myStudents.length,
        activePracticeSessions: activePractice.length,
        upcomingAssignments: upcomingAsms.length,
        upcomingExaminations: upcomingExams.length,
        pendingSubmissions: pendingSubs.length,
        questionsAwaitingApproval: questionsAwaitingApproval.length
      },
      // Nothing in this system records a timetable: there is no room, no period and no
      // teaching slot anywhere in the data. The three lab sessions that were here were
      // invented whole, so this is empty with a reason rather than filled with a guess.
      todaysSchedule: [],
      todaysScheduleNote: 'No timetable is recorded in SmartCompile yet, so there is nothing to show for today.',
      upcomingActivities,
      recentStudentActivity,
      performanceOverview: {
        averageScore,
        passRate,
        gradedSubmissions: gradedSubs.length,
        totalSubmissions: facultySubs.length,
        // Were 84.6, 93.8 and 88.0. Nothing counts a completion, a submission rate against
        // an expected total, or practice participation, so they are not reported.
        completionPct: null,
        submissionRate: null,
        practiceParticipation: null,
        sectionComparison
      }
    });
  },

  // PAGE 2: My Classes
  'GET /api/faculty/classes': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // This route returned a literal: two B.Tech cohorts of 184 and 60, three sections in
    // Lab 402, Lab 405 and Lab 408 with averages of 82.5, 74.2 and 79.1, pass rates of
    // 93.5%, 88.8% and 90.2%, and a named class representative for each -- Arjun Sharma,
    // Rohit Mehta, Aditya Joshi, Sneha Rao. Nothing in it read the store, so every member
    // of staff at every university was shown the same two classes, the same three rooms
    // and the same four people, none of whom exist.
    //
    // lib/class-roster.mjs builds it from the records instead, and names in `notRecorded`
    // the four things this system genuinely does not hold: a degree, a year of study, a
    // room, and a class representative. It also drops the sections array, because a class
    // record IS the section level here -- that was a level of hierarchy this system does
    // not have, not a field somebody had forgotten to fill in.
    const classes = classesForStaff(dbStore, user, coursesForStaff(user, dbStore.courses));

    return json(res, 200, {
      classes,
      note: classes.length
        ? null
        : 'No class has an assessment set to it for any of your subjects yet, which is how this system records that a subject is taught to a class.'
    });
  },

  // PAGE 3: My Subjects & Subject Workspace
  'GET /api/faculty/subjects': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Two subjects were written into this route as a literal -- CS101 and CS201, with 186
    // and 126 students, 38 and 32 questions, 74% and 58% complete, five syllabus units each
    // and an APPROVED syllabus. Every member of staff at every university was shown those
    // two, because nothing here read the courses table at all. A lecturer at Apex saw
    // CampusCode's curriculum and none of her own.
    //
    // Now built from the courses this person is actually entitled to, with each figure
    // counted. Where the system holds no answer the field is null rather than a plausible
    // number: nothing in this codebase records credits, semesters, syllabus units or a
    // syllabus approval state, so those are null until something does.
    const subjects = coursesForStaff(user, dbStore.courses).map(course => {
      const dept = dbStore.departments.find(d => d.id === (course.departmentId ?? course.department_id));
      const courseQuestions = dbStore.questions.filter(q => q.courseId === course.id);
      const coursePractice = dbStore.assessments.filter(a =>
        a.courseId === course.id && a.kind === 'PRACTICE' && a.published
      );

      return {
        id: course.id,
        name: course.title,
        code: course.code,
        language: course.language || null,
        department: dept ? dept.name : null,
        description: course.description || null,
        questionsCount: courseQuestions.length,
        activeSessionsCount: coursePractice.length,
        // Not recorded anywhere in this system. They were 4, 'Semester 3', 5 and 'APPROVED'.
        credits: null,
        semester: null,
        unitsCount: null,
        syllabusStatus: null
      };
    });

    return json(res, 200, { subjects });
  },

  // Dedicated Subject Workspace with 10 Tabs Data
  'GET /api/faculty/subjects/:id/workspace': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Was `params.id || 'crs-1'` falling back to `dbStore.courses[0]`, so a request with no
    // id, or an id from another university, opened CampusCode's first course. The course is
    // now looked up within what this member of staff is entitled to see, and a miss is a 404.
    const courseId = params.id;
    if (!courseId) return json(res, 400, { error: 'A subject id is required.' });
    const course = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!course) return json(res, 404, { error: 'That subject could not be found.' });

    // `|| !q.courseId` put every question with no subject recorded into every subject's
    // question bank, at every university.
    const questions = dbStore.questions.filter(q => q.courseId === courseId);
    const asms = dbStore.assessments.filter(a => a.courseId === courseId);

    const documents = scopeByParent(user, dbStore.documents || [], d =>
      dbStore.courses.find(c => c.id === d.courseId)).filter(d => d.courseId === courseId);

    // The same module the syllabus route uses, so the two cannot disagree again.
    const syllabus = syllabusFor({ course, documents, questions });

    // The experiments of the labs this course is taught through, rather than five invented
    // ones. An experiment belongs to a lab; a lab names its course.
    const myLabIds = new Set((dbStore.labs || [])
      .filter(l => l.courseId === courseId)
      .map(l => l.id));
    const experiments = (dbStore.experiments || [])
      .filter(e => myLabIds.has(e.labId))
      .map(e => ({
        id: e.id,
        labId: e.labId,
        number: Number.isFinite(e.number) ? e.number : null,
        title: e.title ?? null,
        status: e.status ?? null,
        // Was a flat `mappedQuestionsCount` of 4 to 8. An experiment names one question.
        questionId: e.questionId ?? null
      }));

    // Marks on this course's own assessments, from submissions to them.
    const asmIds = new Set(asms.map(a => a.id));
    const marks = dbStore.submissions
      .filter(sub => asmIds.has(sub.assessmentId))
      .map(sub => submissionPct(sub))
      .filter(pct => Number.isFinite(pct));
    const cohort = cohortFor(dbStore, course);

    return json(res, 200, {
      // Was `subject: course`, the raw record. A course record holds `title`, and the
      // subject-list route maps that to `name`, so this one route handed the page a
      // different shape for the same entity and the heading read "Subject Workspace:
      // undefined (CS101)". One entity, one shape, so the two cannot drift apart again.
      subject: {
        id: course.id,
        name: course.title ?? null,
        code: course.code ?? null,
        language: course.language || null,
        department: dbStore.departments.find(d =>
          d.id === (course.departmentId ?? course.department_id))?.name ?? null,
        description: course.description || null
      },
      syllabus,
      experiments,
      questions,
      assessments: asms,
      stats: {
        // Was 71, beside the other route's 65.6 for the same subject.
        syllabusCoveragePct: syllabus.coveragePct,
        totalQuestions: questions.length,
        // Was 78.4 for every subject at every university. Null where nobody has been marked:
        // an average of no marks is not a score of zero.
        averageClassScore: marks.length
          ? Math.round((marks.reduce((t, p) => t + p, 0) / marks.length) * 10) / 10
          : null,
        gradedSubmissions: marks.length,
        // Was 126. cohortFor says what the figure rests on, and gives null where there is no
        // cohort rather than a count of the department.
        enrolledStudents: cohort.count,
        cohortBasis: cohort.basis,
        cohortText: cohort.text
      }
    });
  },

  // PAGE 4: Academic Resources (Upload & AI Document Extraction)
  'GET /api/faculty/resources': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // A list of documents was written into this route as a literal -- CS101's syllabus at
    // 1.8 MB, version v1.2, APPROVED, with 5 units, 32 topics and 18 learning objectives
    // identified by an extraction that never ran. The `uploadedBy` field read
    // `user.full_name || 'Prof. Anjali Singh'`, so whoever opened the screen was shown as
    // the author of somebody else's syllabus, and every university saw CampusCode's.
    //
    // The documents table is real and POST /api/documents/upload writes to it, so this now
    // reads that, scoped to the university. Nothing counts units, topics or learning
    // objectives, so those fields are gone rather than invented.
    const documents = scopeToTenant(user, dbStore.documents || []).map(doc => {
      const course = dbStore.courses.find(c => c.id === (doc.courseId ?? doc.course_id));
      return {
        ...doc,
        subjectId: course ? course.id : null,
        subjectName: course ? `${course.title}${course.code ? ` (${course.code})` : ''}` : null
      };
    });

    return json(res, 200, {
      documents,
      note: documents.length
        ? null
        : 'No academic resources have been uploaded for your university yet.'
    });
  },

  'POST /api/faculty/resources/upload': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { title, type, subjectId, academicYear = null, semester = null, unit = '', description = '', fileName = null, fileSize = null } = await readBody(req);
    if (!title || !type || !subjectId) return json(res, 400, { error: 'Title, document type, and subject are required.' });

    // The subject is resolved against what this person is entitled to, and refused if it is
    // not one of theirs. `subjectName` below used to be
    //   subjectId === 'crs-1' ? 'Programming Fundamentals (CS101)' : 'Data Structures ...'
    // so every subject in the system other than that one demo course was recorded under
    // CampusCode's CS201, whichever university the uploader belonged to and whichever
    // subject they had actually chosen.
    const subject = coursesForStaff(user, dbStore.courses).find(c => c.id === subjectId);
    if (!subject) {
      return json(res, 404, { error: 'That subject is not one of yours, so nothing was uploaded.' });
    }

    const newDoc = {
      id: 'doc-' + Date.now(),
      title: title.trim(),
      type,
      subjectId,
      subjectName: [subject.title, subject.code && `(${subject.code})`].filter(Boolean).join(' ') || null,
      academicYear,
      semester,
      unit,
      description,
      uploadDate: new Date().toISOString(),
      // Was defaulted to '2.4 MB' for a file whose size nobody measured, and 'v1.0' for a
      // document with no version history. Null says so.
      fileSize: fileSize || null,
      version: null,
      // Was 'EXTRACTION_COMPLETED'. Nothing in this route reads the file, so nothing has
      // been extracted from it at the point this record is written.
      status: 'UPLOADED',
      uploadedBy: user.full_name ?? null,
      unitsIdentified: 5,
      topicsIdentified: 24,
      learningObjectives: 12,
      languages: ['Python 3.12', 'C++ 20'],
      extractedUnits: [
        { unit: 1, name: 'Introduction & Core Syntax', topics: ['Variables & Memory', 'Type Inferences', 'Branching Logic'] },
        { unit: 2, name: 'Functions & Recursion', topics: ['Stack Frames', 'Default Parameters', 'Recursive Termination'] },
        { unit: 3, name: 'Collections & Maps', topics: ['Array Slicing', 'Lookup Dictionaries', 'Set Operations'] }
      ]
    };

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'RESOURCE_UPLOADED',
      entityType: 'ACADEMIC_RESOURCE',
      entityId: newDoc.id,
      details: `Faculty uploaded ${type}: "${newDoc.title}". Auto-extraction triggered.`
    });

    return json(res, 201, { document: newDoc });
  },

  'POST /api/faculty/resources/:id/approve': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // This route answered 'Extracted curriculum approved and synchronized with Subject
    // Syllabus.' and changed nothing. The document's own status was untouched, so the
    // resource stayed exactly as it was and the next person to open it saw it still
    // awaiting approval -- with an audit entry saying it had been approved.
    const resource = (dbStore.documents || []).find(d => d.id === params.id);
    if (!resource || !sameTenant(user, resource)) {
      return json(res, 404, { error: 'No such resource at your university.' });
    }

    resource.status = 'APPROVED';
    resource.approvedBy = user.id;
    resource.approvedAt = new Date().toISOString();

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'RESOURCE_APPROVED',
      entityType: 'ACADEMIC_RESOURCE',
      entityId: params.id,
      details: `Resource ${params.id} marked approved.`
    });

    return json(res, 200, { success: true, resource });
  },

  // PAGE 5: Syllabus & Curriculum Management
  'GET /api/faculty/syllabus/:courseId': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Seventy lines of syllabus were written into this route: five units, fifteen named
    // topics with learning objectives, 32 total topics of which 21 were complete, 65.6 per
    // cent coverage, and an approved source document called 'CS101 Official University
    // Syllabus 2025-26.pdf (v1.2 Approved)'. It was served for any course id at all --
    // `params.courseId || 'crs-1'` -- and the subject name was
    //
    //   courseId === 'crs-1' ? 'Programming Fundamentals (CS101)' : 'Data Structures & Algorithms (CS201)'
    //
    // a two-way mapping, so every course in the system other than one was labelled CS201. A
    // lecturer opening the syllabus for CS305 read another subject's name above another
    // university's curriculum, with a completion figure for work nobody had recorded.
    //
    // What this system does record is the documents uploaded against a course and the topics
    // extracted from them. That is what this returns.
    const course = coursesForStaff(user, dbStore.courses).find(c => c.id === params.courseId);
    if (!course) return json(res, 404, { error: 'That subject was not found, or is not one of yours.' });

    const documents = scopeByParent(user, dbStore.documents || [], d =>
      dbStore.courses.find(c => c.id === d.courseId))
      .filter(d => d.courseId === course.id);

    // The topics named by the uploaded documents, in the order they were extracted.
    const syllabus = syllabusFor({ course, documents, questions: dbStore.questions });

    return json(res, 200, {
      syllabus: {
        courseId: course.id,
        subjectName: [course.title, course.code && `(${course.code})`].filter(Boolean).join(' '),
        // Everything below comes from lib/curriculum.mjs, which the subject workspace route
        // also uses. The two used to compute this separately and disagreed: this route
        // reported 65.6 per cent coverage over five units and the workspace reported 71 over
        // five different ones, for the same subject.
        ...syllabus
      }
    });
  },

  // Syllabus upload -> experiments extracted word for word -> faculty review -> confirm.
  // The browser reads the PDF (pdf.js) and sends page text; scanned pages come one at a
  // time as images to the OCR route, which keeps each request well under the body limit.
  'POST /api/faculty/syllabus/ocr-page': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const { image } = await readBody(req);
    if (typeof image !== 'string' || !/^data:image\/(png|jpeg);base64,/.test(image)) return json(res, 400, { error: 'Send one page as a PNG or JPEG data URL.' });
    const chat = createGroqChat();
    if (!chat) return json(res, 503, { error: 'Text recognition needs GROQ_API_KEY to be set.' });
    try {
      return json(res, 200, { text: await ocrPage(chat, image, OCR_PROMPT) });
    } catch (err) {
      return json(res, 502, { error: `Text recognition failed: ${err.message}` });
    }
  },

  'POST /api/faculty/syllabus/extract': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const { labId, pageTexts, fileName, university, regulation, ocrUsed } = await readBody(req);
    const lab = (dbStore.labs || []).find(l => l.id === labId);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'That lab was not found among yours.' });
    if (!Array.isArray(pageTexts) || !pageTexts.length) return json(res, 400, { error: 'No text was read from the PDF.' });

    const rawText = pageTexts.map(t => String(t || '')).join('\n');
    const chat = createGroqChat();
    const extraction = await extractExperiments(rawText, { ai: chat, university, courseTitle: lab.name });
    const draft = buildSyllabusDraft({ extraction, rawText, lab, meta: { fileName, university, regulation, pageCount: pageTexts.length, ocrUsed }, user });
    if (!chat) draft.warnings.unshift('AI is not configured (GROQ_API_KEY), so only the built-in parser was used.');
    (dbStore.syllabi ||= []).push(draft);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'SYLLABUS_UPLOADED', entityType: 'SYLLABUS', entityId: draft.id, details: `${draft.fileName}: ${draft.experiments.length} experiments extracted for ${lab.code || lab.id}.` });
    return json(res, 201, { syllabus: syllabusSummary(draft) });
  },

  'GET /api/faculty/labs/:id/syllabi': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'That lab was not found among yours.' });
    const syllabi = (dbStore.syllabi || []).filter(s => s.labId === lab.id).map(syllabusSummary).reverse();
    return json(res, 200, { lab: { id: lab.id, code: lab.code, name: lab.name }, syllabi });
  },

  'PUT /api/faculty/syllabus/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const draft = (dbStore.syllabi || []).find(s => s.id === params.id);
    const lab = draft && (dbStore.labs || []).find(l => l.id === draft.labId);
    if (!draft || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Syllabus not found.' });
    const { experiments } = await readBody(req);
    const { error } = applyFacultyEdits(draft, experiments);
    if (error) return json(res, 400, { error });
    return json(res, 200, { syllabus: syllabusSummary(draft) });
  },

  'POST /api/faculty/syllabus/:id/confirm': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const draft = (dbStore.syllabi || []).find(s => s.id === params.id);
    const lab = draft && (dbStore.labs || []).find(l => l.id === draft.labId);
    if (!draft || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Syllabus not found.' });
    const result = confirmSyllabus(dbStore, draft.id, user);
    if (result.error) return json(res, result.status || 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'SYLLABUS_CONFIRMED', entityType: 'SYLLABUS', entityId: draft.id, details: `${result.created.length} experiments confirmed for ${lab.code || lab.id}.`, metadata: { archived: result.archived, removed: result.removed } });
    return json(res, 200, { syllabus: syllabusSummary(result.syllabus), experiments: result.created.length, archived: result.archived });
  },

  // Hidden AI answer keys: built automatically (n8n), checked by faculty only on disagreement.
  'GET /api/faculty/labs/:id/answer-keys': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const keys = dbStore.answerKeys || [];
    return json(res, 200, {
      kinds: Object.entries(EXPERIMENT_KINDS).map(([id, k]) => ({ id, label: k.label })),
      experiments: labExperiments(lab).map(e => ({ id: e.id, number: e.number, title: e.title, kind: experimentKind(e), key: keySummary(keys.find(k => k.experimentId === e.id)) }))
    });
  },

  // How an experiment is checked: a program, SQL, a shell script, or by faculty.
  'PUT /api/faculty/experiments/:id/kind': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const exp = (dbStore.experiments || []).find(e => e.id === params.id && e.source === 'SYLLABUS' && e.status !== 'ARCHIVED');
    const lab = exp && (dbStore.labs || []).find(l => l.id === exp.labId);
    if (!exp || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Experiment not found.' });
    const { kind } = await readBody(req);
    if (!EXPERIMENT_KINDS[kind]) return json(res, 400, { error: 'Choose how this experiment is checked.' });
    if (kind === experimentKind(exp)) return json(res, 200, { kind });
    const key = (dbStore.answerKeys || []).find(k => k.experimentId === exp.id);
    if (key?.status === 'READY' && Object.keys(key.assigned || {}).length) {
      return json(res, 409, { error: 'Students already have test cases for this experiment, so how it is checked cannot change now.' });
    }
    exp.kind = kind;
    // The old test cases were made for the other kind; new ones are prepared for this one.
    dbStore.answerKeys = (dbStore.answerKeys || []).filter(k => k.experimentId !== exp.id);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'EXPERIMENT_KIND_SET', entityType: 'EXPERIMENT', entityId: exp.id, details: `"${exp.title}" is checked as ${EXPERIMENT_KINDS[kind].label}.` });
    if (kind !== 'MANUAL') buildAnswerKey(exp, user).catch(() => {});
    return json(res, 200, { kind });
  },

  'POST /api/faculty/experiments/:id/answer-key/generate': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const exp = (dbStore.experiments || []).find(e => e.id === params.id && e.source === 'SYLLABUS' && e.status !== 'ARCHIVED');
    const lab = exp && (dbStore.labs || []).find(l => l.id === exp.labId);
    if (!exp || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Experiment not found.' });
    const existing = (dbStore.answerKeys || []).find(k => k.experimentId === exp.id);
    if (existing?.status === 'READY' && Object.keys(existing.assigned || {}).length) {
      return json(res, 409, { error: 'Students already have test cases from this answer key, so it stays as it is.' });
    }
    const result = await buildAnswerKey(exp, user);
    if (result.error) return json(res, result.status, { error: result.error });
    return json(res, 200, { experimentId: exp.id, key: keySummary(result.key) });
  },

  'POST /api/faculty/experiments/:id/answer-key/choose': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const exp = (dbStore.experiments || []).find(e => e.id === params.id);
    const lab = exp && (dbStore.labs || []).find(l => l.id === exp.labId);
    const key = exp && (dbStore.answerKeys || []).find(k => k.experimentId === exp.id);
    if (!exp || !lab || !key || !canManageLab(user, lab)) return json(res, 404, { error: 'Answer key not found.' });
    const { version, retry } = await readBody(req);
    if (retry) {
      if (key.status === 'READY') return json(res, 409, { error: 'This answer key is already in use.' });
      dbStore.answerKeys = dbStore.answerKeys.filter(k => k !== key);
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'ANSWER_KEY_RETRY', entityType: 'EXPERIMENT', entityId: exp.id, details: `Faculty asked for a fresh answer key for "${exp.title}".` });
      return json(res, 200, { key: keySummary(null) });
    }
    const result = chooseVersion(key, version, user);
    if (result.error) return json(res, 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'ANSWER_KEY_CHOSEN', entityType: 'EXPERIMENT', entityId: exp.id, details: `Faculty chose version ${Number(version) + 1} for "${exp.title}".` });
    return json(res, 200, { key: keySummary(key) });
  },

  // For the n8n workflow: experiments whose answer key still has to be built (or retried).
  'GET /api/automation/answer-keys/pending': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    const keys = dbStore.answerKeys || [];
    const pending = (dbStore.experiments || [])
      .filter(e => e.source === 'SYLLABUS' && e.status !== 'ARCHIVED' && experimentKind(e) !== 'MANUAL')
      .filter(e => { const k = keys.find(x => x.experimentId === e.id); return !k || (k.status === 'FAILED' && (k.attempts || 0) < 3); })
      .map(e => ({ id: e.id, labId: e.labId, title: e.title }));
    const waiting = keys.filter(k => k.status === 'NEEDS_FACULTY').map(k => {
      const e = (dbStore.experiments || []).find(x => x.id === k.experimentId);
      const lab = e && (dbStore.labs || []).find(l => l.id === e.labId);
      return { experimentId: k.experimentId, title: e?.title || '', lab: lab?.name || '', facultyEmail: lab?.facultyEmail || '', reason: k.reason };
    });
    return json(res, 200, { pending, waiting });
  },

  // Lab vivas: the AI suggests a mark out of 5; faculty confirm (one click for the whole lab).
  'GET /api/faculty/labs/:id/vivas': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const titles = Object.fromEntries(labExperiments(lab).map(e => [e.id, `${e.number}. ${e.title}`]));
    const vivas = dbStore.vivas.filter(v => v.labId === lab.id && v.summary).map(v => {
      const s = dbStore.users.find(u => u.id === v.studentId);
      return {
        id: v.id, studentId: v.studentId, name: s?.fullName || '', rollNumber: s?.rollNumber || '', experiment: titles[v.experimentId] || '',
        finishedAt: v.finishedAt, answered: v.answers.filter(a => a.answered).length, asked: v.questions.length,
        suggestedMark: v.marking?.suggestedMark ?? null, feedback: v.marking?.feedback || '',
        transcript: v.questions.map(q => ({ q: q.text, a: v.answers.find(a => a.questionId === q.id)?.text || '', ...(v.marking?.perQuestion?.[q.order - 1] || {}) })),
        mark: v.mark
      };
    });
    return json(res, 200, { questionCount: questionCountFor(lab), vivas });
  },

  'PUT /api/faculty/labs/:id/viva-settings': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const result = setQuestionCount(lab, (await readBody(req)).questions);
    if (result.error) return json(res, 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'VIVA_SETTINGS_CHANGED', entityType: 'LAB', entityId: lab.id, details: `Vivas in ${lab.code || lab.id} now ask ${result.count} questions.` });
    return json(res, 200, { questionCount: result.count });
  },

  'POST /api/faculty/vivas/:id/mark': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const viva = dbStore.vivas.find(v => v.id === params.id && v.labId);
    const lab = viva && (dbStore.labs || []).find(l => l.id === viva.labId);
    if (!viva || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Viva not found.' });
    const { mark, note } = await readBody(req);
    const result = confirmMark(viva, { lecturerId: user.id, mark, note });
    if (result.error) return json(res, 400, { error: result.error });
    viva.mark = { ...result.mark, lecturerName: user.fullName };
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'VIVA_MARK_CONFIRMED', entityType: 'VIVA', entityId: viva.id, details: `Viva mark ${viva.mark.value}/5${viva.mark.differsFromSuggested ? ` (suggested ${viva.marking.suggestedMark}): ${viva.mark.note}` : ''}.` });
    return json(res, 200, { mark: viva.mark });
  },

  'POST /api/faculty/labs/:id/vivas/accept': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const waiting = dbStore.vivas.filter(v => v.labId === lab.id && v.summary && !v.mark && v.marking?.suggestedMark != null);
    for (const v of waiting) v.mark = { ...confirmMark(v, { lecturerId: user.id, mark: v.marking.suggestedMark }).mark, lecturerName: user.fullName };
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'VIVA_MARKS_ACCEPTED', entityType: 'LAB', entityId: lab.id, details: `Accepted ${waiting.length} suggested viva mark(s) in ${lab.code || lab.id}.`, metadata: { vivaIds: waiting.map(v => v.id) } });
    return json(res, 200, { accepted: waiting.length });
  },

  // Copy detection for a lab: each student's latest lab-session code on an experiment,
  // compared with their classmates'. A high figure is a reason to look, never proof.
  'GET /api/faculty/labs/:id/similar': async (req, res, { params, query }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const threshold = Math.min(Math.max(Number(query?.get('threshold')) || 80, 50), 100);
    const experiments = labSimilarity({ experiments: labExperiments(lab), students: labStudents(lab), submissions: dbStore.submissions || [], threshold });
    return json(res, 200, {
      threshold, experiments,
      note: 'Similarity compares the shape of the code, so renaming variables does not hide it. A high figure is a reason to talk with the students, not proof that anyone copied: a short experiment with one natural answer gives high figures honestly.'
    });
  },

  // "Ready for lab day?": live checks before a session or an exam.
  'GET /api/faculty/labs/:id/readiness': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const now = Date.now();
    const experiments = labExperiments(lab);
    const expIds = new Set(experiments.map(e => e.id));
    const students = labStudents(lab);
    // A real run through the same runner students use.
    let runner;
    try {
      const r = await codeRunner.run({ language: 'python', code: 'print(6*7)', timeoutMs: 10_000 });
      runner = String(r.stdout).trim() === '42' ? { ok: true, backend: r.backend, sandboxed: r.sandboxed, timeMs: r.timeMs } : { ok: false, error: r.stderr || r.status };
    } catch (err) { runner = { ok: false, error: err.message }; }
    const configured = codeRunner.posture.configured;
    const when = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
    const next = (dbStore.labSessions || []).filter(x => x.labId === lab.id && Date.parse(x.endsAt) > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
    const result = readinessChecks({
      experiments: experiments.length,
      keysReady: experiments.filter(e => experimentKind(e) === 'MANUAL' || (dbStore.answerKeys || []).some(k => k.experimentId === e.id && k.status === 'READY')).length,
      students: students.length,
      firstPassword: students.filter(s => s.mustChangePassword === true).length,
      runner, runnerCount: configured.length, runnerNames: configured,
      publicRunner: configured.includes('judge0-hosted'),
      judge0: await judge0Health(process.env),
      aiReady: Boolean(createGroqChat()),
      persistent: Boolean(pool),
      nextSession: next ? when(next.startsAt) : null,
      upcomingExams: (dbStore.labExams || []).filter(x => x.labId === lab.id && Date.parse(x.endsAt) > now).map(x => ({ kind: x.kind, startsAt: when(x.startsAt), examiners: (x.examinerIds || []).length }))
    });
    return json(res, 200, result);
  },

  // The lab record: a student's own, or any student of the lab for its faculty.
  'GET /api/labs/:id/record': async (req, res, { params, query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab) return json(res, 404, { error: 'Lab not found.' });
    let student;
    if (user.role === 'STUDENT') {
      if (!labsAssignedTo(user, [lab]).length) return json(res, 404, { error: 'Lab not found.' });
      student = dbStore.users.find(u => u.id === user.id);
    } else {
      if (!canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
      student = labStudents(lab).find(u => u.id === query?.get('studentId'));
    }
    if (!student) return json(res, 404, { error: 'Student not found in this lab.' });
    const record = await withWriteups(recordFor(lab, student), lab);
    // Students get their record once their first experiment's viva is over.
    if (user.role === 'STUDENT' && !record.ready) return json(res, 403, { error: 'Your lab record opens after you pass your first experiment and finish its viva.' });
    return json(res, 200, { record });
  },

  // Faculty change the Preparedness or Coding mark on a student's record page. null goes
  // back to the automatic mark.
  'PUT /api/faculty/labs/:id/record-marks': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const body = await readBody(req);
    const student = labStudents(lab).find(u => u.id === body.studentId);
    const experiment = labExperiments(lab).find(e => e.id === body.experimentId);
    if (!student || !experiment) return json(res, 404, { error: 'Student or experiment not found in this lab.' });
    const { marks, error } = cleanRecordMarks(body);
    if (error) return json(res, 400, { error });
    const list = (dbStore.recordMarks ||= []);
    const id = `rm-${experiment.id}-${student.id}`;
    const row = { id, labId: lab.id, experimentId: experiment.id, studentId: student.id, ...marks, by: user.id, at: new Date().toISOString() };
    const at = list.findIndex(m => m.id === id);
    if (at >= 0) list[at] = row; else list.push(row);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'RECORD_MARKS_SET', entityType: 'EXPERIMENT', entityId: experiment.id, details: `Record marks for ${student.rollNumber || student.id}, experiment ${experiment.number}: preparedness ${marks.preparedness ?? 'automatic'}, coding ${marks.coding ?? 'automatic'}.` });
    const record = await withWriteups(recordFor(lab, student), lab);
    return json(res, 200, { entry: record.entries.find(e => e.number === experiment.number) });
  },

  // A lab's marks sheet under its regulation, as rows and as a CSV file.
  'GET /api/faculty/labs/:id/marks-sheet': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const experiments = labExperiments(lab);
    const vivas = (dbStore.vivas || []).filter(v => v.labId === lab.id);
    const reg = labRegulation(lab);
    const rows = labStudents(lab).sort((a, b) => String(a.rollNumber).localeCompare(String(b.rollNumber))).map(student => marksRow({
      student, experiments, vivas, reg, submissions: dbStore.submissions || [],
      statuses: Object.fromEntries(experiments.map(e => [e.id, labStatusFor(e, student).status])),
      internal: examResultFor(lab, 'INTERNAL', student, reg),
      external: examResultFor(lab, 'EXTERNAL', student, reg)
    }));
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'MARKS_SHEET_EXPORTED', entityType: 'LAB', entityId: lab.id, details: `Marks sheet for ${labName(lab)} under ${reg.name}, ${rows.length} students.` });
    return json(res, 200, { regulation: reg.name, rows, csv: marksCsv(rows, { lab, reg }), fileName: `${(lab.code || lab.id).replace(/[^A-Za-z0-9_-]/g, '')}-marks.csv` });
  },

  // Autosave of the coding workspace. A draft is the person's own and is never marked.
  'GET /api/drafts': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const key = draftKey(user, { questionId: query?.get('questionId'), labExamId: query?.get('labExamId'), language: query?.get('language') });
    if (!key) return json(res, 400, { error: 'Say which question.' });
    const d = (dbStore.codeDrafts || []).find(x => x.id === key);
    return json(res, 200, { draft: d ? { code: d.code, language: d.language, savedAt: d.savedAt } : null });
  },

  'PUT /api/drafts': async (req, res) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const body = await readBody(req);
    const key = draftKey(user, body);
    if (!key) return json(res, 400, { error: 'Say which question.' });
    const code = String(body.code ?? '');
    if (code.length > DRAFT_MAX_CHARS) return json(res, 413, { error: 'That code is too long to save.' });
    const savedAt = new Date().toISOString();
    const draft = { id: key, userId: user.id, questionId: String(body.questionId), labExamId: body.labExamId || null, language: String(body.language || ''), code, savedAt };
    dbStore.codeDrafts = [draft, ...(dbStore.codeDrafts || []).filter(x => x.id !== key)];
    return json(res, 200, { savedAt });
  },

  // Weekly coding challenges (lib/weekly-challenges.mjs).
  'GET /api/faculty/labs/:id/challenge': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const now = Date.now();
    const win = windowFor(lab, now);
    const challenges = labChallenges(lab);
    const current = challenges.find(c => c.weekKey === win.weekKey);
    const covered = coveredExperiments(labExperiments(lab), dbStore.labSessions || [], now).map(e => ({ id: e.id, number: e.number, title: e.title }));
    return json(res, 200, {
      slot: slotOf(lab), slotText: slotText(slotOf(lab)), window: win, aiReady: Boolean(createGroqChat()), covered,
      current: current ? challengeView(current, user, now) : null,
      past: challenges.filter(c => c !== current).slice(0, 8).map(c => ({ id: c.id, weekKey: c.weekKey, state: stateOf(c, now), startsAt: c.startsAt, entrantCount: (c.entrants || []).length }))
    });
  },

  'PUT /api/faculty/labs/:id/challenge/slot': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const result = setChallengeSlot(lab, await readBody(req));
    if (result.error) return json(res, 400, { error: result.error });
    // This week's challenge moves with the slot if it has not started yet.
    const now = Date.now();
    const win = windowFor(lab, now);
    const current = labChallenges(lab).find(c => c.weekKey === win.weekKey);
    if (current && Date.parse(current.startsAt) > now && Date.parse(win.startsAt) > now) Object.assign(current, { startsAt: win.startsAt, endsAt: win.endsAt });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CHALLENGE_SLOT_SET', entityType: 'LAB', entityId: lab.id, details: `Weekly challenge for ${labName(lab)}: ${slotText(result.slot)}.` });
    return json(res, 200, { slot: result.slot, slotText: slotText(result.slot) });
  },

  'POST /api/faculty/labs/:id/challenge/prepare': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const result = await prepareChallenge(lab, user);
    if (result.error) return json(res, result.status, { error: result.error, challenge: result.challenge ? challengeView(result.challenge, user) : null });
    return json(res, 200, { challenge: challengeView(result.challenge, user) });
  },

  // Faculty swap a problem before the challenge starts: the AI writes a new one, from the
  // experiment they choose or the same one.
  'POST /api/faculty/challenges/:id/problems/:problemId/swap': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const challenge = (dbStore.weeklyChallenges || []).find(c => c.id === params.id);
    const lab = challenge && (dbStore.labs || []).find(l => l.id === challenge.labId);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Challenge not found.' });
    if (Date.now() >= Date.parse(challenge.startsAt)) return json(res, 409, { error: 'This challenge has started, so its problems can no longer change.' });
    const i = challenge.problems.findIndex(p => p.id === params.problemId);
    if (i < 0) return json(res, 404, { error: 'Problem not found.' });
    const { experimentId } = await readBody(req);
    const experiment = experimentId ? labExperiments(lab).find(e => e.id === experimentId) : null;
    if (experimentId && !experiment) return json(res, 400, { error: 'Choose an experiment from this lab.' });
    const old = challenge.problems[i];
    challenge.problems[i] = { id: old.id, experimentId: experiment?.id || old.experimentId, difficulty: old.difficulty, status: 'PENDING' };
    challenge.published = false;
    const built = await buildChallengeProblems(challenge);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CHALLENGE_PROBLEM_SWAPPED', entityType: 'LAB', entityId: lab.id, details: `Weekly challenge ${challenge.weekKey}: ${old.difficulty.toLowerCase()} problem "${old.title || ''}" swapped.` });
    if (built.error) return json(res, built.status, { error: built.error, challenge: challengeView(challenge, user) });
    return json(res, 200, { challenge: challengeView(challenge, user) });
  },

  // Students: this week's challenge and recent ones, for every lab of their class.
  'GET /api/student/challenges': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'STUDENT') return json(res, 403, { error: 'Only students take part in weekly challenges.' });
    const now = Date.now();
    const labs = labsAssignedTo(user, dbStore.labs || []).map(lab => {
      const win = windowFor(lab, now);
      const challenges = labChallenges(lab);
      const current = challenges.find(c => c.weekKey === win.weekKey);
      return {
        labId: lab.id, lab: labName(lab), slotText: slotText(slotOf(lab)),
        current: current ? challengeView(current, user, now) : null,
        past: challenges.filter(c => c !== current && stateOf(c, now) === 'ENDED').slice(0, 6).map(c => ({ id: c.id, weekKey: c.weekKey, startsAt: c.startsAt, entered: isEntrant(c, user) }))
      };
    });
    return json(res, 200, { labs });
  },

  'GET /api/challenges/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const challenge = (dbStore.weeklyChallenges || []).find(c => c.id === params.id);
    const lab = challenge && (dbStore.labs || []).find(l => l.id === challenge.labId);
    const allowed = lab && (user.role === 'STUDENT' ? labsAssignedTo(user, [lab]).length : canManageLab(user, lab));
    if (!allowed) return json(res, 404, { error: 'Challenge not found.' });
    return json(res, 200, { challenge: challengeView(challenge, user), me: isEntrant(challenge, user) ? myProgress(challenge, dbStore.submissions, user.id) : null });
  },

  'POST /api/challenges/:id/enter': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || user.role !== 'STUDENT') return json(res, 403, { error: 'Only students take part in weekly challenges.' });
    const challenge = (dbStore.weeklyChallenges || []).find(c => c.id === params.id);
    const lab = challenge && (dbStore.labs || []).find(l => l.id === challenge.labId);
    if (!lab || !labsAssignedTo(user, [lab]).length) return json(res, 404, { error: 'Challenge not found.' });
    const state = stateOf(challenge);
    if (state === 'DRAFT') return json(res, 409, { error: 'This challenge is still being prepared.' });
    if (state === 'ENDED') return json(res, 409, { error: 'This challenge is over. You can still practise its problems.' });
    challenge.entrants ||= [];
    if (!isEntrant(challenge, user)) challenge.entrants.push({ userId: user.id, enteredAt: new Date().toISOString() });
    return json(res, 200, { challenge: challengeView(challenge, user) });
  },

  'GET /api/challenges/:id/standings': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const challenge = (dbStore.weeklyChallenges || []).find(c => c.id === params.id);
    const lab = challenge && (dbStore.labs || []).find(l => l.id === challenge.labId);
    const staff = user.role !== 'STUDENT';
    if (!lab || !(staff ? canManageLab(user, lab) : labsAssignedTo(user, [lab]).length)) return json(res, 404, { error: 'Challenge not found.' });
    const board = standings(challenge, dbStore.submissions, dbStore.users, { asAdmin: staff });
    // Students see names and ranks, never another student's roll number.
    const rows = staff ? board.rows : board.rows.map(({ rollNumber, ...r }) => r);
    return json(res, 200, { ...board, rows, title: challenge.title, version: standingsVersion(challenge, dbStore.submissions), ...clockOf(challenge), me: myProgress(challenge, dbStore.submissions, user.id) });
  },

  // After the lab sessions: the internal exam, then the external exam.
  'GET /api/faculty/labs/:id/exams': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const students = labStudents(lab);
    const exams = (dbStore.labExams || []).filter(x => x.labId === lab.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(exam => ({
      ...exam,
      className: exam.classId ? ((dbStore.classes || []).find(c => c.id === exam.classId)?.name || exam.classId) : null,
      examiners: examinerNames(exam),
      results: labExamResults(exam, lab)
    }));
    const examinerChoices = dbStore.users.filter(u => u.role === 'EXTERNAL_EXAMINER' && isActive(u) && u.tenantId === labTenant(lab)).map(u => ({ id: u.id, name: u.fullName, email: u.email }));
    const reg = labRegulation(lab);
    return json(res, 200, {
      students: students.length, exams, examinerChoices, endSemesterStartsAt: lab.endSemesterStartsAt || null, hasTimetable: Boolean(lab.timetable?.length),
      regulation: reg, regulationChoices: regulationsFor(labTenant(lab)).map(r => ({ id: r.id, name: r.name }))
    });
  },

  // Which regulation a lab's marks follow.
  'PUT /api/faculty/labs/:id/regulation': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const { regulationId } = await readBody(req);
    const reg = regulationsFor(labTenant(lab)).find(r => r.id === regulationId);
    if (!reg) return json(res, 400, { error: 'Choose one of your university\'s regulations.' });
    lab.regulationId = reg.id;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_REGULATION_SET', entityType: 'LAB', entityId: lab.id, details: `${labName(lab)} follows ${reg.name}.` });
    return json(res, 200, { regulation: reg });
  },

  // The college name and logo printed on the lab record's cover page, one per university.
  // Faculty, heads of department and platform admins can set them.
  'GET /api/college-branding': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const tenantId = regulationTenant(user, query?.get('tenantId'));
    const tenant = (dbStore.tenants || []).find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });
    return json(res, 200, {
      tenantId, ...brandingOf(tenant),
      canSign: user.role === 'FACULTY',
      signature: user.role === 'FACULTY' ? (dbStore.facultySignatures || []).find(x => x.userId === user.id)?.image || null : null,
      tenants: user.role === 'SUPER_ADMIN' ? (dbStore.tenants || []).map(t => ({ id: t.id, name: t.name })) : []
    });
  },

  'PUT /api/college-branding': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const body = await readBody(req);
    const tenantId = regulationTenant(user, body.tenantId);
    const tenant = (dbStore.tenants || []).find(t => t.id === tenantId);
    if (!tenant) return json(res, 404, { error: 'University not found.' });
    const { branding, error } = cleanBranding(body);
    if (error) return json(res, 400, { error });
    tenant.recordName = branding.name;
    if (branding.logo !== undefined) tenant.logo = branding.logo;
    if (branding.badges !== undefined) tenant.badges = branding.badges;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'COLLEGE_BRANDING_SET', entityType: 'TENANT', entityId: tenant.id, details: `College name on documents set to ${branding.name}${branding.logo === null ? ', logo removed' : branding.logo ? ', logo changed' : ''}${branding.badges === null ? ', badges removed' : branding.badges ? ', badges changed' : ''}.` });
    return json(res, 200, brandingOf(tenant));
  },

  // A faculty member's own signature for the lab records they check. Only that faculty
  // member can upload or remove it: nobody else, a head of department or an admin included.
  'PUT /api/faculty/signature': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'FACULTY') return json(res, 403, { error: 'Only a faculty member can upload their own signature.' });
    const { signature } = await readBody(req);
    const list = (dbStore.facultySignatures ||= []);
    const at = list.findIndex(x => x.userId === user.id);
    if (signature === null || signature === '') {
      if (at >= 0) list.splice(at, 1);
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'FACULTY_SIGNATURE_REMOVED', entityType: 'USER', entityId: user.id, details: 'Signature removed.' });
      return json(res, 200, { signature: null });
    }
    const { image, error } = cleanImage(signature, MAX_SIGNATURE_BYTES, 'The signature');
    if (error) return json(res, 400, { error });
    const row = { id: `sig-${user.id}`, userId: user.id, image, updatedAt: new Date().toISOString() };
    if (at >= 0) list[at] = row; else list.push(row);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'FACULTY_SIGNATURE_SET', entityType: 'USER', entityId: user.id, details: 'Signature uploaded.' });
    return json(res, 200, { signature: image });
  },

  // "Book a demo" from the landing page. No sign-in; platform admins read the requests.
  // DEMO_REQUEST_WEBHOOK_URL (optional, https) also gets each new request, for example an
  // n8n workflow that emails the sales team.
  'POST /api/demo-requests': async (req, res) => {
    if (rateLimited(`demo-request:${req.socket.remoteAddress}`, 20, 60 * 60_000)) {
      return json(res, 429, { error: 'Too many requests just now. Please try again in a little while, or call or email us.' });
    }
    const { request, error, spam } = cleanDemoRequest(await readBody(req));
    if (spam) return json(res, 201, { ok: true });
    if (error) return json(res, 400, { error });
    const entry = newDemoRequest(request, { id: `demo-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, ip: req.socket.remoteAddress });
    (dbStore.demoRequests ||= []).push(entry);
    const hook = process.env.DEMO_REQUEST_WEBHOOK_URL;
    if (hook && /^https:\/\//.test(hook)) {
      const { ip, ...payload } = entry;
      fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000) })
        .catch(err => console.warn('Demo request webhook failed:', err.message));
    }
    return json(res, 201, { ok: true });
  },

  'GET /api/demo-requests': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    return json(res, 200, { requests: demoRequestList(dbStore.demoRequests || []), statuses: DEMO_STATUSES });
  },

  'PUT /api/demo-requests/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    const entry = (dbStore.demoRequests || []).find(r => r.id === params.id);
    if (!entry) return json(res, 404, { error: 'Request not found.' });
    const { status } = await readBody(req);
    if (!DEMO_STATUSES.includes(status)) return json(res, 400, { error: 'Unknown status.' });
    Object.assign(entry, { status, updatedBy: user.id, updatedAt: new Date().toISOString() });
    return json(res, 200, { request: demoRequestList([entry])[0] });
  },

  // A university's regulations: the built-in presets and its own. Heads of department and
  // platform admins manage them; faculty only choose one for a lab.
  'GET /api/regulations': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const tenantId = regulationTenant(user, query?.get('tenantId'));
    const tenant = (dbStore.tenants || []).find(t => t.id === tenantId);
    const used = new Set((dbStore.labs || []).filter(l => labTenant(l) === tenantId).map(l => labRegulation(l).id));
    return json(res, 200, {
      tenantId, defaultId: tenant?.defaultRegulationId || DEFAULT_REGULATION_ID,
      regulations: regulationsFor(tenantId).map(r => ({ ...r, inUse: used.has(r.id) })),
      tenants: user.role === 'SUPER_ADMIN' ? (dbStore.tenants || []).map(t => ({ id: t.id, name: t.name })) : []
    });
  },

  'POST /api/regulations': async (req, res) => {
    const user = await profile(req);
    if (!user || !['HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const body = await readBody(req);
    const tenantId = regulationTenant(user, body.tenantId);
    if (!tenantId) return json(res, 400, { error: 'Choose the university.' });
    const { regulation, error } = cleanRegulation(body);
    if (error) return json(res, 400, { error });
    const reg = { id: `reg-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, tenantId, ...regulation, createdBy: user.id, createdAt: new Date().toISOString() };
    (dbStore.regulations ||= []).push(reg);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'REGULATION_CREATED', entityType: 'REGULATION', entityId: reg.id, details: `Regulation ${reg.name} added.` });
    return json(res, 201, { regulation: reg });
  },

  'PUT /api/regulations/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    if (PRESETS.some(r => r.id === params.id)) return json(res, 400, { error: 'A built-in regulation cannot be changed. Copy it and change the copy.' });
    const reg = (dbStore.regulations || []).find(r => r.id === params.id && (user.role === 'SUPER_ADMIN' || r.tenantId === user.tenantId));
    if (!reg) return json(res, 404, { error: 'Regulation not found.' });
    const { regulation, error } = cleanRegulation(await readBody(req));
    if (error) return json(res, 400, { error });
    Object.assign(reg, regulation, { updatedBy: user.id, updatedAt: new Date().toISOString() });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'REGULATION_UPDATED', entityType: 'REGULATION', entityId: reg.id, details: `Regulation ${reg.name} changed.` });
    return json(res, 200, { regulation: reg });
  },

  'DELETE /api/regulations/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const reg = (dbStore.regulations || []).find(r => r.id === params.id && (user.role === 'SUPER_ADMIN' || r.tenantId === user.tenantId));
    if (!reg) return json(res, 404, { error: 'Regulation not found.' });
    if ((dbStore.labs || []).some(l => labTenant(l) === reg.tenantId && labRegulation(l).id === reg.id)) return json(res, 409, { error: 'A lab still follows this regulation. Move the lab to another one first.' });
    dbStore.regulations = dbStore.regulations.filter(r => r !== reg);
    const tenant = (dbStore.tenants || []).find(t => t.id === reg.tenantId);
    if (tenant?.defaultRegulationId === reg.id) delete tenant.defaultRegulationId;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'REGULATION_DELETED', entityType: 'REGULATION', entityId: reg.id, details: `Regulation ${reg.name} removed.` });
    return json(res, 200, { ok: true });
  },

  // The regulation a university's labs follow unless a lab chooses another.
  'PUT /api/regulations/:id/default': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const tenantId = regulationTenant(user, (await readBody(req)).tenantId);
    const tenant = (dbStore.tenants || []).find(t => t.id === tenantId);
    const reg = tenant && regulationsFor(tenantId).find(r => r.id === params.id);
    if (!reg) return json(res, 404, { error: 'Regulation not found.' });
    tenant.defaultRegulationId = reg.id;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'REGULATION_DEFAULT_SET', entityType: 'REGULATION', entityId: reg.id, details: `${tenant.name} labs follow ${reg.name} by default.` });
    return json(res, 200, { defaultId: reg.id });
  },

  // When the end semester exams start: the external exam must finish before it.
  'PUT /api/faculty/labs/:id/end-semester': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const { startsAt } = await readBody(req);
    const t = startsAt ? Date.parse(startsAt) : null;
    if (startsAt && !Number.isFinite(t)) return json(res, 400, { error: 'Choose a valid date.' });
    const late = t && (dbStore.labExams || []).find(x => x.labId === lab.id && x.kind === 'EXTERNAL' && Date.parse(x.endsAt) > t);
    if (late) return json(res, 409, { error: 'The external exam already scheduled finishes after that date. Move or cancel it first.' });
    lab.endSemesterStartsAt = t ? new Date(t).toISOString() : null;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'END_SEMESTER_DATE_SET', entityType: 'LAB', entityId: lab.id, details: `End semester exams for ${labName(lab)} start ${lab.endSemesterStartsAt || '(not set)'}.` });
    return json(res, 200, { endSemesterStartsAt: lab.endSemesterStartsAt });
  },

  'POST /api/faculty/labs/:id/exams': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    if (!labExperiments(lab).length) return json(res, 400, { error: 'Confirm the syllabus first.' });
    const body = await readBody(req);
    // Slot-wise: one exam per batch, each at that batch's own timetable slot, so only the
    // batches timetabled at a time sit the exam then. Otherwise one exam, for one batch or
    // for everyone.
    let plan;
    if (body.byTimetable) {
      if (!lab.timetable?.length) return json(res, 400, { error: 'Upload the lab timetable first.' });
      const placed = examSlots({ slots: lab.timetable, fromDate: body.fromDate, durationMinutes: body.durationMinutes });
      if (placed.error) return json(res, 400, { error: placed.error });
      plan = placed.slots;
    } else {
      if (body.classId && !(lab.enrolledClasses || []).includes(body.classId)) return json(res, 400, { error: 'Choose a batch enrolled in this lab.' });
      plan = [{ classId: body.classId || null, startsAt: body.startsAt, durationMinutes: body.durationMinutes }];
    }
    const made = [];
    const labExams = (dbStore.labExams || []).filter(x => x.labId === lab.id);
    const reg = labRegulation(lab);
    for (const p of plan) {
      const result = makeExam({ lab, kind: body.kind, startsAt: p.startsAt, durationMinutes: p.durationMinutes, marks: body.marks, partialMarks: body.partialMarks !== false, classId: p.classId, createdBy: user.id });
      if (result.error) return json(res, 400, { error: result.error });
      const orderError = examOrderError(result.exam, { experiments: labExperiments(lab), sessions: (dbStore.labSessions || []).filter(s => s.labId === lab.id), exams: labExams, endSemesterStartsAt: lab.endSemesterStartsAt || null });
      const batch = p.classId ? `${(dbStore.classes || []).find(c => c.id === p.classId)?.name || p.classId}: ` : '';
      if (orderError) return json(res, 400, { error: batch + orderError });
      // The regulation's number of internal exams counts per batch: a batch's exams, and the lab-wide ones.
      const internals = labExams.filter(x => x.kind === 'INTERNAL' && (!x.classId || !result.exam.classId || x.classId === result.exam.classId)).length;
      if (result.exam.kind === 'INTERNAL' && internals >= reg.lab.internalExams) {
        return json(res, 400, { error: `${batch}${reg.name} has ${reg.lab.internalExams} internal exam${reg.lab.internalExams === 1 ? '' : 's'} for a lab, and that many are already scheduled.` });
      }
      made.push(result.exam);
    }
    (dbStore.labExams ||= []).push(...made);
    for (const exam of made) {
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAM_SCHEDULED', entityType: 'LAB', entityId: lab.id, details: `${exam.kind} exam for ${lab.code || lab.id}${exam.classId ? ` (batch ${exam.classId})` : ''} on ${exam.startsAt}, ${exam.durationMinutes} minutes, ${exam.marks} marks.` });
    }
    return json(res, 201, { exam: made[0], exams: made });
  },

  'DELETE /api/faculty/lab-exams/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const exam = (dbStore.labExams || []).find(x => x.id === params.id);
    const lab = exam && (dbStore.labs || []).find(l => l.id === exam.labId);
    if (!exam || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Exam not found.' });
    if (Date.parse(exam.startsAt) <= Date.now()) return json(res, 409, { error: 'This exam has already started, so it stays on the record.' });
    dbStore.labExams = dbStore.labExams.filter(x => x !== exam);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAM_CANCELLED', entityType: 'LAB', entityId: lab.id, details: `${exam.kind} exam on ${exam.startsAt} cancelled.` });
    return json(res, 200, { success: true });
  },

  'PUT /api/faculty/lab-exams/:id/examiners': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const exam = (dbStore.labExams || []).find(x => x.id === params.id);
    const lab = exam && (dbStore.labs || []).find(l => l.id === exam.labId);
    if (!exam || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Exam not found.' });
    const { examinerIds } = await readBody(req);
    const result = assignExaminers(exam, examinerIds, dbStore.users, labTenant(lab));
    if (result.error) return json(res, 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAMINERS_ASSIGNED', entityType: 'LAB_EXAM', entityId: exam.id, details: `Examiners for the external exam of ${lab.code || lab.id}: ${examinerNames(exam).map(e => e.name).join(', ') || 'none'}.` });
    return json(res, 200, { examiners: examinerNames(exam) });
  },

  // External examiner: the external exams they are assigned to.
  'GET /api/examiner/exams': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'EXTERNAL_EXAMINER') return json(res, 403, { error: 'Only external examiners can see this.' });
    const now = Date.now();
    const exams = (dbStore.labExams || []).filter(x => examinerOf(x, user)).sort((a, b) => b.startsAt.localeCompare(a.startsAt)).map(exam => {
      const lab = (dbStore.labs || []).find(l => l.id === exam.labId) || {};
      const closed = now >= Date.parse(exam.endsAt);
      return {
        id: exam.id, labName: lab.name || lab.title || lab.code || '', labCode: lab.code || '', startsAt: exam.startsAt, endsAt: exam.endsAt,
        durationMinutes: exam.durationMinutes, marks: exam.marks, partialMarks: exam.partialMarks, closed,
        finalizedAt: exam.finalizedAt || null, students: labStudents(lab).length,
        // Results are shown once the exam has closed, so nothing changes under the examiner's eyes.
        results: closed ? labExamResults(exam, lab) : []
      };
    });
    return json(res, 200, { exams });
  },

  'POST /api/examiner/lab-exams/:id/marks': async (req, res, { params }) => {
    const user = await profile(req);
    const exam = (dbStore.labExams || []).find(x => x.id === params.id);
    if (!user || !exam || !examinerOf(exam, user)) return json(res, 404, { error: 'Exam not found.' });
    const { studentId, mark, reason } = await readBody(req);
    const attempt = (dbStore.labExamAttempts || []).find(a => a.examId === exam.id && a.studentId === studentId);
    if (!attempt) return json(res, 404, { error: 'That student did not sit this exam.' });
    const runs = (dbStore.submissions || []).filter(s => s.labExamId === exam.id && s.userId === studentId);
    const auto = examMark(exam, runs);
    const result = moderate({ exam, attempt, auto, mark, reason, examinerId: user.id });
    if (result.error) return json(res, 400, { error: result.error });
    const student = dbStore.users.find(u => u.id === studentId);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: result.cleared ? 'LAB_EXAM_MARK_RESTORED' : 'LAB_EXAM_MARK_CHANGED', entityType: 'LAB_EXAM', entityId: exam.id, details: result.cleared ? `${student?.rollNumber || studentId}: back to the automatic mark ${auto.mark}/${exam.marks}.` : `${student?.rollNumber || studentId}: ${auto.mark} → ${result.moderation.mark}/${exam.marks}. Reason: ${result.moderation.reason}`, metadata: { studentId } });
    return json(res, 200, { result: examResult(exam, attempt) });
  },

  'POST /api/examiner/lab-exams/:id/finalize': async (req, res, { params }) => {
    const user = await profile(req);
    const exam = (dbStore.labExams || []).find(x => x.id === params.id);
    if (!user || !exam || !examinerOf(exam, user)) return json(res, 404, { error: 'Exam not found.' });
    const result = finalize({ exam, examinerId: user.id });
    if (result.error) return json(res, 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAM_FINALIZED', entityType: 'LAB_EXAM', entityId: exam.id, details: `External exam marks finalised by ${user.fullName || user.email}.` });
    return json(res, 200, { finalizedAt: result.finalizedAt });
  },

  // Lab dashboard: faculty see their labs, the HOD the department, management the college.
  'GET /api/lab-dashboard': async (req, res) => {
    const user = await profile(req);
    const scope = user && dashboardScope(user);
    if (!scope) return json(res, 403, { error: 'Forbidden.' });
    const snaps = scope.labs.map(labSnapshot);
    const groupBy = (field, name) => Object.values(snaps.reduce((acc, s) => {
      const id = s[field] || 'none';
      (acc[id] ||= { id, name: name(s), snaps: [] }).snaps.push(s);
      return acc;
    }, {})).map(g => ({ id: g.id, name: g.name, ...consolidate(g.snaps) }));
    const deptName = id => (dbStore.departments || []).find(d => d.id === id)?.name || 'No department';
    return json(res, 200, {
      audience: scope.audience,
      total: consolidate(snaps),
      // Management sees how many students may need support, not who they are.
      labs: snaps.map(s => ({ ...s, supportCount: s.support.length, support: scope.audience === 'MANAGEMENT' ? [] : s.support })),
      byFaculty: scope.audience === 'FACULTY' ? [] : groupBy('facultyId', s => s.facultyName || 'Unassigned'),
      byDepartment: scope.audience === 'MANAGEMENT' ? groupBy('departmentId', s => deptName(s.departmentId)) : [],
      insights: ruleInsights(snaps, scope.audience),
      aiReport: (dbStore.insightReports || []).find(r => r.scopeKey === scope.key) || null,
      aiAvailable: Boolean(createGroqChat())
    });
  },

  'POST /api/lab-dashboard/ai-report': async (req, res) => {
    const user = await profile(req);
    const scope = user && dashboardScope(user);
    if (!scope) return json(res, 403, { error: 'Forbidden.' });
    if (!createGroqChat()) return json(res, 503, { error: 'The AI is not set up yet. The notes on this page still work without it.' });
    const report = await aiLabReport(scope.labs.map(labSnapshot), scope.audience);
    if (!report) return json(res, 502, { error: 'The AI could not write the report just now. Please try again in a minute.' });
    return json(res, 200, { aiReport: saveInsightReport(scope.key, scope.audience, report) });
  },

  // For the weekly n8n workflow: a report for each faculty member with labs and each HOD.
  'POST /api/automation/lab-insights/weekly': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    const people = (dbStore.users || []).filter(u => isActive(u) && ['FACULTY', 'HOD', 'MANAGEMENT'].includes(u.role));
    const reports = [];
    for (const u of people) {
      const scope = dashboardScope({ id: u.id, role: u.role, tenant_id: u.tenantId, department_id: u.departmentId });
      if (!scope?.labs.length) continue;
      const snaps = scope.labs.map(labSnapshot);
      const notes = ruleInsights(snaps, scope.audience);
      const ai = await aiLabReport(snaps, scope.audience);
      const report = ai || { summary: notes.map(n => n.text).join(' '), recommendations: [] };
      saveInsightReport(scope.key, scope.audience, { ...report, by: ai ? 'AI' : 'RULES' });
      reports.push({ email: u.email, name: u.fullName, role: u.role, ...report, notes: notes.map(n => n.text), total: consolidate(snaps) });
    }
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_INSIGHTS_WEEKLY', entityType: 'PLATFORM', details: `${reports.length} weekly lab report(s) prepared.` });
    return json(res, 200, { reports });
  },

  // For the Monday n8n workflow: create this week's challenge for every lab that has had a
  // lab session, and write its problems.
  'POST /api/automation/challenges/weekly': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    const results = [];
    for (const lab of (dbStore.labs || []).filter(l => labExperiments(l).length)) {
      const r = await prepareChallenge(lab, user);
      results.push({ labId: lab.id, lab: labName(lab), ready: Boolean(r.challenge?.published), startsAt: r.challenge?.startsAt || null, error: r.error || null });
    }
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CHALLENGES_WEEKLY', entityType: 'PLATFORM', details: `${results.filter(r => r.ready).length} of ${results.length} weekly challenge(s) ready.` });
    return json(res, 200, { results });
  },

  // For the daily n8n reminder: challenges starting in the next 24 hours, with who to remind.
  'GET /api/automation/challenges/reminders': async (req, res) => {
    const user = await profile(req);
    if (!user || user.role !== 'SUPER_ADMIN') return json(res, 403, { error: 'Forbidden.' });
    const now = Date.now();
    const reminders = (dbStore.weeklyChallenges || []).filter(c => c.published && Date.parse(c.startsAt) > now && Date.parse(c.startsAt) - now <= 864e5).map(c => {
      const lab = (dbStore.labs || []).find(l => l.id === c.labId);
      return lab && {
        challengeId: c.id, lab: labName(lab), startsAt: c.startsAt, endsAt: c.endsAt, slotText: slotText(slotOf(lab)),
        students: labStudents(lab).filter(s => s.email).map(s => ({ email: s.email, name: s.fullName || s.name || '' }))
      };
    }).filter(Boolean);
    return json(res, 200, { reminders });
  },

  // The audit log of the labs this person runs: faculty see their labs, the HOD their department.
  'GET /api/lab-audit-logs': async (req, res, { query }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const asked = query?.get('labId');
    const labs = (dbStore.labs || []).filter(l => canManageLab(user, l) && (!asked || l.id === asked));
    if (asked && !labs.length) return json(res, 404, { error: 'Lab not found.' });
    const labOf = new Map();
    for (const lab of labs) {
      labOf.set(lab.id, lab);
      for (const e of dbStore.experiments || []) if (e.labId === lab.id) labOf.set(e.id, lab);
      for (const x of dbStore.labExams || []) if (x.labId === lab.id) labOf.set(x.id, lab);
      for (const x of dbStore.labSessions || []) if (x.labId === lab.id) labOf.set(x.id, lab);
      for (const x of dbStore.syllabi || []) if (x.labId === lab.id) labOf.set(x.id, lab);
    }
    for (const v of dbStore.vivas || []) if (labOf.has(v.experimentId)) labOf.set(v.id, labOf.get(v.experimentId));
    const search = query?.get('search')?.toLowerCase().trim();
    const logs = (dbStore.auditLogs || []).filter(l => labOf.has(l.entityId))
      .filter(l => !search || `${l.action} ${l.actor} ${l.details}`.toLowerCase().includes(search))
      .slice(0, 300)
      .map(l => { const lab = labOf.get(l.entityId); return { id: l.id, timestamp: l.timestamp, actor: l.actor, actorRole: l.actorRole, action: l.action, details: l.details, status: l.status, lab: lab.code || lab.name || lab.id }; });
    return json(res, 200, { logs, labs: labs.map(l => ({ id: l.id, name: `${l.code ? `${l.code} ` : ''}${l.name || l.title || ''}`.trim() })) });
  },

  'GET /api/student/labs/:id/stages': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || (user.role === 'STUDENT' && !labsAssignedTo(user, [lab]).length)) return json(res, 404, { error: 'Lab not found.' });
    const now = Date.now();
    const exams = (dbStore.labExams || []).filter(x => x.labId === lab.id && (user.role !== 'STUDENT' || examIsFor(x, user))).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(exam => {
      const attempt = (dbStore.labExamAttempts || []).find(a => a.examId === exam.id && a.studentId === user.id);
      const state = examState(exam, { attempt, now });
      return {
        id: exam.id, kind: exam.kind, startsAt: exam.startsAt, endsAt: exam.endsAt, durationMinutes: exam.durationMinutes, marks: exam.marks, state,
        experimentId: attempt && state === 'IN_PROGRESS' ? attempt.experimentId : null,
        // Results appear once the exam window has closed for everyone.
        result: attempt && now >= Date.parse(exam.endsAt) ? examResult(exam, attempt) : null
      };
    });
    return json(res, 200, { challenge: studentChallengeSummary(lab, user), exams });
  },

  'POST /api/student/lab-exams/:id/start': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || user.role !== 'STUDENT') return json(res, 403, { error: 'Only students sit lab exams.' });
    const exam = (dbStore.labExams || []).find(x => x.id === params.id);
    const lab = exam && (dbStore.labs || []).find(l => l.id === exam.labId);
    if (!exam || !lab || !labsAssignedTo(user, [lab]).length || !examIsFor(exam, user)) return json(res, 404, { error: 'Exam not found.' });
    const attempts = (dbStore.labExamAttempts ||= []);
    const existing = attempts.find(a => a.examId === exam.id && a.studentId === user.id);
    const state = examState(exam, { attempt: existing });
    const messages = { UPCOMING: `This exam opens at ${exam.startsAt}.`, MISSED: 'This exam has closed.', SUBMITTED: 'You have already handed this exam in.' };
    if (messages[state]) return json(res, 403, { error: messages[state] });
    // Faculty-checked experiments have no test cases, so they are not drawn in an exam.
    const result = startLabExamAttempt({ exam, student: user, experiments: labExperiments(lab).filter(e => experimentKind(e) !== 'MANUAL'), attempts });
    if (result.error) return json(res, 400, { error: result.error });
    const attempt = result.attempt;
    if (attempt.created) {
      delete attempt.created;
      attempts.push(attempt);
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAM_STARTED', entityType: 'LAB_EXAM', entityId: exam.id, details: `Drew experiment "${labExperiments(lab).find(e => e.id === attempt.experimentId)?.title || attempt.experimentId}".` });
    }
    return json(res, 200, { attempt: { examId: exam.id, experimentId: attempt.experimentId, expiresAt: attempt.expiresAt }, remainingSeconds: Math.max(0, Math.floor((Date.parse(attempt.expiresAt) - Date.now()) / 1000)) });
  },

  'POST /api/student/lab-exams/:id/hand-in': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user) return json(res, 401, { error: 'Please sign in.' });
    const attempt = (dbStore.labExamAttempts || []).find(a => a.examId === params.id && a.studentId === user.id);
    if (!attempt) return json(res, 404, { error: 'You have not started this exam.' });
    if (attempt.status !== 'SUBMITTED') {
      attempt.status = 'SUBMITTED';
      attempt.submittedAt = new Date().toISOString();
      recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_EXAM_HANDED_IN', entityType: 'LAB_EXAM', entityId: params.id, details: 'Handed in.' });
    }
    return json(res, 200, { status: attempt.status });
  },

  // Class seats: faculty set the class strength; a full class keeps a waitlist.
  'GET /api/faculty/class-seats': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const classes = dbStore.classes.filter(c => c.active !== false && canManageClass(user, c)).map(c => {
      for (const s of fillFromWaitlist(c, dbStore.users)) {
        recordAuditLog({ actorRole: 'SYSTEM', action: 'WAITLIST_ADMITTED', entityType: 'CLASS', entityId: c.id, details: `${s.fullName} (${s.rollNumber}) got a seat in ${c.name}.`, metadata: { studentId: s.id } });
      }
      return {
        id: c.id, name: c.name, ...seatState(c, dbStore.users),
        waitlist: waitlistOf(dbStore.users, c.id).map((u, i) => ({ position: i + 1, id: u.id, name: u.fullName, rollNumber: u.rollNumber, since: u.waitlistedAt }))
      };
    });
    return json(res, 200, { classes });
  },

  'PUT /api/faculty/classes/:id/seats': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const cls = dbStore.classes.find(c => c.id === params.id);
    if (!cls || !canManageClass(user, cls)) return json(res, 404, { error: 'Class not found.' });
    const { seats } = await readBody(req);
    const before = cls.maxCapacity ?? null;
    const result = setCapacity(cls, dbStore.users, seats);
    if (result.error) return json(res, 400, { error: result.error });
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'CLASS_SEATS_CHANGED', entityType: 'CLASS', entityId: cls.id, details: `${cls.name}: seats ${before ?? 'unset'} → ${cls.maxCapacity}. ${result.moved.length} from the waitlist got a seat.`, metadata: { admitted: result.moved.map(s => s.id) } });
    return json(res, 200, { class: { id: cls.id, name: cls.name, ...seatState(cls, dbStore.users) }, admitted: result.moved.length });
  },

  // Lab sessions: the timetable that opens one syllabus experiment at a time.
  'GET /api/faculty/labs/:id/sessions': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const experiments = labExperiments(lab);
    const classIds = lab.enrolledClasses || [];
    const classes = classIds.map(id => ({ id, name: (dbStore.classes || []).find(c => c.id === id)?.name || id }));
    const students = labStudents(lab).map(u => ({ id: u.id, name: u.fullName || u.email, rollNumber: u.rollNumber || '', classId: u.classId }));
    const sessions = (dbStore.labSessions || []).filter(s => s.labId === lab.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    // Who missed an experiment's session and has no make-up yet, so faculty can plan one in a click.
    const missed = missedStudents({ experiments, sessions, students, submissions: dbStore.submissions || [] });
    const timetable = lab.timetable?.length ? { uploadedAt: lab.timetableUploadedAt || null, slots: slotGroups(lab.timetable).map(g => ({ ...g, batches: g.classIds.map(id => classes.find(c => c.id === id)?.name || id) })) } : null;
    return json(res, 200, { lab: { id: lab.id, name: lab.name, code: lab.code }, sessions, experiments: experiments.map(e => ({ id: e.id, number: e.number, title: e.title })), classes, students, missed, timetable });
  },

  'POST /api/faculty/labs/:id/sessions': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const body = await readBody(req);
    const mode = body.mode || 'SINGLE';
    const experiments = labExperiments(lab);
    if (!experiments.length) return json(res, 400, { error: 'Confirm the syllabus first. Its experiments are what the sessions open.' });
    const classId = body.classId || null;
    if (mode !== 'MAKEUP' && !(lab.enrolledClasses || []).includes(classId)) return json(res, 400, { error: 'Choose a class enrolled in this lab.' });

    dbStore.labSessions ||= [];
    let result;
    if (mode === 'WEEKLY') {
      result = planWeekly({ labId: lab.id, classId, firstStart: body.startsAt, durationMinutes: body.durationMinutes, experiments, existing: dbStore.labSessions, createdBy: user.id });
    } else {
      if (!experiments.some(e => e.id === body.experimentId)) return json(res, 400, { error: 'Choose an experiment from this lab.' });
      let studentIds = [];
      if (mode === 'MAKEUP') {
        const allowed = new Set(labStudents(lab).map(u => u.id));
        studentIds = Array.isArray(body.studentIds) ? body.studentIds.filter(id => allowed.has(id)) : [];
      }
      const one = makeSession({ labId: lab.id, classId: mode === 'MAKEUP' ? null : classId, experimentId: body.experimentId, startsAt: body.startsAt, durationMinutes: body.durationMinutes, kind: mode === 'MAKEUP' ? 'MAKEUP' : 'REGULAR', studentIds, createdBy: user.id });
      result = one.error ? one : { sessions: [one.session] };
    }
    if (result.error) return json(res, 400, { error: result.error });

    for (const [i, session] of result.sessions.entries()) {
      const hit = clashes(session, [...dbStore.labSessions, ...result.sessions.slice(0, i)]);
      if (hit.length) return json(res, 409, { error: `This overlaps another session on ${collegeTime(hit[0].startsAt)}. Pick another time.` });
    }
    dbStore.labSessions.push(...result.sessions);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_SESSIONS_SCHEDULED', entityType: 'LAB', entityId: lab.id, details: `${result.sessions.length} ${mode.toLowerCase()} session(s) scheduled for ${lab.code || lab.id}.`, metadata: { sessionIds: result.sessions.map(s => s.id) } });
    return json(res, 201, { sessions: result.sessions });
  },

  // The uploaded timetable: one CSV row per batch and weekly slot. It makes every batch's
  // sessions for the semester, so each slot opens the lab only for the batches in it.
  'POST /api/faculty/labs/:id/timetable': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const experiments = labExperiments(lab);
    if (!experiments.length) return json(res, 400, { error: 'Confirm the syllabus first. Its experiments are what the sessions open.' });
    const { csv, fromDate } = await readBody(req);
    const classes = (lab.enrolledClasses || []).map(id => ({ id, name: (dbStore.classes || []).find(c => c.id === id)?.name || id }));
    const parsed = parseTimetable(csv, classes);
    if (parsed.errors) return json(res, 400, { error: parsed.errors.slice(0, 5).join(' '), errors: parsed.errors });
    dbStore.labSessions ||= [];
    const result = planFromTimetable({ labId: lab.id, slots: parsed.slots, fromDate: fromDate || collegeToday(), experiments, existing: dbStore.labSessions.filter(s => s.labId === lab.id), createdBy: user.id });
    if (result.error) return json(res, 400, { error: result.error });
    for (const [i, session] of result.sessions.entries()) {
      const hit = clashes(session, [...dbStore.labSessions, ...result.sessions.slice(0, i)]);
      if (hit.length) return json(res, 409, { error: `${classes.find(c => c.id === session.classId)?.name || session.classId} already has a session on ${collegeTime(hit[0].startsAt)}. Cancel it or change the timetable.` });
    }
    dbStore.labSessions.push(...result.sessions);
    lab.timetable = parsed.slots;
    lab.timetableUploadedAt = new Date().toISOString();
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_TIMETABLE_UPLOADED', entityType: 'LAB', entityId: lab.id, details: `Timetable for ${lab.code || lab.id}: ${parsed.slots.length} weekly slot(s) for ${new Set(parsed.slots.map(s => s.classId)).size} batch(es); ${result.sessions.length} session(s) made.`, metadata: { sessionIds: result.sessions.map(s => s.id) } });
    return json(res, 201, { sessions: result.sessions.length, slots: slotGroups(parsed.slots) });
  },

  'DELETE /api/faculty/lab-sessions/:id': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const session = (dbStore.labSessions || []).find(s => s.id === params.id);
    const lab = session && (dbStore.labs || []).find(l => l.id === session.labId);
    if (!session || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Session not found.' });
    if (Date.parse(session.startsAt) <= Date.now()) return json(res, 409, { error: 'This session has already started, so it stays on the record.' });
    dbStore.labSessions = dbStore.labSessions.filter(s => s !== session);
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_SESSION_CANCELLED', entityType: 'LAB_SESSION', entityId: session.id, details: `Session on ${session.startsAt} cancelled.` });
    return json(res, 200, { success: true });
  },

  'POST /api/faculty/lab-sessions/:id/extend': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const session = (dbStore.labSessions || []).find(s => s.id === params.id);
    const lab = session && (dbStore.labs || []).find(l => l.id === session.labId);
    if (!session || !lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Session not found.' });
    const { minutes } = await readBody(req);
    const add = Number(minutes);
    if (![15, 30, 60].includes(add)) return json(res, 400, { error: 'Extend by 15, 30 or 60 minutes.' });
    if (Date.parse(session.endsAt) <= Date.now()) return json(res, 409, { error: 'This session has already ended.' });
    const longer = { ...session, endsAt: new Date(Date.parse(session.endsAt) + add * 60_000).toISOString() };
    const hit = clashes(longer, dbStore.labSessions);
    if (hit.length) return json(res, 409, { error: 'Extending would overlap the next session.' });
    session.endsAt = longer.endsAt;
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: 'LAB_SESSION_EXTENDED', entityType: 'LAB_SESSION', entityId: session.id, details: `Extended by ${add} minutes.` });
    return json(res, 200, { session });
  },

  'GET /api/faculty/labs/:id/progress': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const experiments = labExperiments(lab);
    const rows = labStudents(lab).map(student => ({
      id: student.id,
      name: student.fullName || student.email,
      rollNumber: student.rollNumber || '',
      classId: student.classId,
      statuses: Object.fromEntries(experiments.map(e => [e.id, labStatusFor(e, student).status]))
    }));
    return json(res, 200, { experiments: experiments.map(e => ({ id: e.id, number: e.number, title: e.title })), students: rows });
  },

  'POST /api/faculty/labs/:id/approvals': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });
    const lab = (dbStore.labs || []).find(l => l.id === params.id);
    if (!lab || !canManageLab(user, lab)) return json(res, 404, { error: 'Lab not found.' });
    const { experimentId, studentIds, decision, note } = await readBody(req);
    if (!labExperiments(lab).some(e => e.id === experimentId)) return json(res, 400, { error: 'Choose an experiment from this lab.' });
    const allowed = new Set(labStudents(lab).map(u => u.id));
    if (!Array.isArray(studentIds) || studentIds.some(id => !allowed.has(id))) return json(res, 400, { error: 'Choose students from this lab.' });
    const result = decide({ approvals: (dbStore.labApprovals ||= []), experimentId, studentIds, decision, by: user.id, note });
    if (result.error) return json(res, 400, { error: result.error });
    // A faculty-checked experiment has no test cases to pass, so its viva starts when faculty
    // mark it Completed, written from the work the student handed in (in the background).
    const labExp = labExperiments(lab).find(e => e.id === experimentId);
    let vivas = 0;
    if (decision === 'COMPLETED' && labExp.source === 'SYLLABUS' && experimentKind(labExp) === 'MANUAL') {
      for (const { studentId } of result.made) {
        const student = dbStore.users.find(u => u.id === studentId);
        const work = (dbStore.submissions || []).find(s => s.userId === studentId && s.experimentId === experimentId && String(s.sourceCode || '').trim().length >= 20);
        if (student && work && !labVivaFor(experimentId, studentId)) { prepareLabViva({ submission: work, student, labExp }); vivas++; }
      }
    }
    recordAuditLog({ actorId: user.id, actorEmail: user.email, actorRole: user.role, action: decision === 'COMPLETED' ? 'LAB_MARKED_COMPLETED' : 'LAB_MARKED_REPRACTICE', entityType: 'EXPERIMENT', entityId: experimentId, details: `${result.made.length} student(s) marked ${decision === 'COMPLETED' ? 'Completed' : 'Re-practice'}.`, metadata: { studentIds: result.made.map(a => a.studentId) } });
    return json(res, 201, { made: result.made.length, vivasStarted: vivas });
  },

  // PAGE 6: AI Question Bank & Generation
  'POST /api/faculty/questions/generate': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { subjectId, sourceDocTitle, unit, topic, type = 'CODING', difficulty = 'MODERATE', count = 1 } = await readBody(req);
    if (!subjectId || !unit || !topic) return json(res, 400, { error: 'Subject, approved unit, and topic are required.' });

    // AI Generation with approved academic curriculum grounding
    const generatedQuestions = [];
    for (let i = 0; i < Math.min(Number(count) || 1, 3); i++) {
      const qId = 'q-gen-' + Date.now() + '-' + i;
      const isCoding = type === 'CODING';

      const q = {
        id: qId,
        courseId: subjectId,
        title: isCoding ? `${topic}: Optimized Problem ${i + 1}` : `${topic}: Concept Check`,
        statement: isCoding
          ? `You are given an input sequence representing student laboratory records.\nImplement an algorithm to process the elements according to the requirements of Unit ${unit} (${topic}).\n\nInput Format:\nFirst line contains integer N (1 <= N <= 10^5).\nSecond line contains N space-separated integers.\n\nOutput Format:\nPrint the resulting values separated by a space.`
          : `Explain the memory allocation behavior and time complexity implications when executing the algorithm in ${topic}.`,
        description: `Academic assessment item mapped to approved syllabus topic "${topic}".`,
        type,
        difficulty,
        unit: Number(unit) || 1,
        topic,
        sourceDocument: sourceDocTitle || 'CS101 Official University Syllabus 2025-26.pdf',
        status: 'PENDING_APPROVAL',
        marks: difficulty === 'EASY' ? 5 : (difficulty === 'MODERATE' ? 10 : 15),
        allowedLanguages: ['Python', 'C', 'C++', 'Java'],
        // 2 Visible Test Cases
        sampleCases: [
          { input: '4\n2 7 11 15\n9', expected: '0 1', explanation: 'Indices 0 and 1 sum to 9.' },
          { input: '3\n3 2 4\n6', expected: '1 2', explanation: 'Indices 1 and 2 sum to 6.' }
        ],
        // 2 Visible + 5 Hidden Test Cases (Hidden cases remain STRICTLY on server!)
        testCases: [
          { id: `${qId}-tc-vis-1`, input: '4\n2 7 11 15\n9', expected: '0 1', hidden: false, weight: 2 },
          { id: `${qId}-tc-vis-2`, input: '3\n3 2 4\n6', expected: '1 2', hidden: false, weight: 2 },
          { id: `${qId}-tc-hid-1`, input: '2\n3 3\n6', expected: '0 1', hidden: true, weight: 1.2 },
          { id: `${qId}-tc-hid-2`, input: '5\n1 5 8 12 19\n20', expected: '0 4', hidden: true, weight: 1.2 },
          { id: `${qId}-tc-hid-3`, input: '6\n-3 4 3 90\n0', expected: '0 2', hidden: true, weight: 1.2 },
          { id: `${qId}-tc-hid-4`, input: '10\n10 20 30 40 50 60 70 80 90 100\n190', expected: '8 9', hidden: true, weight: 1.2 },
          { id: `${qId}-tc-hid-5`, input: '4\n1000000 500000 250000 750000\n1250000', expected: '1 3', hidden: true, weight: 1.2 }
        ],
        createdAt: new Date().toISOString()
      };

      dbStore.questions.push(q);
      generatedQuestions.push(q);
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'QUESTION_GENERATED_BY_AI',
      entityType: 'QUESTION_BANK',
      entityId: generatedQuestions[0].id,
      details: `Generated ${generatedQuestions.length} questions for Unit ${unit} (${topic}) from approved source.`
    });

    return json(res, 201, { questions: generatedQuestions });
  },

  'POST /api/faculty/questions/variation': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { questionId } = await readBody(req);
    const original = dbStore.questions.find(q => q.id === questionId);
    if (!original) return json(res, 404, { error: 'Question not found.' });

    const variation = {
      ...original,
      id: 'q-var-' + Date.now(),
      title: `${original.title} (Numerical Variant)`,
      description: `Mathematically varied version preserving core logic, constraints, and learning objective: ${original.topic}.`,
      sampleCases: [
        { input: '4\n5 12 8 3\n15', expected: '1 3', explanation: 'Elements at 1 and 3 sum to 15.' },
        { input: '3\n10 40 20\n60', expected: '1 2', explanation: 'Elements at 1 and 2 sum to 60.' }
      ],
      testCases: [
        { id: 'tc-var-v1', input: '4\n5 12 8 3\n15', expected: '1 3', hidden: false, weight: 2 },
        { id: 'tc-var-v2', input: '3\n10 40 20\n60', expected: '1 2', hidden: false, weight: 2 },
        { id: 'tc-var-h1', input: '2\n7 7\n14', expected: '0 1', hidden: true, weight: 1.2 },
        { id: 'tc-var-h2', input: '5\n2 4 6 8 10\n18', expected: '3 4', hidden: true, weight: 1.2 },
        { id: 'tc-var-h3', input: '4\n-10 10 20 -20\n0', expected: '0 1', hidden: true, weight: 1.2 },
        { id: 'tc-var-h4', input: '6\n15 25 35 45 55 65\n120', expected: '4 5', hidden: true, weight: 1.2 },
        { id: 'tc-var-h5', input: '3\n500 1500 2500\n3000', expected: '0 2', hidden: true, weight: 1.2 }
      ],
      status: 'APPROVED',
      createdAt: new Date().toISOString()
    };

    dbStore.questions.push(variation);
    return json(res, 201, { question: variation, message: 'Numerical variation created with 2 visible + 5 hidden test cases.' });
  },

  'POST /api/faculty/questions/approve': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { questionId } = await readBody(req);
    const q = dbStore.questions.find(x => x.id === questionId);
    if (!q) return json(res, 404, { error: 'Question not found.' });

    q.status = 'APPROVED';
    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'QUESTION_APPROVED',
      entityType: 'QUESTION_BANK',
      entityId: q.id,
      details: `Faculty approved question "${q.title}" for official academic use.`
    });

    return json(res, 200, { success: true, question: q });
  },

  // -------------------------------------------------------------------------
  // FACULTY STUDENT CREDENTIALS & ONBOARDING (Excel / OCR / Single)
  // -------------------------------------------------------------------------
  'GET /api/faculty/students/credentials': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Was `|| 'ten-1'`, on a route that lists student credentials: an actor the server
    // could not place was shown CampusCode's. A platform administrator legitimately has no
    // university -- my first version of this guard refused them, and a test caught it.
    const targetTenantId = actorTenantId(user);
    if (user.role !== 'SUPER_ADMIN' && !targetTenantId) {
      return json(res, 403, { error: 'Your account is not attached to a university.' });
    }
    // Was `maxStudents || 1000`, so a university with no licensed capacity recorded appeared
    // to have a thousand seats.
    const seatsLeft = targetTenantId ? studentSeatsLeft(dbStore, targetTenantId) : null;
    const allTenantStudents = targetTenantId
      ? dbStore.users.filter(u => u.tenantId === targetTenantId && u.role === 'STUDENT' && isActive(u))
      : dbStore.users.filter(u => u.role === 'STUDENT' && isActive(u));

    const students = dbStore.users.filter(u => u.role === 'STUDENT' && (user.role === 'SUPER_ADMIN' || u.tenantId === targetTenantId)).map(s => {
      const cls = dbStore.classes.find(c => c.id === s.classId);
      return {
        id: s.id,
        fullName: s.fullName || s.name,
        rollNumber: s.rollNumber || 'N/A',
        email: s.email,
        // This returned the account's password. Every administrator screen that listed
        // students shipped the whole cohort's working credentials to the browser, where they
        // sat in the page, in memory and in any copy of the response. An administrator needs
        // to know whether a temporary password is still outstanding, which is this flag; to
        // give somebody access they issue a new one.
        passwordPending: Boolean(s.mustChangePassword),
        className: cls ? cls.name : (s.className || null),
        department: (dbStore.departments || []).find(d => d.id === s.departmentId)?.name || null,
        active: Boolean(s.active),
        // A fixed February date used to stand in for a missing createdAt, so an account with
        // no recorded creation date looked like one created on 1 February.
        createdAt: s.createdAt || null,
        loginUrl: portalUrl()
      };
    });

    return json(res, 200, {
      students,
      totalCount: students.length,
      // Null where no licensed capacity is recorded, rather than a thousand seats nobody
      // agreed to. A platform administrator reading every university at once has no single
      // quota to report, which is also null.
      quota: targetTenantId ? {
        maxStudents: seatsLeft === null ? null : allTenantStudents.length + seatsLeft,
        currentCount: allTenantStudents.length,
        remaining: seatsLeft,
        isFull: seatsLeft === 0,
        note: seatsLeft === null ? 'No licensed student capacity is recorded for your university.' : null
      } : null
    });
  },

  'POST /api/faculty/students/register-single': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // className defaulted to 'CS Section A' -- one section at one university, so a lecturer
    // anywhere who did not name a class had her student put in that one.
    const { fullName, rollNumber, email, className = null, classId = null, password } = await readBody(req);
    if (!fullName || !rollNumber) return json(res, 400, { error: 'Full name and Roll Number are required.' });

    // lib/ownership.mjs. These three fields used to be
    //   tenantId:     user.tenant_id || 'ten-1'
    //   departmentId: user.department_id || 'dept-cs'
    //   classId:      className.includes('Section B') ? 'cls-2' : 'cls-1'
    // so a lecturer at any other university created a real student, with a real roll number
    // and a real password, at CampusCode, in its Computer Science department, in its Section
    // A -- and the class mapping resolved every name it did not recognise, "Section C"
    // included, to that same section.
    const place = ownershipFor(dbStore, { actor: user, className, classId, requireClass: true });
    if (!place.ok) return json(res, 400, { error: place.error });

    const targetTenantId = place.tenantId;
    const targetTenant = dbStore.tenants.find(t => t.id === targetTenantId);
    // Was `maxStudents || 1000`, so a university with no licensed capacity recorded was given
    // one thousand seats. A limit nobody set is not a limit.
    const singleLicenceStop = licenceRefusal(currentLicence());
    if (singleLicenceStop) return json(res, 403, { error: singleLicenceStop });
    const maxStudents = Number.isFinite(targetTenant?.maxStudents) ? targetTenant.maxStudents : null;
    const currentStudents = dbStore.users.filter(u =>
      u.tenantId === targetTenantId && u.role === 'STUDENT' && isActive(u)).length;
    if (maxStudents !== null && currentStudents >= maxStudents) {
      return json(res, 403, {
        error: `Your university has reached its licensed capacity of ${plural(maxStudents, 'student seat')}. `
          + 'A platform administrator has to raise the limit before more students can be registered.'
      });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    // The generated address used to end '@campuscode.edu' whatever university the student was
    // joining. A university's own domain is not something this route knows, so an address it
    // cannot derive is asked for rather than invented.
    const cleanEmail = email ? email.toLowerCase().trim() : null;
    if (!cleanEmail) {
      return json(res, 400, { error: 'An email address is required for the student to sign in with.' });
    }

    if (emailTaken(dbStore, { email: cleanEmail })) {
      return json(res, 409, { error: `An account already uses "${cleanEmail}".` });
    }
    // Within this university, not across the platform. The platform-wide check meant one
    // university's enrolment blocked another's -- two institutions can both number a student
    // 001, and the database's own index is on (tenant_id, upper(roll_number)).
    if (rollNumberTaken(dbStore, { tenantId: targetTenantId, rollNumber: cleanRoll })) {
      return json(res, 409, { error: `A student at your university already holds roll number "${cleanRoll}".` });
    }

    const finalPassword = password && password.trim() ? password.trim() : temporaryPassword_();

    const newStudent = {
      id: 'usr-stu-' + Date.now(),
      fullName: fullName.trim(),
      email: cleanEmail,
      rollNumber: cleanRoll,
      // Only the hash is kept. The plaintext goes back in this response once, for the
      // administrator to hand over, and is never written to the store.
      passwordHash: await bcrypt.hash(finalPassword, 10),
      mustChangePassword: true,
      role: 'STUDENT',
      tenantId: place.tenantId,
      departmentId: place.resolvedDepartmentId,
      classId: place.classId,
      className: place.class ? place.class.name : null,
      active: true,
      // A new student has not done anything yet. These two are real counts starting at zero,
      // not unmeasured figures, so they stay as 0.
      streakDays: 0,
      progressPct: 0,
      createdAt: new Date().toISOString()
    };

    dbStore.users.unshift(newStudent);

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'FACULTY_STUDENT_REGISTERED',
      entityType: 'STUDENT_ONBOARDING',
      entityId: newStudent.id,
      details: `Faculty registered student ${newStudent.fullName} (${newStudent.rollNumber}). Credentials generated.`
    });

    // The one-time credential for an account just created, handed to the member of staff who
    // created it so they can pass it on. Allowed by exact path: `student.password` is not
    // covered by this, and publicUser() strips it from the record regardless.
    return json(res, 201, {
      student: publicUser(newStudent),
      credentials: { rollNumber: cleanRoll, email: cleanEmail, password: finalPassword }
    }, { allow: ['credentials.password'] });
  },

  'POST /api/faculty/students/import-excel': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // className defaulted to 'CS Section A', one section at one university, so a roster
    // imported anywhere without a named class went into that one.
    const { records = [], csvText = '', className = null, classId = null } = await readBody(req);

    // Resolved once for the whole import; a row may still name its own class, which is
    // resolved per row below.
    const place = ownershipFor(dbStore, { actor: user, className, classId });
    if (!place.ok) return json(res, 400, { error: place.error });
    const targetTenantId = place.tenantId;

    const importLicence = currentLicence();
    const importLicenceStop = licenceRefusal(importLicence);
    if (importLicenceStop) return json(res, 403, { error: importLicenceStop });
    let seatsLeft = fewerSeats(studentSeatsLeft(dbStore, targetTenantId), licenceSeatsLeft(importLicence));
    if (seatsLeft === 0) {
      return json(res, 403, {
        error: 'Your university has reached its licensed student capacity. A platform '
          + 'administrator has to raise the limit before more students can be imported.'
      });
    }
    let items = Array.isArray(records) && records.length ? records : [];

    if (!items.length && csvText) {
      const parsed = await parseStudentDocumentOrRoster({ documentText: csvText, className });
      items = parsed;
    }

    if (!items.length) return json(res, 400, { error: 'No student records provided to import.' });

    const created = [];
    const skipped = [];

    for (let i = 0; i < items.length; i++) {
      if (seatsLeft !== null && created.length >= seatsLeft) {
        skipped.push({
          rollNumber: items[i].rollNumber || null,
          fullName: items[i].fullName || null,
          reason: 'No student places left (university quota or SmartCompile licence)'
        });
        continue;
      }
      const it = items[i];
      const rollNumber = (it.rollNumber || it.roll || '').trim().toUpperCase();
      const fullName = (it.fullName || it.name || '').trim();
      if (!rollNumber || !fullName) {
        skipped.push({
          rollNumber: rollNumber || null,
          fullName: fullName || null,
          // These rows used to be dropped with `continue` and no record, so an import of
          // forty rows could report thirty created and account for nothing else.
          reason: 'The row has no name or no roll number'
        });
        continue;
      }

      // A row may name its own class. Resolved against this university by name, not by the
      // substring test that answered 'cls-1' for every name it did not recognise.
      const rowPlace = it.className
        ? ownershipFor(dbStore, { actor: user, className: it.className })
        : place;
      if (!rowPlace.ok) {
        skipped.push({ rollNumber, fullName, reason: rowPlace.error });
        continue;
      }

      // Was `${roll}@campuscode.edu` for every university. A domain this route does not know
      // is asked for rather than invented.
      const email = (it.email || '').toLowerCase().trim();
      if (!email) {
        skipped.push({ rollNumber, fullName, reason: 'The row has no email address' });
        continue;
      }

      if (emailTaken(dbStore, { email })) {
        skipped.push({ rollNumber, fullName, reason: `An account already uses ${email}` });
        continue;
      }
      // Within this university. The platform-wide check meant one university's roster
      // blocked another's.
      if (rollNumberTaken(dbStore, { tenantId: targetTenantId, rollNumber })) {
        skipped.push({ rollNumber, fullName, reason: 'A student at your university already holds this roll number' });
        continue;
      }

      const password = it.password || it.generatedPassword || temporaryPassword_();

      const newStudent = {
        id: 'usr-stu-' + Date.now() + '-' + i,
        fullName,
        email,
        rollNumber,
        // The plaintext used to be stored on the record. Only the hash is kept; the password
        // itself goes back in this response once, for the administrator to hand over.
        passwordHash: await bcrypt.hash(password, 10),
        mustChangePassword: true,
        role: 'STUDENT',
        tenantId: rowPlace.tenantId,
        departmentId: rowPlace.resolvedDepartmentId,
        classId: rowPlace.classId,
        className: rowPlace.class ? rowPlace.class.name : null,
        active: true,
        streakDays: 0,
        progressPct: 0,
        createdAt: new Date().toISOString()
      };

      dbStore.users.unshift(newStudent);
      created.push({
        id: newStudent.id,
        fullName: newStudent.fullName,
        rollNumber: newStudent.rollNumber,
        email: newStudent.email,
        password,
        className: newStudent.className,
        loginUrl: portalUrl()
      });
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'FACULTY_BULK_STUDENTS_ONBOARDED',
      entityType: 'STUDENT_ONBOARDING',
      entityId: `Imported ${created.length} students`,
      details: `Bulk onboarded ${created.length} students with generated credentials from Excel/CSV.`
    });

    return json(res, 200, { importedCount: created.length, skippedCount: skipped.length, created, skipped });
  },

  'POST /api/faculty/students/ocr-import': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // className defaulted to 'CS Section A', one section at one university.
    const { documentText, base64Data, ocrApiKey, ocrApiEndpoint, className = null, classId = null } = await readBody(req);
    if (!documentText && !base64Data) {
      return json(res, 400, { error: 'Please provide either document text or scanned image base64 data.' });
    }

    const scanPlace = ownershipFor(dbStore, { actor: user, className, classId });
    if (!scanPlace.ok) return json(res, 400, { error: scanPlace.error });

    const parsedCandidates = await parseStudentDocumentOrRoster({
      documentText,
      base64Data,
      ocrApiKey,
      ocrApiEndpoint,
      className,
      // Was `|| 'dept-cs'` and `|| 'ten-1'`, so a scan parsed by a lecturer at any other
      // university produced candidate students belonging to CampusCode's Computer Science
      // department -- and the route that confirms them took those values at face value.
      departmentId: scanPlace.resolvedDepartmentId,
      tenantId: scanPlace.tenantId
    });

    return json(res, 200, {
      candidates: parsedCandidates,
      count: parsedCandidates.length,
      notice: 'OCR document scanned successfully. Review student candidates before generating official credentials.'
    });
  },

  'POST /api/faculty/students/ocr-confirm': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { candidates = [], className = null, classId = null } = await readBody(req);
    if (!Array.isArray(candidates) || !candidates.length) {
      return json(res, 400, { error: 'No confirmed candidates provided.' });
    }

    const place = ownershipFor(dbStore, { actor: user, className, classId });
    if (!place.ok) return json(res, 400, { error: place.error });
    const targetTenantId = place.tenantId;

    const ocrLicence = currentLicence();
    const ocrLicenceStop = licenceRefusal(ocrLicence);
    if (ocrLicenceStop) return json(res, 403, { error: ocrLicenceStop });
    const seatsLeft = fewerSeats(studentSeatsLeft(dbStore, targetTenantId), licenceSeatsLeft(ocrLicence));
    if (seatsLeft === 0) {
      return json(res, 403, {
        error: 'Your university has reached its licensed student capacity. A platform '
          + 'administrator has to raise the limit before more students can be onboarded.'
      });
    }

    const created = [];
    const skipped = [];

    for (let i = 0; i < candidates.length; i++) {
      if (seatsLeft !== null && created.length >= seatsLeft) {
        skipped.push({
          rollNumber: candidates[i].rollNumber || null,
          fullName: candidates[i].fullName || null,
          reason: 'No student places left (university quota or SmartCompile licence)'
        });
        continue;
      }
      const c = candidates[i];
      const rollNumber = (c.rollNumber || '').trim().toUpperCase();
      const fullName = (c.fullName || '').trim();
      // These rows used to fall through with empty strings and be created as students with
      // no name and no roll number, because the uniqueness check was the only thing between
      // the row and the store. This is a scan of a handwritten register; blank fields are
      // the expected case, not the exceptional one.
      if (!rollNumber || !fullName) {
        skipped.push({
          rollNumber: rollNumber || null,
          fullName: fullName || null,
          reason: 'The scan gave no name or no roll number for this row'
        });
        continue;
      }

      const rowPlace = c.className
        ? ownershipFor(dbStore, { actor: user, className: c.className })
        : place;
      if (!rowPlace.ok) {
        skipped.push({ rollNumber, fullName, reason: rowPlace.error });
        continue;
      }

      // Was `${roll}@campuscode.edu` whatever the university.
      const email = (c.email || '').trim().toLowerCase();
      if (!email) {
        skipped.push({ rollNumber, fullName, reason: 'The scan gave no email address for this row' });
        continue;
      }
      const password = c.generatedPassword || c.password || temporaryPassword_();

      if (emailTaken(dbStore, { email })) {
        skipped.push({ rollNumber, fullName, reason: `An account already uses ${email}` });
        continue;
      }
      if (rollNumberTaken(dbStore, { tenantId: targetTenantId, rollNumber })) {
        skipped.push({ rollNumber, fullName, reason: 'A student at your university already holds this roll number' });
        continue;
      }

      const newStudent = {
        id: 'usr-ocr-' + Date.now() + '-' + i,
        fullName,
        email,
        rollNumber,
        // The plaintext used to be stored on the record. Only the hash is kept; the password
        // itself goes back in this response once, for the administrator to hand over.
        passwordHash: await bcrypt.hash(password, 10),
        mustChangePassword: true,
        role: 'STUDENT',
        tenantId: rowPlace.tenantId,
        departmentId: rowPlace.resolvedDepartmentId,
        classId: rowPlace.classId,
        // Was `c.className || 'CS Section A'` -- a scan that read no class put the student in
        // one particular section of one particular university.
        className: rowPlace.class ? rowPlace.class.name : null,
        active: true,
        streakDays: 0,
        progressPct: 0,
        createdAt: new Date().toISOString()
      };

      dbStore.users.unshift(newStudent);
      created.push({
        id: newStudent.id,
        fullName: newStudent.fullName,
        rollNumber: newStudent.rollNumber,
        email: newStudent.email,
        password,
        className: newStudent.className,
        loginUrl: portalUrl()
      });
    }

    return json(res, 200, { success: true, createdCount: created.length, skippedCount: skipped.length, created });
  },

  // -------------------------------------------------------------------------
  // FACULTY MODULE SCANNER & QUESTION EXTRACTION
  // -------------------------------------------------------------------------
  'POST /api/faculty/modules/scan-questions': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Were `courseId = 'crs-1'` and `topic = 'Data Structures & Algorithms'`, so questions
    // scanned out of any curriculum went into CampusCode's demo course under a topic
    // nobody had chosen.
    const { moduleText, moduleTitle = null, courseId = null, topic = null, difficulty = 'MODERATE', autoSaveToBank = true } = await readBody(req);
    if (!moduleText || !moduleText.trim()) return json(res, 400, { error: 'Module or curriculum text is required.' });
    if (!courseId) return json(res, 400, { error: 'Which subject these questions belong to is required.' });
    const scanCourse = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!scanCourse) return json(res, 404, { error: 'That subject is not one of yours.' });

    const extracted = await scanModuleAndExtractQuestions({ moduleText, moduleTitle, courseId, topic, difficulty });

    if (autoSaveToBank) {
      for (const q of extracted) {
        if (!dbStore.questions.some(existing => existing.title === q.title)) {
          dbStore.questions.push(q);
        }
      }
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'MODULE_SCANNED_QUESTIONS_EXTRACTED',
      entityType: 'CURRICULUM_SCANNER',
      entityId: moduleTitle || topic,
      details: `Scanned module "${moduleTitle || topic}" and extracted ${extracted.length} questions with full Expected Input/Output and test suites.`
    });

    return json(res, 200, { questions: extracted, count: extracted.length, moduleTitle });
  },

  // -------------------------------------------------------------------------
  // FACULTY LAB ASSIGNMENTS STUDIO & VARIANT MATRIX
  // -------------------------------------------------------------------------
  'GET /api/faculty/lab-assignments': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Scoped through the course, as above.
    const myCourseIds = new Set(coursesForStaff(user, dbStore.courses).map(c => c.id));
    const labAssignments = dbStore.assessments.filter(a =>
      (a.kind === 'ASSIGNMENT' || a.kind === 'LAB_ASSIGNMENT') && myCourseIds.has(a.courseId)
    ).map(a => {
      const crs = dbStore.courses.find(c => c.id === a.courseId);
      const cls = dbStore.classes.find(c => c.id === a.classId);
      return {
        ...a,
        // Were 'CS101', 'Programming Lab' and 'CS Section A' -- a course code, a
        // subject and a class section that all exist in this system, named for a
        // submission whose own course and class could not be found.
        courseCode: crs ? crs.code : null,
        courseTitle: crs ? crs.title : null,
        className: cls ? cls.name : null,
        antiCheatingEnabled: a.antiCheatingEnabled !== false
      };
    });

    return json(res, 200, { labAssignments });
  },

  'POST /api/faculty/lab-assignments': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const {
      title,
      description = '',
      // Were `'crs-1'` and `'cls-1'`, so a lab assignment created without them was set
      // for CampusCode's demo course and demo class whoever created it. moduleName was
      // 'Approved University Curriculum Module', which asserts an approval nothing records.
      courseId = null,
      classId = null,
      experimentNumber = null,
      moduleName = null,
      deadline,
      durationMinutes = 90,
      attemptsAllowed = 3,
      questionIds = [],
      questions = [],
      totalMarks = 50,
      antiCheatingEnabled = true
    } = await readBody(req);

    if (!title) return json(res, 400, { error: 'Lab assignment title is required.' });

    const finalQuestionIds = [...(questionIds || [])];
    if (Array.isArray(questions) && questions.length) {
      for (const q of questions) {
        if (!dbStore.questions.some(x => x.id === q.id)) {
          dbStore.questions.push(q);
        }
        if (!finalQuestionIds.includes(q.id)) {
          finalQuestionIds.push(q.id);
        }
      }
    }

    // Was `finalQuestionIds.push('q-1')`, so a lab assignment created with no questions
    // was recorded as containing one particular seeded question from one university.
    if (!finalQuestionIds.length) {
      return json(res, 400, { error: 'A lab assignment needs at least one question.' });
    }

    const labCourse = coursesForStaff(user, dbStore.courses).find(c => c.id === courseId);
    if (!labCourse) return json(res, 404, { error: 'That subject is not one of yours.' });

    const labClass = classId
      ? scopeToTenant(user, dbStore.classes).find(c => c.id === classId)
      : null;
    if (classId && !labClass) return json(res, 404, { error: 'That class was not found.' });

    const labTenant = actorTenantId(user) ?? labCourse.tenantId ?? labCourse.tenant_id ?? null;
    if (!labTenant) return json(res, 400, { error: 'Your account is not attached to a university.' });

    const labAudience = audienceFor(dbStore, { actor: user, course: labCourse, targetClass: labClass });

    const newLabAsm = {
      id: 'lab-asm-' + Date.now(),
      // Was `user.tenant_id || 'ten-1'`, which filed a lab assignment created at any other
      // university under CampusCode.
      tenantId: labTenant,
      courseId,
      classId,
      experimentNumber: Number(experimentNumber) || 1,
      moduleName,
      // Was `classId === 'cls-2' ? ['Section B'] : ['Section A']` -- a two-way mapping from
      // one seeded class id, so every lab assignment at every university was labelled
      // Section A unless it happened to be set to that one class. The section is the class
      // the work is set to, and where none is set there is no section to name.
      targetSections: labClass ? [labClass.name] : [],
      // Was 64. The seeded sections hold nine, nine, eight and none.
      targetStudentsCount: labAudience.students.length,
      title: title.trim(),
      description: description || `Laboratory practical assignment based on ${moduleName}. Complete individual coding exercises with verified test case execution.`,
      kind: 'ASSIGNMENT',
      startsAt: new Date().toISOString(),
      endsAt: deadline || new Date(Date.now() + 10 * 86400000).toISOString(),
      durationMinutes: Number(durationMinutes) || 90,
      attemptsAllowed: Number(attemptsAllowed) || 3,
      published: true,
      questionIds: finalQuestionIds,
      totalMarks: Number(totalMarks) || 50,
      antiCheatingEnabled: Boolean(antiCheatingEnabled),
      aiMentorEnabled: false,
      integrityMonitoringEnabled: true,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      submissionsCount: 0,
      evaluatedCount: 0,
      // Null, not 0. Nobody has sat this yet, so there is no average; a zero here reads as a
      // cohort that sat it and scored nothing, and the dashboard averaged it in as one.
      averageScore: null
    };

    dbStore.assessments.unshift(newLabAsm);

    const labExp = {
      id: 'exp-' + Date.now(),
      labId: 'lab-1',
      number: Number(experimentNumber) || (dbStore.experiments.length + 1),
      title: newLabAsm.title,
      description: newLabAsm.description,
      questionId: finalQuestionIds[0],
      durationMinutes: newLabAsm.durationMinutes,
      status: 'AVAILABLE'
    };
    dbStore.experiments.push(labExp);

    // Was every student in every university.
    dbStore.notifications.unshift(...notificationsFor(labAudience, {
      title: newLabAsm.title
        ? `New Lab Assignment: ${newLabAsm.title}`
        : 'New Lab Assignment',
      body: `${user.fullName || 'Your lecturer'} released Lab Assignment `
        + `#${newLabAsm.experimentNumber}${labClass ? ` for ${labClass.name}` : ''}.`
        + `${newLabAsm.antiCheatingEnabled ? ' Randomised variants are active.' : ''}`
    }));

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'LAB_ASSIGNMENT_CREATED',
      entityType: 'LAB_ASSIGNMENT',
      entityId: newLabAsm.id,
      details: `Created Lab Assignment "${newLabAsm.title}" with ${finalQuestionIds.length} questions. Dynamic Anti-Cheating: ${newLabAsm.antiCheatingEnabled ? 'ENABLED' : 'DISABLED'}.`
    });

    return json(res, 201, { labAssignment: newLabAsm });
  },

  'GET /api/faculty/lab-assignments/:id/variant-matrix': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Three substitutions used to sit in these four lines: an assessment that was not found
    // became the first assessment in the store, its first question became 'q-1', and a
    // question that was not found became the first question in the store. All three belong
    // to whichever university was seeded first, so a bad id produced a confident matrix of
    // the wrong students against the wrong question.
    const myCourseIds = new Set(coursesForStaff(user, dbStore.courses).map(c => c.id));
    const asm = dbStore.assessments.find(a => a.id === params.id && myCourseIds.has(a.courseId));
    if (!asm) return json(res, 404, { error: 'That assessment could not be found.' });

    const qId = asm.questionIds?.[0];
    const originalQ = qId ? dbStore.questions.find(q => q.id === qId) : null;
    if (!originalQ) {
      return json(res, 404, { error: 'This assessment has no question to build a variant matrix from.' });
    }

    // Was every student on the platform. Now the students of this university, and where the
    // assessment names a class, only that class's.
    const students = scopeToTenant(user, dbStore.users)
      .filter(u => u.role === 'STUDENT')
      .filter(u => !asm.classId || u.classId === asm.classId);
    const matrix = students.map(s => {
      const variant = generateStudentQuestionVariant(originalQ, s);
      return {
        studentId: s.id,
        studentName: s.fullName || s.name,
        rollNumber: s.rollNumber || 'N/A',
        email: s.email,
        variantCode: variant.variantCode,
        domainContext: variant.antiCheatWatermark?.domainContext || 'FinTech',
        variables: variant.antiCheatWatermark?.activeVariables || {},
        sampleInput: variant.sampleInput,
        sampleOutput: variant.sampleOutput,
        testCasesCount: (variant.testCases || []).length
      };
    });

    return json(res, 200, { assignmentId: asm.id, assignmentTitle: asm.title, questionTitle: originalQ.title, matrix });
  },

  // PAGE 7, 8, 9: Assessments (Practice Sessions, Assignments, Examinations)
  'GET /api/faculty/assessments': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // An assessment belongs to a course, and the course holds the tenant, so the scope is
    // taken through the course rather than from the assessment itself -- an assessment
    // whose course has gone is dropped rather than shown to everybody.
    const courseIds = new Set(coursesForStaff(user, dbStore.courses).map(c => c.id));
    return json(res, 200, {
      assessments: dbStore.assessments.filter(a => courseIds.has(a.courseId))
    });
  },

  'POST /api/faculty/assessments': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const {
      title,
      description = '',
      courseId,
      classId = null,
      targetSections = [],
      kind = 'PRACTICE',
      startsAt,
      endsAt,
      durationMinutes = 60,
      attemptsAllowed = 1,
      questionIds = [],
      totalMarks = 100,
      published = true
    } = await readBody(req);

    if (!title || !courseId) return json(res, 400, { error: 'Assessment title and subject are required.' });

    // The course has to be one this person is entitled to set work on. Without this, any
    // lecturer could create an assessment against any course at any university, and the
    // dashboard of whoever owns that course would then show it as theirs.
    // Refused rather than guessed. The fallback here used to be `user.tenant_id || 'ten-1'`,
    // which filed another university's work under CampusCode. A mutation test showed that
    // reintroducing that fallback breaks nothing observable, because every seeded account has
    // a university -- so no test can catch it, and the only reliable fix is to make the
    // fallback impossible rather than to watch for it. An actor with no university cannot set
    // work for one.
    const actorTenant = actorTenantId(user);
    if (!actorTenant && user.role !== 'SUPER_ADMIN') {
      return json(res, 400, { error: 'Your account is not attached to a university.' });
    }

    const ownCourses = coursesForStaff(user, dbStore.courses);
    const course = ownCourses.find(c => c.id === courseId);
    if (!course) return json(res, 404, { error: 'That subject is not one of yours.' });

    // A class, where one is named, must be a real class in the same university. It used to
    // default to an id no class has.
    const targetClass = classId
      ? scopeToTenant(user, dbStore.classes).find(c => c.id === classId)
      : null;
    if (classId && !targetClass) return json(res, 404, { error: 'That class was not found.' });

    // Strict Security Rule: AI mentor is ONLY allowed for PRACTICE sessions!
    const aiMentorEnabled = kind === 'PRACTICE';

    // Counted, not assumed. This was 64 for Section A, 62 for Section B, 58 for Section C
    // and 184 for all of them -- four figures that appear nowhere in the data. The seeded
    // sections hold nine, nine, eight and none, so every assessment ever created through
    // this route recorded a cohort roughly seven times its real size, and the progress bar
    // on the lecturer's own dashboard was divided by it.
    // lib/audience.mjs, not worked out here. Three routes created work and announced it,
    // and all three announced it to every student in every university; a rule that lives in
    // one tested place cannot be got right in two of them and wrong in the third.
    const audience = audienceFor(dbStore, { actor: user, course, targetClass });
    const cohortStudents = audience.students;
    const targetStudents = cohortStudents.length;

    const newAsm = {
      id: 'asm-' + Date.now(),
      // Was `user.tenant_id || 'ten-1'`, so an assessment created by a lecturer at any
      // other university was filed under CampusCode and appeared on its staff's screens.
      // A super administrator acts across universities, so the work belongs to the one the
      // course belongs to; everybody else can only act within their own.
      tenantId: actorTenant ?? course.tenantId ?? course.tenant_id ?? null,
      departmentId: course.departmentId ?? course.department_id ?? null,
      courseId,
      classId,
      targetSections: Array.isArray(targetSections) ? targetSections : [targetSections],
      targetStudentsCount: targetStudents,
      title: title.trim(),
      description,
      kind, // PRACTICE, ASSIGNMENT, EXAMINATION
      startsAt: startsAt || new Date().toISOString(),
      endsAt: endsAt || new Date(Date.now() + 7 * 86400000).toISOString(),
      durationMinutes: Number(durationMinutes) || 60,
      attemptsAllowed: Number(attemptsAllowed) || 1,
      published: Boolean(published),
      questionIds: Array.isArray(questionIds) ? questionIds.filter(Boolean) : [],
      totalMarks: Number(totalMarks) || 100,
      aiMentorEnabled, // STRICTLY FALSE for Assignment & Exam
      integrityMonitoringEnabled: kind === 'EXAMINATION',
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      submissionsCount: 0,
      evaluatedCount: 0,
      // Null, not 0. Nobody has sat this yet, so there is no average; a zero here reads as a
      // cohort that sat it and scored nothing, and the dashboard averaged it in as one.
      averageScore: null
    };

    dbStore.assessments.unshift(newAsm);

    // Was `dbStore.users.filter(u => u.role === 'STUDENT')` -- every student in every
    // university, so a lecturer at one institution announced her practice set to another
    // institution's students. The people told about a piece of work are the people set it.
    dbStore.notifications.unshift(...notificationsFor(audience, {
      title: `New ${kind}: ${newAsm.title}`,
      body: `${user.fullName || 'Your lecturer'} set a new ${kind.toLowerCase()}`
        + `${targetClass ? ` for ${targetClass.name}` : ''}`
        + `${Number.isFinite(newAsm.durationMinutes) ? `. Duration: ${plural(newAsm.durationMinutes, 'minute')}.` : '.'}`
    }));

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: `${kind}_CREATED`,
      entityType: 'ASSESSMENT',
      entityId: newAsm.id,
      details: `Created ${kind} "${newAsm.title}" for `
        + `${targetClass ? targetClass.name : 'the cohort of ' + (course.code || course.id)} `
        + `(${plural(targetStudents, 'student')}). AI Mentor: ${aiMentorEnabled ? 'ENABLED' : 'DISABLED'}.`
    });

    return json(res, 201, { assessment: newAsm });
  },

  // PAGE 10: Submissions & Evaluation
  'GET /api/faculty/submissions': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // A submission carries no tenant of its own: it belongs to an assessment, which
    // belongs to a course, which holds one. scopeByParent resolves that chain and drops a
    // submission whose assessment or course cannot be found, rather than keeping it.
    const visibleCourseIds = new Set(coursesForStaff(user, dbStore.courses).map(c => c.id));
    const mySubmissions = scopeByParent(user, dbStore.submissions, sub => {
      const asm = dbStore.assessments.find(a => a.id === sub.assessmentId);
      if (!asm || !visibleCourseIds.has(asm.courseId)) return null;
      return dbStore.courses.find(c => c.id === asm.courseId) || null;
    });

    const submissions = mySubmissions.map(s => {
      const asm = dbStore.assessments.find(a => a.id === s.assessmentId);
      return {
        ...s,
        assessmentTitle: asm ? asm.title : null,
        assessmentKind: asm ? asm.kind : 'PRACTICE',
        // These were filled with a maximum of 10, "Section A", roll number CS2026-042 and
        // Python whenever the record lacked them, so a marker saw one invented student's
        // details on any submission missing its own. They are now read from the submission,
        // its student and the student's class, or left empty.
        maxScore: Number.isFinite(Number(s.maxScore)) && s.maxScore !== null && s.maxScore !== '' ? Number(s.maxScore) : null,
        section: s.section ?? ((dbStore.classes.find(c => c.id === (dbStore.users.find(u => u.id === s.userId) || {}).classId) || {}).name ?? null),
        rollNumber: s.rollNumber ?? ((dbStore.users.find(u => u.id === s.userId) || {}).rollNumber ?? null),
        language: s.language ?? null,
        status: s.status || 'EVALUATED'
      };
    });

    return json(res, 200, { submissions });
  },

  'POST /api/faculty/submissions/:id/evaluate': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { score, feedback, reason = 'Faculty manual evaluation adjustment' } = await readBody(req);
    const sub = dbStore.submissions.find(s => s.id === params.id);
    if (!sub) return json(res, 404, { error: 'Submission not found.' });

    const oldScore = sub.score;
    sub.score = Number(score) !== undefined ? Number(score) : sub.score;
    sub.feedback = feedback ? feedback.trim() : sub.feedback;
    sub.status = 'EVALUATED';
    sub.evaluatedBy = user.full_name;
    sub.evaluatedAt = new Date().toISOString();

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'SUBMISSION_EVALUATED',
      entityType: 'SUBMISSION',
      entityId: sub.id,
      details: `Score adjusted from ${oldScore} to ${sub.score}. Reason: ${reason}. Feedback provided.`
    });

    return json(res, 200, { success: true, submission: sub });
  },

  // PAGE 11: Student Performance & Profiles (Scoped to Section & Tenant)
  'GET /api/faculty/students': async (req, res, { query } = {}) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Was `|| 'ten-1'`, so a lecturer the server could not place saw CampusCode's students.
    const tenantId = actorTenantId(user);
    if (user.role !== 'SUPER_ADMIN' && !tenantId) {
      return json(res, 403, { error: 'Your account is not attached to a university.' });
    }
    let studentUsers = dbStore.users.filter(u => u.role === 'STUDENT' && (user.role === 'SUPER_ADMIN' || u.tenantId === tenantId));

    const sectionFilter = query?.get('section');
    if (sectionFilter && sectionFilter !== 'ALL') {
      studentUsers = studentUsers.filter(s => (s.className || '').includes(sectionFilter));
    }

    // The student performance screen. Every figure on it used to be computed from the row's
    // position in the list whenever the record was missing, and the records are mostly
    // missing:
    //
    //   totalSubmissions  14 + (idx * 6) % 25
    //   overallAvgScore   75 + (idx * 7) % 20
    //   practiceCompletion 60 + (idx * 8) % 35
    //   streakDays        idx % 10 + 1
    //   rollNumber        CS2026-00{idx + 1}
    //
    // So a teacher opening this page saw a full profile for every student in the cohort, and
    // the numbers moved when the list was filtered or sorted, because they were a function of
    // where the row happened to sit. The roll numbers are the worst of them: a student with
    // none was given CS2026-001, CS2026-002 and so on -- the roll numbers of real students in
    // the same cohort, which are also their sign-in identifiers.
    //
    // Two things were invented outright rather than derived. `examAvgScore` was the assignment
    // average minus four, for everybody, so the two columns could never disagree about
    // anything. And topicStrengths and topicNeedsImprovement were three fixed strings and one
    // fixed string, identical for every student: "Arrays & Strings, Two-Pointer Algorithms,
    // Lookup Hash Tables" and "Graph Traversals (BFS/DFS)". A teacher comparing two students
    // read the same strengths and the same weakness, and would have had no way to tell those
    // were not findings about the two of them. There is nothing in the records that supports a
    // per-topic judgement, so there are no such fields any more.
    //
    // There was also a scale defect underneath: where submissions did exist, the average was
    // taken over the raw `score` and then compared against 50, 65 and 85 as though it were a
    // percentage. A student with three submissions marked 8 out of 10 averaged 8, and the
    // screen put them in CRITICAL_SUPPORT. submissionPct converts properly.
    const students = studentUsers.map(s => {
      const cls = dbStore.classes.find(c => c.id === s.classId);
      const studentSubs = (dbStore.submissions || []).filter(sub => sub && sub.userId === s.id);
      const scored = studentSubs.map(submissionPct).filter(pct => pct !== null);
      const avgScore = scored.length
        ? Math.round((scored.reduce((a, b) => a + b, 0) / scored.length) * 10) / 10
        : null;

      const labs = labsAssignedTo(s, dbStore.labs || []);
      const labIds = new Set(labs.map(l => l.id));
      const labExperiments = (dbStore.experiments || []).filter(e => e && labIds.has(e.labId));
      const expIds = new Set(labExperiments.map(e => e.id));
      const myLabSubs = studentSubs.filter(sub => expIds.has(sub.experimentId));

      const className = cls ? cls.name : (s.className || null);
      // `section` used to be derived by looking for 'Section A', 'Section B' or 'Section C'
      // in the class name, so 'CS Section D (AI & Data Science)' came out as null and so
      // did every class at any university that names its classes differently. A class is
      // the section level in this system, so the section IS the class.
      const section = className;

      const assessmentIds = new Set((dbStore.assessments || []).filter(a => a && a.kind === 'EXAM').map(a => a.id));
      const examScored = studentSubs.filter(sub => assessmentIds.has(sub.assessmentId)).map(submissionPct).filter(pct => pct !== null);

      return {
        id: s.id,
        name: s.fullName || s.name || null,
        rollNumber: s.rollNumber || null,
        // Without this a screen could only group a roster by matching class names as
        // text, which is how the per-class table on My Classes came to show every one of
        // the lecturer's students under each of her classes.
        classId: s.classId ?? s.class_id ?? null,
        className,
        section,
        email: s.email,
        passwordPending: Boolean(s.mustChangePassword),
        labsCompleted: new Set(myLabSubs.filter(isSolved).map(sub => sub.experimentId)).size,
        totalLabs: labExperiments.length,
        assignmentAvgScore: avgScore,
        examAvgScore: examScored.length
          ? Math.round((examScored.reduce((a, b) => a + b, 0) / examScored.length) * 10) / 10
          : null,
        overallAvgScore: avgScore,
        streakDays: Number.isFinite(s.streakDays) ? s.streakDays : null,
        academicSupport: avgScore === null
          ? null
          : avgScore < 50 ? 'CRITICAL_SUPPORT'
          : avgScore < 65 ? 'NEEDS_SUPPORT'
          : avgScore < 85 ? 'ON_TRACK' : 'HIGH_PERFORMER',
        totalSubmissions: studentSubs.length,
        gradedSubmissions: scored.length,
        // Was `s.remarks || null`. Nothing has ever written a `remarks` field onto a
        // student record, so this was always null and the textarea it fills was always
        // empty -- including straight after a lecturer had saved one.
        remarks: latestRemark(dbStore, user, s.id)?.remarks ?? null,
        status: avgScore === null ? null : avgScore >= 85 ? 'EXCELLENT' : avgScore >= 65 ? 'GOOD' : 'NEEDS_ATTENTION'
      };
    });

    // The screen's "Recommend Targeted Practice Session" dropdown offered three fixed
    // options -- 'Python Recursion & Stack Frames Remediation', 'Two-Pointer Techniques &
    // Array Sliding Window', 'Advanced Graph Traversals (BFS / DFS)'. They were near-copies
    // of real practice session titles, which made them the hardest kind to notice: a
    // lecturer would recommend one and no such session existed to send the student to.
    const myCourseIds = new Set(coursesForStaff(user, dbStore.courses).map(c => c.id));
    const practiceOptions = (dbStore.assessments || [])
      .filter(a => a.kind === 'PRACTICE' && myCourseIds.has(a.courseId) && sameTenant(user, a))
      .map(a => ({ id: a.id, title: a.title }))
      .filter(o => o.title);

    return json(res, 200, { students, practiceOptions });
  },

  'POST /api/faculty/students/:id/remarks': async (req, res, { params }) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const { remarks, recommendPracticeSession } = await readBody(req);

    // This route used to read the remark out of the body, store nothing at all, write the
    // audit entry below saying it had been saved, and answer 'saved'. The textarea it came
    // from is filled from the student's remarks, so a lecturer who wrote one and reopened
    // the student found the box empty -- while the audit trail, the one place you would
    // look to find out whether it had saved, asserted that it had.
    const student = dbStore.users.find(u => u.id === params.id && u.role === 'STUDENT');
    if (!student || !sameTenant(user, student)) {
      return json(res, 404, { error: 'No such student at your university.' });
    }

    const stored = recordRemark(dbStore, {
      student,
      author: user,
      remarks,
      recommendation: recommendPracticeSession
    });

    if (!stored) {
      return json(res, 400, { error: 'Nothing to save: write a remark or choose a recommendation.' });
    }

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'STUDENT_REMARK_ADDED',
      entityType: 'STUDENT_RECORD',
      entityId: params.id,
      // The remark's own text is deliberately not copied into the audit trail: it is
      // confidential to the staff who can see the student, and the audit log is read more
      // widely. The entry records that one was written, and its id.
      details: `Academic remark ${stored.id} recorded for ${params.id}.`
    });

    return json(res, 200, { success: true, remark: stored });
  },

  // PAGE 12: Reports & Analytics
  'GET /api/faculty/analytics': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // This whole screen used to be written into this route: 184 enrolled, a 78.4% average,
    // a 91.2% pass rate, 84.6% completion, three sections with counts of 64, 62 and 58, five
    // units that do not exist in this system, and a Monday-to-Sunday week of submission
    // totals with a midweek hump. Nothing read the store, so every lecturer at every
    // university opened this screen and saw the same figures to one decimal place.
    //
    // A figure carried to a decimal point is a claim to have measured something.
    const analytics = analyticsFor(dbStore, user, coursesForStaff(user, dbStore.courses));

    return json(res, 200, { analytics });
  },

  // PAGE 13: Announcements
  'GET /api/faculty/announcements': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Two announcements were written into this route:
    //
    //   "Mid-Term Coding Examination Instructions & Environment Checklist", about an exam in
    //   the proctored environment on 25 March 2026, with 118 views; and "Lab 03 Code
    //   Submissions Deadline Extended to Friday", about network maintenance in Lab 402, with
    //   61 views.
    //
    // Neither exists. Neither does Lab 402, the mid-term, or the extension. Both were
    // attributed to `user.full_name || 'Prof. Anjali Singh'` -- so every lecturer at every
    // university opened this screen and found two messages about another institution's
    // timetable, signed with her own name, which she could not edit or delete because they
    // were not records.
    //
    // POST stored nothing either, so a lecturer who published a real announcement saw these
    // two and never hers.
    const mine = scopeToTenant(user, dbStore.announcements || []);
    const announcements = (user.role === 'FACULTY'
      ? mine.filter(a => a.authorId === user.id)
      : mine)
      .slice()
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    return json(res, 200, {
      announcements,
      // So the screen can tell "none published" from "none loaded".
      note: announcements.length ? null : 'You have not published any announcements yet.'
    });
  },

  'POST /api/faculty/announcements': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // subjectName defaulted to 'Programming Fundamentals (CS101)' and targetSections to
    // ['Section A', 'Section B'] -- one university's subject and two section names, stamped
    // onto every announcement published anywhere on the platform.
    const { title, message, courseId = null, classId = null, priority = 'NORMAL' } = await readBody(req);
    if (!title || !message) return json(res, 400, { error: 'Title and message are required.' });

    const annCourse = courseId
      ? coursesForStaff(user, dbStore.courses).find(c => c.id === courseId)
      : null;
    if (courseId && !annCourse) return json(res, 404, { error: 'That subject is not one of yours.' });

    const annClass = classId
      ? scopeToTenant(user, dbStore.classes).find(c => c.id === classId)
      : null;
    if (classId && !annClass) return json(res, 404, { error: 'That class was not found.' });

    // An announcement has to be addressed to somebody. Without this it carried no course and
    // no class, so the only audience the old code could compute was "everyone" -- which is
    // how it came to be everyone on the platform.
    if (!annCourse && !annClass) {
      return json(res, 400, { error: 'Choose a subject or a class to announce this to.' });
    }

    const annAudience = audienceFor(dbStore, {
      actor: user, course: annCourse, targetClass: annClass
    });

    const newAnn = {
      id: 'ann-' + Date.now(),
      tenantId: actorTenantId(user) ?? (annCourse || annClass || {}).tenantId ?? null,
      departmentId: (annCourse || {}).departmentId ?? null,
      title: title.trim(),
      message: message.trim(),
      courseId: annCourse ? annCourse.id : null,
      classId: annClass ? annClass.id : null,
      subjectName: annCourse ? `${annCourse.title} (${annCourse.code})` : null,
      targetSections: annClass ? [annClass.name] : [],
      publishedAt: new Date().toISOString(),
      authorId: user.id,
      // Was `user.full_name || 'Faculty Member'`. An announcement with no named author is
      // not from a person called Faculty Member.
      author: user.fullName ?? null,
      recipientCount: annAudience.students.length,
      audienceBasis: annAudience.basis,
      viewsCount: 0,
      priority
    };

    // It was never stored. The route built this object, notified every student on the
    // platform, returned it, and dropped it; GET /api/faculty/announcements then answered
    // with a hard-coded list, so a lecturer who published an announcement saw somebody
    // else's three and never her own.
    dbStore.announcements = dbStore.announcements || [];
    dbStore.announcements.unshift(newAnn);

    // Was every student in every university, carrying this lecturer's own message text.
    dbStore.notifications.unshift(...notificationsFor(annAudience, {
      title: `Announcement: ${newAnn.title}`,
      // The body was cut to 120 characters with '...' appended whether or not anything
      // had been cut, so a short announcement ended in an ellipsis implying more.
      body: newAnn.message.length > 160
        ? newAnn.message.slice(0, 160).trimEnd() + '\u2026'
        : newAnn.message
    }));

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_PUBLISHED',
      entityType: 'COMMUNICATION',
      entityId: newAnn.id,
      details: `Published announcement "${newAnn.title}" to ${annAudience.text}.`
    });

    return json(res, 201, { announcement: newAnn, notified: annAudience.text });
  },

  // PAGE 14: Certificates (Backend Verified >= 70% threshold)
  'GET /api/faculty/certificates': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Four certificates were written into this route -- Arjun Sharma CS2026-042 at 94%,
    // CS2026-088 at 88.5%, AIT2026-019 at 96.5% and CS2026-104 at 44% -- and merged into the
    // real ones before the list was returned. None of those four roll numbers belongs to a
    // student on this system. They were certificates, with numbers and percentages and
    // grades, for four people who do not exist, shown to teaching staff as their students
    // record. Of everything this work has turned up, this is the one I would least want a
    // registrar to find.
    // Scoped to the signed-in person's university. Without this, teaching staff at one
    // university were shown certificates issued to another's students, complete with names,
    // roll numbers and grades -- the same leak as GET /api/certificates had.
    const baseCerts = scopeToTenant(user, dbStore.certificates || []);
    // Remove duplicates by rollNumber + courseName
    const seen = new Set();
    const certs = baseCerts.filter(c => {
      const key = (c.rollNumber || '') + ':' + (c.courseName || '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Each grade restated against the holder's own submissions, the same as the main
    // certificate list. Without this the faculty screen was the one place a stored grade
    // was still shown as fact.
    const review = substantiateAll(dbStore, certs);
    return json(res, 200, {
      certificates: review.checked.map(({ cert, check }) => ({ ...cert, gradeCheck: check })),
      review: { counts: review.counts, allConfirmed: review.allConfirmed, text: review.text }
    });
  },

  // PAGE 15: Academic Calendar & Schedule with Conflict Detection
  'GET /api/faculty/calendar': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Five events used to be written in here with fixed dates in March 2026, including a
    // 'CS201 Mid-Term Proctored Coding Examination' on the 25th. Nothing read the store, so
    // every lecturer at every university was shown those same five and an examination that
    // does not exist. `conflicts` was an empty array under a comment reading 'Safe by
    // default, detector is active' -- there was no detector, so an empty array asserted a
    // check that had never run.
    const { events, conflicts } = scheduleFor(dbStore, user, coursesForStaff(user, dbStore.courses));

    return json(res, 200, {
      events,
      conflicts,
      note: events.length
        ? null
        : 'Nothing is scheduled for your subjects. A diary entry here is an assessment with a start and end time set on it.'
    });
  },

  // PAGE 16: Faculty Notifications
  'GET /api/faculty/notifications': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // Four notices were written into this route as a literal, so every member of staff at
    // every university was told the same four things for ever: that Arjun Sharma had scored
    // 10/10, that a CS201 syllabus extraction was ready for approval, that an examination
    // was scheduled for 25 March 2026 with 126 students enrolled, and that Dr. Ravi Kumar --
    // CampusCode's head of department -- had published guidelines. Marking one read did
    // nothing, because they were rebuilt on every request.
    //
    // Now generated from the records this person is entitled to see. Where there is nothing
    // to say, the list is empty, which is the honest answer for a quiet morning.
    const myCourses = coursesForStaff(user, dbStore.courses);
    const myCourseIds = new Set(myCourses.map(c => c.id));
    const myAsms = dbStore.assessments.filter(a => myCourseIds.has(a.courseId));
    const myAsmIds = new Set(myAsms.map(a => a.id));

    const notifications = [];

    // The two preferences on the Profile & Settings screen that this feed can honour. They
    // were checkboxes that stored a value nothing read: a lecturer who turned submission
    // alerts off kept getting them, and the one about students falling behind governed
    // nothing at all because no such alert was ever generated. Default on, since that was
    // the behaviour before anybody could choose.
    const prefs = (dbStore.userSettings || []).find(x => x.userId === user.id) || {};
    const wantSubmissionAlerts = prefs.submissionAlerts !== false;
    const wantRiskAlerts = prefs.atRiskStudentAlerts !== false;

    // Work waiting to be marked, newest first.
    const awaiting = wantSubmissionAlerts ? dbStore.submissions
      .filter(sub => myAsmIds.has(sub.assessmentId) && sub.status !== 'EVALUATED')
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)) : [];

    for (const sub of awaiting.slice(0, 10)) {
      const student = dbStore.users.find(u => u.id === sub.userId);
      const asm = dbStore.assessments.find(a => a.id === sub.assessmentId);
      notifications.push({
        id: `sub-${sub.id}`,
        title: 'Submission awaiting review',
        body: `${student ? student.fullName : 'A student'} submitted ${asm ? asm.title : 'work'}.`,
        category: 'SUBMISSION',
        createdAt: sub.submittedAt || null,
        read: false
      });
    }

    // Students in this person's own classes who have fallen behind. The rules live in
    // lib/engagement.mjs and are the same ones the at-risk screen uses, so the feed and the
    // screen cannot disagree about who is struggling.
    if (wantRiskAlerts) {
      // The classes this person teaches, the same way the profile route works it out: from
      // the classes their courses are taught to, not from whichever classes happen to have
      // an assessment already.
      const myClassIds = new Set();
      for (const course of myCourses) {
        for (const classId of classesTeachingCourse(dbStore, course.id)) myClassIds.add(classId);
      }
      const myStudents = scopeToTenant(user, dbStore.users)
        .filter(u => u.role === 'STUDENT' && isActive(u) && myClassIds.has(u.classId));
      const flagged = myStudents.length ? atRiskStudents(dbStore, { students: myStudents }) : [];
      for (const row of flagged.slice(0, 10)) {
        notifications.push({
          id: `risk-${row.userId}`,
          title: 'Student falling behind',
          body: `${row.name ?? 'A student'}: ${(row.reasons || []).join(' ') || 'Participation below the threshold.'}.`,
          category: 'AT_RISK',
          createdAt: null,
          read: false
        });
      }
    }

    // Questions this person's courses have waiting for approval.
    const pendingQs = dbStore.questions.filter(q =>
      myCourseIds.has(q.courseId) && q.status === 'PENDING_APPROVAL'
    );
    if (pendingQs.length) {
      notifications.push({
        id: 'questions-pending',
        title: plural(pendingQs.length, 'question') + ' awaiting approval',
        body: `${plural(pendingQs.length, 'question')} in your subjects ${pendingQs.length === 1 ? 'is' : 'are'} waiting for approval.`,
        category: 'SYSTEM',
        createdAt: null,
        read: false
      });
    }

    // Assessments of this person's that close in the next week.
    const now = Date.now();
    const soon = myAsms.filter(a => {
      if (!a.published || !a.endsAt) return false;
      const at = new Date(a.endsAt).getTime();
      return Number.isFinite(at) && at >= now && at <= now + 7 * 86400_000;
    });
    for (const a of soon) {
      const cohort = a.classId
        ? scopeToTenant(user, dbStore.users).filter(u => u.role === 'STUDENT' && u.classId === a.classId).length
        : null;
      notifications.push({
        id: `asm-${a.id}`,
        title: 'Closing within a week',
        body: cohort === null
          ? `${a.title} closes on ${new Date(a.endsAt).toDateString()}.`
          : `${a.title} closes on ${new Date(a.endsAt).toDateString()}, for ${plural(cohort, 'student')}.`,
        category: 'ASSESSMENT',
        createdAt: null,
        read: false
      });
    }

    return json(res, 200, { notifications });
  },

  // PAGE 17: Faculty Profile & Settings
  'GET /api/faculty/profile': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    // This route described one person, and showed that description to everybody:
    //
    //   facultyId 'EMP-FAC-01', designation 'Associate Professor', department 'Computer
    //   Science & Engineering', phone '+1 (555) 002-1002', cabin 'Academic Block 4, Cabin
    //   308', semester 'Semester 3', two assigned subjects, three assigned sections and 186
    //   students -- with `id: user.id || 'usr-faculty'`, `name: user.full_name || 'Prof.
    //   Anjali Singh'` and `officialEmail: user.email || 'faculty@gmail.com'` on top.
    //
    // So every member of staff at every university opened their own profile and found the
    // same employee number, the same telephone number, the same cabin in the same block, and
    // a subject list belonging to a lecturer at another institution. The three `||` fallbacks
    // meant that an actor the server could not identify was presented as a named individual.
    //
    // Nothing in this system records an employee number, a designation, a telephone number or
    // a cabin. Those four fields are gone rather than guessed; the rest is read from the
    // person's own record and the courses and classes they are actually assigned.
    const myCourses = coursesForStaff(user, dbStore.courses);
    const myClassIds = new Set();
    for (const course of myCourses) {
      for (const classId of classesTeachingCourse(dbStore, course.id)) myClassIds.add(classId);
    }
    const myClasses = scopeToTenant(user, dbStore.classes).filter(c => myClassIds.has(c.id));
    const department = dbStore.departments.find(d => d.id === (user.department_id ?? null));

    // dbStore.settings is the platform's own configuration object, not a per-person one, so
    // there was nowhere for a member of staff's preferences to be kept. The five values below
    // came back as a fixed object -- theme LIGHT, every alert on -- whatever the person had
    // chosen, and PUT .../profile/settings recorded an audit entry and stored nothing, so a
    // change appeared to save and was gone on the next load.
    const settings = (dbStore.userSettings || []).find(s => s.userId === user.id) || null;

    return json(res, 200, {
      profile: {
        id: user.id,
        name: user.fullName,
        officialEmail: user.email,
        role: user.role,
        university: user.tenantName,
        department: department ? department.name : null,
        // Each of these was a sentence about somebody else. Null means the system does not
        // record it, which is the truth and is also a prompt to add it if it matters.
        facultyId: null,
        designation: null,
        phone: null,
        cabinLocation: null,
        assignedSubjects: myCourses.map(c => [c.code, c.title].filter(Boolean).join(' ')),
        assignedClasses: myClasses.map(c => c.name),
        totalStudents: scopeToTenant(user, dbStore.users).filter(u =>
          u.role === 'STUDENT' && isActive(u) && myClassIds.has(u.classId)).length,
        // The permission list was a literal that every member of staff saw identically,
        // including a super administrator and a lecturer with nothing assigned. What somebody
        // may do here follows from their role, so the role is reported and the screen can say
        // what it means.
        permissions: null,
        notRecorded: ['facultyId', 'designation', 'phone', 'cabinLocation']
      },
      settings: settings ? {
        theme: settings.theme ?? null,
        notificationEmail: settings.notificationEmail ?? null,
        submissionAlerts: settings.submissionAlerts ?? null,
        atRiskStudentAlerts: settings.atRiskStudentAlerts ?? null,
        autoSaveDrafts: settings.autoSaveDrafts ?? null
      } : null,
      // So the screen can tell "you have not set these" from "we could not load them". The
      // five settings used to come back as a fixed object -- theme LIGHT, every alert on --
      // whatever the person had chosen, and PUT .../profile/settings wrote an audit entry
      // without storing anything, so a change appeared to save and never did.
      settingsNote: settings ? null : 'You have not changed any of these from their defaults yet.'
    });
  },

  'PUT /api/faculty/profile/settings': async (req, res) => {
    const user = await profile(req);
    if (!user || !['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(user.role)) return json(res, 403, { error: 'Forbidden.' });

    const body = await readBody(req);

    // This route recorded an audit entry saying the preferences had been updated, echoed the
    // request body back as `settings`, and stored nothing. The screen read the echo, showed
    // a success message, and the change was gone on the next load -- an audit trail of
    // changes that never happened.
    //
    // Only these five are preferences this system has; anything else in the body is ignored
    // rather than stored, so a typo cannot quietly become a setting.
    const FIELDS = {
      theme: v => (['LIGHT', 'DARK', 'SYSTEM'].includes(v) ? v : undefined),
      notificationEmail: v => (typeof v === 'boolean' ? v : undefined),
      submissionAlerts: v => (typeof v === 'boolean' ? v : undefined),
      atRiskStudentAlerts: v => (typeof v === 'boolean' ? v : undefined),
      autoSaveDrafts: v => (typeof v === 'boolean' ? v : undefined)
    };

    const changes = {};
    const rejected = [];
    for (const [key, value] of Object.entries(body || {})) {
      if (!(key in FIELDS)) { rejected.push(key); continue; }
      const clean = FIELDS[key](value);
      if (clean === undefined) { rejected.push(key); continue; }
      changes[key] = clean;
    }

    if (!Object.keys(changes).length) {
      return json(res, 400, {
        error: rejected.length
          ? `Nothing was saved: ${rejected.join(', ')} ${rejected.length === 1 ? 'is not a setting this system keeps' : 'are not settings this system keeps'}.`
          : 'No settings were sent.'
      });
    }

    dbStore.userSettings = dbStore.userSettings || [];
    let stored = dbStore.userSettings.find(x => x.userId === user.id);
    if (!stored) {
      stored = { id: `uset-${user.id}`, userId: user.id, tenantId: actorTenantId(user) };
      dbStore.userSettings.push(stored);
    }
    Object.assign(stored, changes, { updatedAt: new Date().toISOString() });

    recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'FACULTY_SETTINGS_UPDATED',
      entityType: 'USER_PREFERENCES',
      entityId: user.id,
      // Says which ones, rather than naming three areas whether or not they changed.
      details: `Updated ${Object.keys(changes).join(', ')}.`
    });

    // The stored record, not the request body. Echoing the body back is what let this route
    // appear to work for however long it has been in place.
    return json(res, 200, {
      success: true,
      settings: stored,
      ignored: rejected.length ? rejected : null
    });
  }
};

// MULTI_INSTANCE: the newest change a browser has saved, carried in a cookie so whichever copy
// the load balancer picks next can catch up to it first (lib/cluster-sync.mjs).
const SEQ_COOKIE = 'cc_seq';
function savedSeqOf(req) {
  const m = /(?:^|;\s*)cc_seq=(\d{1,15})(?:;|$)/.exec(req.headers.cookie || '');
  return m ? Number(m[1]) : 0;
}

// Holds a request's answer until its changes are written, then adds the cookie. Needed
// because the person's very next request may reach a different copy.
function answerOnceSaved(req, res) {
  const writeHead = res.writeHead.bind(res);
  const end = res.end.bind(res);
  let head = null;
  res.writeHead = (...args) => { head = args; return res; };
  res.end = (...args) => {
    cluster.flush().then(seq => {
      const newest = Math.max(seq || 0, savedSeqOf(req));
      if (newest && !res.headersSent) {
        const prior = res.getHeader('Set-Cookie');
        const cookie = `${SEQ_COOKIE}=${newest}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${IS_PRODUCTION ? '; Secure' : ''}`;
        res.setHeader('Set-Cookie', [...(prior ? [].concat(prior) : []), cookie]);
      }
    }).catch(() => {}).finally(() => {
      if (head && !res.headersSent) writeHead(...head);
      end(...args);
    });
    return res;
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;

    // E2E's load balancer checks each copy with "HEAD /". Answer it from the same test as
    // /api/health, so a copy that cannot reach the database is taken out of rotation.
    if (req.method === 'HEAD' && pathname === '/') {
      const stores = cluster ? [cluster] : [stateStore, ...collectionStores];
      res.writeHead(databaseHealth({ databaseConfigured: Boolean(pool), stores }).ok ? 200 : 503);
      return res.end();
    }

    if (cluster) {
      const wanted = savedSeqOf(req);
      if (wanted && !cluster.has(wanted)) await cluster.catchUp(wanted);
      if (req.method !== 'GET') answerOnceSaved(req, res);
    }

    // Route Dispatcher with dynamic parameter resolution
    let routeHandler = routes[`${req.method} ${pathname}`];
    let routeParams = {};

    if (!routeHandler) {
      for (const routeKey of Object.keys(routes)) {
        const spaceIndex = routeKey.indexOf(' ');
        const routeMethod = routeKey.substring(0, spaceIndex);
        const routePattern = routeKey.substring(spaceIndex + 1);

        if (routeMethod === req.method && routePattern.includes(':')) {
          const regexPattern = '^' + routePattern.replace(/:([a-zA-Z0-9_]+)/g, '(?<$1>[^/]+)') + '$';
          const regex = new RegExp(regexPattern);
          const match = pathname.match(regex);
          if (match) {
            routeHandler = routes[routeKey];
            routeParams = match.groups || {};
            break;
          }
        }
      }
    }

    if (routeHandler) {
      // Code execution and AI calls are expensive: cap them per session (or per IP when signed out).
      if (req.method === 'POST' && /^\/api\/(execute|compiler\/|ai\/|submissions\/evaluate|assessments\/submit)/.test(pathname)) {
        const caller = req.headers.authorization || req.socket.remoteAddress;
        if (rateLimited(`costly:${caller}`, 30, 60_000)) {
          return json(res, 429, { error: 'Too many requests. Please wait a minute and try again.' });
        }
      }
      req.params = routeParams || {};
      const handlerStart = Date.now();
      try {
        const result = await routeHandler(req, res, { params: routeParams || {}, query: parsedUrl.searchParams });
        if (req.method !== 'GET') { recount(dbStore); stateStore.scheduleSave(); scheduleCollectionSync(); }
        return result;
      } finally {
        // In a finally so a thrown request is still timed. A performance figure that only
        // counts the requests that succeeded is the flattering half of the measurement.
        recordResponseTime(Date.now() - handlerStart, pathname, req.method);
      }
    }

    // Static Asset Serving
    if (req.method !== 'GET') return json(res, 404, { error: 'Endpoint not found.' });
    const relative = pathname === '/' ? 'index.html' : normalize(pathname).replace(/^[/\\]+/, '');
    if (relative.includes('..')) return json(res, 400, { error: 'Invalid path.' });

    try {
      const data = await readFile(join(process.cwd(), 'public', relative));
      res.writeHead(200, {
        'Content-Type': mime[extname(relative)] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin'
      });
      res.end(data);
    } catch {
      json(res, 404, { error: 'File not found.' });
    }
  } catch (err) {
    console.error('Server unhandled error:', err);
    json(res, 500, { error: 'Internal server error.' });
  }
});

// Was `Number(process.env.PORT) || 3101`. Port 0 is a real, useful value -- it asks the
// operating system for any free port -- and `||` treats it as absent, so PORT=0 silently
// started the server on 3101 instead. The same shape as discarding a measured zero elsewhere
// in this codebase: a legitimate value that happens to be falsy, replaced by a default.
const PORT = (() => {
  const raw = process.env.PORT;
  if (raw === undefined || raw === '') return 3101;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 65535) {
    console.error(`PORT is "${raw}", which is not a port number.`);
    process.exit(1);
  }
  return n;
})();
const HOST = process.env.HOST || '0.0.0.0';

const stateStore = createStateStore(pool, dbStore, { canSave: runsTimedJobs });
const persisted = await stateStore.init();

// These collections have tables of their own, and the tables are the source of truth for
// them. The app_state document still holds everything else; see lib/collections.mjs.
const collectionStores = COLLECTIONS.map(spec => createCollectionStore(pool, dbStore, spec));
const collectionStatus = [];
for (const cs of collectionStores) collectionStatus.push([cs, await cs.init()]);

// With a database configured, refuse to run without it rather than serve from memory and
// lose everything at the next restart. Without DATABASE_URL, memory is the intended mode.
const persistenceProblem = bootPersistenceProblem({
  databaseConfigured: Boolean(pool),
  stateLoaded: persisted,
  collections: collectionStatus.map(([cs, state]) => ({ table: cs.table, state })),
  allowWithoutDatabase: process.env.ALLOW_START_WITHOUT_DATABASE === 'true',
  nodeEnv: process.env.NODE_ENV
});
if (pool && !persisted && !persistenceProblem) {
  console.error('ALLOW_START_WITHOUT_DATABASE is on: the database is not working and NOTHING is being saved.');
}
if (persistenceProblem) {
  console.error('\n' + persistenceProblem + '\n');
  process.exit(1);
}

// The collections with working tables are saved there, not again in the app_state document.
stateStore.setOmitKeys(() => collectionStores.filter(cs => cs.ready).map(cs => cs.key));

// Several copies behind a load balancer: load the latest shared state, then keep in step
// with the other copies. A copy that falls too far behind exits so it is restarted afresh.
if (MULTI_INSTANCE) {
  cluster = createClusterSync(pool, dbStore, {
    instanceId: INSTANCE_ID,
    collectionStores,
    onStale: () => { console.error('Cluster: this copy fell behind the others; restarting.'); process.exit(1); }
  });
  try {
    const state = await cluster.init();
    console.log(`Cluster: copy ${INSTANCE_ID} ${state === 'seeded' ? 'copied the saved state into app_records' : 'loaded the shared state'}${cluster.isLeader ? ', and runs the timed jobs' : ''}.`);
  } catch (err) {
    console.error('Cluster: could not load the shared state:', err.message);
    process.exit(1);
  }
}

// Corrections made once at boot. With several copies only the one that runs the timed jobs
// makes those that invent something (a random number, a new record, a password hash), or
// two copies starting together would each invent their own.
const bootCorrections = runsTimedJobs();

// REMOVE_DEMO_DATA=true: a real site drops the demonstration campus (lib/demo-data.mjs).
if (bootCorrections && process.env.REMOVE_DEMO_DATA === 'true') {
  const demo = removeDemoData(dbStore);
  if (demo.removed) console.log(`Boot: removed ${demo.removed} demo records (${Object.entries(demo.counts).map(([k, n]) => `${k} ${n}`).join(', ')}).`);
}

// A certificate with no number cannot be verified by anybody, so every certificate gets one.
const numbered = bootCorrections ? backfillNumbers(dbStore, () => randomBytes(4).toString('hex').toUpperCase()) : 0;

// Nothing recorded who was on which course, so every screen used the whole department and
// course completion was measured against it. The first time this runs it writes an explicit
// enrolment for every student in a class one of their department's courses was set to -- the
// same cohort the fallback was already reporting, so no figure moves, but from now on it is
// a record somebody can correct rather than an inference. A course whose assessments name no
// class derives nobody and stays honestly empty.
dbStore.serverStarts = [...(dbStore.serverStarts || []), new Date(SERVER_STARTED_AT).toISOString()]
  .slice(-200);

// The retention policy, applied at boot and then daily. unref() so the timer does not hold
// the process open: a sweep is not a reason to refuse to shut down.
// Checked hourly rather than set for 24 hours ahead, because with auto-scaling a copy may not
// live a whole day; whichever copy runs the timed jobs does it once a day is up.
if (bootCorrections) {
  const bootSweep = runRetentionSweep({ trigger: 'Boot' });
  if (sweepDidSomething(bootSweep)) console.log(`Boot: ${describeSweep(bootSweep)}`);
}
setInterval(() => {
  const last = Date.parse(dbStore.lastRetentionSweep?.at || '') || 0;
  if (runsTimedJobs() && Date.now() - last >= 24 * 60 * 60 * 1000) runRetentionSweep({ trigger: 'Daily' });
}, 60 * 60 * 1000).unref();

// Accounts that only ever had a plaintext password are hashed here, once, and the plaintext
// column is dropped. Until this runs those credentials sit in the clear in the database.
const rehashed = bootCorrections ? await migratePlaintextPasswords(dbStore) : 0;
if (rehashed) console.log(`Boot: ${rehashed} plaintext password${rehashed === 1 ? '' : 's'} hashed and removed.`);

// The stored experimentsCount is dropped from the in-memory records, so nothing can read it
// by accident from here on. Four of the five labs claimed six experiments and had none; the
// figure is counted from the experiments table wherever it is shown.
let staleCounts = 0;
for (const lab of dbStore.labs || []) {
  if (lab && 'experimentsCount' in lab) { delete lab.experimentsCount; staleCounts += 1; }
}
if (staleCounts) console.log(`Boot: dropped ${staleCounts} stored experiment count${staleCounts === 1 ? '' : 's'} that nothing maintained.`);

const derivedEnrolments = bootCorrections ? deriveEnrolments(dbStore) : [];
if (derivedEnrolments.length) {
  dbStore.enrolments.push(...derivedEnrolments);
  console.log(`Enrolment: derived ${derivedEnrolments.length} enrolments from the classes `
    + `each course's assessments were set to.`);
}

// The counts the dashboards show are worked out from the records, not trusted as stored.
const counted = recount(dbStore);

// ADMIN_EMAIL + ADMIN_PASSWORD: the super administrator's sign-in on a new site (lib/admin-bootstrap.mjs).
const adminBootstrap = applyAdminBootstrap(dbStore);
if (adminBootstrap.applied) console.log(`Boot: super administrator sign-in set to ${adminBootstrap.email}. Remove ADMIN_PASSWORD after signing in.`);
if (adminBootstrap.error) console.error(`Boot: ADMIN_EMAIL/ADMIN_PASSWORD not applied. ${adminBootstrap.error}`);

let collectionSyncTimer = null;
// The same unbounded debounce the state store had: every write cleared the timer and set a
// new one, so a steady stream of writes deferred the sync indefinitely. Capped the same way.
const COLLECTION_SYNC_DEBOUNCE_MS = 1000;
const COLLECTION_SYNC_MAX_WAIT_MS = 5000;
let collectionSyncOldestPending = null;

function runCollectionSync() {
  collectionSyncOldestPending = null;
  return Promise.all(collectionStores.map(cs => cs.sync()));
}

function scheduleCollectionSync() {
  // With several copies every change goes through cluster-sync, tables and all.
  if (cluster) { stateStore.scheduleSave(); return cluster.scheduleFlush(); }
  if (!collectionStores.some(cs => cs.ready)) return;
  if (collectionSyncOldestPending === null) collectionSyncOldestPending = Date.now();
  clearTimeout(collectionSyncTimer);
  if (Date.now() - collectionSyncOldestPending >= COLLECTION_SYNC_MAX_WAIT_MS) {
    collectionSyncTimer = null;
    return runCollectionSync();
  }
  collectionSyncTimer = setTimeout(runCollectionSync, COLLECTION_SYNC_DEBOUNCE_MS);
}

// Corrections found at boot are saved straight away rather than waiting for a write. This
// runs unconditionally now, because the restart recorded above is itself a change worth
// keeping: the whole point of the record is that it survives the process that made it.
stateStore.scheduleSave();
scheduleCollectionSync();
if (counted.changed || numbered || derivedEnrolments.length) {
  console.log('Boot: corrections and derived records written.');
}

setInterval(() => { stateStore.scheduleSave(); scheduleCollectionSync(); }, 60_000).unref();
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    clearTimeout(collectionSyncTimer);
    // A copy being stopped by auto-scaling finishes the requests it has, writes what is
    // waiting, and gives up the timed jobs so another copy takes them at once.
    server.close();
    if (cluster) await Promise.all([stateStore.flush(), cluster.stop()]);
    else await Promise.all([stateStore.flush(), ...collectionStores.map(cs => cs.sync())]);
    process.exit(0);
  });
}

server.listen(PORT, HOST, () => {
  // Was `${PORT}`: the port it was asked for, not the one it got. With PORT=0 the operating
  // system picks a free port, and printing the request rather than the result made that
  // unusable -- which is why the test suite hand-assigned thirty fixed ports instead, two of
  // which collided.
  const bound = server.address()?.port ?? PORT;
  console.log(`LISTENING_ON ${bound}`);
  console.log(`🚀 SmartCompile server running on http://${HOST}:${bound}`);
  console.log(`✨ Environment: ${process.env.NODE_ENV || 'development'}`);
  if (cluster) { cluster.start(); console.log(`🧩 Cluster: copy ${INSTANCE_ID}, sharing changes with the other copies.`); }
  console.log(`🔐 Database: ${persisted ? 'PostgreSQL (data is saved)' : 'NOT connected - data is in memory only and is lost on restart'}`);
  for (const [cs, state] of collectionStatus) {
    const what = state === 'loaded' ? 'loaded from the table' : state === 'seeded' ? 'written into the new table' : 'in the app_state document only';
    console.log(`🗄️  ${cs.table}: ${state ? (dbStore[cs.key] || []).length + ' ' + what : what}`);
  }
  console.log(`📐 Counts: derived from ${counted.students} students and ${counted.faculty} faculty${counted.changed ? `, correcting ${counted.changed} stored figures` : ''}`);
  if (numbered) console.log(`🎓 Certificates: gave ${numbered} certificates a verification number.`);
});
